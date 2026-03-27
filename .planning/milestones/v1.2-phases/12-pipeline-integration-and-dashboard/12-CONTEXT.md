# Phase 12: Pipeline Integration and Dashboard - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

PRN obligation data surfaces on the team lead and caseworker dashboards as a separate section. Team leads see stat cards with red/amber/green org counts. Both roles see a PRN obligations table showing orgs with their worst RAG status and aggregated overall percentage. Team leads can manually assign PRN chase orgs to caseworkers and auto-distribute all red RAG orgs. No new pages — links go to existing org page. Chase action flows are Phase 14.

</domain>

<decisions>
## Implementation Decisions

### RAG-to-priority mapping
- Only generate PRN entries for red and amber orgs — green orgs don't need chasing and don't appear in the dashboard PRN section
- Red maps to overdue (red tag), amber maps to approaching (yellow tag) — same visual language as submission tasks
- PRN obligations appear in their own separate section on the dashboard, not mixed into submission task groups
- No sorting within the PRN section — the RAG status is sufficient for users to understand what to action; the list stays static (no priority-based sort order)

### PRN stat card design
- Stat cards appear in a separate row below existing submission stat cards, with a distinct section heading
- Three cards: red org count, amber org count, green org count — maps directly to `getObligationSummary()` output
- Cards are clickable, linking to a `#prn-obligations` anchor on the same page (matching existing stat card pattern)
- Stat cards visible to team leads only — caseworkers don't see stat cards (consistent with existing submission stat card visibility)

### PRN table content
- One row per organisation (not per material)
- Each row shows: org name (linked to existing org page), org type label (compliance scheme / direct producer), worst RAG tag, aggregated overall PRN percentage
- Aggregated percentage = sum of all acquired tonnes / sum of all obligation tonnes across materials — a weighted average that accounts for material volume differences
- Visible to both team leads and caseworkers — caseworkers see only orgs filtered to their team

### Task generation and allocation
- PRN section is primarily a view-only obligations overview — caseworkers can see status but don't self-assign from it
- Team leads can manually assign a PRN chase org to a specific caseworker (per-org assignment, similar to existing task re-allocation pattern)
- Team leads can also auto-distribute all red RAG orgs across caseworkers in bulk — provides flexibility for urgent chasing
- Requires synthetic task keys (PRN-YYYY-orgId format, per STATE.md decision) for allocation compatibility
- `team-config.json` gets `prn-evidence` task type for compliance-schemes and direct-producers (not enrolment)

### Claude's Discretion
- Exact section heading text for the PRN obligations area
- Table column widths and responsive behaviour
- Empty state messaging when no red/amber orgs exist
- How the aggregated percentage is displayed (e.g., "67% met" vs "67%")
- Implementation of the team lead assign dropdown UI

</decisions>

<specifics>
## Specific Ideas

- User described PRN section as "an overall view of PRN obligations" rather than a task queue — design should feel like a status dashboard, not a to-do list
- Auto-distribute specifically for red RAG orgs only (not amber) — focuses bulk allocation on the most urgent cases

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/prn-obligations.js`: `getObligationSummary(referenceDate)` returns `{ red, amber, green, total }` — directly feeds stat cards
- `app/lib/prn-obligations.js`: `getOrgObligations(orgId, referenceDate)` returns per-material data with `percentageMet` — needed for aggregated percentage calculation
- `app/lib/case-management.js`: `buildTaskList()` and task shape pattern — PRN tasks need compatible structure for allocation
- `app/lib/allocation.js`: `setAllocation()`, `getAllocation()`, `initSeedAllocations()` — PRN tasks need synthetic keys to plug into this
- `app/lib/rbac.js`: `filterTasksForTeam()` — PRN orgs need team filtering (CS sees CS orgs, DP sees DP orgs)
- `.v2-dashboard-summary` CSS class: existing stat card styling with flex row, clickable cards, hover states

### Established Patterns
- Dashboard stat cards: team-lead only, clickable, link to section anchors (`#registration`, `#packaging-data`)
- `groupTasks()` in `dashboard.js` groups by `taskType` with `TYPE_LABELS` lookup — new `prn-evidence` type needs entry
- Team filtering via `team-config.json` `taskTypes` array and `orgTypeFilter` field
- Session-based allocation with `allocationKey()` composite keys

### Integration Points
- `team-config.json`: add `prn-evidence` to `taskTypes` for compliance-schemes and direct-producers
- `dashboard.js` route handler: call `getObligationSummary()` and per-org obligations, pass to template
- `dashboard.njk`: new section below submissions for PRN obligations table
- `TYPE_LABELS` in `dashboard.js`: add `'prn-evidence': 'PRN obligations'` entry

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 12-pipeline-integration-and-dashboard*
*Context gathered: 2026-03-16*
