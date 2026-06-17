# Phase 31: Team-lead dashboard - Pattern Map

**Mapped:** 2026-06-17
**Files analyzed:** 9 (7 new, 2 modified)
**Analogs found:** 9 / 9

All new work stays inside the isolated `cw-` casework module. Every analog below is
**reproduced, never imported** — the CoC dashboard / allocation files are visual/UX
precedents only (E2E-03). The single live cross-module dependency permitted is the
`require('../../lib/casework-engine')` already established in `casework.js` (a `cw-`
module). Deep-links OUT to `/v3/org-single-view-poc?org=<orgId>` are plain strings the
engine already builds — that route is linked to, never required.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/routes/v3/casework.js` (modify) | route | request-response | self (existing `/casework` route) + `app/routes/v3/main-coc.js` ~1094–1171 (two-route variant pattern) | exact |
| `app/views/v3/casework/dashboard.njk` (Variant A: cards + per-process table) | view/template | transform (read engine → render) | `dashboard/certificates--stats-overview.njk` | exact (role + flow) |
| `app/views/v3/casework/dashboard--charts.njk` (Variant B: doughnut/chart) | view/template | transform | `dashboard/certificates--doughnut.njk` | exact (role + flow) |
| `app/views/v3/casework/cases.njk` (filtered case list) | view/template | CRUD-list (read + filter) | `allocation/includes/submissions-tabs--allocation.njk` (assignee+status table) + Reference "Building govukTable rows dynamically" | role-match |
| `app/views/v3/casework/includes/casework-shell.njk` (header + Dashboard/Cases nav) | include/partial | request-response (nav state) | `dashboard/certificates--stats-overview.njk` lines 34–43 (moj-sub-navigation) | role-match |
| `app/views/v3/casework/includes/dashboard-headline-cards.njk` (shared-by-variant figures) | include/partial | transform | `dashboard/includes/progress-dashboard-stats.njk` | exact |
| `app/views/v3/casework/includes/dashboard-doughnut.njk` (Variant B chart body) | include/partial | transform | `dashboard/includes/progress-dashboard-doughnut.njk` | exact |
| `app/views/v3/casework/includes/do-next-list.njk` + `workload-panel.njk` (shared below headline) | include/partial | transform | Reference "Building govukTable rows dynamically" + allocation assignee column | role-match |
| `app/assets/sass/_casework.scss` (scoped `.casework` partial) | config/SCSS | n/a | `_caseworking-patterns.scss` (scoped partial) + `_v3.scss` `.v3-progress-*` / `.v3-full-doughnut` blocks | role-match |

> Exact filenames, route paths and `cw-` key names are Claude's discretion per CONTEXT D-list — the names above are the recommended shape, not mandated. The **patterns** below are what to reproduce.

---

## Pattern Assignments

### `app/routes/v3/casework.js` (route — request-response)  [MODIFY]

This file is BOTH the analog and the file to modify. The existing `/casework` route
(lines 96–111) already shows the canonical shape: `applyPersonaForJourney(req, 'team-lead')`,
a `require('../../lib/casework-engine')` inside the handler, and `res.render(version + '/casework/...')`.

**Extend `SESSION_KEYS`** — the single source of truth (lines 28–30). Add the mock-caseworker
assignment seed key here, `cw-` prefixed (D-01, Claude's-discretion key name):
```javascript
var SESSION_KEYS = {
  PERSONA: 'cw-persona',
  CASEWORKER_ASSIGNMENTS: 'cw-caseworker-assignments' // mock seed; Phase 32 reassigns through this key
}
```

**Mock-caseworker roster as a `cw-` constant** (alongside `PERSONAS`, lines 38–59). Reuse
the existing caseworker persona shape so Phase 32 can promote it. ~3–4 named people (D-01):
```javascript
// Mock caseworkers — stand in until Phase 32 builds real allocation (D-01).
// `cw-` namespace only; never references CoC/allocation rosters.
var MOCK_CASEWORKERS = [
  { id: 'cs-cw-01', name: 'Sarah Sheridan' }, // matches the existing caseworker persona
  { id: 'cs-cw-02', name: '[Caseworker 2]' },
  { id: 'cs-cw-03', name: '[Caseworker 3]' }
]
```

**The variant-route pattern to reproduce** — from `main-coc.js` ~1094–1171, each variant is
its own route rendering its own template with the SAME data builder (fair comparison). Build
one shared `getDashboardData(req)` helper (reads `engine.getSplit()` / `engine.buildAllCases()`
ONCE) and call it from both variant routes:
```javascript
// Variant A (default landing — cards + per-process table, Claude's-discretion default)
router.get('/casework/dashboard', function (req, res) {
  applyPersonaForJourney(req, 'team-lead')
  res.render(version + '/casework/dashboard', getDashboardData(req))
})
// Variant B (doughnut/chart split) — SAME data, different headline block (D-06)
router.get('/casework/dashboard--charts', function (req, res) {
  applyPersonaForJourney(req, 'team-lead')
  res.render(version + '/casework/dashboard--charts', getDashboardData(req))
})
// Filtered case list — pre-filtered by ?process= / ?severity= / ?split= (D-03)
router.get('/casework/cases', function (req, res) {
  applyPersonaForJourney(req, 'team-lead')
  res.render(version + '/casework/cases', getCasesData(req))
})
```

**The data builder — all figures from the engine** (CONTEXT D-10; engine return shapes below).
Routes-vs-templates rule (CLAUDE.md): build plain data objects, NEVER HTML strings, here.
`getSplit()` returns:
```javascript
// app/lib/casework-engine.js getSplit() (lines 389–402)
{ autoApprovable: [caseItem...], flagged: [caseItem...],
  counts: { total: 160, autoApprovable: 149, flagged: 11 } }
