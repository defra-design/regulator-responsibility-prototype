# Phase 32: Allocation - Context

**Gathered:** 2026-06-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the **real assign / reassign / unassign / bulk-assign actions** so the team lead can route flagged cases from the cases list to caseworkers — editing the `cw-caseworker-assignments` session map that Phase 31 seeded and the dashboard workload panel reads.

The phase delivers, inside the isolated `cw-` casework module:
- An **Assign action** accessible from each case row in `cases.njk` — a link that opens a dedicated caseworker picker page (radio buttons per mock caseworker)
- **Reassign and unassign** via the same picker page — pre-selected to the current caseworker when reassigning; an 'Unassign' radio option at the bottom handles removal
- **Batch-assign** via MoJ multi-select on the cases list — checkbox column + 'Assign selected' toolbar routes to the same picker page, applying the chosen caseworker to all selected cases
- **Success notification banners** on return to the cases list, specific about what was assigned or unassigned
- The dashboard workload panel (Phase 31) automatically reflects the updated `cw-caseworker-assignments` map on next load

**Requirements:** ALLOC-01, ALLOC-02, ALLOC-03, ALLOC-04.

**In scope:** assign/reassign/unassign/bulk-assign actions keyed to the `cw-caseworker-assignments` session map; the caseworker picker page (shared by single and batch paths); MoJ multi-select checkbox column and toolbar on `cases.njk`; success notification banners with specific content; link label toggling ('Assign' vs 'Change') in the cases list row.

**Out of scope:** real auth or caseworker accounts; the full caseworker work queue (Phase 33); auto-approval actions (Phase 34); end-to-end wiring (Phase 35); changes to CoC main, CoC allocation, or per-process allocation tools (E2E-03).

</domain>

<decisions>
## Implementation Decisions

