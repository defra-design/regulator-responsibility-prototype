# Roadmap: pEPR Case Management Dashboard

## Milestones

- ✅ **v1.0 Case Management Dashboard** - Phases 1-6, 10 (shipped 2026-02-25)
- ✅ **v1.1 Companies House Validation** - Phases 7-9 (shipped 2026-03-01)
- 🚧 **v1.2 PRN Obligation Tracking** - Phases 11-14 (in progress)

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

### Phase 1: Foundation and Data Layer
**Goal**: The v2 version exists as an independent scaffold and raw submission data can be transformed into priority-sorted, type-normalised tasks
**Depends on**: Nothing (first phase)
**Requirements**: FOUND-01, FOUND-02, FOUND-03
**Plans**: 2 plans

Plans:
- [x] 01-01-PLAN.md — v2 version scaffold (routes, views, layout, includes, SCSS)
- [x] 01-02-PLAN.md — Case-management utility with TDD (task extraction, urgency calculation, sorting)

### Phase 2: Dashboard
**Goal**: Regulators land on a single page showing all their pending work grouped by type, sorted by urgency, with counts and SLA indicators
**Depends on**: Phase 1
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, TASK-01
**Plans**: 2 plans

Plans:
- [x] 02-01-PLAN.md — Dashboard page with task grouping, card layout, urgency tags, and workload summary
- [x] 02-02-PLAN.md — Detail page placeholders for all four task types with click-through navigation

### Phase 3: Organisation View
**Goal**: Regulators can see all pending tasks for a single organisation on one page and navigate between dashboard, org view, and detail pages with clear context
**Depends on**: Phase 2
**Requirements**: ORG-01, ORG-02, ORG-03, ORG-04
**Plans**: 2 plans

Plans:
- [x] 03-01-PLAN.md — Organisation view page, search on dashboard, and groupTasksByOrg utility
- [x] 03-02-PLAN.md — Context-aware back links and clickable org name on detail pages

### Phase 4: Task Actions
**Goal**: Regulators can complete grant/refuse/accept/reject actions from simplified detail pages and see feedback confirming their action
**Depends on**: Phase 3
**Requirements**: TASK-02, TASK-03
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md — Full detail page content with action buttons and enriched route handlers
- [x] 04-02-PLAN.md — Action flows (approve/reject/query), success banners, and actioned-task filtering

### Phase 5: Allocation
**Goal**: Regulators see only their allocated tasks and can manage task ownership across the team
**Depends on**: Phase 4
**Requirements**: ALLOC-01, ALLOC-02, ALLOC-03, ALLOC-04
**Plans**: 3 plans

Plans:
- [x] 05-00-PLAN.md — Test scaffold for allocation utility
- [x] 05-01-PLAN.md — Allocation utility, caseworker personal workqueue, self-assign, and unassign flow
- [x] 05-02-PLAN.md — Team lead management with real allocations, auto-distribute preview/confirm, and max cap config

### Phase 6: RBAC
**Goal**: Dashboard, org view, and task pages adapt based on the user's team and role
**Depends on**: Phase 5
**Requirements**: RBAC-01, RBAC-02, RBAC-03, RBAC-04, RBAC-05, RBAC-06, RBAC-07, RBAC-08
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md — RBAC foundation: role selector, user context middleware, team-filtered dashboard/org view/search
- [x] 06-02-PLAN.md — Team Lead management view with allocation interface and cross-team request queue

### Phase 10: v1.0 Integration Fixes
**Goal**: Two integration bugs identified by the v1.0 milestone audit are fixed: allocation seeding works on fresh sessions and action audit trail reflects the logged-in user
**Depends on**: Phase 6
**Requirements**: ALLOC-01, TASK-02
**Gap Closure:** Closes gaps from v1.0-MILESTONE-AUDIT.md
**Plans**: 1 plan

Plans:
- [x] 10-01-PLAN.md — Wire initSeedAllocations on fresh session, pass currentUser to setActionFlags for actionedBy

</details>

<details>
<summary>✅ v1.1 Companies House Validation (Phases 7-9) - SHIPPED 2026-03-01</summary>