```
`buildAllCases()` returns case items (lines 353–370):
```javascript
{ key: 'packaging-<orgId>-2025', process: 'packaging', orgId, orgName,
  period: '2025', signals: [ { process, severity:'red'|'amber', title, detail,
    href: '/v3/org-single-view-poc?org=<orgId>?section=...', linkText,
    tag: { label:'Investigate'|'Check', tagClass } } ],
  flagged: true, severity: 'red'|'amber'|null, teamLeadBound: true }
```
Per-process flagged breakdown, the auto-vs-flagged-with-total denominator, the do-next
ordering (red-first then longest-waiting, D-07 — sort flagged cases by `severity` then by
the oldest submission date already in the signal `detail`/fixture), the top-5 slice, the
per-caseworker workload counts (group flagged cases by seeded assignee), and the case-list
rows ALL derive from these two calls. No new analysis logic (CONTEXT "Reusable Assets").
`process` token values for the per-process table: `'packaging' | 'registration' | 'approved-person' | 'certificate'` (engine `PROCESS`, lines 54–59).

**Deep-link OUT** — each case already carries `signals[].href` →
`/v3/org-single-view-poc?org=<orgId>` (engine `producerBase`, lines 301–306). For a row-level
"open" link use `'/v3/org-single-view-poc?org=' + caseItem.orgId`. Never `require` that route.

---

### `app/views/v3/casework/dashboard.njk` (Variant A — view, transform)

**Analog:** `app/views/v3/certificates-of-compliance/dashboard/certificates--stats-overview.njk`

**Page skeleton to reproduce** (lines 1–52 of the analog): variant comment block at top
(design-variant convention, Reference §"Variant file structure"), `{% extends "layouts/" + version + ".njk" %}`,
`govukBackLink` in `beforeContent`, `govuk-caption-l` + `<h1 class="govuk-heading-xl">` in
`govuk-grid-column-full`, then the headline include. Caption describes the SUBJECT not the
persona (CLAUDE.md "Page sub-captions") — e.g. "Compliance year 2026", not "Team lead".
New copy is placeholder-bracketed (CLAUDE.md placeholder rule) since no final copy exists.

**The variant toggle (D-05) — reproduce the moj-sub-navigation** from analog lines 34–43,
but as the casework shell nav + a small visible variant switch. Two `<a>` links, one per
variant route, the active one carrying `aria-current="page"`:
```nunjucks
<nav class="moj-sub-navigation" aria-label="Dashboard view">
  <ul class="moj-sub-navigation__list">
    <li class="moj-sub-navigation__item">
      <a class="moj-sub-navigation__link" aria-current="page" href="/{{ version }}/casework/dashboard">[Cards view]</a>
    </li>
    <li class="moj-sub-navigation__item">
      <a class="moj-sub-navigation__link" href="/{{ version }}/casework/dashboard--charts">[Chart view]</a>
    </li>
  </ul>
