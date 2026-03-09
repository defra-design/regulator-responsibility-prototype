---
created: "2026-03-09T09:40:29.920Z"
title: Explore organisation-level allocation model
area: ui
files:
  - app/lib/allocation.js
  - app/routes/v2/dashboard.js
  - app/routes/v2/management.js
  - app/views/v2/includes/org-tasks-table.njk
  - app/views/v2/management/
---

## Problem

Current allocation model assigns individual tasks to caseworkers one at a time (self-assign or team lead distribute). This means a caseworker could end up with a registration task for Org A but not the packaging data or approved person tasks for the same org — splitting context across multiple people.

The question is: should allocation happen at the organisation level? When a caseworker is allocated work for a producer, do they get ALL pending tasks for that organisation, and must action everything before moving on?

This changes the mental model from "task queue" to "case ownership" and has significant implications for:
- How the distribute/auto-allocate algorithm works (group by org, not individual tasks)
- Dashboard display (show orgs with task counts, not flat task lists)
- Workload balancing (some orgs have 1 task, others have 5+)
- Self-assign UX (assign an org, not a task)
- What happens when new tasks arrive for an already-allocated org

## Solution

TBD — needs design exploration:

1. Research how allocation works in similar case management systems (HMCTS, DWP)
2. Map out the current allocation flow vs proposed org-level flow
3. Create design variants exploring:
   - Dashboard view when allocated by org (org cards with task counts vs current task rows)
   - Distribute/auto-allocate by org (preview shows orgs with task bundles)
   - Self-assign showing orgs in the unallocated pool
   - Handling new tasks arriving for an already-allocated org (auto-route to owner? notify?)
4. Consider hybrid model: allocate by org but allow reassignment of individual tasks within
5. Use `/gsd:quick --discuss` or design-explorer agent to generate variant mockups
