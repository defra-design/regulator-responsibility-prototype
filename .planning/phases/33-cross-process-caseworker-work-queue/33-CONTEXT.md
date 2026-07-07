# Phase 33: Cross-process caseworker work queue - Context

**Gathered:** 2026-07-07
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the **caseworker's single work queue** — one priority-ordered list spanning all four processes (packaging data, registration, approved/delegated person, certificate of compliance) — inside the isolated `cw-` casework module, rendered for the `caseworker` persona (`cs-cw-01` Sarah Sheridan).

The phase delivers:
- A real caseworker queue view replacing the bare `caseworker.njk` stub, listing **only the cases allocated to the current caseworker** (read from `cw-caseworker-assignments`), ordered **severity-first** (red → amber, ties by process order).
- Each row shows the org, the **process** and a **task-type label** (a review action per process), the severity tag (kept separate from allocation state), and an **Open** link.
- **Process filter + MoJ sortable columns** for the caseworker to re-sort/filter (QUEUE-05).
- **Empty state** ("no cases assigned to you") and **just-actioned state** (actioned case drops out of the queue + success banner).
- Opening a case lands on the org single view (existing `openHref` → `producer-view/version-2?org=`), with a per-process review-journey deep link as a follow-on (reuse, not rebuild).

**Requirements:** QUEUE-01, QUEUE-02, QUEUE-03, QUEUE-04, QUEUE-05, QUEUE-06.

**In scope:** the allocated-only caseworker queue view; severity-first ordering; process filter + sortable columns; task-type labelling per process; process/severity/assignee columns kept distinct; open-into-org-single-view link (reuse existing `openHref`); empty state; just-actioned drop-out + flash banner (queue *excludes* an "actioned" set and renders the banner).

**Out of scope:** a pool / unallocated-work view in the caseworker journey (there is none — the queue is the allocated set only); claim-from-pool / self-assignment / "start next" pull (QUEUE-F1, deferred); the actual deep-link round-trip that *records* a case as actioned on return — that is Phase 35 E2E wiring (E2E-01/E2E-02); auto-approval log/spot-check/reversal (Phase 34); building or modifying any per-process review journey (reuse only); any change to CoC main, CoC allocation, or per-process allocation tools (E2E-03).

</domain>

<decisions>
## Implementation Decisions

### Queue structure — allocated work only (QUEUE-01, QUEUE-03)
- **D-01:** The caseworker queue shows **only the cases allocated to the current caseworker** — read from `cw-caseworker-assignments`, filtered to `caseworkerId === currentUser.id` (`cs-cw-01`). There is **no pool section** anywhere in the caseworker journey.
- **D-02:** **Claiming / self-assignment is off the table** — a caseworker cannot pull from a pool because they never see one. Allocation is the gate (consistent with the Phase 32 / basic-user "allocation is the gate" decision). "Start next" pull stays deferred (QUEUE-F1).
- **D-03:** **QUEUE-03 is satisfied by omission** — the caseworker only ever sees their own work, so there is nothing to distinguish it *from* on this page. The pool / unallocated cases live on the team-lead dashboard and cases list, not here.

### Priority ordering (QUEUE-01)
- **D-04:** Default order is **severity-first** — red (Investigate) cases above amber (Check) — using the `severity` field the engine already computes. **No new priority/deadline field, no composite score** (honours FLAG-02 "no opaque risk score").
- **D-05:** Ties within a severity band break by **process order** (the `PROCESS_META` display order: packaging → registration → approved-person → certificate).

### Sort / filter controls (QUEUE-05)
- **D-06:** The caseworker gets a **process filter** (Packaging data / Registration / Approved person / Certificate of compliance) **plus MoJ sortable column headers** (e.g. org, severity, process). Mirrors the existing `cases.njk` `?process=` filter and reuses the MoJ sortable-table pattern already in the codebase.
- **D-07:** Sortable link cells **MUST set `data-sort-value`** so they sort by the visible text, not the href (established codebase rule). The sortable table sits in its **own `data-module="moj-multi-select"`-free wrapper** — one module per `data-module` (CLAUDE.md); there is no batch/multi-select on the caseworker queue, so a plain sortable-table module is all that's needed.

### Task-type label (QUEUE-02)
- **D-08:** Each row shows the **process** *and* a **task-type label expressed as a review action per process** (a verb-noun per process, e.g. a "Review packaging data" / "Verify approved person" style map — one label per process). This tells the caseworker what to *do*, not just why it flagged.
- **D-09:** The **exact wording of each task-type label is left to the content designer** — do NOT invent final copy. Use a small task-label map keyed by process with placeholder/proposed wording for the content designer to confirm (never-invent-copy rule). The *model* (one review-action label per process) is locked; the strings are not.

