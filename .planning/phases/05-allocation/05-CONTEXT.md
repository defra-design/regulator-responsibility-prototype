# Phase 5: Allocation - Context

**Gathered:** 2026-02-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Personal workqueues, task ownership management, and auto-distribution. Regulators see only their allocated tasks, can unassign tasks back to the pool, and team leads can allocate/redistribute work across their team. Builds on existing RBAC team/role context from Phase 6.

</domain>

<decisions>
## Implementation Decisions

### Personal workqueue
- Caseworker dashboard shows "My tasks" grouped by type at the top, then a clear divider, then "Unallocated tasks" section below
- Caseworkers can self-assign unallocated tasks directly (click to claim)
- Empty state when no tasks allocated: "You have no tasks allocated" message, with unallocated tasks still visible below so they can pick up work
- Dashboard stat cards should reflect personal allocation (my task counts, not all tasks)

### Re-allocation (caseworker unassign)
- Caseworkers do NOT send tasks to specific people — they "unassign" tasks back to the unallocated pool
- Only team leads handle directing tasks to specific people
- Unassign action lives on the task detail page only (not on dashboard list)
- Free text reason required when unassigning (text area, no predefined options)
- Context-aware return after unassign:
  - If caseworker still has other allocated tasks for that organisation → return to org view with success banner
  - If no more allocated tasks for that org → return to dashboard with success banner

### Admin allocation (team lead)
- Allocation actions live on the existing management view (not a separate page)
- Individual allocation: radio list of team members showing name + current task count (e.g., "Jane Smith (4 tasks)")
- Auto-distribute: "Distribute all" button that spreads ALL unallocated tasks across team members
- Auto-distribute shows a preview/summary before confirming — summary grouped by person with drill-down to see/edit individual task assignments
- Team lead can accept the proposed distribution or edit it before confirming

### Auto-distribution system
- New submissions are auto-distributed by the system using lowest-workload-first algorithm
- Auto-distributed tasks are held in a "proposed" state — NOT visible to caseworkers until team lead confirms
- Team lead sees a notification banner on their management view: "X new tasks have been auto-distributed. Review and confirm allocation."
- Banner links to a review page: summary per person (name + count), with drill-down to see/edit individual assignments
- Team lead can accept all, edit individual assignments, or redistribute before confirming

### Max allocation cap
- Fixed cap number across all team members (same limit for everyone)
- When all members are at cap, new tasks stay unallocated (flagged for team lead attention)
- Cap is configurable by team lead via a setting on the management view

### Claude's Discretion
- Exact auto-distribution algorithm implementation details
- How self-assign button appears on unallocated tasks (link vs button styling)
- Management view layout changes to accommodate allocation controls
- Notification banner wording and styling
- How the "proposed" allocation state is stored in session data
- Success banner text for allocation/unassign actions

</decisions>

<specifics>
## Specific Ideas

- Auto-distribution happens automatically on new submissions, but is held for team lead review — balances efficiency with oversight
- The review flow is layered: summary first (person + count), then drill-down for detail — avoids overwhelming team leads with large task lists
- Re-allocation is deliberately asymmetric: caseworkers can only unassign (simplicity), team leads handle all directed allocation (control)
- Max cap prevents overloading anyone — overflow stays visible as unallocated rather than being force-assigned

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-allocation*
*Context gathered: 2026-02-26*
