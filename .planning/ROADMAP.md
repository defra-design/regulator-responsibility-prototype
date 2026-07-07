# Roadmap: pEPR Case Management Dashboard

## Milestones

- ✅ **v1.0 Case Management Dashboard** - Phases 1-6, 10 (shipped 2026-02-25)
- ✅ **v1.1 Companies House Validation** - Phases 7-9 (shipped 2026-03-01)
- ✅ **v1.2 PRN Obligation Tracking** - Phases 11-14 (shipped 2026-03-16)
- ✅ **v2.0 Certificate of Compliance** - Phases 15-21 (shipped 2026-03-19)
- ✅ **v3.0 CoC MVP** - Phases 22-24, 26-28 (shipped 2026-05-19, Phase 25 dropped)
- 🚧 **v4.0 Unified casework workflow** - Phases 29-35 (in progress)

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

<details>
<summary>✅ v1.0 Case Management Dashboard (Phases 1-6, 10) - SHIPPED 2026-02-25</summary>

- [x] **Phase 1: Foundation and Data Layer** - v2 scaffold, priority calculation engine, and flat task model (completed 2026-02-24)
- [x] **Phase 2: Dashboard** - Priority-sorted task dashboard with SLA indicators and workload summary (completed 2026-02-24)
- [x] **Phase 3: Organisation View** - Single-page view of all pending tasks for one organisation with navigation (completed 2026-02-24)
- [x] **Phase 4: Task Actions** - Simplified review and action flows that work within dashboard and org view context (completed 2026-02-24)
- [x] **Phase 5: Allocation** - Personal workqueues, task re-allocation, and admin team view (completed 2026-02-25)
- [x] **Phase 6: RBAC** - Team/role-based filtering, team lead management view (completed 2026-02-25)
- [x] **Phase 10: v1.0 Integration Fixes** - Wire initSeedAllocations, connect actionedBy to RBAC, render SLA colour tags on task tables (completed 2026-02-27)

Full details: `.planning/milestones/v1.0-ROADMAP.md`

</details>

<details>
<summary>✅ v1.1 Companies House Validation (Phases 7-9) - SHIPPED 2026-03-01</summary>

- [x] **Phase 7: API Client and Environment** - Companies House API client with mock fallback (completed 2026-02-27)
- [x] **Phase 8: Validation Logic** - Person name matching, role mapping, partial match detection (completed 2026-02-27)
- [x] **Phase 9: Route Integration and Validation UI** - Inline validation results in review workflow (completed 2026-03-01)

Full details: `.planning/milestones/v1.1-ROADMAP.md`

</details>

<details>
<summary>✅ v1.2 PRN Obligation Tracking (Phases 11-14) - SHIPPED 2026-03-16</summary>

- [x] **Phase 11: PRN Data Foundation** - Mock obligation data, RAG calculator, SLA config extension (completed 2026-03-10)
- [x] **Phase 12: Pipeline Integration and Dashboard** - PRN data pipeline, dashboard stats, team lead assignment (completed 2026-03-16)
- [x] **Phase 13: Organisation Obligations View** - Per-material obligation table with RAG indicators on org page (completed 2026-03-16)
- [x] **Phase 14: Chase Action Flows** - Single and bulk chase actions with undo banner pattern (completed 2026-03-16)

Full details: `.planning/milestones/v1.2-ROADMAP.md`

</details>

<details>
<summary>✅ v2.0 Certificate of Compliance (Phases 15-21) - SHIPPED 2026-03-19</summary>