### Actioned & empty states (QUEUE-06, E2E-02)
- **D-10:** A case that has been actioned via its deep-linked review journey **drops out of the queue** on return, and a **success notification banner** confirms it — reusing the established `cw-` one-shot session-flash banner pattern (read-then-delete). Satisfies E2E-02 ("completed work leaves the queue").
- **D-11:** Phase 33 builds the queue to **exclude an "actioned" set** (a `cw-` session key of actioned case keys) and to render the flash banner. The **round-trip that populates that set** — the deep-linked action recording completion on return — is **Phase 35 E2E wiring**, not this phase. In Phase 33 the "actioned" mechanism may be stubbed/mocked so the drop-out + banner behaviour is demoable.
- **D-12:** **Empty state** — when the caseworker has no allocated cases (or all have been actioned), show a clear "no cases assigned to you" message using the `.app-empty-state` styling precedent.

### Claude's Discretion
- **Deep-link target (QUEUE-04):** default is to **open into the org single view** via the existing `openHref` (`/<version>/caseworking/producer-view/version-2?org=<orgId>`). The **per-process review-journey deep link** is a follow-on the researcher maps — which review journey exists per process, reuse not rebuild. Exact placement (single "Open" link into org view vs. org view + a secondary per-process review link) is discretionary within QUEUE-04's "everything needed in one place" intent.
- **Route + view names:** suggest wiring the queue as the `caseworker` view already routed at `GET /caseworking/casework` (`?view=caseworker`) and/or a dedicated `GET /caseworking/casework/queue`; extend `casework.js` with a `getQueueData(req)` builder mirroring `getCasesData(req)`. Consistent with the established path/builder pattern.
- **Session keys:** suggest adding a `cw-`-prefixed key for the actioned set (e.g. `ACTIONED` / `cw-actioned-cases`) and reusing the flash-banner pattern; all new keys go in `SESSION_KEYS` in `casework.js` (single source of truth).
- **Exact banner copy and empty-state copy:** structure only (action verb + case/org identifier); wording to the content designer.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` § "Phase 33: Cross-process caseworker work queue" — goal + 5 success criteria (single priority-ordered cross-process queue; process + task type at a glance; assigned vs pool; open into org single view + per-process review deep link; filter/sort + empty/just-actioned states).
- `.planning/REQUIREMENTS.md` — QUEUE-01..QUEUE-06; QUEUE-F1 (deferred "start next" pull); v4.0 Out of Scope (all analysis/auto-approval mocked; do not modify CoC main / CoC allocation / per-process allocation tools; isolation E2E-03).
- `.planning/PROJECT.md` — v4.0 milestone; caseworker = works allocated cases across processes; isolated `cw-` module; deep-links out only, never required.

### The data and session model this phase extends (most important)
- `app/routes/v3/casework.js` — **THE file to extend.** `SESSION_KEYS` (single source of truth for `cw-` keys — add the actioned-set key here); `PERSONAS.caseworker` (`cs-cw-01` Sarah Sheridan — the current-user identity to filter the queue by); `MOCK_CASEWORKERS`; `seedCaseworkerAssignments()` (seeds `cw-caseworker-assignments`, keyed `case.key → {caseworkerId, caseworkerName}` — read this to build the allocated queue); `assigneeNameFor()`; `getCasesData(req)` (the **closest analog** — mirror it as a `getQueueData(req)` builder); `PROCESS_META` + `processLabelFor()` (process labels + display order for tie-breaks); `registerCaseworkRoutes()` (add/point the queue route here); the existing `openHref` construction (`producer-view/version-2?org=`).
- `app/views/v3/caseworking/casework/caseworker.njk` — **THE stub to replace** (currently `[content coming]`).
- `app/views/v3/caseworking/casework/cases.njk` — the team-lead cases list; **the layout/analog to mirror** (org / process / headline reason / severity tag column / assignee column / Open link, plus its flash-banner block and `?process=` filter). The caseworker queue reuses this shape minus the checkbox/multi-select/assign toolbar.
- `app/lib/casework-engine.js` — `buildAllCases()` and the case shape (`key`, `process`, `orgId`, `orgName`, `period`, `signals[]`, `flagged`, `severity` red/amber, `teamLeadBound`). No numeric priority / deadline / task-type field exists — severity is the only ordering signal, and the task-type label is a new per-process map layered on in `casework.js`.

### Prior-phase context (locked decisions to honour)
- `.planning/phases/32-allocation/32-CONTEXT.md` — the `cw-caseworker-assignments` map shape and the assign/reassign/unassign flow that populates it; the `cw-` session-flash banner pattern (read-then-delete); one-module-per-`data-module` discipline.
- `.planning/phases/31-team-lead-dashboard/31-CONTEXT.md` — D-02 (allocation state stays in its own column, never merged into the severity/review indicator — the queue MUST keep process/severity/assignee distinct); mock caseworkers seeded; `SESSION_KEYS.CASEWORKER_ASSIGNMENTS = 'cw-caseworker-assignments'`.
- `.planning/phases/30-risk-flagging-pipeline-at-scheme-scale/30-CONTEXT.md` — case key format (`<process>-<orgId>-<period>`), the flag/signal contract, `cw-` isolation.
- `.planning/phases/29-scaffold-and-isolation/29-CONTEXT.md` — `cw-` isolation discipline; persona plumbing via `?view=` and `applyPersonaForJourney`.

### Conventions
- `CLAUDE.md` — routes-vs-templates separation (never build HTML in routes); version-prefixed POST redirects; checkbox `_unchecked` sentinel filter; GOV.UK component-first; MoJ Frontend one-module-per-`data-module`; radios over select dropdowns; always a table caption; `govukNotificationBanner` for flash messages; limit displayed data to 15–25 items via `.slice()`.
- `CLAUDE-REFERENCE.md` — `govukNotificationBanner` usage; MoJ sortable-table pattern; `.app-empty-state` styling; session flash pattern; building `govukTable` rows dynamically (no Nunjucks array filters).
- `CLAUDE-AGENTS.md` — quality-agent triggers (design-reviewer + content-designer post-template changes; route-checker post-route changes; persona-journey-tracer when branching on `currentUser`).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`getCasesData(req)` in `casework.js`** — the closest analog to the queue builder; mirror it as `getQueueData(req)` (filter by allocated-to-me instead of `?split=flagged`, order severity-first).
- **`cw-caseworker-assignments` map** — already seeded; filter its entries to `caseworkerId === currentUser.id` to get the caseworker's allocated cases.
- **`PROCESS_META` + `processLabelFor()`** — process display order (tie-break) and human labels for the task-type/process columns.
- **`openHref` construction** (`producer-view/version-2?org=<orgId>`) — reuse verbatim for the Open-into-org-single-view link (QUEUE-04).
- **`cw-` session-flash banner pattern** (`ASSIGN_FLASH` read-then-delete) — reuse for the just-actioned success banner.
- **MoJ sortable-table pattern** (in CoC allocation views) — copy the module structure; set `data-sort-value` on link cells.
- **`.app-empty-state`** (in `_v3.scss`) — grey styling for the "no cases assigned" empty state.
- **`caseworker.njk` stub + `?view=caseworker` persona wiring** — the entry point already exists.

### Established Patterns
- **`cw-` isolation is the boundary** — all new session keys go in `SESSION_KEYS` in `casework.js`; no CoC/allocation imports; `casework-engine` is the only cross-module require.
- **Allocation state ≠ review status ≠ process** — keep them in separate columns (Phase 31 D-02).
- **Routes handle data/logic/redirects; templates handle all HTML** — build a plain data object in `getQueueData`, render in Nunjucks.
- **Read-then-delete one-shot flash keys** — set before redirect, clear on next render.
- **Limit displayed rows** — `.slice(0, 15–25)` in the route handler.

### Integration Points
- `app/routes/v3/casework.js` → add `getQueueData(req)` builder + a queue route (extend the `?view=caseworker` handler and/or add `GET /caseworking/casework/queue`); add a `cw-` actioned-set session key.
- `app/views/v3/caseworking/casework/caseworker.njk` → replace the stub with the queue table (process filter, sortable columns, severity tag column, task-type column, Open link, empty state, flash-banner block).
- The queue reads `cw-caseworker-assignments` (written by Phase 32) — no change to that map's shape.
- Deep-link OUT to `producer-view/version-2` (org single view) — linked to, never imported; per-process review-journey deep links reused, not rebuilt.

</code_context>

<specifics>
## Specific Ideas

- **Allocated-only, no pool** — the single strongest steer: the caseworker queue is exactly the set of cases where `cw-caseworker-assignments[key].caseworkerId === currentUser.id`. No pool, no claim, nowhere in the caseworker journey.
- **Severity is the only ordering signal that exists** — red before amber, then process order. Do not invent a deadline or numeric priority to sort by.
- **Task type = "what to do" per process** — a verb-noun review-action label mapped per process, distinct from the signal *reason*. Wording confirmed by content design.
- **Actioned drop-out is mocked in this phase** — the queue filters out an "actioned" set + shows a banner; the real deep-link round-trip that records completion is Phase 35.

</specifics>

<deferred>
## Deferred Ideas

- **"Start next" pull / claim-from-pool (QUEUE-F1)** — the caseworker pulling the top-priority case or claiming pool work; explicitly out — the queue is allocated-only.
- **The actual deep-link round-trip wiring (Phase 35, E2E-01/E2E-02)** — recording a case as actioned on return from a deep-linked review journey so it leaves the queue for real; Phase 33 mocks the drop-out.
- **Auto-approval log / spot-check / reversal (Phase 34, AUTO-01..05)** — not part of the caseworker queue.
- **Confidence tiers / role-based saved views / richer filters (TRIAGE-F1, VIEW-F1)** — future increment.

### Reviewed Todos (not folded)
The `todo.match-phase` matcher surfaced 18 todos matching on "task", "priority", "org", "view", "review" keywords. All are feature-level items for existing CoC / v1 / PRN tools (org-submissions task grouping, sitemap page, index redesign, CoC review workflow, CSV export, sortable-table pattern, etc.) — keyword false-positives, same pattern as Phases 29–32. None folded. The MoJ sortable-table todo (`2026-03-09-add-moj-sortable-table-pattern-to-data-tables`) is thematically adjacent (this phase reuses that pattern) but is a separate general-purpose item, not phase scope.

</deferred>

---

*Phase: 33-cross-process-caseworker-work-queue*
*Context gathered: 2026-07-07*
