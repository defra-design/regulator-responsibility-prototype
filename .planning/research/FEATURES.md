# Feature Landscape

**Domain:** Government regulator case management dashboard (pEPR)
**Researched:** 2026-02-23
**Mode:** Ecosystem research for case management dashboard features

## Table Stakes

Features users expect from a case management dashboard. Missing any of these and the dashboard feels broken or unusable for regulators managing workloads.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Unified task list with counts** | Regulators need to see all pending work in one place, not navigate to 4 separate list pages. Every government case management system (HMCTS, Ofgem, EA internal tools) has a single landing page showing work items. | Low | Group by task type (registrations, packaging data, approved persons, org details) with counts per group. Use GOV.UK summary cards or a simple grouped list. |
| **Status-based task grouping** | Users need to distinguish "needs action" from "done" at a glance. The v1 prototype already has status filtering per list -- the dashboard must surface this without requiring navigation. | Low | Show "Pending" items prominently. Completed/actioned items should be accessible but not prominent. |
| **Priority ordering within groups** | The core hypothesis: oldest submissions first, SLA proximity as the ordering mechanism. Without this, users pick tasks randomly and miss deadlines. This is standard in any queue-based system. | Medium | Requires adding SLA/age data to submissions.json or computing from existing date fields. Sort oldest-first within each group. Show age indicator (e.g. "15 days old"). |
| **SLA/age visual indicators** | Users need to see at a glance which items are approaching or past deadlines. Colour-coded tags or urgency markers are standard in case management. | Low | Use GOV.UK tag component with colours: green (within SLA), yellow (approaching), red (overdue). Calculate from submission date vs target SLA days. |
| **Click-through to task detail** | Each dashboard item must link directly to the existing detail/action page. The dashboard is a navigation layer, not a replacement for detail views. | Low | Link to existing v1-style detail pages (adapted for v2). Keep the grant/refuse/accept/reject actions on detail pages. |
| **Organisation-centric view** | PROJECT.md explicitly requires this: see all pending tasks for one organisation on a single page. Regulators reviewing a compliance scheme need the full picture -- registration status, packaging data status, approved person status -- without switching between 4 different sections. | Medium | New page showing all submissions/tasks for a given orgId. Use summary cards grouped by task type. Link from dashboard items and from a search. |
| **Search** | Users need to find a specific organisation or reference number quickly. v1 already has search per list page -- the dashboard needs a single search across all task types. | Medium | Single search input on dashboard that searches orgName, orgId, and refNumber across all submission types. Return results grouped by task type or as a flat list linking to details. |
| **Filtering** | Users need to narrow the dashboard view. v1 has comprehensive filters per list page. The dashboard needs at minimum: task type, status, and urgency/SLA filters. | Medium | Simpler than v1's per-page filters. Focus on: task type checkboxes, status checkboxes, urgency level. Avoid replicating every v1 filter -- the dashboard is for overview, not deep analysis. |
| **Success feedback after action** | After granting/refusing/accepting/rejecting, the user needs confirmation and the dashboard must reflect the change. v1 already has notification banners. | Low | Redirect back to dashboard (or detail page) with notification banner. Update item status in session data. Already a solved pattern in v1. |

## Differentiators

Features that improve the experience beyond the basics. Not expected for a prototype, but valuable for testing with users.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Task count summary header** | A prominent header showing "12 pending registrations, 5 packaging data reviews, 3 approved person applications" gives instant workload awareness before scrolling. | Low | Simple count computation from data. Display above the task groups. Helps users decide where to start. |
| **"My work" vs "All work" toggle** | If multiple regulators share the workload, showing "assigned to me" vs "everything" helps individual task management. However, PROJECT.md says no manual assignment -- so this would be a stretch goal. | Medium | Requires adding assignee data. Only useful if user research reveals team-based workflows. Skip for first iteration. |
| **Inline quick actions** | Instead of clicking through to a detail page, allow simple accept/reject directly from the dashboard for straightforward cases. Reduces clicks significantly. | High | Risky for a prototype -- users may need the full context of detail pages to make decisions. Test the hypothesis that some actions are "obvious" and don't need full review. |
| **Recently actioned items** | Show last 5-10 items the user completed, so they can reference recent decisions or undo mistakes. | Low | Store recent actions in session. Display as a collapsible section below the main task list. |
| **Organisation search with auto-suggest** | As the user types an org name, suggest matching organisations. Faster than form submission for search. | High | Requires client-side JavaScript for typeahead. GOV.UK accessible autocomplete component exists but adds complexity. Defer unless search volume is high. |
| **Submission age badges** | Instead of just colour-coded tags, show "3 days", "15 days", "32 days (overdue)" as explicit text next to each item. More informative than just red/yellow/green. | Low | Calculate days from submission date. Display as text alongside status tag. More accessible than colour-only indicators. |
| **Simplified detail pages** | PROJECT.md calls this out: "fewer clicks to complete a task." Reduce v1's detail pages by removing unnecessary fields and making the action buttons more prominent. | Medium | Audit v1 detail pages for fields regulators actually use. Move less-used fields into a "More details" expandable section. Keep action buttons above the fold. |
| **Breadcrumb trail showing context** | "Dashboard > Registrations > Acme Recycling Ltd" helps users understand where they are and navigate back efficiently. | Low | Use GOV.UK breadcrumbs component. Simple to implement, improves navigation. |