- [x] **Phase 15: CoC Data Foundation** - Mock certificate data with two-status model, per-material obligations, and historical certificates (completed 2026-03-16)
- [x] **Phase 16: Certificate List and Filtering** - Filter panel + MOJ sortable table with 3 tabs (completed 2026-03-17)
- [x] **Phase 17: Certificate Detail Page** - Per-material obligations, CH validation, compliance history (completed 2026-03-17)
- [x] **Phase 18: Certificate Actions** - Approve, query, cancel with session override pattern (completed 2026-03-17)
- [x] **Phase 19: Non-submission, Outreach, and In-year Tracking** - Non-submitter outreach, late submissions, scenario mode (completed 2026-03-17)
- [x] **Phase 20: Simple Allocation** - MOJ multi-select for certificate assignment (completed 2026-03-17)
- [x] **Phase 21: Organisation Notes and Email** - Notes, templated email flow, activity timeline (completed 2026-03-18)

Full details: `.planning/milestones/v2.0-ROADMAP.md`

</details>

<details>
<summary>✅ v3.0 CoC MVP (Phases 22-24, 26-28) - SHIPPED 2026-05-19</summary>

- [x] **Phase 22: MVP Scaffold and Data Foundation** - v3 MVP layout, certificates.json data, coc-utils library (completed 2026-03-24)
- [x] **Phase 23: Certificate List and Detail Pages** - Tab-based list with search and sortable tables, detail page with summary lists, declaration, and materials breakdown (completed 2026-03-24)
- [x] **Phase 24: Accept and Cancel Actions** - Accept declarations, cancel before/after acceptance with reason, notification, resubmission handling, and audit trail rows (completed 2026-03-24)
- [x] **Phase 26: CoC Dashboard Progress Overview** - Half-doughnut and big-stat dashboard variants above the certificates list (completed 2026-03-31)
- [x] **Phase 27: Bulk Email Notifications** - Scenario-driven campaigns, review/send, sent history, Contacted tags (completed 2026-04-01)
- [x] **Phase 28: Case Allocation** - Distribute, assign, team lead overview, caseworker My cases workqueue, historical certificates (completed 2026-04-01)

Phase 25 (Public Register and Audit) dropped — REG-01 deferred. Full details: `.planning/milestones/v3.0-ROADMAP.md`

</details>

### 🚧 v4.0 Unified casework workflow (Phases 29-35)

**Milestone Goal:** Connect the pieces already built into one risk-led casework operating model. The system analyses submissions, compares them to previous years, flags risk, and auto-approves the clean ones — surfacing only what needs human attention to a team-lead dashboard and a single caseworker work queue. Built as a fourth isolated module (own route namespace, views, mock data, `cw-*` session keys) that deep-links out to the org single view and existing per-process review journeys, never modifying or importing from CoC main, CoC allocation, or the per-process allocation tools.

- [x] **Phase 29: Scaffold and isolation** - Lock the casework namespace, route registration, `cw-*` session constants, and persona plumbing before any feature work (prerequisite, no UI) (completed 2026-06-15)
- [x] **Phase 30: Risk-flagging pipeline at scheme scale** - Unified cross-process case record, copied signal engine, auto/flagged split — the shared source of truth (no UI) (completed 2026-06-15)
- [x] **Phase 31: Team-lead dashboard** - Scheme-wide stats across all four processes, auto/flagged split, do-next list, drill-down, caseworker workload, in two visual variants (completed 2026-06-18)
- [x] **Phase 32: Allocation** - Assign, reassign, unassign, and bulk-assign flagged cases, with allocation state kept separate from review status (completed 2026-07-01)
- [x] **Phase 33: Cross-process caseworker work queue** - One priority-ordered queue across all four processes, my-work vs pool, open case via deep link, filter/sort, empty and just-actioned states (completed 2026-07-07)
- [ ] **Phase 34: Auto-approval and exception review** - Auto-approve clean submissions, openable log with per-item basis, spot-check sample, reversal path, orchestration audit trail
- [ ] **Phase 35: End-to-end wiring and isolation verification** - Full journey demoable, queue re-derives after deep-linked actions, existing tools verified untouched

## Phase Details

### Phase 29: Scaffold and isolation

