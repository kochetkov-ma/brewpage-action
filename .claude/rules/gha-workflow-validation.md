---
paths:
  - "action.yml"
  - ".github/workflows/*.yml"
  - "src/**/*.ts"
last_updated: "2026-12-24"
update_every: 7d
---

# CI Checks & Validation

## CI Checks

| # | Check | Command | Pass |
|---|-------|---------|------|
| 1 | YAML syntax | `npx --no-install js-yaml action.yml > /dev/null` | Parses cleanly |
| 2 | Metadata | Check each of `name`, `description`, and `runs` at the top level of `action.yml` | All 3 keys present |
| 3 | Lint | npm run lint | No ESLint errors |
| 4 | Test | npm test | All TS tests pass |
| 5 | Build | npm run build | dist/index.js created |
| 6 | check-dist | `git status --porcelain -- dist/` after the rebuild | Empty output, including no new bundle files |

CI and check-dist run only on `pull_request` and `workflow_dispatch`. Both may stop after checking changed paths for PRs limited to `AGENTS.md`, `CLAUDE.md` or both. Other PRs and manual runs require full CI and bundle verification.

## Release Checks

| Trigger | Output |
|---------|--------|
| Push v* tag | `release.yml` runs `npm ci`, lint, tests, build and the `dist/` drift check before creating the Release and moving `v1`. No separate CI or check-dist run. |
| After each Release | MKT listing shows the new tag (publish = manual owner step, `gha-marketplace-release.md`) |

## Smoke Test

Before release: add workflow_dispatch calling uses: ./ locally. Verify outputs, no credential leaks (core.setSecret working).

## Hard Rules

Only the guide-only PR exception above permits CI and check-dist to skip validation. Full runs require YAML, metadata, lint, tests and bundle verification. Never commit without a passing check-dist or bypass release CI.
