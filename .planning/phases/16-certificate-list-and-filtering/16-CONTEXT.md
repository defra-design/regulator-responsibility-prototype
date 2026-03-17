# Phase 16: Certificate List and Filtering - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

A list page within the v3 regulator tool where regulators access, triage, and monitor all certificate of compliance activity. Uses v3's established filter panel + MOJ sortable table pattern with true tabs separating three workflow modes: certificates to review, obligation tracking, and completed reviews.

</domain>

<decisions>
## Implementation Decisions

### Tab structure
- **3 true tabs** (each loads distinct data subset, not filter presets)
- Tab labels: **"Certificates to review"** / **"Obligation tracking"** / **"Completed reviews"**
- Default landing tab: **"Certificates to review"** with auto-approve candidates at the top
- Filters reset on tab switch — each tab starts fresh
- "Certificates to review" = submitted certificates needing a decision (auto-approve + not-met/partial)
- "Obligation tracking" = during-year PRN obligation progress (all orgs). After the 31 Jan deadline, this naturally transitions to showing non-submitters
- "Completed reviews" = already-actioned certificates (approved, queried, cancelled)

### Certificates to review table
- Columns: **Organisation name** (linked to detail page), **Obligation status tag** (Met/Partial/Not met), **Materials summary** (e.g. "4 of 6 met"), **Submission date**, **Auto-approve indicator** (tag/marker for all-met + on-time candidates)
- Sortable columns (MOJ sortable table): org name, submission date, obligation status (sort by severity: not met > partial > met)
- Auto-approve candidates shown in the same list with a visual indicator tag — NOT separated into a distinct section

### Completed reviews table
- Same columns as certificates to review PLUS a **review outcome tag** (Approved / Queried / Cancelled)
- Consistent layout across tabs for easy scanning

### Obligation tracking table
- Data source: **prn-obligations.json** (live during-year data), NOT certificates.json (point-in-time snapshot)
- Reuse existing **lib/prn-obligations.js** RAG calculator — consistent RAG logic across v2 PRN dashboard and v3 CoC
- Shows **all orgs with progress** (not just behind/at risk)
- Count summary line above table: e.g. "12 organisations behind on obligations"
- Columns: **Organisation name** (linked), **Overall RAG status tag** (red/amber/green), **Aggregated progress** (e.g. "72% acquired")
- No "days to deadline" column — count summary provides context

### Filter panels (per tab)
- **Certificates to review filters:** Obligation status (met/partial/not met), Submission status (submitted/late), Organisation type (CS/direct producer), Organisation name/ID text search
- **Obligation tracking filters:** Own filter panel — RAG status (red/amber/green), Organisation type, Organisation name search
- **Completed reviews filters:** Review outcome (Approved/Queried/Cancelled), Organisation name search
- All follow v3 `regulator-filter` pattern: AND between groups, OR within groups
- Clear filters route per tab

### Page entry point
- "Manage certificates of compliance" link on `regulator-index.njk` following the existing link pattern with description text

### File and route structure
- Feature folder: `views/v3/certificates-of-compliance/`
- Route module: `routes/v3/certificates-of-compliance.js` using `registerCocRoutes(router)` pattern
- Filtering library: `lib/coc-filtering.js` mirroring `registration-filtering.js` patterns

### Claude's Discretion
- Exact tag colours for obligation status (met/partial/not met) and auto-approve indicator
- Filter panel layout (single column vs two column within the panel)
- How to handle the obligation tracking → non-submitter transition after 31 Jan (can be a UI note or automatic based on date)
- Pagination threshold and items per page
- Empty state messaging per tab

</decisions>

<specifics>
## Specific Ideas

- The tab structure reflects the **annual cycle workflow**: during the year regulators monitor obligations (tracking tab), after the 31 Jan deadline they review submitted certificates (review tab), and non-submitters naturally surface in the tracking tab
- Auto-approve candidates are the quickest wins — landing on the review tab with these visible lets regulators clear easy approvals first, then work through harder reviews
- Materials summary ("4 of 6 met") in the list view helps regulators gauge severity without clicking through — a certificate with 5/6 met is very different from 1/6 met
- The obligation tracking tab reuses prn-obligations.json and the RAG calculator because it's showing live progress, not the point-in-time certification snapshot

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/registration-filtering.js`: Full filtering library with getFilterValues, filterSubmissions, hasActiveFilters, clearFilters, buildPagination, handleGet pattern — coc-filtering.js should mirror this structure
- `app/lib/coc-utils.js`: getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown — already built in Phase 15 for deriving certificate statuses
- `app/lib/prn-obligations.js`: calculateMaterialRAG, getOrgObligations — reuse for obligation tracking tab RAG calculation
- `app/views/v3/includes/manage-registration/filter.njk`: Filter panel template pattern using govukCheckboxes + govukInput with `checked()` helper and Apply/Clear buttons
- `app/views/v3/manage-registration/manage-registration.njk`: List page pattern with filter include, table with dynamic rows, pagination, and empty state

### Established Patterns
- v3 route modules export a `registerXxxRoutes(router)` function, registered in `routes/v3/index.js`
- Filter state stored in session via form POST, cleared via a dedicated GET clear route
- `regulator-filter` CSS class on filter panel container
- Table rows built with `.push()` pattern in Nunjucks
- Success banners via session flags (e.g. `justGrantedSubmissionId`) — cleared after display

### Integration Points
- `routes/v3/index.js`: Add `registerCocRoutes(router)` import and call
- `views/v3/regulator-index.njk`: Add "Manage certificates of compliance" link to the list
- `app/data/certificates.json`: Require for review and completed tabs
- `app/data/prn-obligations.json`: Require for obligation tracking tab
- `app/lib/coc-utils.js`: Import getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown for deriving display values

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 16-certificate-list-and-filtering*
*Context gathered: 2026-03-17*
