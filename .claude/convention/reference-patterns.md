---
doc_type: llm
version: "8.1.1"
content_version: "8.1.0"
generated_by: "brewcode:convention-setup"
last_updated: "2026-12-22"
---
# Reference patterns

## BrewPage API client

| Work | Copy from | Keep / trap |
|---|---|---|
| New endpoint function | `src/api.ts::putSite` | `buildUrl`, `USER_AGENT` header, `ensureOk(response, '<function name>')`; then add a line to the table in `__tests__/api.user-agent.test.ts`, nothing else notices a missing header |
| Query parameters | `src/api.ts::buildUrl` | drops `undefined` and `''`, so an unset input is omitted and the server default applies; never send a placeholder |
| Non-2xx answer | `src/api.ts::ensureOk` | only place that turns the 409 into `OldPublicationReadOnlyError`; an own `response.ok` check loses the create-instead path in `src/main.ts::publish` |
| Multipart directory upload | `src/api.ts::buildSiteForm` | `files` and `paths` pair by position, append both in one loop, POSIX separators; symlinks are skipped silently |
| Lookup that may fail | `src/api.ts::discoverOwnResource` | never throws: any error is `unavailable`, which mode auto treats like `none` and creates a new resource without a warning |

## Action flow

| Work | Copy from | Keep / trap |
|---|---|---|
| New input | `src/main.ts::PublishArgs` | read in `run`, passed by hand through `PublishArgs` to `create`; besides content and target `update` sends only ttl plus entry (sites) or format (pages), so decide what a PUT does with it |
| Optional text input | `src/main.ts::optional` | the toolkit returns `''` for an unset input; convert to `undefined` before any `??` |
| New failure | `src/main.ts::resolveTargetId` | throw an `Error` that names the input to change; only the catch in `run` calls `setFailed`, because it applies `fail-on-error` |
| New summary line | `src/summary.ts::buildSummary` | runs only with `GITHUB_STEP_SUMMARY`; what every runner must see also goes to the log branch in `src/main.ts::run` |
| Support another CI system | `src/detect.ts::repositoryFromEnv` | returns `owner/repo` from the passed env, `undefined` if unknown; add its variables to `RUNNER_KEYS` in `__tests__/main.runners.test.ts` |

## Do not copy

| Seen in | Why | Instead |
|---|---|---|
| `src/detect.ts::detectKind` | casts an explicit kind unchecked: `kind: md` is uploaded as a binary file | compare with the allowed values, as `src/main.ts::parseMode` does |