**Goal**: Lock the casework module's namespace, folder structure, route registration, session-key constants, and persona plumbing before any feature work, so isolation and session-key discipline are designed in, not retro-fitted.
**Depends on**: Nothing (first phase of milestone; builds on shipped v3 infrastructure)
**Requirements**: E2E-03
**Success Criteria** (what must be TRUE):

  1. Navigating to `/v3/casework/` renders a casework area served from its own `views/v3/casework/` folder, registered via one line in `routes/v3/index.js`
  2. Switching the `?view=` persona (team-lead / caseworker) renders the matching empty stub
  3. All `cw-*` session-key constants are declared up front and no existing session key (`coc-`, `mvp-coc-`, `m3-`, `mr3-`, `v2-allocations`) is read or written by the new area
  4. CoC main, CoC allocation, and the per-process allocation tools all still load and work unchanged after the new routes are registered

**Plans**: 1 plan

  - [x] 29-01-PLAN.md — Casework scaffold: isolated route module + bare persona stubs + cw- session constants + registration + index link

### Phase 30: Risk-flagging pipeline at scheme scale

**Goal**: Define the unified cross-process case record and run the copied signal engine across all four processes so every downstream surface reads one consistent source of truth, with each flag carrying a plain-language reason.
**Depends on**: Phase 29
**Requirements**: FLAG-01, FLAG-02, FLAG-03, FLAG-04
**Success Criteria** (what must be TRUE):

  1. Every submission across the four processes (packaging data, registration, approved/delegated person, certificate of compliance) is analysed and compared to prior years, producing either no signals or one or more flags (mocked analysis)
  2. Each flag states in plain language what was noticed and why, with a link to verify it — no opaque risk score
  3. The model produces a computable split of auto-approvable (no signals) versus flagged cases, keyed by `<process>-<orgId>-<period>`, with one producer's related signals collapsed to a single case item
  4. Flagged cases are routed to the team lead, and the ±20% variance threshold is presented as a provisional design choice to be signed off, not settled policy

**Plans**: 3 plans

- [x] 30-01-PLAN.md — Create casework-poc.json (~40 producers, ~75/25 clean/flagged, per-process figures + chMatch flag)
- [x] 30-02-PLAN.md — Copy signal engine into casework-engine lib; case model, auto-vs-flagged split, team-lead routing, provisional thresholds
- [x] 30-03-PLAN.md — Dev-only ?debug=cases JSON dump + cw- SESSION_KEYS

### Phase 31: Team-lead dashboard

**Goal**: Give the team lead a scheme-wide view of what needs actioning across all four processes — the cleared majority always visible alongside the flagged minority — with drill-downs into filtered lists and per-caseworker workload to aid allocation, built in two visual variants for research comparison.
**Depends on**: Phase 30
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06
**Success Criteria** (what must be TRUE):

  1. Team lead sees scheme-wide stats on what needs actioning broken down by all four processes
  2. The auto-approved vs flagged split is shown with the total denominator, so the cleared majority stays visible alongside the flagged minority
  3. A nearing-deadline / highest-risk "do this next" list is shown, and each dashboard figure drills down into the matching filtered queue or list
  4. Each caseworker's open and flagged workload is shown to aid allocation, kept distinct from review status
  5. The headline numbers exist in two variants — numeric cards + per-process table, and a doughnut/chart split — both reachable for research comparison

**Plans**: 5 plans
Plans:
**Wave 1**

- [x] 31-01-PLAN.md — Routes + data builders: SESSION_KEYS extension, MOCK_CASEWORKERS, getDashboardData(), getCasesData(), three GET routes
- [x] 31-02-PLAN.md — Shared includes: casework-shell.njk (header/nav), do-next-list.njk, workload-panel.njk

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 31-03-PLAN.md — Variant A dashboard: dashboard.njk + dashboard-headline-cards.njk (stat cards + per-process table)
- [x] 31-04-PLAN.md — Variant B dashboard + SCSS: dashboard--charts.njk + dashboard-doughnut.njk + _casework.scss
- [x] 31-05-PLAN.md — Filtered case list: cases.njk (drill-down target; spine Phase 33 evolves from)

