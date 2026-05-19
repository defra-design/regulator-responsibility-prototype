---
phase: 28-case-allocation-and-resource-planning
plan: 02
subsystem: allocation-action-pages
tags: [allocation, distribute, assign, moj-multi-select, govuk-templates]
dependency_graph:
  requires: [28-01]
  provides: [distribute-settings-template, distribute-review-template, assign-template]
  affects: [m3-allocation-routes]
tech_stack:
  added: []
  patterns: [moj-multi-select, moj-sortable-table, aria-live-counter, nunjucks-push-pattern]
key_files:
  created:
    - app/views/v3/m3/allocation/distribute-settings.njk
    - app/views/v3/m3/allocation/distribute-review.njk
    - app/views/v3/m3/allocation/assign.njk
  modified: []
decisions:
  - Used raw table HTML for distribute-settings to embed number inputs inside cells
  - Used Nunjucks push pattern for govukSelect items to avoid unavailable concat filter
  - Placed script inline in content block rather than pageScripts block for self-containment
metrics:
  duration: 2min
  completed: 2026-04-01T20:28:00Z
---

# Phase 28 Plan 02: Allocation action pages Summary

Distribute settings form with per-member count inputs and live JS counter, review confirmation page with filtered summary table and warning text, and ad-hoc assign page with MoJ multi-select sortable table and caseworker dropdown.

## What Was Done

### Task 1: Distribute settings and review templates
- Created `distribute-settings.njk` with fieldset legend as page heading, blue tag showing unallocated count, per-member table with number inputs, and live aria-live counter
- Created `distribute-review.njk` with filtered summary table (only showing members with casesToAssign > 0), govukWarningText, and confirm distribution button
- Both forms POST to correct route handlers in m3-allocation.js

### Task 2: Ad-hoc assign template with MoJ multi-select
- Created `assign.njk` with caseworker select dropdown built using Nunjucks push pattern
- MoJ multi-select sortable table with select-all header cell, accessible visually-hidden checkbox labels
- Obligation status displayed as colour-coded tags (met/not met)
- Form submits selected org IDs and caseworker ID to assign POST handler

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | a95a743 | feat(28-02): add distribute settings and review templates |
| 2 | cf69bba | feat(28-02): add ad-hoc assign template with MoJ multi-select |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None - all templates are wired to route handlers with real data.

## Self-Check: PASSED
