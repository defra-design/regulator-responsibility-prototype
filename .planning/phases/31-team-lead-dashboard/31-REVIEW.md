---
phase: 31-team-lead-dashboard
reviewed: 2026-06-18T10:25:26Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - app/routes/v3/casework.js
  - app/assets/sass/_casework.scss
  - app/assets/sass/application.scss
  - app/views/v3/caseworking/casework/dashboard.njk
  - app/views/v3/caseworking/casework/dashboard--charts.njk
  - app/views/v3/caseworking/casework/cases.njk
  - app/views/v3/caseworking/casework/includes/casework-shell.njk
  - app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk
  - app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk
  - app/views/v3/caseworking/casework/includes/do-next-list.njk
  - app/views/v3/caseworking/casework/includes/workload-panel.njk
findings:
  critical: 0
  warning: 4
  info: 4
  total: 8
status: issues_found
warnings_resolved:
  - WR-01
  - WR-02
  - WR-03
  - WR-04
---

# Phase 31: Code Review Report

**Reviewed:** 2026-06-18T10:25:26Z
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Reviewed the Phase 31 team-lead casework dashboard: the route data builders
(`casework.js`), two dashboard variants (cards + doughnut), the filtered case
list, four shared includes, and the scoped SCSS. The casework engine
(`app/lib/casework-engine.js`) was read for its data contract but is out of
scope and not assessed.