### Phase 7: API Client and Environment
**Goal**: The prototype can reliably fetch company profiles and officer lists from the real Companies House API, with graceful handling of errors and API unavailability
**Depends on**: Phase 6
**Requirements**: CHAPI-01, CHAPI-02, CHAPI-03, CHAPI-04
**Success Criteria** (what must be TRUE):
  1. System can fetch a company profile by company registration number from the live Companies House API and return structured data (company name, status, registered address)
  2. System can fetch the list of current officers for a company and return structured data (names, roles, appointment dates)
  3. API key is loaded from a .env file and never appears in committed code; the prototype starts without errors when no API key is present
  4. When the Companies House API is unavailable, times out, or returns an error, the system returns a structured error object instead of crashing, and existing prototype functionality continues working
**Plans**: 2 plans

Plans:
- [x] 07-01-PLAN.md — API client module with mock fallback, caching, rate limiting, error handling, and unit tests
- [x] 07-02-PLAN.md — Add companyNumber field to submissions.json and verify full test suite

### Phase 8: Validation Logic
**Goal**: Submitted person data can be automatically compared against Companies House officer records, producing match/mismatch/partial-match results despite format differences between the two data sources
**Depends on**: Phase 7
**Requirements**: CHVAL-01, CHVAL-02, CHVAL-03, CHVAL-04, CHVAL-05
**Success Criteria** (what must be TRUE):
  1. A submitted person name in "Forename Surname" format is correctly matched against a Companies House officer name in "SURNAME, Forename" format (and vice versa), with titles and suffixes stripped
  2. Submitted person roles (e.g. "Director", "Company Secretary") are correctly mapped to their Companies House equivalents via a lookup table
  3. When the company is dissolved or inactive on Companies House, the system flags this as a separate warning distinct from person-level matching
  4. When a person's name matches but their role differs, the system produces a partial-match (amber) result rather than a full mismatch
  5. Validation only runs for persons with type "Approved person" or "Delegated person" and is skipped for Admin and Basic users
**Plans**: 2 plans

Plans:
- [x] 08-00-PLAN.md — Test scaffold for person-validator (TDD RED phase)
- [x] 08-01-PLAN.md — Person validation module: name matching, role mapping, company status, partial match detection

### Phase 9: Route Integration and Validation UI
**Goal**: Regulators see Companies House validation results inline during their existing review workflow, with clear visual distinction between match, mismatch, and unavailable states
**Depends on**: Phase 8
**Requirements**: CHUI-01, CHUI-02, CHUI-03, CHUI-04, CHUI-05, CHUI-06
**Success Criteria** (what must be TRUE):
  1. When reviewing an approved or delegated person whose details match Companies House, the regulator sees a success confirmation with expandable details showing the matched officer record
  2. When a mismatch is found, the regulator sees a warning banner with a side-by-side comparison of submitted data versus Companies House data, plus the full list of current officers for the company
  3. When the company is dissolved or inactive, the regulator sees a distinct warning about company status on the review page
  4. Validation results appear on the approved person detail page and the add-person request review page within the existing workflow, without changing the approve/reject action flow
  5. When the Companies House API is unavailable, the regulator sees an informational message and can still approve or reject normally
**Plans**: 2 plans

Plans:
- [x] 09-01-PLAN.md — Async route handler with CH validation, session caching, officer formatting + shared person-validation.njk include
- [x] 09-02-PLAN.md — Wire validation UI into organisation template + visual verification checkpoint

</details>

### v1.2 PRN Obligation Tracking (In Progress)

**Milestone Goal:** Surface PRN obligation status across the case management prototype so regulators can identify and chase organisations that have not met their recycling evidence requirements.

- [x] **Phase 11: PRN Data Foundation** - Mock obligation data, RAG calculator, SLA config extension (completed 2026-03-10)
- [x] **Phase 12: Pipeline Integration and Dashboard** - PRN data pipeline, dashboard stats, team lead assignment (completed 2026-03-16)
- [x] **Phase 13: Organisation Obligations View** - Per-material obligation table with RAG indicators on org page (completed 2026-03-16)
- [x] **Phase 14: Chase Action Flows** - Single and bulk chase actions with undo banner pattern (completed 2026-03-16)

## Phase Details

