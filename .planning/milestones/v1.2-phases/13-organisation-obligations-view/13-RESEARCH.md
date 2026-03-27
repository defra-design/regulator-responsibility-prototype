# Phase 13: Organisation Obligations View - Research

**Researched:** 2026-03-16
**Domain:** GOV.UK Prototype Kit — dynamic per-material obligation table with progress bars on organisation page
**Confidence:** HIGH

## Summary

This phase replaces a hardcoded static obligations section on the organisation page with a dynamic, data-driven per-material obligation table powered by the existing `getOrgObligations()` function from Phase 11. The work involves three coordinated changes: (1) splitting the `acquiredTonnes` field in the data model into `awaitingTonnes` and `acceptedTonnes` and updating the RAG calculator accordingly, (2) replacing the hardcoded template section with a dynamic table built from route-supplied data, and (3) adding inline progress bars with RAG-coloured fills.

All building blocks exist. The `prn-obligations.js` module already returns per-material obligation data with RAG status. The organisation route handler (`dashboard.js`, line 623) already loads submission data and renders the organisation template. The template already has a `?section=obligations` section (line 361) with the hardcoded table that will be replaced. The main new work is the awaiting/accepted data split, a small amount of progress bar CSS, and template restructuring.

**Primary recommendation:** Split into two plans: (1) data model change + lib updates + dashboard backward compatibility, (2) template replacement + progress bar CSS + sub-nav label change.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- 6 columns: Material | Obligation (tonnes) | Awaiting acceptance (tonnes) | Accepted (tonnes) | Total outstanding (tonnes) | Status
- "Awaiting acceptance" = PRNs purchased but not yet verified; "Accepted" = confirmed PRNs counting towards obligation
- "Total outstanding" = Obligation minus Accepted only (conservative)
- Status column includes RAG tag and progress bar
- Split `prnAcquired` in `prn-obligations.json` from `{ acquiredTonnes }` to `{ awaitingTonnes, acceptedTonnes }` per material
- RAG calculator uses `acceptedTonnes` only (not awaiting) for gap/status calculation
- Dashboard aggregated percentage (Phase 12) should also switch to `acceptedTonnes` for consistency
- Per-row inline progress bars, bar fills to show percentage of obligation met (acceptedTonnes / obligationTonnes)
- Bar colour matches RAG status: green fill for on track, amber for at risk, red for behind
- No time marker or expected pace indicator on the bar
- Deadline callout above the table: "2025 obligation year -- PRN evidence deadline: 31 January 2027 (X days remaining)"
- Show ALL materials for the org (including green) -- sorted alphabetically
- If org has no PRN obligation data: hide the entire sub-section
- Remove all static sub-sections (scheme approval, reporting deadlines, disposal costs, annual certification)
- Sub-nav label changes from "Obligations" to "PRN obligations"

### Claude's Discretion
- Progress bar CSS implementation (custom SCSS using GOV.UK colour variables)
- Exact deadline callout formatting (inset text vs paragraph)
- How to handle the edge case of 0% or 100% progress bar widths
- Table responsive behaviour on narrow screens

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PRN-ORG-01 | Organisation page shows per-material obligation table (obligation tonnes vs acquired tonnes per material) | Data model split + `getOrgObligations()` update + dynamic table in template. Route handler passes obligation data; template builds rows with `.push()` pattern. |
| PRN-ORG-02 | Per-material RAG tags show which specific materials are behind for each org | Already computed by `calculateMaterialRAG()` -- just needs to use `acceptedTonnes` instead of `acquiredTonnes`. Template renders RAG tags per row. |
| PRN-ORG-03 | Timeline/progress indicator showing evidence gathered vs time remaining in the obligation year | Inline progress bars per material row + deadline callout above table. Progress = acceptedTonnes/obligationTonnes percentage. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Project standard |
| GOV.UK Frontend | v5.13.0 | Component macros + design tokens | Project standard |
| Nunjucks | (bundled) | Templating | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `prn-obligations.js` | (project) | RAG calculation + per-org data | Core logic module for this phase |
| `case-management.js` | (project) | `daysBetween()` utility | Deadline countdown calculation |
| `sla-config.json` | (project) | PRN deadline + threshold config | Deadline date source |

No new libraries needed. Everything uses existing project infrastructure.

## Architecture Patterns

### File Change Map
```
app/
  data/prn-obligations.json       # Split acquiredTonnes -> awaitingTonnes + acceptedTonnes
  lib/prn-obligations.js          # Update calculateMaterialRAG + getOrgObligations to use new fields
  routes/v2/dashboard.js          # Pass orgObligations + deadline data to template
  views/v2/organisation.njk       # Replace hardcoded section, update sub-nav label
  assets/sass/_v2.scss            # Progress bar styles
```

