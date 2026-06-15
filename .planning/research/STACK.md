# Stack Research

**Domain:** GOV.UK Prototype Kit — internal regulator casework orchestration UI (v4.0 Unified casework workflow)
**Researched:** 2026-06-15
**Confidence:** HIGH (all component availability verified against the actual `node_modules` of this repo, not training data)

> **Stack is fixed — this is a component-selection study, not a stack study.** No new frameworks or dependencies. The job here is to map each NEW v4.0 surface (cross-process work queue, scheme-wide team-lead dashboard, exception/triage view, assignment-from-dashboard) to the right *already-installed* GOV.UK / MoJ / DWP component or established project pattern, in the project's mandated order: GOV.UK first → MoJ → DWP → custom CSS last. Every component below was confirmed present in `node_modules` at the pinned version.

## Verified installed versions

| Package | Pinned | Installed (verified) | Notes |
|---------|--------|----------------------|-------|
| `govuk-prototype-kit` | ^13.19.1 | 13.19.1 | Macros auto-global, no `{% from %}` needed |
| `govuk-frontend` | 5.13.0 | 5.13.0 | Do not assume rebrand colour API |
| `@ministryofjustice/frontend` | ^8.0.1 | 8.0.1 | Default bias for internal staff tools |
| `@dwp/dwp-frontend` | ^3.4.0 | 3.4.0 | Pinned to 3.x — 4.x needs the GOV.UK rebrand, do not upgrade |
| `@govuk-prototype-kit/task-list` | 2.0.0 | 2.0.0 | Legacy plugin; `govukTaskList` is now native in v5.13 — prefer the native macro |

## Recommended components by surface

These are the four NEW surfaces. For each, the column "Source" states GOV.UK / MoJ / DWP / project-pattern, and "Verified" confirms the macro or class exists in the installed package.

### Surface 1 — Cross-process caseworker work queue (prioritised, task-typed, sortable/filterable)

| Need | Component | Source | Verified | Why it fits |
|------|-----------|--------|----------|-------------|
| The list itself (priority-ordered rows across 4 processes) | `govukTable` + manual `aria-sort` headers, OR `govukTaskList` | GOV.UK | `govukTable` macro present; `govukTaskList` present (native in 5.13) and already used once at `org-single-view-poc/includes/registration-submission.njk` | This codebase builds **every** existing list with `govukTable` (439 `govukTag` / 99 `govukTable` uses; only 1 `govukTaskList` use). Match that. A work queue is dense, multi-column (org, process, task type, priority/age, assignee, action) — that is a table, not a task list. `govukTaskList` is right only for a short single-entity checklist (as in the POC registration files), **not** a cross-org queue. |
| Sortable columns (by priority/age/SLA, process, assignee) | `moj-sortable-table` (JS module on the `<table>`) | MoJ | `sortable-table` component dir present; `mojSortableTable` is a CSS+JS pattern applied via `aria-sort` attributes, not a wrapping macro | The project already wires this on real queues. Reference: `allocation/includes/submissions-tabs--allocation.njk` (sets `aria-sort` per `th`, `data-type="date"` on date columns). Do **not** hand-roll JS sorting. |
| Task-type tagging (Registration / Packaging / Approved person / CoC, plus Review/Support/Contact) | `govukTag` with colour modifiers | GOV.UK | `govukTag` present, used 439× in live templates | Already the project's universal status/category device. The POC `taskTag()` helper (`org-single-view-poc.js`) already maps task types → tag colours (blue=Review, amber=Support/Contact, grey=Action). Reuse that exact mapping at scheme scale — no new component. |
| Priority / SLA / risk severity indicator | `govukTag` (red "Investigate" / yellow "Check") | GOV.UK | present | Mirrors the POC's existing `buildSignals()` severity tags (`Investigate`=red, `Check`=amber). Keeps the new queue visually consistent with the single-org risk view it deep-links into. Priority is **derived** from age/SLA/severity (per PROJECT.md "Out of Scope: manual priority assignment") — render it, don't let users set it. |
| Filtering the queue (by process, task type, assignee, severity) | `mojFilter` (filter panel) + `mojFilterToggleButton` | MoJ | `filter`, `filter-toggle-button` dirs present | The established filter pattern for v3 list pages (see `allocation/includes/search-panel.njk`, exploration `--moj-filters.njk`). Gives selected-filter "tags" with remove links — exactly what a multi-process queue needs. |
| Search within the queue | `mojSearch` | MoJ | `search` dir present | Project rule: "Search — always MoJ — cleaner markup". |
| Pagination (queue may exceed the 15–25 display cap) | `govukPagination` | GOV.UK | present, used 26× | Project caps lists at 15–25 items via `.slice()`; pagination is the standard overflow. Use `mojPagination` instead only if you need result counts / items-per-page controls. |

