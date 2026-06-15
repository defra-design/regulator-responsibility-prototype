# Project Research Summary

**Project:** pEPR Regulator Case Management Prototype — v4.0 Unified casework workflow
**Domain:** GOV.UK Prototype Kit — isolated orchestration layer above an existing pEPR regulator casework prototype
**Researched:** 2026-06-15
**Confidence:** HIGH

## Executive Summary

v4.0 is an integration milestone, not an analysis milestone. The org single view POC already ships a production-quality signal engine (±20% YoY variance with 10-tonne absolute floor, PRN pace tiers, file-check errors, late/missing, resubmission). v4.0 runs that engine at scheme scale across all four processes (packaging data, registration, approved/delegated person, certificate of compliance), routes the output to a team-lead dashboard and a cross-process caseworker work queue, and auto-approves submissions where no signals fire — keeping only what needs human attention in the queue. No new analysis, no new stack, no new design-system components: every surface maps to already-installed GOV.UK, MoJ, and DWP components or existing project patterns.

The recommended approach is a fourth isolated module — mirroring org-single-view-poc, auto-accept-coc, and the per-process allocation tools — built in strict isolation: own route file (`routes/v3/casework.js`), own views folder (`views/v3/casework/`), own mock data (`data/casework-poc.json`), own `cw-*` session prefix. The one genuinely new abstraction is the unified cross-process case record keyed by `<process>-<orgId>-<period>` (not `orgId` alone, because one org has cases across all four processes), housed in a new pure-function `lib/casework.js`. Signal logic is copied from the POC rather than shared, preserving POC isolation. All case detail is handled by deep-linking out to the existing org single view and per-process review journeys — neither rebuilt nor wrapped.

The dominant risk is not engineering, it is trust. Auto-approval done wrong produces two failure modes: stakeholders conclude the prototype has a working decision engine when it does not (overclaiming), or caseworkers defer to the system and stop scrutinising flagged work (automation bias / rubber-stamping). Mitigations: frame auto-approval as routing, not correctness; show every auto-approval basis in a browsable log; make spot-check sampling first-class, not an afterthought; show the clean/flagged split with a denominator always; never allow bulk-decision on flagged cases. A secondary risk is breaking already-validated CoC main and allocation deliverables through session-key collision or route shadowing — strict namespace discipline (`cw-*` prefix, `/v3/casework/` path prefix) prevents this and must be locked in before any feature work begins.

---

## Key Findings

### Recommended Stack

The stack is fixed. This was a component-selection study, not a stack study. All components were verified against `node_modules` at their pinned versions: govuk-prototype-kit 13.19.1, govuk-frontend 5.13.0, @ministryofjustice/frontend 8.0.1, @dwp/dwp-frontend 3.4.0. Do not upgrade @dwp/dwp-frontend to 4.x — it requires the GOV.UK rebrand colour API not present in govuk-frontend 5.13.0.

**Component selections by surface:**

- **Cross-process work queue:** `govukTable` + `moj-sortable-table` + `govukTag` + `mojFilter` — a table not a task list. The queue is dense, multi-column, multi-org, and sortable. `govukTaskList` is only appropriate for a short single-entity checklist (the codebase has 439 `govukTag` uses, 99 `govukTable` uses, and 1 `govukTaskList` use — match that pattern).
- **Team-lead dashboard stat panels:** Existing `v3-progress-card` / `v3-big-stat` custom SCSS — the only genuine Design System gap (no `govukStatCard` macro exists); reuse the existing SCSS, do not invent a second card system.
- **Dashboard visual variant (if needed):** Existing `progress-dashboard-doughnut.njk` — already built and snapshotted for the CoC dashboard; no new charting dependency.
- **Dashboard / triage section navigation:** `mojSubNavigation` — never `govukTabs` (cannot hold HTML in labels; drops inactive panels in snapshots; both are CLAUDE.md hard rules).
- **Exception / triage view:** `mojSubNavigation` tabs over two `govukTable`s — mirrors the auto-accept folder pattern already in the codebase.
- **Audit log / activity trail:** `mojTimeline` — already wired in v2; do not use `dwpTimeline` unless deliberately mirroring a DWP-researched pattern.
- **Assignment actions:** `moj-multi-select` + `govukRadios` for assignee selection. Hard rule: `moj-multi-select` and `moj-sortable-table` cannot share one `data-module` attribute — wrap the table in a separate `<div data-module="moj-multi-select">`. Working reference: `allocation/includes/submissions-tabs--allocation.njk`. The broken `allocation/assign.njk` pattern must not be copied.
- **Bulk action:** `govukButton` if one action; `mojButtonMenu` if more than one.
- **Flash banners:** `govukNotificationBanner` via the existing `setFlash`/`takeFlash` session pattern from the POC.
- **Avoid:** `mojTag` (archived in MoJ Frontend 8, macro is empty — use `govukTag`); `govukTabs`; any new npm dependency; `dwpKeyDetailsBar` (retired).

