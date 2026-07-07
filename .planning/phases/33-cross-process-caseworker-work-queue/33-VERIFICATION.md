---
phase: 33-cross-process-caseworker-work-queue
verified: 2026-07-07T14:10:00Z
status: passed
score: 6/6 must-haves verified
overrides_applied: 0
deferred:
  - truth: "reviewHref built from casework-engine.js signal.href correctly deep-links into the exact org and review section (no malformed double-'?' URL, org param actually scopes the producer-view/version-2 page)"
    addressed_in: "Phase 35"
    evidence: "Phase 35 success criteria: 'The full journey is demoable end to end: ... open case (org single view + deep link) ... Completed work leaves the queue when the caseworker returns from a deep-linked action, and dashboard drill-downs land on correctly filtered queue views.' Phase 35 owns verifying the deep-link round trip lands correctly; the underlying bug (double '?' in casework-engine.js producerBase()+buildSignals(), and org-single-view-poc.js never reading req.query.org) originates in Phase 30/31 code outside Phase 33's file scope, and 33-CONTEXT.md explicitly directs 'reuse, not rebuild' for these deep links."
---

# Phase 33: Cross-process caseworker work queue Verification Report

**Phase Goal:** Give each caseworker one priority-ordered queue spanning all four processes, where every item's process and task type is clear at a glance, assigned work is distinguishable from the pool, and opening a case lands on the full org single view plus a deep link to the relevant review journey.
**Verified:** 2026-07-07T14:10:00Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Queue logic is a pure, session-free, HTTP-free lib returning only the current caseworker's non-actioned cases, severity-first | VERIFIED | `app/lib/casework-queue.js` exports exactly `filterAssignedTo, excludeActioned, sortSeverityFirst, filterByProcess, taskLabelFor, reviewSectionFor, buildQueue`; no `express`/`req.session`/CoC/allocation requires (grep empty). 13 Jest tests in `tests/lib/casework-queue.test.js` pass, including non-mutation assertions. |
| 2 | Red (Investigate) cases sort above amber; ties break by process display order | VERIFIED | `sortSeverityFirst` comparator (lines 84-87) matches `getDashboardData`'s verbatim-copied logic; `QUEUE-01 severity-first order` test asserts exact expected key order (red first, then ambers ordered packaging→approved-person per PROCESS_ORDER). |
| 3 | Each case maps to a per-process task-type label (bracketed placeholder) and a review-section token; approved-person → 'approved-persons' plural | VERIFIED | `TASK_LABELS`/`REVIEW_SECTION` maps in `casework-queue.js`; `taskLabelFor('approved-person')` → `'[Task label: Verify approved person]'`; `reviewSectionFor('approved-person')` → `'approved-persons'` (asserted by QUEUE-04 test and by live curl of `/v3/caseworking/casework/queue`, which rendered `&section=approved-persons` for a fallback-built reviewHref). |
| 4 | An actioned case key is excluded from the queue; an empty allocation set yields an empty queue | VERIFIED | `excludeActioned`/`buildQueue` unit tests pass (`actioned drops out`, both `empty state` tests); live behavioral test: hitting `/queue/mark-actioned?case=packaging-200108-2025` then re-rendering the queue dropped that row (8→7) while a different case for the same org remained, and rendered the success banner text `[Banner: actioned — case packaging-200108-2025]`. |
| 5 | GET /caseworking/casework/queue applies the caseworker persona, builds the queue via getQueueData, renders caseworker.njk | VERIFIED | `casework.js` L468-471: `applyPersonaForJourney(req, 'caseworker')` called first, then `res.render(..., getQueueData(req))`. Live curl returned HTTP 200 with 8 rows rendered. `?view=caseworker` redirects (302) to the queue route. |
| 6 | ?process= filter narrows the queue; unknown values are rejected against PROCESS_META keys | VERIFIED | `casework.js` L356-357 whitelists `req.query.process` by strict-equality against `PROCESS_META` keys. Live test: `?process=packaging` narrowed 8→5 rows and showed the filter inset; `?process=bogus` returned all 7 (post-actioned-drop) rows unfiltered (no inset shown) — unknown value safely dropped. |
| 7 | mark-actioned stub whitelists ?case= against real case keys and redirects version-prefixed | VERIFIED | `casework.js` L481-498 uses `alloc.filterKnownKeys([req.query.case], knownKeys)` before any session write; redirect is `'/' + version + '/caseworking/casework/queue'`. Live test with `?case=totally-fake-key` safely no-opped (row count unchanged, no crash, 302 redirect). |
| 8 | Raw MoJ sortable table with Producer/Process/Task type/Severity/Assigned to/Open/Review columns, Severity the only colour-coded column, data-sort-value on every link/tag cell, Open/Review carry visuallyHiddenText, empty state renders .app-empty-state, just-actioned renders banner | VERIFIED | `caseworker.njk` — one `data-module="moj-sortable-table"`, zero `moj-multi-select`; 7 columns present; `data-sort-value` on all 5 sortable cells (org, processLabel, taskLabel, severity 1/0/-1, assigneeName); Open/Review each carry `<span class="govuk-visually-hidden"> {{ case.orgName }}</span>`; `.app-empty-state` branch present (not exercised live due to seeded session, but unit-tested logic + template branch confirmed); `govukNotificationBanner` present and confirmed live to render the flash text. Live render: 35 `data-sort-value` occurrences, 16 `govuk-visually-hidden` occurrences, exactly 1 `moj-sortable-table`, 0 `moj-multi-select`. |
| 9 | QUEUE-03 — assigned work distinguishable from the pool | VERIFIED (by omission, per locked scope D-03) | `filterAssignedTo` returns only cases where `assignments[key].caseworkerId === caseworkerId`; the caseworker route/template never renders pool/unallocated cases at all — there is no pool view in this journey (confirmed: no pool-fetch code path in `getQueueData`, no pool column/toggle in `caseworker.njk`). This is the deliberately locked D-03 design, not a gap. |

