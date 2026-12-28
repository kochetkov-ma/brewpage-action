---
paths:
  - "action.yml"
  - ".github/workflows/release.yml"
last_updated: "2026-12-24"
update_every: 7d
---

# Marketplace Release — Automated

Listed on Marketplace since v1.1.2. Only the owner publishes a Release there (Publishing #2-4).

## Tagging

Bump the version in `package.json` before creating the repository-wide annotated tag `vX.Y.Z`. Keep `v1` on the latest `v1.*` release so Marketplace consumers using `@v1` update automatically.

## Publishing

| # | Step |
|---|------|
| 1 | Push tag vX.Y.Z → CI runs `npm ci`, lint, tests and build, then checks `dist/` for drift before creating the Release and moving v1. |
| 2 | Marketplace publish = checkbox "Publish this Action to the GitHub Marketplace" on the Release edit page; only a signed-in browser can tick it → owner step, never CI or an agent. MKT ToS accepted with v1.1.2 |
| 3 | GitHub validates action.yml of the Release's tag, not of main: name, description under 125 characters, branding (icon+color). Validation fails → fix action.yml, cut a new tag |
| 4 | After each Release: open the listing URL, confirm it shows the new tag; missing → owner ticks the checkbox (#2) |

## Release Metadata

| Item | Value |
|------|-------|
| Notes | Summary of changes |
| URL | https://github.com/marketplace/actions/publish-to-brewpage (Releases: https://github.com/kochetkov-ma/brewpage-action/releases) |
| Branding | icon: upload-cloud, color: purple |

## Commands

```bash
# ANNOTATED tag. `git push --follow-tags` skips lightweight tags -> release.yml never fires.
git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin main && git push origin vX.Y.Z
```