### Expected Features

**Must have (table stakes — the demo spine):**
- Cross-process work queue — one priority-ordered list, task-typed, my-work / pool split
- Open case = org single view + deep link to existing per-process review journey (reuse, do not rebuild)
- Risk-flag pipeline — existing signal engine at scheme scale, plain-language reason per flag
- Auto-approve / flag triage with visible split — "X clean, auto-approved · Y flagged, needs you" on both surfaces
- Auto-approved log, openable, with per-item basis — auditability is non-negotiable in a regulatory tool
- Scheme-wide team-lead dashboard — volume + at-risk by process, nearing-breach list, allocate / reassign / auto-distribute
- Orchestration audit trail — flag / auto-approve / assign / claim / action events logged

**Should have (differentiators — add once the spine tests well):**
- Spot-check sampling of auto-approved items — the trust mechanism that makes auto-approval defensible; test appetite first
- "Start next" pull button alongside pick — prevents cherry-picking; enforces priority order
- Workload-balance signal — per-caseworker open/flagged count to aid allocation
- Confidence tiers beyond clean / flagged (normal vs priority review) — only if users want gradations
- Role-based saved views and richer queue filters
- Bulk-assign a flagged tranche — near-deadline allocation lever

**Defer (record, do not build):**
- Calibration / drift monitoring of the auto-approval rate
- PRN-market-shortage monitoring as a live flag signal
- Cross-team / cross-nation orchestration (devolved personas deliberately not mirrored)
- Appeals / resubmission-chain handling in the queue

**Anti-features (explicitly excluded):**
- Auto-reject / auto-decline of any submission
- Confirm-each-clean-one step (recreates rubber-stamping)
- "Approve all flagged" / one-click clear-the-queue
- Opaque single risk score with no reasons
- Hiding auto-approved cases entirely with no log
- Manual priority override by team leads
- Real-time updating dashboard / push notifications
- Per-caseworker performance scoreboard

### Architecture Approach

v4.0 is a fourth isolated "casework" module following the exact pattern already used three times in v3. One new route file registered in `routes/v3/index.js` (one line), one views folder sibling to `org-single-view-poc/`, one isolated JSON mock, one `cw-*` session-key prefix. The only genuinely new code is `lib/casework.js` (pure functions) over `data/casework-poc.json`. Signal logic is copied from the POC — deliberate duplication is the project's established trade-off (correctness/isolation over DRY). The module reads `lib/coc-utils.js` and `data/team-config.json` read-only. All case detail is handled by deep-linking out; nothing writes into `certificates-of-compliance/main`, `/allocation`, or the per-process allocation tools.

**Major components:**
1. `routes/v3/casework.js` — GET/POST handlers, persona application, session plumbing; mirrors `org-single-view-poc.js` structure
2. `lib/casework.js` — pure normalisation and flagging: four heterogeneous process records → one unified case shape keyed by `<process>-<orgId>-<period>`
3. `lib/casework-signals.js` (optional) — scheme-scale signal logic copied from the POC's `buildSignals` / `buildCompareRows` / `buildPrnRows`
4. `data/casework-poc.json` — isolated scheme-wide mock with fixed demo date, four processes, signal-triggering fields
5. `views/v3/casework/` — team-lead dashboard, caseworker queue, auto-approved log, allocate picker, shared row partial, audit trail, flash banner
6. Org single view POC — case-detail surface reached by deep link; unchanged
7. Per-process review pages — decision surfaces reached by deep link; unchanged

**Session key scheme:**
```
cw-assignments   { '<caseId>': '<caseworkerId>' }
cw-decisions     { '<caseId>': { decision, by, on } }
cw-audit         { '<caseId>': [ { ts, actor, event } ] }
cw-auto-seen     caseIds spot-checked by team lead
cw-flash         one-shot success banner
cw-errors        one-shot validation errors
```

### Critical Pitfalls