### Pattern 1: Data Model Split
**What:** Each material's `prnAcquired` entry changes from `{ acquiredTonnes }` to `{ awaitingTonnes, acceptedTonnes }`
**Impact:** `calculateMaterialRAG()` must use `acceptedTonnes` for status calculation. `getOrgObligations()` must expose both values. Dashboard's `getOrgObligationsList()` aggregated percentage must switch to `acceptedTonnes`.
**Example current data:**
```json
"prnAcquired": {
  "paper": { "material": "Paper / Card", "acquiredTonnes": 835, "lastUpdated": "15 May 2025" }
}
```
**Example new data:**
```json
"prnAcquired": {
  "paper": { "material": "Paper / Card", "awaitingTonnes": 200, "acceptedTonnes": 635, "lastUpdated": "15 May 2025" }
}
```
**Rule:** `awaitingTonnes + acceptedTonnes` should roughly equal the old `acquiredTonnes` (some variation is fine for realism).

### Pattern 2: Route Handler Data Passing
**What:** The organisation route handler calls `getOrgObligations(orgId, referenceDate)` and passes the result to the template alongside a computed deadline object.
**Where:** `app/routes/v2/dashboard.js` line ~903 (the `res.render` call)
**Example:**
```javascript
const { getOrgObligations } = require('../../lib/prn-obligations')
const slaConfig = require('../../data/sla-config.json')

// Inside the organisation GET handler:
var orgObligations = getOrgObligations(orgId, new Date())

// Compute deadline info
var prnConfig = slaConfig.prnBased
var obligationYear = parseInt(prnConfig.obligationYear)
var [dMonth, dDay] = prnConfig.deadline.split('-').map(Number)
var deadlineDate = new Date(obligationYear + 1, dMonth - 1, dDay)
var now = new Date()
var daysRemaining = Math.max(0, Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24)))

res.render(template, {
  // existing props...
  orgObligations: orgObligations,
  prnDeadline: {
    year: prnConfig.obligationYear,
    dateFormatted: '31 January ' + (obligationYear + 1),
    daysRemaining: daysRemaining
  }
})
```

### Pattern 3: Dynamic Table with `.push()` in Template
**What:** Build `govukTable` rows dynamically from `orgObligations.materials` using the established `.push()` array pattern.
**Example:**
```nunjucks
{% if orgObligations and orgObligations.materials.length > 0 %}
  {% set tableRows = [] %}
  {% for mat in orgObligations.materials %}
    {% set statusHtml %}
      {% if mat.status == 'red' %}
        {{ govukTag({ text: "Behind", classes: "govuk-tag--red" }) }}
      {% elif mat.status == 'amber' %}
        {{ govukTag({ text: "At risk", classes: "govuk-tag--orange" }) }}
      {% else %}
        {{ govukTag({ text: "On track", classes: "govuk-tag--green" }) }}
      {% endif %}
      <div class="v2-progress-bar">
        <div class="v2-progress-bar__fill v2-progress-bar__fill--{{ mat.status }}"
             style="width: {{ mat.percentageMet | round }}%"></div>
      </div>
    {% endset %}
    {% set tableRows = (tableRows.push([
      { text: mat.materialLabel },
      { text: mat.obligationTonnes | toLocaleString, format: "numeric" },
      { text: mat.awaitingTonnes | toLocaleString, format: "numeric" },
      { text: mat.acceptedTonnes | toLocaleString, format: "numeric" },
      { text: mat.outstandingTonnes | toLocaleString, format: "numeric" },
      { html: statusHtml }
    ]), tableRows) %}
  {% endfor %}
  {{ govukTable({ ... rows: tableRows }) }}
{% endif %}
```
**Note:** Nunjucks does not have a `toLocaleString` filter. Format numbers in the route handler or use a simple comma-formatting approach in the template. The route should pre-format tonnage values as comma-separated strings (e.g., "1,240") or the template can use a custom filter if one exists.

### Pattern 4: Progress Bar CSS
**What:** Custom inline progress bars inside table cells, coloured by RAG status.
**Implementation:** Pure CSS using GOV.UK colour variables, minimal custom SCSS.
```scss
.v2 {
  .v2-progress-bar {
    width: 100%;
    height: 10px;
    background-color: govuk-colour("light-grey");
    border-radius: 0;
    margin-top: govuk-spacing(1);

    &__fill {
      height: 100%;
      min-width: 0;
      transition: none; // No animations in prototypes

      &--green { background-color: govuk-colour("green"); }
      &--amber { background-color: govuk-colour("orange"); }
      &--red { background-color: govuk-colour("red"); }
    }
  }
}
```
**Edge cases:**
- 0% progress: `width: 0%` renders nothing -- this is correct (empty bar shows full grey background)
- 100% progress: `width: 100%` fills the bar completely -- correct
- Over 100%: `percentageMet` is already capped at 100 by `calculateMaterialRAG()`

