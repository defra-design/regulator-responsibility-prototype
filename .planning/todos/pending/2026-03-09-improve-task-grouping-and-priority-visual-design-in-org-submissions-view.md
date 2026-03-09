---
created: "2026-03-09T09:42:00.000Z"
title: Improve task grouping and priority visual design in org submissions view
area: ui
files:
  - app/views/v2/includes/org-tasks-table.njk
  - app/views/v2/organisation--sub-navigation_experiment.njk
  - app/assets/sass/_v2.scss
---

## Problem

The org submissions section (inside the sub-navigation experiment) shows "My tasks" and "Unallocated" as two separate tables. The current design doesn't clearly communicate:

1. **Priority** — Which tasks should be worked on first? There's no visual hierarchy beyond table order. SLA urgency, age, and task type all matter but aren't surfaced visually.
2. **Grouping clarity** — The two tables (allocated vs unallocated) sit one after the other with only a heading to distinguish them. At a glance it's hard to parse which section you're looking at, especially with many rows.
3. **What to do next** — A caseworker landing on this page should immediately know: "Work on this first." The current flat table doesn't guide that decision.

This is especially important inside the sub-navigation layout where the submissions section is one tab among many — it needs to work harder to communicate priority at a glance.

## Solution

TBD — needs design exploration:

1. **Visual separation of groups** — Explore bordered sections, different background tints, or card-style containers to clearly distinguish "My tasks" from "Unallocated". Consider whether the unallocated section should be visually de-emphasised (lighter, collapsed by default, or behind a Details component).

2. **Priority indicators within groups** — Explore:
   - Colour-coded left borders or row backgrounds based on SLA urgency (red = overdue, amber = due soon, green = within SLA)
   - Priority badges or position numbers ("1st", "2nd") alongside task type
   - Sorting with a visual "next action" highlight on the top row
   - Time-based indicators ("3 days remaining", "Overdue by 2 days")

3. **Compact summary before detail** — Consider a summary strip above the tables showing counts + urgency breakdown (e.g., "3 tasks: 1 overdue, 2 due this week") so the caseworker gets the picture before scrolling.

4. **GOV.UK patterns to explore** — Task list component, tag colours for urgency tiers, inset text for group context, conditional row styling via utility classes.

5. Use design-explorer agent to generate 3 variant mockups comparing approaches.
