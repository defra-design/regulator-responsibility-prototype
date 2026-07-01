# Deferred Items — Phase 32

## Pre-existing test failures (out of scope for Phase 32)

**Source:** `npm test` output, confirmed pre-existing at Plan 01 Task 1 commit (9611865)

### tests/lib/coc-utils.test.js — getMaterialBreakdown (9 failures)

Tests expect `getMaterialBreakdown({})` and `getMaterialBreakdown(undefined)` to return `[]`, but the function returns an array of 6 material objects with zero values. The function behaviour changed (or tests weren't updated when the function was extended).

**Action needed:** Update `getMaterialBreakdown` to return empty array for empty/undefined input, OR update tests to reflect the function's current intended behaviour. Out of scope for Phase 32.

### tests/lib/prn-obligations.test.js (6 failures)

Pre-existing failures in PRN obligations tests. Not related to casework/allocation work.

**Action needed:** Investigate and fix separately, not in Phase 32 scope.

---

*Logged by Plan 01 executor — 2026-07-01*
