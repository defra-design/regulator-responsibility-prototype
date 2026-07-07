---
phase: 33-cross-process-caseworker-work-queue
plan: 02
subsystem: api
tags: [express, session, casework, work-queue, nunjucks-route]

# Dependency graph
requires:
  - phase: 33-01
    provides: casework-queue.js pure lib (buildQueue, filterByProcess, taskLabelFor, reviewSectionFor)
  - phase: 32-allocation
    provides: cw-caseworker-assignments seed + casework-allocation.filterKnownKeys whitelist
  - phase: 30
    provides: casework-engine.buildAllCases() cross-process case model
provides:
  - getQueueData(req) builder composing the Plan 01 lib into a plain queue data object
  - GET /caseworking/casework/queue route under the caseworker persona
  - ?view=caseworker redirect into the queue (single caseworker entry point)
  - mark-actioned demo stub (whitelist ?case= then drop + flash)
  - cw-actioned-cases + cw-action-flash session keys
affects: [33-03, phase-35-deep-link-round-trip]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Route composes the Phase 01 pure lib (buildQueue/filterByProcess) — no filter/sort reimplemented in the route"
    - "Whitelist-then-write-then-redirect: ?process= against PROCESS_META keys, ?case= via filterKnownKeys (T-33-01)"
    - "Same-origin hrefs only — reviewHref/openHref built from a fixed version-prefixed base + section-token map (T-33-02)"

key-files:
  created: []
  modified:
    - app/routes/v3/casework.js

key-decisions:
  - "?view=caseworker redirects to /caseworking/casework/queue so both entry points land on the same page (RESEARCH Open Question 2)"
  - "mark-actioned is a demo STUB (D-11) — records the case as actioned + flash; Phase 35 replaces it with the real deep-link return trip"
  - "reviewHref prefers the signal's own href, else builds openHref + &section= from reviewSectionFor (QUEUE-04)"

patterns-established:
  - "getQueueData mirrors getCasesData shape (cases/filterProcess/filterProcessLabel/successBanner/activeNav) but drops all assign concerns"
  - "One-shot ACTION_FLASH read-then-deleted on queue render, mirroring the ASSIGN_FLASH idiom"

requirements-completed: [QUEUE-01, QUEUE-02, QUEUE-04, QUEUE-05, QUEUE-06]

# Metrics
duration: 10min
completed: 2026-07-07
---

# Phase 33 Plan 02: Caseworker work-queue route wiring Summary

**Wired the verified Phase 01 queue lib into the running app: getQueueData builds cs-cw-01's allocated, non-actioned, severity-first queue with per-row taskLabel/openHref/reviewHref, exposed at GET /caseworking/casework/queue plus a mark-actioned demo stub.**

## Performance

- **Duration:** ~10 min
- **Completed:** 2026-07-07
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments
- `getQueueData(req)` composes `casework-queue.buildQueue` + `filterByProcess` (logic delegated to the lib, never reimplemented inline) and returns a plain data object — no HTML built in the route.
- Two new `cw-` session keys (`cw-actioned-cases`, `cw-action-flash`) added to the single-source-of-truth `SESSION_KEYS`.
- `GET /caseworking/casework/queue` renders `caseworker.njk` under the caseworker persona (applied FIRST so the allocated-to-me filter reads the right user).
- `?view=caseworker` redirects to the queue (version-prefixed) so both entry points converge.
- `mark-actioned` STUB whitelists `?case=` via `filterKnownKeys` before any session write, drops the case + sets the one-shot flash, and redirects version-prefixed.

## Task Commits

Each task was committed atomically (staging only `app/routes/v3/casework.js`):

1. **Task 1: Session keys, maps, getQueueData builder** - `a530238` (feat)
2. **Task 2: Queue route, ?view=caseworker redirect, mark-actioned stub** - `c0172a8` (feat)

**Plan metadata:** committed separately with this SUMMARY + STATE + ROADMAP.

## Files Created/Modified
- `app/routes/v3/casework.js` - Added ACTIONED/ACTION_FLASH session keys, the getQueueData builder, the queue route, the caseworker-entry redirect, and the mark-actioned demo stub.

## Decisions Made
- **?view=caseworker → redirect** to `/caseworking/casework/queue` rather than rendering inline, so the caseworker entry point is a single canonical route (RESEARCH Open Question 2).
- **mark-actioned kept a STUB** (D-11): it records the case as actioned and sets the flash for the demo drop-out; the real deep-link round-trip is deferred to Phase 35 (out of scope here). No POST/form, confirmation dialog, or per-process review journey added.
- **reviewHref precedence**: prefer the case signal's own `href`; otherwise build a same-origin `openHref + '&section=' + reviewSectionFor(process)` (QUEUE-04, T-33-02).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- The full-suite regression run (`npm test`) reports 15 failures across `tests/lib/companies-house.test.js` (5) and `tests/lib/coc-utils.test.js` (10). Confirmed pre-existing and unrelated: neither suite imports casework, and both fail identically against the pre-Task-1 casework.js. Logged in `deferred-items.md` (already recorded in 33-01). Phase 33's own `tests/lib/casework-queue.test.js` (13 tests) stays green.
- A `git stash` used to run a clean-checkout regression comparison temporarily shelved the uncommitted Task 2 edits; they were recovered intact via `git stash pop stash@{0}` (verified base matched, applied cleanly) before committing.

## Threat Model Compliance
- **T-33-01 (input validation):** `?process=` strict-equality-whitelisted against `PROCESS_META` keys before filtering; `?case=` whitelisted via `casework-allocation.filterKnownKeys` against `buildAllCases()` keys before the session write. Unknown values are dropped.
- **T-33-02 (open redirect):** all hrefs and the mark-actioned redirect are same-origin relative paths from a fixed `'/' + version + '/caseworking/...'` prefix + section-token map. No user-supplied URL interpolated.

## Isolation (E2E-03)
- Only `cw-*` session keys touched.
- Cross-module requires limited to `casework-engine`, `casework-queue`, `casework-allocation`. No CoC main / CoC allocation / manage-* imports. No new batch-assign / multi-select wiring (`assign-selected` count unchanged at 3, all pre-existing).

## Next Phase Readiness
- The queue route renders `v3/caseworking/casework/caseworker.njk`, which Plan 03 builds — the data contract (row fields `key`, `orgName`, `orgId`, `process`, `processLabel`, `period`, `tag`, `severity`, `flagged`, `assigneeName`, `taskLabel`, `openHref`, `reviewHref` plus `filterProcess`/`filterProcessLabel`/`successBanner`) is now stable for the template.
- mark-actioned round-trip and any real "Start next" pull button remain deferred (Phase 35).

## Self-Check: PASSED
- FOUND: app/routes/v3/casework.js
- FOUND commit a530238 (Task 1)
- FOUND commit c0172a8 (Task 2)
- `getQueueData` + `cw-actioned-cases` + `require('../../lib/casework-queue')` all present
- `npx jest tests/lib/casework-queue.test.js` → 13 passed

---
*Phase: 33-cross-process-caseworker-work-queue*
*Completed: 2026-07-07*
