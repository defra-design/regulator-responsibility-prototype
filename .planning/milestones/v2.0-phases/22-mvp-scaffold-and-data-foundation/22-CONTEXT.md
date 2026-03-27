# Phase 22: MVP scaffold and data foundation - Context

**Gathered:** 2026-03-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Establish isolated MVP infrastructure within v3: route module, view folder, session namespace, and data loading. No feature pages — just the scaffold that all subsequent MVP phases build on.

</domain>

<decisions>
## Implementation Decisions

### MVP navigation and entry point
- **D-01:** MVP is accessed via a link on the v3 regulator-index page — no standalone landing page
- **D-02:** MVP section appears at the TOP of regulator-index, before exploration links. Stakeholders see the deliverable first.
- **D-03:** MVP section has a heading, brief description, and link to the certificate list page

### Data subset strategy
- **D-04:** Use all 25 organisations from certificates.json — no whitelist filtering
- **D-05:** MVP loads the full dataset directly, same as exploration

### MVP visual distinction
- **D-06:** No visual distinction — MVP uses the exact same v3 layout as exploration. Looks like a real service.
- **D-07:** No captions, banners, or service name changes to mark pages as MVP

### Session key namespace
- **D-08:** All MVP session keys use the `mvp-coc-` prefix to prevent state leaking to/from exploration
- **D-09:** MVP shares the v3 `currentUser` from existing middleware — no MVP-specific user

### Claude's Discretion
- Route file internal structure and helper organisation
- Session key naming conventions beyond the `mvp-coc-` prefix
- Any data loading helper patterns

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Route architecture
- `app/routes/v3/index.js` — Route mounting pattern: `registerXxxRoutes(router)` function exports
- `app/routes/v3/certificates-of-compliance.js` — Existing CoC route module (reference for patterns, do NOT modify)

### Shared libraries
- `app/lib/coc-utils.js` — `getObligationStatus`, `getMaterialBreakdown`, `needsAttention`, `isAutoAcceptCandidate`
- `app/lib/coc-filtering.js` — `getCocFilterValues`, `filterCocCertificates`, `hasActiveCocFilters`, `clearCocFilters`

### Data
- `app/data/certificates.json` — Certificate records keyed by orgId with per-material obligations

### Views
- `app/views/v3/regulator-index.njk` — Dashboard page where MVP link will be added (top section)
- `app/views/layouts/v3.njk` — Layout file shared by MVP pages

### Product requirements
- `app/docs/COC_REQUIREMENTS.md` — Increment 1 requirements driving MVP scope

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `coc-utils.js`: Pure functions (getObligationStatus, getMaterialBreakdown) work on any certificate data — directly usable by MVP
- `coc-filtering.js`: Filter logic is reusable but session keys use `coc-` prefix — MVP needs either wrapper functions or its own filter extraction with `mvp-coc-` keys
- `certificates.json`: Full dataset used as-is, no subsetting needed

### Established Patterns
- Route modules export a `registerXxxRoutes(router)` function, called from `index.js`
- GET handlers load data, process, pass to templates. POST handlers validate, store to session, redirect.
- Session data stores filter state and temporary UI flags
- `currentUser` object injected via middleware, available in all templates

### Integration Points
- `app/routes/v3/index.js`: Add `registerMvpCocRoutes(router)` call — 1 line change
- `app/views/v3/regulator-index.njk`: Add MVP section at top of page
- `app/views/v3/mvp/coc/`: New view folder for all MVP templates

</code_context>

<specifics>
## Specific Ideas

- MVP section on regulator-index should be the first thing stakeholders see — positioned above all exploration links
- The MVP should feel like a real service, not a prototype-within-a-prototype

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 22-mvp-scaffold-and-data-foundation*
*Context gathered: 2026-03-24*
