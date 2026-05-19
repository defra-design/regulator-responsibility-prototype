# Milestones

## v3.0 CoC MVP (Shipped: 2026-05-19)

**Phases completed:** 6 phases (22-24, 26-28), 11 plans
**Requirements:** 15/16 complete (REG-01 deferred — Phase 25 dropped)
**Architecture:** All work in `app/views/v3/certificates-of-compliance/` feature folders (mvp, dashboard, allocation, notifications, historical-certificates), shared session keys across folders

**Key accomplishments:**

1. Built MVP scaffold with v3 layout, dedicated regulator index, `coc-utils.js` library, and self-contained `mvp/` feature folder separating the stakeholder deliverable from design exploration
2. Certificate list with tab-based interface, search, and MoJ sortable tables; certificate detail with summary lists, declaration, and materials breakdown
3. Accept and cancel action flows (pre- and post-acceptance, including resubmissions) with reason capture, audit-trail rows, success banners, and resubmission tagging; cancel sets reviewStatus to Pending to simulate resubmission
4. Half-doughnut and big-stat dashboard variants above the certificates list — two design options for stakeholders comparing chart and typography approaches
5. Bulk email notifications for producers with scenario-driven campaign selection, review/send flow, sent history log, and Contacted tags on submissions table and detail
6. Case allocation with session-based orgId allocation map, custom-count distribute settings, team lead overview with workload stats, and caseworker "My cases" workqueue
7. Historical certificates feature with producer organisation search, details interstitial, and 7-year compliance history view
8. Post-deadline time machine toggle (banner, conditional actions, CSV export) and bulk move of not-submitted certs to awaiting review on advance-deadline for scenario testing
9. Copy/download exploration: 3 variants on submissions table (per-row copy, multi-select CSV, multi-select clipboard)
10. Design-history snapshot tooling: per-page (`snapshot-page.js`) and folder-wide (`snapshot:folder` with `.snapshot.json` manifest, internal-link rewriting, GET-style form rewiring, "Snapshot" banner) — surfaced via "View other versions" modal

**Scope changes during milestone:**

- Phase 25 (Public Register and Audit) **dropped** — REG-01 (public register compliance column) moved to deferred; REG-02 (audit trail) shipped in Phase 24 as part of accept/cancel
- Query concept **removed** from v3 CoC after stakeholder feedback — affected tags, email workflow, activity log, action pages (quick task 260320-irb)
- Phases 26–28 **added mid-milestone** — dashboard, bulk email, and case allocation not in original v3.0 scope but became part of the MVP demo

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
