---
phase: 20-simple-allocation
verified: 2026-03-17T19:45:00Z
status: passed
score: 11/11 must-haves verified
re_verification: false
---

# Phase 20: Simple Allocation Verification Report

**Phase Goal:** Regulators can assign certificates to themselves or colleagues using a simple MOJ multi-select pattern, without team lead/caseworker role distinctions
**Verified:** 2026-03-17T19:45:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

**Plan 01 truths (data layer)**

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Review tab certificates are enriched with assignedTo name and assignedToId from session | VERIFIED | Lines 359-368 of `certificates-of-compliance.js`: `reviewCerts.map` adds `assignedTo` and `assignedToId` from `v3-coc-allocations` session map before filtering |
| 2 | First visit seeds 6 certificates with round-robin allocation across 3 regulators | VERIFIED | Lines 349-356: `=== undefined` guard seeds up to 6 certs using `regulators[si % 3].id` |
| 3 | POST to assign-certificates stores orgId-to-regulatorId map in session and sets banner flag | VERIFIED | Lines 437-468: POST route iterates `selectedOrgIds`, writes to `v3-coc-allocations`, sets `coc-just-assigned` with count and regulatorName, redirects |
| 4 | Filtering by assigned regulator or Unassigned works with AND/OR pattern | VERIFIED | `coc-filtering.js` lines 120-128: Filter 5 checks `selectedAssignedTo` against `cert.assignedToId` or `"unassigned"` with OR-within logic |

**Plan 02 truths (UI layer)**

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 5 | Regulator can select certificates with checkboxes and assign them to a regulator via dropdown | VERIFIED | `certificates-of-compliance.njk` lines 84-171: `<form>` POSTs to `assign-certificates`, each row has `name="selected-certificates"` checkbox, action bar has `name="coc-assign-to"` select |
| 6 | Select-all checkbox toggles all visible row checkboxes | VERIFIED | Lines 173-187: Inline JS binds `id="select-all-coc"` to all `input[name="selected-certificates"]` via click events |
| 7 | Assigned certificates show regulator name in Assigned to column | VERIFIED | Lines 160-165: `{% if cert.assignedTo %}{{ cert.assignedTo }}` renders the name |
| 8 | Unassigned certificates show Unassigned in grey text | VERIFIED | Line 163: `<span style="color: #b1b4b6">Unassigned</span>` rendered when `cert.assignedTo` is falsy |
| 9 | Success banner appears after assignment showing count and regulator name | VERIFIED | Lines 68-74: `{% if justAssigned %}` renders `govukNotificationBanner` with type "success" and count/name text |
| 10 | Filter panel includes Assigned to filter group with regulator names and Unassigned | VERIFIED | `filter-review.njk` lines 100-127: dynamically builds `assignedToItems` from `regulators` array, appends Unassigned option, renders `govukCheckboxes` with `name="coc-assigned-to"` |
| 11 | Detail page shows Assigned to row in header summary list | VERIFIED | `certificate-details.njk` lines 117-127: `assignedValueHtml` renders name or grey Unassigned, pushed to `headerRows` with key "Assigned to" |