### Anti-Patterns to Avoid
- **Building HTML in routes:** Do NOT format table rows or progress bars in JavaScript. Pass raw data objects; template handles all markup.
- **Using `| merge` or `| concat` in Nunjucks:** These filters don't exist. Use the `.push()` pattern.
- **Hardcoding tonnage values:** All values must come from `getOrgObligations()` output, not template literals.
- **Forgetting number formatting:** Raw numbers like `1240` need comma formatting. Either pre-format in the route or build a simple helper.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| RAG calculation | Custom status logic in template | `calculateMaterialRAG()` in `prn-obligations.js` | Already handles time-weighting, thresholds, post-deadline edge cases |
| Date arithmetic | Manual date math | `daysBetween()` from `case-management.js` | Already exists, tested |
| Deadline config | Hardcoded dates | `sla-config.json` prnBased section | Single source of truth |
| Tag styling | Custom CSS for status badges | `govukTag` macro with `--green`, `--orange`, `--red` classes | Accessible, consistent |

## Common Pitfalls

### Pitfall 1: Backward Compatibility with Dashboard
**What goes wrong:** Splitting `acquiredTonnes` into `awaitingTonnes + acceptedTonnes` breaks `getOrgObligationsList()` in Phase 12's dashboard if not updated simultaneously.
**Why it happens:** The dashboard aggregation and RAG calculation both read `acquiredTonnes` from the current data structure.
**How to avoid:** Update `prn-obligations.js` functions to read `acceptedTonnes` (falling back to `acquiredTonnes` for safety). Update all 20 org entries in `prn-obligations.json` at once. Test dashboard still renders correctly after data change.
**Warning signs:** Dashboard PRN section shows 0% for all orgs or crashes.

### Pitfall 2: Number Formatting in Nunjucks
**What goes wrong:** Tonnage values render as "1240" instead of "1,240".
**Why it happens:** Nunjucks has no built-in number formatting filter. JavaScript `toLocaleString()` is not available in templates.
**How to avoid:** Pre-format numbers as strings in the route handler before passing to template, or compute formatted strings in `getOrgObligations()`. The simplest approach is a helper function in the route:
```javascript
function formatNumber(n) { return n.toLocaleString('en-GB') }
```
Then map materials to include formatted strings.

### Pitfall 3: Sort Order Consistency
**What goes wrong:** Materials appear in JSON key order (varies by org) instead of alphabetical.
**How to avoid:** Sort `orgObligations.materials` array alphabetically by `materialLabel` in the route handler or in `getOrgObligations()` itself. The CONTEXT.md specifies alphabetical sort.

### Pitfall 4: Sub-nav Label Not Updating
**What goes wrong:** The sub-nav still says "Obligations" instead of "PRN obligations".
**Where:** `organisation.njk` line 34 -- the `sections` array is defined in the template, not the route.
**How to avoid:** Update the `sections` array directly in the template: `{ key: 'obligations', label: 'PRN obligations' }`. Keep the `key` as `obligations` to avoid breaking the `?section=` URL param.

### Pitfall 5: Empty State for Non-PRN Orgs
**What goes wrong:** Org page shows an empty "PRN obligations" section with just a heading and no table.
**How to avoid:** Wrap the entire section content in `{% if orgObligations and orgObligations.materials.length > 0 %}`. If false, show nothing (not even the heading). The section will still appear in sub-nav but render minimal content.

## Code Examples

### Updated `getOrgObligations()` Return Shape
```javascript
// After data model split, each material in the returned array includes:
{
  materialKey: 'paper',
  materialLabel: 'Paper / Card',
  status: 'amber',          // RAG status
  gap: 15.2,                // time-weighted gap percentage
  obligationTonnes: 2385,   // totalTonnes * recyclingTarget
  awaitingTonnes: 200,      // NEW: purchased but unverified
  acceptedTonnes: 635,      // NEW: confirmed PRNs
  outstandingTonnes: 1750,  // NEW: obligationTonnes - acceptedTonnes
  percentageMet: 26.6       // (acceptedTonnes / obligationTonnes) * 100
}
```

