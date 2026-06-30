---
phase: 32
slug: allocation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-30
---

# Phase 32 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 30.2.0 (`testEnvironment: 'node'`) |
| **Config file** | `jest.config.js` — `roots: ['<rootDir>/tests']`, `testMatch: ['**/*.test.js']` |
| **Quick run command** | `npx jest tests/lib/casework-allocation.test.js` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds (quick), ~15 seconds (full) |

---

## Sampling Rate

- **After every task commit:** Run `npx jest tests/lib/casework-allocation.test.js`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 seconds (quick), ~15 seconds (full)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| Wave 0 extract | TBD | 0 | ALLOC-01..04 | T-32-01 | Whitelist validate assign-to + case keys before writing session map | unit | `npx jest tests/lib/casework-allocation.test.js` | ❌ W0 | ⬜ pending |
| ALLOC-01 | TBD | 1 | ALLOC-01 | — | `{caseworkerId,caseworkerName}` written under case.key | unit | `npx jest -t "assigns a case to a caseworker"` | ❌ W0 | ⬜ pending |
| ALLOC-02 | TBD | 1 | ALLOC-02 | — | Reassign overwrites entry; unassign deletes key | unit | `npx jest -t "reassign\|unassign"` | ❌ W0 | ⬜ pending |
| ALLOC-03 | TBD | 1 | ALLOC-03 | — | Assignee data separate from severity/review fields | unit | `npx jest -t "assignee separate from status"` | ❌ W0 | ⬜ pending |
| ALLOC-04 | TBD | 1 | ALLOC-04 | T-32-02 | Batch assign applies caseworker to all pending keys; `_unchecked` filtered | unit | `npx jest -t "batch assign"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Extract assignment mutators into pure exported functions in `casework.js` or a new `app/lib/casework-allocation.js`: `applyAssignment(assignments, keys, caseworker)`, `applyUnassign(assignments, keys)`, `pickerLocalsFor(assignments, pending)` — mirrors how `dashboard.test.js` tests `groupTasks`
- [ ] `tests/lib/casework-allocation.test.js` — covers ALLOC-01..04 against the extracted functions (no session/HTTP needed)
- [ ] No new framework install — Jest is already configured

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| MoJ multi-select select-all checkbox behaviour | ALLOC-04 | DOM/JS interaction, no Jest DOM environment | Click-through: select all, verify toolbar appears; assign; verify all rows update |
| Notification banner renders with correct text | ALLOC-01/02 | Visual render | Load cases.njk after assign; confirm banner shows caseworker name |
| 'Assign'/'Change' label toggle in row | ALLOC-01 | Visual DOM | Check unassigned row shows 'Assign'; assigned row shows 'Change' |
| design-reviewer auto-runs on .njk changes | ALLOC-03 | Agent-triggered | Handled automatically by project quality agents |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