</nav>
```

**Shared-below-headline rule (D-06):** only the headline block differs between A and B.
Structure each variant as: `{% include casework-shell %}` → headline include (A: cards,
B: doughnut) → `{% include do-next-list %}` → `{% include workload-panel %}`. The last two
includes are identical across both variants so they cannot drift.

---

### `app/views/v3/casework/dashboard--charts.njk` (Variant B — view, transform)

**Analog:** `app/views/v3/certificates-of-compliance/dashboard/certificates--doughnut.njk`

Identical skeleton to Variant A (lines 1–52) but the headline include is the doughnut body
(analog line 48 includes `progress-dashboard-doughnut.njk`). Same caption, same H1, same
shared do-next + workload includes below. The `aria-current="page"` moves to the
`dashboard--charts` link in the toggle.

---

### `app/views/v3/casework/includes/dashboard-headline-cards.njk` (Variant A body — include, transform)

**Analog:** `app/views/v3/certificates-of-compliance/dashboard/includes/progress-dashboard-stats.njk`

**Big-stat card pattern to reproduce** (analog lines 21–77): a `.v3-progress-dashboard`
wrapper, `govuk-grid-row` + `govuk-grid-column-one-half`, each card a header strip + a big
number + a percent. Rename classes into the `.casework` namespace (e.g. `.casework-stat-card`)
so the SCSS stays scoped. Drive the figures from the route data (`split.counts`, per-process
flagged counts), computing percentages in-template against the total denominator:
```nunjucks
<div class="govuk-grid-row">
  <div class="govuk-grid-column-one-half">
    <div class="casework-stat-card">
      <div class="casework-stat-card__header">[Flagged]</div>
      <div class="casework-big-stat">
        <div class="casework-big-stat__number">{{ flaggedCount }}</div>
        <div class="casework-big-stat__denominator">of {{ totalCount }}</div>
      </div>
    </div>
  </div>
  {# ... auto-approved card (149) so the cleared majority stays visible (D-10) #}
</div>
```
Note the existing `.v3-big-stat__denominator` class (`_v3.scss` line 959) already exists for
the "of N" denominator framing D-10 wants — mirror it as `.casework-big-stat__denominator`.

**Per-process table** (D-06 Variant A): use `govukTable` (CLAUDE.md "govukTable for lists"),
caption always present, one row per process showing flagged count + a drill-down link to
`/v3/casework/cases?process=<token>`. Build rows with the `.push()` pattern
(Reference §"Building govukTable rows dynamically", lines 215–241) — Nunjucks has no `map`/`filter`.

---

### `app/views/v3/casework/includes/dashboard-doughnut.njk` (Variant B body — include, transform)

**Analog:** `app/views/v3/certificates-of-compliance/dashboard/includes/progress-dashboard-doughnut.njk`

**Reuse the existing doughnut wholesale — it is NOT a govuk-frontend module.** The chart is
wired by a plain `document.querySelector('[data-module="app-full-doughnut"]')` block in the
shared `app/assets/javascripts/application.js` (lines 339–490). So the casework variant can
emit the SAME `data-module="app-full-doughnut"`, the same `.v3-full-doughnut*` class names,
and the same `data-slices` / `data-total` JSON contract, and the chart "just works" with zero
new JS (CONTEXT: "reuse the prototype's existing dashboard chart approach… rather than a new library").

**The contract to reproduce** (analog lines 53–68): a conic-gradient ring driven by cumulative
`--stop*` CSS vars, a centre number/label, and a `data-slices` array of
`{ label, count, pct, colour }`. For the auto-vs-flagged split use two/three slices
(auto-approved 149 green, flagged amber/red 11), centre number = total 160:
```nunjucks
<div class="v3-full-doughnut" role="img"
     aria-label="[Casework split chart: 149 auto-approved, 11 flagged, of 160]"
     data-module="app-full-doughnut"
     data-slices='[{"label":"[Auto-approved]","count":{{ autoCount }},"pct":{{ autoPct }},"colour":"#00703c"},{"label":"[Flagged]","count":{{ flaggedCount }},"pct":{{ flaggedPct }},"colour":"#d4351c"}]'
     data-total="{{ totalCount }}">
  <div class="v3-full-doughnut__ring" aria-hidden="true" style="--stop1: {{ stop1 }}%;"></div>
  <div class="v3-full-doughnut__cutout" aria-hidden="true"></div>
  <div class="v3-full-doughnut__centre" aria-hidden="true">
    <span class="v3-full-doughnut__centre-number">{{ totalCount }}</span>
    <span class="v3-full-doughnut__centre-label">[case units]</span>
  </div>
</div>
```
**Legend + screen-reader table:** copy the keyboard-accessible `.v3-chart-legend` buttons
(analog lines 71–112) and include a visually-hidden data table for SR users (analog line 115
includes `progress-dashboard-sr-table.njk` — build a casework equivalent). The legend
`data-slice` labels MUST match the `data-slices` labels exactly (the JS matches on them).

> If reusing `.v3-full-doughnut` verbatim is preferred over re-skinning, those classes are
> defined in `_v3.scss` lines 970–1170 — but they live under the `.v3` wrapper, which the
> casework pages already get (they extend `layouts/v3.njk`). So no SCSS copy is needed for the
> chart itself; only new casework-specific classes go in `_casework.scss`.

---

### `app/views/v3/casework/cases.njk` (filtered case list — view, CRUD-list)

**Analog:** `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk`
(for the assignee + status column shape) + Reference §"Building govukTable rows dynamically".

**The load-bearing rule — assignee column SEPARATE from review status (D-02).** The allocation
table proves the pattern: a `Status` `<th>` (line 137) AND a distinct `Assigned to` `<th>`
(line 141), each its own `<td>`. The status cell renders a `govukTag` (line 206); the assignee
cell renders the person name (line 210). Never merge the seeded assignee into the severity tag.

**Columns (compact-listing house style, lighter than the Phase 33 queue — D-04):** producer
(`orgName`), process, headline reason (signal `title`), severity tag
(`govukTag` with the case's `tag.label` 'Investigate'/'Check' + `tag.tagClass`), assignee
(seeded mock caseworker, separate column), and a link to open. The open link deep-links OUT:
`href="/v3/org-single-view-poc?org={{ case.orgId }}"` (D-04).

**Build rows with `.push()`** (Reference lines 215–241 — Nunjucks has no array filters):
```nunjucks
{% set tableRows = [] %}
{% for case in cases %}
  {% set severityHtml %}
    {{ govukTag({ text: case.tag.label, classes: case.tag.tagClass + ' govuk-!-font-size-16' }) }}
  {% endset %}
  {% set tableRows = (tableRows.push([
    { text: case.orgName },
    { text: case.processLabel },
    { text: case.headlineReason },
    { html: severityHtml },
    { text: case.assigneeName },           {# separate from status (D-02) #}
    { html: '<a class="govuk-link" href="/v3/org-single-view-poc?org=' + case.orgId + '">[Open]</a>' }
  ]), tableRows) %}
{% endfor %}
{{ govukTable({ caption: "[Flagged cases]", head: [
  { text: "[Producer]" }, { text: "[Process]" }, { text: "[Reason]" },
  { text: "[Severity]" }, { text: "[Assigned to]" }, { text: "[Action]" }
], rows: tableRows }) }}
```
> NOTE the inline `<a>` href string above is acceptable in a TEMPLATE; the routes-vs-templates
> rule forbids building HTML in the ROUTE, not in Nunjucks. Limit displayed rows to 15–25 via
> `.slice()` in the route if needed (CLAUDE.md UI defaults) — though with only 11 flagged cases
> the unfiltered list fits.

**Pre-filtering (D-03):** the route reads `?process=` / `?severity=` / `?split=` and filters
the engine's case list before render; the view just renders what it's given. Filter affordances
stay light (D-04) — no my-work/pool split, no full filter/sort UI.

---

### `app/views/v3/casework/includes/casework-shell.njk` (header + nav — include, request-response)

**Analog:** the `moj-sub-navigation` block in `certificates--stats-overview.njk` (lines 34–43);
the persona/user context comes from `currentUser` (set by `applyPersonaForJourney`, always
available in templates per CLAUDE.md data conventions).

**Minimal shell (D-09):** a casework header (page/service title + the team-lead `currentUser`
context) and a simple two-item nav — Dashboard / Cases — and nothing more (no allocation /
queue / auto-approval items; those are later phases). Reproduce the moj-sub-navigation markup
with two links pointing at `/{{ version }}/casework/dashboard` and `/{{ version }}/casework/cases`,
the active one carrying `aria-current="page"`. Pass an `activeNav` flag from each route so the
include knows which item to mark current (the existing `/casework` route already passes
`{ activeView: view }`, line 110 — same idea). This shell is reused by Phase 33 (D-09), so
keep it self-contained in `includes/`.

> Sentence-case headings, GOV.UK component-first, govuk grid (CLAUDE.md). New copy is
> placeholder-bracketed. Run `content-designer` over any prose before finalising.

---

### `app/views/v3/casework/includes/do-next-list.njk` + `workload-panel.njk` (shared — include, transform)

**Analog:** Reference §"Building govukTable rows dynamically" + the allocation assignee column
(D-02 separation).

**Do-next list (D-07/D-08):** top-5 flagged cases, red-first then longest-waiting (ordered in
the ROUTE from `engine.getSplit().flagged`). Each row shows producer, process, headline reason,
the severity tag, the assignee (separate column, D-02), and an open link → org single view.
Same `.push()` row-building + separate-assignee pattern as `cases.njk` above; just `.slice(0,5)`.

**Workload panel (DASH-06):** one row per mock caseworker (`MOCK_CASEWORKERS`) with their
open / flagged load (count the seeded `cw-caseworker-assignments` per caseworker). Use
`govukTable` with a caption. The load count is allocation state — keep it visually distinct
from review/risk status (D-02). For grouping-by-caseworker in the template if needed, see
Reference §"Grouping data by category in templates" (lines 244–266).

---

### `app/assets/sass/_casework.scss` (scoped SCSS — config)

**Analog:** `app/assets/sass/_caseworking-patterns.scss` (a self-contained, namespaced partial)
+ the `.v3-progress-*` / `.v3-big-stat` / `.v3-full-doughnut` blocks in `_v3.scss` (lines 805–1240).

**Pattern:** a new partial scoped under a `.casework` wrapper (mirroring how `_v3.scss` wraps
everything in `.v3 { … }`, line 1, and how `_caseworking-patterns.scss` scopes to its own
`.defra-internal-*` / `.caseworking-patterns` names). Register it in
`app/assets/sass/application.scss` alongside the other imports (the file lists
`@import "v3.scss"; @import "caseworking-patterns.scss";` etc. — add `@import "casework.scss";`).

**SCSS-first (CLAUDE.md):** prefer GOV.UK utility classes and mixins; only the casework-specific
stat-card / panel chrome needs custom rules. Use `govuk-spacing()`, `govuk-colour()`,
`@include govuk-font()` — never raw px or hex from the palette. The doughnut needs NO new SCSS
(it reuses `.v3-full-doughnut*` under the `.v3` wrapper the page already carries).

---

## Shared Patterns

### Engine is the single data source (every figure)
**Source:** `app/lib/casework-engine.js` — `getSplit()` (389–402), `buildAllCases()` (374–384).
**Apply to:** the route data builder feeding all three views.
```javascript
var engine = require('../../lib/casework-engine')   // the ONLY cross-module require (a cw- lib)
var split = engine.getSplit()        // { autoApprovable[], flagged[], counts:{total,autoApprovable,flagged} }
var cases = engine.buildAllCases()   // [{ key, process, orgId, orgName, period, signals[], flagged, severity, teamLeadBound }]
```
Fixture truth to design around: total 160, auto 149, flagged 11 (7 red / 4 amber); per-process
flagged = packaging 6, certificate 2, approved-person 2, registration 1.

### `cw-` isolation boundary
**Source:** `app/routes/v3/casework.js` `SESSION_KEYS` (28–30).
**Apply to:** every session read/write and constant added this phase. The mock-caseworker roster
and assignment seed extend `SESSION_KEYS`/the file's constants only; touch no other prefix; never
`require` CoC main (`main-coc`), CoC allocation (`allocation`), or per-process allocation
(`manage-*-allocation`). Deep-link OUT to `org-single-view-poc` as a string only.

### Persona application per route
**Source:** `app/routes/v3/casework.js` `applyPersonaForJourney` (64–74), called line 98.
**Apply to:** every new GET — `applyPersonaForJourney(req, 'team-lead')` first thing, so a direct
link / snapshot lands in team-lead context. The variant toggle is orthogonal to persona (CONTEXT).

### Allocation state ≠ review status (D-02)
**Source:** `allocation/includes/submissions-tabs--allocation.njk` — separate `Status` (line 137,
`govukTag`) and `Assigned to` (line 141) columns; `data-sort-value` on link cells (line 210,
Memory [[reference-moj-sortable-link-cells]]).
**Apply to:** the case list, the do-next list, the workload panel — assignee is always its own
column/field, never folded into the severity tag.

### Routes build data, templates build HTML
**Source:** CLAUDE.md "Routes vs templates"; existing `/casework` route (96–111) renders a data object.
**Apply to:** the new routes — `res.render(template, dataObject)`; no HTML strings in the route
(inline `<a>` in a Nunjucks template is fine).

### Variant pattern: separate route per variant, same data
**Source:** `app/routes/v3/main-coc.js` ~1094–1171 (one `router.get` per variant, shared data
builder) + Reference §"Design exploration variants".
**Apply to:** the two dashboard routes — each snapshot-stable, shareable, fed identical data so
only presentation differs (D-05/D-06).

### Doughnut chart = existing vanilla module, reuse the contract
**Source:** `app/assets/javascripts/application.js` lines 339–490 (`data-module="app-full-doughnut"`),
markup contract in `progress-dashboard-doughnut.njk` (53–115), classes in `_v3.scss` (970–1240).
**Apply to:** Variant B — emit the same `data-module`, `.v3-full-doughnut*` classes, and
`data-slices`/`data-total` JSON; no new chart JS or library needed.

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none) | — | — | Every file has a close in-codebase analog. The only genuinely-new logic — distributing 11 mock cases across 3–4 caseworkers and the do-next red-first/longest-waiting sort — is plain JS over the engine's existing case items, not a new file pattern. |

---

## Metadata

**Analog search scope:** `app/lib/`, `app/routes/v3/`, `app/views/v3/casework/`,
`app/views/v3/certificates-of-compliance/dashboard/` (+ `includes/`),
`app/views/v3/certificates-of-compliance/allocation/includes/`, `app/assets/sass/`,
`app/assets/javascripts/application.js`.
**Files scanned:** ~18 read in full or targeted (engine, casework route + stubs, 3 dashboard
variant njk, 2 dashboard include njk, allocation table njk, doughnut JS, 2 SCSS partials, v3
route index, main-coc variant routes, CLAUDE-REFERENCE).
**Pattern extraction date:** 2026-06-17
