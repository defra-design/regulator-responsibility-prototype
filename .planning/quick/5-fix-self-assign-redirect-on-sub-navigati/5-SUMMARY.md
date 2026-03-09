---
phase: quick
plan: 5
subsystem: case-management
tags: [bug-fix, redirect, navigation, variants]
dependency_graph:
  requires: []
  provides: [variant-aware-redirect]
  affects: [self-assign, unassign, org-page-variants]
tech_stack:
  added: []
  patterns: [allowlist-validated-redirect, hidden-form-field-passthrough]
key_files:
  created: []
  modified:
    - app/views/v2/includes/org-tasks-table.njk
    - app/routes/v2/dashboard.js
    - app/views/v2/organisation--v2.njk
    - app/views/v2/organisation--tabbed_experiment.njk
    - app/views/v2/organisation--sub-navigation_experiment.njk
    - app/views/v2/organisation--accordion_experiment.njk
    - app/views/v2/unassign.njk
decisions:
  - Allowlist validation over open redirect for from-page parameter
  - Base organisation page unchanged (empty from-page defaults to existing behaviour)
metrics:
  duration: 3min
  completed: "2026-03-09T09:33:00Z"
---

# Quick Task 5: Fix Self-assign Redirect on Sub-navigation Variants

Variant-aware redirect using allowlisted from-page hidden field so self-assign and unassign return to the originating design variant page.

## What Changed

### Task 1: Add from-page hidden field and fix redirect handlers (2bfb803)

Added a `from-page` hidden field to all self-assign forms across variant templates. The shared `org-tasks-table.njk` include uses `{{ orgPageVariant or '' }}` which is set by each variant template before the include. The `organisation--v2.njk` variant hardcodes its value directly in its inline forms and unassign links.

Route handlers (`POST /self-assign`, `GET /unassign`, `POST /unassign`) now read `from-page`, validate against an allowlist of known variant names, and redirect to the correct variant page. Invalid or empty values fall through to the base `/v2/organisation` page.

The unassign confirmation page (`unassign.njk`) passes `from-page` through as a hidden field and updates its back link to point to the originating variant.

## Deviations from Plan

None - plan executed exactly as written.

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | 2bfb803 | Variant-aware redirect for self-assign and unassign |

## Self-Check: PASSED
