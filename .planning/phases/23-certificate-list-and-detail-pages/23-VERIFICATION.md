---
phase: 23-certificate-list-and-detail-pages
verified: 2026-03-24T12:00:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
---

# Phase 23: Certificate List and Detail Pages Verification Report

**Phase Goal:** Certificate list page with tabs, search, sortable tables; certificate detail page with summary, declaration, materials breakdown
**Verified:** 2026-03-24T12:00:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Regulator sees a list of all certificates/statements grouped into three tabs: Awaiting review, Not yet submitted, Completed | VERIFIED | `certificates.njk` renders manual tab HTML with three `govuk-tabs__list-item` elements using correct tab IDs and query params |
| 2 | Each tab shows the correct count via a notification badge | VERIFIED | `mojNotificationBadge({ text: reviewCount })`, `inProgressCount`, `completedCount` render in tab labels; route passes live counts (12 review, 7 in-progress, 14 completed from 33 certs) |
| 3 | Obligation status tags (Met / Not met) appear in the table and are sortable via column header click | VERIFIED | `data-module="moj-sortable-table"` on table; `data-sort-value="{{ cert.obligationPercent }}"` on obligation cells; Met/Not-met govukTag rendered per `cert.obligationStatus` |
| 4 | Regulator can search by organisation name or ID and results are filtered across all tabs | VERIFIED | Route filters on `cert.orgName.toLowerCase().indexOf(term)` and `cert.orgId.toLowerCase().indexOf(term)`; hidden `mvp-coc-tab` input preserves active tab; clear search link present |
| 5 | Regulator can see the declaration of compliance showing whether obligations have been met or not met | VERIFIED | `govukInsetText` with conditional "has met" / "has not met" phrasing; `certificate-details.njk` lines 85-93 |
| 6 | Regulator can see the contact details (email, phone) on the certificate detail page | VERIFIED | `cert.contact.email` and `cert.contact.phone` in Approved person summary list |
| 7 | Regulator can see the approved person who signed (name, role, signed date) | VERIFIED | `cert.signer.name`, `cert.signer.role`, `cert.signer.signedDate` in Approved person summary list |
| 8 | Regulator can see per-material obligation breakdown with tonnage and status | VERIFIED | `detail-materials.njk` renders `govukTable` with 5 columns; numComma-formatted tonnage; Met/Not met tags; bold totals row; real breakdown data confirmed (4 materials for orgId 123456) |
| 9 | Regulator can navigate back to the list page from the detail page | VERIFIED | `govukBackLink` href `"/" + version + "/mvp/coc/certificates?mvp-coc-tab=" + activeTab` preserves active tab |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Min Lines | Actual Lines | Status | Details |
|----------|----------|-----------|-------------|--------|---------|
| `app/routes/v3/mvp-coc.js` | Tab filtering, search, enrichment, detail handler | — | 167 | VERIFIED | Exports `registerMvpCocRoutes`; loads cleanly (`node -e "require()"` exits 0) |
| `app/views/v3/mvp/coc/certificates.njk` | List page with tabs, search, sortable table | 150 | 233 | VERIFIED | All required patterns present |
| `app/views/v3/mvp/coc/certificate-details.njk` | Single scrollable detail page | 100 | 101 | VERIFIED | All required sections present |
| `app/views/v3/mvp/coc/includes/detail-materials.njk` | Materials obligation table | 40 | 65 | VERIFIED | govukTable, numComma, bold totals, empty state |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v3/mvp-coc.js` | `app/lib/coc-utils.js` | `require('../../lib/coc-utils')` with `getObligationStatus`, `getMaterialBreakdown` | WIRED | Line 15-17; both functions called in `enrichCertificates` (lines 52-53) |
| `app/views/v3/mvp/coc/certificates.njk` | `app/routes/v3/mvp-coc.js` | Template variables `tabData`, `activeTab`, `reviewCount`, `inProgressCount`, `completedCount`, `searchTerm`, `totalItems` | WIRED | All 7 variables used in template |
| `app/routes/v3/mvp-coc.js` | `app/routes/v3/index.js` | `registerMvpCocRoutes(router)` | WIRED | `v3/index.js` line 26 imports, line 48 registers |
| `app/views/v3/mvp/coc/certificate-details.njk` | `app/routes/v3/mvp-coc.js` | Template variables `cert`, `obligationStatus`, `breakdown`, `activeTab` | WIRED | `cert.orgName`, `cert.signer`, `obligationStatus` all rendered; `activeTab` used in back link |
| `app/views/v3/mvp/coc/certificate-details.njk` | `app/views/v3/mvp/coc/includes/detail-materials.njk` | `{% include version + "/mvp/coc/includes/detail-materials.njk" %}` | WIRED | Line 97; `breakdown` variable in scope from route handler |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| `certificates.njk` | `tabData` | `enrichCertificates()` → `Object.values(certificatesData.certificates)` → `getObligationStatus` / `getMaterialBreakdown` | Yes — 33 real records; tab split produces 12/7/14 counts | FLOWING |
| `certificate-details.njk` | `cert`, `breakdown` | Route finds cert by `orgId`, breakdown from `getMaterialBreakdown(cert.materials)` | Yes — confirmed 4 materials for sample orgId 123456 with real tonnage values | FLOWING |
| `detail-materials.njk` | `breakdown` | Passed via Nunjucks include scope from parent template variable | Yes — loop iterates real material rows with `numComma`-formatted values | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Route module loads and exports correctly | `node -e "typeof require('./app/routes/v3/mvp-coc.js').registerMvpCocRoutes"` | `function` | PASS |
| `enrichCertificates` produces real data | Inline node test against certificates.json | 33 certs, `pct: 100` for met, `pct: 99` for not-met, 12/7/14 tab split | PASS |
| coc-utils functions return expected types | `getObligationStatus` → `'met'`; `getMaterialBreakdown` → 4-item array | Confirmed | PASS |
| No exploration-only features in templates | grep for `select-all`, `assignedTo`, `scenario`, `moj-sub-navigation`, `companies-house` | No matches in either template | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| LIST-01 | 23-01-PLAN | Regulator can view a list of all certificates/statements with their submission status | SATISFIED | `enrichCertificates` returns all 33 certs; `tabData` renders all certs in relevant tab |
| LIST-02 | 23-01-PLAN | Regulator can view whether each producer/CS has submitted their certificate/statement | SATISFIED | Submission status tab split (Not submitted / Late → in-progress tab); status tags in in-progress table |
| LIST-03 | 23-01-PLAN | Regulator can view each producer/CS's progress towards meeting recycling obligations | SATISFIED | `obligationPercent` enriched from real material data; percentage tags with colour thresholds in in-progress tab; Met/Not-met tags in review and completed tabs |
| LIST-04 | 23-01-PLAN | Regulator can sort the list by met/not met status | SATISFIED | `data-module="moj-sortable-table"` + `data-sort-value="{{ cert.obligationPercent }}"` on obligation cells; `aria-sort="none"` on column headers |
| DETAIL-01 | 23-02-PLAN | Regulator can view a submitted declaration of compliance showing whether obligations have been met or not met | SATISFIED | `govukInsetText` with conditional "has met its recycling obligations" / "has not met its recycling obligations" text |
| DETAIL-02 | 23-02-PLAN | Regulator can view the contact details of the producer/CS | SATISFIED | `cert.contact.email` and `cert.contact.phone` in Approved person summary list |
| DETAIL-03 | 23-02-PLAN | Regulator can view the approved person who signed | SATISFIED | `cert.signer.name`, `cert.signer.role`, `cert.signer.signedDate` in Approved person summary list |
| DETAIL-04 | 23-02-PLAN | Regulator can view per-material obligation progress on the certificate | SATISFIED | `detail-materials.njk` renders per-material table with obligation/acquired/outstanding tonnage, status tags, and totals row |

All 8 requirement IDs from phase plans are accounted for. No orphaned requirements. No requirements claimed for Phase 23 in REQUIREMENTS.md that are absent from the plan frontmatter.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `certificates.njk` | 1 | `extends "layouts/" + version + ".html"` — inconsistent extension vs `certificate-details.njk` which uses `.njk` | Info | None functional — Prototype Kit nunjucks loader resolves `.html` to `.njk` fallback when `useNjkExtensions=false`. Both templates render correctly. |
| `certificates.njk` | 42 | `govukButton` present | Info | Not a violation of D-10 (no action buttons). This is the search submit button inside `moj-search__button` class. Correctly scoped. |

No blockers. No stubs. No hardcoded empty data. No TODO/FIXME/placeholder comments.

---

### Human Verification Required

#### 1. Tab switching changes column layout

**Test:** Visit `/v3/mvp/coc/certificates`. Click each tab (Awaiting review, Not yet submitted, Completed).
**Expected:** Column headers change per tab — review shows Org/Type/Obligation/Submission date; in-progress shows Org/Type/Status/Obligations met; completed shows Org/Type/Obligation/Outcome/Submission date.
**Why human:** Column header switching is conditional Nunjucks that requires browser render to confirm correct branch.

#### 2. Sort interaction works on obligation column

**Test:** On any tab with data, click the "Obligation" or "Obligations met" column header.
**Expected:** Rows re-sort by obligation percentage (MoJ sortable table JS takes over).
**Why human:** Requires JavaScript execution in browser; `data-module="moj-sortable-table"` is present but JS execution cannot be confirmed statically.

#### 3. Document type switching (Certificate vs Statement)

**Test:** Navigate to detail page for orgId=123456 (compliance scheme) and for a direct producer orgId.
**Expected:** Compliance scheme shows "Statement of compliance 2026" caption; producer shows "Certificate of compliance 2026".
**Why human:** Requires verifying both branches of `docType` logic with real data in browser.

#### 4. Search with tab preservation

**Test:** Switch to "Completed" tab, then search for an organisation name.
**Expected:** Search results show in the Completed tab (not reset to Awaiting review).
**Why human:** Requires form submission behaviour across tabs; hidden input preservation needs browser confirmation.

---

### Gaps Summary

No gaps found. All 9 observable truths verified. All 4 artifacts exist, are substantive, and are wired with real data flowing through the full pipeline. All 8 requirement IDs satisfied.

The only notable observation is a cosmetic inconsistency: `certificates.njk` extends `layouts/v3.html` while `certificate-details.njk` extends `layouts/v3.njk`. Both resolve correctly via Prototype Kit's fallback loader. This is worth normalising in a future tidy-up but does not affect function.

---

_Verified: 2026-03-24T12:00:00Z_
_Verifier: Claude (gsd-verifier)_