1. **Overclaiming auto-approval** — the mocked split looks like a working decision engine; stakeholders ask "how accurate is it?" instead of "is this the right model?". Frame auto-approval as routing (kept out of the queue, not certified correct); show per-item basis in the auto-approved log; frame ±20% threshold as provisional in framing copy and code comments.

2. **Auto-approval with no audit trail** — auto-approved items need a logged event (`action, submissionRef, process, basis[], timestamp, system: true`) just as human decisions do; the auto-approved log reads from this event record; include a reversal path so a spot-check finding can pull an item back into the queue.

3. **Automation bias / lost situational awareness** — exception-only views hide the denominator; caseworkers learn to defer to the system and under-scrutinise flagged work. Always show the clean/flagged split with the total; keep spot-check first-class; open cases into the full org single view (not a stripped review form) to restore context.

4. **Mixing allocation state with review status** — this project already built and removed a team-overview panel that conflated these two. Two separate columns on every list and table (assignee / review status); two separate session structures; "unallocated" count must be derivable without filtering on review stage.

5. **Isolation failure** — Prototype Kit auto-serves `.njk` files; Express matches the first registered route; a filename clash or missing namespace segment silently overwrites validated deliverables. Every new path carries `/v3/casework/`; all new templates live in their own folder; no `{% include %}` from `main/` or `allocation/`; grep new route files for `coc-`, `mvp-coc-`, `m3-`, `mr3-`, `v2-allocations` — expect zero matches except deep-link URLs.

6. **Session-state leakage** — all five existing namespaces share one `req.session.data` object. Declare `cw-*` constants before writing any handler; never read or write an existing key from the new area.

7. **Risk flags that erode trust** — carry the existing engine's absolute-change floor and severity tiers through to scheme scale; flag reasons must travel with the flag into the dashboard and queue, not only the deep case page; de-duplicate per org so one producer's related signals collapse to one case item.

---

## Implications for Roadmap

The dependency order is firm: isolation → signal engine at scale → dashboard → assignment → queue → auto-approval / audit → end-to-end wiring. No phase can sensibly start before the one before it is standing. Phases 1 and 2 are prerequisite infrastructure with no UI; they unblock everything. Phases 3–5 build demoable surfaces in audience order (lead first, then caseworker, then the trust mechanisms). Phase 6 wires it together.

### Phase 1: Scaffold and isolation

**Rationale:** Locks the namespace, folder structure, route registration, session-key constants, and persona plumbing before any feature work. Prevents isolation failure and session leakage from being retro-fitted — the most expensive pitfalls to fix mid-build.
**Delivers:** `routes/v3/casework.js` with `registerCaseworkRoutes` registered in `index.js`; `views/v3/casework/` with `README.md`; `cw-*` session constants; persona handling (team-lead / caseworker); working `?view=` switch rendering empty stubs. Existing tools verified still working after registration.
**Avoids:** Pitfalls 5 (coupling to main/allocation), 6 (session leakage).

### Phase 2: Risk-flagging pipeline at scheme scale

**Rationale:** `lib/casework.js` and `data/casework-poc.json` are pure data + logic with no views — the foundation every downstream surface reads from. Defining the unified case shape and auto/flagged split here means all later phases consume one consistent source of truth.
**Delivers:** `data/casework-poc.json` (scheme-wide mock, 4 processes, fixed demo date); `lib/casework.js` (`buildCases`, `priority`, `splitAutoVsFlagged`, `buildAuditLog`); `lib/casework-signals.js` (copied signal logic: ±20% + 10t floor, PRN pace, file-check, late/missing, resubmission); auto/flagged split computable on demand.
**Avoids:** Pitfalls 7 (noisy flags), 8 (threshold presented as policy).
**Research flag:** Cross-process case shape in `casework-poc.json` is a new abstraction — confirm field availability across `submissions.json`, `certificates.json`, and `org-single-view-poc.json` before building views.

### Phase 3: Team-lead dashboard

**Rationale:** The team lead is the first human actor in the flow. Building the dashboard before the queue means allocation actions have a home before the caseworker queue exists. The dashboard also validates the Phase 2 signal-engine output.
**Delivers:** `team-lead-dashboard.njk` — `v3-progress-card` / `v3-big-stat` headline stats by process; auto-approved vs flagged split with denominator; nearing-breach "do-this-next" list; `govukTable` per-process breakdown with drill-down links; `mojSubNavigation` between dashboard sections.
**Avoids:** Pitfalls 3 (lost situational awareness), 12 (vanity metrics), 13 (drill-down dead-ends).
**Open question:** Dashboard visual variant — doughnut/chart (`progress-dashboard-doughnut.njk`) vs numeric cards + per-process table. Confirm before Phase 3 requirements are written.

