# brewpage-action

<p>
<a href="https://github.com/kochetkov-ma/brewpage-action/actions/workflows/ci.yml"><img height="18" alt="CI" src="https://github.com/kochetkov-ma/brewpage-action/actions/workflows/ci.yml/badge.svg"></a>
<a href="https://github.com/kochetkov-ma/brewpage-action/actions/workflows/check-dist.yml"><img height="18" alt="check-dist" src="https://github.com/kochetkov-ma/brewpage-action/actions/workflows/check-dist.yml/badge.svg"></a>
<a href="https://github.com/kochetkov-ma/brewpage-action/releases"><img height="18" alt="Release" src="https://img.shields.io/github/v/release/kochetkov-ma/brewpage-action?sort=semver"></a>
<a href="https://github.com/marketplace/actions/publish-to-brewpage"><img height="18" alt="GitHub Marketplace: Publish to BrewPage" src="https://img.shields.io/badge/Marketplace-Publish%20to%20BrewPage-purple?logo=github"></a>
<a href="https://github.com/kochetkov-ma/brewpage-action/blob/main/LICENSE"><img height="18" alt="License MIT" src="https://img.shields.io/badge/license-MIT-green"></a>
</p>

Publish CI artefacts -- HTML reports, markdown, multi-file sites (Playwright reports, generated docs, static builds), and single files -- to [BrewPage](https://brewpage.app) from a GitHub workflow. One step, one live URL on [brewpage.app](https://brewpage.app) as a job output.

## What it does

A Node 24 TypeScript action that publishes your artefact to [BrewPage](https://brewpage.app) directly over the REST API (no CLI, no extra install). It detects the artefact kind, uploads it, and exposes the live URL, resource id, owner token, namespace, and expiry as step outputs. The owner token is masked in the log via `core.setSecret` before it is written as a step output; the job summary never shows its value.

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `path` | yes | -- | File, directory, or `.zip` to publish to [brewpage.app](https://brewpage.app). |
| `kind` | no | `auto` | Artefact kind: `html`, `markdown`, `site`, `file`, or `auto`. |
| `namespace` | no | _(empty)_ | Empty (default): a per-repo namespace derived from the repository (`GITHUB_REPOSITORY`, on SourceCraft `SOURCECRAFT_REPO_URL`; e.g. `octo-org-my-repo`), unlisted and not indexed. `public`: public pages, sites and files are listed in the public gallery and the sitemap, so Google, Bing and AI search can find and index them; anyone can find and read it. See [Public or unlisted](#public-or-unlisted). |
| `password` | no | _(empty)_ | Optional access password; protected resources are hidden from the gallery. NEW browser links stay clean and unlock through `unlock.brewpage.app`; password protection does not select delivery mode. |
| `ttl-days` | no | `15` | Requested creation TTL in days (1..90), subject to account limits. PUT retains the original expiry; use the returned `expires-at`. |
| `tags` | no | _(empty)_ | Comma-separated tags used for search and grouping on [brewpage.app](https://brewpage.app). |
| `owner-token` | no | _(empty)_ | `X-Owner-Token`: one from an earlier run or from your profile. Empty auto-mints a token and exposes it as the `owner-token` output; persist it as a secret. |
| `mode` | no | `auto` | Publish operation: `auto`, `create`, or `update`; independent of delivery mode. `auto` auto-republishes -- with a persisted `owner-token` it discovers the matching resource for this namespace+kind via the [brewpage.app](https://brewpage.app) owner gallery and updates it (PUT), or creates one on first run. `create` always creates a new resource; `update` requires an existing resource (`update-id` or a discoverable one) and fails otherwise. |
| `update-id` | no | _(empty)_ | Id of an existing resource on [brewpage.app](https://brewpage.app). With `owner-token`, explicitly updates that resource (PUT) instead of relying on auto-discovery. Takes precedence over `mode` auto-discovery. |
| `entry` | no | _(empty)_ | Site entry file override (default `index.html`). |
| `show-top-bar` | no | _(empty)_ | HTML only: toggle the [brewpage.app](https://brewpage.app) toolbar. |
| `brewpage-url` | no | _(empty)_ | API base URL override. Empty uses `https://brewpage.app`. |
| `fail-on-error` | no | `true` | When `false`, warn instead of failing the step on error. |

## Outputs

| Output | Description |
|--------|-------------|
| `url` | Exact server-returned `link` of the published resource; existing OLD links remain unchanged. |
| `owner-url` | API/owner URL for managing the resource. |
| `owner-token` | Owner token (masked in logs). Persist to a secret to manage/redeploy the resource. |
| `id` | Resource id. |
| `namespace` | Namespace the resource was published to. |
| `expires-at` | Expiry timestamp. |

## Public or unlisted

- **`namespace: public`**: public pages, sites and files are listed in the public gallery and the sitemap, so Google, Bing and AI search can find and index them and people can discover them. Use it for anything meant to be found or shared: docs, guides, demos, portfolios, reports, landing pages. Public pages are served right on the brewpage.app domain, which gives them the strongest reach in search; a page whose code needs its own origin (cookies, storage) gets its own subdomain automatically. Anyone can find and read a public page: never put secrets, tokens or personal data there.
- **`namespace` empty (default)**: the action publishes to a per-repo namespace derived from the repository (`GITHUB_REPOSITORY`, on SourceCraft `SOURCECRAFT_REPO_URL`; e.g. `octo-org-my-repo`). It is unlisted and not indexed; anyone who has the link can still open it. Use `password` to restrict access.
- Any other value is a custom namespace and behaves like the default. Discovery is per namespace, so changing it starts a new publication (`mode: auto`).

## Hosting and access

NEW publications carry `routingCohort=new-v1`; existing OLD publications keep their URLs and are read-only. Every NEW site uses one dedicated publication host for its complete bundle. NEW resources in custom namespaces also require a dedicated host. NEW public non-sites default to Promotion on the main BrewPage URL; password protection does not force a dedicated host. This action uses server defaults and exposes no delivery-mode input; its `mode` input controls create/update operations.

Namespace, password protection and delivery mode are independent. A password protects access and hides the resource from the gallery in either namespace. Eligible public HTML, sites and files may receive `X-Robots-Tag: all` on native hosts; unlisted, protected or otherwise ineligible responses retain `noindex, nofollow`. Crawler access restrictions apply separately; `public` does not guarantee search indexing or ranking.

Use the `url` output exactly as returned by the server. Do not reconstruct a hostname from the resource id or append passwords to NEW links. NEW protected browser links use the trusted top-level `unlock.brewpage.app` gateway; automated readers use the existing apex API with `X-Password`. Owner/API links remain on the main BrewPage host, and OLD links stay unchanged.

## Usage

Four ways to publish, simplest first. All examples reference the action as `kochetkov-ma/brewpage-action@v1`.

### 1. Just publish (simplest, one-off)

Use this for a quick one-off preview. You pass only `path` (and optionally `kind`). No owner token.

```yaml
- name: Publish HTML report
  id: brewpage
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./report.html

- run: echo "Published to ${{ steps.brewpage.outputs.url }}"  # on brewpage.app
```

**Requests made:** `GET /api/owner-token` (mints a fresh token), then a `POST` create (`/api/html`, `/api/sites`, or `/api/files` depending on kind).

**What happens:** the action submits a create request and uses the server-returned resource identity and URL, which may belong to an existing publication. The freshly minted `owner-token` is masked in the log and exposed as the `owner-token` output. If you want to keep updating the same URL later, save the token -- see the next scenario.

### 2. Generate an owner token once (setup for reuse)

This is the one-time prerequisite for scenarios 3 and 4. It is not an action call of its own -- just get a token and store it as the repo secret `BREWPAGE_OWNER_TOKEN`. The `owner-token` is the only credential that can update or delete the resource on [brewpage.app](https://brewpage.app); lose it and the resource is unmanageable.

Optional: sign in free (Google, GitHub, Telegram or email) at <https://account.brewpage.app> to never lose your pages or tokens and to mint tokens that never expire. Not needed to publish.

**Option A -- mint a token directly and paste it into a secret:**

```bash
curl -fsS https://brewpage.app/api/owner-token
# Copy the token, then in your repo: Settings -> Secrets -> New secret
#   Name: BREWPAGE_OWNER_TOKEN   Value: <the token>
```

**Option B -- run scenario 1 once and persist the `owner-token` output.** This `gh secret set` needs a token with `secrets:write` (e.g. a fine-grained PAT in `GH_PAT`):

```yaml
- name: First publish (mints the token)
  id: brewpage
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./report.html

- name: Persist owner token as a secret
  env:
    GH_TOKEN: ${{ secrets.GH_PAT }}
    OWNER_TOKEN: ${{ steps.brewpage.outputs.owner-token }}
  run: gh secret set BREWPAGE_OWNER_TOKEN --body "$OWNER_TOKEN"
```

### 3. Redeploy to a known resource (fastest -- one request)

Use this when you already created the resource (manually or in an earlier run) and know its `namespace` and `id`. This is the most efficient redeploy. You pass `owner-token` + `namespace` + `update-id`.

```yaml
- name: Redeploy report
  id: brewpage
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./report.html
    owner-token: ${{ secrets.BREWPAGE_OWNER_TOKEN }}
    namespace: my-namespace
    update-id: ${{ vars.BREWPAGE_ID }}
```

**Requests made:** exactly one -- `PUT /api/{html|sites}/{ns}/{id}` with header `X-Owner-Token`. No mint, no gallery discovery (`update-id` short-circuits everything).

**What happens:** the content is replaced in place at the same URL on [brewpage.app](https://brewpage.app). The `owner-token` must own the resource (otherwise `403`), and `ns`+`id` must already exist (otherwise `404` -- `PUT` does not create). Files are immutable: `kind: file` has no `PUT`, so a new resource is created instead. An old publication (made before 5 October 2026) is read-only and answers `409` (`OLD_PUBLICATION_READ_ONLY`): the step fails and asks you to remove `update-id` (`mode: auto` then creates a new resource) or point it at a new publication.

### 4. Full-auto redeploy (most automatic, one extra request)

Use this when you just want "publish and keep one stable URL" without tracking the id. This is the default `mode: auto`. You pass `owner-token` + `path`; `namespace` is optional and defaults to a deterministic per-repo slug (derived from `GITHUB_REPOSITORY`, on SourceCraft `SOURCECRAFT_REPO_URL`).

```yaml
- name: Publish (auto-republish)
  id: brewpage
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./report.html
    owner-token: ${{ secrets.BREWPAGE_OWNER_TOKEN }}

- run: echo "Stable URL: ${{ steps.brewpage.outputs.url }}"
```

**Requests made:** `GET /api/gallery?mine=true` with header `X-Owner-Token` (discovers your resource by namespace+kind), then `PUT` if one is found, or a `POST` create on the first run.

**What happens:** the first run finds nothing and creates the resource; every later run finds it and `PUT`s over it -- same URL on [brewpage.app](https://brewpage.app). Old publications (made before 5 October 2026) are read-only and never matched, so the first run creates a new resource and later runs update that one. If several resources match the same namespace+kind, it updates the oldest and warns (pass `update-id`, scenario 3, to be explicit). Files always create (immutable). A freshly minted token skips discovery.

```
  mint owner-token once          (GET /api/owner-token, or read run #1 output)
            |
            v
  run #1: no resource yet  -----> POST  -> create resource (stable URL)
            |
            v
  run #2..N: discover by owner --> GET /api/gallery?mine=true
            (match namespace + kind)
            |
            v
                            -----> PUT same resource (URL unchanged)
```

### Publish a multi-file site (directory)

```yaml
- name: Publish Playwright report
  id: brewpage
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./playwright-report
    kind: site
    entry: index.html

- run: echo "Site live at ${{ steps.brewpage.outputs.url }}"  # on brewpage.app
```

### Publish a single file

```yaml
- name: Publish artefact
  uses: kochetkov-ma/brewpage-action@v1
  with:
    path: ./dist/bundle.zip
    kind: file
```

> Reference the action by major tag (`@v1`) or an exact `@vX.Y.Z` -- never `@main`. Pin every other `uses:` to an exact version too.

## SourceCraft / GitVerse

Both Russian code hosts run GitHub Actions; neither documents which `runs.using` runtimes it supports. This action runs on `node24`, so the runner must provide Node 24 for JavaScript actions. Since v1.2.5 the action needs no GitHub-only environment:

- `namespace` defaults to a slug of `GITHUB_REPOSITORY`, and on SourceCraft of `SOURCECRAFT_REPO_URL` ([predefined variables](https://sourcecraft.dev/portal/docs/en/sourcecraft/ci-cd-ref/predefined-variables)). A runner with neither omits `ns`, so each run creates a new publication in the server's default private namespace; set `namespace` to keep one URL across runs. GitVerse documents no repository variable, so its example sets `namespace`.
- The job summary is written only when the runner provides `GITHUB_STEP_SUMMARY`; otherwise the link (and a note when a new owner token was minted) goes to the log.

**SourceCraft** runs GitHub Actions as `action:` cubes on cloud workers ([docs](https://sourcecraft.dev/portal/docs/ru/sourcecraft/concepts/gh-actions)) and takes secrets as `${{ secrets.<name> }}`. `.sourcecraft/ci.yaml`:

```yaml
on:
  push: publish-report

workflows:
  publish-report:
    tasks:
      - name: publish
        cubes:
          - name: brewpage
            action: kochetkov-ma/brewpage-action@v1.3.0
            with:
              path: ./report.html
              owner-token: ${{ secrets.BREWPAGE_OWNER_TOKEN }}
```

**GitVerse** reads workflows from `.gitverse/workflows/` with GitHub Actions syntax ([docs](https://gitverse.ru/docs/cicd/faq)). It resolves `owner/repo` actions on gitverse.ru (its `actions/checkout` is a copy of the GitHub one), so the step uses the GitVerse copy of this action, `brewpage/brewpage-action`, which this repository's mirror workflow keeps in sync (tags included). `.gitverse/workflows/brewpage.yml`:

```yaml
name: Publish report
on:
  push:
    branches: [main]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7.0.1
      - name: Publish to BrewPage
        id: brewpage
        uses: brewpage/brewpage-action@v1.3.0
        with:
          path: ./report.html
          namespace: my-project-reports
          owner-token: ${{ secrets.BREWPAGE_OWNER_TOKEN }}
      - run: echo "Published to ${{ steps.brewpage.outputs.url }}"
```

Where the action cannot run, one `curl` step publishes the same file: `answer=$(curl -fsS -X POST 'https://brewpage.app/api/files?ns=my-project-reports' -H "X-Owner-Token: $BREWPAGE_OWNER_TOKEN" -F 'file=@report.html') && printf '%s' "$answer" | jq -r .link` (`.html` and `.md` files become pages). Print only `link`: the answer also carries the private manage link, and anyone who has it can edit or delete the page.

## Related

- [brewpage.app](https://brewpage.app): the hosting service; [API guide](https://brewpage.app/api); [OpenAPI docs](https://kochetkov-ma.github.io/brewpage-openapi/)
- [brewpage-openapi](https://github.com/kochetkov-ma/brewpage-openapi): OpenAPI contract and the `brewpage-mcp` MCP server ([npm](https://www.npmjs.com/package/brewpage-mcp))
- [brewpage-cookbook](https://github.com/kochetkov-ma/brewpage-cookbook): interactive recipes published on BrewPage
- [brewpage-templates](https://github.com/kochetkov-ma/brewpage-templates): code of the 27 official templates, one HTML file each, such as games, forms, polls and planners that save what visitors enter
- [brewpage-obsidian](https://github.com/kochetkov-ma/brewpage-obsidian): Obsidian plugin that publishes notes ([Obsidian community](https://community.obsidian.md/plugins/brewpage-publisher))
- [brewpage-browser-extension](https://github.com/kochetkov-ma/brewpage-browser-extension): browser extension that publishes pages, selections and files
- [brewpage-codex-plugin](https://github.com/kochetkov-ma/brewpage-codex-plugin): Codex plugin with the publishing skill and remote MCP
- [brewpage-publish-plugins](https://github.com/kochetkov-ma/brewpage-publish-plugins): publishing plugins for AI coding tools and the n8n node ([npm](https://www.npmjs.com/package/n8n-nodes-brewpage))
- [langchain-brewpage](https://github.com/kochetkov-ma/langchain-brewpage): LangChain tools ([PyPI](https://pypi.org/project/langchain-brewpage/))
- [llama-index-tools-brewpage](https://github.com/kochetkov-ma/llama-index-tools-brewpage): LlamaIndex tool spec ([PyPI](https://pypi.org/project/llama-index-tools-brewpage/))
- [brewcode.app](https://brewcode.app): home site of the Brew family of developer tools

Support: [info@brewpage.app](mailto:info@brewpage.app)

## Releases (maintainer note)

Versioning is tag-based:

1. Bump the version in `package.json`.
2. Create an annotated tag and push it: `git tag -a vX.Y.Z -m "..."` then `git push origin main && git push origin vX.Y.Z`.
3. The tag push triggers `release.yml`: checkout, `npm ci`, lint, test, build, verify the committed `dist/` matches a fresh rebuild (fails on drift), create the GitHub Release ([softprops/action-gh-release](https://github.com/softprops/action-gh-release)), and force-move the major tag `v1` to the released commit so `@v1` consumers auto-update.
4. The action is listed on the GitHub Marketplace as [Publish to BrewPage](https://github.com/marketplace/actions/publish-to-brewpage), first published with `v1.1.2`. Publishing a release there is a manual maintainer step in the Release UI, not part of `release.yml`: after each release, check that the listing shows the new version.

`@v1` is the stable consumer ref and tracks released `v1.x` versions. Check the repository's releases for the current exact version.

## License

MIT -- see [LICENSE](./LICENSE).

---

Also by the author: [Yasna](https://yasna.bot) -- a personal AI assistant for work and family in Telegram and MAX.
