---
phase: 31-team-lead-dashboard
plan: 04
subsystem: ui
tags: [nunjucks, scss, dashboard, casework, team-lead, variant-b, doughnut, app-full-doughnut, chart]

requires:
  - phase: 31-01
    provides: getDashboardData(req) emitting autoCount/flaggedCount/totalCount + autoPct/flaggedPct — the figures the doughnut renders
  - phase: 31-02
    provides: casework-shell.njk, do-next-list.njk, workload-panel.njk — the shared includes this page wires in below the chart
  - phase: 31-03
    provides: dashboard.njk (Variant A) — the page skeleton mirrored for Variant B, and the casework-stat-card classes this plan styles
provides:
  - app/views/v3/caseworking/casework/dashboard--charts.njk (Variant B team-lead dashboard — doughnut chart)
  - app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk (Variant B headline block — doughnut + legend + SR table)
  - app/assets/sass/_casework.scss (scoped .casework SCSS partial: stat-card + panel chrome)
  - "@import \"casework.scss\" registered in application.scss"
affects: [31-05]

tech-stack:
  added: []
  patterns:
    - Variant B page = casework-shell + variant toggle ([Chart view] active) + doughnut include + shared do-next/workload includes (D-06)
    - Two-slice app-full-doughnut reusing the existing vanilla JS contract (data-module/data-slices/data-total) — no new chart library, no new JS
    - .casework-scoped SCSS partial mirroring the .v3 wrapper in _v3.scss; doughnut/legend classes inherited from _v3.scss (not re-defined)
    - A .casework wrapper added to the dashboard content blocks so the scoped styles actually apply (v3 layout body class is 'v3', not 'casework')

key-files:
  created:
    - app/views/v3/caseworking/casework/dashboard--charts.njk
    - app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk
    - app/assets/sass/_casework.scss
  modified:
    - app/assets/sass/application.scss
    - app/views/v3/caseworking/casework/dashboard.njk

key-decisions:
  - "Scoped _casework.scss under .casework (mirroring .v3 in _v3.scss) per the plan, then added a class=\"casework\" wrapper to BOTH dashboard content blocks so the scoped rules apply — the v3 layout sets body class 'v3', not 'casework', so without the wrapper the casework-stat-card classes (Plan 31-03 + this plan) would render unstyled"
  - "Used the existing .v3-chart-legend__swatch--red from _v3.scss (line 1228) for the flagged slice rather than adding a new red swatch to _casework.scss — the plan said to add one only if it did not already exist; it does"
  - "Used $govuk-secondary-text-colour for the big-stat denominator (already used in _v3.scss:668) per the plan's preference order"
  - "Hairline borders use 1px/2px literals (matching .v3-progress-card in _v3.scss and the plan's own .casework-panel 2px spec) — the GOV.UK Design System has no spacing token for sub-4px border widths; all padding/margin sizing uses govuk-spacing()"

requirements-completed: [DASH-02, DASH-05]

duration: 9min
completed: 2026-06-18
---

# Phase 31 Plan 04: Variant B dashboard (doughnut chart) + casework SCSS Summary

**The second team-lead dashboard route (`/v3/caseworking/casework/dashboard--charts`) — a single full doughnut showing the auto-vs-flagged split (149 green / 11 red, centre 160) reusing the existing `app-full-doughnut` vanilla JS contract with no new chart library — wired below the same shared do-next list and workload panel as Variant A, plus the scoped `_casework.scss` partial that backs the `.casework-stat-card` classes both variants use (Variant A is no longer unstyled).**

## Performance

- **Duration:** ~9 min
- **Started:** 2026-06-18
- **Completed:** 2026-06-18
- **Tasks:** 2
- **Files modified:** 5 (3 created, 2 modified)

## Accomplishments

**Task 1 — `_casework.scss` partial + registration** (commit `bac349f`)
- Created `app/assets/sass/_casework.scss`, all rules scoped under `.casework { ... }` (mirroring the `.v3 { ... }` wrapper in `_v3.scss`). Defines `casework-stat-card`, `casework-stat-card__header` (default grey + `--red`/`--green`/`--grey` modifiers), `casework-big-stat`, `casework-big-stat__number`, `casework-big-stat__denominator`, and `casework-panel`. Sizing via `govuk-spacing()`, colours via `govuk-colour()` / `$govuk-border-colour` / `$govuk-secondary-text-colour`, type via `@include govuk-font()`. Does NOT re-define any `.v3-full-doughnut*` / `.v3-chart-legend*` / `.v3-big-stat*` rules — those already live in `_v3.scss` under the inherited `.v3` wrapper.
- Registered one line `@import "casework.scss";` in `application.scss` immediately after `@import "caseworking-patterns.scss";` (exactly one line added; no other line touched).

