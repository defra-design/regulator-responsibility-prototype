# Requirements: Unified casework workflow

**Defined:** 2026-06-15
**Core Value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks

## v4.0 Requirements

Requirements for the unified casework workflow — an isolated orchestration layer that runs the existing risk-signal engine at scheme scale, auto-approves clean submissions, and routes only flagged work to a team-lead dashboard and a single cross-process caseworker work queue. Each maps to roadmap phases. All analysis and auto-approval is mocked — this is a design concept for user research.

### FLAG — Risk flagging and routing

- [x] **FLAG-01**: System analyses each submission and compares it against previous years to identify areas of risk (mocked analysis, across all four processes)
- [x] **FLAG-02**: Each flag states in plain language what was noticed and why, with a link to verify it — no opaque risk score
- [x] **FLAG-03**: Flagged work is routed to the team lead for allocation
- [x] **FLAG-04**: Risk thresholds (e.g. the ±20% year-on-year variance) are shown as clearly provisional design choices to be signed off, not settled policy

### AUTO — Auto-approval and exception review

- [ ] **AUTO-01**: System auto-approves submissions where no risk signals fire, keeping them out of the caseworker queue
- [ ] **AUTO-02**: Team lead can open an auto-approved log showing each auto-approved item and the basis for it
- [ ] **AUTO-03**: System surfaces a sample of auto-approved items for the team lead to spot-check
- [ ] **AUTO-04**: Team lead can pull an auto-approved item back into the queue for review (reversal path)
- [ ] **AUTO-05**: Flag, auto-approve, assign, claim, and action events are recorded in an orchestration audit trail

### DASH — Team-lead dashboard

- [x] **DASH-01**: Team lead sees scheme-wide stats on what needs actioning across all four processes (packaging data, registration, approved/delegated person, certificate of compliance)
- [x] **DASH-02**: Dashboard shows the auto-approved vs flagged split with the total, so the cleared majority stays visible
- [x] **DASH-03**: Dashboard shows a nearing-deadline / highest-risk "do next" list
- [x] **DASH-04**: Team lead can drill down from a dashboard figure into the matching filtered queue or list
- [x] **DASH-05**: Dashboard headline numbers are built in two variants — numeric cards + per-process table, and a doughnut/chart split — for research comparison
- [x] **DASH-06**: Dashboard shows each caseworker's open and flagged workload to aid allocation

### ALLOC — Allocation

- [x] **ALLOC-01**: Team lead can assign a flagged case to a caseworker
- [x] **ALLOC-02**: Team lead can reassign or unassign a case
- [x] **ALLOC-03**: Allocation state is shown separately from review status, never merged into one indicator
- [x] **ALLOC-04**: Team lead can assign a batch of flagged cases at once

### QUEUE — Caseworker work queue

- [x] **QUEUE-01**: Caseworker sees a single priority-ordered work queue spanning all four processes
- [x] **QUEUE-02**: Each queue item shows its process and task type at a glance
- [x] **QUEUE-03**: Caseworker can distinguish their assigned work from the unallocated pool
- [x] **QUEUE-04**: Caseworker can open a case with everything needed in one place — the org single view plus deep links to the relevant review journey
- [x] **QUEUE-05**: Caseworker can filter and sort the queue
- [x] **QUEUE-06**: Queue shows clear empty and just-actioned states

### E2E — End-to-end journey

- [ ] **E2E-01**: The full journey is demoable: producer submits → system flags risk → team lead → allocate → caseworker queue → open case → action → return
- [ ] **E2E-02**: Completed work leaves the queue when the caseworker returns from a deep-linked action
- [x] **E2E-03**: The new casework area is fully isolated — it does not modify or break CoC main, CoC allocation, or the per-process allocation tools

## Future Requirements

Deferred to a future increment. Tracked but not in the v4.0 roadmap.

### Queue and triage enhancements

