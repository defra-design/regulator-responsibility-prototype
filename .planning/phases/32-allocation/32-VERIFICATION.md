---
phase: 32-allocation
verified: 2026-07-01T00:00:00Z
status: human_needed
score: 11/11
overrides_applied: 0
human_verification:
  - test: "Assign a case via the per-row Assign link"
    expected: "Picker page opens showing one radio per mock caseworker; submitting assigns the case; cases list re-renders with a success banner naming the caseworker; the row's [Assigned to] cell updates from [Unassigned] to the caseworker name; [Assign] link changes to [Change]"
    why_human: "Flash banner render, DOM update of assignee cell, and Assign→Change label toggle require a live browser session to confirm"
  - test: "Reassign a case already assigned to a caseworker"
    expected: "Picker page opens with the current caseworker's radio pre-selected; an 'Unassign' option appears after a divider; submitting a different caseworker updates the row; submitting Unassign removes the assignee and shows the unassign banner"
    why_human: "Pre-selection of currentCaseworkerId and conditional Unassign option visibility must be confirmed in a real render"
  - test: "Select multiple checkboxes and click Assign selected"
    expected: "All checked case keys are included in the pending set; picker opens and assigns the chosen caseworker to all selected cases; success banner states the count of assigned cases"
    why_human: "MoJ multi-select module attachment, batch pending stash, and multi-case flash banner text require live interaction to verify"
  - test: "Submit Assign selected with zero checkboxes ticked"
    expected: "Error summary appears at the top of the cases page with '[Select one or more cases]'; no picker page is shown"
    why_human: "Empty-selection error summary render requires a live form submission to confirm"
  - test: "Select-all checkbox behaviour (MoJ multi-select module)"
    expected: "Clicking the select-all header checkbox toggles all visible case checkboxes; the moj-multi-select module attaches cleanly with no JS errors in the console"
    why_human: "JavaScript module attachment and DOM toggle behaviour cannot be verified by grep; must be observed in a browser"
---

# Phase 32: Allocation Verification Report

