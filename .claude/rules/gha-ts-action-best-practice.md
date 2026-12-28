---
paths:
  - "src/**/*.ts"
  - "action.yml"
  - ".github/workflows/*.yml"
  - "package.json"
last_updated: "2026-12-24"
update_every: 7d
---

# TypeScript Action Best Practices

Node24 action (runs.using: node24, main: dist/index.js) with REST API publish.

## Implementation

| # | Practice | Why |
|---|----------|-----|
| 1 | Keep testable logic and input validation in TS/JS | The Node action has no composite bash steps |
| 2 | After `src/` changes, run `npm run build` and commit `dist/` with the source | check-dist catches changed and new bundle files |
| 3 | Use native fetch/FormData/Blob (Node 24) | Zero HTTP deps, @actions/core only |
| 4 | core.setSecret(token) before setOutput/log/summary | Retroactive masking impossible |
| 5 | Write the UI summary via `core.summary` only when `GITHUB_STEP_SUMMARY` is set. Otherwise log the link. | In either channel, announce a freshly minted token without revealing its value. |

## Inputs/Outputs

| # | Rule |
|---|------|
| 1 | Keep action.yml, README.md, CLAUDE.md in sync. Update all three together |
| 2 | Each input: req/default/description. Each output: core.setOutput(key, value) |
| 3 | `update-id` takes precedence. Otherwise `create` uses POST, while `auto` and `update` can discover a target by namespace and kind with a persisted `owner-token`. |
| 4 | PUT resolved HTML/markdown or site targets. Without a target, `update` fails and `auto` uses POST. Files use POST even with a resolved target. |

## Versions

| # | Artifact | Bad | Good |
|---|----------|-----|------|
| 1 | Workflow uses: | @latest, @v6, @main | @vX.Y.Z exact |
| 2 | package.json | ^3.0.0, ~2.1.0 | 3.0.1 exact |

## Marketplace

| # | Rule |
|---|------|
| 1 | action.yml: name, description, branding (icon+color) — all 3 required |
| 2 | Release: tag vX.Y.Z → auto-move v1 for @v1 consumers |

## Hard Rules

!=regress to composite | !=skip dist/ | !=external HTTP lib | !=mask after output written