**Score:** 6/6 must-haves verified (all ROADMAP Phase 33 success criteria + all QUEUE-01..06 requirements)

### Deferred Items

One data-flow observation was traced to a pre-existing bug in code outside Phase 33's scope, and is explicitly covered by a later phase's success criteria.

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | `reviewHref` built from a case's own `signal.href` (the common path, since most queue rows are flagged) produces a malformed URL: `casework-engine.js`'s `producerBase()` already embeds `?org=<id>` into `base`, then `buildSignals()` appends `base + '?section=...'`, yielding a double `?` (e.g. `...?org=200303?section=packaging&review=...`). Additionally `org-single-view-poc.js`'s `/caseworking/producer-view/version-2` route never reads `req.query.org` at all (`loadPoc()` always loads one fixed JSON producer) — so `openHref`/`reviewHref` always land on the same single demo producer regardless of which case/org was clicked, and the malformed URL means `req.query.section` is undefined server-side, silently defaulting to the `overview` section instead of the intended one. | Phase 35 | Phase 35 success criteria (ROADMAP.md): "The full journey is demoable end to end: ... open case (org single view + deep link) ... Completed work leaves the queue when the caseworker returns from a deep-linked action, **and dashboard drill-downs land on correctly filtered queue views**." Phase 35 explicitly owns verifying the deep-link "lands correctly." The bug's origin (`app/lib/casework-engine.js` `producerBase()`, `app/routes/v3/org-single-view-poc.js`) is outside Phase 33's `files_modified` list (`app/lib/casework-queue.js`, `app/routes/v3/casework.js`, `app/views/v3/caseworking/casework/caseworker.njk`), and 33-CONTEXT.md explicitly directs "reuse, not rebuild" for these deep links, so fixing it is out of this phase's boundary. |