### Single-assign entry and flow
- **D-01:** The 'Assign' (or 'Change') action link lives **in the action column of each case row in `cases.njk`** — team lead stays in context and can assign multiple cases in sequence without returning to the dashboard.
- **D-02:** Clicking 'Assign'/'Change' opens a **dedicated caseworker picker page** with GOV.UK radio buttons per mock caseworker — mirrors the CoC allocation/admin-user pattern (copy, don't import). The page is shared by both single and batch paths (D-05).
- **D-03:** After a successful assign POST, **redirect back to `cases.njk`** with a session-flashed success notification banner — no confirmation page. The updated assignee shows immediately in the row.

### Batch-assign pattern
- **D-04:** `cases.njk` gains a **MoJ multi-select checkbox column** so the team lead can select multiple cases; a 'Assign selected' toolbar appears when items are checked — mirrors the CoC allocation admin-user multi-select precedent.
- **D-05:** 'Assign selected' routes to the **same caseworker picker page** as single-assign; the chosen caseworker is applied to all selected cases at once. One picker page serves both paths.

### Reassign and unassign
- **D-06:** The picker page **pre-selects the current caseworker** when a case is already assigned (reassign path). An **'Unassign'** radio option at the bottom handles removal — one page handles assign, reassign, and unassign.
- **D-07:** The action link label in the cases list row is **'Assign' when the case is unassigned** and **'Change' when it already has an assignee** — GOV.UK 'change' pattern language signals that an existing value is being edited.

### Post-assign feedback
- **D-08:** Assignment confirmation is a **success notification banner on return to `cases.njk`** — not a full confirmation page. Keeps the workflow fast for the team lead who may be assigning many cases in sequence.
- **D-09:** The banner is **specific**: it names who was assigned or unassigned (e.g. '[Case] assigned to [Caseworker name]', '[Case] unassigned'). Content is session-flashed and cleared after one render.

### Claude's Discretion
- **Exact route paths and view filenames** for the picker page — suggest `/caseworking/casework/assign` (GET for picker, POST to commit) within the existing `casework.js` route file, consistent with the established path pattern.
- **Session key for the pending selection and flash banner** — suggest extending `SESSION_KEYS` in `casework.js` with `ASSIGN_PENDING` (the case key(s) being assigned) and `ASSIGN_FLASH` (the banner message); both cleared after use.
- **MoJ multi-select module wiring** — one `<div data-module="moj-multi-select">` wrapper around the checkbox table, separate from any sortable table wrapper (CLAUDE.md one-module-per-data-module rule).
- **Picker page caseworker list** — use `MOCK_CASEWORKERS` constant from `casework.js` (already defined); pass it to the template; no new data structure needed.
- **Exact notification banner copy** — leave to the content designer; structure is: action verb + case identifier + caseworker name or 'unassigned'.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` § "Phase 32: Allocation" — goal + 4 success criteria (single assign with confirmation; reassign/unassign; allocation state separate from review status; batch assign).
- `.planning/REQUIREMENTS.md` — ALLOC-01..ALLOC-04; v4.0 Out of Scope (no real auth, mocked analysis, don't modify CoC/allocation tools).
- `.planning/PROJECT.md` — v4.0 milestone; team-lead = scheme oversight + allocation; isolated `cw-` module; deep-links out only.

### The data and session model this phase extends (most important)
- `app/routes/v3/casework.js` — **THE file to extend.** `SESSION_KEYS` (single source of truth for `cw-` keys — add new keys here); `MOCK_CASEWORKERS` constant (caseworker roster for the picker page); `assigneeNameFor()` helper; `seedCaseworkerAssignments()` (idempotent seed); `registerCaseworkRoutes()` (add new routes here). The `cw-caseworker-assignments` key is the hand-off key Phase 31 seeded and Phase 32 reassigns.
- `app/views/v3/caseworking/casework/cases.njk` — **THE view to extend.** Currently renders: org, process, headline reason, severity tag (separate column), assignee name (separate column), 'Open' deep-link. Phase 32 adds: checkbox column (multi-select), 'Assign'/'Change' link, notification banner, selection-state toolbar.
- `app/views/v3/caseworking/casework/includes/workload-panel.njk` — workload panel reads `caseworkers` (computed from `cw-caseworker-assignments`); no changes needed here — the session map update flows through automatically.

### Prior-phase context (locked decisions to honour)
- `.planning/phases/31-team-lead-dashboard/31-CONTEXT.md` — D-02 (allocation state stays in its own column, never merged into severity indicator), D-01 (mock caseworkers seeded), the `cw-` isolation discipline, `SESSION_KEYS.CASEWORKER_ASSIGNMENTS = 'cw-caseworker-assignments'`.
- `.planning/phases/30-risk-flagging-pipeline-at-scheme-scale/30-CONTEXT.md` — the case key format (`<process>-<orgId>-<period>`), the flag contract, `cw-` isolation.
- `.planning/phases/29-scaffold-and-isolation/29-CONTEXT.md` — `cw-` isolation discipline, persona plumbing via `?view=`.

### CoC allocation precedents to mirror (copy, never import)
- `app/routes/v3/allocation.js` lines ~1375–1640 — the admin-user assign/unassign POST handlers: `SESSION_KEYS`, the assign-to-basic-user picker flow, the unassign POST; understand the pattern before replicating in `casework.js`.
- `app/views/v3/certificates-of-compliance/allocation/admin-user/assign-to-basic-user.njk` — radio-per-caseworker picker page; the pattern to reproduce (not import) for the casework picker page.
- `app/views/v3/certificates-of-compliance/allocation/` — MoJ multi-select integration reference (`submissions-tabs--allocation.njk` working pattern); the one-module-per-data-module rule and separate wrapper divs.

### Conventions
- `CLAUDE.md` — routes-vs-templates separation (never build HTML in routes), version-prefixed POST redirects, checkbox `_unchecked` sentinel filter, GOV.UK component-first, MoJ Frontend one-module-per-`data-module` rule, radios over select dropdowns, `govukNotificationBanner` for flash messages.
- `CLAUDE-REFERENCE.md` — `govukNotificationBanner` usage, Sass utility classes, session flash pattern.
- `CLAUDE-AGENTS.md` — quality-agent triggers (design-reviewer + content-designer post-template changes, route-checker post-route changes).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`MOCK_CASEWORKERS`** (in `casework.js`) — already-defined array of 3–4 named mock caseworkers; pass directly to the picker page template as `caseworkers`.
- **`SESSION_KEYS.CASEWORKER_ASSIGNMENTS`** — `'cw-caseworker-assignments'`; the object to read and write in every assign/reassign/unassign POST handler.
- **`assigneeNameFor(assignments, key)`** (in `casework.js`) — helper that looks up assignee name by case key from the assignment map; already used in `cases.njk` rendering; re-use for the picker page's pre-selection logic.
- **`seedCaseworkerAssignments(req)`** — called at the top of every team-lead route; idempotent; ensures the assignment map exists before any route handler reads it.
- **MoJ multi-select pattern** in CoC allocation (`submissions-tabs--allocation.njk`) — working reference for checkbox + toolbar; copy the module structure and separate `data-module` wrapper.
- **`govukNotificationBanner`** — GOV.UK component for the flash success message; pass `type: 'success'` and dynamic text from the session flash key.

### Established Patterns
- **`cw-` isolation is the boundary** — `SESSION_KEYS` in `casework.js` is the single source of truth; all new keys go here; no imports from CoC/allocation modules.
- **Allocation state ≠ review status in the UI** — enforced by separate columns in `cases.njk` (D-02 from Phase 31); Phase 32 must not merge them.
- **Routes handle data/logic/redirects; templates handle all HTML** — no HTML strings in route files (CLAUDE.md hard rule).
- **POST → redirect pattern** — all assignment POSTs redirect to `cases.njk` (version-prefixed); session flash key set before redirect, cleared after one render.
- **Checkbox `_unchecked` sentinel** — filter it out before processing multi-select submissions (CLAUDE.md hard rule).

### Integration Points
- `app/routes/v3/casework.js` → add GET `/caseworking/casework/assign` (picker page) + POST `/caseworking/casework/assign` (commit single or batch) + POST `/caseworking/casework/unassign` (remove assignment).
- `app/views/v3/caseworking/casework/cases.njk` → add checkbox column, 'Assign'/'Change' link per row, notification banner block, and selection toolbar.
- New `app/views/v3/caseworking/casework/assign.njk` → caseworker picker page (radio per caseworker, pre-selected for reassign, 'Unassign' option at bottom).
- The workload panel (`workload-panel.njk`) reads `caseworkers` from `getDashboardData()` which re-reads the session map — no changes needed, updated assignments flow through automatically on next dashboard load.

</code_context>

<specifics>
## Specific Ideas

- **Picker page is shared** by both single-assign (case key passed as query param or hidden field) and batch-assign (selected case keys from multi-select, stored in `ASSIGN_PENDING` session key before GET redirect).
- **Link label toggle**: unassigned rows show 'Assign'; assigned rows show 'Change' — both lead to the same picker route, which detects the current state from `cw-caseworker-assignments` to pre-select or show 'Unassign' option.
- **Batch POST flow**: 'Assign selected' toolbar submits selected case keys via POST → route stores them in `ASSIGN_PENDING` session key → GET redirects to picker page → picker POST applies the chosen caseworker to all pending keys → clears `ASSIGN_PENDING` → redirects to cases list with flash banner.
- **'Unassign' radio option** on the picker page: selecting it and submitting removes the case key from `cw-caseworker-assignments` (or sets assignee to null); banner confirms '[Case] unassigned'.

</specifics>

<deferred>
## Deferred Ideas

- **Full caseworker work queue (Phase 33)** — `cases.njk` is a lightweight filtered list; the full queue with my-work vs pool split, filter/sort, empty + just-actioned states, and priority ordering comes in Phase 33.
- **Auto-approval log, spot-check, reversal (Phase 34)** — dashboard shows the auto-approved count; the log and spot-check come later.
- **End-to-end wiring (Phase 35)** — verifying the full journey and that existing tools are untouched.

### Reviewed Todos (not folded)
The `todo.match-phase` matcher surfaced 18 todos matching on "allocation", "dashboard", "review" keywords. All are feature-level items for existing CoC / v1 / PRN tools — keyword false-positives (same pattern as Phases 29–31). None folded.

</deferred>

---

*Phase: 32-allocation*
*Context gathered: 2026-06-30*