### Phase 4: Allocation (assignment from dashboard)

**Rationale:** Directly after the dashboard so the allocation flow has a real source. Reuses the MoJ multi-select pattern; the main new element is `cw-assignments` keyed by `caseId` not `orgId`.
**Delivers:** `allocate-picker.njk` — `moj-multi-select` in its own wrapper `<div>`; caseworker picker (`govukRadios`); POST writing `cw-assignments` + appending to `cw-audit`; `govukNotificationBanner` confirmation via `cw-flash`.
**Avoids:** Architecture Anti-Pattern 1 (keying by `orgId`), Pitfall 4 (allocation vs review status merged), MoJ `data-module` conflict.

### Phase 5: Cross-process caseworker work queue

**Rationale:** Depends on allocation (Phase 4) to distinguish "mine" from "pool" and on the flagging pipeline (Phase 2) for priority and flag reasons. Building it fifth means it has real data to render and a working allocation system behind it.
**Delivers:** `caseworker-queue.njk` — one priority-ordered `govukTable` + `moj-sortable-table`; process `govukTag` + task-type tag per row; separate assignee and review-status columns; "Open case" deep-link; "Start next" pull button; `mojFilter` panel; empty / just-actioned states; all panels in the DOM (snapshot rule).
**Avoids:** Pitfalls 4 (mixed columns), 9 (priority mismatch), 10 (task-type confusion), 11 (cherry-picking), 14 (queue staleness), 15 (context stripping).
**Open question:** "Start next" as primary CTA vs pick-any-item as default — affects queue design.

### Phase 6: Auto-approval / exception review with audit log

**Rationale:** The trust layer that makes the whole model defensible. Depends on the dashboard (Phase 3) for a home and the case model (Phase 2) for the logged-event shape.
**Delivers:** `auto-approved-log.njk` — `govukTable` + `moj-sortable-table` of auto-approved items; per-item basis; `govukTag` inline; spot-check action; `mojTimeline` audit trail per case; reversal path (pull back to queue, logged as a reversal event).
**Avoids:** Pitfalls 1 (overclaiming), 2 (no audit trail), 3 (automation bias).
**Open question:** Spot-check model — system-surfaced random sample vs team-lead-triggered "mark for check" vs simply trusting the log. Confirm appetite before Phase 6 is detailed.

### Phase 7: End-to-end wiring

**Rationale:** Final integration. Confirms the full journey walks, flash banners resolve, PRG redirects carry the version prefix, completed work leaves the queue on return from a deep-linked decision, and dashboard drill-downs land on correctly filtered queue views.
**Delivers:** End-to-end journey verified (risk → flag → team lead → allocate → queue → open case → org single view → review journey → action → return); `README.md`; all drill-down links tested; `audit-trail.njk` populated across the full event sequence.
**Avoids:** Pitfalls 13 (drill-down dead-ends), 14 (queue staleness), 15 (context stripping).

### Phase Ordering Rationale

- Phase 1 must be first — namespace and isolation locked before any handler written.
- Phase 2 must precede Phases 3–6 — unified case shape and split are the shared source of truth.
- Phase 3 (dashboard) before Phase 4 (allocation) — allocation needs a surface to live on; dashboard validates Phase 2 output.
- Phase 4 (allocation) before Phase 5 (queue) — queue's my-work/pool distinction depends on the assignment bag.
- Phase 5 (queue) before Phase 6 (auto-log) — reversal path needs the queue as a target.
- Phase 7 always last — end-to-end verification requires all surfaces.

### Research Flags

Phases needing closer attention during planning:

- **Phase 2 (risk-flagging pipeline):** Cross-process case shape in `casework-poc.json` is a new abstraction — confirm `caseId` keying and field availability across all four process data sources before building views.
- **Phase 3 (team-lead dashboard):** Visual variant (chart vs numeric) is an open design question; needs a decision before Phase 3 requirements are written.
- **Phase 6 (auto-approval / exception review):** Spot-check model (system-surfaced sample vs team-lead-triggered vs log-only) is an open question; confirm research appetite before Phase 6 is planned.

Phases with standard patterns (lower planning overhead):

- **Phase 1 (scaffold):** Directly mirrors three existing isolated modules; pattern is well understood.
- **Phase 4 (allocation):** Directly reuses the MoJ multi-select pattern; the only new element is `caseId` keying.
- **Phase 5 (queue):** Table + sortable + filter is the project's most-used listing pattern; main design work is the column model and empty states.
- **Phase 7 (wiring):** Integration and verification, not new components.

