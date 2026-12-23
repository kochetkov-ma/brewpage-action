import * as core from '@actions/core'

import {
  discoverOwnResource,
  mintToken,
  postFile,
  postHtml,
  OldPublicationReadOnlyError,
  postSite,
  putHtml,
  putSite,
  type CreateResponse,
  type HtmlFormat,
  type UpdateResponse
} from './api.js'
import {
  detectKind,
  repoNamespace,
  repositoryFromEnv,
  type Kind
} from './detect.js'
import { buildSummary } from './summary.js'

const DEFAULT_BASE_URL = 'https://brewpage.app'
const MIN_TTL = 1
const MAX_TTL = 90
const NO_NAMESPACE_UPDATE =
  'Updating needs a namespace, but none was given and the CI environment has no repository slug ' +
  '(GITHUB_REPOSITORY or SOURCECRAFT_REPO_URL): set the namespace input.'

const MODES = ['auto', 'create', 'update'] as const
type Mode = (typeof MODES)[number]

function parseMode(raw: string): Mode {
  const mode = MODES.find((known) => known === raw)
  if (mode === undefined) {
    throw new Error(
      `Invalid mode input "${raw}": allowed values are ${MODES.join(', ')}.`
    )
  }
  return mode
}

function clampTtl(raw: string): number {
  const parsed = Number.parseInt(raw, 10)
  if (Number.isNaN(parsed)) {
    return 15
  }
  return Math.min(MAX_TTL, Math.max(MIN_TTL, parsed))
}

function optional(value: string): string | undefined {
  return value.length > 0 ? value : undefined
}

type Action = 'created' | 'updated'

interface Result {
  link: string
  ownerLink: string
  id: string
  namespace: string
  expiresAt?: string
  action: Action
  replacedId?: string
}

function toResult(
  response: CreateResponse | UpdateResponse,
  action: Action
): Result {
  return {
    link: response.link,
    ownerLink: response.ownerLink,
    id: response.id,
    namespace: response.namespace,
    expiresAt: response.expiresAt,
    action
  }
}

