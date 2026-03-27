# Phase 13: Organisation Obligations View - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can see an organisation's PRN obligation status at a glance on the organisation page, with per-material detail. The existing hardcoded "Recycling obligations (PRN/PERN)" section on the Obligations tab is replaced with a dynamic table powered by `getOrgObligations()`. Other static sub-sections (scheme approval, reporting deadlines, disposal costs, certification) are removed — the Obligations section becomes purely about PRN recycling obligations.

</domain>

<decisions>
## Implementation Decisions

### Obligation table columns
- 6 columns: Material | Obligation (tonnes) | Awaiting acceptance (tonnes) | Accepted (tonnes) | Total outstanding (tonnes) | Status
- "Awaiting acceptance" = PRNs purchased but not yet verified by regulator; "Accepted" = confirmed PRNs counting towards obligation
- "Total outstanding" = Obligation minus Accepted only (conservative — awaiting PRNs are ignored in the gap calculation)
- Status column includes RAG tag and progress bar (see progress indicator decisions below)

### Data model change
- Split `prnAcquired` in `prn-obligations.json` from `{ acquiredTonnes }` to `{ awaitingTonnes, acceptedTonnes }` per material
- RAG calculator uses `acceptedTonnes` only (not awaiting) for gap/status calculation
- This requires updating the existing `calculateMaterialRAG()` and `getOrgObligations()` to use the new field names
- Dashboard aggregated percentage (Phase 12) should also switch to `acceptedTonnes` for consistency

### Progress indicator
- Per-row inline progress bars in the table, one per material
- Bar fills to show percentage of obligation met (acceptedTonnes / obligationTonnes)
- Bar colour matches RAG status: green fill for on track, amber for at risk, red for behind
- Simple percentage representation — no time marker or expected pace indicator (RAG tag already encodes time-weighted assessment)
- Deadline callout above the table: "2025 obligation year — PRN evidence deadline: 31 January 2027 (X days remaining)"

### Material display
- Show ALL materials for the org (including green) — org page is a complete view, not filtered like the dashboard
- Sort order: alphabetical by material name (Aluminium, Glass, Paper/card, Plastic, Steel, Wood)
- Consistent and predictable — regulators always know where to find a specific material

### Empty states
- If org has no PRN obligation data: hide the entire "Recycling obligations (PRN/PERN)" sub-section (don't render heading, table, or deadline callout)
- Surrounding static sub-sections are also being removed (see section structure), so orgs without obligations see a minimal Obligations page

### Section structure
- Remove all static sub-sections (scheme approval, reporting deadlines, disposal costs, annual certification)
- Obligations section becomes purely about PRN recycling obligations
- Sub-nav label changes from "Obligations" to "PRN obligations"
- Section order: PRN obligations table is the primary (and only) content

### Claude's Discretion
- Progress bar CSS implementation (custom SCSS using GOV.UK colour variables)
- Exact deadline callout formatting (inset text vs paragraph)
- How to handle the edge case of 0% or 100% progress bar widths
- Table responsive behaviour on narrow screens

</decisions>

<specifics>
## Specific Ideas

- User wants the PRN flow represented in the table: purchased (awaiting acceptance) vs confirmed (accepted) vs still needed (outstanding)
- RAG and outstanding calculations are deliberately conservative — only accepted PRNs count, reflecting the regulator's enforcement perspective
- Static obligation sub-sections removed to keep the section focused and testable — can be re-added in future if needed

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/prn-obligations.js`: `getOrgObligations(orgId, referenceDate)` returns per-material data — needs updating to expose awaiting/accepted split
- `app/lib/prn-obligations.js`: `calculateMaterialRAG()` — needs updating to use `acceptedTonnes` instead of `acquiredTonnes`
- `app/data/prn-obligations.json`: Mock data structure needs `awaitingTonnes` and `acceptedTonnes` fields per material
- `app/data/sla-config.json`: `prnBased` section has deadline and threshold config — reused for deadline callout calculation

### Established Patterns
- Organisation page uses sub-navigation with `?section=` query param (`organisation.njk`)
- Existing hardcoded PRN table at lines 439-497 shows the current layout — to be replaced
- `govukTable` macro with `.push()` pattern for dynamic rows (used throughout org page)
- RAG tags follow the pattern: green = "On track", amber/orange = "At risk"/"Behind target", red = "Behind"

### Integration Points
- `app/routes/v2/actions.js` or relevant route handler: needs to call `getOrgObligations()` and pass data to template
- `organisation.njk`: Replace hardcoded PRN sub-section, remove other static sub-sections, update sub-nav label
- `prn-obligations.json`: Data structure change (awaiting/accepted split) affects Phase 12 dashboard too — ensure backward compatibility or update dashboard route

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 13-organisation-obligations-view*
*Context gathered: 2026-03-16*
