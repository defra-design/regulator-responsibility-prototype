# Phase 20: Simple Allocation - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can assign certificates to themselves or colleagues using a simple MOJ multi-select pattern on the review tab, without team lead/caseworker role distinctions. Assigned certificates show their assignee on both the list page and detail page.

</domain>

<decisions>
## Implementation Decisions

### Regulator identity
- Reuse member names from `team-config.json` — merge all teams into one flat list of regulator names for the assign dropdown
- No "who am I" identity step — v3 has no current user concept for allocation. User simply picks a name from the dropdown when assigning
- No roles, no teams, no caps — flat allocation model. Any regulator can be assigned any certificate

### Multi-select scope
- Multi-select checkboxes on the **review tab only** — not tracking or completed tabs
- MOJ multi-select component with "Select all" checkbox in the header row
- **Action bar above table** — appears above the review tab table with assignee dropdown and "Assign" button. Follows MOJ multi-select + action bar pattern
- After assignment: **redirect back to same review tab with success banner** (e.g., "3 certificates assigned to Sarah Thompson"). Checkboxes cleared

### Assignee display
- **New "Assigned to" column** on review tab table — shows assignee name or "Unassigned" in grey
- **Summary list row** on certificate detail page — "Assigned to" row in the header summary list alongside Organisation, Submission date, Obligation status
- **Filterable** — add "Assigned to" filter group in the review tab filter panel with checkboxes per regulator name + "Unassigned"
- **Pre-assign seed data** — seed 5-8 certificates as pre-assigned to different regulators on first load (like v2's `initSeedAllocations` pattern). Makes the prototype look realistic immediately

### Claude's Discretion
- Exact MOJ multi-select JS initialisation and integration with existing sortable table
- How seed allocations are distributed (round-robin, random, weighted)
- "Unassigned" styling (grey text, grey tag, or dash)
- Whether action bar is always visible or only appears when checkboxes are checked
- Session key naming for v3 allocation data

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Certificate of compliance infrastructure
- `app/routes/v3/certificates-of-compliance.js` — Route handlers, session override mechanism, tab helpers, action POST handlers
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` — List page with 3 tabs, review tab table structure
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — Detail page with header summary list, action buttons
- `app/lib/coc-filtering.js` — Filter functions for all three tabs, session persistence, clear route

### Allocation patterns (v2 reference)
- `app/lib/allocation.js` — v2 allocation utility: `setAllocation`, `getAllocation`, `removeAllocation`, `initSeedAllocations` — reference for session-based allocation pattern
- `app/data/team-config.json` — Member names and IDs per team per role — source for regulator name list

### MoJ Frontend components
- `app/docs/MOJ_FRONTEND.md` — Component reference including `moj-multi-select` (multi-select with checkboxes, has JS), `moj-action-bar` (group of actions in toolbar)

### Requirements
- `app/docs/COC_REQUIREMENTS.md` — COC-ALLOC-01 (multi-select assign) and COC-ALLOC-02 (assignee display)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `allocation.js` — `setAllocation`, `getAllocation`, `initSeedAllocations` patterns can be adapted for v3 (simpler: no task keys, just orgId-based allocation)
- `team-config.json` — Contains member names across all teams; merge into flat list for assign dropdown
- `coc-filtering.js` — Extend with "Assigned to" filter group following existing AND/OR pattern
- `moj-multi-select` component — Available in MoJ Frontend v8, handles checkboxes + select all

### Established Patterns
- Session override mechanism (`coc-status-overrides`) — Phase 18 pattern for modifying display without changing JSON. Allocation can follow similar session-keyed approach
- Filter panel with tab-specific session key prefixes (`coc-review-*`) — extend with `coc-review-assigned-to` filter
- POST → redirect → GET with session flag for success banners — all v3 action flows use this
- Table rows built with `.push()` in Nunjucks templates — add checkbox and assignee columns

### Integration Points
- Extend review tab table in `certificates-of-compliance.njk` with checkbox column and "Assigned to" column
- Add MOJ multi-select JS initialisation and action bar above review tab table
- Add assign POST route in `certificates-of-compliance.js`
- Extend `coc-filtering.js` with assignee filter function
- Extend filter panel include with "Assigned to" filter group
- Add "Assigned to" row to detail page header summary list
- Add seed allocation logic to review tab GET handler (first-load seeding)

</code_context>

<specifics>
## Specific Ideas

- The action bar preview pattern: `"3 selected  Assign to: [dropdown] [Assign]"` — visible above the table when checkboxes are checked
- Merge all teams from team-config.json into one flat name list — this is a prototype simplification, not a real RBAC model
- Pre-seeding makes the prototype feel lived-in for user research — regulators see a mix of assigned and unassigned certificates immediately

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 20-simple-allocation*
*Context gathered: 2026-03-17*
