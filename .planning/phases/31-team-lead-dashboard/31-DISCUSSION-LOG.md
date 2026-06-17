# Phase 31: Team-lead dashboard - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-17
**Phase:** 31-team-lead-dashboard
**Areas discussed:** Caseworker workload (DASH-06), Drill-down targets (DASH-04), Two variants (DASH-05), 'Do next' list (DASH-03), Casework shell, Do-next length

---

## Caseworker workload (DASH-06)

| Option | Description | Selected |
|--------|-------------|----------|
| Seed mock caseworkers + assignments | Add ~3–4 mock caseworkers with the 11 flagged cases pre-distributed; Phase 32 later reassigns. Demoable now, forward-compatible. | ✓ |
| Empty 'unassigned pool' state | Show the panel structure with all flagged work unassigned until Phase 32. Honest, but a thinner demo. | |
| Defer DASH-06 to after Phase 32 | Don't build the workload panel this phase. Cleaner dependency order, but drops a Phase 31 success criterion. | |

**User's choice:** Seed mock caseworkers + assignments now.
**Notes:** Data has no `assignee` field and only one caseworker persona today (allocation is Phase 32). Assignments are mock seed data Phase 32 reassigns. Assignee kept separate from review/risk status (standing project steer).

---

## Drill-down targets (DASH-04)

| Option | Description | Selected |
|--------|-------------|----------|
| Real filtered case list, built now | A lightweight casework list figures filter into (process / severity / auto-vs-flagged); rows deep-link out to the org single view; spine Phase 33 evolves. | ✓ |
| Deep-link straight to org single view | A figure links to a producer's org single view — no scheme-level filtered view. | |
| Stub links until Phase 33 | Figures point to a placeholder; drill-down not demoable. | |

**User's choice:** Real filtered case list, built now.
**Notes:** The Phase 33 queue and Phase 32 allocation don't exist yet. The Phase 31 list is the "list" half of "filtered queue or list" — lighter than the eventual queue; reuse, not rebuild.

---

## Two variants (DASH-05)

| Option | Description | Selected |
|--------|-------------|----------|
| Two routes + visible toggle | Like the CoC dashboard: each variant on its own URL with a switch link; only the headline-numbers block differs; do-next/workload/drill-downs shared. | ✓ |
| Single page, ?variant= param | One route; a query param flips the headline block. | |
| Two fully separate dashboard pages | Each variant a complete page even where content repeats; more duplication. | |

**User's choice:** Two routes + visible toggle.
**Notes:** Variant scope is the headline-numbers block only (numeric cards + per-process table vs doughnut/chart split). Both snapshot-stable and shareable for research.

---

## 'Do next' list (DASH-03)

| Option | Description | Selected |
|--------|-------------|----------|
| Risk first, then longest-waiting | Red 'Investigate' above amber 'Check'; within each, longest-waiting/oldest first (from existing dates). No new deadline field. | ✓ |
| Nearing-deadline first | Derive a per-case deadline from submission due dates and sort by soonest. More faithful but needs a derived deadline. | |
| Highest-risk only | Red-first only; drops the deadline/age dimension. | |

**User's choice:** Risk first, then longest-waiting.
**Notes:** Satisfies both the "highest-risk" and "nearing-deadline" intent from data already present in the fixture.

---

## Casework shell

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal casework shell now | A simple casework header + nav (Dashboard / Cases) Phase 33 reuses. Enough to navigate, no more. | ✓ |
| Just the dashboard page, no shell | Render under the plain v3 layout; defer all casework nav to Phase 33. | |
| Full casework nav, all sections | Nav for dashboard, cases, allocation, queue, auto-approval now (mostly stubs). | |

**User's choice:** Minimal casework shell now.
**Notes:** Phase 29 deferred the shared shell to "when the dashboard lands" — Phase 31 is that moment. Resolves the deferral with the least scaffolding.

---

## Do-next length

| Option | Description | Selected |
|--------|-------------|----------|
| Top 5, red-first | A short shortlist of the 5 highest-priority flagged cases; rows show producer, process, headline reason, severity tag, assignee, link. | ✓ |
| Top 10 | A longer list — near the full 11 flagged, blurring the line with the filtered list. | |
| All flagged (11) | The full ordered flagged set — duplicates the filtered case list. | |

**User's choice:** Top 5, red-first.
**Notes:** The do-next list sits alongside the full filtered case list (D-03), so it stays a glanceable shortlist.

---

## Claude's Discretion

- Default landing variant (suggest numeric cards + per-process table as primary, doughnut/chart as alternate).
- Where the mock-caseworker roster + assignment seed live (suggest a `cw-` session-seeded map so Phase 32 reassigns through the same key; stay inside `cw-` namespace; assignee separate from status).
- Exact filtered-list columns and filter affordances (separate assignee/status columns; compact-table house style; lighter than the Phase 33 queue).
- Exact route paths, view filenames, `cw-` constant/key names, and the chart component for the doughnut/chart variant.
- Casework shell markup/styling (scoped `.casework` partial; header/nav include).
- Number and naming of mock caseworkers (~3–4) and the distribution of the 11 flagged cases across them.

## Deferred Ideas

- Real assign / reassign / unassign / bulk-assign actions and threshold sign-off (Phase 32).
- Full caseworker work queue — my-work vs pool, full filter/sort, empty + just-actioned states (Phase 33).
- Auto-approved log, spot-check sample, reversal path, orchestration audit trail (Phase 34).
- Full casework nav for unbuilt sections (allocation / queue / auto-approval).
- A real per-case deadline model / true nearing-deadline sort (approximated now by longest-waiting).