### Deadline Callout in Template
```nunjucks
{% if prnDeadline %}
  {{ govukInsetText({
    html: '<strong>' + prnDeadline.year + ' obligation year</strong> — PRN evidence deadline: '
      + prnDeadline.dateFormatted + ' (' + prnDeadline.daysRemaining + ' days remaining)'
  }) }}
{% endif %}
```

### Section Structure After Changes (lines ~361-552 of organisation.njk)
```nunjucks
{% elif activeSection == 'obligations' %}
  {# Only render if org has PRN obligation data #}
  {% if orgObligations and orgObligations.materials.length > 0 %}
    <h2 class="govuk-heading-m">PRN obligations</h2>

    {# Deadline callout #}
    {{ govukInsetText({ html: deadlineHtml }) }}

    {# Dynamic obligation table with progress bars #}
    {% set tableRows = [] %}
    {% for mat in orgObligations.materials %}
      {# ... build rows ... #}
    {% endfor %}

    {{ govukTable({
      caption: prnDeadline.year + " recycling obligations by material",
      captionClasses: "govuk-visually-hidden",
      head: [
        { text: "Material" },
        { text: "Obligation (tonnes)", format: "numeric" },
        { text: "Awaiting acceptance (tonnes)", format: "numeric" },
        { text: "Accepted (tonnes)", format: "numeric" },
        { text: "Total outstanding (tonnes)", format: "numeric" },
        { text: "Status" }
      ],
      rows: tableRows
    }) }}
  {% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single `acquiredTonnes` field | Split `awaitingTonnes` + `acceptedTonnes` | Phase 13 | Reflects real PRN lifecycle (purchase -> regulator acceptance) |
| Hardcoded obligation table | Dynamic table from `getOrgObligations()` | Phase 13 | Data-driven, consistent with dashboard |
| Multi-section obligations page | PRN-only section | Phase 13 | Focused, testable prototype |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (prototype project) |
| Config file | none |
| Quick run command | `npm run dev` then browser verify |
| Full suite command | Manual walkthrough of all org pages |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PRN-ORG-01 | Per-material obligation table on org page | manual | Browse to `/v2/organisation?orgId=123456&section=obligations` | N/A |
| PRN-ORG-02 | RAG tags per material row | manual | Check multiple orgs with different RAG statuses (red: 101112, amber: 141516, green: 505152) | N/A |
| PRN-ORG-03 | Progress bars + deadline callout | manual | Visual inspection of bar fills and deadline text | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + verify org obligation section renders
- **Per wave merge:** Check 3+ orgs with different RAG profiles
- **Phase gate:** Verify dashboard still works after data model change; verify empty state for non-PRN orgs

### Wave 0 Gaps
None -- no automated test infrastructure in this prototype project. All verification is manual browser testing.

## Open Questions

1. **Number formatting approach**
   - What we know: Nunjucks lacks `toLocaleString`. Route can pre-format.
   - What's unclear: Whether to add a shared Nunjucks filter or format in the route per-page.
   - Recommendation: Format in `getOrgObligations()` return value -- add `*Formatted` string fields alongside raw numbers. This keeps the route handler clean and makes formatting available everywhere the function is called.

2. **Dashboard backward compatibility during split**
   - What we know: `getOrgObligationsList()` uses `acquiredTonnes` for aggregated percentage.
   - What's unclear: Whether to update data + lib atomically in one plan or split.
   - Recommendation: Do it in one plan (data + lib together). A fallback `acceptedTonnes || acquiredTonnes` in the lib provides safety during transition.

## Sources

### Primary (HIGH confidence)
- `app/lib/prn-obligations.js` -- Full source reviewed, all function signatures and logic understood
- `app/data/prn-obligations.json` -- All 20 org entries examined, data structure confirmed
- `app/views/v2/organisation.njk` -- Lines 30-552 reviewed, section structure and hardcoded table located
- `app/routes/v2/dashboard.js` -- Lines 620-926 reviewed, organisation route handler and render call mapped
- `app/data/sla-config.json` -- prnBased config with deadline "01-31" and obligationYear "2025" confirmed
- `CLAUDE.md` -- All project conventions, Nunjucks limitations, and styling rules verified

### Secondary (MEDIUM confidence)
- GOV.UK Design System tag component -- classes `govuk-tag--green`, `govuk-tag--orange`, `govuk-tag--red` verified from existing usage in codebase
- GOV.UK colour palette -- `govuk-colour("green")`, `govuk-colour("orange")`, `govuk-colour("red")`, `govuk-colour("light-grey")` from GOV.UK Frontend

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in use, no new dependencies
- Architecture: HIGH -- extending existing patterns (route data passing, `.push()` table building)
- Pitfalls: HIGH -- identified from direct code inspection of current implementation

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable project, no external dependencies changing)
