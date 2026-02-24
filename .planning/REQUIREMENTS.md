# Requirements: pEPR Case Management Dashboard

**Defined:** 2026-02-23
**Core Value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks -- whether working through their personal queue or focusing on a single organisation.

## v1 Requirements

Requirements for the v2 prototype. Each maps to roadmap phases.

### Dashboard

- [x] **DASH-01**: User can see a personal dashboard showing their allocated tasks grouped by type (registrations, packaging data, approved persons, org details) as cards with counts
- [x] **DASH-02**: Tasks within each group are ordered by priority (oldest/most urgent first based on submission age and SLA proximity)
- [x] **DASH-03**: Each task shows an SLA/age indicator with colour-coded tag (red=overdue, yellow=approaching SLA, blue=on track) and text label showing days waiting
- [x] **DASH-04**: Dashboard header shows total pending task counts per type as a workload summary

### Organisation View

- [x] **ORG-01**: User can view a single page showing all pending tasks for one organisation across all task types
- [x] **ORG-02**: When clicking into a task from the dashboard, the user sees the org context and any other tasks that also need doing for that org
- [x] **ORG-03**: User can search across all task types by organisation name, ID, or reference number
- [x] **ORG-04**: User can navigate using breadcrumbs showing context (Dashboard > Task Type > Organisation)

### Task Actions

- [x] **TASK-01**: User can click through from dashboard or org view to a detail page for any task type
- [ ] **TASK-02**: User sees a success notification banner after completing a grant/refuse/accept/reject action
- [ ] **TASK-03**: Detail pages are simplified compared to v1, with fewer fields and action buttons above the fold

### Allocation

- [ ] **ALLOC-01**: User sees only their allocated tasks on their dashboard (personal workqueue, not shared)
- [ ] **ALLOC-02**: User can re-allocate a task from their queue to another team member
- [ ] **ALLOC-03**: Admin user can view all unallocated and allocated tasks across the team
- [ ] **ALLOC-04**: Admin user can allocate tasks to specific team members

### Foundation

- [x] **FOUND-01**: v2 version scaffold exists with its own routes, views, layout, and SCSS (separate from v1)
- [ ] **FOUND-02**: Priority/SLA calculation utility computes task age and urgency tier from submission dates
- [ ] **FOUND-03**: Submission data is transformed into a flat task model with normalised fields across all task types

## v2 Requirements

Deferred to future iteration. Tracked but not in current roadmap.

### Dashboard Enhancements

- **DASH-05**: User can filter dashboard by task type, status, and urgency level
- **DASH-06**: User can see recently actioned items (last 5-10 completed tasks)

### Search Enhancements

- **SRCH-01**: Search provides auto-suggest as user types organisation name

### Reporting

- **RPT-01**: Admin can see team workload distribution across members

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Real-time notifications or alerts | Adds complexity (polling/WebSockets) with no prototype value. Dashboard IS the "what needs doing" view. |
| Reporting or analytics dashboard | Different user need (oversight vs task completion). Link to Power BI placeholder. |
| Drag-and-drop task reordering | Not a GDS pattern. Accessibility issues. Fixed sort order by priority is the hypothesis. |
| Batch actions (select multiple, action all) | Significant UI complexity. Not a GDS pattern. Unclear if regulators batch-process. |
| Dashboard customisation / saved views | Production feature, not prototype hypothesis. |
| Real authentication or login | Prototype uses session data. Simulated user switching for allocation. |
| Inline quick actions from dashboard | Risky for decision quality -- users may need full detail context. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Pending |
| FOUND-03 | Phase 1 | Pending |
| DASH-01 | Phase 2 | Complete |
| DASH-02 | Phase 2 | Complete |
| DASH-03 | Phase 2 | Complete |
| DASH-04 | Phase 2 | Complete |
| TASK-01 | Phase 2 | Complete |
| ORG-01 | Phase 3 | Complete |
| ORG-02 | Phase 3 | Complete |
| ORG-03 | Phase 3 | Complete |
| ORG-04 | Phase 3 | Complete |
| TASK-02 | Phase 4 | Pending |
| TASK-03 | Phase 4 | Pending |
| ALLOC-01 | Phase 5 | Pending |
| ALLOC-02 | Phase 5 | Pending |
| ALLOC-03 | Phase 5 | Pending |
| ALLOC-04 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 18 total
- Mapped to phases: 18
- Unmapped: 0

---
*Requirements defined: 2026-02-23*
*Last updated: 2026-02-23 after roadmap creation*