**Cross-cutting constraints:**

- All new copy uses bracketed placeholder tokens

**UI hint**: yes

### Phase 32: Allocation

**Goal**: Let the team lead route flagged work to caseworkers — singly or as a batch — from the dashboard, keying assignment by case and keeping allocation state visibly separate from review status.
**Depends on**: Phase 31
**Requirements**: ALLOC-01, ALLOC-02, ALLOC-03, ALLOC-04
**Success Criteria** (what must be TRUE):

  1. Team lead can assign a flagged case to a caseworker and see a confirmation
  2. Team lead can reassign a case to a different caseworker or unassign it back to the pool
  3. Allocation state (assignee) is shown in its own column, never merged into the review-status indicator
  4. Team lead can select a batch of flagged cases and assign them all at once

**Plans**: 2 plans

Plans:
**Wave 1**

- [x] 32-01-PLAN.md — Allocation logic: pure assign/unassign/batch lib + Jest tests + casework.js routes & session keys

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 32-02-PLAN.md — Allocation UI: caseworker picker page + cases.njk checkbox column, Assign/Change link, banner, toolbar

**UI hint**: yes

### Phase 33: Cross-process caseworker work queue

**Goal**: Give each caseworker one priority-ordered queue spanning all four processes, where every item's process and task type is clear at a glance, assigned work is distinguishable from the pool, and opening a case lands on the full org single view plus a deep link to the relevant review journey.
**Depends on**: Phase 32
**Requirements**: QUEUE-01, QUEUE-02, QUEUE-03, QUEUE-04, QUEUE-05, QUEUE-06
**Success Criteria** (what must be TRUE):

  1. Caseworker sees a single priority-ordered work queue spanning all four processes, with separate assignee and review-status columns
  2. Each queue item shows its process and task type at a glance
  3. Caseworker can distinguish their assigned work from the unallocated pool
  4. Caseworker can open a case into the org single view plus a deep link to the relevant per-process review journey (reuse, not rebuild)
  5. Caseworker can filter and sort the queue, and the queue shows clear empty and just-actioned states

**Plans**: 3 plans
- [x] 33-01-PLAN.md — Pure queue lib (casework-queue.js) + Jest tests (Wave 0/1)
- [x] 33-02-PLAN.md — getQueueData builder + queue route + mark-actioned stub in casework.js
- [x] 33-03-PLAN.md — caseworker.njk sortable work-queue table + empty/just-actioned states
**UI hint**: yes

### Phase 34: Auto-approval and exception review

**Goal**: Make the auto-approval model defensible — clean submissions kept out of the queue, every auto-approval basis browsable in a log, a sample surfaced for spot-checking, a reversal path back into the queue, and every orchestration event recorded in an audit trail.
**Depends on**: Phase 33
**Requirements**: AUTO-01, AUTO-02, AUTO-03, AUTO-04, AUTO-05
**Success Criteria** (what must be TRUE):

  1. Submissions with no risk signals are auto-approved and kept out of the caseworker queue
  2. Team lead can open an auto-approved log showing each auto-approved item and the basis for it
  3. The system surfaces a sample of auto-approved items for the team lead to spot-check
  4. Team lead can pull an auto-approved item back into the queue for review (reversal path)
  5. Flag, auto-approve, assign, claim, and action events are all recorded in an orchestration audit trail

**Plans**: TBD
**UI hint**: yes

### Phase 35: End-to-end wiring and isolation verification

