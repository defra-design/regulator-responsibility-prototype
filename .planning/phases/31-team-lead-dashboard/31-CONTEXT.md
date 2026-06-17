# Phase 31: Team-lead dashboard - Context

**Gathered:** 2026-06-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the **team-lead dashboard** — a scheme-wide oversight surface that reads the
Phase 30 case model and shows the team lead what needs actioning across all four
submission processes (packaging data, registration, approved/delegated person,
certificate of compliance), in **two visual variants for research comparison**.

The phase delivers, inside the isolated `cw-` casework module:
- A **minimal casework shell** (header + simple nav: Dashboard / Cases) introduced
  here — the shared shell Phase 29 deferred to "when the dashboard lands" — reused
  by Phase 33's caseworker queue.
- **Scheme-wide "what needs actioning" stats** across the four processes, with the
  **auto-approved vs flagged split shown against the total denominator** so the
  cleared majority stays visible alongside the flagged minority (160 units total →
  149 auto-approvable / 11 flagged in the current fixture).
- A glanceable **"do next" shortlist** (top 5) of the highest-priority flagged cases.
- A **per-caseworker workload panel** showing each caseworker's open/flagged load to
  aid allocation, with **mock caseworkers + seeded assignments** standing in until
  Phase 32 builds real allocation.
- **Drill-downs** from every dashboard figure into a **real filtered case list**
  built now in casework; rows deep-link OUT to the org single view.
- **Two headline-numbers variants** — numeric cards + per-process table, and a
  doughnut/chart split — each on its own route with a visible toggle.

**Requirements:** DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06.

**In scope:** the casework shell (header/nav); the team-lead dashboard page in two
headline variants (two routes + toggle); the four-process "needs actioning" stats +
auto-vs-flagged split with total; the top-5 do-next list; the per-caseworker
workload panel fed by mock caseworkers + seeded assignments; a filtered case list
view that dashboard figures drill into; deep-links OUT to the org single view per
case; whatever `cw-` session keys / constants this needs (mock-caseworker roster +
assignment seed).

**Out of scope (later phases):** the real assign/reassign/unassign/bulk-assign
allocation actions (Phase 32 — Phase 31 only *displays* seeded assignments and keeps
the assignee column separate from review status); the full cross-process caseworker
work queue with my-work vs pool, filter/sort, empty/just-actioned states (Phase 33 —
the Phase 31 filtered list is a lightweight spine it evolves from, not the finished
queue); auto-approval actions, the auto-approved log, spot-check, reversal, and the
orchestration audit trail (Phase 34); end-to-end wiring (Phase 35). All analysis and
the auto-vs-flagged split remain **mocked** for user research. **No changes** to CoC
main, CoC allocation, or the per-process allocation tools (E2E-03).

</domain>

<decisions>
## Implementation Decisions

### Per-caseworker workload (DASH-06) — mock caseworkers
- **D-01:** **Seed ~3–4 mock caseworkers and distribute the 11 flagged cases across
  them now**, so the workload panel is real and populated rather than empty. The
  fixture has no `assignee` field and only one caseworker persona (Sarah Sheridan),
  and real allocation is Phase 32 — so the assignments are *mock seed data* that
  Phase 32's allocation UI later reassigns. The panel shows each caseworker's
  **open / flagged** load to aid allocation.
- **D-02:** **Assignee (allocation state) stays visibly separate from review/risk
  status** everywhere it appears — its own column / field, never merged into the
  severity indicator. Carries forward the project's standing steer
  ([[feedback-allocation-vs-status]]).

### Drill-down (DASH-04) — a real filtered case list, built now
- **D-03:** **Build a lightweight filtered case list inside casework now.** Every
  dashboard figure drills into it, pre-filtered to match what was clicked (by
  process / by severity / auto-vs-flagged). This is the "list" half of the roadmap's
  "filtered queue or list" — genuinely demoable in Phase 31 without waiting for the
  Phase 33 queue.
