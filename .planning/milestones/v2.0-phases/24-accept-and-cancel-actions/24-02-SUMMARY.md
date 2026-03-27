---
phase: 24-accept-and-cancel-actions
plan: 02
subsystem: v3-mvp-coc-detail-page
tags: [govuk, nunjucks, certificate-actions, detail-page, banners, audit-trail]
dependency_graph:
  requires: [24-01]
  provides: [detail-page-actions, success-banners, resubmission-tag, audit-trail]
  affects: [certificate-details.njk]
tech_stack:
  added: []
  patterns: [dynamic-summary-list-rows, conditional-button-groups, one-time-banner]
key_files:
  modified:
    - app/views/v3/mvp/coc/certificate-details.njk
decisions:
  - Used Nunjucks push pattern for dynamic summary list rows to support conditional resubmission and audit trail rows
metrics:
  duration: 1min
  completed: "2026-03-24"
---

# Phase 24 Plan 02: Detail page buttons, banners, resubmission tag, audit trail Summary

Conditional action buttons (accept/cancel) with success notification banners, purple resubmission tag, and reviewer audit trail rows on the certificate detail page.

## What Was Done

### Task 1: Add success banners, action buttons, resubmission tag, and audit rows to detail page
**Commit:** `5299973`
**Files modified:** `app/views/v3/mvp/coc/certificate-details.njk`

Added four features to the certificate detail page:

1. **Success notification banner** -- Conditional `govukNotificationBanner` with `type: "success"` showing "{Certificate/Statement} accepted" or "Submission cancelled" after an action. One-time display via session flags.

2. **Resubmission tag** -- Dynamic summary list row with purple `govukTag` ("Resubmitted") shown when `cert.resubmission` is truthy.

3. **Audit trail rows** -- "Reviewed by" and "Review date" rows appended to the certificate summary list when `cert.reviewedBy` exists.

4. **Action buttons** -- Conditional button group below the certificate summary:
   - When `reviewStatus === 'Pending'`: green "Accept {docTypeLower}" button + red "Cancel submission" warning button
   - When `reviewStatus === 'Accepted'`: red "Cancel submission" warning button only (ACTION-05)
   - No buttons when status is Cancelled

Used the Nunjucks push pattern to build dynamic summary list rows, avoiding unsupported array filter operations.

## Deviations from Plan

None -- plan executed exactly as written.

## Known Stubs

None -- all data sources are wired to session variables provided by Plan 01 route handlers.

## Verification Results

All 17 acceptance criteria verified via grep:
- `govukNotificationBanner` present
- `acceptSuccess` and `cancelSuccess` conditionals present
- `accept-certificate?orgId` and `cancel-certificate?orgId` button hrefs present
- `govuk-button--warning` class on cancel buttons
- `Resubmitted` text with `govuk-tag--purple` class
- `Reviewed by` and `Review date` audit trail rows
- `cert.reviewedBy` conditional for audit rows
- `cert.resubmission` conditional for resubmission tag
- `cert.reviewStatus == 'Pending'` and `cert.reviewStatus == 'Accepted'` conditionals
- No `{% from %}` imports in file

## Checkpoint

Task 2 is a `checkpoint:human-verify` requiring manual browser verification of the complete accept and cancel flows across Plans 01 and 02.

## Self-Check: PASSED
