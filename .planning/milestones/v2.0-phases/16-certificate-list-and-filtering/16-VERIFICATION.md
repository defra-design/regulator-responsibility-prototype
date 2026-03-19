---
phase: 16-certificate-list-and-filtering
verified: 2026-03-17T09:30:00Z
status: passed
score: 11/11 must-haves verified
---

# Phase 16: Certificate List and Filtering Verification Report

**Phase Goal:** Regulators can access and triage all CoC submissions from a single list page within the existing v3 regulator tool, using the established filter panel + MOJ sortable table pattern
**Verified:** 2026-03-17T09:30:00Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | coc-filtering.js exports per-tab filter/clear/hasActive functions for all 3 tabs | VERIFIED | Runtime check: 12 functions exported, all 4 per-tab sets present |
| 2  | Route module loads certificates.json and prn-obligations.json, serves correct data per tab | VERIFIED | `require('../../data/certificates.json')` + `require('../../data/prn-obligations.json')` at lines 13-14; GET handler branches on `activeTab` at lines 207-226 |
| 3  | Entry point link appears on regulator-index.njk | VERIFIED | `href="certificates-of-compliance/certificates-of-compliance"` at line 45 of regulator-index.njk |
| 4  | Obligation tracking tab includes all orgs (green included), not just red/amber | VERIFIED | `getAllOrgObligationsForTracking` explicitly includes green (`worstStatus = 'green'` at line 150); comment at line 125 confirms design intent |
| 5  | Regulator sees 3 clickable tabs: Certificates to review, Obligation tracking, Completed reviews | VERIFIED | Manual govuk-tabs markup in certificates-of-compliance.njk lines 25-41; tab links use `?tab=review/tracking/completed` for server-side switching |
| 6  | Each tab renders its own filter panel with the correct filter groups | VERIFIED | filter-review.njk has coc-obligation-status/coc-submission-status/coc-org-type; filter-tracking.njk has coc-tracking-rag-status/coc-tracking-org-type; filter-completed.njk has coc-completed-outcome; all included via `{% include %}` |
| 7  | Tables use MOJ sortable table with clickable column headers | VERIFIED | `"data-module": "moj-sortable-table"` attribute present on all 3 govukTable calls; head cells have `aria-sort` attributes |
| 8  | Review tab shows obligation status tags (Met/Partial/Not met), materials summary, auto-approve indicator | VERIFIED | govukTag with green/yellow/red colours at lines 75-81; `cert.materialsSummary` at line 94; turquoise "Auto-approve" govukTag at lines 85-89 |
| 9  | Tracking tab shows RAG status tags (Behind/At risk/On track) with aggregated progress and behind count summary | VERIFIED | govukTag with red/yellow/green at lines 185-191; `org.aggregatedPercent + "% acquired"` at line 197; `behindCount` summary paragraph at lines 168-172 |
| 10 | Completed tab shows review outcome tags (Approved/Queried/Cancelled) | VERIFIED | govukTag green/purple/red for Approved/Queried/Cancelled at lines 289-295 |
| 11 | Organisation names are linked (href placeholder to detail page) | VERIFIED | `href="/{{ version }}/certificates-of-compliance/certificate-details?orgId={{ cert.orgId }}"` with `govuk-link govuk-link--no-visited-state` classes in all 3 tab panels |

