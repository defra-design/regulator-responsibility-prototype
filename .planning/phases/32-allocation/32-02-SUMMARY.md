---
phase: 32-allocation
plan: "02"
subsystem: casework-allocation-ui
tags: [allocation, views, nunjucks, multi-select, moj-frontend, banner, picker]
dependency_graph:
  requires: [32-01 — route handlers (assign/assign-selected/unassign), SESSION_KEYS, successBanner/assignError locals in getCasesData]
  provides: [app/views/v3/caseworking/casework/assign.njk, extended cases.njk]
  affects: [app/views/v3/caseworking/casework/cases.njk]
tech_stack:
  added: []
  patterns:
    - govukRadios .push() pattern for Nunjucks-safe array building (ALLOC-01, D-06)
    - Standalone moj-multi-select wrapper div (one-module-per-data-module, T-32-05)
    - govukNotificationBanner with text not html (auto-escaped XSS mitigation, T-32-03)
    - Read-then-delete one-shot flash banner rendered from successBanner local
    - Assign/Change link label toggle on case.assigneeName == '[Unassigned]' (D-07)
key_files:
  created:
    - app/views/v3/caseworking/casework/assign.njk
  modified:
    - app/views/v3/caseworking/casework/cases.njk
decisions:
  - assign.njk uses two-thirds column inside casework div (question page convention + matches casework layout)
  - Unassign option gated on isReassign (single-case only: Pitfall 6 / no batch pre-select)
  - Assign/Change toggle reads case.assigneeName string '[Unassigned]' sentinel from getCasesData (not a separate boolean)
  - Always-visible toolbar (no JS show/hide) per Open Question 2 resolution; govuk-button-group above table inside form
  - Checkbox value is case.key not orgId — one org can have multiple process-keyed cases (Pitfall 1)
  - id="cases-table" on the moj-multi-select div doubles as the error-summary anchor target
metrics:
  duration: "~2 minutes"
  completed: "2026-07-01"
  tasks: 2
  files: 2
---

# Phase 32 Plan 02: Casework Allocation UI Summary

Caseworker picker page (assign.njk) and extended cases.njk with success/error banners, MoJ multi-select checkbox column, Assign/Change per-row link, and always-visible Assign-selected toolbar.

## What Was Built

**Task 1:** Created `app/views/v3/caseworking/casework/assign.njk`:
- Extends `"layouts/" + version + ".njk"`, casework div, two-thirds column
- `govukBackLink` in `{% block beforeContent %}`, cancel link in button-group
- `govukErrorSummary` conditional on `errors` (POST re-render path)
- Radios built with `.push()` pattern per MOCK_CASEWORKERS roster
- `checked: (cw.id == currentCaseworkerId)` pre-selects on single reassign (D-06)
- `isReassign` gates `{ divider: "or" }` + `{ value: "unassign", text: "[Unassign]" }` items (ALLOC-02)
- Form posts to `/{{ version }}/caseworking/casework/assign`, radio name="assign-to"
- All copy is bracketed placeholder tokens per CLAUDE.md

**Task 2:** Extended `app/views/v3/caseworking/casework/cases.njk` (four additions, zero copy changes):
1. **Banner block** (above caption): `{% if assignError %}` renders `govukErrorSummary`; `{% if successBanner %}` renders `govukNotificationBanner` with `text:` (auto-escaped, T-32-03), branching on `successBanner.type` for assign/unassign variants
2. **Form + toolbar**: `<form method="post" action=".../assign-selected">` wraps toolbar and table; always-visible `govukButton([Assign selected])` above the table
3. **Checkbox column**: Leading head cell with `id="select-case-select-all"` for MoJ module wiring; per-row `{% set checkboxHtml %}` block with `name="selected-cases"`, `value="{{ case.key }}"` (Pitfall 1: case.key not orgId)
4. **Assign/Change column**: New `[Assign]` head cell; per-row `{% set assignHtml %}` that links to `/assign?case={{ case.key }}` with label toggling on `case.assigneeName == '[Unassigned]'` (D-07)

MoJ multi-select div (`data-module="moj-multi-select"`, `id="cases-table"`) wraps only the govukTable — no `moj-sortable-table` on the same element (T-32-05 / CLAUDE.md one-module-per-data-module).

Severity tag and `[Assigned to]` remain in separate columns (ALLOC-03 / D-02).

## Verification

- `grep -c "govukRadios\|assign-to\|casework/assign" assign.njk` → 7
- `grep -c 'extends "layouts/" + version' assign.njk` → 1
- `grep -c "isReassign" assign.njk` → 2, `grep -c '"unassign"' assign.njk` → 2
- `grep -c "currentCaseworkerId" assign.njk` → 2, `grep -c "govukErrorSummary" assign.njk` → 1
- `grep -c "caseworking/casework/assign-selected" cases.njk` → 1
- `grep -c 'data-module="moj-multi-select"' cases.njk` → 1
- `grep -c 'name="selected-cases"' cases.njk` → 1
- `grep -c "govukNotificationBanner" cases.njk` → 2
- `grep -c "Assign selected" cases.njk` → 1
- `grep -c "casework/assign?case=" cases.njk` → 1
- `moj-sortable-table` occurrences in cases.njk → 2 (both in Nunjucks comments only, no actual data-module attribute)
- All existing bracketed strings in cases.njk carried verbatim (`git diff` shows only additions and wrapping structure changes)

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

All user-facing copy in assign.njk is bracketed placeholder tokens as required by CLAUDE.md. The following placeholders are pending content designer review:
- `[Assign work]` — page title
- `[There is a problem]` — error summary title
- `[Who should this work be assigned to?]` — radio fieldset legend
- `[Unassign]` — unassign radio option label
- `[Confirm]` — submit button
- `[Cancel]` — cancel link
- `[Select one or more cases]` — assignError message in cases.njk
- `[Assign selected]` — toolbar button in cases.njk
- `[Assign]` / `[Change]` — per-row link labels
- `[Assign]` — new head cell label
- Banner text: `[N case(s) assigned to Name]` / `[N case(s) unassigned]`

These are intentional and expected (content-design gap, not a build gap). They do not prevent the plan's functional goal from being achieved.

## Threat Flags

No new trust boundaries introduced. Mitigations implemented:
- T-32-03 (XSS): `govukNotificationBanner` uses `text:` (auto-escaped), not `html:`
- T-32-04 (Tampering): checkbox `value` is `case.key`; Plan 01's `filterKnownKeys` validates on POST
- T-32-05 (Integrity): `moj-multi-select` div carries no `moj-sortable-table` — clean module attach

## Self-Check: PASSED

- FOUND: app/views/v3/caseworking/casework/assign.njk
- FOUND: app/views/v3/caseworking/casework/cases.njk (modified)
- FOUND commit: 75da7e0 (feat(32-02): add caseworker picker page assign.njk)
- FOUND commit: ba8f5d9 (feat(32-02): extend cases.njk with banner, multi-select, assign/change link, toolbar)
