# Phase 26: CoC dashboard progress overview with half-doughnut charts - Context

**Gathered:** 2026-03-27
**Status:** Ready for planning

<domain>
## Phase Boundary

A dashboard component on the certificates of compliance page that gives regulators a high-level visual overview of submission progress. Uses half-doughnut progress charts (and an alternative big-stats variant) to show awaiting review, accepted, cancelled, and not submitted counts at a glance — so workers know where to focus effort.

No new data sources, no filtering, no navigation changes, no new pages.

</domain>

<decisions>
## Implementation Decisions

### Placement and layout
- **D-01:** Dashboard sits above the tab navigation, between the page heading/deadline banner and the search box
- **D-02:** 2x2 grid layout using `govuk-grid-column-one-half` — top row: Awaiting review + Needs action (awaiting review), bottom row: Accepted + Cancelled. User note: submitted and action on top row
- **D-03:** Light grey background panel (`#f3f2f1`) with `govuk-!-padding-4` to visually separate the dashboard from the rest of the page

### Chart visual design
- **D-04:** Pure CSS implementation using `conic-gradient` on half-circle divs — no external chart libraries
- **D-05:** Percentage displayed bold inside the arc, count ("120 of 500") below the arc, category label underneath
- **D-06:** Colours match GOV.UK tag colours already used in tabs: Awaiting review = grey (#b1b4b6), Cancelled = red (#d4351c), Accepted = green (#00703c), Not submitted = blue (#1d70b8). Track colour is light grey

### Data scope and logic
- **D-07:** 4 charts with distinct framing — Awaiting review, Accepted, Cancelled, Not submitted. Each shows its count against total orgs as denominator
- **D-08:** "Needs action" label replaced with "Awaiting review" to match existing tab language
- **D-09:** Late submissions are NOT included in "needs action" — they are non-compliant and passed to enforcement. Only awaiting review counts as actionable for regulators
- **D-10:** Session overrides from Phase 24 accept/cancel actions update chart counts in real time — same enriched data that feeds the tabs also feeds the charts

### Interactivity
- **D-11:** Charts are display only — no click interaction, no navigation to tabs. Purely visual summary

### Design variants
- **D-12:** Two design variants must be built:
  1. `certificates--charts.njk` — Half-doughnut CSS charts with percentage inside arc
  2. `certificates--stats.njk` — Large typographic stat numbers (big bold count, "of 500" below, category label) without charts
- **D-13:** Both variants use the same 2x2 grid layout, grey panel, and data logic — only the visual representation differs

### Claude's Discretion
- Exact sizing of the half-doughnut arcs (width, height, border thickness)
- Typography sizing for the big-stats variant (font size, weight for the large numbers)
- Whether to add a section heading like "Submission progress" above the dashboard panel
- Responsive behaviour on smaller screens (stack to single column or keep grid)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### CoC page and routes
- `app/views/v3/mvp/coc/certificates.njk` — Current certificates list page (dashboard inserts above tabs)
- `app/routes/v3/mvp-coc.js` — Route handler with enriched cert data, tab counts, session overrides
- `app/data/certificates.json` — Source data with ~500 orgs, statuses, obligation data

### Prior phase context
- `.planning/phases/24-accept-and-cancel-actions/24-CONTEXT.md` — Session override pattern for accept/cancel (D-10 depends on this)

### Design system
- `app/docs/MOJ_FRONTEND.md` — MoJ Frontend v8 component reference
- `CLAUDE.md` — GOV.UK design principles, variant naming conventions, SCSS conventions

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `mvp-coc.js` route already computes `submittedCount`, `notSubmittedCount`, `acceptedCount`, `cancelledCount` — these feed directly into chart data
- Session override enrichment in `getEnrichedCerts()` function already handles real-time status changes
- GOV.UK tag colour classes already defined and in use on the certificates page

### Established Patterns
- Version-scoped SCSS in `_v3.scss` wrapped in `.v3 { ... }`
- `govuk-grid-row` / `govuk-grid-column-*` for layout
- Design variant files use `--variant-name` suffix convention
- `numComma` filter available for thousands separators

### Integration Points
- Dashboard HTML inserts into `certificates.njk` between the deadline banner and search panel
- Route handler passes count variables that already exist — may need `totalOrgs` count added
- SCSS additions go in `app/assets/sass/_v3.scss`

</code_context>

<specifics>
## Specific Ideas

- User wants the dashboard to help workers "know where to focus their efforts" — the awaiting review chart on the top row is the priority signal
- Big-stats variant should use "visually striking" large typography — think bold, oversized numbers that command attention
- Top row order: Awaiting review (left), Not submitted (right) — these are the "action" items
- Bottom row: Accepted (left), Cancelled (right) — these are "completed" items

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 26-coc-dashboard-progress-overview-with-half-doughnut-charts*
*Context gathered: 2026-03-27*
