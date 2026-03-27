---
phase: 24-accept-and-cancel-actions
plan: 01
subsystem: v3-mvp-coc
tags: [accept, cancel, session-overrides, route-handlers, action-pages]
dependency_graph:
  requires: [22-01, 23-02]
  provides: [accept-route-handlers, cancel-route-handlers, accept-template, cancel-template, success-banner-flags]
  affects: [certificate-details, certificates-list]
tech_stack:
  added: []
  patterns: [session-override-write, success-banner-flag, reason-label-mapping, resubmission-flag]
key_files:
  created:
    - app/views/v3/mvp/coc/accept-certificate.njk
    - app/views/v3/mvp/coc/cancel-certificate.njk
  modified:
    - app/routes/v3/mvp-coc.js
decisions:
  - "Cancel sets reviewStatus to Pending (not Cancelled) per D-09 to simulate resubmission"
  - "Resubmission flag preserved on accept so tag persists after accepting a resubmitted cert"
  - "3 simplified cancel reasons (Data issue, Incorrect signer, Other) per D-05"
metrics:
  duration: 4min
  completed: 2026-03-24
---

# Phase 24 Plan 01: Accept and cancel route handlers and templates Summary

Accept and cancel POST handlers write session overrides with reviewer audit trail; accept confirmation page and cancel form with 3 reason radios, character count note, and warning text.

## What was built

### Route handlers (app/routes/v3/mvp-coc.js)

- Added `ACCEPT_SUCCESS` and `CANCEL_SUCCESS` session keys for one-time success banners
- Added `todayFormatted()` helper for action date formatting
- Updated `enrichCertificates` to copy `resubmission` flag from session overrides
- Updated detail page GET to read/clear success banner flags and pass to template
- GET `/mvp/coc/accept-certificate` -- looks up cert via enrichCertificates, renders confirmation page
- POST `/mvp/coc/accept-certificate` -- writes `reviewStatus: 'Accepted'` with reviewer name and date, preserves existing resubmission flag
- GET `/mvp/coc/cancel-certificate` -- looks up cert, renders cancel form page
- POST `/mvp/coc/cancel-certificate` -- writes `reviewStatus: 'Pending'` with `resubmission: true`, cancel reason label, and note

### Accept template (app/views/v3/mvp/coc/accept-certificate.njk)

- Extends versioned layout, back link to detail page
- H1: "Are you sure you want to accept this {certificate/statement} for {org name}?"
- Green "Accept {docType}" button with cancel link in button group

### Cancel template (app/views/v3/mvp/coc/cancel-certificate.njk)

- Extends versioned layout, back link to detail page
- H1: "Cancel submission for {org name}"
- 3 reason radios: Data issue, Incorrect signer, Other
- Character count textarea (1000 chars) for note to organisation
- Warning text about notification to organisation
- Red "Cancel submission" button with back link

## Commits

| # | Hash | Message | Files |
|---|------|---------|-------|
| 1 | 9fa15f4 | feat(24-01): add accept/cancel route handlers and update enrichCertificates | app/routes/v3/mvp-coc.js |
| 2 | b621481 | feat(24-01): create accept and cancel page templates | accept-certificate.njk, cancel-certificate.njk |

## Deviations from Plan

None -- plan executed exactly as written.

## Known Stubs

None -- all routes are wired to session overrides, templates render with live cert data.