The work is generally sound and follows project conventions well: routes return
plain data objects (no HTML strings), the `.push()` row pattern is used
correctly, `numComma` is applied, persona application is consistent, and the
isolation discipline (cw- session keys, casework-engine as the only cross-module
require, deep-links out as plain strings) holds. I verified that `cases.slice(0, 25)`
in `cases.njk` is **not** a violation of the "no Nunjucks array filters" rule —
that rule targets the `| slice` filter; `.slice()` as a native method call works
correctly (confirmed against the kit's bundled Nunjucks).

Four issues do warrant fixing. The most significant is an interaction bug: the
new two-slice doughnut wires into a shared chart module written for up to four
slices, and hovering the red (flagged) region dereferences `undefined`. Two
drill-down / labelling defects show the wrong data or wrong wording to the user.
And the workload panel's two numeric columns are mathematically guaranteed to be
identical, making the "Open cases" column misleading. No security issues were
found (the prototype has no auth/DB layer, query params are matched by strict
equality with no eval/file access, and there are no hardcoded secrets).

## Warnings

### WR-01: Doughnut hover over the flagged (red) slice dereferences `undefined`

**Status:** Resolved — the two-slice ring now sets `--stop2: 100%` and `--stop3: 100%` alongside `--stop1`, so the shared `getSliceAtAngle()` resolves the red region to `slices[1]` instead of falling through to the undefined `slices[3]`. The shared JS was not modified.

**File:** `app/views/v3/caseworking/casework/includes/dashboard-doughnut.njk:47`
**Issue:** This include is the **only** consumer of the shared `app-full-doughnut`
module (`application.js`) that renders a *two*-slice chart — it sets only
`--stop1` on the ring. Every other usage
(`dashboard/includes/progress-dashboard-doughnut.njk` and its snapshots) defines
four slices with `--stop1`, `--stop2`, `--stop3`. The shared module's
`getSliceAtAngle()` reads `--stop2`/`--stop3`, which are `NaN` here:

```js
// application.js getSliceAtAngle — for any pct >= stop1:
if (pct < stop1) return slices[0]
if (pct < stop2) return slices[1]   // pct < NaN  => false
if (pct < stop3) return slices[2]   // pct < NaN  => false
return slices[3]                    // slices[3] === undefined for a 2-slice chart
```

When the cursor is over the red (flagged) arc, `getSliceAtAngle` returns
`slices[3]` (undefined), and `showTooltip(undefined, …)` then runs
`slice.colour` → `TypeError: Cannot read properties of undefined`. The tooltip,
legend highlight, and centre-number update all break for the flagged slice
(the larger green slice happens to resolve to `slices[0]` and works). The
static chart and legend still render fine (progressive enhancement holds), so
this is a degraded-interaction bug, not a render crash.
**Fix:** Make the two-slice case provide the stop the module expects. The
cleanest in-scope fix is to also set `--stop2`/`--stop3` to a value that routes
the red region to `slices[1]`, e.g. set all three stops so the fall-through can
never reach `slices[2]`/`slices[3]`:
```nunjucks
<div class="v3-full-doughnut__ring" aria-hidden="true"
     style="--stop1: {{ stop1 }}%; --stop2: 100%; --stop3: 100%;"></div>
```
With `stop2 = stop3 = 100`, any `pct` in the red region satisfies `pct < stop2`
and returns `slices[1]` (the flagged slice). Verify the hover tooltip on the red
arc after the change. (If the shared module is later hardened to clamp the slice
index, prefer that — but the fix must live where the two-slice contract is
introduced, i.e. this include.)

### WR-02: "View flagged" per-process drill-down shows ALL cases, not just flagged

**Status:** Resolved — each per-process `drillDownHref` now appends `&split=flagged`, so e.g. `cases?process=packaging&split=flagged` lands on the 6 flagged packaging cases, not all 40. The two headline stat-card links were checked: "[View all flagged cases]" already carried `split=flagged` and the auto card has no drill-down, so no change was needed there.

**File:** `app/routes/v3/casework.js:155` (and `dashboard-headline-cards.njk:59`)
**Issue:** The per-process breakdown table header is `[Flagged cases]`, each row
shows that process's *flagged* count (e.g. packaging = 6), and the drill-down
link text is `[View flagged]`. But the href is built as
`'/' + version + '/caseworking/casework/cases?process=' + p.key` with **no**
`&split=flagged`. `getCasesData()` filters on `process` only, so the resulting
list contains every case for that process — 40 packaging cases (34 auto-approved
+ 6 flagged), not the 6 flagged the card promised. The destination page then
shows "[Showing 25 of 40 cases]", directly contradicting the "6 flagged" figure
the user clicked. The link materially misleads.
**Fix:** Append the split filter so the drill-down honours the "flagged" promise:
```js
drillDownHref: '/' + version + '/caseworking/casework/cases?process=' + p.key + '&split=flagged'
```

### WR-03: Workload panel's "Open cases" and "Flagged" columns are always identical

**Status:** Resolved (approach = expanded seed). `seedCaseworkerAssignments()` now assigns each caseworker the 11 flagged cases (round-robin, preserving the 4/4/3 flagged split and the panel total of 11) PLUS three non-flagged auto-approvable cases each (9 total), so per caseworker `openCount > flaggedCount` (rendered: Open 7/7/6 vs Flagged 4/4/3) and the `if (c.flagged)` branch is genuinely live. The engine split stays 149/11/160, the per-process flagged counts stay 6/2/2/1, and the `split=flagged` case-list filter still reads the engine's `c.flagged` property, not the assignment map. The `cw-caseworker-assignments` hand-off key keeps its `caseworker → { caseworkerId, caseworkerName }` shape; a comment records that it now holds flagged plus some non-flagged open cases.

**File:** `app/routes/v3/casework.js:185-195`
**Issue:** `seedCaseworkerAssignments()` only ever writes assignment entries for
the **flagged** cases (`engine.getSplit().flagged`, 11 keys). The workload
builder then iterates all 160 cases:
```js
allCases.forEach(function (c) {
  var a = assignments && assignments[c.key]
  if (!a || a.caseworkerId !== cw.id) return  // skips every non-flagged case
  openCount += 1
  if (c.flagged) flaggedLoad += 1             // c.flagged is ALWAYS true here
})
```
Because `assignments` contains only flagged keys, `a` is truthy only for flagged
cases, so `c.flagged` is guaranteed `true` whenever the count is reached.
`openCount` and `flaggedLoad` therefore always end up equal (verified:
4/4, 4/4, 3/3). The `if (c.flagged)` branch is dead, and the rendered
"[Open cases]" column is indistinguishable from "[Flagged]" — implying a broader
caseworker load that doesn't exist. This undermines the panel's stated purpose
(DASH-06: show open *and* flagged load as distinct figures).
**Fix:** Either seed assignments across a broader set than just flagged cases so
"open" genuinely exceeds "flagged" (the intended Phase 32 hand-off may need this
anyway), or — if "open == assigned" is the deliberate prototype model — drop the
redundant `flaggedLoad` count and the second column, or relabel so the two
columns aren't presented as independent measures. Document the chosen model in
the builder comment.

### WR-04: Case list and do-next table render the raw process token, not the label

**Status:** Resolved — `cases.njk` and `do-next-list.njk` now render the existing `case.processLabel` (populated by `processLabelFor()` from the route's single `PROCESS_META` source) instead of the raw `case.process` token. The `cases.njk` caption renders a new `filterProcessLabel` built from the same source, so e.g. a process-only filter now reads `[Approved person cases]` and the process column shows "Approved person". No user-facing copy was invented — the label reuses the existing `PROCESS_META` strings.

**File:** `app/views/v3/caseworking/casework/cases.njk:76`,
`app/views/v3/caseworking/casework/includes/do-next-list.njk:32`
**Issue:** `getCasesData()` and the do-next builder both compute a
human-readable `processLabel` (`'Packaging data'`, `'Approved person'`, …) via
`processLabelFor()` specifically for display, and the do-next include's own
doc-comment lists `processLabel` as a provided field. But both tables render
`{ text: case.process }` — the raw token (`approved-person`, `certificate`) — in
the `[Process]` column. The computed `processLabel` is passed to the template
and never used, while the headline-cards table *does* show proper labels. Result:
inconsistent process naming across the dashboard and machine tokens shown to the
user. The `cases.njk` caption has the same issue: `[{{ filterProcess }} cases]`
renders e.g. `[approved-person cases]` (line 33).
**Fix:** Use the computed label in both tables:
```nunjucks
{ text: case.processLabel },
```
For the caption, map the token to a label (or reuse the `processLabels` map from
`dashboard-headline-cards.njk`) so it reads e.g. `[Approved/delegated person cases]`.

## Info

### IN-01: Route returns `autoPct`, `flaggedPct`, and `split` that no template consumes

**File:** `app/routes/v3/casework.js:198,203,204`
**Issue:** `getDashboardData()` computes and returns `autoPct`, `flaggedPct`, and
the full `split` object, but no view reads them — `dashboard-doughnut.njk`
recomputes its own `autoPctCalc`/`flaggedPctCalc` in-template, and the
headline-cards use raw counts. Dead return fields add noise and invite drift
(the in-route `Math.round` and the in-template `| round` could diverge).
**Fix:** Remove the unused `autoPct`/`flaggedPct`/`split` keys from the returned
object, or have the doughnut consume the route-computed percentages instead of
recomputing them.

### IN-02: `dashboard-headline-cards.njk` hardcodes a process-label map the route already supplies

**File:** `app/views/v3/caseworking/casework/includes/dashboard-headline-cards.njk:50-55`
**Issue:** The include defines its own `processLabels` lookup, but the route
already passes `perProcess[process].label` for every process (and the include
reads `perProcess[process]` for the count and href on the same rows). Two
independent label sources for the same data can drift.
**Fix:** Render `{ text: perProcess[process].label }` and delete the hardcoded
`processLabels` set. (Note the labels also differ slightly from
`PROCESS_META` in the route — `[Approved/delegated person]` vs `Approved person`
— which WR-04's fix would otherwise expose; consolidating on one source resolves
both.)

### IN-03: Unused SCSS modifiers in `_casework.scss`

**File:** `app/assets/sass/_casework.scss:36-49,74-77`
**Issue:** `.casework-stat-card__header--red`, `--green`, `--grey` and the entire
`.casework-panel` rule are defined but referenced by no template (the headline
cards use `govukTag` for the red/green status, not the header modifiers; no
markup uses `casework-panel`). Dead style rules.
**Fix:** Remove the unused modifier classes and `.casework-panel`, or wire the
stat-card headers to use them if the coloured header strip was intended.

### IN-04: Stacked captions above the dashboard H1

**File:** `app/views/v3/caseworking/casework/dashboard.njk:25` +
`app/views/v3/caseworking/casework/includes/casework-shell.njk:15`
**Issue:** The page renders `govuk-caption-l` `[Compliance year 2026]` directly
above the `[Casework overview]` H1, and the included shell then renders a second
`govuk-caption-xl` `[Casework]` immediately below the H1. Two captions framing
one heading reads oddly and the `--xl` caption sits *after* the `--l` one. This
is a layout/placeholder observation, not a bug — copy is bracketed and the shell
is reused by Phase 33, so confirm the intended caption hierarchy before changing.
**Fix:** Confirm whether both captions are intended; if not, drop or relocate one
so a single caption sits above the H1.

---

_Reviewed: 2026-06-18T10:25:26Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
