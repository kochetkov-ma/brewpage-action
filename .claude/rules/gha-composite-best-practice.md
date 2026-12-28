---
paths:
  - "action.yml"
  - ".github/workflows/*.yml"
last_updated: "2026-12-24"
update_every: 7d
---

# REST Publish Best Practices

Publish directly via REST without a CLI.

## API Calls

| # | Practice | Why |
|---|----------|-----|
| 1 | Use Node 24 fetch + FormData + Blob | Zero deps, built-in |
| 2 | Reference SPEC (brewpage-openapi) for contract | SPEC = single source |
| 3 | POST /api/html or PUT /api/html/{ns}/{id} | Create or update HTML/markdown |
| 4 | POST /api/files only | Binary files are immutable. Warn and create a new file even with a resolved target ID. |
| 5 | POST /api/sites or PUT /api/sites/{ns}/{id} | Create or update multi-file sites (Playwright, static) |

## Credential Masking

Call `core.setSecret(ownerToken)` immediately, before writing the `owner-token` output, logs or summary. Masking only redacts subsequent output.

## Inputs/Outputs

| # | Rule |
|---|------|
| 1 | Keep action.yml, README.md, CLAUDE.md in sync |
| 2 | `update-id` wins. Otherwise `create` uses POST. For `auto` and `update`, discover by namespace and kind only with a persisted `owner-token` and a resolved namespace. |
| 3 | PUT a resolved HTML/markdown or site target with the owner token. If no target resolves or a discovered target returns a read-only 409, `auto` uses POST and `update` fails. A read-only 409 for an explicit ID always fails. |
| 4 | Write all `action.yml` outputs via `core.setOutput()`, including the returned `id` and masked `owner-token`. Pass the server's `link` unchanged to `url` and any summary. |

## Hard Rules

!=external publish lib | !=mask after output | !=remove action.yml metadata
