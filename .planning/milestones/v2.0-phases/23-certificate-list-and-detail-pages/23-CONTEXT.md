# Phase 23: Certificate list and detail pages - Context

**Gathered:** 2026-03-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can browse all certificates/statements and drill into any one to see the full compliance picture. List page with tabs, sortable table, and search. Detail page with summary info, declaration statement, and per-material obligations. No actions (Phase 24), no allocation, no filters beyond search.

</domain>

<decisions>
## Implementation Decisions

### List page layout
- **D-01:** Reuse the exploration's tab-based approach: 3 tabs (Awaiting review, Not yet submitted, Completed) with MoJ sortable table and search
- **D-02:** Keep notification badges on tabs showing item counts per tab
- **D-03:** Strip all other exploration extras: no assign bar, no checkboxes, no filter panels, no scenario mode, no contact action
- **D-04:** Simplify columns — remove 'Assigned to' and 'Actioned by' since allocation is out of scope. Keep: Organisation, Type, Obligation status, Submission date (varying per tab as exploration does)
- **D-05:** Match exploration's per-tab column pattern: different columns shown per tab (review tab shows obligation + submission date, completed tab shows obligation + outcome, etc.)

### Detail page structure
- **D-06:** Single scrollable page — no MoJ sub-navigation
- **D-07:** Header summary list includes approved person details (name, role, signed date) and contact details alongside certificate info (type, org ID, submitted date, obligation status, review status)
- **D-08:** Summary list uses visual section breaks — certificate info rows first, then a heading before person/contact rows
- **D-09:** Below the summary list: declaration statement section (whether producer declared compliance or non-compliance, date signed), then materials obligation table
- **D-10:** No action buttons in Phase 23 — accept/cancel come in Phase 24

### Sorting and status display
- **D-11:** MoJ sortable table with clickable column headers (`data-module="moj-sortable-table"`, `aria-sort`) — same as exploration
- **D-12:** All columns sortable via header click, meeting LIST-04 naturally since obligation column is sortable
- **D-13:** Two-status model displayed per tab matching exploration pattern: obligation tags (Met/Not met) and review status vary by tab context

### Data presentation
- **D-14:** Reuse exploration's materials table exactly: Material, Recycling obligations to meet, Tonnage accepted, Tonnage outstanding, Status — with totals row
- **D-15:** Approved person shown in header summary list (no separate signer section, no CH validation)
- **D-16:** No Companies House validation on signer — MVP shows signer info only (per out-of-scope decision)

### Claude's Discretion
- Route file internal structure and helper organisation
- How to structure the declaration statement section (inset text, summary list, or panel)
- Exact column set per tab (should follow exploration pattern but adapt for no-allocation columns)
- Session key naming within the `mvp-coc-` namespace

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Exploration reference pages (pattern source — do NOT modify)
- `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` — List page with tabs, search, sortable table (reuse pattern)
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — Detail page with header summary, sub-nav, sections (adapt to single-scroll)
- `app/views/v3/includes/certificates-of-compliance/detail-materials.njk` — Materials obligation table (reuse pattern)
- `app/views/v3/includes/certificates-of-compliance/detail-signer.njk` — Signer section (reference for data fields, strip CH validation)

### Route and data patterns
- `app/routes/v3/certificates-of-compliance.js` — Existing CoC route module (pattern reference for tab handling, data loading)
- `app/routes/v3/index.js` — Route mounting pattern
- `app/data/certificates.json` — Certificate records with per-material obligations, signer, contacts

### Shared libraries
- `app/lib/coc-utils.js` — `getObligationStatus`, `getMaterialBreakdown` (directly reusable)
- `app/lib/coc-filtering.js` — Tab filtering logic (adapt for `mvp-coc-` session keys)

### Phase 22 scaffold
- `.planning/phases/22-mvp-scaffold-and-data-foundation/22-CONTEXT.md` — MVP scaffold decisions (route module, view folder, session namespace)

### Product requirements
- `app/docs/COC_REQUIREMENTS.md` — Increment 1 requirements driving MVP scope
- `.planning/REQUIREMENTS.md` — LIST-01 through LIST-04, DETAIL-01 through DETAIL-04

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `coc-utils.js`: Pure functions (`getObligationStatus`, `getMaterialBreakdown`) work on any certificate data — directly usable
- `coc-filtering.js`: Tab categorisation logic reusable but session keys use `coc-` prefix — MVP needs adapted session keys with `mvp-coc-` prefix
- `detail-materials.njk`: Materials table include can be copied/adapted for MVP views
- `certificates.json`: Full 25-org dataset used as-is (per Phase 22 D-04)

### Established Patterns
- Tab navigation uses `?coc-tab=` query param with server-side filtering
- MoJ sortable table with `data-module="moj-sortable-table"` and `aria-sort="none"` on headers
- Search passes term via GET query param, preserves active tab
- Obligation tags use `data-sort-value` for numeric sorting on tag columns
- Notification badges use `mojNotificationBadge` macro in tab labels

### Integration Points
- MVP route module (from Phase 22) handles `/v3/mvp/coc/` paths
- List page at `/v3/mvp/coc/certificates` (or similar)
- Detail page at `/v3/mvp/coc/certificate-details?orgId=X`
- Back link from detail → list page

</code_context>

<specifics>
## Specific Ideas

- List page should feel identical to the exploration's tab + sortable table + search experience — same interaction patterns, just fewer columns
- Detail page consolidates everything into a single scroll: summary list (with section breaks between certificate info and person/contact info), then declaration statement, then materials table
- The declaration statement section adds context for DETAIL-01 by showing whether the producer declared compliance or non-compliance

</specifics>

<deferred>
## Deferred Ideas

- "Add CSV export to CoC portfolio view" — matched as todo, not in MVP scope
- "Add Certificate of Compliance review workflow" — the todo covers the broader workflow; Phase 23 handles list/detail only, actions are Phase 24

</deferred>

---

*Phase: 23-certificate-list-and-detail-pages*
*Context gathered: 2026-03-24*