**Goal**: Confirm the whole model walks as one journey — risk to flag to team lead to allocate to queue to open case to action to return — with completed work leaving the queue, drill-downs landing correctly, and the existing deliverables verified untouched.
**Depends on**: Phase 34
**Requirements**: E2E-01, E2E-02
**Success Criteria** (what must be TRUE):

  1. The full journey is demoable end to end: producer submits → system flags risk → team lead → allocate → caseworker queue → open case (org single view + deep link) → action → return
  2. Completed work leaves the queue when the caseworker returns from a deep-linked action, and dashboard drill-downs land on correctly filtered queue views
  3. CoC main, CoC allocation, and the per-process allocation tools are verified still working — no shared route, session key, or include was modified

**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 29 → 30 → 31 → 32 → 33 → 34 → 35

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation and Data Layer | v1.0 | 2/2 | Complete | 2026-02-24 |
| 2. Dashboard | v1.0 | 2/2 | Complete | 2026-02-24 |
| 3. Organisation View | v1.0 | 2/2 | Complete | 2026-02-24 |
| 4. Task Actions | v1.0 | 2/2 | Complete | 2026-02-24 |
| 5. Allocation | v1.0 | 3/3 | Complete | 2026-02-25 |
| 6. RBAC | v1.0 | 2/2 | Complete | 2026-02-25 |
| 7. API Client and Environment | v1.1 | 2/2 | Complete | 2026-02-27 |
| 8. Validation Logic | v1.1 | 2/2 | Complete | 2026-02-27 |
| 9. Route Integration and Validation UI | v1.1 | 2/2 | Complete | 2026-03-01 |
| 10. v1.0 Integration Fixes | v1.0 | 1/1 | Complete | 2026-02-27 |
| 11. PRN Data Foundation | v1.2 | 2/2 | Complete | 2026-03-10 |
| 12. Pipeline Integration and Dashboard | v1.2 | 3/3 | Complete | 2026-03-16 |
| 13. Organisation Obligations View | v1.2 | 2/2 | Complete | 2026-03-16 |
| 14. Chase Action Flows | v1.2 | 2/2 | Complete | 2026-03-16 |
| 15. CoC Data Foundation | v2.0 | 2/2 | Complete | 2026-03-16 |
| 16. Certificate List and Filtering | v2.0 | 2/2 | Complete | 2026-03-17 |
| 17. Certificate Detail Page | v2.0 | 2/2 | Complete | 2026-03-17 |
| 18. Certificate Actions | v2.0 | 2/2 | Complete | 2026-03-17 |
| 19. Non-submission and Outreach | v2.0 | 2/2 | Complete | 2026-03-17 |
| 20. Simple Allocation | v2.0 | 2/2 | Complete | 2026-03-17 |
| 21. Organisation Notes and Email | v2.0 | 3/3 | Complete | 2026-03-18 |
| 22. MVP Scaffold and Data Foundation | v3.0 | 1/1 | Complete | 2026-03-24 |
| 23. Certificate List and Detail Pages | v3.0 | 2/2 | Complete | 2026-03-24 |
| 24. Accept and Cancel Actions | v3.0 | 2/2 | Complete | 2026-03-24 |
| 26. CoC Dashboard Progress Overview | v3.0 | 2/2 | Complete | 2026-03-31 |
| 27. Bulk Email Notifications | v3.0 | 2/2 | Complete | 2026-04-01 |
| 28. Case Allocation | v3.0 | 3/3 | Complete | 2026-04-01 |
| 29. Scaffold and isolation | v4.0 | 1/1 | Complete    | 2026-06-15 |
| 30. Risk-flagging pipeline at scheme scale | v4.0 | 3/3 | Complete    | 2026-06-15 |
| 31. Team-lead dashboard | v4.0 | 5/5 | Complete    | 2026-06-18 |
| 32. Allocation | v4.0 | 2/2 | Complete   | 2026-07-01 |
| 33. Cross-process caseworker work queue | v4.0 | 2/3 | In Progress|  |
| 34. Auto-approval and exception review | v4.0 | 0/TBD | Not started | - |
| 35. End-to-end wiring and isolation verification | v4.0 | 0/TBD | Not started | - |