### Surface 2 — Scheme-wide team-lead dashboard (stat panels + "where the issues are" breakdown + drill-down)

| Need | Component | Source | Verified | Why it fits |
|------|-----------|--------|----------|-------------|
| High-level stat panels (auto-approved vs flagged, counts per process) | **Project pattern** `v3-progress-card` / `v3-big-stat` (custom SCSS) — *no GOV.UK macro exists for stat cards* | Project / custom CSS | Confirmed in `dashboard/includes/progress-dashboard-stats.njk` and `_v3.scss` | This is the one genuine gap in the Design System — there is **no** `govukStatCard`/big-number macro. The project already solved it with `v3-progress-card` + colour header modifiers (`--grey/--blue/--green/--red`) laid out on `govuk-grid-row` halves. **Reuse the existing SCSS classes**; do not invent a second stat-card system. (CLAUDE rule: stat/summary sections are the *only* sanctioned use of cards — lists stay as tables.) |
| Half-doughnut / progress visual variants | **Project pattern** `progress-dashboard-doughnut.njk` / `--charts.njk` | Project / custom | Confirmed present (`dashboard/includes/progress-dashboard-doughnut.njk`) | Already built and snapshotted for the CoC dashboard. If the team-lead dashboard wants a visual split (auto-approved vs flagged), reuse this rather than adding a charting dependency. |
| "Where the issues are" breakdown (per-process flagged counts, drill into queue) | `govukTable` (compact, one row per process) with a count + drill-down link cell | GOV.UK | present | A 4-row table (one per process) with flagged count + "View flagged" link is denser and more scannable than cards, and matches the project's "tables for lists, cards for stats" rule. Drill-down link carries a pre-applied queue filter (`?process=packaging&severity=red`). |
| Section navigation between dashboard views (Overview / By process / Auto-approved log) | `mojSubNavigation` | MoJ | `sub-navigation` dir present | Project rule: tabs that act as real URL navigation → `mojSubNavigation` (used on cert detail, allocation `producer-type-sub-nav.njk`). Avoids `govukTabs` (which loses panels in snapshots and can't hold HTML labels). |
| Drill-down link styling | `govuk-link` class | GOV.UK | n/a (utility class) | CLAUDE rule: always `govuk-link` on links in custom components. |
| Notification / "X items need allocating" banner | `govukNotificationBanner` | GOV.UK | present, used 139× | The project's standard alert. Use MoJ `mojBanner`/`mojAlert` only if you need dismissible/auto-closing behaviour (you likely don't here). |

### Surface 3 — Exception / triage view (auto-approved vs flagged split + audit / spot-check log)