**Task 1 follow-up — `.casework` wrapper** (commit `8b135a4`)
- Added a `<div class="casework">` wrapper around the Variant A (`dashboard.njk`) content block. The v3 layout sets the body class to `v3`, not `casework`, so without a `.casework` ancestor the `.casework`-scoped rules never applied and the Plan 31-03 stat cards rendered unstyled. The wrapper makes the new styles take effect. No copy changed.

**Task 2 — Variant B page + doughnut include** (commit `18caf30`)
- `dashboard--charts.njk` — identical structure to `dashboard.njk` (same `.casework` wrapper, caption, H1, `casework-shell`, shared do-next/workload includes) with three differences: the top comment marks it Variant B; the variant toggle has `aria-current="page"` on `[Chart view]` (and `[Cards view]` links back to `/v3/caseworking/casework/dashboard`); the headline include is `dashboard-doughnut.njk` instead of `dashboard-headline-cards.njk`.
- `dashboard-doughnut.njk` — a two-slice (auto + flagged) headline block reusing the existing `app-full-doughnut` JS contract verbatim: `data-module="app-full-doughnut"`, `data-slices` (two entries, labels `[Auto-approved]` / `[Flagged]`, colours `#00703c` / `#d4351c`), `data-total="{{ totalCount }}"`, a ring with a single `--stop1` var (two slices need only one stop), the cutout / tooltip (swatch + text spans, `hidden`) / centre (number `{{ totalCount }}` + `[case units]` label) structure, a keyboard-accessible legend whose `data-slice` strings exactly match the `data-slices` labels (green + red swatches inherited from `_v3.scss`), and a `govuk-visually-hidden` SR data table. Percentages are computed in-template with a 3% visual minimum + normalisation so the small red slice stays visible while the legend shows true percentages (93% / 7%). No new JS.

All new copy is bracketed placeholder tokens (`[Casework overview]`, `[Chart view]`, `[Auto-approved]`, `[Flagged]`, `[case units]`, `[Chart legend]`, `[Casework split data]`, etc.). No `{% from %}` imports (macros are global in PK v13). `numComma` applied to the legend counts. Sentence-case headings. No invented prototype copy. No new chart library and no new JS file — the doughnut is wired entirely by the existing `app-full-doughnut` `data-module` handler in `application.js`.

## How it was verified

Live server probes (dev server already running):
- `GET /v3/caseworking/casework/dashboard--charts` → **HTTP 200**, no Nunjucks error.
- Doughnut: `data-module="app-full-doughnut"`, `data-total="160"`, centre number `160`, ring `style="--stop1: 93%;"`.
- Slices: `data-slices` has exactly two entries `[Auto-approved]` (count 149, pct 93, `#00703c`) and `[Flagged]` (count 11, pct 7, `#d4351c`).
- Legend: green swatch + `149 (93%)`, red swatch (`v3-chart-legend__swatch--red`, inherited from `_v3.scss`) + `11 (7%)`. Legend `data-slice` strings verified byte-equal to the `data-slices` label strings — so the existing JS slice-highlight click handler resolves a match.
- Variant toggle: `aria-current="page"` is on the `[Chart view]` link; `[Cards view]` links to `/v3/caseworking/casework/dashboard`.
- Shared includes render below the chart (do-next + workload — 3 matches), SR table wrapped in `govuk-visually-hidden`.
- `GET /v3/caseworking/casework/dashboard` (Variant A) still **HTTP 200** — shared includes unchanged; now carries `class="casework"` so its stat cards are styled.
- SCSS: compiled `application.css` contains `casework-stat-card` (8×) and all required class names (`__header`, `--red/--green/--grey`, `casework-big-stat`, `__number`, `__denominator`, `casework-panel`); compiled cleanly (451 KB, no SCSS error). `application.scss` diff = exactly one `@import "casework.scss"` line added.
- Source assertions: `_casework.scss` opens with `.casework {` and closes with a matching `}`; no raw px in sizing (only 1px/2px hairline borders, matching `_v3.scss` convention); does not define `.v3-full-doughnut` / `.v3-big-stat` (the one `v3-full-doughnut` hit is in a `//` comment, not a rule). New view files contain no `{% from %}` imports and live under `app/views/v3/caseworking/casework/` (no old `app/views/v3/casework/` path).
- No file deletions and no new JS/CSS files across the three commits (DevTools-equivalent check via `git diff --diff-filter=D` and `git diff --name-only`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added a `.casework` wrapper to the dashboard content blocks so the scoped styles apply**
- **Found during:** Task 1 (after creating the `.casework`-scoped partial)
- **Issue:** The plan instructs scoping `_casework.scss` under `.casework { ... }` (mirroring `.v3` in `_v3.scss`). But the v3 layout sets the body class to `v3` (`bodyClasses = version`), not `casework`. The casework dashboard pages had no `.casework` ancestor anywhere in the DOM, so every `.casework`-scoped rule would have zero effect — Plan 31-03's Variant A stat cards (and Variant B's) would render completely unstyled. This directly contradicts the plan's own success criterion "the .casework-stat-card classes used by BOTH variants are defined (Variant A no longer unstyled)."
- **Fix:** Added a `<div class="casework">` wrapper around the content block in both `dashboard.njk` (Variant A, committed separately as the minimal enabling fix) and `dashboard--charts.njk` (Variant B, created with the wrapper). No copy changed — only an enclosing element was added.
- **Files modified:** `app/views/v3/caseworking/casework/dashboard.njk`; `dashboard--charts.njk` (created with the wrapper)
- **Verification:** Rendered DOM now contains `class="casework"`; the scoped rules apply; both variants still render HTTP 200.
- **Committed in:** `8b135a4` (Variant A wrapper), `18caf30` (Variant B includes the wrapper)
- **Rationale:** Keeps the plan's `.casework` scoping decision intact (style isolation) while making it functional. The alternative — un-scoping the rules — would have leaked casework styles onto every v3 page, which the plan explicitly avoids.