- **D-04:** **The filtered list is the spine Phase 33 evolves into the full caseworker
  queue — reuse, not rebuild.** It deliberately stays lighter than the Phase 33 queue
  (no my-work vs pool split, no full filter/sort UI yet). Each row **deep-links OUT to
  the org single view** for that producer (reusing the existing case `href` the Phase
  30 engine already builds), never importing the target journey.

### Two variants (DASH-05) — two routes + a visible toggle
- **D-05:** **Two routes, one per variant, with a small visible toggle to switch** —
  mirroring how the CoC dashboard exposes its variants (each variant snapshot-stable
  and shareable for research). Not a single `?variant=` page, not two fully-duplicated
  pages.
- **D-06:** **Only the headline-numbers block differs between the variants** — Variant
  A = numeric cards + per-process table; Variant B = doughnut/chart split. The do-next
  list, the workload panel, and the drill-down links are **shared** below the headline
  block, so the variants stay in sync. (Roadmap DASH-05 scopes the variant to the
  "headline numbers".)

### "Do next" list (DASH-03) — risk first, short
- **D-07:** **Order the do-next list by risk first, then longest-waiting:** red
  "Investigate" cases above amber "Check"; within each band, oldest/longest-waiting
  first (derived from existing submission dates in the fixture — no new deadline field
  needed). This satisfies both the "highest-risk" and "nearing-deadline" intent of
  DASH-03 from data already present.
- **D-08:** **Top 5 — a glanceable shortlist**, not the full flagged set (the filtered
  case list from D-03 holds all 11). Each row shows producer, process, the headline
  reason, the severity tag, the assignee (separate from status per D-02), and a link
  to open.

### Casework shell (Phase 29 deferral resolved)
- **D-09:** **Introduce a minimal casework shell now** — a casework header + simple
  nav (e.g. Dashboard / Cases) — enough to navigate the dashboard and the new filtered
  list. Phase 33's caseworker queue reuses it. Not a full nav for unbuilt sections
  (allocation / queue / auto-approval), and not "no shell at all".

### Scheme-wide stats framing (DASH-01 / DASH-02)
- **D-10:** The dashboard leads with **what needs actioning**: the flagged count
  broken down **per process** (packaging / registration / approved person /
  certificate), shown **against the auto-approved vs flagged split with the total
  denominator** (e.g. 11 flagged of 160 analysed; 149 auto-approved) so the cleared
  majority is always visible. Sourced live from `casework-engine.getSplit()` /
  `buildAllCases()`.

### Claude's Discretion
- **Default landing variant** — suggest the numeric cards + per-process table variant
  as the primary `/casework/dashboard`, with the doughnut/chart split as the alternate
  (information-dense default suits a power-user internal tool); flippable.
- **Where the mock-caseworker roster + assignment seed live** — suggest a `cw-`
  session-seeded assignment map (consistent with how the prototype's other allocation
  tools hold assignment in session) so Phase 32's allocation reassigns through the same
  `cw-` key; the roster of mock caseworkers can be a `cw-` constant. Whatever is chosen,
  it must stay inside the `cw-` namespace (E2E-03) and keep assignee separate from
  status (D-02).
- **Exact filtered-list columns and filter affordances** — guided by D-02 (separate
  assignee and review-status columns) and the compact-data-table house style
  ([[feedback-listing-design]]); keep it lighter than the Phase 33 queue (D-04).
- **Exact route paths, view filenames, `cw-` constant/key names, and the chart
  component** for the doughnut/chart variant (reuse the prototype's existing dashboard
  chart approach rather than a new library where possible).
- **Casework shell markup/styling** — follow the scoped `_v3.scss` / `.casework`
  partial pattern; introduce a `casework`-scoped header/nav include.
- **Number and naming of mock caseworkers** (~3–4 named people) and how the 11 flagged
  cases distribute across them so the workload panel reads realistically.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope & requirements
- `.planning/ROADMAP.md` § "Phase 31: Team-lead dashboard" — goal + the 5 success
  criteria (scheme-wide stats by process; auto-vs-flagged split with total denominator;
  do-next list + every figure drills down; per-caseworker workload distinct from status;
  headline numbers in two variants both reachable).