| Need | Component | Source | Verified | Why it fits |
|------|-----------|--------|----------|-------------|
| Auto-approved vs flagged split (two lists / two tabs) | `mojSubNavigation` tabs over two `govukTable`s | MoJ + GOV.UK | both present | Same split pattern the auto-accept folder already explores (`auto-accept/includes/submissions-tabs.njk`). Two clear lists beat a single mixed list. **Keep allocation state distinct from review status** in these columns (recorded steer — a mixed panel was removed). |
| Auto-approved log (spot-check list with reason, signal summary, timestamp) | `govukTable` + `moj-sortable-table` | GOV.UK + MoJ | present | An audit log is tabular and benefits from sorting by date/process. Each row links into the org single view for spot-check. |
| Why an item was flagged vs auto-approved (the evidence) | Reuse the POC `buildSignals()` output rendered as `govukTag` + plain text | Project + GOV.UK | present | The signal engine already produces `{ title, detail, severity, tag, href }`. Surface the same objects in the triage view — no new logic, no scores, evidence-first (consistent with the POC's deliberate "no scores" design). |
| Chronological audit trail of a decision (auto-approved on / spot-checked by / overturned) | `mojTimeline` (preferred) or `dwpTimeline` | MoJ / DWP | both dirs present; `mojTimeline` already used in `v2/organisation.njk`, `v2/chase/chase-history.njk` | The project already uses `mojTimeline` for activity logs — match it. (`mojTimeline` needs the MoJ Nunjucks filters registered; this is already done in the prototype since v2 uses it.) Choose `dwpTimeline` only if mirroring a specific DWP-researched pattern — MoJ is the project default. |
| Audit-row inline tags (Auto-approved / Flagged / Spot-checked / Overturned) | `govukTag` | GOV.UK | present | Consistent with everywhere else. |

### Surface 4 — Assignment-from-dashboard actions (team lead allocates flagged work to caseworkers)

| Need | Component | Source | Verified | Why it fits |
|------|-----------|--------|----------|-------------|
| Select multiple flagged items to assign | `moj-multi-select` (checkbox column + select-all) | MoJ | `multi-select` dir present | The project's validated allocation primitive (PROJECT.md "Simple allocation with MOJ multi-select pattern — v2.0"). **Hard integration rule (CLAUDE.md):** `moj-multi-select` and `moj-sortable-table` cannot share one `data-module` attribute — wrap the table in a separate `<div data-module="moj-multi-select">`. Working reference: `allocation/includes/submissions-tabs--allocation.njk`. The broken `allocation/assign.njk` pattern must **not** be copied. |
| Bulk action button(s) — "Assign to caseworker", "Auto-distribute" | `mojButtonMenu` (dropdown of bulk actions) or plain `govukButton` group | MoJ / GOV.UK | `button-menu` dir present (note: the *macro* is `mojButtonGroup`; the JS module is `data-module="moj-button-menu"`) | A button menu collapses several bulk actions (assign, distribute, flag for support) into one control. Use a plain `govukButton` if there is only one bulk action. |
| Choosing the assignee | `govukRadios` (one caseworker) or `govukSelect` only if the team list is long | GOV.UK | both present | Project anti-pattern rule: prefer radios over select. The existing allocation `distribute-settings.njk` / `assign` flow is the model. |
| Assignment confirmation | `govukNotificationBanner` (success) via the check→display→clear session pattern | GOV.UK | present | Matches the POC's `setFlash`/`takeFlash` one-shot banner pattern (`org-single-view-poc.js`). Reuse that mechanism for the new namespace's session keys. |
| Persisting the assignment (prototype) | Session data (JSON), not a DB | Prototype Kit | n/a | Follow the POC's `SK` session-key convention with a **new** namespace prefix (e.g. `cw-*`) so it can't collide with `osv-poc-*`, `mvp-coc-*`, or `mr3-*`. |

## The risk → flag → allocate → queue → action journey (component spine)

| Journey step | Surface | Lead component(s) | Reuse, don't rebuild |
|--------------|---------|-------------------|----------------------|
| Risk analysed & flagged | (engine) | — | **Reuse the POC `buildSignals()` engine** (`org-single-view-poc.js`) at scheme scale: ±20% YoY variance, PRN pace, failed file checks, late/overdue, resubmission, cert-not-met. Do not re-derive signals. |
| Flagged work surfaced to team lead | Dashboard | `v3-progress-card` stats + `govukTable` breakdown + `mojSubNavigation` | Existing dashboard includes |
| Team lead allocates | Assignment | `moj-multi-select` + `mojButtonMenu`/`govukButton` + `govukRadios` | Existing allocation includes |
| Caseworker sees queue | Work queue | `govukTable` + `moj-sortable-table` + `govukTag` + `mojFilter` | Existing allocation list pattern |
| Caseworker opens case | (deep link) | — | **Deep-link into the org single view POC and existing per-process review journeys** (`buildDeepLinks()` / `buildActionLinks()` already produce `?section=…&review=…` URLs). Do not rebuild per-process review. |
| Caseworker actions | (existing journeys) | existing review pages | Existing accept/reject/grant flows |

## Alternatives Considered

| Recommended | Alternative | When the alternative is better |
|-------------|-------------|--------------------------------|
| `govukTable` (+ `moj-sortable-table`) for the work queue | `govukTaskList` | Only for a short single-entity checklist (≤ ~6 items, one owner). A cross-process, multi-org, sortable, filterable queue is a table. |
| `v3-progress-card` custom stat cards | `ucSectionCard` / `ucActionCard` (DWP) | If the team chooses to mirror a DWP-researched "section card" layout — but this would introduce a *second* card system; not worth the inconsistency for a prototype. |
| `mojTimeline` for the audit log | `dwpTimeline` | If specifically mirroring a DWP pattern the team has researched. MoJ is already wired and used, so it's the lower-risk default. |
| `mojSubNavigation` for dashboard/triage sections | `govukTabs` | Never here — `govukTabs` can't hold HTML (e.g. count tags) in labels and loses inactive panels in snapshots (CLAUDE hard rules). |
| `mojFilter` panel | Top-of-page `govukSelect` filters | A small, fixed filter set could sit inline — but the project's filter pattern is `mojFilter`, and the queue has several facets (process × type × severity × assignee). |
| `mojPagination` | `govukPagination` | Use MoJ when you need visible result counts or items-per-page; otherwise GOV.UK is fine and already used 26×. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Any new npm dependency (charting, table, drag-drop, state libs) | Hard stack constraint — design-concept prototype, no new deps | Already-installed GOV.UK/MoJ/DWP components + custom SCSS as last resort |
| `mojTag` macro | **Archived** in MoJ Frontend 8 (the component's own README is titled "Badge (Archived)"); the `tag/macro.njk` is empty | `govukTag` (project default) or `mojBadge` for status badges |
| `govukTabs` for dashboard/triage/queue tabs | Can't hold HTML in labels; static snapshots drop inactive panels (CLAUDE hard rules + snapshot script aborts) | `mojSubNavigation` |
| Hand-rolled JavaScript table sorting | Reinvents a working component; breaks snapshot consistency | `moj-sortable-table` (`aria-sort` + `data-module`) |
| Building HTML strings in route files | CLAUDE hard rule — routes handle data, templates handle HTML | Pass raw data objects; render in Nunjucks with the `.push()` row pattern |
| Nunjucks `merge`/`concat`/`slice`/`filter`/`map` array filters | Do not exist in Nunjucks — cause render errors | The `(arr.push(x), arr)` pattern (CLAUDE-REFERENCE) |
| `dwpKeyDetailsBar` | Retired component per DWP guidance | `mojIdentityBar` (already used in the POC) if an entity-context bar is needed |
| A second stat-card / card system | Inconsistency; cards are reserved for stat/summary only | Existing `v3-progress-card` / `v3-big-stat` SCSS |
| Sharing one `data-module` across `moj-multi-select` + `moj-sortable-table` | `createAll` exact-match means both silently fail to attach (CLAUDE hard rule) | Wrap the table in a separate `<div data-module="moj-multi-select">` |
| Upgrading `@dwp/dwp-frontend` to 4.x | 4.x assumes the GOV.UK rebrand colour API not in govuk-frontend 5.13.0 | Stay on DWP 3.4.0 |

## Component patterns by variant

**If the team-lead dashboard needs a visual auto-approved/flagged split:**
- Reuse `progress-dashboard-doughnut.njk` / `--charts.njk`
- Because charting is already custom-built and snapshotted — no new dependency, and it stays visually consistent with the CoC dashboard

**If the dashboard is purely numeric (counts only):**
- Use `v3-progress-card` / `v3-big-stat` cards for headline numbers + a `govukTable` per-process breakdown
- Because tables carry the "where the issues are" detail; cards carry the at-a-glance totals

**If the work queue stays under ~25 rows after slicing:**
- Skip pagination, keep `moj-sortable-table` only
- Because the project caps displayed items at 15–25 via `.slice()`; pagination only earns its place above that

**If only one bulk action exists (just "Assign to caseworker"):**
- Use a single `govukButton`, not `mojButtonMenu`
- Because a menu for one item is overhead

## Version compatibility

| Package A | Compatible with | Notes |
|-----------|-----------------|-------|
| govuk-frontend 5.13.0 | @dwp/dwp-frontend 3.4.0 | Compatible. 3.x is the *required* DWP line for this govuk-frontend; do not bump DWP to 4.x |
| govuk-frontend 5.13.0 | @ministryofjustice/frontend 8.0.1 | Compatible; MoJ JS components (sortable-table, multi-select, button-menu, filter) need their `data-module` and the MoJ JS bundle — already wired in this prototype |
| `mojTimeline` | n/a | Requires MoJ Nunjucks filters registered — already done (v2 uses `mojTimeline` in production templates) |
| `govukTaskList` | govuk-frontend 5.13 | Native macro in 5.13; the `@govuk-prototype-kit/task-list` 2.0.0 plugin is legacy — prefer the native macro to avoid divergence |

## Sources

- `node_modules/@ministryofjustice/frontend/moj/components/` (filesystem) — confirmed every MoJ component dir (sortable-table, filter, filter-toggle-button, multi-select, button-menu, sub-navigation, search, pagination, timeline, badge, identity-bar). HIGH confidence (direct inspection of installed package).
- `node_modules/@ministryofjustice/frontend/moj/components/tag/README.md` — confirmed `mojTag` is **archived** ("Badge (Archived)") and `macro.njk` is empty. HIGH.
- `node_modules/@dwp/dwp-frontend/components/` (filesystem) — confirmed timeline, side/horizontal-navigation, key-details-bar, quick-reference, uc cards. HIGH.
- `node_modules/govuk-frontend/dist/govuk/components/` + `task-list/macro-options.json` — confirmed `govukTaskList`, `govukTable`, `govukTag`, `govukPagination`, `govukNotificationBanner` and their options native in 5.13.0. HIGH.
- `package.json` + per-package `package.json` version reads — confirmed pinned versions (kit 13.19.1, govuk 5.13.0, moj 8.0.1, dwp 3.4.0). HIGH.
- Live usage counts via `grep` over `app/views/**/*.njk` — `govukTag` 439×, `govukTable` 99×, `govukTaskList` 1×, `mojTimeline`/`mojIdentityBar`/`mojNotificationBadge` present; established sortable+multi-select reference at `allocation/includes/submissions-tabs--allocation.njk`. HIGH.
- `app/routes/v3/org-single-view-poc.js` — confirmed the reusable signal engine (`buildSignals`), task-tag mapping (`taskTag`), deep-link builders (`buildDeepLinks`/`buildActionLinks`), and flash/session conventions. HIGH.
- `CLAUDE.md` / `CLAUDE-REFERENCE.md` — project hard rules (GOV.UK-first ordering, no unbundled macros, table-not-cards, tabs/snapshot rules, multi-select vs sortable `data-module` conflict, Nunjucks array-filter ban). HIGH.

---
*Component-selection research for: v4.0 Unified casework workflow (cross-process work queue, scheme-wide dashboard, exception/triage view, assignment actions)*
*Researched: 2026-06-15*
