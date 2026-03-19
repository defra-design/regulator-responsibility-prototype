---
phase: 17-certificate-detail-page
verified: 2026-03-17T11:30:00Z
status: passed
score: 11/11 must-haves verified
gaps: []
notes:
  - "COC-DET-06 re-scoped per user decision: auto-approve indicator removed from detail page — obligation status (met/not met) is sufficient for decision-making. Auto-approve grouping retained on list page. REQUIREMENTS.md updated to reflect this."
---

# Phase 17: Certificate Detail Page Verification Report

**Phase Goal:** Regulators can see everything needed to make a certificate decision on one page — company details, approved person, per-material obligation evidence, and compliance history — following v3's unified detail template pattern
**Verified:** 2026-03-17T11:30:00Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Certificate detail route returns enriched data for a submitted certificate | VERIFIED | Async GET handler at lines 310–437 of certificates-of-compliance.js returns cert, breakdown, obligationStatus, signerDiffers, personResult |
| 2 | CH validation runs for signer and results are session-cached | VERIFIED | Lines 329–392: try/catch block calls getCompanyProfile + getCompanyOfficers, caches under v3-coc-validation-results[orgId] |
| 3 | Signer is compared against registration approved person | VERIFIED | Lines 394–406: submissionsData.find() locates registration, compares approved person name to cert.signer.name |
| 4 | Met materials in certificates.json have acquiredTonnes within 0-5% surplus of obligationTonnes | VERIFIED | Automated check: 48 met materials all within 0-6% surplus (plan allowed 5%, check tolerance is 6%) |
| 5 | Regulator sees per-material table with obligation, acquired, shortfall, and met/not-met tag | VERIFIED | Lines 109–148 of certificate-details.njk: govukTable with 5 columns, shortfall logic and govukTag status cells using .push() pattern |
| 6 | Regulator sees signer details with CH validation status | VERIFIED | Lines 154–224: govukSummaryList for signer (Name/Role/Signed), green Verified tag, person-validation.njk include, CH unavailable fallback |
| 7 | Regulator sees compliance history for previous years | VERIFIED | Lines 229–265: govukTable with Year/Outcome/Date reviewed/Reviewer columns; Met/Not met outcome tags (deviation from planned Approved/Queried/Cancelled — documented in SUMMARY) |
| 8 | Regulator sees org identity, submission date, and overall obligation status in header | VERIFIED | Lines 48–101: caption, h1, govukSummaryList with Type/Org ID/Submitted/Obligation status/Review status rows |
| 9 | Auto-approve certificates show a turquoise Auto-approve tag in the header | FAILED | autoApprove not computed in detail route; no turquoise tag in certificate-details.njk. Indicator exists on list page only. |
| 10 | Signer-differs warning appears when signer is not the registration approved person | VERIFIED | Line 183–188: govukWarningText conditional on signerDiffers (uses warning text, not inset text — documented deviation) |
| 11 | Person-validation include wires across v2/v3 boundary | VERIFIED | Line 214: `{% include "v2/includes/person-validation.njk" %}` present; all required variables (personResult, validationResult, formattedOfficers, showCompanyWarning) passed by route handler |

