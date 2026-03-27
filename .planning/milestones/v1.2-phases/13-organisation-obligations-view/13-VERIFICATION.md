---
phase: 13-organisation-obligations-view
verified: 2026-03-16T15:30:00Z
status: passed
score: 11/11 must-haves verified
re_verification: false
---

# Phase 13: Organisation Obligations View — Verification Report

**Phase Goal:** Add a per-material PRN obligation table to the organisation detail page showing obligated vs acquired tonnes, RAG status, and progress bars — replacing the current static placeholder content.
**Verified:** 2026-03-16
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | getOrgObligations() returns awaitingTonnes, acceptedTonnes, outstandingTonnes, and percentageMet per material | VERIFIED | Node execution confirms all 4 fields present on materials[0] with correct values |
| 2 | calculateMaterialRAG() uses acceptedTonnes (not acquiredTonnes) for RAG status calculation | VERIFIED | prn-obligations.js line uses prnAcceptedTonnes; RAG status reflects accepted-only figures |
| 3 | Dashboard PRN section still renders correctly after data model change (no regressions) | VERIFIED | getOrgObligationsList() returns 20 items with non-zero aggregatedPercent values |
| 4 | Materials are sorted alphabetically by materialLabel in getOrgObligations() output | VERIFIED | Node execution: Aluminium < Glass confirmed; sorted flag = true |
| 5 | Organisation page shows a per-material obligation table with 6 columns: Material, Obligation, Awaiting acceptance, Accepted, Total outstanding, Status | VERIFIED | organisation.njk lines 397-402 define all 6 column headers |
| 6 | Each material row has a RAG tag (Behind/At risk/On track) and an inline progress bar coloured by RAG status | VERIFIED | organisation.njk lines 372-381: govukTag + v2-progress-bar__fill--{{ mat.status }} |
| 7 | Deadline callout above the table shows obligation year, deadline date, and days remaining | VERIFIED | organisation.njk line 366: govukInsetText with prnDeadline.year, dateFormatted, daysRemaining |
| 8 | All materials for the org are shown (including green), sorted alphabetically | VERIFIED | No filter on status; all materials from getOrgObligations() loop rendered; sorted at source |
| 9 | Static sub-sections (scheme approval, reporting deadlines, disposal costs, certification) are removed | VERIFIED | grep for "scheme approval", "reporting deadline", "disposal cost" returns no matches in organisation.njk |
| 10 | Sub-nav label reads 'PRN obligations' instead of 'Obligations' | VERIFIED | organisation.njk line 34: `{ key: 'obligations', label: 'PRN obligations' }` |
| 11 | Orgs without PRN obligation data show no obligations content (section hidden) | VERIFIED | organisation.njk line 362: entire section gated by `if orgObligations and orgObligations.materials.length > 0` |

