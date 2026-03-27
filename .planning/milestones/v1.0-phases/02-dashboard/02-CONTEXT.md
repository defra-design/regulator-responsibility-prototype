# Phase 2: Dashboard - Context

**Gathered:** 2026-02-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Priority-sorted task dashboard where regulators see all pending work grouped by type (registrations, packaging data, approved persons, org details), with SLA indicators, workload summary, and click-through to task detail pages. Organisation view, task actions, and allocation are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Task card design
- Cards with borders (not table rows) — each task is a distinct card with padding and subtle border
- Each card shows: organisation name (as link), reference number, urgency tag (colour-coded red/yellow/blue), days waiting text, submission date, task type label
- Urgency tag sits on the right side of the card, inline with the org name
- All tasks shown per group — no truncation, pagination, or "view more"

### Grouping & layout
- 2x2 responsive grid layout — all task types visible at a glance when user has tasks in all 4 areas
- Only show groups for task types the user has allocated — e.g. if a user has 2 types, show 2 groups
- Groups grow with content (no fixed height/internal scroll) — accessible approach avoids nested scroll regions
- Task count shown as a GOV.UK tag/badge next to the group heading
- When only 1 task type allocated, the group spans full page width

### Workload summary
- Personalised greeting in dashboard header (e.g. "Your tasks, Sarah")
- Total pending task count across all types
- Counts per task type in the summary area

### Click-through & navigation
- Organisation name is the clickable link on each card (standard GOV.UK blue underlined link, not whole-card clickable)
- Clicking a task goes straight to its detail/action page (not via org view)
- Back link from task detail returns to dashboard (explicit link, not browser history)
- No breadcrumbs on the dashboard page — it is the top-level landing page

### Claude's Discretion
- Card spacing, border treatment, and responsive breakpoints for the 2x2 grid
- Typography and font sizing within cards
- Exact layout of card content (how org name, ref, tag, date, and type label are arranged within the card)
- Empty state design if a user has zero allocated tasks
- How the personalised greeting integrates with the summary counts

</decisions>

<specifics>
## Specific Ideas

- User wanted semi-circle/donut charts per task type showing proportion of urgent (red) vs approaching SLA (yellow) vs on track (blue) — captured as a future experiment, not for this phase
- Dashboard should adapt to show only task types the user actually has work in — not 4 empty boxes

</specifics>

<deferred>
## Deferred Ideas

- Per-type semi-circle urgency charts as visual workload indicators — experiment for future iteration
- Organisation search from the homepage or as a link on the dashboard — relates to Phase 3 (Organisation View) but the "search from homepage" angle is a specific idea to carry forward
- Overall summary urgency chart combining all task types — could complement per-type charts in future

</deferred>

---

*Phase: 02-dashboard*
*Context gathered: 2026-02-24*
