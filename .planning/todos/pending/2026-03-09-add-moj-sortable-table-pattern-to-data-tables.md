---
created: "2026-03-09T13:01:15.138Z"
title: Add MOJ sortable table pattern to data tables
area: ui
files:
  - app/views/v2/includes/ (table includes)
  - app/assets/sass/_v2.scss
  - docs/MOJ_FRONTEND.md
---

## Problem

Data tables across the prototype (submissions lists, task lists, packaging data) display many rows but columns are not sortable. Users (compliance officers, caseworkers) need to quickly reorder by organisation name, date, status, etc. to find relevant items. Currently the only way to narrow results is via filters, but sorting by column gives faster scanning for known items.

## Solution

Implement the MoJ Frontend v8 sortable table pattern (`mojSortableTable` / `moj-sortable-table` data attribute). This is a client-side JavaScript enhancement that adds clickable column headers with ascending/descending sort.

### Key considerations

- **Check `docs/MOJ_FRONTEND.md`** for the exact component API and setup requirements
- **MoJ Frontend v8 is already installed** — need to confirm the sortable table JS is initialised
- **Candidate tables**: v2 dashboard task list, registration submissions, packaging data submissions, management overview workload table
- **Data attribute approach**: MoJ sortable tables use `data-module="moj-sortable-table"` on the table element and sort type attributes on header cells (`data-type="numeric"`, `data-type="date"`, etc.)
- **Interaction with pagination**: If tables are paginated server-side, client-side sorting only sorts the visible page — may need to consider whether full-list sorting is needed
- **Default sort order**: Each table should have a sensible default (e.g., tasks sorted by urgency/date, submissions by date descending)