- `.planning/REQUIREMENTS.md` — DASH-01..DASH-06; the four-process definition; v4.0
  Out of Scope (no real auth, mocked analysis, don't modify CoC/allocation tools).
- `.planning/PROJECT.md` — v4.0 milestone; team-lead = scheme oversight + allocation;
  isolated casework module; deep-links out, never imports.

### The data + engine this dashboard reads (most important)
- `app/lib/casework-engine.js` — **THE source of truth for the dashboard.**
  `getSplit()` → `{ autoApprovable[], flagged[], counts: { total, autoApprovable,
  flagged } }`; `buildAllCases()` → case items `{ key, process, orgId, orgName,
  period, signals[], flagged, severity ('red'|'amber'|null), teamLeadBound }`;
  `THRESHOLDS` (provisional). Signals carry `{ severity, title, detail, href, linkText,
  tag: { label:'Investigate'|'Check', tagClass } }` — the verify-link + plain-language
  reason contract (no opaque score).
- `app/data/casework-poc.json` — 40 producers, 4 case units each = **160 units; 149
  auto-approvable / 11 flagged** (7 red, 4 amber). Flagged by process: packaging 6,
  certificate 2, approved-person 2, registration 1. `demoDate` 2026-06-10,
  `currentComplianceYear` 2026. **No `assignee` field** — mock caseworkers/assignments
  are added by this phase (D-01).
- `app/routes/v3/casework.js` — the Phase 29/30 scaffold: `SESSION_KEYS` (`cw-` single
  source of truth — extend it), `PERSONAS` (team-lead Rachel Adams / caseworker Sarah
  Sheridan), `applyPersonaForJourney`, `registerCaseworkRoutes`, and the `?debug=cases`
  dump. The dashboard routes are added here.

### Prior-phase context (locked decisions to honour)
- `.planning/phases/30-risk-flagging-pipeline-at-scheme-scale/30-CONTEXT.md` — the case
  model (keyed `<process>-<orgId>-<period>`, signals collapse to one case item, up to 4
  per producer), the flag contract, team-lead routing, provisional thresholds, the
  ~75/25 split rationale, and the copied-not-imported isolation rule.
- `.planning/phases/29-scaffold-and-isolation/29-CONTEXT.md` — `cw-` isolation
  discipline, persona plumbing via `?view=`, the deferred shared casework shell (now
  built here, D-09), and the manual index-card "new" marker convention.

### Variant + dashboard precedents to mirror (visual/UX only — do not import)
- `app/views/v3/certificates-of-compliance/dashboard/` — the CoC dashboard variant set
  (`certificates--stats-overview.njk`, `certificates--charts-overview.njk`,
  `certificates--doughnut.njk`, the sub-nav) and `app/routes/v3/main-coc.js` ~lines
  1095–1170 (separate route per variant). The **pattern** for two routes + a switch
  (D-05) and for the doughnut/chart rendering — reproduce the approach in the isolated
  casework module, never import from it.

### Deep-link target (out only)
- `app/routes/v3/org-single-view-poc.js` + `app/data/org-single-view-poc.json` — the
  org single view each case row deep-links to (`/v3/org-single-view-poc?org=<orgId>`,
  the `href` the engine already builds). Linked to, never imported.

### Conventions
- `CLAUDE.md` — routes-vs-templates separation (never build HTML in routes),
  version-prefixed POST redirects, the `_unchecked` checkbox sentinel, placeholder-copy
  rule for new pages, **never change existing prototype copy**, GOV.UK component-first /
  grid / sentence-case rules, and the prototype UI defaults (govukTable for lists, 15–25
  items via `.slice()`, generous spacing).
- `CLAUDE-REFERENCE.md` — design-variant guide, utility classes, Sass mixins, data
  schema; `CLAUDE-AGENTS.md` — quality-agent triggers (design-reviewer, route-checker,
  content-designer) and the design-options-doc convention.
- `app/views/v3/VERSION.md` — read before working in v3.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`casework-engine.getSplit()` / `buildAllCases()`** — every dashboard number,
  the per-process breakdown, the do-next ordering (severity + dates), and the filtered
  list all derive from these; no new analysis logic needed.
- **CoC dashboard variant set** (`dashboard/` njk + `main-coc.js` routes) — the
  template/route shape for two-route + toggle variants and the doughnut/chart
  rendering, to **reproduce** (not import) in casework.
- **`data-viz-designer` agent + the Justice Data palette** — for the doughnut/chart
  variant if a fresh chart is built.
- **`?view=` persona plumbing** (`casework.js` `applyPersonaForJourney`) — the dashboard
  is the team-lead view; the toggle/variant switch is orthogonal to persona.
- **Org single view deep-link** — the case `href` already points out correctly.

### Established Patterns
- **`cw-` session-prefix isolation is the boundary** — `SESSION_KEYS` in `casework.js`
  is the single source of truth; the mock-caseworker roster + assignment seed extend it,
  touching no other prefix; the engine and dashboard never import CoC/allocation modules.
- **Allocation state ≠ review status** in the UI — separate columns/fields (D-02).
- **Design variants live side by side for research** — separate routes, snapshot-stable,
  switchable, per the CoC dashboard and the broader design-variant guide.
- **SCSS scoped per area** under a `.casework` wrapper, imported into `application.scss`.

### Integration Points
- `app/routes/v3/casework.js` — add the dashboard routes (two variants), the filtered
  case list route, and the `cw-` mock-caseworker/assignment seed.
- `app/views/v3/casework/` — add the dashboard variant views, the casework shell
  (header/nav include), and the filtered case list view.
- Dashboard figures → filtered case list (internal) → org single view (deep-link out).
- The mock-caseworker assignment seed is the data Phase 32's allocation will reassign.

</code_context>

<specifics>
## Specific Ideas

- Current fixture totals to design around: **160 units, 149 auto / 11 flagged**
  (7 red, 4 amber); per-process flagged = packaging 6, certificate 2,
  approved-person 2, registration 1. Keep the cleared majority (149) visible.
- Two variants = **numeric cards + per-process table** vs **doughnut/chart split**,
  differing only in the headline-numbers block; switch via two routes + a visible
  toggle (CoC dashboard precedent).
- Do-next list = **top 5**, red-first then longest-waiting; rows carry assignee
  separately from status.
- Workload panel populated by **~3–4 mock caseworkers** with the 11 flagged cases
  distributed across them (Phase 32 reassigns later).
- Drill-down lands on a **real lightweight filtered case list** that Phase 33 grows
  into the full queue.

</specifics>

<deferred>
## Deferred Ideas

- **Real assign / reassign / unassign / bulk-assign actions (Phase 32)** — Phase 31
  only *displays* the seeded mock assignments. The assign actions, and surfacing the
  provisional thresholds for sign-off, belong to later phases.
- **Full caseworker work queue (Phase 33)** — my-work vs pool, full filter/sort,
  empty + just-actioned states. The Phase 31 filtered list is a deliberately lighter
  spine it evolves from.
- **Auto-approved log, spot-check sample, reversal path, orchestration audit trail
  (Phase 34)** — the dashboard shows the *count* of auto-approved now; the openable log
  and spot-check come later.
- **Full casework nav for unbuilt sections** (allocation / queue / auto-approval) —
  the shell stays minimal (Dashboard / Cases) until those phases land.
- **Per-case explicit deadline field / true nearing-deadline sort** — approximated now
  by longest-waiting from existing dates (D-07); a real deadline model could come later
  if research needs it.

### Reviewed Todos (not folded)
The `todo.match-phase` keyword matcher again surfaced CoC/v1-tool UI todos ("Add MoJ
sortable table pattern to data tables", "Explore organisation-level allocation model",
"Improve task grouping and priority visual design in org submissions view"). All are
**feature-level items for the existing CoC / v1 tools** — keyword false-positives
(table / dashboard / allocation / view), not the isolated casework dashboard. **None
folded** — same call as Phases 29 and 30. (The sortable-table and compact-listing
*patterns* still inform the filtered list's house style, but the todos themselves stay
with their own tools.)

</deferred>

---

*Phase: 31-team-lead-dashboard*
*Context gathered: 2026-06-17*
