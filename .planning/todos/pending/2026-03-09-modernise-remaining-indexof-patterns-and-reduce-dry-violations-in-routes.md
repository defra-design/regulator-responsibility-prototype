---
created: "2026-03-09T13:01:15.138Z"
title: Modernise remaining indexOf patterns and reduce DRY violations in routes
area: general
files:
  - app/routes/v2/dashboard.js
  - app/routes/v2/management.js
  - app/routes/v2/index.js
  - app/routes/v2/actions.js
  - app/routes/v1/approved-person-applications.js
  - app/routes/v1/packaging-data.js
  - app/lib/case-management.js
---

## Problem

Code review and `/simplify` audit surfaced several pre-existing patterns that reduce maintainability:

1. **Remaining `.indexOf()` patterns** — `rbac.js` was modernised but the same `.indexOf() === -1` and `.indexOf() === 0` patterns exist in dashboard.js (~8 instances), management.js (~3), index.js (~1), and potentially case-management.js. Should use `.includes()` and `.startsWith()` for clarity.

2. **Type mapping duplication** — Task type label mappings (`TASK_TYPE_LABELS`, `TYPE_LABELS`) are defined independently in `actions.js`, `management.js`, `dashboard.js`, and inline in `approved-person-applications.js`. A shared `lib/type-mappings.js` module would centralise these.

3. **`ensureArray` defined twice** in `packaging-data.js` (lines ~37 and ~168). Should be defined once at the top of the file or extracted to `utils/`.

4. **Application object built 4 times** in `approved-person-applications.js` — the same person/submission → application object construction appears in 4 separate route handlers. Should be extracted to a helper function.

## Solution

1. Search-and-replace `.indexOf()` → `.includes()`/`.startsWith()` across all route and lib files
2. Create `app/lib/type-mappings.js` with shared constants, import in each route file
3. Deduplicate `ensureArray` — move to `app/utils/route-utils.js` or define once at file top
4. Extract `buildApplicationObject(person, submission)` helper in approved-person-applications.js
