---
status: partial
phase: 32-allocation
source: [32-VERIFICATION.md]
started: 2026-07-01T00:00:00Z
updated: 2026-07-01T00:00:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Single assign flow
expected: Row Assign link → picker page → submit → success notification banner appears on cases list naming the caseworker, assignee cell updates, Assign link changes to Change
result: [pending]

### 2. Reassign / Unassign flow
expected: Change link → picker page pre-selects current caseworker radio; Unassign option appears only on single reassign path; submitting Unassign removes the assignee and shows unassigned banner
result: [pending]

### 3. Batch assign
expected: Checkboxes tick multiple cases → Assign selected button → picker page → submit → banner shows correct count of assigned cases, all selected rows show new assignee
result: [pending]

### 4. Empty batch error
expected: No checkboxes ticked → Assign selected → govukErrorSummary appears on cases list, picker is NOT shown
result: [pending]

### 5. Select-all behaviour
expected: MoJ multi-select module attaches cleanly, header checkbox toggles all row checkboxes; no JS console errors
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0
blocked: 0

## Gaps