export async function run(): Promise<void> {
  const failOnError = core.getInput('fail-on-error') !== 'false'

  try {
    const path = core.getInput('path', { required: true })
    const baseUrl = optional(core.getInput('brewpage-url')) ?? DEFAULT_BASE_URL
    // No input and no repository env -> undefined: ns is omitted and the server picks its default.
    const namespace =
      optional(core.getInput('namespace')) ??
      repoNamespace(repositoryFromEnv(process.env))
    const password = optional(core.getInput('password'))
    const tags = optional(core.getInput('tags'))
    const entry = optional(core.getInput('entry'))
    const updateId = optional(core.getInput('update-id'))
    const mode = parseMode(core.getInput('mode') || 'auto')
    const ttl = clampTtl(core.getInput('ttl-days') || '15')
    // Before minting: an invalid kind or mode must cause no request.
    const kind: Kind = detectKind(path, core.getInput('kind') || 'auto')

    const showTopBarRaw = core.getInput('show-top-bar')
    const showTopBar =
      showTopBarRaw === '' ? undefined : showTopBarRaw === 'true'

    // Resolve and mask the owner token the instant it is known, before any
    // setOutput, log line, or summary that could echo it.
    let ownerToken = optional(core.getInput('owner-token'))
    let minted = false
    if (ownerToken === undefined) {
      const fresh = await mintToken(baseUrl)
      ownerToken = fresh.token
      minted = true
    }
    core.setSecret(ownerToken)

    const target = await resolveTargetId({
      mode,
      updateId,
      ownerToken,
      minted,
      baseUrl,
      namespace,
      kind
    })

    const result = await publish({
      kind,
      mode,
      updateId: target.id,
      discovered: target.discovered,
      path,
      baseUrl,
      namespace,
      ttl,
      tags,
      entry,
      password,
      ownerToken,
      showTopBar
    })

    core.setOutput('url', result.link)
    core.setOutput('owner-url', result.ownerLink)
    core.setOutput('owner-token', ownerToken)
    core.setOutput('id', result.id)
    core.setOutput('namespace', result.namespace)
    core.setOutput('expires-at', result.expiresAt ?? '')

    // Runners without job summaries (no GITHUB_STEP_SUMMARY): log the essentials instead of failing.
    if (!process.env.GITHUB_STEP_SUMMARY) {
      core.info(`Published to BrewPage: ${result.link}`)
      if (minted) {
        core.notice(
          'A new owner token was minted: store the owner-token step output as a secret and pass it back ' +
            'via the owner-token input, or the resource cannot be updated or deleted later.'
        )
      }
      return
    }
    await buildSummary(core, {
      link: result.link,
      ownerLink: result.ownerLink,
      id: result.id,
      namespace: result.namespace,
      expiresAt: result.expiresAt,
      ownerToken,
      minted,
      action: result.action,
      replacedId: result.replacedId
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (failOnError) {
      core.setFailed(message)
    } else {
      core.warning(message)
    }
  }
}

interface Target {
  id?: string
  discovered: boolean
}

interface ResolveTargetArgs {
  mode: Mode
  updateId?: string
  ownerToken: string
  minted: boolean
  baseUrl: string
  namespace?: string
  kind: Kind
}

// Decide which existing resource id (if any) the publish should update.
// Explicit update-id always wins. In auto/update mode an owner token can discover
// its own prior resource for the same namespace+kind. mode=create never updates.
// A freshly minted token has no prior resources, so discovery is skipped.
async function resolveTargetId(args: ResolveTargetArgs): Promise<Target> {
  const { mode, updateId, ownerToken, minted, baseUrl, namespace, kind } = args

  if (updateId !== undefined) {
    return { id: updateId, discovered: false }
  }

  if (mode === 'create') {
    return { discovered: false }
  }

  if (mode === 'auto' && minted) {
    // A token minted this run cannot own any existing resource: create directly.
    return { discovered: false }
  }

  // Files are immutable (no PUT for /api/files): never discover, always create.
  // mode=update must fail loudly rather than silently creating a second file.
  if (kind === 'file') {
    if (mode === 'update') {
      throw new Error(
        'mode=update is not supported for file artefacts: files are immutable and ' +
          'cannot be updated in place. Use mode=create (a new resource is published each run).'
      )
    }
    return { discovered: false }
  }

  if (namespace === undefined) {
    if (mode === 'update') {
      throw new Error(NO_NAMESPACE_UPDATE)
    }
    core.info(
      'No namespace input and no repository slug in the CI environment: creating a new resource. ' +
        'Set namespace to republish to the same URL on later runs.'
    )
    return { discovered: false }
  }

  if (mode === 'auto' || mode === 'update') {
    const discovery = await discoverOwnResource(
      baseUrl,
      ownerToken,
      namespace,
      kind
    )
    if (discovery.status === 'found') {
      if (discovery.ambiguous === true) {
        core.warning(
          `Multiple ${kind} resources found in namespace "${namespace}"; updating the oldest one. ` +
            'Pass update-id to target a specific resource.'
        )
      }
      return { id: discovery.id, discovered: true }
    }
    if (mode === 'update') {
      throw new Error(
        `mode=update requires an existing resource, but none could be resolved for ` +
          `namespace "${namespace}" and kind "${kind}"; old publications ` +
          '(made before 5 October 2026) are read-only and skipped (set update-id or use mode=auto).'
      )
    }
  }

  return { discovered: false }
}

interface PublishArgs {
  kind: Kind
  mode: Mode
  updateId?: string
  discovered: boolean
  path: string
  baseUrl: string
  namespace?: string
  ttl: number
  tags?: string
  entry?: string
  password?: string
  ownerToken: string
  showTopBar?: boolean
}

async function publish(args: PublishArgs): Promise<Result> {
  const { mode, updateId, discovered, namespace } = args

  let replacedId: string | undefined
  if (updateId !== undefined) {
    try {
      const updated = await update(args, updateId)
      if (updated !== undefined) {
        return updated
      }
    } catch (error) {
      if (!(error instanceof OldPublicationReadOnlyError)) {
        throw error
      }
      // Only mode=auto may replace a read-only target; pinned update-id and mode=update fail.
      if (!discovered || mode !== 'auto') {
        throw new Error(
          `Old publication ${namespace}/${updateId} (made before 5 October 2026) is read-only: ` +
            (discovered
              ? 'use mode auto (creates a new one) or set update-id to a new publication.'
              : 'remove update-id (mode auto creates a new one) or point it at a new publication.'),
          { cause: error }
        )
      }
      replacedId = updateId
      core.warning(
        `Resource ${namespace}/${updateId} is read-only (old publication); creating a new one instead.` +
          (error.republishUrl === undefined
            ? ''
            : ` Republish URL: ${error.republishUrl}`)
      )
    }
  }
  const created = await create(args)
  return replacedId === undefined ? created : { ...created, replacedId }
}

// PUT the resolved target; undefined for files, which are immutable (caller creates).
async function update(
  args: PublishArgs,
  id: string
): Promise<Result | undefined> {
  const { kind, path, baseUrl, namespace, ttl, entry, ownerToken } = args
  if (kind === 'file') {
    core.warning(
      'A file artefact cannot be updated in place (files are immutable). Creating a new resource instead.'
    )
    return undefined
  }
  if (namespace === undefined) {
    throw new Error(NO_NAMESPACE_UPDATE)
  }
  if (kind === 'site') {
    return toResult(
      await putSite(baseUrl, {
        dirOrZip: path,
        ns: namespace,
        id,
        ttl,
        entry,
        ownerToken
      }),
      'updated'
    )
  }
  return toResult(
    await putHtml(baseUrl, {
      body: await readText(path),
      ns: namespace,
      id,
      ttl,
      format: kind === 'markdown' ? 'markdown' : 'html',
      ownerToken
    }),
    'updated'
  )
}

async function create(args: PublishArgs): Promise<Result> {
  const {
    kind,
    path,
    baseUrl,
    namespace,
    ttl,
    tags,
    entry,
    password,
    ownerToken,
    showTopBar
  } = args

  if (kind === 'site') {
    return toResult(
      await postSite(baseUrl, {
        dirOrZip: path,
        ns: namespace,
        ttl,
        tags,
        entry,
        ownerToken,
        password
      }),
      'created'
    )
  }
  if (kind === 'html' || kind === 'markdown') {
    const format: HtmlFormat = kind === 'markdown' ? 'markdown' : 'html'
    return toResult(
      await postHtml(baseUrl, {
        body: await readText(path),
        ns: namespace,
        ttl,
        tags,
        format,
        ownerToken,
        password,
        showTopBar: format === 'html' ? showTopBar : undefined
      }),
      'created'
    )
  }
  return toResult(
    await postFile(baseUrl, {
      filePath: path,
      ns: namespace,
      ttl,
      tags,
      ownerToken,
      password
    }),
    'created'
  )
}

async function readText(path: string): Promise<string> {
  const { readFile } = await import('node:fs/promises')
  return readFile(path, 'utf8')
}

// Auto-invoke only as the bundled action entrypoint, not when imported by tests.
if (process.env.JEST_WORKER_ID === undefined) {
  void run()
}
