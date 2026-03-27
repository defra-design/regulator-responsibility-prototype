---
phase: 23-certificate-list-and-detail-pages
plan: 01
subsystem: v3-mvp-coc
tags: [certificate-list, tabs, search, sortable-table, route-handler]
dependency_graph:
  requires: [coc-utils, certificates.json]
  provides: [mvp-coc-routes, certificate-list-page]
  affects: [v3-mvp-coc-detail-page]
tech_stack:
  added: []
  patterns: [server-side-tabs, url-parsed-query-params, session-key-cleanup, enrichCertificates-helper]
key_files:
  created:
    - app/routes/v3/mvp-coc.js
    - app/views/v3/mvp/coc/certificates.njk
  modified: []
decisions:
  - "Used url.parse for query params and delete session keys pattern to prevent Prototype Kit auto-store leaking"
  - "Capped acquired at obligation in percent calc (Math.min) to prevent >100% display"
metrics:
  duration: 5min
  completed: "2026-03-24T11:28:00Z"
---

# Phase 23 Plan 01: Certificate list and detail route handler Summary

MVP CoC route module with enrichCertificates helper, 3-tab list page with sortable tables, search, and detail handler serving LIST-01 through LIST-04.

## What Was Built

### Task 1: MVP route module (11e4649)

Created `app/routes/v3/mvp-coc.js` with:

- **SESSION_KEYS** expanded with TAB, SEARCH, STATUS_OVERRIDES using `mvp-coc-` prefix
- **enrichCertificates** helper: applies session overrides, computes obligationStatus via getObligationStatus, calculates obligationPercent with per-material cap, attaches breakdown
- **GET /mvp/coc/certificates**: reads tab and search from parsed URL query, deletes session keys, splits certs into review/in-progress/completed arrays, renders with tab data and counts
- **GET /mvp/coc/certificate-details**: finds cert by orgId, enriches, renders with breakdown and activeTab for back link

### Task 2: Certificate list page template (0733267)

Created `app/views/v3/mvp/coc/certificates.njk` (233 lines) with:

- **Three tabs** with mojNotificationBadge counts: Awaiting review, Not yet submitted, Completed
- **Search box** preserving active tab via hidden input, with clear search link
- **Sortable tables** per tab matching UI-SPEC Column Contract:
  - Review: Organisation, Type, Obligation (tag), Submission date
  - In-progress: Organisation, Type, Status (tag), Obligations met (percentage tag with colour thresholds)
  - Completed: Organisation, Type, Obligation (tag), Outcome (tag), Submission date
- **Organisation links** to certificate-details page
- **Empty states** per tab and for search no-results
- **Stripped exploration features**: no checkboxes, assign bar, scenario mode, filter panels, pagination, allocation columns

## Requirements Delivered

| Requirement | Description | Status |
|-------------|-------------|--------|
| LIST-01 | List shows all certificates | Done |
| LIST-02 | Submission status visible per tab | Done |
| LIST-03 | Obligation progress shown | Done |
| LIST-04 | Sortable by met/not met | Done |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None. Both files are fully functional with real data from certificates.json.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | 11e4649 | MVP CoC route module with tab filtering, search, and detail handler |
| 2 | 0733267 | Certificate list page with tabs, search, and sortable table |

## Self-Check: PASSED

All files exist. All commits verified.