### Phase 11: PRN Data Foundation
**Goal**: Obligation data and RAG calculation engine exist so all downstream features have a reliable data contract
**Depends on**: Nothing (extends existing v2 infrastructure)
**Requirements**: PRN-DATA-01, PRN-DATA-02, PRN-DATA-03
**Success Criteria** (what must be TRUE):
  1. A mock obligations data file exists with 15-25 organisations spanning all six material types (plastic, paper/board, glass, aluminium, steel, wood) and all three RAG states (red, amber, green)
  2. A calculator module takes an organisation's obligation data and a reference date, and returns per-material and overall RAG status with percentage-met and days-to-deadline values
  3. SLA config includes PRN evidence thresholds so RAG boundaries are configurable without code changes
**Plans**: 2 plans

Plans:
- [x] 11-01-PLAN.md — SLA config extension and pruned obligation data (20 orgs with prnAcquired tonnages)
- [x] 11-02-PLAN.md — RAG calculator module with TDD (calculateMaterialRAG, getOrgObligations, getObligationSummary)

### Phase 12: Pipeline Integration and Dashboard
**Goal**: PRN obligation data surfaces on team lead and caseworker dashboards with stat cards, obligations table, and team lead assignment controls
**Depends on**: Phase 11
**Requirements**: PRN-INT-01, PRN-INT-02, PRN-INT-03, PRN-INT-04, PRN-DASH-01, PRN-DASH-02
**Success Criteria** (what must be TRUE):
  1. Team lead dashboard shows PRN stat cards with counts of red, amber, and green organisations alongside existing submission stats
  2. Both team lead and caseworker dashboards show a PRN obligations table with red/amber orgs, filtered by team for caseworkers
  3. PRN section does not appear for the enrolment team
  4. Team lead can manually assign a PRN chase org to a caseworker via dropdown
  5. Team lead can auto-distribute all red RAG PRN orgs across caseworkers in bulk
  6. PRN orgs have synthetic reference numbers (PRN-YYYY-orgId) compatible with existing allocation system
**Plans**: 3 plans

Plans:
- [x] 12-01-PLAN.md — Config update (prn-evidence task type) and PRN data pipeline helpers (getOrgObligationsList, filterPrnOrgsForTeam)
- [x] 12-02-PLAN.md — Dashboard route wiring and template (PRN stat cards for team leads, obligations table for both roles)
- [x] 12-03-PLAN.md — Team lead PRN assignment (per-org assign dropdown, bulk auto-distribute for red RAG orgs)

### Phase 13: Organisation Obligations View
**Goal**: Regulators can see an organisation's PRN obligation status at a glance on the organisation page, with per-material detail
**Depends on**: Phase 11
**Requirements**: PRN-ORG-01, PRN-ORG-02, PRN-ORG-03
**Success Criteria** (what must be TRUE):
  1. Organisation page shows a per-material obligation table displaying obligation tonnes vs acquired tonnes for each material
  2. Each material row has a RAG tag indicating whether that material is on track, at risk, or behind
  3. A timeline or progress indicator shows how much evidence has been gathered relative to time remaining in the obligation year
**Plans**: 2 plans

Plans:
- [x] 13-01-PLAN.md — Data model split (awaitingTonnes/acceptedTonnes) and RAG calculator update with enriched return shape
- [x] 13-02-PLAN.md — Dynamic obligation table on organisation page with progress bars, RAG tags, and deadline callout

### Phase 14: Chase Action Flows
**Goal**: Regulators can act on PRN obligations by chasing individual or multiple organisations, completing the end-to-end flow from dashboard to action
**Depends on**: Phase 12, Phase 13
**Requirements**: PRN-TASK-01, PRN-TASK-02
**Success Criteria** (what must be TRUE):
  1. User can click a chase action on an organisation's obligation section and see a success banner with an undo option
  2. User can select multiple amber/red organisations from a list and trigger a bulk chase action
  3. Chased organisations are visually distinguished from un-chased ones (e.g., status tag update or visual indicator)
**Plans**: 2 plans

Plans:
- [ ] 14-01-PLAN.md — Single chase flow with form page, undo, chase status tags, filter tabs, and org page chase UI
- [ ] 14-02-PLAN.md — Bulk chase with checkboxes, select-all, review page, batch processing, and Chase all red shortcut

## Progress

**Execution Order:**
Phases 11 first, then 12 and 13 can run in parallel, then 14 after both complete: 11 → 12 + 13 → 14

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
| 14. Chase Action Flows | 2/2 | Complete   | 2026-03-16 | - |