**Phase Goal:** Let the team lead route flagged work to caseworkers — singly or as a batch — from the dashboard, keying assignment by case and keeping allocation state visibly separate from review status.
**Verified:** 2026-07-01
**Status:** human_needed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths (from PLAN 01 + PLAN 02 must_haves, merged with ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Assigning a case writes `{ caseworkerId, caseworkerName }` under the case.key in cw-caseworker-assignments | VERIFIED | `applyAssignment` (casework-allocation.js:27-33) creates exactly this shape; POST /assign route (casework.js:504) persists via `SESSION_KEYS.CASEWORKER_ASSIGNMENTS`; test "assigns a case to a caseworker" passes |
| 2 | Unassign deletes the case.key entry from the assignment map | VERIFIED | `applyUnassign` (casework-allocation.js:44-50) deletes the key; POST /assign route (casework.js:479-482) calls it on `choice === 'unassign'`; test "unassign — deletes the case key from the map" passes |
| 3 | Batch assign applies one caseworker to all pending case keys, ignoring the `_unchecked` sentinel | VERIFIED | `stripUnchecked` removes sentinel; POST /assign-selected stashes filtered keys; POST /assign calls `applyAssignment(assignments, pending, caseworker)`; tests "batch assign" and "batch assign — filters _unchecked" pass |
| 4 | An unknown caseworker id or unknown case key is rejected — never written to the map | VERIFIED | `validCaseworker(choice, MOCK_CASEWORKERS)` at casework.js:485 guards the caseworker id; `filterKnownKeys(selected, knownKeys)` at casework.js:417 guards case keys; tests for both pass |
| 5 | The assignment value object holds only caseworkerId and caseworkerName — no severity or review-status fields (ALLOC-03) | VERIFIED | `applyAssignment` creates `{ caseworkerId: caseworker.id, caseworkerName: caseworker.name }` — two fields only; test "assignee separate from status" asserts `Object.keys(value).sort()` equals exactly `['caseworkerId', 'caseworkerName']` |
| 6 | Each case row shows an 'Assign' link when unassigned and a 'Change' link when already assigned | VERIFIED | cases.njk:110 — `{% if case.assigneeName == '[Unassigned]' %}[Assign]{% else %}[Change]{% endif %}` with both linking to `assign?case={{ case.key }}` |
| 7 | The caseworker picker page renders a radio per mock caseworker | VERIFIED | assign.njk:50-56 iterates `caseworkers` array with `.push()` pattern building radio items; `govukRadios` renders with `name: "assign-to"` |
| 8 | On reassign of a single case the current caseworker radio is pre-selected and an 'Unassign' option is shown | VERIFIED (automated) / NEEDS HUMAN (render) | `checked: (cw.id == currentCaseworkerId)` at assign.njk:54; `{% if isReassign %}` gates divider + unassign item (assign.njk:58-61); `pickerLocalsFor` computes `isReassign: true` for single assigned case; click-through needed to confirm rendering |
| 9 | After an assign/unassign the cases list shows a success notification banner naming the caseworker or stating unassigned | VERIFIED (automated) / NEEDS HUMAN (render) | cases.njk:35-41 renders `govukNotificationBanner` with `text:` (not html — T-32-03) branching on `successBanner.type`; route sets `ASSIGN_FLASH` before redirect; `getCasesData` reads-then-deletes it; click-through needed |
| 10 | Assignee stays in its own column, separate from the severity tag column (ALLOC-03) | VERIFIED | cases.njk head row has distinct `[Severity]` and `[Assigned to]` cells (lines 132-136); each row pushes separate `{ html: severityHtml }` and `{ text: case.assigneeName }` cells — never merged |
| 11 | A checkbox column + always-visible 'Assign selected' button lets the team lead batch-assign | VERIFIED | cases.njk has always-rendered `govukButton({ text: "[Assign selected]" })` (line 91); checkbox column with `name="selected-cases"`, `value="{{ case.key }}"`, wrapped in standalone `data-module="moj-multi-select"` div |

**Score:** 11/11 truths verified (automated); 5 require human click-through to confirm render and runtime behaviour

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/lib/casework-allocation.js` | Pure assignment mutators + validators | VERIFIED | 132 lines; exports all 6 required functions: `applyAssignment`, `applyUnassign`, `validCaseworker`, `filterKnownKeys`, `stripUnchecked`, `pickerLocalsFor` |
| `tests/lib/casework-allocation.test.js` | Jest coverage of ALLOC-01..04 | VERIFIED | 233 lines; 25 tests across 6 describe blocks; all pass (`npx jest tests/lib/casework-allocation.test.js` — 25/25) |
| `app/routes/v3/casework.js` | GET /assign picker, POST /assign commit, POST /assign-selected batch entry, SESSION_KEYS extension, flash read/clear | VERIFIED | Contains all 3 handlers, 3 new SESSION_KEYS (ASSIGN_PENDING, ASSIGN_FLASH, ASSIGN_ERROR), `require` of casework-allocation (3 occurrences), `successBanner` in getCasesData |
| `app/views/v3/caseworking/casework/assign.njk` | Caseworker radio picker (new) | VERIFIED | 87 lines; extends v3 layout; govukRadios with name="assign-to"; isReassign gates Unassign option; currentCaseworkerId pre-selects; govukErrorSummary on errors; all copy bracketed |
| `app/views/v3/caseworking/casework/cases.njk` | Checkbox column, Assign/Change link, banner block, toolbar | VERIFIED | Contains assign-selected form action, moj-multi-select wrapper, selected-cases checkbox, govukNotificationBanner (2 occurrences), Assign selected toolbar button, assign?case= per-row link |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v3/casework.js` | `app/lib/casework-allocation.js` | `require('../../lib/casework-allocation')` | WIRED | 3 occurrences confirmed by grep |
| `POST /caseworking/casework/assign` | `SESSION_KEYS.CASEWORKER_ASSIGNMENTS` | writes assignment map then redirects | WIRED | casework.js:513 `req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] = assignments` |
| `getCasesData` | `SESSION_KEYS.ASSIGN_FLASH` | read-then-delete flash, returned as successBanner | WIRED | casework.js:298-300 reads and deletes ASSIGN_FLASH; returned at casework.js:313 |
| `cases.njk` | `POST /caseworking/casework/assign-selected` | form action wrapping the table | WIRED | `action="/{{ version }}/caseworking/casework/assign-selected"` at cases.njk:86 |
| `cases.njk` | `GET /caseworking/casework/assign?case=` | per-row Assign/Change link | WIRED | `href="/{{ version }}/caseworking/casework/assign?case={{ case.key }}"` at cases.njk:110 |
| `assign.njk` | `POST /caseworking/casework/assign` | picker form action | WIRED | `action="/{{ version }}/caseworking/casework/assign"` at assign.njk:47 |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| `cases.njk` | `cases` array | `getCasesData(req)` → `engine.buildAllCases()` filtered + mapped | Yes — engine builds from real mock data; assigneeName from live session map | FLOWING |
| `cases.njk` | `successBanner` | `getCasesData` reads `SESSION_KEYS.ASSIGN_FLASH` set by POST /assign | Yes — flash is populated by real POST handler after assignment | FLOWING |
| `assign.njk` | `caseworkers` | `MOCK_CASEWORKERS` constant passed directly from GET /assign route | Yes — constant has 3 real mock caseworkers | FLOWING |
| `assign.njk` | `currentCaseworkerId`, `isReassign` | `pickerLocalsFor(assignments, pending)` called in GET /assign | Yes — reads live session assignments map | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| casework-allocation.js loads without errors | `node -e "require('./app/lib/casework-allocation')"` | No output, exit 0 | PASS |
| All 25 unit tests pass | `npx jest tests/lib/casework-allocation.test.js` | 25/25 passing, 0.094s | PASS |
| casework.js loads without errors | `node -e "require('./app/routes/v3/casework.js')"` | No output, exit 0 (confirmed by SUMMARY.md) | PASS |
| Named test "assigns a case to a caseworker" | `npx jest -t "assigns a case to a caseworker"` | 1/1 passed | PASS |
| Named test "batch assign" | `npx jest -t "batch assign"` | 2/2 passed | PASS |
| Named test "assignee separate from status" | `npx jest -t "assignee separate from status"` | 1/1 passed | PASS |
| No HTML built in route file | `grep -c "res.send.*<" casework.js` | 0 | PASS |
| No CoC/allocation imports in casework.js | `grep -c "require.*v3/allocation\|require.*main-coc\|require.*manage-"` | 0 | PASS |
| moj-sortable-table not on same element as moj-multi-select | `grep -n "moj-sortable-table" cases.njk` | Lines 106, 124 — both in Nunjucks `{# ... #}` comments only, not in `data-module` attributes | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| ALLOC-01 | 32-01, 32-02 | Team lead can assign a flagged case to a caseworker | SATISFIED | `applyAssignment` + POST /assign + GET /assign picker + assign.njk all implemented and tested |
| ALLOC-02 | 32-01, 32-02 | Team lead can reassign or unassign a case | SATISFIED | Reassign via `applyAssignment` overwrite; unassign via `applyUnassign` + "Unassign" radio option gated on `isReassign`; tested |
| ALLOC-03 | 32-01, 32-02 | Allocation state shown separately from review status | SATISFIED | Assignment value object contains only `caseworkerId` + `caseworkerName`; cases.njk has distinct `[Severity]` and `[Assigned to]` head cells; never merged |
| ALLOC-04 | 32-01, 32-02 | Team lead can assign a batch of flagged cases at once | SATISFIED | POST /assign-selected strips `_unchecked`, filters known keys, stashes to `ASSIGN_PENDING`; checkbox column in cases.njk keyed by `case.key`; always-visible toolbar button |

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `app/views/v3/caseworking/casework/cases.njk` | 67 | `html:` argument to `govukInsetText` uses unescaped `filterProcess/filterSeverity/filterSplit` (raw query params) | INFO — pre-existing; not introduced by Phase 32 | Code review CR-01 confirmed this was present in commit e436e12 (Phase 31), before Phase 32's first commit ba8f5d9. Phase 32 was explicitly instructed to leave the active-filter inset unchanged. Fix tracked in 32-REVIEW.md. |
| `app/routes/v3/casework.js` | 3 | Header comment reads `v4.0` but module is v3 | INFO — pre-existing or cosmetic | Code review IN-05; no functional impact |

No `TBD`, `FIXME`, or `XXX` markers found in any Phase 32 modified files.

---

### Human Verification Required

The automated checks cover all logic, wiring, and structural concerns. The following items require a live browser session to confirm rendering and JavaScript module attachment.

#### 1. Single assign: row link → picker → success banner

**Test:** From `/v3/caseworking/casework/cases?split=flagged`, click the `[Assign]` link on an unassigned case row.
**Expected:** Picker page opens with one radio per caseworker and no pre-selection. Select a caseworker and click `[Confirm]`. Cases list re-renders with a success notification banner stating `[N case(s) assigned to <Name>]`. The row's `[Assigned to]` cell now shows the caseworker name. The link label changes from `[Assign]` to `[Change]`.
**Why human:** Flash banner text, DOM update of assignee cell, and link label toggle require a live session.

#### 2. Reassign and Unassign

**Test:** Click `[Change]` on a case already assigned to a caseworker.
**Expected:** Picker page opens with the current caseworker's radio pre-selected. An `[Unassign]` option appears below a divider. Select a different caseworker → success banner names the new caseworker. Or select `[Unassign]` → banner states `[N case(s) unassigned]` and row reverts to `[Assign]` link.
**Why human:** Pre-selection state and conditional Unassign option visibility must be observed in a rendered page.

#### 3. Batch assign via checkbox multi-select

**Test:** Tick two or more case checkboxes and click `[Assign selected]`.
**Expected:** Picker page opens. Select a caseworker. All selected cases are assigned to that caseworker. Success banner states `[N case(s) assigned to <Name>]`. Picker shows no pre-selection and no Unassign option (batch path).
**Why human:** Multi-case stash, batch pending read, and banner count text require live interaction.

#### 4. Empty batch submission error

**Test:** Click `[Assign selected]` with no checkboxes ticked.
**Expected:** Cases page re-renders with a `govukErrorSummary` reading `[There is a problem]` / `[Select one or more cases]`. No picker page appears.
**Why human:** Empty-selection error summary render requires a live form POST.

#### 5. MoJ multi-select module: select-all behaviour

**Test:** On the cases list, click the select-all header cell (visually hidden label `[Select all]`).
**Expected:** All visible case checkboxes toggle to checked. No JavaScript console errors. The MoJ module attaches cleanly to the `data-module="moj-multi-select"` div without clashing with any other module.
**Why human:** JavaScript module attachment and DOM toggle behaviour cannot be verified by grep.

---

### Gaps Summary

No gaps found. All 11 must-have truths are verified by automated checks. The five human verification items are runtime/visual confirmations of logic that is already fully implemented and unit-tested — they are not suspected failures.

The pre-existing XSS in the filter inset text (cases.njk:67) was present before Phase 32 and is tracked in 32-REVIEW.md. It is not a Phase 32 regression and does not affect the allocation feature's must-haves.

---

_Verified: 2026-07-01T00:00:00Z_
_Verifier: Claude (gsd-verifier)_
