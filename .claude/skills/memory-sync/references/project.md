---
claude_line: "CLAUDE.md"
doc_type: llm
generated_by: "brewdoc:memory-sync-setup"
last_updated: "2026-12-22"
files_cksum: "writer.md:2068134966 checker.md:3712371119 docs-guide.md:2333789094 memory-guide.md:140935594 agent-audit.md:2171476681 prompting-guide.md:1497128404 hard-sync.md:1296415813 verify.sh:2827807113 SKILL.md:2379782963"
---
# What /memory-sync knows about this project

Documentation: context only
Language: English; other languages only as trigger words in descriptions
Emphasis: none

## Files

The first row that matches a file counts; a file without a row is edited by `general-purpose`.

| Files | Treatment | Owner | Why |
|---|---|---|---|
| `.claude/rules/gha-ts-action-best-practice.md` | edit | `ts-action-developer` | owns `src/`, tests and the bundle |
| `.claude/rules/gha-composite-best-practice.md` | edit | `ts-action-developer` | owns the REST calls |
| `.claude/rules/gha-marketplace-release.md` | edit | `ts-action-developer` | owns the release flow |
| `.claude/rules/gha-workflow-validation.md` | edit | `ci-mirrors-maintainer` | owns the pull request checks |

## Facts

| Claim | How to verify |
|---|---|
| Versions of the actions that the workflows use | `rg -n -o "uses: .*@v[0-9.]+" .github/workflows` |
| Node version in the workflows | `rg -n "node-version" .github/workflows` |
| Runtime and entry file of the action | `rg -n "using:\|main:" action.yml` |
| Events that start each workflow | `rg -n "^  (push\|pull_request\|workflow_dispatch\|workflow_run):" .github/workflows` |
| Mirror hosts | `rg -n "url: git@" .github/workflows/mirrors.yml` |
| Runtime dependencies | `rg -n -A2 "\"dependencies\"" package.json` |
| npm scripts and what `npm run all` contains | `rg -n -A9 "\"scripts\"" package.json` |
| Upper limit of `ttl-days` | `rg -n "MAX_TTL =" src/main.ts` |
| Default of each input | `rg -n -A3 "^  [a-z-]+:$" action.yml` |
| Names of inputs and outputs | `rg -n "^  [a-z-]+:$" action.yml` |
| Endpoints that the action calls | `rg -n "api/(owner-token\|html\|files\|sites\|gallery)" src/api.ts` |
| Form of the User-Agent | `rg -n "USER_AGENT =" src/api.ts` |
| `setSecret` stands before every `setOutput` | `rg -n "setSecret\|setOutput" src/main.ts` |
| Old publications are skipped in discovery | `rg -n "routingCohort" src/api.ts` |
| Exact versions in the README examples equal the package version | `rg -n "brewpage-action@v[0-9]+\.[0-9]+\.[0-9]+" README.md` |
| Guides that skip the full CI | `rg -n "AGENTS.md CLAUDE.md" .github/workflows` |

## House rules

| What | Rule |
|---|---|
| `[DICT: ...]` header | first line of `CLAUDE.md`; keep it, and use its abbreviations only in that file |
| Inputs and outputs | the tables in `CLAUDE.md` section 3 name the same inputs and outputs as `action.yml` and `README.md`; a difference in `action.yml` or `README.md` is reported, not corrected |
| Numbered sections and hard rules of `CLAUDE.md` | agents cite them by number: never renumber |
| `AGENTS.md`, `CLAUDE.md` | a pull request that changes only these two skips the full CI |
| Public repository | no home folder, e-mail address, private project or server in any file |
