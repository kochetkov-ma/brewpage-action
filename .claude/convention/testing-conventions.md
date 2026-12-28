---
doc_type: llm
version: "8.6.0"
content_version: "8.6.0"
generated_by: "brewcode:convention-setup"
last_updated: "2026-12-22"
code_read: "2026-12-22"
update_every: 7d
---
# Testing conventions

## Bases and helpers

| Need | Copy from | Trap |
|---|---|---|
| Form of every test | `__tests__/api.discover.test.ts` | three `//` lines GIVEN, WHEN, THEN above the `it` or the group of `it`s they cover (6 of 8 files); the name states the behaviour in present tense, never "should" |
| Replace a module | `__tests__/detect.test.ts` | ESM: `jest.unstable_mockModule` first, then `await import` of the source; `jest.mock` or a static import gets the real module |
| Test `run()` | `__tests__/main.runners.test.ts::publishWith` | `run` catches its errors, a broken mock ends in `setFailed`; compare one observed object that includes the `setFailed` calls |
| New toolkit function in `src/main.ts` | `__tests__/main.runners.test.ts::mockCore` | no shared helper: add it to `mockCore` in `__tests__/main.test.ts` and `__tests__/main.routing.test.ts` too |
| Runner environment | `__tests__/main.runners.test.ts::RUNNER_KEYS` | CI sets the real `GITHUB_REPOSITORY` and `GITHUB_STEP_SUMMARY`: set or delete them in every `run()` test; without the second no summary is written |
| Request body, multipart, HTTP errors | `__tests__/api.site.test.ts` | real `Response` and temporary folder, no module mocks; restore `global.fetch` and remove the folder in `afterEach` |
| New function in `src/api.ts` | `__tests__/api.user-agent.test.ts` | one line in its `it.each` table |
| Change the summary text | `__tests__/summary.test.ts` | one test compares the full ordered list of `addRaw` texts |
| State of mocks between tests | `jest.config.js::clearMocks` | clears calls only; `mockReturnValue` and `mockImplementation` leak into the next test, so set them in each |

## Do not copy

| Seen in | Why | Instead |
|---|---|---|
| `mockClear()` calls in `__tests__/main.routing.test.ts` | `clearMocks` already does it before each test | leave them out |
| Data without `action` in `__tests__/summary.test.ts` | breaks `SummaryData`, yet jest passes: a green run does not prove the types | the complete object in its `profile hint` test |
