---
phase: quick
plan: 01
subsystem: certificates-of-compliance
tags: [cleanup, query-removal, v3]
dependency_graph:
  requires: []
  provides: [clean-coc-without-query]
  affects: [v3-coc-routes, v3-coc-views, coc-filtering]
tech_stack:
  added: []
  patterns: []
key_files:
  created: []
  modified:
    - app/routes/v3/certificates-of-compliance.js
    - app/lib/coc-filtering.js
    - app/views/v3/certificates-of-compliance/certificate-details.njk
    - app/views/v3/certificates-of-compliance/email-organisation.njk
    - app/views/v3/certificates-of-compliance/email-edit.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--minimal-filters.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--moj-filters.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--receipt-decision.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--task-filters.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--top-filters.njk
    - app/views/v3/certificates-of-compliance/certificates-of-compliance--unified-status.njk
    - app/views/v3/includes/certificates-of-compliance/activity-log.njk
    - app/views/v3/includes/certificates-of-compliance/filter-certificates.njk
    - app/views/v3/includes/certificates-of-compliance/filter-completed.njk
  deleted:
    - app/views/v3/certificates-of-compliance/query-certificate.njk
decisions:
  - Converted seed activity log entries with type 'Queried' to type 'Note' to preserve historical context
  - Removed Query email entries from seed data entirely (email template no longer exists)
  - Kept natural-language uses of 'query' in note content (e.g. 'Signer role query') as they are not query functionality
metrics:
  duration: 8min
  completed: 2026-03-20
---

# Quick Task 260320-irb: Remove query concept from v3 CoC Summary

Stripped all query-related functionality from v3 Certificate of Compliance: routes, views, filters, activity log, email templates, and status tags. 178 lines removed from routes, 194 lines removed from views.

## Changes Made

### Task 1: Remove query logic from routes and filtering (59d7405)

- Removed query-certificate GET/POST route handlers entirely
- Removed 'query' email template from `getEmailTemplateContent`
- Removed mark-as-queried logic from email-edit POST handler
- Removed `previouslyQueried` flag enrichment from main list page
- Removed 'Queried' from completed tab/count filters across all variants
- Removed `coc-just-queried` banner flag logic from certificate details
- Cleaned seed activity log: converted Queried entries to Notes, removed Query email entries
- Updated `coc-filtering.js` comments to remove Queried references

### Task 2: Remove query references from all view templates (2d4e200)

- Deleted `query-certificate.njk` page
- Removed query notification banner from `certificate-details.njk`
- Removed Queried status tag rendering from all 7 list page variants
- Removed 'Queried' from action button conditions on detail page
- Removed 'Queried' from actioned-by display conditions
- Removed Query radio option from `email-organisation.njk`
- Removed queried-materials checkboxes and mark-as-queried radios from `email-edit.njk`
- Removed Queried entry type rendering from `activity-log.njk` include
- Removed Queried from filter checkboxes in `filter-certificates.njk` and `filter-completed.njk`

### Task 3: Verify application starts and pages render

- JS files parse and load without errors
- Final grep confirms zero query-concept references remain
- Only remaining 'query' occurrences are Express `req.query.*` (URL parameters) and natural language in note content

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

- [x] query-certificate.njk deleted
- [x] Commits 59d7405 and 2d4e200 exist
- [x] Zero query-concept references in routes, views, includes, and filtering
- [x] Application loads without errors
