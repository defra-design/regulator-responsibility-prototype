---
phase: 27-bulk-email-notifications-for-producers
plan: 01
subsystem: notifications
tags: [bulk-email, scenarios, session-overrides, govuk-radios, sortable-table]
dependency_graph:
  requires: [mvp-coc enrichCertificates pattern, certificates.json, coc-utils]
  provides: [registerM2NotificationRoutes, SCENARIOS config, sent history session, contacted flag overrides]
  affects: [mvp-coc-status-overrides session key]
tech_stack:
  added: []
  patterns: [scenario-based filtering, session override extension with Object.assign, sent history array with unshift]
key_files:
  created:
    - app/routes/v3/m2-notifications.js
    - app/views/v3/m2/notifications/select-scenario.njk
    - app/views/v3/m2/notifications/review-send.njk
    - app/views/v3/m2/notifications/sent-history.njk
    - app/views/v3/m2/notifications/includes/notification-sub-nav.njk
  modified:
    - app/routes/v3/index.js
decisions:
  - "Duplicated enrichCertificates into m2-notifications.js for self-containment rather than importing from mvp-coc"
  - "Filter thresholds: obligation-met (met status), prns-not-accepted (50-74%), near-deadline (75-99%), reminder (0-49%)"
metrics:
  duration: 2min
  completed: "2026-04-01T15:17:16Z"
---

# Phase 27 Plan 01: Bulk notification routes and templates Summary

Route file with 4 scenario filters and 5 handlers, plus 3 page templates and shared sub-nav for bulk email notification flow

## What Was Built

### Route file (m2-notifications.js)
- SCENARIOS config with 4 mutually exclusive filters targeting not-submitted certificates by obligation status/percent
- Self-contained enrichCertificates with contacted flag support
- GET/POST select-scenario (with error redirect for empty selection)
- GET review-send (reads scenario from session, computes filtered count)
- POST send (marks matching certs as contacted via Object.assign override extension, adds to sent history, sets success banner)
- GET sent-history (reads history array and one-time success banner)
- Registered via registerM2NotificationRoutes in v3 index.js

### Templates
- **select-scenario.njk**: govukRadios with 4 scenarios, live recipient counts in hints, error summary and inline error handling
- **review-send.njk**: govukSummaryList (notification + recipients), govukInsetText/govukWarningText for zero recipients, button group with send/preview/cancel
- **sent-history.njk**: Page heading with caption, deadline banner, shared sub-nav, success notification banner, govukButton entry point, moj-sortable-table with 4 columns, empty state
- **notification-sub-nav.njk**: Shared include with Overview, Submissions, Notifications links and aria-current for active page

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | df4ba40 | Route file with SCENARIOS config and all handlers |
| 2 | 376bb07 | Notification page templates and shared sub-nav include |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None - all data sources are wired through enrichCertificates and session state.

## Self-Check: PASSED
