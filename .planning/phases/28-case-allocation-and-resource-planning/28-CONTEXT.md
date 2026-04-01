# Phase 28: Case allocation and resource planning - Context

**Gathered:** 2026-04-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Team leads can allocate CoC review cases to caseworkers using two mechanisms: bulk auto-allocate (set number per person, system distributes) and ad-hoc manual assignment (MoJ multi-select pattern). Includes a team lead workload overview with per-caseworker status breakdown, and a filtered "My certs" view for caseworkers. Allocation visibility on both the cert list table and detail page.

All work in `app/views/v3/m3/` and `app/routes/v3/m3/` (new milestone 3 folder).

</domain>

<decisions>
## Implementation Decisions

### Allocation granularity
- **D-01:** Allocation is per-organisation — each org has 1 active cert at a time, so org-level and cert-level are effectively the same
- **D-02:** When new certs arrive for an already-allocated org (e.g. resubmission after cancel), they auto-route to the same caseworker
- **D-03:** No cert grouping needed — orgs submit 1 cert per year; resubmissions replace the previous cert, they don't create multiple active certs

### Assignment mechanism
- **D-04:** Two assignment modes:
  1. **Bulk auto-allocate** — team lead selects caseworkers and sets a number of cases per person, system distributes automatically
  2. **Ad-hoc MoJ multi-select** — team lead manually picks specific certs from a table with checkboxes and assigns to a caseworker
- **D-05:** Team lead assigns from a dedicated management page (not inline on the cert list)
- **D-06:** For bulk mode, team lead sets number per person (e.g. "Sarah: 20, Tom: 15") — not even split. Accounts for part-time, experience, availability

### Allocatable pools
- **D-07:** Primary allocation pool: "Awaiting review" certs — the main workqueue for caseworkers
- **D-08:** Secondary allocation pool: "Not submitted" orgs — ad-hoc allocation near deadline for chasing non-submitters. This is a separate, later workflow
- **D-09:** Obligation status (met/not met) does not affect allocation — distribution is purely by volume

### Workload and visibility
- **D-10:** Team lead overview shows per-caseworker workload with status breakdown (total allocated, awaiting review, accepted, cancelled)
- **D-11:** Caseworkers see a filtered "My certs" view showing only certs allocated to them
- **D-12:** No deadline/SLA pressure indicators on workload view — keep it to counts only
- **D-13:** "Assigned to" caseworker name visible on both the certificates list table column and the cert detail page

### File structure
- **D-14:** All new files in `app/views/v3/m3/` and `app/routes/v3/m3/` — new milestone 3 folder, following the pattern established by Phase 27 (m2)

### Claude's Discretion
- Route structure and session key naming for m3
- How allocation is stored (likely extending the session override pattern from Phase 24)
- Layout of the management/overview page
- How the "My certs" filter integrates with existing tab structure
- Whether to reuse v2 `app/lib/allocation.js` directly or create a CoC-specific allocation lib

### Folded Todos
- "Explore organisation-level allocation model" — directly addressed by D-01 through D-03; org-level allocation is the chosen approach but effectively maps 1:1 with certs since each org has one active cert

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing allocation system (v2)
- `app/lib/allocation.js` — Full allocation utility with autoDistribute, getMemberWorkload, org-grouping logic. Study this for reuse or adaptation
- `app/views/v2/management/allocation.njk` — MoJ multi-select allocation page pattern
- `app/views/v2/management/distribute-settings.njk` — Auto-distribute settings page (select members, set caps)
- `app/views/v2/management/distribute-review.njk` — Review page before confirming distribution
- `app/views/v2/management/overview.njk` — Team lead workload overview with member stats
- `app/routes/v2/management.js` — Management route handlers for allocation and distribution
- `app/routes/v2/dashboard.js` — Dashboard routes with allocation integration, seed allocations, personal workqueue filtering

### CoC data and routes
- `app/routes/v3/mvp-coc.js` — Current CoC route handler with enrichCertificates(), getCertificatesRenderData(), session override pattern
- `app/data/certificates.json` — Source data with ~500 orgs, statuses, obligation data
- `app/data/team-config.json` — Team member configuration used by allocation.js

### Design system
- `app/docs/MOJ_FRONTEND.md` — MoJ Frontend v8 component reference (multi-select, sub-nav patterns)
- `CLAUDE.md` — GOV.UK design principles, SCSS conventions, variant naming

### Prior phase context
- `.planning/phases/27-bulk-email-notifications-for-producers/27-CONTEXT.md` — m2 folder structure pattern, session override approach
- `.planning/phases/24-accept-and-cancel-actions/24-CONTEXT.md` — Session override pattern for status changes (D-02 depends on this)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/allocation.js` — Full allocation library with autoDistribute (supports org-grouping), getMemberWorkload, initSeedAllocations, setAllocation/getAllocation. Can likely be reused or adapted for CoC
- `app/data/team-config.json` — Team member definitions already used by v2 allocation
- `emailPreview` macro and email templates from Phase 27 — if notification of allocation is needed
- `getCertificatesRenderData()` — shared helper returning filtered/counted cert data, can be extended with allocation info

### Established Patterns
- Session override pattern (`mvp-coc-status-overrides`) — extends cert data without mutating JSON; allocation could follow same pattern
- Success banner pattern — set session flag in POST, display and clear in GET
- MoJ multi-select pattern — proven in v2 allocation page with checkboxes and batch action
- Tab navigation with badge counts — could add "My certs" as a filtered view

### Integration Points
- New routes under `/v3/m3/` with own router registration in `app/routes.js`
- Allocation data needs a new session key (e.g. `m3-allocations`) mapping orgId to caseworker
- Certificates list table needs new "Assigned to" column
- Cert detail page needs "Assigned to" display
- Team lead management pages are new views in `v3/m3/`

</code_context>

<specifics>
## Specific Ideas

- Bulk allocation: team lead sees available caseworkers with input fields for how many cases each should get, then system distributes from the unallocated pool
- "Not submitted" orgs are a secondary allocation pool used near deadline — separate from the primary review workflow
- Resubmissions (cancel + resubmit) auto-route to the same caseworker who had the original cert — maintains case continuity
- Each org submits 1 cert per year, so there's no need for cert grouping or multi-cert org views

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 28-case-allocation-and-resource-planning*
*Context gathered: 2026-04-01*
