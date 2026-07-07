# Phase 34: Auto-approval and exception review - Context

**Gathered:** 2026-07-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the **mocked auto-approval model defensible to the team lead (Admin user)** inside the isolated `cw-` casework module. Clean submissions (zero risk signals — the engine's `split.autoApprovable` set) are kept out of the caseworker queue; the team lead can browse an **auto-approved log** with the basis for each item, review a **spot-check sample**, **reverse** an item back into the queue, and see every orchestration event in an **audit trail**.

The phase delivers:
- **AUTO-01:** Clean (zero-signal) submissions are auto-approved and never enter the caseworker queue. The engine already computes this via `getSplit().autoApprovable`; the Phase 33 queue already shows only allocated flagged work, so auto-approved items are excluded by construction. This phase makes that exclusion *visible and defensible* (logged with a basis), rather than implicit.
- **AUTO-02:** An **auto-approved log** the team lead reaches by **drilling down from the dashboard's auto-approved count** (mirroring the existing flagged drill-down), listing each auto-approved item with a **short basis reason plus an expandable per-process-checks breakdown**.
- **AUTO-03:** A **fixed, deterministic spot-check sample (~5 items)** surfaced for the team lead, where each sampled item can be **confirmed** (spot-check done, clears it) **or reversed** into the queue.
- **AUTO-04:** A **reversal path** that pulls an auto-approved item **into the unallocated pool** as a needs-review case carrying a **distinct "pulled back by team lead" marker and a default amber severity**, from where the team lead assigns it via the existing Phase 32 allocation flow.
- **AUTO-05:** An **orchestration audit trail** — a **global audit page listing all events (flag, auto-approve, assign, claim, action, reverse), filterable, with the same events also traceable per item** — **seeded with historical events** and appending live ones.

**Requirements:** AUTO-01, AUTO-02, AUTO-03, AUTO-04, AUTO-05.

**In scope:** the auto-approved log (drill-down from the dashboard count); short-reason + expandable per-process basis; a fixed ~5-item deterministic spot-check sample with confirm/reverse per item; the reversal path into the unallocated pool with a distinct marker + default amber severity; the global orchestration audit page + per-item event view, seeded + live; new `cw-` session keys for the auto-approved/spot-check/audit state.

**Out of scope:** real auto-approval / analysis logic (deterministic mock — zero signals = auto-approved, project-wide constraint); calibration/drift monitoring of the auto-approval rate (MON-F1, deferred); cross-team / cross-nation orchestration and devolved personas (ORCH-F1, deferred); the Phase 35 end-to-end deep-link round-trip; any change to CoC main, CoC allocation, per-process allocation tools, or the per-process review journeys (reuse/link only); rebuilding the Phase 31 dashboard or the Phase 32 allocation flow (extend/reuse only).

</domain>

<decisions>
## Implementation Decisions

### Auto-approved log — access & shape (AUTO-01, AUTO-02)
- **D-01:** The team lead reaches the auto-approved log by **drilling down from the auto-approved count in the dashboard's auto-approved/flagged split** (DASH-02). This mirrors the existing flagged drill-down (`cases.njk` `?split=flagged` reading the engine's `c.flagged`) — the auto-approved list is the complementary `!c.flagged` / `split.autoApprovable` set. No new top-level nav concept.
- **D-02:** Each log row shows a **short basis reason (bracketed placeholder, e.g. `[No risk signals]`) PLUS a Details expander** listing the **per-process checks that passed**. Defensible evidence without cluttering the list. Exact wording is content-designer's (never-invent-copy).
- **D-03:** The log is a **team-lead (Admin user) surface**, consistent with the Phase 31/32 team-lead journey. It reads the engine's auto-approvable set — it does not re-run or mock new analysis.

### Spot-check sample (AUTO-03)
- **D-04:** The sample is a **fixed, deterministic ~5-item slice** off the auto-approvable list (stable across a demo session; not a live percentage). Analysis is mocked, so a predictable sample is preferred for user research.
- **D-05:** Each sampled item is **actionable: Confirm or Reverse**. **Confirm** marks the item spot-checked (records an outcome, clears it from the outstanding sample). **Reverse** reuses the **AUTO-04 reversal path** — tying the two requirements together. A confirmed item records a spot-check event in the audit trail (AUTO-05).
- **D-06:** Where the sample lives (a section within the auto-approved log vs a distinct spot-check view) is **Claude's discretion** — the *model* (fixed ~5, confirm/reverse per item, records outcome) is locked; the placement is not.

### Reversal path (AUTO-04)
- **D-07:** A reversed item lands in the **unallocated pool as a needs-review case** — it does NOT get assigned to a caseworker in one step. The team lead then allocates it via the **existing Phase 32 assign flow**. This keeps **allocation as the single gate** (consistent with Phase 32/33 "allocation is the gate").
- **D-08:** A reversed item carries a **distinct "pulled back by team lead" marker/reason and a default amber severity** (a synthetic signal), so it (a) orders sensibly in the Phase 33 severity-first queue, (b) shows a task-type, and (c) is **visibly distinguishable from engine-flagged cases**. It must NOT appear untagged (Phase 33 sorts by severity — an untagged item reads as incomplete).
- **D-09:** Reversal is a team-lead action; the reversed item's presence in the pool + subsequent allocation + the caseworker seeing it in their queue is the demoable path. The item leaves the auto-approved log once reversed.