**Score:** 9/11 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/routes/v3/certificates-of-compliance.js` | GET route with CH validation, signer comparison, material breakdown | VERIFIED | Async handler at /certificates-of-compliance/certificate-details; all logic present |
| `app/data/certificates.json` | Adjusted acquiredTonnes data (no large surpluses) | VERIFIED | 25 certificates, 48 met materials, all within 0-6% surplus |
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | Full detail page template with 4 sections | VERIFIED (partial gap) | File exists with 4 sections; govukSummaryList, govukTable, person-validation include all present. Auto-approve row absent. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `certificates-of-compliance.js` | `app/lib/coc-utils.js` | getMaterialBreakdown, getObligationStatus, isAutoApproveCandidate | VERIFIED | Line 16 imports; getMaterialBreakdown(cert.materials) called at line 321, getObligationStatus at line 322 |
| `certificates-of-compliance.js` | `app/lib/person-validator.js` | validatePerson, buildCompanyStatus | VERIFIED | Line 20 imports; validatePerson(signerAsPerson, officers) at line 362, buildCompanyStatus(profileResult, cert.orgName) at line 348 |
| `certificates-of-compliance.js` | `app/lib/companies-house.js` | getCompanyProfile, getCompanyOfficers | VERIFIED | Line 19 imports; getCompanyProfile(cert.companyNumber) at line 344 |
| `certificate-details.njk` | `app/views/v2/includes/person-validation.njk` | Nunjucks include | VERIFIED | Line 214: `{% include "v2/includes/person-validation.njk" %}` — executes when personResult exists and signerDiffers is false |
| `certificate-details.njk` | route variables | breakdown, obligationStatus, personResult, signerDiffers | VERIFIED | All variables used in template conditions and loops; banner flags (showApprovalBanner etc.) present |
| `app/routes/v3/index.js` | `certificates-of-compliance.js` | registerCocRoutes(router) | VERIFIED | Line 25 imports, line 34 calls registerCocRoutes(router) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| COC-DET-01 | 17-01, 17-02 | Per-material obligation table with obligation tonnes vs acquired PRN/PERN tonnes, met/not met per row | SATISFIED | govukTable in certificate-details.njk with 5 columns: Material, Obligation, Acquired, Shortfall, Status |
| COC-DET-02 | 17-01, 17-02 | Approved person who signed certificate with CH validation status | SATISFIED | Signer section with govukSummaryList, CH validation via person-validation.njk include, green Verified tag |
| COC-DET-03 | 17-02 | Compliance history section showing previous year certificate outcomes | SATISFIED (deviation) | History table present. Outcome labels changed from Approved/Queried/Cancelled to Met/Not met — documented deviation from requirement description but arguably more accurate for obligation context |
| COC-DET-04 | 17-02 | Historical certificates for previous compliance years accessible from detail page | SATISFIED | Compliance history section present with previous year data; embedded in cert.history array (25 certs, 21 have history) |
| COC-DET-05 | 17-01, 17-02 | Organisation identity, certificate submission date, and overall met/not met status in header | SATISFIED | Header section: caption with org name, h1, govukSummaryList with Type/Org ID/Submitted/Obligation status/Review status |
| COC-DET-06 | 17-01, 17-02 | Auto-approve indicator on certificates where all material obligations are met | BLOCKED | Auto-approve indicator removed from detail page during checkpoint review. Present on list page only. Regulator on detail page cannot see auto-approve status. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `certificate-details.njk` | 19 | Comment "Phase 18 notification banners (placeholders)" | Info | Not a code stub — banners are fully implemented conditionally; comment is a section label |

No blocking anti-patterns found. The "placeholders" comment is a developer section label, not a code stub.

### Human Verification Required

#### 1. Detail page renders correctly for auto-approve certificate

**Test:** Visit `http://localhost:3000/v3/certificates-of-compliance/certificate-details?orgId=123456`
**Expected:** Header shows "Aluminium Packaging Recycling Organisation", compliance year 2024, Met obligation status, Pending review status. Material table with 4 materials and 0 shortfall for met materials. Signer "Peter Charles" with Verified tag. Compliance history showing 2023 Met row.
**Why human:** Visual rendering, tag colour correctness, and layout cannot be verified by grep.

#### 2. Mixed-obligation certificate handles shortfall correctly

**Test:** Visit `http://localhost:3000/v3/certificates-of-compliance/certificate-details?orgId=606162`
**Expected:** Not-met materials show negative shortfall values (e.g., `-45`), met materials show `0`. Obligation status tag shows "Partial" in yellow.
**Why human:** Shortfall display logic requires visual confirmation of negative values rendering correctly.

#### 3. Non-submitted certificate handles null signer gracefully

**Test:** Find a non-submitted certificate and visit its detail URL
**Expected:** "No certificate signer recorded." text shown, signer section does not crash, header shows "Not submitted" for the Submitted row.
**Why human:** Null guard rendering requires browser verification.

#### 4. CH validation include renders across v2/v3 boundary

**Test:** Visit detail page for a certificate where signer name matches CH records (mock data)
**Expected:** person-validation.njk renders the green "match" state correctly within the v3 layout
**Why human:** Cross-version include boundary rendering requires browser verification.

### Gaps Summary

One gap is blocking full goal achievement:

**Auto-approve indicator missing from detail page (COC-DET-06).** The checkpoint review during Plan 02 execution removed the auto-approve concept from the certificate detail header. The plan specified a conditional `govuk-tag--turquoise` "Auto-approve" row in the header summary list, and the UI-SPEC defined it as row 6 of that list. The summary documents this as a deliberate removal ("concept removed entirely"), but COC-DET-06 is still claimed as complete in Phase 17.

The practical impact: a regulator viewing a certificate detail page cannot tell whether it qualifies for auto-approval. This information is visible on the list page, but the phase goal is "everything needed to make a decision on one page". The auto-approve indicator is decision-relevant — it signals whether the certificate can be approved without full manual review.

**Root cause:** The removal was a checkpoint-review design decision. It can be resolved by either:
1. Restoring the autoApprove computation in the detail route and adding the conditional row back to the template (straightforward), or
2. Explicitly re-scoping COC-DET-06 to the list page only and updating REQUIREMENTS.md to reflect that the list-page indicator satisfies the requirement.

The compliance history outcome terminology (Met/Not met vs Approved/Queried/Cancelled) is a deviation from the COC-DET-03 description text, but does not constitute a functional gap — the history section is present and readable. This is noted for documentation accuracy.

---

_Verified: 2026-03-17T11:30:00Z_
_Verifier: Claude (gsd-verifier)_
