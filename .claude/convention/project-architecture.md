---
doc_type: llm
version: "8.6.0"
content_version: "8.6.0"
generated_by: "brewcode:convention-setup"
last_updated: "2026-12-22"
code_read: "2026-12-22"
update_every: 7d
---
# Project architecture

## Where things live

| Surface | Path | Note |
|---|---|---|
| Inputs, outputs, log lines, masking | `src/main.ts` | only file that imports the toolkit at run time; `src/summary.ts` gets it as a parameter |
| HTTP | `src/api.ts` | only file that calls `fetch`; knows nothing of inputs or modes |
| Kind and namespace rules | `src/detect.ts` | environment comes in as an argument |
| Release page text | `.github/release-notes-header.md` | only `__TAG__` is replaced; kept out of `.github/workflows/release.yml` because GitHub would evaluate its expression snippet there |

## Build, generated code, migrations

| What | Path | Trap |
|---|---|---|
| Version bump | `package.json` | the version is compiled into `dist/index.js`: run the build after the bump and commit both, or the tag run refuses to release; also bump `package-lock.json` and the two exact refs in `README.md` |
| Type check | `tsconfig.json` | CI has no `tsc`, Rollup only warns on a type error, jest passes with type errors in 5 test files; run `npx --no-install tsc --noEmit -p tsconfig.json` |
| Compiler options for tests | `jest.config.js` | inline options are merged over `tsconfig.json`: keys set inline (module, `bundler` resolution) win, the rest comes from there |
| Formatting | `package.json` | neither CI nor `npm run all` runs `format:check`; run it by hand |
| YAML check in CI | `.github/workflows/ci.yml` | `js-yaml` is no direct dependency, it arrives through jest; a jest upgrade can remove it |
| Shortcut for guide-only PRs | `scripts/check-guide-only.sh` | CI runs the copy of the base commit, so an edit acts only after merge; needs `fetch-depth: 2`; the file list stands in `.github/workflows/ci.yml` and `.github/workflows/check-dist.yml` |

## Naming (only where it differs from the language norm)

| Kind | Example | Rule |
|---|---|---|
| Test file | `__tests__/main.routing.test.ts` | `<source file>.<aspect>.test.ts`; a new aspect gets a new file (5 of 8) |
| API write function | `src/api.ts::postHtml` | `post*` and `put*` = HTTP verb plus resource; the same name is the prefix of its error message |

## Deliberate deviations

| Path | Why it stays |
|---|---|
| `src/main.ts::JEST_WORKER_ID` | the module runs itself on import except under jest; importing it from a script publishes |
| `src/summary.ts::coreModule` | the toolkit is a parameter, so its test needs no module mock |
| `.github/workflows/mirrors.yml` | a failed mirror push only warns and the run stays green; read the warning, not the status |
