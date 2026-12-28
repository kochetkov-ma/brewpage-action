---
last_updated: "2026-12-23"
update_every: 10d
---

[DICT: ACT=GitHub Action, BP=BrewPage, MKT=GitHub Marketplace, NS=namespace, OT=owner-token, REL=release, REPO=repository, SPEC=openapi/openapi.yaml in brewpage-openapi, WF=workflow]

# CLAUDE.md — brewpage-action

Agent scope: develop THIS REPO only — the "Publish to BP" ACT. Read before touching anything.

## 1. Purpose

Node 24 TypeScript ACT. Publishes CI artefacts (HTML reports, Playwright reports, generated docs, build outputs) to BP in one GH WF step via direct REST, without an external CLI. Exposes live URL, resource id and OT as step outputs.

BP: proprietary HTML/KV/JSON/file hosting @ <https://brewpage.app>. This REPO ships only ACT glue — not the platform.

MKT listing: `Publish to BrewPage` (`action.yml` name) — <https://github.com/marketplace/actions/publish-to-brewpage>, first published with `v1.1.2`. ACT ref: `kochetkov-ma/brewpage-action@v1`.

## 2. Cross-links

| What | Where |
|------|-------|
| API contract / src of truth | `kochetkov-ma/brewpage-openapi` — <https://github.com/kochetkov-ma/brewpage-openapi>, SPEC |
| Live platform / default API base | <https://brewpage.app> |

For any endpoint/param/header/response-field question: read SPEC. !=guess REST shape.

Endpoints the ACT actually calls (SPEC):
- `GET /api/owner-token` — mint an OT when caller supplies none.
- `POST /api/html` (create) / `PUT /api/html/{ns}/{id}` (update) — HTML/markdown. Params: `?ns=`, `?ttl=` (1..90d at creation, PUT retains expiry), `?format=html|markdown`, `?tags=`; headers `X-Password`, `X-Owner-Token`. Returns `HtmlUploadResponse`.
- `POST /api/files` — binary file upload (immutable; no PUT update).
- `POST /api/sites` (create) / `PUT /api/sites/{ns}/{id}` (update) — multi-file static sites (`kind: site`, e.g. Playwright report dir).

Backend (Spring/Kotlin), frontend, infra: NOT in any of these REPOs. SPEC is the only contract.

## 3. Architecture

`runs.using: node24`, `main: dist/index.js` — single committed bundle (Rollup). No Docker image, no composite bash steps. TS source in `src/`, runtime dep `@actions/core` only; HTTP via native `fetch`/`FormData`/`Blob` (Node 24 undici).

Flow: inputs (resolve NS, validate `mode`, detect kind; unknown `kind` | `mode` fails before any request) → mint or reuse OT (`setSecret`) → resolve target id (mode + discovery) → create (POST) or update (PUT) → outputs. Write the job summary only when `GITHUB_STEP_SUMMARY` is set. Otherwise log the link and, for a freshly minted OT, a notice without the token.

### Inputs (keep in lockstep with `action.yml`)

| Input | Req | Default | Description |
|-------|-----|---------|-------------|
| `path` | yes | — | File, dir, or `.zip` to publish. |
| `kind` | no | `auto` | `html` \| `markdown` \| `site` \| `file` \| `auto` |
| `namespace` | no | _(empty)_ | Empty derives per-repo slug from `GITHUB_REPOSITORY` (SourceCraft: `SOURCECRAFT_REPO_URL`; neither: `ns` omitted -> server default, discovery skipped) (custom NS: unlisted, noindex, link still opens). `public`: pages, sites and files in gallery + sitemap, Google/Bing/AI search can find and index them; anyone can read it, no secrets/personal data. Copy: `README.md` Public or unlisted. |
| `password` | no | _(empty)_ | Access password; protected resource hidden from gallery. Independent of NS/delivery mode; NEW browser links use clean trusted unlock. |
| `ttl-days` | no | `15` | Requested creation TTL (1..90 days), subject to account limits. PUT retains the original expiry. Use `expires-at`. |
| `tags` | no | _(empty)_ | Comma-separated tags. |
| `owner-token` | no | _(empty)_ | `X-Owner-Token` from an earlier run or your profile. Empty auto-mints an OT; the job summary (without one, the log) shows only a notice, never the value. Persist the `owner-token` output as a secret. |
| `mode` | no | `auto` | Publish operation, independent of delivery mode: `auto` \| `create` \| `update`. `auto` = discover-by-owner then PUT-else-POST; `create` always POST; `update` requires resolvable existing resource else fails. |
| `update-id` | no | _(empty)_ | Id of existing resource. With `owner-token` → explicit PUT. Takes precedence over `mode` auto-discovery. |
| `entry` | no | _(empty)_ | Site entry file override (default `index.html`). |
| `show-top-bar` | no | _(empty)_ | HTML only: toggle the BP toolbar. |
| `brewpage-url` | no | _(empty)_ | API base URL override. Empty = `https://brewpage.app`. |
| `fail-on-error` | no | `true` | When `false`, warn instead of failing the step on error. |