### Open Questions for Requirements

1. **Dashboard visual variant** — doughnut/chart split vs numeric cards + per-process table. Two valid options with different information densities; affects Phase 3 scope.
2. **At-risk thresholds as a visible / tunable control** — keep ±20% as a code constant or expose it as a labelled provisional value in the UI? The second is more honest about provisionality but adds a UI element.
3. **Spot-check model** — system-surfaced random sample / team-lead-triggered "mark for check" / simply trust the log. Affects Phase 6 scope significantly.
4. **Exact shape of the unified case record** — which fields are needed from each of the four processes for the queue row; confirm against `submissions.json`, `certificates.json`, `org-single-view-poc.json` before Phase 3/5 views.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack / component selection | HIGH | All components verified in `node_modules`; all selections grounded in existing live usage counts in the codebase |
| Features (table stakes) | HIGH | Directly grounded in validated project decisions and the existing casework research base |
| Features (differentiators) | MEDIUM | Well-supported by external literature but new to this project; spot-check and confidence tiers need appetite confirmation |
| Architecture | HIGH (isolation / reuse) / MEDIUM (cross-process case shape) | Isolation pattern mirrors three existing modules verbatim; unified `caseId` shape is new and will firm up during mock authoring |
| Pitfalls | HIGH | Grounded in this project's own prior lessons (allocation-vs-status panel removed; session-pollution history; route-shadowing experience); corroborated by automation-bias literature |

**Overall confidence:** HIGH for the build approach; MEDIUM for the two open design questions (dashboard variant, spot-check model) which require a requirements decision before their phases are planned in detail.

### Gaps to Address

- **Cross-process case shape:** Confirm field availability across `submissions.json`, `certificates.json`, and `org-single-view-poc.json` during Phase 2 before building views in Phase 3.
- **Dashboard visual variant:** Open design question affecting Phase 3 scope; needs a team decision before Phase 3 requirements are written.
- **Spot-check model:** Open design question affecting Phase 6 scope; roadmap should flag it as a decision point before Phase 6 is planned.
- **Content for new pages:** All new surfaces use bracketed placeholder tokens; a content-designer pass is needed before any user-research sessions.

---

## Sources

### Primary (HIGH confidence)

- `app/routes/v3/org-single-view-poc.js` — signal engine (`buildSignals`, `buildCompareRows`, `buildPrnRows`), deep-link builders, session plumbing, task-type mapping; the core reuse target
- `app/lib/coc-utils.js` — pure functions (`isAutoAcceptCandidate`, `getObligationStatus`, etc.); verified safe to add a fifth consumer
- `app/routes/v3/allocation.js` — isolated module pattern, persona application, deliberate-duplication precedent
- `app/data/team-config.json` — confirmed `compliance-schemes` team: 1 team-lead + 10 caseworkers
- `node_modules/@ministryofjustice/frontend/moj/components/` — all MoJ component dirs confirmed; `mojTag` confirmed archived
- `node_modules/govuk-frontend/dist/govuk/components/` — all GOV.UK macros confirmed native in 5.13.0
- `app/docs/caseworking/research/caseworking-patterns-across-govuk-design-systems.html` — GOV.UK/MoJ casework component patterns
- `app/docs/caseworking/research/caseworking-patterns-industry-best-practice.html` — enterprise patterns; names orchestration gaps v4.0 fills
- `app/docs/caseworking/research/data-comparison-compliance-evidence-base.html` — ±20% threshold is provisional; audit trail not optional for enforcement evidence
- `.planning/PROJECT.md` — v4.0 scope, validated decisions, Out of Scope

### Secondary (MEDIUM confidence)

- Automation bias / rubber-stamping literature — Wikipedia "Automation bias"; MIT Sloan "AI Explainability: avoid rubber-stamping"; arXiv "Flaws of Policies Requiring Human Oversight of Government Algorithms"
- STP / confidence-scoring practice — runpulse.com; box.com Extract confidence scores — informs confidence-tiered triage model
- Team-lead operational dashboard patterns — geckoboard.com ITSM SLA/backlog; cobbai.com — informs nearing-breach list
- Pull queue / cherry-picking literature — getnave.com; less.works queueing theory — informs "Start next" design

---
*Research completed: 2026-06-15*
*Ready for roadmap: yes*
