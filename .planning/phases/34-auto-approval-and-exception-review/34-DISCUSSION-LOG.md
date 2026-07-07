# Phase 34: Auto-approval and exception review - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-07
**Phase:** 34-auto-approval-and-exception-review
**Areas discussed:** Auto-approved log shape & placement, Spot-check sample mechanics, Reversal path destination, Orchestration audit trail

---

## Auto-approved log — access

| Option | Description | Selected |
|--------|-------------|----------|
| Drill-down from dashboard count | Click the auto-approved number in the dashboard split → filtered auto-approved list; mirrors the flagged drill-down (`cases.njk ?split=flagged`) | ✓ |
| Standalone 'Auto-approved log' nav item | A separate top-level team-lead sub-nav item, independent of the dashboard split | |

**User's choice:** Drill-down from dashboard count (Recommended)
**Notes:** Keeps consistency with the existing flagged drill-down; no new nav concept. → D-01.

## Auto-approved log — basis detail

| Option | Description | Selected |
|--------|-------------|----------|
| Short reason + expandable per-process checks | `[No risk signals]` per row with a Details expander listing per-process checks that passed | ✓ |
| One-line reason only | Just `[No risk signals fired]`, no per-process breakdown | |

**User's choice:** Short reason + expandable per-process checks (Recommended)
**Notes:** Defensible evidence without list clutter. → D-02.

---

## Spot-check sample — action

| Option | Description | Selected |
|--------|-------------|----------|
| Confirm or reverse per item | Each sampled item can be confirmed (clears it) or reversed into the queue (reuses AUTO-04) | ✓ |
| Read-only sample | Sample surfaced for eyeballing only; no recorded outcome | |

**User's choice:** Confirm or reverse per item (Recommended)
**Notes:** Ties AUTO-03 and AUTO-04 together; confirmation records a spot-check event. → D-05.

## Spot-check sample — selection

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed small sample, ~5 items | Deterministic top-N off the auto-approvable list; stable for demos | ✓ |
| Percentage of auto-approved (~10%) | Scales with volume, less predictable in a mock | |

**User's choice:** Fixed small sample, ~5 items (Recommended)
**Notes:** Predictable/stable for user research. → D-04.

---

## Reversal path — destination

| Option | Description | Selected |
|--------|-------------|----------|
| Into the unallocated pool | Reversed item becomes a needs-review case in the pool; team lead allocates via Phase 32 flow | ✓ |
| Directly assigned to a caseworker | Reversal picks a caseworker in one step, bypassing the pool/allocation gate | |

**User's choice:** Into the unallocated pool (Recommended)
**Notes:** Keeps allocation as the single gate (Phase 32/33). → D-07.

## Reversal path — appearance in the caseworker queue

| Option | Description | Selected |
|--------|-------------|----------|
| Distinct 'pulled for review' marker + default amber | Synthetic 'Pulled back by team lead' reason + amber severity so it orders/reads sensibly in the severity-first queue and is distinct from engine-flagged cases | ✓ |
| Neutral — no severity tag | No tag/reason; would sort last with an empty tag and no task-type | |

**User's choice:** Distinct 'pulled for review' marker + default amber (Recommended)
**Notes:** Phase 33 sorts by severity — an untagged item reads as incomplete. → D-08.

---

## Orchestration audit trail — placement

| Option | Description | Selected |
|--------|-------------|----------|
| Global audit page + per-item entries | One filterable audit log of all events; same events also traceable per item | ✓ |
| Global audit page only | Single chronological log, no per-item timeline | |
| Per-item timeline only | Events only on each item's detail, no scheme-wide view | |

**User's choice:** Global audit page + per-item entries (Recommended)
**Notes:** Fullest picture. Events: flag, auto-approve, assign, claim, action, reverse. → D-10.

## Orchestration audit trail — seeding

| Option | Description | Selected |
|--------|-------------|----------|
| Seed history + record live events | Opens populated with past events; new actions append live | ✓ |
| Session-generated only | Starts empty, fills as you click | |

**User's choice:** Seed history + record live events (Recommended)
**Notes:** Credible in a research session; `cw-`-isolated build (activity-log.njk is visual reference only). → D-11, D-12.

---

## Claude's Discretion

- Spot-check placement — in-log section vs standalone view (D-06).
- Route/view names and `cw-` session-key names; auto-approved-log + audit builders (mirroring `getCasesData`/`getDashboardData`).
- Exact basis / audit / banner copy and per-process check labels — content designer (never-invent-copy).
- Seed volume/shape of historical audit events — enough to look credible; deterministic.

## Deferred Ideas

- Calibration / drift monitoring of the auto-approval rate (MON-F1) — future increment.
- Cross-team / cross-nation orchestration + devolved personas (ORCH-F1) — out; single-nation prototype.
- Real auto-approval / analysis logic — permanently mocked (project-wide constraint).
- Phase 35 end-to-end deep-link round-trip (claim/action on return) — Phase 35, not here.
- 18 keyword-matched todos reviewed, none folded (same false-positive pattern as Phases 29–33).
