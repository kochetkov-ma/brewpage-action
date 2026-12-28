---
paths:
  - "action.yml"
  - ".github/workflows/*.yml"
  - "package.json"
last_updated: "2026-12-24"
update_every: 7d
---

# Version Pinning — Strict Semver

Pin versions exactly in this repository for reproducibility. Consumers may use this action's published `@v1` tag.

## Rules

| # | Artifact | Bad | Good |
|---|----------|-----|------|
| 1 | Workflow uses: | @latest, @v6, @main | @vX.Y.Z exact |
| 2 | package.json | ^3.0.0, ~2.1.0 | 3.0.1 exact |
| 3 | Docker FROM | :latest, :edge | :X.Y.Z exact |

## Current Pins

Source: `.github/workflows/` and `package.json`; keep no copy here. List them (`version` = this package):

```bash
rg -n 'uses:|": "[~^]?[0-9]+\.[0-9]+\.[0-9]+"' .github/workflows package.json
```

## Before Pinning

1. Fetch latest from registry
2. Verify published release
3. Test if critical
4. Update all refs together

### Lookups

```bash
# GitHub Actions: curl -s https://api.github.com/repos/actions/setup-node/releases/latest | jq -r .tag_name
# npm: curl -s https://registry.npmjs.org/@actions%2Fcore/latest | jq -r .version
```

## When Bumping

1. Check registry
2. Update all references to the bumped dependency together wherever used in `package.json` or workflows
3. Test if breaking
4. Record reason in commit message

## Hard Rules

!=@latest | !=@main | !=^/~ in package.json | !=stale pins (security alerts bump immediately)