**Score: 11/11 truths verified**

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/data/prn-obligations.json` | Split prnAcquired with awaitingTonnes + acceptedTonnes for all 20 orgs | VERIFIED | 20 orgs, 79 total materials, 0 acquiredTonnes remaining, 0 missing new fields |
| `app/lib/prn-obligations.js` | Updated RAG calculator using acceptedTonnes; enriched return shape with awaiting/accepted/outstanding/formatted | VERIFIED | All 7 enriched fields present; all 5 required exports confirmed |
| `app/views/v2/organisation.njk` | Dynamic obligation table replacing hardcoded section, updated sub-nav label | VERIFIED | 42-line dynamic section at lines 361-407; sub-nav label updated at line 34 |
| `app/routes/v2/dashboard.js` | Organisation route passes orgObligations and prnDeadline to template | VERIFIED | getOrgObligations called at line 900; orgObligations and prnDeadline passed to res.render at lines 943-944 |
| `app/assets/sass/_v2.scss` | Progress bar styles (.v2-progress-bar) | VERIFIED | Lines 555-570: .v2-progress-bar with __fill variants for green, amber, red using govuk-colour() |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| app/lib/prn-obligations.js | app/data/prn-obligations.json | require and field access of acceptedTonnes/awaitingTonnes | WIRED | File required at top of module; acceptedTonnes/awaitingTonnes read from prnAcquired object |
| app/lib/prn-obligations.js | app/routes/v2/dashboard.js | getOrgObligationsList consumed by dashboard route | WIRED | getOrgObligationsList imported line 22 and called at lines 313 and 563 |
| app/routes/v2/dashboard.js | app/lib/prn-obligations.js | getOrgObligations() call in organisation route handler | WIRED | getOrgObligations imported line 22, called at line 900 with orgId and new Date() |
| app/views/v2/organisation.njk | orgObligations | template variable from route handler | WIRED | orgObligations.materials iterated at line 370; prnDeadline.year used at line 366 |
| app/views/v2/organisation.njk | app/assets/sass/_v2.scss | v2-progress-bar CSS classes | WIRED | v2-progress-bar div at line 379; v2-progress-bar__fill--{{ mat.status }} at line 380; CSS defined at _v2.scss lines 556-570 |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| PRN-ORG-01 | 13-01, 13-02 | Organisation page shows per-material obligation table (obligation tonnes vs acquired tonnes per material) | SATISFIED | 6-column table renders dynamically from getOrgObligations() with obligation and accepted/awaiting/outstanding tonnes per material |
| PRN-ORG-02 | 13-01, 13-02 | Per-material RAG tags show which specific materials are behind for each org | SATISFIED | govukTag with Behind/At risk/On track per row; calculateMaterialRAG uses acceptedTonnes for status |
| PRN-ORG-03 | 13-02 | Timeline/progress indicator showing evidence gathered vs time remaining in the obligation year | SATISFIED | Inline progress bar (v2-progress-bar) shows percentageMet per material; govukInsetText deadline callout shows days remaining |

All 3 requirements satisfied. No orphaned requirements detected for Phase 13.

---

## Anti-Patterns Found

No blockers or warnings found.

The `return null` and `return []` occurrences in prn-obligations.js (lines 145, 149, 319) are legitimate guard clauses for missing data, not stub implementations.

---

## Human Verification Required

### 1. Progress bar visual appearance

**Test:** Navigate to `/v2/organisation?orgId=101112&section=obligations` in a browser.
**Expected:** Progress bars are visible and coloured correctly — red bars for behind materials, amber for at-risk, green for on-track. Bars proportionally fill the cell width based on percentageMet.
**Why human:** CSS rendering and visual proportion cannot be confirmed programmatically.

### 2. Deadline days remaining accuracy

**Test:** Check the inset text on any obligations page. Days remaining should be positive and plausible given the current date (16 March 2026) and the PRN deadline (31 January 2027).
**Expected:** Approximately 321 days remaining.
**Why human:** Date arithmetic depends on the runtime date; the formula was verified by code review but not by running the live server.

### 3. Sub-nav "PRN obligations" label visible

**Test:** Navigate to any organisation detail page (e.g., `/v2/organisation?orgId=123456`) and check the sub-navigation tabs.
**Expected:** The tab reads "PRN obligations" (not "Obligations").
**Why human:** Visual label rendering in sub-nav context.

---

## Git Commits Verified

All 4 commits documented in SUMMARYs exist in git log:
- `85c92e9` — feat(13-01): split acquiredTonnes into awaitingTonnes + acceptedTonnes
- `40c879c` — feat(13-01): update RAG calculator to use acceptedTonnes with enriched return shape
- `57ff1bb` — feat(13-02): wire obligation data into organisation route and add progress bar CSS
- `164d4f2` — feat(13-02): replace hardcoded obligations with dynamic PRN table and update sub-nav

---

## Summary

Phase 13 fully achieves its goal. The per-material PRN obligation table is live on the organisation page, populated dynamically from getOrgObligations(), with correct RAG tags (Behind/At risk/On track), inline progress bars coloured by status, and a deadline callout. The data model migration (acquiredTonnes split into awaitingTonnes + acceptedTonnes) is complete across all 20 organisations with no regressions on the dashboard. All 3 requirements (PRN-ORG-01, PRN-ORG-02, PRN-ORG-03) are satisfied. The only remaining items are visual checks that require a browser.

---

_Verified: 2026-03-16_
_Verifier: Claude (gsd-verifier)_
