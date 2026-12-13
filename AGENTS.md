# BrewPage GitHub Action

Read [CLAUDE.md](CLAUDE.md) for the shared implementation and release rules. Work on the Action, not the hosted service.

- For inputs and outputs, compare [action.yml](action.yml) with the [usage examples](README.md). Never print owner tokens or reconstruct reader links.
- For workflow edits, load the relevant [rules](.claude/rules/) and [TypeScript Action guide](.claude/agents/ts-action-developer.md).
- With Node 24, run `npm ci && npm run all && git diff --exit-code -- dist/`. Check [CI](.github/workflows/ci.yml) and [bundle verification](.github/workflows/check-dist.yml). Setup maintenance does not include tags, releases or live uploads.
