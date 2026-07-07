# Phase 33: Cross-process caseworker work queue - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-07
**Phase:** 33-cross-process-caseworker-work-queue
**Areas discussed:** Queue structure, Priority ordering, Sort/filter, Task type label, Actioned & empty states

---

## Queue structure

| Option | Description | Selected |
|--------|-------------|----------|
| Two stacked sections | 'My work' on top, 'Unallocated pool' below — both full-width tables | |
| One table + filter | Single combined table with assignee column; filter toggles My work / Pool / All | |
| Tabs | 'My work' and 'Pool' as two tab panels | |
| **Other — only show allocated work** | Caseworker queue shows only their allocated cases; no pool anywhere in the caseworker journey | ✓ |

**User's choice:** "only show allocated work" (free text) — confirmed "yes" to: no pool anywhere in the caseworker journey, claiming off the table.
**Notes:** Consistent with the Phase 32 / basic-user "allocation is the gate" decision. QUEUE-03 ("distinguish assigned from pool") becomes satisfied-by-omission — the caseworker only ever sees their own work. The pool / unallocated cases stay on the team-lead surfaces.

---

## Priority ordering

| Option | Description | Selected |
|--------|-------------|----------|
| Severity first | Red (Investigate) above amber (Check); uses the engine's existing severity field | ✓ |
| Nearing-deadline first | Soonest statutory deadline at top; needs a per-case deadline field that doesn't exist | |
| Composite score | Blend severity + deadline into one rank; opaque, conflicts with FLAG-02 | |

**User's choice:** Severity first.
**Notes:** Ties break by process order (PROCESS_META display order). No new priority/deadline field, no opaque score.

---

## Sort/filter

| Option | Description | Selected |
|--------|-------------|----------|
| Filter by process + sortable columns | Process filter + MoJ sortable column headers (org, severity, process) | ✓ |
| Sortable columns only | MoJ sortable headers, no process filter | |
| Process filter only | Filter links by process, fixed severity-first order otherwise | |

**User's choice:** Filter by process + sortable columns.
**Notes:** `data-sort-value` required on link cells; plain sortable-table module (no multi-select on the caseworker queue).

---

## Task type label

| Option | Description | Selected |
|--------|-------------|----------|
| Review action per process | Fixed verb-noun per process (e.g. 'Review packaging data'); tells the caseworker what to DO | ✓ |
| Headline signal reason | The top signal's title (signals[0].title); the reason, not the task type | |
| Both: task type + reason | Task-type label primary, headline reason as supporting text | |

**User's choice:** Review action per process.
**Notes:** The *model* (one review-action label per process) is locked; exact wording of each label is left to the content designer (never-invent-copy rule).

---

## Actioned & empty states

| Option | Description | Selected |
|--------|-------------|----------|
| Row drops out + banner | Actioned case leaves the queue + success banner; matches E2E-02, reuses cw- flash pattern | ✓ |
| Stays with 'Actioned' tag | Row remains, greyed with an 'Actioned' tag until a later refresh | |
| Banner only, no change | Banner shows but the row stays; doesn't satisfy E2E-02 | |

**User's choice:** Row drops out + banner.
**Notes:** Phase 33 builds the queue to exclude an "actioned" set + render the banner; the real deep-link round-trip that records completion is Phase 35 E2E wiring. Empty state follows the `.app-empty-state` precedent ("no cases assigned to you").

---

## Claude's Discretion

- **QUEUE-04 deep-link target** — user chose "I'm ready for context" rather than discussing it. Default: open into the org single view via the existing `openHref` (`producer-view/version-2?org=`); the per-process review-journey deep link is a follow-on the researcher maps (reuse, not rebuild).
- Route + view naming (extend `?view=caseworker` handler and/or add a queue route); `getQueueData(req)` builder mirroring `getCasesData(req)`.
- Session key for the actioned set (`cw-`-prefixed, added to `SESSION_KEYS`); reuse of the flash-banner pattern.
- Exact banner and empty-state copy (structure only; wording to content design).

## Deferred Ideas

- "Start next" pull / claim-from-pool (QUEUE-F1) — explicitly out; queue is allocated-only.
- The actual deep-link round-trip wiring that records a case as actioned on return (Phase 35, E2E-01/E2E-02) — Phase 33 mocks the drop-out.
- Auto-approval log / spot-check / reversal (Phase 34, AUTO-01..05).
- Confidence tiers / role-based saved views / richer filters (TRIAGE-F1, VIEW-F1).