**Score:** 11/11 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/certificates-of-compliance.js` | getAllRegulators helper, seed allocation, assign POST, enrichment, detail page assignedToName | VERIFIED | All present: `getAllRegulators` at line 284, seed at 349, assign POST at 437, enrichment at 359, `assignedToName` at 515, passed to render at 636 |
| `app/lib/coc-filtering.js` | Assigned-to filter group for review tab | VERIFIED | `selectedAssignedTo` in `getCocReviewFilterValues` (line 58), Filter 5 in `filterCocReviewCertificates` (line 120), checked in `hasActiveCocReviewFilters` (line 153), deleted in `clearCocReviewFilters` (line 168) |
| `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` | Review tab with checkbox column, action bar, Assigned to column, success banner, select-all JS | VERIFIED | All present: `name="selected-certificates"` (line 128), `id="select-all-coc"` (line 107), form action `assign-certificates` (line 84), `cert.assignedTo` (line 160), `justAssigned` banner (line 68), inline `<script>` (line 173) |
| `app/views/v3/includes/certificates-of-compliance/filter-review.njk` | Assigned to filter group with dynamic regulator checkboxes | VERIFIED | Lines 100-127: `assignedToItems` built from `regulators` loop, `govukCheckboxes` with `name: "coc-assigned-to"` and Unassigned option |
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | Assigned to row in header summary list | VERIFIED | Lines 117-127: "Assigned to" key with `assignedToName` or grey Unassigned |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `certificates-of-compliance.js` | `team-config.json` | `getAllRegulators` reads team members | VERIFIED | Line 16: `var teamConfig = require('../../data/team-config.json')`, used in `getAllRegulators` at line 287 — returns 9 unique regulators |
| `certificates-of-compliance.js` | `coc-filtering.js` | `selectedAssignedTo` in filter values | VERIFIED | `getCocReviewFilterValues` returns `selectedAssignedTo` (confirmed by node runtime test: `has selectedAssignedTo: true`); route calls `filterCocReviewCertificates` at line 371 |
| `certificates-of-compliance.njk` | route handler | form POST to assign-certificates endpoint | VERIFIED | Line 84: `action="/{{ version }}/certificates-of-compliance/assign-certificates"` matches route at line 437 of route file |
| `certificates-of-compliance.njk` | route handler | tabData items have assignedTo and assignedToId | VERIFIED | Route enriches certs with `assignedTo`/`assignedToId` before passing `paginatedData` as `tabData`; template renders `cert.assignedTo` at line 160 |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| COC-ALLOC-01 | 20-01, 20-02 | MOJ multi-select pattern for selecting and assigning one or more certificates to a regulator from the list page | SATISFIED | Review tab has checkbox column (name="selected-certificates"), select-all checkbox, action bar with regulator dropdown, and POST route storing assignments in session |
| COC-ALLOC-02 | 20-01, 20-02 | Assigned certificates show their assignee on the list page and detail page | SATISFIED | List page "Assigned to" column shows regulator name or grey "Unassigned"; detail page header summary list includes "Assigned to" row with same fallback |

Both requirements marked Complete in REQUIREMENTS.md (lines 362-363). No orphaned requirements found for Phase 20.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `certificate-details.njk` | 19 | Comment text "placeholders" | Info | Section comment label for pre-existing Phase 18 banners — not an implementation placeholder. Harmless. |
| `coc-filtering.js` | 32, 71, 205, 330 | `return []` | Info | All are guard clauses (null-safety for bad inputs), not empty stub implementations. Correct pattern. |

No blocker or warning-level anti-patterns found.

---

### Human Verification Required

#### 1. Select-all checkbox visual behaviour

**Test:** Navigate to the review tab. Check the header checkbox to select all. Uncheck one row checkbox.
**Expected:** Header checkbox should deselect (or show indeterminate state). Re-checking all rows should re-check the header.
**Why human:** JavaScript event binding is present and correct in code, but interaction state depends on browser rendering.

#### 2. Assign action bar submission with no selection

**Test:** Navigate to the review tab. Select a regulator from the dropdown but do not check any certificates. Click Assign.
**Expected:** Page redirects to review tab with no success banner and no allocations changed.
**Why human:** The route guard `if (selectedOrgIds.length === 0 || !assignTo)` handles this, but the UX experience (no error message shown to the user) should be confirmed as acceptable.

#### 3. Assigned-to filter cross-reference with seeded data

**Test:** On first visit to the review tab (clear session first), note which 6 certificates are assigned. Use the filter panel to select the first regulator (Sarah Sheridan). Verify only her assigned certificates appear.
**Expected:** Filter correctly narrows to certificates with `assignedToId === "cs-cw-01"`.
**Why human:** End-to-end data flow through seed → enrichment → filter needs manual confirmation in the browser.

#### 4. Regulator dropdown population

**Test:** Inspect the Assign to dropdown in the action bar.
**Expected:** All 9 regulators appear (Sarah Sheridan, James Cooper, Rachel Adams, Tom Richards, Emily Chen, Mark Wilson, Lisa Thompson, David Green, Karen Hughes), with "Select regulator" as the default placeholder.
**Why human:** Template loops over `regulators` from route — actual render confirms the data contract end-to-end.

---

### Runtime verification

Both modified Node.js modules load without errors:

- `node -e "require('./app/routes/v3/certificates-of-compliance.js')"` — exits 0, exports `{ registerCocRoutes }`
- `node -e "require('./app/lib/coc-filtering.js')"` — exits 0, `getCocReviewFilterValues({})` returns object with `selectedAssignedTo: []`
- `getAllRegulators` logic verified against `team-config.json` — returns 9 unique regulators
- All 4 task commits confirmed in git history (3f97c36, 823b378, 1405080, 7771415)

---

### Summary

Phase 20 goal is fully achieved. All 11 must-have truths are verified with direct code evidence. Both requirement IDs (COC-ALLOC-01, COC-ALLOC-02) are satisfied by the implementation. The data layer (plan 01) correctly seeds allocations, enriches certificates before filtering, and accepts assignment POST requests. The UI layer (plan 02) correctly renders checkboxes, the action bar, the Assigned to column, the filter group, and the detail page row. No stubs, no missing wiring, no blocker anti-patterns.

---

_Verified: 2026-03-17T19:45:00Z_
_Verifier: Claude (gsd-verifier)_
