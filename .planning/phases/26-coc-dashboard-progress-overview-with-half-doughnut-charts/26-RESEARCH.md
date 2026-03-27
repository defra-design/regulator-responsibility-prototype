# Phase 26: CoC dashboard progress overview with half-doughnut charts - Research

**Researched:** 2026-03-27
**Domain:** CSS data visualisation (conic-gradient half-doughnut charts), Nunjucks templating, GOV.UK Frontend layout
**Confidence:** HIGH

## Summary

This phase adds a visual progress dashboard to the certificates of compliance page. The implementation is entirely CSS and Nunjucks -- no JavaScript, no external chart libraries, no new routes. The `conic-gradient` CSS function is the correct approach for half-doughnut arcs and has near-universal browser support (95%+ global, full support in Chrome 69+, Firefox 83+, Safari 12.1+).

All four data counts (`submittedCount`, `notSubmittedCount`, `acceptedCount`, `cancelledCount`) already exist in the route handler. The only route change needed is adding a `totalOrgs` variable (sum of all four counts). Two design variant files and two Nunjucks includes need creating, plus SCSS for the chart and big-stat components.

**Primary recommendation:** Build two reusable Nunjucks includes (`progress-dashboard-charts.njk` and `progress-dashboard-stats.njk`) that accept the same data contract, then create variant pages that include them. Keep all percentage calculations in Nunjucks, all visual styling in SCSS.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Dashboard sits above the tab navigation, between the page heading/deadline banner and the search box
- **D-02:** 2x2 grid layout using `govuk-grid-column-one-half` -- top row: Awaiting review + Not submitted, bottom row: Accepted + Cancelled
- **D-03:** Light grey background panel (`#f3f2f1`) with `govuk-!-padding-4`
- **D-04:** Pure CSS implementation using `conic-gradient` on half-circle divs -- no external chart libraries
- **D-05:** Percentage displayed bold inside the arc, count ("120 of 500") below the arc, category label underneath
- **D-06:** Colours match GOV.UK tag colours: grey (#b1b4b6), red (#d4351c), green (#00703c), blue (#1d70b8). Track colour is light grey
- **D-07:** 4 charts -- Awaiting review, Accepted, Cancelled, Not submitted. Each shows count against total orgs
- **D-08:** "Needs action" replaced with "Awaiting review"
- **D-09:** Late submissions NOT included in "needs action" -- only awaiting review is actionable
- **D-10:** Session overrides from Phase 24 update chart counts in real time
- **D-11:** Charts are display only -- no click interaction
- **D-12:** Two design variants: `certificates--charts.njk` (half-doughnut) and `certificates--stats.njk` (big numbers)
- **D-13:** Both variants use same grid layout, grey panel, and data logic

### Claude's Discretion
- Exact sizing of half-doughnut arcs (width, height, border thickness)
- Typography sizing for big-stats variant
- Whether to add "Submission progress" heading above panel
- Responsive behaviour on smaller screens

### Deferred Ideas (OUT OF SCOPE)
None
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Frontend | 5.13.0 | Grid layout, typography, spacing utilities | Already installed, project standard |
| Nunjucks | (bundled with Prototype Kit) | Templating includes, percentage calculations | Project templating engine |
| Sass/SCSS | (bundled with Prototype Kit) | `conic-gradient` styles, component classes | Project styling approach |

### Supporting
No additional libraries needed. Pure CSS `conic-gradient` replaces any chart library.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| CSS conic-gradient | Chart.js / D3.js | Locked decision D-04 rules this out. CSS-only is simpler, no JS dependency |
| Nunjucks percentage calc | Route-side calculation | Either works; Nunjucks keeps presentation logic in templates |

## Architecture Patterns

### Recommended Project Structure
```
app/
├── views/v3/mvp/coc/
│   ├── certificates.njk                          # Base page (unchanged)
│   ├── certificates--charts.njk                   # Variant: half-doughnut charts
│   ├── certificates--stats.njk                    # Variant: big-stats numbers
│   └── includes/
│       ├── progress-dashboard-charts.njk          # Reusable charts include
│       └── progress-dashboard-stats.njk           # Reusable stats include
├── routes/v3/mvp-coc.js                           # Add totalOrgs to render call
└── assets/sass/_v3.scss                           # Add chart + stat SCSS classes
```

### Pattern 1: Half-doughnut via conic-gradient + overflow hidden

**What:** A full circle with `conic-gradient` clipped to show only the top half, creating a semicircular progress arc.

**When to use:** Whenever you need a half-circle gauge/progress indicator without JavaScript.

**How it works:**
1. Create a square container and clip with `overflow: hidden` to half its height
2. Inside, place a full circle (`border-radius: 50%`) with `conic-gradient`
3. The gradient starts at `0.75turn` (9 o'clock position) and sweeps clockwise
4. A percentage `p` maps to `p * 0.5` of the full turn (since we only show 180 degrees)
5. An inner circle creates the doughnut hole
6. Text positioned absolutely inside the arc

**Example:**
```scss
// Source: MDN conic-gradient docs + project UI-SPEC
.v3-half-doughnut {
  width: 160px;
  height: 80px;  // Half the width
  overflow: hidden;
  position: relative;
  margin: 0 auto;
}

.v3-half-doughnut__arc {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  // Gradient: filled arc from 0.75turn, then track colour
  // percentage calculated inline via Nunjucks style attribute
}

.v3-half-doughnut__cutout {
  // Inner circle positioned absolutely to create doughnut hole
  width: 120px;  // 160 - (2 * 20px arc thickness)
  height: 120px;
  border-radius: 50%;
  background-color: #f3f2f1;  // Match panel background
  position: absolute;
  top: 20px;
  left: 20px;
}
```

**Nunjucks inline style pattern:**
```nunjucks
{# Calculate the conic-gradient stop for the filled portion #}
{% set percent = ((count / totalOrgs) * 100) | round %}
{% set gradientStop = percent * 0.5 %}
<div class="v3-half-doughnut__arc"
     style="background: conic-gradient(from 0.75turn, {{ colour }} {{ gradientStop }}%, {{ trackColour }} {{ gradientStop }}%);">
</div>
```

### Pattern 2: Nunjucks include with parameters

**What:** Pass chart data as variables set before the include.

**Example:**
```nunjucks
{% set chartLabel = "Awaiting review" %}
{% set chartCount = submittedCount %}
{% set chartTotal = totalOrgs %}
{% set chartColour = "#b1b4b6" %}
{% include "v3/mvp/coc/includes/progress-dashboard-charts.njk" %}
```

### Pattern 3: Design variant file structure

**What:** Variant files copy the base template and swap the dashboard include. Per CLAUDE.md, use `--variant-name` suffix and include a comment block.

**Example:**
```nunjucks
{# Variant: charts
   Rationale: Visual half-doughnut arcs show proportional progress at a glance
   Trade-offs: More visual complexity vs big-stats simplicity #}
{% extends "layouts/" + version + ".njk" %}
{# ... copy of certificates.njk with dashboard include added ... #}
```

### Anti-Patterns to Avoid
- **Building HTML in routes:** Never construct chart HTML in `mvp-coc.js`. Pass raw numbers only, render in templates
- **Using JavaScript for chart rendering:** D-04 mandates pure CSS. No `<canvas>`, no SVG, no client-side JS
- **Hardcoding total count:** Always compute `totalOrgs` from the sum of all four tab counts so session overrides propagate correctly

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Grid layout | Custom CSS grid/flexbox | `govuk-grid-row` + `govuk-grid-column-one-half` | D-02, CLAUDE.md mandates GOV.UK grid |
| Number formatting | Custom template logic | `numComma` filter | Already available in `app/filters.js` |
| Background panel | Custom container CSS | Existing `.v3-search-panel` pattern | Same `light-grey` + `padding-4` pattern already in codebase |

## Common Pitfalls

### Pitfall 1: conic-gradient rotation origin
**What goes wrong:** The gradient starts at 12 o'clock (default `from 0turn`) instead of 9 o'clock, making the arc fill from the wrong position.
**Why it happens:** Default `conic-gradient` starts at top center.
**How to avoid:** Always specify `from 0.75turn` to start at the 9 o'clock position (left edge of the semicircle).
**Warning signs:** Arc fills from the top instead of from the left.

### Pitfall 2: Percentage-to-gradient mapping
**What goes wrong:** Passing the raw percentage (e.g., 24%) directly as the gradient stop makes the arc fill 24% of the full circle, but we only show 180 degrees.
**Why it happens:** The visible semicircle represents 0-100%, but the full circle gradient uses 0-360 degrees.
**How to avoid:** Multiply the percentage by 0.5 to map 0-100% to 0-50% of the full circle (which corresponds to 0-180 degrees of the visible semicircle).
**Warning signs:** At 50%, the arc only shows as quarter full instead of half full.

### Pitfall 3: Cutout background colour mismatch
**What goes wrong:** The doughnut hole shows white instead of matching the grey panel background.
**Why it happens:** The inner circle defaults to white, but the dashboard panel is `#f3f2f1`.
**How to avoid:** Set cutout background to `govuk-colour("light-grey")` to match the panel.
**Warning signs:** Visible white circle inside the arc on the grey panel.

### Pitfall 4: Division by zero when totalOrgs is 0
**What goes wrong:** Template crashes or shows `NaN%` when there are no organisations.
**Why it happens:** Dividing by zero in Nunjucks percentage calculation.
**How to avoid:** Guard with `{% if totalOrgs > 0 %}` or default to 0.
**Warning signs:** Error on page load or "NaN" displayed.

### Pitfall 5: Variant files must duplicate the full page
**What goes wrong:** Variant misses template blocks (e.g., `beforeContent`, `pageTitle`) from the base certificates page.
**Why it happens:** Nunjucks includes cannot extend templates -- variant files must be complete page templates.
**How to avoid:** Copy `certificates.njk` entirely into each variant file, then add the dashboard include at the insertion point.
**Warning signs:** Missing back link, wrong page title, or broken layout in variant pages.

## Code Examples

### Half-doughnut conic-gradient (verified CSS pattern)
```scss
// Source: MDN conic-gradient docs, adapted for half-circle
.v3-half-doughnut {
  width: 160px;
  height: 80px;
  overflow: hidden;
  position: relative;
  margin: 0 auto;
}

.v3-half-doughnut__arc {
  width: 160px;
  height: 160px;
  border-radius: 50%;
  position: relative;
}

.v3-half-doughnut__cutout {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background-color: govuk-colour("light-grey");
  position: absolute;
  top: 20px;
  left: 20px;
}

.v3-half-doughnut__value {
  position: absolute;
  top: 30px;
  left: 0;
  width: 100%;
  text-align: center;
  @include govuk-font($size: 36, $weight: bold);
  line-height: 1.1;
  z-index: 1;
}
```

### Nunjucks percentage calculation
```nunjucks
{# Source: UI-SPEC data contract #}
{% set percent = ((chartCount / chartTotal) * 100) | round if chartTotal > 0 else 0 %}
{% set gradientStop = percent * 0.5 %}
```

### Route handler totalOrgs addition
```javascript
// Source: existing mvp-coc.js render call (line ~205-217)
// Add totalOrgs as sum of all tab counts
var totalOrgs = submittedData.length + notSubmittedData.length + acceptedData.length + cancelledData.length

res.render(version + '/mvp/coc/certificates', {
  // ... existing variables ...
  totalOrgs: totalOrgs
})
```

### Big-stats variant number styling
```scss
.v3-big-stat {
  text-align: center;
}

.v3-big-stat__number {
  font-size: 80px;
  font-weight: 700;
  line-height: 1;
  // Colour set inline per category
}

.v3-big-stat__denominator {
  @include govuk-font($size: 19);
  color: $govuk-secondary-text-colour;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| SVG/Canvas charts | CSS conic-gradient | Chrome 69 (2018), Firefox 83 (2020) | Pure CSS, no JS dependency |
| Chart.js/D3 for simple gauges | CSS-only half-doughnuts | Common pattern since ~2020 | Zero bundle size, server-rendered |

**Browser support:** `conic-gradient` is supported by 95%+ of global browsers. Full support in all modern browsers since 2020. No polyfill needed.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual visual testing (prototype) |
| Config file | none |
| Quick run command | `npm run dev` then check `/v3/mvp/coc/certificates--charts` and `/v3/mvp/coc/certificates--stats` |
| Full suite command | Visual review of both variant pages |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| D-01 | Dashboard above tabs, below heading | manual | Visual check | N/A |
| D-02 | 2x2 grid with correct order | manual | Visual check | N/A |
| D-04 | Pure CSS charts, no JS | manual | View page source, confirm no `<script>` or `<canvas>` | N/A |
| D-05 | Percentage inside arc, count below | manual | Visual check | N/A |
| D-06 | Correct colours per category | manual | Visual check against GOV.UK tag colours | N/A |
| D-10 | Session overrides update counts | manual | Accept/cancel a cert, verify chart count changes | N/A |
| D-12 | Both variant pages render | manual | Load both URLs | N/A |

### Wave 0 Gaps
None -- this is a prototype project with no automated test framework.

## Sources

### Primary (HIGH confidence)
- [MDN conic-gradient() docs](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/gradient/conic-gradient) -- CSS syntax, rotation, browser support
- Existing codebase: `app/routes/v3/mvp-coc.js` -- verified all four count variables exist (lines 208-211)
- Existing codebase: `app/assets/sass/_v3.scss` -- verified SCSS patterns and naming conventions
- Existing codebase: `app/views/v3/mvp/coc/certificates.njk` -- verified insertion point and template structure
- Phase 26 UI-SPEC: `.planning/phases/26-*/26-UI-SPEC.md` -- dimensions, typography, colour contract

### Secondary (MEDIUM confidence)
- [CSS-Tricks conic-gradient guide](https://css-tricks.com/almanac/functions/c/conic-gradient/) -- pattern validation
- [W3Schools CSS Conic Gradients](https://www.w3schools.com/css/css3_gradients_conic.asp) -- syntax reference

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all GOV.UK Frontend + existing Sass
- Architecture: HIGH -- pattern is well-documented CSS, existing codebase patterns apply directly
- Pitfalls: HIGH -- conic-gradient rotation and percentage mapping are well-known gotchas with clear solutions

**Research date:** 2026-03-27
**Valid until:** 2026-04-27 (stable -- CSS spec, no moving parts)