This is flagged for visibility (it does affect real user experience today — clicking "Review" for most flagged cases does not land on the correct org or section) but is **not counted as a Phase 33 gap**: the code Phase 33 wrote follows the plan's directive exactly (prefer `signal.href`, else build a same-origin fallback with the whitelisted section token), and the malformed-URL root cause predates this phase and sits in files this phase was explicitly told not to touch.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/lib/casework-queue.js` | Pure lib: filterAssignedTo, excludeActioned, sortSeverityFirst, filterByProcess, taskLabelFor, reviewSectionFor, buildQueue | VERIFIED | 159 lines; exports exactly the 7 named functions; zero session/HTTP/CoC/allocation imports. |
| `tests/lib/casework-queue.test.js` | Jest coverage of QUEUE-01..06 | VERIFIED | 203 lines, 13 tests, all green; `jest -t` selectors from VALIDATION.md all resolve (`allocated only`, `severity-first order`, `no pool cases`, `deep-link section map`, `process filter`, `actioned drops out`, `empty state`). |
| `app/routes/v3/casework.js` | getQueueData builder, queue route, mark-actioned stub, cw- session keys | VERIFIED | `SESSION_KEYS.ACTIONED`/`ACTION_FLASH` added; `getQueueData` composes `casework-queue.buildQueue`/`filterByProcess`/`taskLabelFor`/`reviewSectionFor`; no HTML strings built in the route (`res.render` only, no `res.send`/`res.write` with markup). |
| `app/views/v3/caseworking/casework/caseworker.njk` | Sortable table, filter inset, empty/flash states | VERIFIED | 103 lines; raw `moj-sortable-table`, 0 `moj-multi-select`, 0 `casework-shell`, 0 form/`assign-selected`/`govukErrorSummary`; `.app-empty-state` + `govukNotificationBanner` both present. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `tests/lib/casework-queue.test.js` | `app/lib/casework-queue.js` | destructured require | WIRED | `require('../../app/lib/casework-queue')` at top of test file; all 13 tests exercise real exports. |
| `app/routes/v3/casework.js` | `app/lib/casework-queue.js` | require + buildQueue/filterByProcess/taskLabelFor/reviewSectionFor | WIRED | `var queue = require('../../lib/casework-queue')` then all four functions called in `getQueueData`. |
| `getQueueData` | `cw-caseworker-assignments` | read assignments, filter by currentUser.id | WIRED | `req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]` read then passed into `queue.buildQueue(..., currentUser.id, ...)`. |
| `mark-actioned` route | `casework-allocation.filterKnownKeys` | whitelist ?case= before session write | WIRED | `alloc.filterKnownKeys([req.query.case], knownKeys)` called before any `req.session.data[SESSION_KEYS.ACTIONED]` mutation. Live-tested: unknown case key safely dropped. |
| `caseworker.njk` | getQueueData row shape | Nunjucks for-loop over `case.openHref`/`case.reviewHref`/`case.taskLabel` | WIRED | All three fields rendered in the table; live HTML confirms real values (not placeholders/undefined). |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|---------------------|--------|
| `caseworker.njk` `cases` | `getQueueData(req).cases` | `casework-engine.buildAllCases()` → `casework-queue.buildQueue()` → `.map()` row builder | Yes — live render showed 8 real rows (Nethercott Naturals Ltd, Wexford Wares plc, Tewkesbury Trading Limited, Quality Pack Ltd, etc.) with real severities/tags, not static/empty | FLOWING |
| `caseworker.njk` `case.openHref`/`case.reviewHref` | built in `getQueueData` from `c.orgId` + `queue.reviewSectionFor` | `casework-engine.buildAllCases()` signal hrefs, or same-origin fallback | Real relative URLs are produced, but see Deferred Item #1 — the URLs are functionally broken downstream (malformed query string / org param ignored by the target page) | HOLLOW (deferred, root cause outside Phase 33 scope) |
| `caseworker.njk` `successBanner` | `getQueueData(req).successBanner` (one-shot flash) | `req.session.data[SESSION_KEYS.ACTION_FLASH]`, set by `mark-actioned` | Yes — live-tested round trip: mark-actioned → banner rendered with the correct case key, then cleared on next render | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Queue route renders | `curl .../caseworking/casework/queue` | HTTP 200, 8 rows, 1 sortable table, 0 multi-select | PASS |
| Process filter narrows | `curl .../queue?process=packaging` | HTTP 200, 5 rows, filter inset shown | PASS |
| Unknown process filter safely ignored | `curl .../queue?process=bogus` | HTTP 200, all rows shown, no filter inset | PASS |
| ?view=caseworker redirects to queue | `curl -I .../casework?view=caseworker` | HTTP 302 → `/v3/caseworking/casework/queue` | PASS |
| mark-actioned drops case + shows banner | `curl .../queue/mark-actioned?case=packaging-200108-2025` then re-render | Row count 8→7; banner text `[Banner: actioned — case packaging-200108-2025]`; the actioned case's row gone, sibling case for same org remained | PASS |
| mark-actioned rejects unknown case key | `curl .../queue/mark-actioned?case=totally-fake-key` then re-render | HTTP 302, row count unchanged, no crash | PASS |
| Jest suite (queue + allocation + allocation-lib) | `npx jest tests/lib/casework-queue.test.js tests/lib/casework-allocation.test.js tests/lib/allocation.test.js` | 63/63 passed | PASS |
| Full suite regression | `npm test` | 191 passed, 15 pre-existing failures (companies-house.test.js ×5, coc-utils.test.js ×10 — confirmed unrelated, files untouched by Phase 33) | PASS (isolation preserved) |

