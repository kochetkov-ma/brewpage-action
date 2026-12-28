---
last_updated: "2026-12-15"
update_every: 10d
---

# BrewPage GitHub Action

Read [CLAUDE.md](CLAUDE.md) for the shared implementation and release rules. Work on the Action, not the hosted service.

- For inputs and outputs, compare [action.yml](action.yml) with the [usage examples](README.md). Never print owner tokens or reconstruct reader links.
- For workflow edits, load the relevant [rules](.claude/rules/) and [TypeScript Action guide](.claude/agents/ts-action-developer.md).
- With Node 24, run `npm ci && npm run all`, then require empty output from `git status --porcelain -- dist/`. This catches tracked changes and new bundle files, as in [bundle verification](.github/workflows/check-dist.yml). For PRs limited to `AGENTS.md` and `CLAUDE.md`, CI and bundle verification can stop after checking the changed paths. Other PRs and manual verification run [full CI](.github/workflows/ci.yml). Setup maintenance excludes tags, releases and live uploads.
