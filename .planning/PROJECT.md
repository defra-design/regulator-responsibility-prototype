# pEPR Regulator Case Management Prototype

## What This Is

A GOV.UK Prototype Kit application exploring regulator workflows for the pEPR (Extended Producer Responsibility) service. The prototype provides a unified case management dashboard (v2) with priority-sorted task queues, organisation views, allocation, and RBAC, plus a certificate of compliance review tool (v3) for managing annual CoC submissions with per-material obligation evidence, outreach management, and templated communication. Built for user research with UK regulator agencies (EA, SEPA, NRW, DAERA).

## Core Value

Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks — whether working through a queue or focusing on a single organisation.

## Current Milestone: v4.0 Unified casework workflow

**Goal:** Connect the pieces already built into one risk-led casework operating model — the system analyses submissions, compares them to previous years, flags risk, and auto-approves the clean ones, surfacing only what needs human attention to a team lead dashboard and a single caseworker work queue.

**Target features:**
- Team lead dashboard — scheme-wide stats on what needs actioning across all four processes (packaging data, registration, approved/delegated person, certificate of compliance), showing where the issues are and assigning flagged work to caseworkers
- Caseworker work queue — one priority-ordered list across all four processes, with task type and priority clear, opening each case with everything in one place
- Risk-led flagging pipeline — submissions analysed and compared to prior years, risk flagged, flagged work routed to the team lead (reuses the org single view POC signal engine at scheme scale)
- Auto-approval of clean submissions — clean items kept out of the queue; dashboard shows the auto-approved vs flagged split; team lead can open an auto-approved log to spot-check
- End-to-end journey wired together — risk → flag → team lead → allocate → caseworker queue → open case (org single view + deep links to existing review journeys) → action

**Key context:**
- Two roles: team lead (scheme oversight and allocation) and caseworker (does the compliance and submission work)
- New isolated casework area (own route namespace, views, and mock data/session keys); must not modify or break `certificates-of-compliance/main/`, `certificates-of-compliance/allocation/`, or the other per-process allocation tools
- Deep case detail reuses the org single view and deep-links to existing review journeys — not rebuilt per process
- Design concept for user research — system analysis and auto-approval are mocked, not production logic

## Requirements

### Validated

<!-- Shipped and confirmed valuable -->

- ✓ Registration submission review, grant and refuse — v1
- ✓ Packaging data submission review, accept and reject — v1
- ✓ Approved person application review, accept and reject — v1
- ✓ Organisation details submission review, accept and reject — v1
- ✓ Filtering and searching submissions — v1
- ✓ Organisation and approved person management (search, remove, invite) — v1
- ✓ Task-based dashboard with priority ordering and SLA indicators — v1.0
- ✓ Organisation-centric view with tabs and cross-type search — v1.0
- ✓ Simplified review workflows with fewer clicks — v1.0
- ✓ Full end-to-end journey: dashboard → task → action → update — v1.0
- ✓ Personal workqueues, task allocation, and auto-distribute — v1.0
- ✓ RBAC: team/role-based filtering, team lead management view — v1.0
- ✓ Automated Companies House validation for approved/delegated person reviews — v1.1
- ✓ Automated Companies House validation for add person requests — v1.1
- ✓ Match/mismatch UI for Companies House validation — v1.1
- ✓ PRN obligation tracking with per-material RAG indicators — v1.2
- ✓ Dashboard PRN stat cards and obligations table — v1.2
- ✓ Single and bulk PRN chase actions — v1.2
- ✓ Certificate list with 3-tab interface and filter panels — v2.0
- ✓ Certificate detail with per-material obligation breakdown and CH validation — v2.0
- ✓ Certificate actions: approve, query (material-specific), cancel with reason — v2.0
- ✓ Non-submission identification and outreach management — v2.0
- ✓ In-year PRN obligation tracking with needs-attention flags — v2.0
- ✓ Simple allocation with MOJ multi-select pattern — v2.0
- ✓ Organisation notes and templated email flow — v2.0
- ✓ MVP certificate list with tab interface, search, and sortable tables — v3.0
- ✓ MVP certificate detail with summary lists, declaration, and materials breakdown — v3.0
- ✓ Accept and cancel actions with reason, resubmission handling, and audit trail rows — v3.0
- ✓ Cancellation notification (pre- and post-acceptance) — v3.0
- ✓ Regulator ID and timestamp audit trail — v3.0
- ✓ CoC dashboard progress overview (half-doughnut and big-stats variants) — v3.0
- ✓ Bulk email notifications with scenarios, review/send, sent history, and Contacted tags — v3.0
- ✓ Case allocation: distribute, assign, team lead overview, caseworker My cases workqueue — v3.0
- ✓ Historical certificates: producer search, organisation interstitial, 7-year compliance history — v3.0
- ✓ Design-history snapshot tooling (per-page and folder-wide) with variants modal — v3.0
- ✓ Team lead scheme-wide dashboard across all four submission processes — v4.0 (Phase 31)

### Active

<!-- v4.0 Unified casework workflow — see REQUIREMENTS.md for REQ-IDs -->

