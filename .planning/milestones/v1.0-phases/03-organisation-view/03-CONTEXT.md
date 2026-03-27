# Phase 3: Organisation View - Context

**Gathered:** 2026-02-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Single-page view of all pending tasks for one organisation, with search on the dashboard and breadcrumb navigation connecting dashboard, org view, and detail pages. Task actions (grant/refuse/accept/reject) are Phase 4 scope.

</domain>

<decisions>
## Implementation Decisions

### Org page layout
- Shared organisation info displayed as a summary at the top of the page (org name as h1, common data like org ID, type, etc. in a summary component)
- Tasks grouped by type below the org summary (registrations, packaging data, approved persons, org details)
- Each task rendered as a GOV.UK summary list component showing only task-specific information (not duplicating org-level data)
- Only organisations with pending tasks are navigable — no empty org view state needed

### Search behaviour
- Search bar lives on the dashboard page
- Results appear as a separate list below the search bar showing matching organisations with links to their org view pages
- Partial matching: case-insensitive substring match on org name, org ID, and reference number
- No results: standard GDS pattern — "No results found for [query]" with spelling/alternative terms suggestion

### Navigation & context
- Org view page uses breadcrumbs: Dashboard > Org Name
- Detail pages use a back link only (not breadcrumbs)
- Detail page back link is context-aware: returns to org view if user came from org view, returns to dashboard if user came from dashboard
- After completing a task action (Phase 4), user returns to where they came from (org view or dashboard) — context-aware redirect

### Org page entry points
- Dashboard task cards link only to task detail pages (not to org view)
- Org view is reachable via: (1) search results on dashboard, (2) clicking org name link on a task detail page
- Search results link to org view pages (organisation-centric, not task-centric)
- Org view back link always goes to dashboard regardless of how user arrived

### Claude's Discretion
- Exact summary list field selection for each task type on the org page
- Search results list styling and information shown per result
- How to track "where user came from" for context-aware back links (query params, referrer, session)

</decisions>

<specifics>
## Specific Ideas

- Org page is a "case view" — shared org data at the top avoids repeating the same information across every task
- Each task type has very similar data with only submission-specific or person-specific differences, so the summary list approach keeps it clean
- Organisation name on detail pages should be a clickable link to the org view

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-organisation-view*
*Context gathered: 2026-02-24*
