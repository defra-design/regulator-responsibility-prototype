---
phase: 09-route-integration-and-validation-ui
plan: 02
subsystem: ui
tags: [companies-house, validation, nunjucks, organisation-page]

# Dependency graph
requires:
  - phase: 09-01
    provides: "Async validation route handler, person-validation.njk include"
provides:
  - "Organisation page with inline CH validation UI for all approved/delegated person tasks"
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [validation-tag-inline, include-per-person-card]

key-files:
  created: []
  modified:
    - app/views/v2/organisation.njk
    - app/views/v2/includes/person-validation.njk

key-decisions:
  - "Validation tags rendered in parent template next to person name, not inside the include — avoids duplicate tags"
  - "Removed duplicate green tag from person-validation.njk since parent template handles all tag colours"
  - "Company status warning placed after org summary section, not repeated per person card"

patterns-established:
  - "Parent template renders status tags; include renders detail content only"

requirements-completed: [CHUI-01, CHUI-02, CHUI-03, CHUI-04, CHUI-05, CHUI-06]

# Metrics
duration: 4min
completed: 2026-03-01
---

# Phase 09 Plan 02: Wire Validation UI into Organisation Page Summary

**Organisation page integrates CH validation tags, comparison banners, officer tables, and company status warnings inline with approved-person review**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-01T21:06:00Z
- **Completed:** 2026-03-01T21:09:42Z
- **Tasks:** 2 (1 auto + 1 human-verify)
- **Files modified:** 2

## Accomplishments
- Company status warning (govukWarningText) displays after org summary for dissolved/inactive companies
- Validation tags (green Verified, yellow Partial match, red No match) rendered inline next to person names in approved-person tab
- person-validation.njk included per person card for detailed match comparison, officer table, and unavailable state
- Removed duplicate green tag from include to avoid double-rendering
- Action buttons (approve/query/reject) remain fully functional in all validation states

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire validation UI into organisation template** - `87c88be` (feat)
2. **Task 2: Visual verification of all validation states** - human checkpoint

## Files Created/Modified
- `app/views/v2/organisation.njk` - Added company status warning, validation tags next to person names, person-validation.njk include per person card
- `app/views/v2/includes/person-validation.njk` - Removed duplicate green Verified tag (parent template now handles all tags)

## Decisions Made
- Tags rendered in parent template rather than inside the include to prevent duplicate display
- Company status warning placed once at org level, not repeated inside each person card
- No custom SCSS additions needed — GOV.UK utility classes sufficient for spacing

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Removed duplicate green tag from include**
- **Found during:** Task 1
- **Issue:** person-validation.njk rendered its own green Verified tag, but the parent template also renders tags for all statuses — this would double-render the green tag
- **Fix:** Removed the green tag block from person-validation.njk, letting the parent template handle all tag rendering consistently
- **Files modified:** app/views/v2/includes/person-validation.njk
- **Verification:** Only one tag appears per person in all states

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Cleaner separation — parent owns tags, include owns detail content. No scope creep.

## Issues Encountered
- None

## User Setup Required
None

## Next Phase Readiness
- All 6 CHUI requirements complete and visually verified
- Phase 09 fully complete — both plans executed and summarised

---
*Phase: 09-route-integration-and-validation-ui*
*Completed: 2026-03-01*
