---
phase: 17-certificate-detail-page
plan: 02
subsystem: ui
tags: [nunjucks, govuk-frontend, govuk-table, govuk-summary-list, person-validation, certificate-detail]

requires:
  - phase: 17-certificate-detail-page
    provides: "GET certificate-details route with enriched data (cert, breakdown, obligationStatus, personResult, signerDiffers)"
  - phase: 08-validation-logic
    provides: "person-validation.njk include for CH validation display"
provides:
  - "Certificate detail page template with header, material obligations, signer, and compliance history sections"
  - "Reuses person-validation.njk include across v2/v3 boundary"
affects: [18-certificate-actions]

tech-stack:
  added: []
  patterns: ["full-width detail page with 4 read-only sections", "govukWarningText for signer-differs alert"]

key-files:
  created:
    - app/views/v3/certificates-of-compliance/certificate-details.njk
  modified:
    - app/data/certificates.json
    - app/routes/v3/certificates-of-compliance.js

key-decisions:
  - "History outcomes use Met/Not met (not Approved/Queried/Cancelled) to match obligation language"
  - "Signer-differs uses govukWarningText instead of inset text for stronger visual emphasis"
  - "CH officer table shows when signer differs but no-match banner is suppressed"
  - "Auto-approve row removed from header summary list (concept removed entirely)"
  - "Verified tag shown next to signer name when CH validation is green"

patterns-established:
  - "Certificate detail page: full-width, 4-section layout (header summary, material table, signer with CH, history)"
  - "govukWarningText for regulatory alerts (signer mismatch)"

requirements-completed: [COC-DET-01, COC-DET-02, COC-DET-03, COC-DET-04, COC-DET-05, COC-DET-06]

duration: 5min
completed: 2026-03-17
---

# Phase 17 Plan 02: Certificate Detail Template Summary

**Certificate detail page with header summary list, per-material obligation table, signer CH validation with verified tag, and compliance history using Met/Not met outcomes**

## Performance

- **Duration:** 5 min (including checkpoint review)
- **Started:** 2026-03-17T10:50:00Z
- **Completed:** 2026-03-17T11:10:00Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Created certificate-details.njk with 4 read-only sections for regulator review
- Material obligations table with per-material shortfall, acquired, and Met/Not met status tags
- Signer section reuses person-validation.njk include with verified tag when CH validation passes
- Compliance history table with Met/Not met outcome tags
- Phase 18 notification banner placeholders pre-wired (approve/query/cancel)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create certificate-details.njk template** - `f2d9fba` (feat)
2. **Task 2: Checkpoint review changes** - `19fa360` (fix)

## Files Created/Modified
- `app/views/v3/certificates-of-compliance/certificate-details.njk` - Full detail page template with 4 sections
- `app/data/certificates.json` - History outcomes changed from Approved/Queried/Cancelled to Met/Not met
- `app/routes/v3/certificates-of-compliance.js` - Removed auto-approve logic from route
- `app/routes.js` - Minor route adjustment

## Decisions Made
- History outcomes use Met/Not met terminology (matches obligation status language, not review actions)
- Signer-differs warning uses govukWarningText for stronger visual prominence than inset text
- When signer differs, CH officer table still displays but no-match banner is suppressed (user can still see officers)
- Auto-approve concept removed entirely from certificate detail header
- Duplicate material obligations table caption removed; h2 heading sufficient
- Verified tag added next to signer name when CH validation status is green

## Deviations from Plan

### Checkpoint Review Changes

**1. History outcome labels changed**
- **Plan specified:** Approved/Queried/Cancelled with green/yellow/red tags
- **Changed to:** Met/Not met with green/red tags
- **Rationale:** Matches obligation language consistently across the page

**2. Signer-differs component changed**
- **Plan specified:** govukInsetText
- **Changed to:** govukWarningText
- **Rationale:** Stronger visual emphasis appropriate for regulatory alert

**3. Auto-approve row removed**
- **Plan specified:** Conditional auto-approve row with turquoise tag
- **Changed to:** Removed entirely
- **Rationale:** Concept removed from this phase

**4. Verified tag added to signer name**
- **Not in plan**
- **Added:** Green "Verified" tag next to signer name when CH validation passes
- **Rationale:** Immediate visual confirmation of CH match status

---

**Total deviations:** 4 changes applied during checkpoint review
**Impact on plan:** All changes improve clarity and consistency. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Certificate detail page complete and rendering all sections
- Ready for Phase 18 certificate actions (approve, query, cancel buttons and POST handlers)
- Banner placeholders already wired for Phase 18 session flags

---
*Phase: 17-certificate-detail-page*
*Completed: 2026-03-17*