Update routing handled in TS (`src/main.ts`, `resolveTargetId` + `publish`):
- **Target-id resolution.** `update-id` set → use it (always wins). `mode=create` → no target (POST). `mode=auto` + freshly minted OT → skip discovery (new token owns nothing → POST). `mode=auto`|`update` with a persisted OT → discover-by-owner. `mode=update` with no resolvable id → fail fast.
- **Discover-by-owner.** `discoverOwnResource` calls `GET /api/gallery?mine=true` (OT-scoped), filters by resolved NS + kind and skips `routingCohort: old` (before 5 October 2026, read-only). One match → PUT. Multiple → warn + PUT the oldest (use `update-id` for another). No match or discovered target returns 409 read-only → POST in `mode=auto`, fail in `mode=update`. Explicit `update-id` returning 409 read-only → fail even in `mode=auto`.
- **PUT vs POST.** Resolved target id → PUT (`putSite` / `putHtml`), except files. Otherwise POST (`postSite` / `postHtml` / `postFile`). A create response may identify an existing publication. Use the returned identity and URL.
- **Files immutable.** No PUT for `/api/files`; a `file` artefact always creates a new resource even if a target id was resolved (warns).
- **NS scope.** Discover by explicit or derived NS + kind. Without `namespace`, `GITHUB_REPOSITORY` or `SOURCECRAFT_REPO_URL`, omit `ns` and skip discovery. Set `namespace` to keep a stable URL across runs on such runners.

### Outputs (keep in lockstep with `action.yml`)

| Output | Description |
|--------|-------------|
| `url` | Exact server-returned `link`; retain OLD URLs unchanged. |
| `owner-url` | API/owner URL for managing the resource. |
| `owner-token` | OT for managing resource. Masked in logs. |
| `id` | Resource id. |
| `namespace` | NS the resource was published to. |
| `expires-at` | Expiry timestamp. |

### Hard rules — !=regress

1. **Mask OT before writing anywhere.** Call `core.setSecret(ownerToken)` BEFORE `core.setOutput('owner-token', ...)` and before any log/summary line that could contain it. Masking only redacts output emitted AFTER the `setSecret` call. OT = only credential that can manage/delete/republish a resource — leaking | losing it → resource unmanageable forever.
2. **Preserve hosting/access contract.** NS, password and delivery mode are independent. Unprotected `public` resources are gallery- and index-eligible; custom NS unlisted, `noindex`, not access-protected. Never call it secure (use `password`). NEW sites/non-public NS require subdomains; public non-sites default to Promotion even with passwords. This ACT uses server defaults; `mode` selects publish operation only.
3. **Preserve server links exactly.** Pass response `link` unchanged to output/summary; !=derive hosts from IDs or append NEW passwords. NEW protected browser links use top-level `unlock.brewpage.app`; automated reads use apex `X-Password`. Owner/API links stay apex; all OLD behavior/links unchanged. Keep `action.yml` + `README.md` aligned with SPEC.

`@actions/core` (`setOutput`) writes `$GITHUB_OUTPUT`. !=deprecated `::set-output::` WF cmd.

## 4. Architecture decision (RESOLVED)

Keep the ACT self-contained. Route `html`|`markdown`|`site`|`file` in TS (`src/`) using the native REST stack in §3. No CLI or HTTP deps to ship or version-pin.

Follow-up (different repo): record this decision in `brewpage-openapi/ECOSYSTEM-PLAN.md`.

## 5. Release / MKT flow

