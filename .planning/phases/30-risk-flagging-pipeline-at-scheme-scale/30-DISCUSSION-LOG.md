# Phase 30: Risk-flagging pipeline at scheme scale - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-15
**Phase:** 30-risk-flagging-pipeline-at-scheme-scale
**Areas discussed:** Mock data (source/scale/split), Engine execution, Per-process signals, Output surface, Thresholds (FLAG-04)

---

## Mock data — source

| Option | Description | Selected |
|--------|-------------|----------|
| New self-contained `casework-poc.json` | Fresh isolated file of producers with per-process current + prior-year figures, via mock-data-builder; deterministic, true to Phase 29's "casework owns casework-poc.json" and the POC precedent | ✓ |
| Read existing shared data live | Run the engine over submissions.json / certificates.json / previous-submissions.json; more "real" but couples casework to other data shapes and risks drift | |

**User's choice:** New self-contained `casework-poc.json`
**Notes:** Existing shared data files remain reference-only (shape, names, periods) — not consumed at runtime. Preserves E2E-03 isolation.

---

## Mock data — scale & split

| Option | Description | Selected |
|--------|-------------|----------|
| ~40 producers, ~75% clean / 25% flagged | Scheme-scale dashboards + populated queue feel real, cleared majority stays visible, ~10 flagged cases | ✓ |
| ~20 producers, ~80% clean / 20% flagged | Smaller, faster to author; thinner queue | |
| ~100 producers, ~85% clean / 15% flagged | Largest scheme; strongest majority-auto-approved story; more data to generate | |

**User's choice:** ~40 producers, ~75% clean / ~25% flagged
**Notes:** Load-bearing data decision — drives every downstream dashboard (Phase 31) and queue (Phase 33) number.

---

## Engine execution

| Option | Description | Selected |
|--------|-------------|----------|
| Copy engine into a casework lib, run live | Store figures + prior years in data; lib computes signals/cases/split at request time; single code source of truth; thresholds tweakable | ✓ |
| Pre-bake signals/verdicts into the data file | Store finished cases/flags, no runtime computation; simplest/static, but engine becomes conceptual and thresholds can't be re-derived | |

**User's choice:** Copy engine into a casework lib, run live
**Notes:** Truest to the goal's "run the copied signal engine at scheme scale".

---

## Per-process signals (approved/delegated-person gap)

| Option | Description | Selected |
|--------|-------------|----------|
| Companies House mismatch on the named person | Reuse existing CH validation (companies-house / person-validator); name/role/status mismatch flags red; fits established story | ✓ |
| Newly added / changed signatory vs last year | Change in approved/delegated person flags amber; leans on YoY compare theme | |
| Both (CH mismatch red, changed signatory amber) | Covers automated-check failure + behavioural change; richer demo, more mock data | |
| You decide | Defer specifics to Claude | |

**User's choice:** Companies House mismatch on the named person (red)
**Notes:** Other three processes keep their existing engine signals (packaging, CoC/PRN, registration).

---

## Output surface

| Option | Description | Selected |
|--------|-------------|----------|
| Model-only + dev debug dump | Ship casework lib + casework-poc.json exposing case list + split, plus a dev-only debug view (e.g. ?debug=cases) to verify; persona stubs stay bare; Phase 31 builds the real dashboard | ✓ |
| Thin presentable proof list in the team-lead stub | Render a minimal flagged-cases list now; visible checkpoint but interim UI Phase 31 redoes | |
| You decide | Defer to Claude | |

**User's choice:** Model-only + dev debug dump
**Notes:** Cleanest phase boundary; no throwaway UI.

---

## Thresholds (FLAG-04)

| Option | Description | Selected |
|--------|-------------|----------|
| Single provisional thresholds config | All thresholds in one commented config in the casework lib, each labelled provisional/awaiting sign-off, exposed for a later UI | ✓ |
| Same, plus runtime override via a cw- session key | Config + request-time override via session key, tweakable in-prototype during research | |
| You decide | Defer mechanism to Claude | |

**User's choice:** Single provisional thresholds config
**Notes:** Runtime session override deferred (possible Phase 31 affordance).

---

## Claude's Discretion

- Exact casework lib file name(s)/structure and new `cw-` constant/session-key names.
- Exact `casework-poc.json` and case-record field names; the consistent `<period>` token across processes.
- Exact dev debug route/param; severity (red/amber) mapping per signal; verify-link targets per process.
- How mock-data-builder shapes the ~40 producers so the ~75/25 split and per-process signal mix stay coherent and domain-valid.

## Deferred Ideas

- Runtime threshold override via a `cw-` session key (possible Phase 31 affordance).
- Thin presentable proof list in the team-lead stub (Phase 31 owns the real dashboard).
- Producer-level grouping of cross-process cases (Phases 31/33 concern).
- Reviewed-not-folded todos: CoC-feature UI items surfaced as keyword false-positives — none folded (see CONTEXT.md).
