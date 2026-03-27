---
phase: 04-task-actions
plan: 02
subsystem: ui
tags: [nunjucks, govuk-frontend, action-flows, notification-banner, session-flags, character-count]

# Dependency graph
requires:
  - phase: 04-task-actions
    provides: "Detail pages with Approve/Query/Reject action buttons carrying ref, from, orgId params"
provides:
  - "Complete approve/reject/query action flows for all four task types"
  - "12 confirmation/reason page templates with GOV.UK patterns"
  - "Session-based success and rejection banners on dashboard and org view"
  - "Actioned-task filtering from pending lists using session array"
affects: [05-allocation]

# Tech tracking
tech-stack:
  added: []
  patterns: ["registerActionRoutes pattern for DRY route registration across task types", "Session-based actioned-refs array for prototype task filtering", "Read-and-clear session flag pattern for one-time notification banners"]

key-files:
  created:
    - app/routes/v2/actions.js
    - app/views/v2/registration/approve.njk
    - app/views/v2/registration/reject.njk
    - app/views/v2/registration/query.njk
    - app/views/v2/packaging-data/approve.njk
    - app/views/v2/packaging-data/reject.njk
    - app/views/v2/packaging-data/query.njk
    - app/views/v2/approved-person/approve.njk
    - app/views/v2/approved-person/reject.njk
    - app/views/v2/approved-person/query.njk
    - app/views/v2/org-details/approve.njk
    - app/views/v2/org-details/reject.njk
    - app/views/v2/org-details/query.njk
  modified:
    - app/routes/v2/index.js
    - app/routes/v2/dashboard.js
    - app/views/v2/dashboard.njk
    - app/views/v2/organisation.njk
    - app/views/v2/approved-person/details.njk

key-decisions:
  - "Rejection banner uses default (blue) govukNotificationBanner instead of type:error for consistency with GOV.UK patterns"
  - "Action routes use forEach loop over task type array for DRY registration of 24 route handlers"
  - "Org view redirects to dashboard when all org tasks have been actioned"

patterns-established:
  - "Read-and-clear session flags for one-time action banners on dashboard and org view"
  - "v2-actioned-refs session array for filtering completed tasks from pending lists"
  - "registerActionRoutes(router) pattern for modular action route registration"

requirements-completed: [TASK-02, TASK-03]

# Metrics
duration: 4min
completed: 2026-02-24
---

# Phase 4 Plan 2: Action Flows with Banners and Task Filtering Summary

**Approve/reject/query action flows with 12 confirmation pages, colour-coded notification banners, and actioned-task filtering on dashboard and org view**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-24T11:04:29Z
- **Completed:** 2026-02-24T11:08:04Z
- **Tasks:** 2
- **Files modified:** 18

## Accomplishments
- Created action route module with 24 handlers (GET + POST for approve/reject/query across 4 task types)
- Built 12 confirmation/reason page templates using GOV.UK patterns (button-only approve, character-count reject/query)
- Added session-based notification banners on dashboard and org view with immediate flag clearing
- Implemented actioned-task filtering using v2-actioned-refs session array

## Task Commits

Each task was committed atomically:

1. **Task 1: Create action routes and confirmation page templates** - `461d830` (feat)
2. **Task 2: Add success banners and actioned-task filtering to dashboard and org view** - `4d6bb42` (feat)

## Files Created/Modified
- `app/routes/v2/actions.js` - Action route module with registerActionRoutes for all task types
- `app/routes/v2/index.js` - Registers action routes alongside dashboard routes
- `app/routes/v2/dashboard.js` - Actioned-task filtering and action banner session flag handling
- `app/views/v2/dashboard.njk` - Notification banner rendering for approve/reject/query outcomes
- `app/views/v2/organisation.njk` - Notification banner rendering for action outcomes
- `app/views/v2/approved-person/details.njk` - Fixed missing personId in action button hrefs
- `app/views/v2/registration/approve.njk` - Approve confirmation page
- `app/views/v2/registration/reject.njk` - Rejection reason page with character count
- `app/views/v2/registration/query.njk` - Query message page with character count
- `app/views/v2/packaging-data/approve.njk` - Approve confirmation page
- `app/views/v2/packaging-data/reject.njk` - Rejection reason page with character count
- `app/views/v2/packaging-data/query.njk` - Query message page with character count
- `app/views/v2/approved-person/approve.njk` - Approve confirmation page with personId
- `app/views/v2/approved-person/reject.njk` - Rejection reason page with personId
- `app/views/v2/approved-person/query.njk` - Query message page with personId
- `app/views/v2/org-details/approve.njk` - Approve confirmation page
- `app/views/v2/org-details/reject.njk` - Rejection reason page with character count
- `app/views/v2/org-details/query.njk` - Query message page with character count

## Decisions Made
- Rejection banner uses default (blue) govukNotificationBanner with titleText "Important" instead of type:"error" -- the GOV.UK notification banner error type is intended for system errors, not user-initiated rejections
- Action routes use a forEach loop over task type array to register all 24 handlers with minimal code duplication
- Org view redirects to dashboard when all tasks for that org have been actioned (no empty org view)
- Approved-person detail page was missing personId in action button hrefs -- fixed as part of Task 1

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed missing personId in approved-person action button hrefs**
- **Found during:** Task 1 (Creating action routes and templates)
- **Issue:** The approved-person details.njk page did not include personId in the Approve/Query/Reject button href query params, meaning the action flow could not disambiguate which person was being actioned
- **Fix:** Added `&personId=` ~ task.personId to all three action button hrefs
- **Files modified:** app/views/v2/approved-person/details.njk
- **Verification:** Template now carries personId through the full action chain
- **Committed in:** 461d830 (Task 1 commit)

**2. [Rule 1 - Bug] Used default banner type for rejection instead of type:"error"**
- **Found during:** Task 2 (Adding banners to templates)
- **Issue:** Plan specified `type: "error"` for rejection banner, but GOV.UK notification banner `type: "error"` is reserved for system errors and validation failures, not successful user actions like rejections
- **Fix:** Used default banner (blue) with titleText "Important" for rejections, preserving green success banners for approvals and queries
- **Files modified:** app/views/v2/dashboard.njk, app/views/v2/organisation.njk
- **Verification:** Banner renders with appropriate styling for each action type

---

**Total deviations:** 2 auto-fixed (2 bugs)
**Impact on plan:** Both fixes improve correctness. PersonId fix ensures approved-person disambiguation works end-to-end. Banner type fix aligns with GOV.UK component guidance.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All action flows complete, Phase 4 objectives fully met
- Ready for Phase 5 (Allocation) which builds on the task management foundation

---
*Phase: 04-task-actions*
*Completed: 2026-02-24*
