# Roadmap: pEPR Case Management Dashboard

## Milestones

- ✅ **v1.0 Case Management Dashboard** - Phases 1-6, 10 (shipped 2026-02-25)
- ✅ **v1.1 Companies House Validation** - Phases 7-9 (shipped 2026-03-01)
- ✅ **v1.2 PRN Obligation Tracking** - Phases 11-14 (shipped 2026-03-16)
- ✅ **v2.0 Certificate of Compliance** - Phases 15-21 (shipped 2026-03-19)
- 🚧 **v3.0 CoC MVP** - Phases 22-25 (in progress)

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

### v3.0 CoC MVP (In Progress)

**Milestone Goal:** Stakeholder-ready MVP prototype for Certificate of Compliance within v3, scoped to Increment 1 product requirements. Clean namespace isolation from the existing v3 exploration prototype.

- [x] **Phase 22: MVP scaffold and data foundation** - Route module, view folder, session namespace, and curated data whitelist (completed 2026-03-24)
- [ ] **Phase 23: Certificate list and detail pages** - List with met/not-met sorting and detail with per-material obligations, contacts, and signer
- [ ] **Phase 24: Accept and cancel actions** - Accept and cancel flows with audit trail, resubmission handling, and cancellation notification
- [ ] **Phase 25: Public register** - Compliance status column derived from live session state

## Phase Details

### Phase 22: MVP scaffold and data foundation
**Goal**: MVP infrastructure is isolated from the exploration prototype with no session pollution, URL collisions, or route conflicts
**Depends on**: Nothing (first phase of v3.0)
**Requirements**: None (foundation phase -- enables all subsequent phases)
**Success Criteria** (what must be TRUE):
  1. Navigating to `/v3/mvp/coc/` renders a page without errors and without affecting any exploration prototype page
  2. The MVP route module is registered in `routes/v3/index.js` and all MVP paths contain `/mvp/coc/`
  3. All MVP session keys use the `mvp-coc-` prefix, confirmed by inspecting the constants block in the route file
  4. A curated subset of organisations from `certificates.json` loads correctly with a mix of submission statuses and obligation outcomes
**Plans:** 1/1 plans complete

Plans:
- [ ] 22-01-PLAN.md -- MVP route module, view scaffold, regulator-index entry point

### Phase 23: Certificate list and detail pages
**Goal**: Regulators can browse all certificates and drill into any one to see the full compliance picture
**Depends on**: Phase 22
**Requirements**: LIST-01, LIST-02, LIST-03, LIST-04, DETAIL-01, DETAIL-02, DETAIL-03, DETAIL-04
**Success Criteria** (what must be TRUE):
  1. Regulator can view a list page showing every certificate/statement with its submission status and obligation met/not-met status
  2. Regulator can sort the list by met/not-met status to prioritise review
  3. Regulator can click into a certificate and see the declaration of compliance with per-material obligation breakdown
  4. Regulator can see the contact details and approved person (signer) on the certificate detail page
  5. Regulator can navigate back to the list from the detail page
**Plans:** 2 plans

Plans:
- [ ] 23-01-PLAN.md -- Route handlers with tab filtering/search/enrichment + list page template
- [ ] 23-02-PLAN.md -- Certificate detail page template + materials table include

### Phase 24: Accept and cancel actions
**Goal**: Regulators can accept or cancel declarations (including resubmissions) with a full audit trail recorded for every action
**Depends on**: Phase 23
**Requirements**: ACTION-01, ACTION-02, ACTION-03, ACTION-04, ACTION-05, ACTION-06, REG-02
**Success Criteria** (what must be TRUE):
  1. Regulator can accept a declaration of compliance or non-compliance, and the list page reflects the updated status
  2. Regulator can accept a resubmitted declaration and the list page reflects the updated status
  3. Regulator can cancel a declaration (before or after acceptance) by providing a reason, and a confirmation page shows that a cancellation notification will be sent
  4. Regulator can cancel a resubmitted declaration before acceptance with a reason
  5. Every accept and cancel action records the regulator ID, date, and timestamp in the audit trail
**Plans**: TBD
**UI hint**: yes

### Phase 25: Public register
**Goal**: The public register reflects live compliance status derived from accept and cancel actions taken during the session
**Depends on**: Phase 24
**Requirements**: REG-01
**Success Criteria** (what must be TRUE):
  1. Regulator can view a public register page showing compliance status for each producer/CS (whether obligations were met and whether a certificate/statement was provided)
  2. Accepting or cancelling a certificate in the MVP updates the compliance status shown on the public register within the same session
**Plans**: TBD
**UI hint**: yes

## Progress

**Execution Order:**
Phases execute in numeric order: 22 -> 23 -> 24 -> 25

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
| 22. MVP scaffold and data foundation | v3.0 | 0/1 | Complete    | 2026-03-24 |
| 23. Certificate list and detail pages | v3.0 | 0/2 | Not started | - |
| 24. Accept and cancel actions | v3.0 | 0/0 | Not started | - |
| 25. Public register | v3.0 | 0/0 | Not started | - |