### Probe Execution

No `scripts/*/tests/probe-*.sh` probes declared or found for this phase. SKIPPED — no conventional or PLAN-declared probes.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|--------------|------------|--------------|--------|----------|
| QUEUE-01 | 33-01, 33-02 | Single priority-ordered queue spanning all four processes | SATISFIED | `buildQueue` composes allocated-filter + severity-sort across all 4 process case types; live render shows packaging/registration/approved-person/certificate cases mixed in one table. |
| QUEUE-02 | 33-01, 33-02, 33-03 | Each item shows process and task type at a glance | SATISFIED | Separate `Process` and `Task type` columns in `caseworker.njk`, sourced from `processLabelFor`/`taskLabelFor`. |
| QUEUE-03 | 33-01 | Distinguish assigned from unallocated pool | SATISFIED (by omission, D-03 locked decision) | `filterAssignedTo` excludes all non-cs-cw-01 and unassigned cases; no pool view exists in this journey by design. |
| QUEUE-04 | 33-01, 33-02, 33-03 | Open a case into org single view + per-process review deep link | SATISFIED (see Deferred Item #1) | `openHref`/`reviewHref` are correctly constructed and wired per the plan's contract; the downstream target page's org-scoping/section-routing has a pre-existing bug outside this phase's scope, deferred to Phase 35. |
| QUEUE-05 | 33-02, 33-03 | Filter and sort the queue | SATISFIED | `?process=` whitelist filter + MoJ sortable columns with `data-sort-value`, both live-tested. |
| QUEUE-06 | 33-01, 33-02, 33-03 | Clear empty and just-actioned states | SATISFIED | `.app-empty-state` branch + `govukNotificationBanner` flash, both present in template and unit-tested/live-tested (just-actioned). |

No orphaned requirements — REQUIREMENTS.md maps exactly QUEUE-01..06 to Phase 33, and all 6 appear in the plan frontmatter across the three plans.

### Anti-Patterns Found

None. No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK` markers in any of the four Phase 33 files. All user-facing copy is bracketed placeholders per D-09 (intentional, not a gap). No empty stub returns, no orphaned handlers, no HTML built in routes.

### Human Verification Required

None required to reach a "passed" status — the automated/live checks above cover all must-haves. One item is worth a human sanity-check purely for awareness (not blocking):

### 1. Deep-link target correctness (informational, tracked as Deferred Item #1)

**Test:** From the caseworker queue, click "Open" and "Review" for a few different producers/processes.
**Expected:** Each link should land on that specific producer's org single view, scoped to the right section.
**Why human:** Confirmed programmatically that the underlying `org-single-view-poc.js` route ignores `?org=` and that flagged-case review hrefs carry a malformed double-`?` query string — a human click-through would visually confirm the same producer/overview renders regardless of which row was clicked. This is pre-existing scaffolding outside Phase 33's scope, explicitly deferred to Phase 35's "drill-downs land on correctly filtered queue views" success criterion.

### Gaps Summary

No gaps. All 6 ROADMAP success criteria and all 6 QUEUE-01..06 requirements are satisfied by code that actually exists, is substantive, is wired end-to-end, and was exercised live (queue render, filter, mark-actioned round trip, redirect). The one real functional issue found (deep-link URLs not correctly scoping to the clicked org/section) originates in Phase 30/31 code outside this phase's file scope, was explicitly out of bounds per the locked "reuse, not rebuild" decision in 33-CONTEXT.md, and is covered by Phase 35's success criteria — so it is recorded as a deferred item, not a Phase 33 gap.

---

*Verified: 2026-07-07T14:10:00Z*
*Verifier: Claude (gsd-verifier)*
