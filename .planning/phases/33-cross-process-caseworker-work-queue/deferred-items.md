# Deferred items — Phase 33

Out-of-scope discoveries logged during execution. Not fixed (per executor scope boundary).

## Pre-existing test failures (unrelated to Phase 33)

Discovered during 33-01 full-suite regression run (`npm test`). These fail on files
untouched by Phase 33 and are unrelated to the casework-queue work:

- `tests/lib/companies-house.test.js` — 5 failing (CHAPI-02/03/04 mock-mode + caching).
- `tests/lib/coc-utils.test.js` — 10 failing (CoC obligation/materials helpers).

Phase 33's own suite (`tests/lib/casework-queue.test.js`, 13 tests) and the sibling
`tests/lib/casework-allocation.test.js` / `tests/lib/allocation.test.js` suites all pass
— the isolation criterion (E2E-03, no regression to the casework-allocation/allocation
suites) holds. These 15 failures predate this plan and are left for their owning teams.
