# Roadmap: pEPR Case Management Dashboard

## Overview

Transform the v1 flat-list regulator interface into a case management dashboard that surfaces prioritised work and organisation-centric views. The journey starts with a data and scaffolding foundation, builds the two core views (dashboard and organisation), connects task actions through those views, and layers on allocation so regulators see only their work. Five phases, each delivering a testable capability.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation and Data Layer** - v2 scaffold, priority calculation engine, and flat task model (completed 2026-02-24)
- [x] **Phase 2: Dashboard** - Priority-sorted task dashboard with SLA indicators and workload summary (completed 2026-02-24)
- [x] **Phase 3: Organisation View** - Single-page view of all pending tasks for one organisation with navigation (completed 2026-02-24)
- [x] **Phase 4: Task Actions** - Simplified review and action flows that work within dashboard and org view context (completed 2026-02-24)
- [ ] **Phase 5: Allocation** - Personal workqueues, task re-allocation, and admin team view

## Phase Details

### Phase 1: Foundation and Data Layer
**Goal**: The v2 version exists as an independent scaffold and raw submission data can be transformed into priority-sorted, type-normalised tasks
**Depends on**: Nothing (first phase)
**Requirements**: FOUND-01, FOUND-02, FOUND-03
**Success Criteria** (what must be TRUE):
  1. Running `npm run dev` and navigating to /v2 renders a v2 layout page without affecting v1
  2. The case-management utility accepts a submissions array and returns a flat task array with normalised fields (taskType, orgName, orgId, priority, daysWaiting) across all four task types
  3. Tasks are sorted by urgency tier (overdue first, then approaching SLA, then on track) and within each tier by age descending
  4. Each task has a computed colour-coded urgency tier (red/yellow/blue) derived from submission date and configurable SLA thresholds
**Plans**: 2 plans

Plans:
- [ ] 01-01-PLAN.md — v2 version scaffold (routes, views, layout, includes, SCSS)
- [ ] 01-02-PLAN.md — Case-management utility with TDD (task extraction, urgency calculation, sorting)

### Phase 2: Dashboard
**Goal**: Regulators land on a single page showing all their pending work grouped by type, sorted by urgency, with counts and SLA indicators
**Depends on**: Phase 1
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, TASK-01
**Success Criteria** (what must be TRUE):
  1. User sees a dashboard page with task cards grouped by type (registrations, packaging data, approved persons, org details) each showing a count of pending tasks
  2. Within each group, tasks are listed in priority order with the most urgent at the top
  3. Each task displays a colour-coded tag (red/yellow/blue) and a text label showing days waiting (e.g. "23 days")
  4. Dashboard header shows total pending task counts per type as a workload summary
  5. User can click any task to navigate to its detail page
**Plans**: 2 plans

Plans:
- [x] 02-01-PLAN.md — Dashboard page with task grouping, card layout, urgency tags, and workload summary
- [x] 02-02-PLAN.md — Detail page placeholders for all four task types with click-through navigation

### Phase 3: Organisation View
**Goal**: Regulators can see all pending tasks for a single organisation on one page and navigate between dashboard, org view, and detail pages with clear context
**Depends on**: Phase 2
**Requirements**: ORG-01, ORG-02, ORG-03, ORG-04
**Success Criteria** (what must be TRUE):
  1. User can view a single page listing all pending tasks for one organisation across all task types, grouped by type in tabs
  2. User can view organisation context with all pending tasks grouped by type in tabs
  3. User can search by organisation name, org ID, or reference number and get results across all task types
  4. Breadcrumb navigation shows context trail (Dashboard > Organisation) and works correctly
**Plans**: 2 plans

Plans:
- [x] 03-01-PLAN.md — Organisation view page, search on dashboard, and groupTasksByOrg utility
- [x] 03-02-PLAN.md — Context-aware back links and clickable org name on detail pages

### Phase 4: Task Actions
**Goal**: Regulators can complete grant/refuse/accept/reject actions from simplified detail pages and see feedback confirming their action
**Depends on**: Phase 3
**Requirements**: TASK-02, TASK-03
**Success Criteria** (what must be TRUE):
  1. User can grant or refuse a registration, accept or reject packaging data, and accept or reject an approved person application from their respective detail pages
  2. After completing an action, user sees a success notification banner confirming what they did
  3. Detail pages show fewer fields and have action buttons visible without scrolling, compared to v1 equivalents
  4. After completing an action, the user returns to where they came from (dashboard or org view) and the completed task no longer appears in their pending list
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md — Full detail page content with action buttons and enriched route handlers
- [x] 04-02-PLAN.md — Action flows (approve/reject/query), success banners, and actioned-task filtering

### Phase 5: Allocation
**Goal**: Regulators see only their allocated tasks and can manage task ownership across the team
**Depends on**: Phase 4
**Requirements**: ALLOC-01, ALLOC-02, ALLOC-03, ALLOC-04
**Success Criteria** (what must be TRUE):
  1. User's dashboard shows only tasks allocated to them (personal workqueue, not the full shared list)
  2. User can re-allocate a task from their queue to another team member
  3. Admin user can view all tasks across the team, both allocated and unallocated
  4. Admin user can allocate unallocated tasks to specific team members
**Plans**: 3 plans

Plans:
- [ ] 05-00-PLAN.md — Test scaffold for allocation utility (tests/lib/allocation.test.js)
- [ ] 05-01-PLAN.md — Allocation utility, caseworker personal workqueue (My tasks / Unallocated), self-assign, and unassign flow
- [ ] 05-02-PLAN.md — Team lead management with real allocations, auto-distribute preview/confirm, and max cap config

## Progress

**Execution Order:**
Phases execute in numeric order: 1 > 2 > 3 > 4 > 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation and Data Layer | 0/2 | Complete    | 2026-02-24 |
| 2. Dashboard | 2/2 | Complete | 2026-02-24 |
| 3. Organisation View | 2/2 | Complete | 2026-02-24 |
| 4. Task Actions | 2/2 | Complete | 2026-02-24 |
| 5. Allocation | 0/3 | Planned | - |
| 6. RBAC | 2/2 | Complete | 2026-02-25 |

**Note:** Phase 5 (Allocation) remains undelivered. Phase 6 (RBAC) was prioritised and delivered first.

### Phase 6: RBAC - ability to change the view based on the team using the tool

**Goal:** Dashboard, org view, and task pages adapt based on the user's team (Compliance Schemes, Direct Producers, Enrolment) and role (Caseworker, Team Lead), with caseworkers seeing streamlined domain-specific views and team leads accessing a dedicated management view for allocation and workload oversight
**Depends on:** Phase 5
**Requirements:** RBAC-01, RBAC-02, RBAC-03, RBAC-04, RBAC-05, RBAC-06, RBAC-07, RBAC-08
**Success Criteria** (what must be TRUE):
  1. User can select a team and role on a landing page, and the dashboard/management view adapts accordingly
  2. Caseworker dashboard shows only task groups relevant to their team's domain (e.g. Compliance Schemes caseworker sees only CS registrations and packaging data)
  3. Team Lead is directed to a separate management view showing all tasks across all workstreams with allocation and workload distribution
  4. User's team and role are displayed in the header area with a link to change role
  5. Caseworker search defaults to own domain with a toggle to search across all teams
  6. Team Lead can allocate tasks to caseworkers and send cross-team allocation requests
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md -- RBAC foundation: role selector, user context middleware, team-filtered dashboard/org view/search
- [x] 06-02-PLAN.md -- Team Lead management view with allocation interface and cross-team request queue
