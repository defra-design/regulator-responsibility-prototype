---
gsd_state_version: 1.0
milestone: v2.0
milestone_name: Certificate of Compliance
status: completed
stopped_at: Completed 21-03-PLAN.md
last_updated: "2026-03-18T08:53:22.236Z"
last_activity: 2026-03-18 — Completed 21-03 email flow route handlers
progress:
  total_phases: 7
  completed_phases: 7
  total_plans: 15
  completed_plans: 15
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-16)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** v2.0 Certificate of Compliance — Phase 17 in progress

## Current Position

Phase: 21 of 21 (Organisation Notes and Email)
Plan: 3 of 3 complete
Status: Phase 21 complete
Last activity: 2026-03-18 — Completed 21-03 email flow route handlers

## Performance Metrics

**Velocity (v1.0):**
- Total plans completed: 13
- Average duration: 2.7min
- Total execution time: 0.55 hours

**v1.1 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 07 | 01 | 3min | 2 | 5 |
| 07 | 02 | 1min | 2 | 1 |
| 10 | 01 | 2min | 2 | 2 |
| 08 | 00 | 2min | 1 | 1 |
| 08 | 01 | 2min | 2 | 1 |
| 09 | 01 | 3min | 2 | 2 |
| 09 | 02 | 4min | 2 | 2 |

**v1.2 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 11 | 01 | 2min | 2 | 2 |
| 11 | 02 | 3min | 2 | 2 |
| 12 | 01 | 2min | 2 | 2 |
| 12 | 02 | 2min | 2 | 2 |
| 12 | 03 | 2min | 2 | 2 |
| 13 | 01 | 3min | 2 | 2 |
| 13 | 02 | 2min | 2 | 3 |
| 14 | 01 | 3min | 2 | 5 |
| 14 | 02 | 3min | 2 | 4 |

**v2.0 Execution:**

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 15 | 01 | 2min | 1 | 1 |
| 15 | 02 | 2min | 1 | 2 |
| 16 | 01 | 3min | 2 | 4 |
| 16 | 02 | 3min | 2 | 4 |
| 17 | 01 | 3min | 2 | 2 |
| Phase 17 P02 | 5min | 2 tasks | 4 files |
| Phase 18 P01 | 3min | 2 tasks | 2 files |
| Phase 18 P02 | 2min | 2 tasks | 3 files |
| 19 | 01 | 3min | 2 | 5 |
| Phase 19 P02 | 4min | 2 tasks | 5 files |
| 20 | 01 | 2min | 2 | 2 |
| Phase 20 P02 | 1min | 2 tasks | 3 files |
| 21 | 01 | 4min | 2 | 8 |
| Phase 21 P02 | 3min | 2 tasks | 5 files |
| Phase 21 P03 | 2min | 1 tasks | 1 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [v2.0]: CoC lives in v3 folder, separate from v2 case management
- [v2.0]: Two-status model (submission + obligation) — never collapse into single status
- [v2.0]: Portfolio dashboard entry point, not task queue (cohort review, not case-by-case)
- [v2.0]: Per-material obligation breakdown — no flat totals (Reg BR8 prohibits cross-material substitution)
- [v2.0]: Reuse prn-obligations.js, companies-house.js, person-validator.js from v2
- [15-01]: Embedded pre-calculated obligation tonnes — no target lookup table for 2024
- [15-01]: Non-submission orgs include obligationTonnes with acquiredTonnes: 0
- [15-02]: Pure function utility — obligation status derived at read time, never stored in JSON
- [15-02]: Late submissions excluded from auto-approve (require manual review)
- [16-01]: Tab-specific session key prefixes prevent filter state leaking between tabs
- [16-01]: Tracking tab includes ALL orgs (green included) unlike v2 PRN dashboard
- [Phase 16]: Manual govuk-tabs markup for server-driven active tab control
- [Phase 16]: data-sort-value spans for severity-based sorting (not-met=1, partial=2, met=3)
- [17-01]: Signer validated as 'Approved person' type for CH role matching
- [17-01]: Session cache at v3-coc-validation-results[orgId] for CH results
- [17-01]: Phase 18 banner flags pre-wired (coc-just-approved/queried/cancelled)
- [Phase 17]: History outcomes use Met/Not met (not Approved/Queried/Cancelled) to match obligation language
- [Phase 17]: Signer-differs uses govukWarningText for stronger visual emphasis; CH officer table still shows
- [Phase 17]: Auto-approve concept removed from certificate detail header
- [Phase 18]: Session override mechanism modifies cert display without changing JSON data
- [Phase 18]: Query button uses secondary style; cancel uses warning; queried certs get re-review buttons
- [19-01]: Certificates.json is primary data source for tracking (not prn-obligations), ensuring all orgs appear
- [19-01]: Submission status replaces RAG tags on tracking tab (non-submission focus)
- [19-01]: needsAttention threshold: <50% acquired AND <3 months to deadline
- [Phase 19]: Activity log replaces Phase 18 query/cancel detail sections with unified chronological view
- [Phase 19]: Contact button available on all cert states (Pending, Queried, Approved, Cancelled, Not submitted)
- [Phase 19]: Scenario mode converts max 2 non-submitters to Late at read time without modifying JSON
- [20-01]: Allocation stored as orgId-to-regulatorId map in session (v3-coc-allocations), not JSON data
- [20-01]: Round-robin seeding uses first 3 regulators (modulo 3) across 6 certs on first visit
- [20-01]: "unassigned" is a filter value alongside regulator IDs in assigned-to filter group
- [Phase 20]: Manual HTML table replaces govukTable for review tab to support checkbox column
- [21-01]: MoJ sub-nav uses manual HTML with --current modifier class (not MoJ macros)
- [21-01]: Seed data uses === undefined check to avoid resetting on revisit
- [21-01]: Note types: Conversation, Query raised, Decision made, Reminder sent
- [Phase 21]: Contact-producer routes deprecated rather than deleted, template retained for reference
- [Phase 21]: Email templates use getEmailTemplateContent helper with cert and currentUser for personalised defaults
- [Phase 21]: Email flow routes wired with 3-step session pattern; contact-producer deprecated

### Roadmap Evolution

- v1.0: 6 phases (Foundation, Dashboard, Org View, Task Actions, Allocation, RBAC) — all complete
- v1.1: 4 phases (API Client, Validation Logic, Route Integration + UI, Integration Fixes) — all complete
- v1.2: 4 phases (Data Foundation, Pipeline + Dashboard, Org Obligations, Chase Actions) — all complete
- v2.0: 6 phases (Data Foundation + v3 Scaffold, Portfolio Dashboard, Review Page, Actions, Non-submission, Notes + Email)

### Pending Todos

1. Explore organisation-level allocation model (ui)
2. Improve task grouping and priority visual design in org submissions view (ui)
3. Redesign index page with journey-based navigation and experiment labelling (ui)
4. Add organisation comments and progress tracking for CoC workflow (ui)
5. Add email organisation flow for obligations guidance and reminders (ui)

### Blockers/Concerns

None

## Session Continuity

Last session: 2026-03-18T08:50:34.350Z
Stopped at: Completed 21-03-PLAN.md
Resume file: None