**Score:** 11/11 truths verified

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `app/lib/coc-filtering.js` | VERIFIED | 368 lines; 12 functions exported (runtime confirmed); AND/OR logic implemented; tab-specific session key prefixes |
| `app/routes/v3/certificates-of-compliance.js` | VERIFIED | 289 lines; exports `registerCocRoutes`; loads certificates.json, prn-obligations.json, coc-utils, coc-filtering; GET/POST/clear routes registered |
| `app/routes/v3/index.js` | VERIFIED | Contains `registerCocRoutes` import and call (lines 25, 34) |
| `app/views/v3/regulator-index.njk` | VERIFIED | Contains `certificates-of-compliance` entry point link |
| `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` | VERIFIED | 365 lines; 3-tab manual govuk-tabs markup; moj-sortable-table; all filter includes; status tags; empty states |
| `app/views/v3/includes/certificates-of-compliance/filter-review.njk` | VERIFIED | Contains `coc-obligation-status`, `coc-submission-status`, `coc-org-type`, `coc-organisation-name`; Apply/Clear buttons |
| `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` | VERIFIED | Contains `coc-tracking-rag-status`, `coc-tracking-org-type`, `coc-tracking-organisation-name`; Apply/Clear buttons |
| `app/views/v3/includes/certificates-of-compliance/filter-completed.njk` | VERIFIED | Contains `coc-completed-outcome`, `coc-completed-organisation-name`; Apply/Clear buttons |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `certificates-of-compliance.js` | `coc-filtering.js` | require | WIRED | All 12 functions destructured at lines 19-32 and called in GET handler |
| `certificates-of-compliance.js` | `coc-utils.js` | require | WIRED | `getObligationStatus`, `isAutoApproveCandidate`, `getMaterialBreakdown` imported and called in enrichment helpers |
| `certificates-of-compliance.js` | `prn-obligations.js` | require | WIRED | `getOrgObligations` called inside `getAllOrgObligationsForTracking` at line 137 |
| `routes/v3/index.js` | `certificates-of-compliance.js` | require + registerCocRoutes | WIRED | Import at line 25, `registerCocRoutes(router)` at line 34 |
| `certificates-of-compliance.njk` | `filter-review.njk` | Nunjucks include | WIRED | `{% include version ~ "/includes/certificates-of-compliance/filter-review.njk" %}` at line 50 |
| `certificates-of-compliance.njk` | `moj-sortable-table` | govukTable attributes | WIRED | `"data-module": "moj-sortable-table"` present on all 3 table calls |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| COC-LIST-01 | 16-01 | "Manage certificates of compliance" link on regulator-index.njk | SATISFIED | Link present at line 45 of regulator-index.njk |
| COC-LIST-02 | 16-01 | Feature folder + route module using registerCocRoutes pattern | SATISFIED | `app/views/v3/certificates-of-compliance/` and `app/routes/v3/certificates-of-compliance.js` both exist and follow pattern |
| COC-LIST-03 | 16-02 | Filter panel with checkboxes for obligation status, submission status, text search | SATISFIED | filter-review.njk has all 4 filter groups; filter-tracking.njk and filter-completed.njk have correct groups per tab |
| COC-LIST-04 | 16-02 | MOJ sortable table with sortable columns | SATISFIED | `data-module="moj-sortable-table"` + `aria-sort` attributes on all 3 tables |
| COC-LIST-05 | 16-02 | Tabs/grouped views categorising organisations | SATISFIED | 3 tabs: Certificates to review, Obligation tracking, Completed reviews; each with correct data subset |
| COC-LIST-06 | 16-01 | Shared filtering library mirroring registration-filtering.js patterns | SATISFIED | coc-filtering.js: AND between groups, OR within groups, session persistence, distinct clear functions per tab |
| COC-LIST-07 | 16-01 | PRN obligation progress view as tab showing organisations needing support | SATISFIED | Obligation tracking tab shows all orgs with RAG status from prn-obligations.json including green |

All 7 requirement IDs from plans account for all 7 COC-LIST requirements in REQUIREMENTS.md. No orphaned requirements.

### Anti-Patterns Found

None. Scan of all 8 phase files found no TODO/FIXME/PLACEHOLDER comments, no empty implementations, no stub handlers, no console.log-only functions.

### Human Verification Required

#### 1. Tab switching behaviour

**Test:** Navigate to `/v3/certificates-of-compliance/certificates-of-compliance`. Click "Obligation tracking" tab. Apply a filter on that tab. Click "Certificates to review" tab.
**Expected:** Review tab shows unfiltered data (tracking tab's filters do not leak into review tab).
**Why human:** Filter isolation between tabs depends on session key namespacing — can verify the keys are distinct in code, but actual runtime session behaviour requires manual testing.

#### 2. MOJ sortable table column sorting

**Test:** On the review tab, click the "Obligation status" column header.
**Expected:** Rows re-sort by severity (Not met first, then Partial, then Met) using `data-sort-value` spans.
**Why human:** MOJ sortable table JavaScript behaviour requires a browser; cannot verify DOM interaction programmatically.

#### 3. Tracking tab green org inclusion

**Test:** On the Obligation tracking tab with no filters applied, verify organisations with all-green RAG status appear in the table.
**Expected:** Organisations with "On track" (green) tags are visible alongside red/amber ones.
**Why human:** Requires visual confirmation of actual rendered data from prn-obligations.json.

### Gaps Summary

No gaps found. All 11 truths verified, all artifacts substantive and wired, all 7 requirement IDs satisfied.

---

_Verified: 2026-03-17T09:30:00Z_
_Verifier: Claude (gsd-verifier)_
