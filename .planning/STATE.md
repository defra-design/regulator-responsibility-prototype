# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-23)

**Core value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks
**Current focus:** Phase 5 - Allocation (Phase 4 complete)

## Current Position

Phase: 5 of 6 (Allocation)
Plan: 0 of 0 in current phase (not yet planned)
Status: Phase 4 verified, Phase 5 not started
Last activity: 2026-02-24 -- Phase 4 gaps closed: inline org view with action buttons, dashboard hero redesign

Progress: [████████░░] 80%

## Performance Metrics

**Velocity:**
- Total plans completed: 8
- Average duration: 2.5min
- Total execution time: 0.35 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 2 | 6min | 3min |
| 02-dashboard | 2 | 4min | 2min |
| 03-organisation-view | 2 | 5min | 2.5min |
| 04-task-actions | 2 | 6min | 3min |

**Recent Trend:**
- Last 5 plans: 03-01 (2min), 03-02 (3min), 04-01 (2min), 04-02 (4min)
- Trend: Steady

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: 5 phases derived from requirement categories -- foundation, dashboard, org view, task actions, allocation
- [Roadmap]: TASK-01 (click-through to detail) assigned to Phase 2 (Dashboard) since it is part of the dashboard navigation capability
- [01-01]: Simplified v2 before-content by removing v1-specific changelog modal and language selector
- [01-01]: v2 footer copied identically from v1 (no changes needed)
- [01-02]: Dual urgency model: deadline-based (registration, packaging-data) and age-based (approved-person, org-details)
- [01-02]: All SLA thresholds configurable via sla-config.json, no magic numbers
- [01-02]: Deduplication by orgId for registration and packaging tasks
- [02-01]: Hardcoded userName as 'Sarah' with TODO for Phase 5 dynamic user
- [02-01]: Pre-format submissionDate in route handler to avoid Date issues in Nunjucks
- [02-01]: Used for-loop in groupTasks to guarantee sort order preservation
- [02-02]: Detail routes co-located in registerDashboardRoutes (not separate module)
- [02-02]: Task lookup rebuilds full task list per request (acceptable for prototype)
- [02-02]: Approved person uses personId query parameter to disambiguate shared refNumbers
- [03-01]: Search uses GET query params for bookmarkable URLs
- [03-01]: Organisation view overrides beforeContent for breadcrumbs (no back link)
- [03-01]: Detail links from org view carry from=org&orgId context params for back navigation
- [03-02]: Detail pages use from=org query param to determine back link destination
- [03-02]: Org name rendered as govuk-link--no-underline for clean heading appearance
- [03-02]: Organisation view converted to GOV.UK tabs for task grouping (user feedback)
- [03-02]: Search UI refined with icon button and bordered container (user feedback)
- [04-01]: Detail pages receive both task (lightweight) and submission (raw) objects as separate template variables
- [04-01]: Used submission.date directly (pre-formatted string) rather than formatting task.submissionDate in route handlers
- [04-01]: Comments include uses hardcoded representative text (no comment data in submissions.json)
- [04-01]: Action button hrefs carry ref, from, and orgId params for context preservation through action flows
- [04-02]: Rejection banner uses default (blue) govukNotificationBanner, not type:error (reserved for system errors)
- [04-02]: Action routes use forEach over task type array for DRY registration of 24 handlers
- [04-02]: Org view redirects to dashboard when all org tasks have been actioned

### Roadmap Evolution

- Phase 6 added: RBAC - ability to change the view based on the team using the tool

### Pending Todos

None yet.

### Blockers/Concerns

- [Research]: Date format "15 Nov 2025" in submissions.json blocks priority calculation -- must be solved in Phase 1
- [Research]: SLA thresholds per task type are assumed uniform (30-day/15-day) -- confirm or make configurable
- [Research]: Session key namespace collisions between v1/v2 -- use v2- prefix convention from day one

## Session Continuity

Last session: 2026-02-24
Stopped at: Phase 4 verified, ready for Phase 5
Resume file: None
