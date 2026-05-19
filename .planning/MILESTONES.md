# Milestones

## v3.0 CoC MVP (Shipped: 2026-05-19)

**Phases completed:** 3 phases, 7 plans, 9 tasks

**Key accomplishments:**

- totalOrgs route data, half-doughnut and big-stat SCSS classes, and two reusable Nunjucks includes for charts and stats dashboard variants
- Two design variant pages (charts and stats) with shared route helper for comparing dashboard approaches
- M3 allocation route file with session-based orgId allocation map, custom-count distribution, team lead overview with stats panel and per-caseworker workload table
- Certificate list with Assigned to column, detail page with Assigned to summary row, and My cases caseworker workqueue with MoJ sortable tables and sub-navigation

---

## v3.0 CoC MVP (Shipped: 2026-05-19)

**Phases completed:** 3 phases, 7 plans, 9 tasks

**Key accomplishments:**

- totalOrgs route data, half-doughnut and big-stat SCSS classes, and two reusable Nunjucks includes for charts and stats dashboard variants
- Two design variant pages (charts and stats) with shared route helper for comparing dashboard approaches
- M3 allocation route file with session-based orgId allocation map, custom-count distribution, team lead overview with stats panel and per-caseworker workload table
- Certificate list with Assigned to column, detail page with Assigned to summary row, and My cases caseworker workqueue with MoJ sortable tables and sub-navigation

---

## v3.0 v3.0 (Shipped: 2026-05-19)

**Phases completed:** 3 phases, 7 plans, 9 tasks

**Key accomplishments:**

- totalOrgs route data, half-doughnut and big-stat SCSS classes, and two reusable Nunjucks includes for charts and stats dashboard variants
- Two design variant pages (charts and stats) with shared route helper for comparing dashboard approaches
- M3 allocation route file with session-based orgId allocation map, custom-count distribution, team lead overview with stats panel and per-caseworker workload table
- Certificate list with Assigned to column, detail page with Assigned to summary row, and My cases caseworker workqueue with MoJ sortable tables and sub-navigation

---

## --milestone CoC MVP (Shipped: 2026-05-19)

**Phases completed:** 3 phases, 7 plans, 9 tasks

**Key accomplishments:**

- totalOrgs route data, half-doughnut and big-stat SCSS classes, and two reusable Nunjucks includes for charts and stats dashboard variants
- Two design variant pages (charts and stats) with shared route helper for comparing dashboard approaches
- M3 allocation route file with session-based orgId allocation map, custom-count distribution, team lead overview with stats panel and per-caseworker workload table
- Certificate list with Assigned to column, detail page with Assigned to summary row, and My cases caseworker workqueue with MoJ sortable tables and sub-navigation

---

## v2.0 Certificate of Compliance (Shipped: 2026-03-19)

**Phases completed:** 7 phases (15-21), 15 plans
**Requirements:** 39/39 complete
**Timeline:** 2026-03-16 to 2026-03-18 (3 days)
**Git range:** 25 commits, 118 files changed, 18,496 insertions
**Architecture:** All work in `views/v3/` and `routes/v3/`, extending existing v3 infrastructure

**Key accomplishments:**

1. Built CoC data foundation with 25 organisations, two-status model (submission + obligation), per-material obligations across 6 material types, and historical compliance records
2. Created 3-tab certificate list interface (Review, Completed, Tracking) with filter panels, MOJ sortable tables, and shared coc-filtering.js library
3. Built certificate detail page with per-material obligation breakdown, Companies House signer validation, and compliance history — everything needed for a decision on one page
4. Implemented approve/query/cancel action flows with session override mechanism, material-specific query forms, and re-submission handling
5. Added non-submission outreach management with activity log, late submission handling, and toggleable scenario mode for user research
6. Built simple allocation system with MOJ multi-select pattern for assigning certificates to regulators
7. Added organisation notes (4 types) and templated email flow (guidance, reminder, query, warning) with 3-step send process and unified activity timeline

---

## v1.2 PRN Obligation Tracking (Shipped: 2026-03-16)

**Phases completed:** 4 phases (11-14), 9 plans
**Requirements:** 14/14 complete

**Key accomplishments:**

1. Mock obligation data with RAG calculator for per-material PRN tracking
2. Dashboard integration with stat cards and obligations table for team leads and caseworkers
3. Per-material obligation view on organisation page with progress bars and RAG tags
4. Single and bulk chase action flows with undo banner pattern

---

## v1.1 Companies House Validation (Shipped: 2026-03-01)

**Phases completed:** 4 phases (7-10), 7 plans
**Requirements:** 15/15 complete

**Key accomplishments:**

1. Companies House API client with mock fallback, caching, and error handling
2. Person validation module with name matching, role mapping, and partial match detection
3. Inline validation UI for approved person reviews with match/mismatch/unavailable states
4. v1.0 integration fixes (allocation seeding, actionedBy audit trail)

---

## v1.0 Case Management Dashboard (Shipped: 2026-02-25)

**Phases completed:** 7 phases (1-6, 10), 13 plans
**Requirements:** 26/26 complete

**Key accomplishments:**

1. v2 version scaffold with priority calculation engine and flat task model
2. Priority-sorted task dashboard with SLA indicators and workload summary
3. Organisation-centric view with tabs and cross-type search
4. Simplified review workflows with action flows and success banners
5. Personal workqueues, allocation, and auto-distribute for team leads
6. RBAC with team/role-based filtering and team lead management view

---