TAG-BASED (no release-please, no release PR). Setup maintenance excludes tags, releases and live uploads.
- Bump VER in `package.json`. Create annotated tag `vX.Y.Z` (e.g. `v1.0.0`): `git tag -a vX.Y.Z -m "..."` → `git push origin main && git push origin vX.Y.Z`. This one-package REPO uses repository-wide tags and keeps `@v1` as the stable MKT ref.
- Tag push fires `release.yml` → checkout, `npm ci`, lint, test, build, verify committed `dist/` == fresh rebuild (FAILS on drift), creates GitHub Release (`softprops/action-gh-release`), force-moves major tag `v1` to released commit so `@v1` consumers auto-update.
- Mirrors (`mirrors.yml`: GitFlic, SourceCraft, GitVerse) run on main/tag push AND after `Release` completes (`workflow_run`): the `v1` move uses `GITHUB_TOKEN`, which triggers no push run, so without it mirrors keep the old `v1`. Verify with `git ls-remote <mirror> refs/tags/v1`.
- MKT publication requires a manual owner step in the Release UI. `release.yml` does not publish to MKT. After each REL check the listing shows the new tag.
- RELs: <https://github.com/kochetkov-ma/brewpage-action/releases>.
- MKT metadata REQ in `action.yml`: `name`, `description`, `branding` (cur: `icon: upload-cloud`, `color: purple`). All three mandatory — !=remove.

## 6. Ecosystem context

This REPO = one node in `kochetkov-ma/brewpage-*` multi-repo ecosystem, coordinated from `brewpage-openapi`. Strategy (locked 2026-05-20 in `brewpage-openapi/ECOSYSTEM-PLAN.md`): per-repo distribution, not monorepo.

Per-repo rationale (!=consolidate back to monorepo):
- One MKT/npm listing per REPO.
- SEO entity-graph: distinct REPOs → distinct discoverable entities → AI-search discovery.
- Per-repo stars/issues/topics.
- Clean `@v1` ACT semantics (monorepo `@v1` would point at root, not subfolder).

Mandatory cross-link rule: every REPO, README, MKT page must back-link to <https://brewpage.app> + <https://github.com/kochetkov-ma/brewpage-openapi>. Keep in `README.md`.

Sibling modules (each `kochetkov-ma/brewpage-*` REPO): `brewpage-cli`, `brewpage-client-ts`, `brewpage-client-python`, `brewpage-cli-python`, `homebrew-tap`, `brewpage-vscode`, `brewpage-chrome`, `brewpage-docs`, `brewpage-hf-space`, `brewpage-cookbook` (first prod consumer — dogfoods this ACT). MCP server (`brewpage-mcp`) ships from `brewpage-openapi` as explicit exception.

## 7. Drift + conventions

When inputs/outputs change, update ALL THREE in same change:
1. `action.yml` (real inputs/outputs)
2. `README.md` (inputs table, outputs table, usage examples)
3. `modules/action/README.md` in `brewpage-openapi` REPO (reference snapshot — lists planned inputs/outputs, !=drift). Follow-up (different repo): still needs syncing to the new contract.

**Version pinning — no exceptions.** Pin every `package.json` dep to exact `X.Y.Z` (no `^`/`~`) and every WF `uses:` to exact `vX.Y.Z`. Forbidden: `@latest`, floating major shorthand `@v4`, `@main`. Read current pins from `.github/workflows/`. Consumers may use `@v1` for this ACT under its published major-tag contract.

**User-Agent.** Every request to brewpage.app sends User-Agent `<client>/<version>` (`USER_AGENT` in `src/api.ts`, version from `package.json`).

**Commit `dist/`.** The node24 ACT runs the committed bundle. After a `src/` change, run `npm run build` and commit `dist/` with the source. Rebuild and require empty `git status --porcelain -- dist/` output to catch changed and new bundle files, as in `check-dist.yml`.

License: MIT (`LICENSE`).

## 8. Commands

```bash
# Install deps + full pipeline (lint + test + build):
npm ci && npm run all

# Rebuild the committed bundle after any src/ change:
npm run build

# check-dist: fail on changed or new bundle files after a fresh rebuild:
npm run build && test -z "$(git status --porcelain -- dist/)"

# Validate action.yml is well-formed YAML (CI does this):
npx --no-install js-yaml action.yml > /dev/null

# Release (TAG-BASED): bump package.json VER, then:
git tag -a vX.Y.Z -m "..." && git push origin main && git push origin vX.Y.Z
# Tag push triggers release.yml (npm ci + lint + test + build + dist/ drift check
# + GitHub Release + force-move major tag v1).
```

`ci.yml` and `check-dist.yml` run only on `pull_request` and `workflow_dispatch`, never on push. For PRs changing only `AGENTS.md` and/or `CLAUDE.md`, both can stop after checking changed paths. Other PRs and manual runs execute full CI (npm ci + lint + test + build + js-yaml validation) and bundle verification (rebuild + dist/ drift guard). A `v*` tag push triggers `release.yml` without duplicate CI or bundle verification runs. See §5 for release and manual MKT publication steps.

After every finished large task run `/memory-sync`.

Before you create or edit an agent, skill, rule, another instruction file or a file with `update_every`, read `.claude/freshness.md` once per session and follow it.
