---
phase: quick-3
plan: 01
subsystem: ui
tags: [govuk, nunjucks, express, undo-pattern]

# Dependency graph
requires:
  - phase: v1.1
    provides: Action routes and organisation page for v2 case management
provides:
  - Direct approve action (no confirmation page) for all four task types
  - Undo approval pattern with session-based reversal
affects: [actions, organisation-page, dashboard]

# Tech tracking
tech-stack:
  added: []
  patterns: [inline-form-post, undo-with-session-reversal]

key-files:
  created: []
  modified:
    - app/routes/v2/actions.js
    - app/views/v2/organisation.njk
    - app/routes/v2/dashboard.js

key-decisions:
  - "Only most recent approval is undoable (overwrite pattern, not stack)"
  - "Undo is a GET route (idempotent reversal, not a form submission)"

patterns-established:
  - "Inline form POST for immediate actions: wrap govukButton in a small form with hidden inputs"
  - "Undo pattern: store reversal data in session on action, provide one-time undo link in success banner"

requirements-completed: [QUICK-3]

# Metrics
duration: 2min
completed: 2026-03-03
---

# Quick Task 3: Replace Approval Confirmation Pages Summary

**Direct-action approve buttons with undo banner replacing four separate confirmation pages**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-03T15:54:22Z
- **Completed:** 2026-03-03T15:56:13Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Removed all four GET approve confirmation routes (registration, packaging-data, approved-person, org-details)
- Converted Approve buttons from `<a href>` links to inline `<form method="post">` submissions
- Added undo-approve GET route for all four task types that reverses the approval
- Success banner now shows "Undo this approval" link after approving
- Separate "Approval has been undone" success banner confirms reversal

## Task Commits

Each task was committed atomically:

1. **Task 1: Convert approve routes from GET+POST confirmation to direct POST action with undo** - `23638c5` (feat)
2. **Task 2: Update org page approve buttons to inline forms and add undo link to success banner** - `08bd56d` (feat)

## Files Created/Modified
- `app/routes/v2/actions.js` - Removed GET approve routes, added undo-approve route, stores undo data in session
- `app/views/v2/organisation.njk` - Inline form approve buttons, undo link in success banner, undo success banner
- `app/routes/v2/dashboard.js` - Passes undoAvailable and undoSuccessBanner to organisation template

## Decisions Made
- Only the most recent approval is undoable (simpler than maintaining a stack)
- Undo uses GET route since it is idempotent and does not require form data

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Approve flow is now single-click from the organisation page
- Reject and query flows remain unchanged (still use confirmation/reason pages)

---
*Quick Task: 3*
*Completed: 2026-03-03*
