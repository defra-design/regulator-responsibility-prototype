---
phase: 33
slug: cross-process-caseworker-work-queue
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-07
---

# Phase 33 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest (`testEnvironment: 'node'`) |
| **Config file** | `jest.config.js` — `roots: ['<rootDir>/tests']`, `testMatch: ['**/*.test.js']` |
| **Quick run command** | `npx jest tests/lib/casework-queue.test.js` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds (quick), ~15 seconds (full) |

---

## Sampling Rate

- **After every task commit:** Run `npx jest tests/lib/casework-queue.test.js`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 seconds (quick), ~15 seconds (full)

---

## Per-Task Verification Map

> Queue logic is extracted into pure exported functions (mirrors Phase 32's `casework-allocation.js` precedent) so ordering, filtering, and the actioned-set exclusion are unit-testable without session/HTTP.
>
> **Plan mapping (assigned 2026-07-07):** all pure-lib coverage below lands in **plan 33-01 (wave 1)** — `app/lib/casework-queue.js` + `tests/lib/casework-queue.test.js`. The `jest -t` selectors here match plan 33-01's tasks exactly. Plan 33-02 (wave 2) wires the route/builder; plan 33-03 (wave 3) renders the template (their manual checks are in the Manual-Only table below). Frontmatter `nyquist_compliant` / `wave_0_complete` flip to `true` at execution/verify time once the tests are green.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| Wave 0 extract | TBD | 0 | QUEUE-01..06 | T-33-01 | Whitelist `?process` filter value + `?case` mark-actioned key against known sets before use | unit | `npx jest tests/lib/casework-queue.test.js` | ❌ W0 | ⬜ pending |
| QUEUE-01 | TBD | 1 | QUEUE-01 | — | Queue = only cases where `assignments[key].caseworkerId === cs-cw-01`; severity-first (red→amber), ties by `PROCESS_META` order | unit | `npx jest -t "allocated only\|severity-first order"` | ❌ W0 | ⬜ pending |
| QUEUE-02 | TBD | 1 | QUEUE-02 | — | Each row carries a process label AND a per-process task-type label from the task-label map | unit | `npx jest -t "task-type label per process"` | ❌ W0 | ⬜ pending |
| QUEUE-03 | TBD | 1 | QUEUE-03 | — | No pool/unallocated entries appear in the caseworker queue set (satisfied by omission) | unit | `npx jest -t "no pool cases"` | ❌ W0 | ⬜ pending |
| QUEUE-04 | TBD | 1 | QUEUE-04 | T-33-02 | Open link resolves to org single view; per-process deep-link section token maps correctly (incl. approved-person singular→plural fix, certificate view-only) | unit | `npx jest -t "deep-link section map"` | ❌ W0 | ⬜ pending |
| QUEUE-05 | TBD | 1 | QUEUE-05 | — | `?process=` filter narrows the set to the chosen process; unknown value ignored/rejected | unit | `npx jest -t "process filter"` | ❌ W0 | ⬜ pending |
| QUEUE-06 | TBD | 1 | QUEUE-06 | — | Cases in the `cw-actioned-cases` set are excluded; empty set (no allocations or all actioned) returns empty queue | unit | `npx jest -t "actioned drops out\|empty state"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Extract queue logic into pure exported functions in a new `app/lib/casework-queue.js`: `buildQueue(cases, assignments, caseworkerId, actionedSet)` (allocated filter + severity-first/process-order sort + actioned exclusion), `filterQueueByProcess(queue, process)`, `taskLabelFor(process)`, `deepLinkSectionFor(process)` — mirrors how `casework-allocation.js` was extracted for `casework-allocation.test.js`
- [ ] `tests/lib/casework-queue.test.js` — covers QUEUE-01..06 against the extracted functions (no session/HTTP needed)
- [ ] No new framework install — Jest is already configured

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| MoJ sortable-table column re-sort (org / severity / process) | QUEUE-05 | DOM/JS interaction, no Jest DOM environment | Load the queue; click each sortable header; confirm rows reorder by the visible `data-sort-value`, not the href |
| Just-actioned success banner renders on return | QUEUE-06 | Visual render + session flash | Hit the `mark-actioned` stub for a case; confirm the case leaves the queue AND `govukNotificationBanner` shows the confirmation |
| Empty-state message renders | QUEUE-06 | Visual DOM | Load queue with zero allocations (or all actioned); confirm `.app-empty-state` "no cases assigned to you" message shows, not an empty table |
| Open link lands on org single view | QUEUE-04 | Cross-view navigation | Click Open; confirm it lands on `producer-view/version-2`; confirm per-process review deep link points at the correct `?section=` token |
| design-reviewer + content-designer auto-run on .njk changes | QUEUE-02 | Agent-triggered | Handled automatically by project quality agents |
| persona-journey-tracer confirms caseworker (`cs-cw-01`) sees only own cases | QUEUE-01/03 | Persona branching on `currentUser` | Handled by project quality agent on `casework.js` changes |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
