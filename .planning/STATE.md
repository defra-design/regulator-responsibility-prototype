---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Companies House Validation
status: unknown
last_updated: "2026-03-03T15:56:13Z"
progress:
  total_phases: 9
  completed_phases: 9
  total_plans: 19
  completed_plans: 19
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-27)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** Phase 09 - Route Integration and Validation UI (in progress)

## Current Position

Phase: 09 (Route Integration and Validation UI) — in progress
Plan: 09-01 (wave 1) — complete
Status: Async CH validation wired into organisation route, shared validation include created
Last activity: 2026-03-03 - Completed quick task 3: Replace approval confirmation pages with direct-action approve + undo

Progress (Phase 09): [█████░░░░░] 50% (1/2 plans)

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

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.

- v1.1: Real Companies House API (not stubbed) — more realistic for user research
- v1.1: Company number for lookup — more reliable than name search
- v1.1: Flag mismatches, don't auto-reject — regulator retains decision authority
- v1.1: Mock mode auto-activates when API key absent — prototype works without setup
- v1.1: Response wrapper pattern { success, data, error, meta } — consistent across all modes
- v1.1: companyNumber field separate from orgId — bridges submission data to CH API lookups
- v1.1: Sequential company numbers from 70000001 for non-mapped orgs
- [Phase 10]: Keep Caseworker fallback in actionedBy for safety when currentUser is undefined
- [Phase 08]: buildCompanyStatus takes (profileResult, submittedName) to match test contract
- [Phase 08]: Unmapped roles produce amber with descriptive reason rather than red
- [Phase 09]: Try/catch wraps validation block only, not entire handler — graceful degradation
- [Phase 09]: formattedMatchedName pre-computed in route handler for template simplicity

### Roadmap Evolution

- v1.0: 6 phases (Foundation, Dashboard, Org View, Task Actions, Allocation, RBAC) — all complete
- v1.1: 3 phases (API Client, Validation Logic, Route Integration + UI) — ready to plan

### Pending Todos

None yet.

### Blockers/Concerns

- API key registration needed before Phase 7 can be completed (verify developer portal is current)
- Company numbers in submissions.json may include fictitious numbers — verify against live API early

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 1 | Fix person status tag on organisation page to show review status instead of submission status | 2026-03-02 | 84ce057 | [1-fix-person-status-tag-on-organisation-pa](./quick/1-fix-person-status-tag-on-organisation-pa/) |
| 2 | Fix org page submission status shows per-person applicationStatus; CH match row shown for all person types | 2026-03-02 | d4f4d49 | [2-fix-org-page-submission-status-shows-per](./quick/2-fix-org-page-submission-status-shows-per/) |
| 3 | Replace approval confirmation pages with direct-action approve + undo banner | 2026-03-03 | 08bd56d | [3-replace-approval-confirmation-pages-with](./quick/3-replace-approval-confirmation-pages-with/) |

## Session Continuity

Last session: 2026-03-03
Stopped at: Completed quick task 3 — direct-action approve with undo banner
Resume file: None
