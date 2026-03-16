# Phase 14: Chase Action Flows - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can act on PRN obligations by chasing individual or multiple organisations to support them in meeting their recycling evidence requirements on time. Single chase from org page or dashboard, bulk chase for team leads, with chase history and status tracking. Chasing is supportive, not punitive — it's about helping orgs meet obligations.

</domain>

<decisions>
## Implementation Decisions

### Single chase flow
- Chase action available from **both** the dashboard PRN table (link per row) and the org page obligations section (button)
- Chase is a **multi-step flow**, not an inline action — regulator selects a reason and writes a message
- Flow: Click "Chase" -> chase page showing org details + material breakdown (red/amber materials with progress %) -> select reason + write message -> confirm -> redirect back to where user came from (dashboard or org page) with success banner
- Success banner follows existing Phase 4 pattern with undo link
- After chasing, button on org page changes to "Chase again"

### Bulk chase flow
- **Both** individual checkboxes per row AND a "Chase all red" shortcut button
- "Select all" checkbox at the top of the PRN table; "Chase selected" button appears when >=1 selected
- Bulk chase goes through a **review page** listing selected orgs before the reason/message step
- Same message applies to all selected orgs (no per-org customisation)
- **Team leads only** — caseworkers chase individually from their allocated orgs
- Bulk flow: Select orgs -> review page with org list -> reason + message page -> confirm -> redirect to dashboard with success banner ("X organisations chased")

### Chase status tracking
- **Additional tag alongside RAG** — RAG tag stays (shows obligation status), separate "Chased" tag (grey or purple) appears next to it
- Dashboard PRN table has **filter tabs**: All / Not chased / Chased — default to "All"
- Org page obligations section shows a **notification banner** with last chase details: date, user, reason
- Chase button changes to "Chase again" after first chase
- **Unlimited re-chasing** — each chase adds to a history log, org page shows most recent chase + link to view all previous chases

### Chase content
- **Reason dropdown** with evidence-focused options: "Request PRN evidence", "Evidence shortfall warning", "Deadline approaching reminder", "Follow-up on previous request"
- **Free text message** with `govukCharacterCount` (1000 character limit) — matches Phase 4 reject-reason pattern
- Chase page shows the org's **red/amber materials with progress percentages** so regulator can write a specific, useful message
- **Prototype effect**: Status change + logged message in session (date, user, reason, message). No actual email sent. Org page displays the logged communication history

### Claude's Discretion
- Exact tag colour for "Chased" status (grey vs purple vs other)
- Chase history display format on org page (timeline component vs simple list)
- Filter tab implementation (govukTabs vs custom tab pattern)
- Empty state when no orgs match a filter tab
- Exact chase reason wording (the categories above are directional)
- How undo works for bulk chase (undo all at once vs individual)
- Material breakdown layout on the chase form page

</decisions>

<specifics>
## Specific Ideas

- "Chasing someone is to ensure they meet their obligations on time by supporting with any issues they may have" — the tone should be supportive, not enforcement-oriented
- Chase requires the user to send a contextual message — it's not just a button click, it's a communication action
- The chase flow should capture enough information to serve as an audit trail of regulator-organisation communication about obligations

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/routes/v2/actions.js`: Existing undo pattern (`v2-undo-data` session key, one-time use, undo-approve GET route) — directly reusable for chase undo
- `app/routes/v2/actions.js`: Action flow pattern (store action ref in session -> redirect with banner -> clear flags) — template for chase POST handler
- `app/routes/v2/dashboard.js`: PRN table rendering, `getOrgObligationsList()` call, team filtering — chase links and checkboxes extend this
- `app/lib/prn-obligations.js`: `getOrgObligations(orgId, referenceDate)` returns per-material data with RAG status — feeds the chase form material breakdown
- `app/views/v2/dashboard.njk`: Existing PRN obligations table section (line ~765+) — adds chase column and checkboxes
- `app/views/v2/organisation.njk`: Obligations section with sub-nav — adds chase button and chase history display

### Established Patterns
- Session-based action tracking: `v2-actioned-refs`, `v2-action-ref`, `v2-undo-data` keys
- Success banner with undo: set session flags -> redirect -> display banner -> clear flags
- Auto-distribute bulk action in `dashboard.js` (line ~552) — pattern for bulk chase POST
- `govukCharacterCount` used in reject flows — reuse for chase message textarea
- Dashboard filter tabs not yet implemented but `govukTabs` macro available (note: HTML in labels not supported)

### Integration Points
- `dashboard.js` route: Add chase POST endpoint, checkbox handling, bulk chase routes
- `dashboard.njk`: Add checkboxes to PRN table rows, "Chase selected" button, "Chase all red" button, filter tabs
- `organisation.njk`: Add chase button/link in obligations section, chase history display, notification banner for last chase
- New chase form page(s): `views/v2/chase/` or `views/v2/prn-chase.njk` for the reason/message flow
- Session keys: New `v2-chase-history` (array of chase records per org), `v2-chase-pending` (selected orgs for bulk)

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 14-chase-action-flows*
*Context gathered: 2026-03-16*