**2. [Rule 3 - Non-blocking] Reused the existing `.v3-chart-legend__swatch--red` instead of adding a red swatch to `_casework.scss`**
- **Found during:** Task 2
- **Issue:** The plan's `<interfaces>` said to "add a new `.v3-chart-legend__swatch--red` (or `--dark-red`) — see `_v3.scss` for existing swatch colours" *if it does not already exist*. It does already exist (`_v3.scss:1228`).
- **Fix:** Used the existing class; added nothing to `_casework.scss`. This honours the plan's explicit "check first" instruction and avoids a duplicate rule.
- **Files modified:** none beyond using the class in `dashboard-doughnut.njk`
- **Committed in:** `18caf30`

**Total deviations:** 2 auto-fixed (1 blocking `.casework` wrapper enabling the scoped styles, 1 non-blocking swatch reuse following the plan's "check first" instruction). No scope creep — every must_have, artifact, and key_link is satisfied; no new JS or chart library; no copy invented.

## Reference-path note (not a deviation)

The plan's `<read_first>` pointed at CoC reference files under `app/views/v3/certificates-of-compliance/dashboard/`. Those files have moved in the repo restructure to `app/views/v3/caseworking/dashboard/` (`certificates--doughnut.njk`, `includes/progress-dashboard-doughnut.njk`). The moved files were read instead; the `app-full-doughnut` contract they encode is unchanged, so no behaviour differs.

## Task Commits

1. **Task 1: `_casework.scss` partial + `application.scss` registration** — `bac349f` (feat)
2. **Task 1 follow-up: `.casework` wrapper on Variant A** — `8b135a4` (fix)
3. **Task 2: Variant B page + doughnut include** — `18caf30` (feat)

**Plan metadata:** committed with this SUMMARY (docs)

## Known Stubs

- All copy is intentionally bracketed-placeholder per CLAUDE.md (the content designer fills these later — including the chart aria-label, centre `[case units]` label, legend labels, and SR-table headers). Not a stub that blocks the plan's goal — the doughnut renders the correct figures (149/11/160), slices, and percentages, and the existing JS wires hover/click/keyboard highlight.
- `casework-panel` is defined in `_casework.scss` but not yet referenced by a template in this plan — it is a forward reference for later dashboard sections (the do-next/workload panels are styled by Plan 31-02's includes). Not a blocking stub.

## Self-Check: PASSED

- FOUND: app/views/v3/caseworking/casework/dashboard--charts.njk
- FOUND: app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk
- FOUND: app/assets/sass/_casework.scss
- FOUND commit: bac349f (Task 1 — SCSS partial)
- FOUND commit: 8b135a4 (Task 1 follow-up — .casework wrapper)
- FOUND commit: 18caf30 (Task 2 — Variant B)
- OK: GET /v3/caseworking/casework/dashboard--charts renders HTTP 200, no Nunjucks error
- OK: GET /v3/caseworking/casework/dashboard (Variant A) still renders HTTP 200
- OK: _casework.scss imported in application.scss; casework-stat-card classes compiled into application.css
- OK: no files created under the old app/views/v3/casework/ path

---
*Phase: 31-team-lead-dashboard*
*Completed: 2026-06-18*