- **QUEUE-F1**: "Start next" pull button — caseworker pulls the top-priority case instead of cherry-picking
- **TRIAGE-F1**: Confidence tiers beyond clean / flagged (e.g. normal vs priority review)
- **VIEW-F1**: Role-based saved views and richer queue filters

### Monitoring and reach

- **MON-F1**: Calibration / drift monitoring of the auto-approval rate
- **MON-F2**: PRN-market-shortage monitoring as a live flag signal
- **ORCH-F1**: Cross-team / cross-nation orchestration (devolved personas)
- **APP-F1**: Appeals / resubmission-chain handling in the queue

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Auto-reject / auto-decline of any submission | Regulator always makes the final decision (validated project decision) |
| "Approve all flagged" / one-click clear-the-queue | Recreates rubber-stamping — the failure mode the whole model guards against |
| Confirm-each-clean-one step | Recreates rubber-stamping and review fatigue, which lowers error detection |
| Opaque single risk score with no reasons | Flags must state what was noticed and why (FLAG-02) |
| Manual priority override by team leads | Priority is derived from risk and deadline (validated project decision) |
| Real-time updating dashboard / push notifications | No notification infrastructure; prototype shows trigger points only |
| Per-caseworker performance scoreboard | This is about task completion, not surveillance or oversight metrics |
| Real analysis / auto-approval logic | Design concept — analysis and auto-approval are mocked for user research |
| Producer / CS submission journey | Separate workstream |
| Modifying CoC main, CoC allocation, or per-process allocation tools | Must stay untouched; the casework area deep-links out only (E2E-03) |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FLAG-01 | Phase 30 | Complete |
| FLAG-02 | Phase 30 | Complete |
| FLAG-03 | Phase 30 | Complete |
| FLAG-04 | Phase 30 | Complete |
| AUTO-01 | Phase 34 | Pending |
| AUTO-02 | Phase 34 | Pending |
| AUTO-03 | Phase 34 | Pending |
| AUTO-04 | Phase 34 | Pending |
| AUTO-05 | Phase 34 | Pending |
| DASH-01 | Phase 31 | Complete |
| DASH-02 | Phase 31 | Complete |
| DASH-03 | Phase 31 | Complete |
| DASH-04 | Phase 31 | Complete |
| DASH-05 | Phase 31 | Complete |
| DASH-06 | Phase 31 | Complete |
| ALLOC-01 | Phase 32 | Complete |
| ALLOC-02 | Phase 32 | Complete |
| ALLOC-03 | Phase 32 | Complete |
| ALLOC-04 | Phase 32 | Complete |
| QUEUE-01 | Phase 33 | Complete |
| QUEUE-02 | Phase 33 | Complete |
| QUEUE-03 | Phase 33 | Complete |
| QUEUE-04 | Phase 33 | Complete |
| QUEUE-05 | Phase 33 | Complete |
| QUEUE-06 | Phase 33 | Complete |
| E2E-01 | Phase 35 | Pending |
| E2E-02 | Phase 35 | Pending |
| E2E-03 | Phase 29 | Complete |

**Coverage:**
- v4.0 requirements: 28 total
- Mapped to phases: 28 ✓
- Unmapped: 0 ✓

**By phase:**
- Phase 29 (Scaffold and isolation): E2E-03 — 1
- Phase 30 (Risk-flagging pipeline at scheme scale): FLAG-01, FLAG-02, FLAG-03, FLAG-04 — 4
- Phase 31 (Team-lead dashboard): DASH-01 to DASH-06 — 6
- Phase 32 (Allocation): ALLOC-01 to ALLOC-04 — 4
- Phase 33 (Cross-process caseworker work queue): QUEUE-01 to QUEUE-06 — 6
- Phase 34 (Auto-approval and exception review): AUTO-01 to AUTO-05 — 5
- Phase 35 (End-to-end wiring and isolation verification): E2E-01, E2E-02 — 2

---
*Requirements defined: 2026-06-15*
*Last updated: 2026-06-15 — roadmap created, all 28 requirements mapped to Phases 29-35*