### Orchestration audit trail (AUTO-05)
- **D-10:** A **global orchestration audit page** lists **all events, filterable**, and the **same events are also traceable per item** (both, not one or the other). Event types: **flag, auto-approve, assign, claim, action, reverse** (claim/action may be partly stubbed consistent with Phase 33/35 — record what exists).
- **D-11:** The audit trail is **seeded with historical events** so it opens populated in a demo/research session, and **appends live events** as the team lead acts (flag/auto-approve seeded; assign/reverse/spot-check appended live). Reuse the read-then-append pattern within `cw-` session state.
- **D-12:** The audit surface is a **`cw-`-isolated build**. The CoC `activity-log.njk` (exploration folder) is a **visual/structural reference only** — do NOT import it; the `cw-` module owns its own audit view and data. New audit state lives in a `cw-`-prefixed `SESSION_KEYS` entry.

### Claude's Discretion
- **Spot-check placement** (in-log section vs standalone view) — D-06.
- **Route/view names and session-key names** — suggest a `cw-` audit-events key and an auto-approved-log route drilling off the dashboard; extend `casework.js` with an auto-approved-log builder mirroring `getCasesData`/`getDashboardData`, and an audit builder. All new keys in `SESSION_KEYS` (single source of truth).
- **Exact basis / audit / banner copy and the per-process check labels** — structure only; wording to the content designer (never-invent-copy).
- **Seed volume/shape of historical audit events** — enough to look credible; deterministic.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` § "Phase 34: Auto-approval and exception review" — goal + 5 success criteria.
- `.planning/REQUIREMENTS.md` — AUTO-01..AUTO-05; MON-F1 (calibration/drift, deferred); ORCH-F1 (cross-team/nation, deferred); DASH-02 (dashboard already shows the auto-approved vs flagged split); the "all analysis / auto-approval is mocked" out-of-scope row.
- `.planning/PROJECT.md` — v4.0 milestone; isolated `cw-` orchestration layer; deep-links out only.

### The engine + data/session model this phase extends (most important)
- `app/lib/casework-engine.js` — `getSplit()` (returns `{ flagged, autoApprovable, counts }`; `autoApprovable` = zero-signal cases — THE auto-approved set for AUTO-01/02/03); `buildAllCases()`, the case shape, severity model. No new analysis — reuse this split.
- `app/routes/v3/casework.js` — **THE file to extend.** `SESSION_KEYS` (add the audit-events + auto-approved/spot-check keys here); `getDashboardData(req)` (already computes `autoCount`/`flaggedCount`/`totalCount` from `getSplit` — the drill-down origin); `getCasesData(req)` (the closest analog for an auto-approved-log builder — mirror it filtering to `!c.flagged`); `seedCaseworkerAssignments()` (how the pool/assignments are seeded — the reversal writes into this); `PROCESS_META`/`processLabelFor()`; the `cw-` session-flash read-then-delete idiom; `registerCaseworkRoutes()`.
- `app/lib/casework-allocation.js` — the Phase 32 assign/reassign/unassign pure functions + `filterKnownKeys` whitelist idiom (the reversal path routes a pulled item into the pool, then reuses this assign flow; whitelist any `?item=`/`?case=` input).
- `app/lib/casework-queue.js` — Phase 33 queue builder; a reversed item must slot into the severity-first queue with its amber marker + a task-type (`taskLabelFor`) once allocated.

### Existing surfaces to mirror / reference
- `app/views/v3/caseworking/casework/dashboard.njk` + `dashboard--charts.njk` — the team-lead dashboard showing the auto-approved/flagged split (DASH-02); the drill-down origin for the log.
- `app/views/v3/caseworking/casework/cases.njk` — the flagged drill-down list (`?split=flagged`) + flash-banner block + `?process=` filter; the analog for the auto-approved log list.
- `app/views/v3/certificates-of-compliance/exploration/includes/activity-log.njk` — **visual/structural reference ONLY** for the audit-trail layout (do NOT import — `cw-` isolation).

### Prior-phase context (locked decisions to honour)
- `.planning/phases/33-cross-process-caseworker-work-queue/33-CONTEXT.md` — severity-first queue, task-type per process, `cw-actioned-cases`/flash pattern; a reversed item must be queue-compatible.
- `.planning/phases/32-allocation/32-CONTEXT.md` — the `cw-caseworker-assignments` map + assign/reassign/unassign flow the reversal reuses; allocation-is-the-gate.
- `.planning/phases/31-team-lead-dashboard/31-CONTEXT.md` — allocation state ≠ review status ≠ process (keep audit/severity/assignee distinct); the auto-approved/flagged split panel; mock caseworkers.
- `.planning/phases/30-risk-flagging-pipeline-at-scheme-scale/30-CONTEXT.md` — case key format, the flag/signal contract, `cw-` isolation.

### Conventions
- `CLAUDE.md` — routes-vs-templates separation (never build HTML in routes); version-prefixed redirects; checkbox `_unchecked` filter; GOV.UK component-first; `govukNotificationBanner` for flash; `govukDetails` for the per-process expander; always a table caption; `.slice()` 15–25 rows; NEVER invent user-facing copy (bracketed placeholders).
- `CLAUDE-REFERENCE.md` — `govukTable`/`govukDetails`/`govukNotificationBanner` usage; session flash pattern; `.app-empty-state`; MoJ sortable-table pattern; building rows dynamically (no Nunjucks array filters).
- `CLAUDE-AGENTS.md` — quality-agent triggers (design-reviewer + content-designer on `.njk`; route-checker on routes; persona-journey-tracer on `currentUser`/allocation branching).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`getSplit().autoApprovable`** (`casework-engine.js`) — the zero-signal set; THE data source for the auto-approved log + spot-check sample. No new analysis needed.
- **`getDashboardData(req)`** — already exposes `autoCount`/`flaggedCount`/`totalCount`; the auto-approved drill-down originates from this count.
- **`getCasesData(req)`** — the closest analog for an auto-approved-log builder (mirror it filtered to `!c.flagged`).
- **`casework-allocation.js` assign flow + `filterKnownKeys`** — the reversal routes a pulled item into the pool, then reuses assign; whitelist inputs.
- **`cw-` session-flash read-then-delete** — reuse for reversal / spot-check confirmation banners.
- **`activity-log.njk`** (CoC exploration) — visual reference for the audit layout only (not imported).

### Established Patterns
- **`cw-` isolation is the boundary** — all new session keys in `SESSION_KEYS`; `casework-engine` (+ the `cw-` libs) the only requires; no CoC imports.
- **Allocation is the gate** — reversal lands in the pool, not straight onto a caseworker (D-07).
- **Allocation state ≠ review status ≠ process ≠ audit** — keep them in separate columns/surfaces (Phase 31 D-02).
- **Routes build plain data objects; templates render all HTML.**
- **Deterministic mocks** — fixed sample, seeded audit history; no randomness (stable demos).

### Integration Points
- `app/routes/v3/casework.js` → auto-approved-log builder + route (drill-down target), spot-check sample builder, reversal handler (writes a pulled item into the pool/needs-review set with amber marker), audit-event recorder + audit page builder; new `cw-` session keys.
- Dashboard auto-approved count → links to the new auto-approved log.
- Reversal → Phase 32 `cw-caseworker-assignments` + Phase 33 queue (reversed item appears once allocated).
- Audit trail → records events emitted by flag (seeded), auto-approve (seeded), assign (Phase 32), claim/action (Phase 33/35), reverse + spot-check (this phase).

</code_context>

<specifics>
## Specific Ideas

- **Defensibility is the theme** — every auto-approval must be *explainable* (basis + per-process checks) and *auditable* (event trail), and *reversible* (pull back into the queue). That is what makes the mocked auto-approval model credible in user research.
- **Reuse over rebuild** — drill-down mirrors the flagged one; reversal reuses the Phase 32 assign flow; the reversed item slots into the Phase 33 queue. This phase adds the log, the sample, the reversal marker, and the audit surface — not new analysis or a new allocation model.
- **Seeded + deterministic** — fixed ~5 spot-check sample; seeded historical audit events. Stable, predictable demos.

</specifics>

<deferred>
## Deferred Ideas

- **Calibration / drift monitoring of the auto-approval rate (MON-F1)** — tracking whether the auto-approve rate is drifting; a future monitoring increment, not this phase.
- **Cross-team / cross-nation orchestration + devolved personas (ORCH-F1)** — out; single-nation prototype.
- **Real auto-approval / analysis logic** — permanently mocked for this design concept (project-wide constraint).
- **The Phase 35 end-to-end deep-link round-trip** — recording claim/action on return; Phase 33 mocks it, Phase 35 wires it. Phase 34 records the events it can and leaves claim/action consistent with Phase 33's stub.

### Reviewed Todos (not folded)
The `todo.match-phase` matcher surfaced 18 todos matching on "ui"/"task"/"view"/"priority" keywords (sitemap page, org-submissions task grouping, certificate table pagination, MoJ sortable-table pattern, stakeholder commenting, org-level allocation model, etc.). All are feature-level items for existing CoC / v1 / PRN tools — keyword false-positives, the same pattern as Phases 29–33. None folded. The MoJ sortable-table todo is thematically adjacent (the log/audit lists may use it) but remains a separate general-purpose item, not phase scope.

</deferred>

---

*Phase: 34-auto-approval-and-exception-review*
*Context gathered: 2026-07-07*