## Anti-Features

Features to explicitly NOT build in this prototype. These add complexity without testing the core hypothesis.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Real-time notifications or alerts** | PROJECT.md explicitly out of scope. Adds complexity (polling, WebSockets) with no prototype value. | Use notification banners after actions (already in v1). The dashboard itself IS the "what needs doing" view. |
| **Reporting or analytics dashboard** | PROJECT.md explicitly out of scope. Different user need (oversight vs task completion). | Link to "Power BI" placeholder as v1 already does. Keep focus on actionable tasks. |
| **Manual priority assignment by managers** | PROJECT.md explicitly out of scope. The hypothesis is that age/SLA-derived priority is sufficient. | Auto-sort by age/SLA. If user research reveals managers need manual override, that's a v3 finding. |
| **Drag-and-drop task reordering** | Over-engineered for a GOV.UK prototype. Not a GDS pattern. Accessibility nightmare. | Fixed sort order (oldest first / most urgent first). Users don't need to reorder -- they need to see the right order. |
| **Multi-user collaboration features** | Comments between regulators, task assignment, @mentions -- all production concerns, not prototype concerns. | Single-user prototype. The v1 already has regulator/producer comment sections on detail pages -- that's sufficient. |
| **Audit trail or activity log** | Useful in production but adds data complexity to a session-based prototype. | Show current status only. If user research reveals audit needs, note it as a finding. |
| **Email or external notifications** | No email integration in Prototype Kit. Not the hypothesis being tested. | Notification banners within the prototype UI are sufficient for testing the workflow. |
| **Batch actions (select multiple, action all)** | Adds significant UI complexity. Not a GDS pattern. Unclear if regulators actually batch-process. | One item at a time. If user research reveals batch needs, note it for production design. |
| **Dashboard customisation / saved views** | Over-engineered for a prototype. Users configuring their own dashboard is a production feature. | Provide sensible defaults (oldest first, pending only). Filters handle the rest. |
| **Tabs for task type switching** | PROJECT.md explicitly says "single org page, not tabbed." Tabs add interaction overhead and hide information. | Show all task types on one page using grouped sections. Users scroll rather than click tabs. |

## Feature Dependencies

```
Task count computation → Unified task list (counts come from the same data aggregation)
SLA/age calculation → Priority ordering (ordering uses age data)
SLA/age calculation → SLA visual indicators (tags use age data)
Priority ordering → Unified task list (list must be sorted)
Organisation-centric view → Search (search results link to org view)
Search → Unified task list (search operates on same data)
Click-through to detail → Existing v1 detail pages (reuse/adapt existing pages)
Success feedback → Click-through to detail (feedback shows after action on detail page)
Simplified detail pages → Click-through to detail (detail pages must exist first)
Breadcrumb navigation → Organisation-centric view + Click-through to detail
```

**Critical path:** SLA/age calculation is the foundational dependency. Without computing age from submission dates and defining SLA targets, neither priority ordering nor urgency indicators work. This should be built first as a utility function in `app/lib/` or `app/utils/`.

## MVP Recommendation

**Build in this order for maximum prototype testability:**

### Phase 1: Dashboard foundation
1. **SLA/age calculation utility** -- compute days since submission, define SLA thresholds
2. **Unified task list with counts** -- single page showing all task types grouped with counts
3. **Priority ordering** -- oldest/most urgent first within each group
4. **SLA visual indicators** -- colour-coded tags showing urgency
5. **Click-through to detail** -- link to adapted v1 detail pages

### Phase 2: Organisation view and navigation
6. **Organisation-centric view** -- all tasks for one org on a single page
7. **Search** -- single search across all task types, results link to org view or detail
8. **Breadcrumb navigation** -- context-aware breadcrumbs
9. **Success feedback** -- notification banners after actions, dashboard reflects changes

### Phase 3: Refinements (if time allows)
10. **Filtering** -- task type, status, urgency filters on dashboard
11. **Task count summary header** -- prominent workload overview
12. **Submission age badges** -- explicit "X days" text alongside tags
13. **Simplified detail pages** -- reduce clicks on v1 detail pages

**Defer entirely:** My work/all work toggle, inline quick actions, auto-suggest search, recently actioned items. These are production refinements, not prototype hypotheses.

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Table stakes features | HIGH | Based on direct analysis of PROJECT.md requirements, existing v1 codebase, and established GOV.UK case management patterns (HMCTS, EA internal tools) |
| Differentiators | MEDIUM | Based on general case management domain knowledge. User research may reveal different priorities. |
| Anti-features | HIGH | Clearly aligned with PROJECT.md out-of-scope list and prototype constraints |
| Feature dependencies | HIGH | Based on direct code analysis of existing v1 data structures and page architecture |
| Complexity estimates | MEDIUM | Based on GOV.UK Prototype Kit capabilities and existing codebase patterns. Actual effort depends on data model changes needed. |

## Sources

- PROJECT.md (primary requirements source)
- Existing v1 codebase analysis: regulator-index.njk, manage-registration.njk, org-registration-details.njk, filter.njk
- Existing submissions.json data structure
- GOV.UK Design System patterns (task list, summary cards, notification banners, tags)
- GOV.UK Service Manual case management guidance
- HMCTS case management patterns (public government case management reference)
