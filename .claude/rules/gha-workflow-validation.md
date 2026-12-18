---
paths:
  - "action.yml"
  - ".github/workflows/*.yml"
  - "src/**/*.ts"
---

# CI Checks & Validation

YAML syntax, metadata, lint, test, build, check-dist sync.

## CI Checks

| # | Check | Command | Pass |
|---|-------|---------|------|
| 1 | YAML syntax | `npx --no-install js-yaml action.yml > /dev/null` | Parses cleanly |
| 2 | Metadata | Check each of `name`, `description`, and `runs` at the top level of `action.yml` | All 3 keys present |
| 3 | Lint | npm run lint | No ESLint errors |
| 4 | Test | npm test | All TS tests pass |
| 5 | Build | npm run build | dist/index.js created |
| 6 | check-dist | `git status --porcelain -- dist/` after the rebuild | Empty output, including no new bundle files |

CI and check-dist run on `pull_request` and `workflow_dispatch`. CI can stop after scope selection for PRs that change only `AGENTS.md` and `CLAUDE.md`. A tag push runs `release.yml` without a duplicate CI or check-dist run.

## Release Checks

| Trigger | Output |
|---------|--------|
| Push v* tag | Auto: build + Release + v1 move |
| After each Release | MKT listing shows the new tag (publish = manual owner step, `gha-marketplace-release.md`) |

## Smoke Test

Before release: add workflow_dispatch calling uses: ./ locally. Verify outputs, no credential leaks (core.setSecret working).

## Hard Rules

!=skip YAML/metadata/lint/tests | !=commit without check-dist passing | !=bypass CI on release
