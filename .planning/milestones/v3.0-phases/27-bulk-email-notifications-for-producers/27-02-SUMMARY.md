---
phase: 27-bulk-email-notifications-for-producers
plan: 02
subsystem: notifications
tags: [dashboard-integration, contacted-tag, sub-navigation, session-overrides]
dependency_graph:
  requires: [m2-notifications routes, enrichCertificates, mvp-coc-status-overrides]
  provides: [Notifications sub-nav link, Contacted tag on list and detail views]
  affects: [certificates--cards-overview, submissions-tabs, certificate-details, mvp-coc enrichCertificates]
tech_stack:
  added: []
  patterns: [session override property passthrough, conditional govukTag rendering]
key_files:
  created: []
  modified:
    - app/routes/v3/mvp-coc.js
    - app/views/v3/mvp/coc/certificates--cards-overview.njk
    - app/views/v3/mvp/coc/includes/submissions-tabs.njk
    - app/views/v3/mvp/coc/certificate-details.njk
decisions:
  - "Contacted tag uses govuk-tag--blue to match notification theme and distinguish from status tags"
  - "Tag placed after resubmission tag in table rows so both can display simultaneously"
metrics:
  duration: 1min
  completed: "2026-04-01T15:21:00Z"
---

# Phase 27 Plan 02: Dashboard integration with Contacted tags and Notifications sub-nav

Integrated notification feature into existing MVP dashboard: sub-nav link to sent history, blue Contacted tag on submissions table rows and certificate detail pages, with enrichCertificates passthrough for contacted session overrides

## What Was Built

### Route changes (mvp-coc.js)
- Extended enrichCertificates to pass through `contacted`, `contactedDate`, and `contactedScenario` properties from session overrides to all templates that consume enriched certificate data

### Template changes
- **certificates--cards-overview.njk**: Added third sub-nav item "Notifications" linking to `/m2/notifications/sent-history`
- **submissions-tabs.njk**: Added conditional blue "Contacted" tag after the resubmission tag in the organisation cell of table rows
- **certificate-details.njk**: Added conditional blue "Contacted" tag below the page heading, before the summary list

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | a669c87 | Integrate notification feature with dashboard and detail views |

## Checkpoint Pending

Task 2 (checkpoint:human-verify) is pending user verification of the full end-to-end notification flow. See plan for verification steps.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None - all data flows are wired through enrichCertificates session overrides set by m2-notifications routes.

## Self-Check: PASSED
