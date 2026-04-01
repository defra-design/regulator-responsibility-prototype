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

### v3.0 CoC MVP (Phases 22-25)

- [x] **Phase 22: MVP Scaffold and Data Foundation** - v3 MVP layout, certificates.json data, coc-utils library (completed 2026-03-24)
- [x] **Phase 23: Certificate List and Detail Pages** - Tab-based list with search and sortable tables, detail page with summary lists, declaration, and materials breakdown (completed 2026-03-24)
### Phase 24: Accept and Cancel Actions
- **Goal:** Accept compliance/non-compliance declarations, cancel before and after acceptance with reason and notification
- **Depends on:** Phase 23
- **Requirements:** ACTION-01, ACTION-02, ACTION-03, ACTION-04, ACTION-05, ACTION-06, REG-02
- **Canonical refs:** `app/docs/COC_REQUIREMENTS.md`
- **UI hint:** yes
- **Plans:** 1/2 plans executed
Plans:
- [x] 24-01-PLAN.md — Routes, session keys, accept/cancel handlers, action page templates
- [ ] 24-02-PLAN.md — Detail page buttons, success banners, resubmission tag, audit trail rows

### Phase 25: Public Register and Audit
- **Goal:** Public register compliance status column, regulator ID and timestamp audit trail
- **Depends on:** Phase 24
- **Requirements:** REG-01
- **Canonical refs:** `app/docs/COC_REQUIREMENTS.md`
- **UI hint:** yes

## Progress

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
| 24. Accept and Cancel Actions | v3.0 | 1/2 | In Progress|  |
| 25. Public Register and Audit | v3.0 | 0/0 | Not started | - |

### Phase 26: CoC dashboard progress overview with half-doughnut charts

- **Goal:** Visual progress dashboard above the certificates list showing submission status counts via half-doughnut CSS charts and a big-stats typography variant
- **Requirements:** DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06
- **Depends on:** Phase 25
- **Plans:** 2/2 plans complete

Plans:
- [x] 26-01-PLAN.md — Route totalOrgs variable, SCSS for half-doughnut and big-stat components, reusable Nunjucks includes
- [x] 26-02-PLAN.md — Two variant pages (charts and stats) with dashboard above tab navigation

### Phase 27: Bulk email notifications for producers

- **Goal:** Bulk email notification flow for team leads to send pre-written email campaigns to producers based on certificate/obligation data scenarios, with sent history log and Contacted flags
- **Requirements:** OUT-02
- **Depends on:** Phase 26
- **Plans:** 2/2 plans complete

Plans:
- [x] 27-01-PLAN.md — Route file with SCENARIOS config, select scenario page, review/send page, sent history page
- [x] 27-02-PLAN.md — Dashboard sub-nav integration, Contacted tag on submissions table and detail page

### Phase 28: Case allocation and resource planning

- **Goal:** Team lead case allocation with bulk auto-distribute (custom per-person counts) and ad-hoc MoJ multi-select assignment, plus workload overview with per-caseworker status breakdown and caseworker "My certs" filtered view
- **Requirements:** D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08, D-09, D-10, D-11, D-12, D-13, D-14
- **Depends on:** Phase 27
- **Plans:** 3 plans

Plans:
- [ ] 28-01-PLAN.md — Route file with allocation helpers, SCSS stats classes, team lead overview page
- [ ] 28-02-PLAN.md — Distribute settings/review templates, ad-hoc assign page with MoJ multi-select
- [ ] 28-03-PLAN.md — Certificate list/detail variants with "Assigned to" column, "My certs" caseworker view
