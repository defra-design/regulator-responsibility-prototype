# Phase 4: Task Actions - Context

**Gathered:** 2026-02-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can complete grant/refuse/accept/reject actions from simplified detail pages and see feedback confirming their action. Detail pages replace the current v2 placeholders with full content and working action flows. This phase does NOT add new task types, allocation, or batch actions.

</domain>

<decisions>
## Implementation Decisions

### Detail page content
- Keep the same information as v1 but with a cleaner layout (remove empty action columns, tidy structure)
- Each task type has its own tailored detail page — registrations show Companies House info, approved persons show person details, etc.
- Include read-only producer and regulator comments sections
- Keep external links (Companies House register, Power BI) as they're part of the review process

### Action flow pattern
- Separate confirmation page before completing any action (standard GDS pattern)
- Reason required for negative actions (refuse/reject) — character count textarea like v1
- Positive actions (approve) use a confirm-button-only pattern: page heading asks the question, single "Approve [task type]" button plus "Cancel" link (no yes/no radio)
- Actions are status-aware: available actions change based on current task status (e.g. already-approved items can't be approved again)

### Action button placement and labels
- Buttons at the bottom of the detail page (same position as v1 — the cleaner page should be short enough)
- Three-button hierarchy: primary (green) for approve, secondary (grey) for query, warning (red) for reject
- Consistent labels across all four task types: "Approve", "Query", "Reject" (not type-specific wording)

### Success feedback
- After completing an action, user returns to where they came from (dashboard if they came from dashboard, org view if they came from org view)
- Success notification banner follows v1 pattern: "[OrgName]'s [task type] has been [approved/rejected]" with "The organisation has been notified by email."
- Colour-coded banners: green success banner for approve, red error banner for reject
- Actioned tasks are removed from pending lists immediately (dashboard and org view show only pending work)

### Claude's Discretion
- Exact field ordering and grouping within each task type's detail page
- How the "Query" action works (simple page with textarea, or more structured)
- Comment section styling and placement
- How to handle edge cases in task status transitions

</decisions>

<specifics>
## Specific Ideas

- v1 registration detail page is the primary reference for field content and layout patterns
- v1 grant flow (yes/no radio → redirect with banner) should be simplified to confirm-button pattern
- v1 refuse flow (reason textarea with character count) should be kept as-is for reject actions
- The page should feel cleaner than v1, not stripped down — same info, better organised

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-task-actions*
*Context gathered: 2026-02-24*