- [ ] Cross-process caseworker work queue with priority ordering
- [ ] Risk-led flagging pipeline (analyse, compare to prior years, flag)
- [ ] Auto-approval of clean submissions with audit log
- [ ] End-to-end casework journey: risk → flag → allocate → queue → action

### Deferred

- [ ] **REG-01** Public register compliance status column — Phase 25 dropped during v3.0; public-register output is a separate workstream from the regulator-facing prototype

### Out of Scope

- Manual priority assignment by managers — priority is derived from age/SLA
- Real authentication or login — prototype uses session data only
- Reporting or analytics dashboards — this is about task completion, not oversight
- Companies House validation for person removal requests — removal doesn't need external verification
- Auto-reject on mismatch — regulator always makes the final decision
- Real PRN marketplace integration — prototype uses mock data to simulate obligations
- PRN purchasing/trading functionality — prototype shows obligation status only, not transactions
- Public register beyond a status column — public-facing output, not part of regulator prototype
- Power BI report — separate deliverable aligned with data team
- Scheme per-member drill-down — unknown if member-level data will be available
- Producer/CS submission journey — separate workstream

## Context

Shipped v3.0 with 4 versions in the prototype:
- **baseline/v1**: Original task-based submission management (registrations, packaging data, approved persons, org details)
- **v2**: Case management dashboard with priority ordering, org views, allocation, RBAC, Companies House validation, PRN obligation tracking
- **v3**: Certificate of compliance review tool — exploration folder (3-tab list, per-material obligations, actions, outreach, allocation, notes, email) **plus** dedicated MVP feature folders (`mvp`, `dashboard`, `allocation`, `notifications`, `historical-certificates`) for the stakeholder-ready deliverable

Tech stack: GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5.13.0, MoJ Frontend v8.
Shared libraries: `lib/companies-house.js`, `lib/person-validator.js`, `lib/prn-obligations.js`, `lib/coc-filtering.js`, `lib/coc-utils.js`, `lib/allocation.js`, `lib/rbac.js`.
Design-history tooling: per-page (`scripts/snapshot-page.js`) and folder-wide (`npm run snapshot:folder` with `.snapshot.json` manifest) snapshot capture, surfaced via "View other versions" modal.

## Constraints

- **Tech stack**: GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5, MoJ Frontend v8 — no changes to the stack
- **Versioning**: baseline, v1, v2, v3 all coexist. Future work may extend v2/v3 or create new versions
- **Scope**: Prototype for user research, not production code

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Case management over task lists | Current flat link list prevents prioritisation and cross-task visibility | ✓ Good |
| Age/SLA-based priority | Simpler than manual assignment, testable hypothesis about what regulators need | ✓ Good |
| Single org page (not tabbed) | Users want to see everything for an org at once without switching tabs | ✓ Good |
| Simplify detail pages | Too many clicks in v1 to complete a task — reduce steps | ✓ Good |
| New v2 version folder | Keep experimental work separate from validated v1 prototype | ✓ Good |
| Real Companies House API | Free public API, more realistic than stubbed data for user research | ✓ Good |
| Mock mode when no API key | Prototype works without CH API setup — auto-activates when key absent | ✓ Good |
| Notes feature | Case notes for audit trail during review workflow | ✓ Good |
| New v3 folder for CoC | CoC is a distinct prototype with its own data model, not an extension of v2 case management | ✓ Good |
| Obligation first, certificate second | Research shows certificate is a formality; the real work is obligation verification | ✓ Good |
| Two-status model | Procedural (submitted?) and substantive (obligations met?) shown separately | ✓ Good |
| Session override for actions | Modify cert display without changing JSON data — keeps mock data reusable | ✓ Good |
| Tab-specific filter session keys | Prevent filter state leaking between Review/Completed/Tracking tabs | ✓ Good |
| Activity log over action sections | Unified chronological timeline replaces separate query/cancel detail sections | ✓ Good |
| MoJ sub-nav on cert detail | Organise Materials, Signer, History, Activity into navigable sections | ✓ Good |
| Templated email with edit step | Pre-populated templates with free-text editing balance consistency and flexibility | ✓ Good |
| MVP section within v3 | Keeps exploration and MVP prototypes coexisting — stakeholders see the deliverable, team retains design exploration evidence | ✓ Good |
| Feature folders inside MVP (dashboard, allocation, notifications, historical-certificates) | Each feature self-contained and demoable independently while sharing session keys with mvp | ✓ Good |
| Drop Phase 25 (Public Register column) | Public register is a separate workstream from the regulator-facing prototype; REG-01 deferred | ✓ Good |
| Remove query concept from v3 CoC | Stakeholder feedback: query/cancel are the same action; simpler model with accept/cancel only | ✓ Good |
| Folder-wide snapshot tooling | Per-page snapshots lose the journey context stakeholders need to assess flows; folder bundles preserve the journey with rewired links | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-18 — Phase 31 complete: team-lead casework dashboard surfacing the Phase 30 risk-flagged split — scheme-wide auto/flagged stats across all four processes, a do-next list, drill-down into a filtered case list, and caseworker workload, in two visual variants (numeric cards + doughnut). DASH-01–06 validated; allocation follows in Phase 32.*
