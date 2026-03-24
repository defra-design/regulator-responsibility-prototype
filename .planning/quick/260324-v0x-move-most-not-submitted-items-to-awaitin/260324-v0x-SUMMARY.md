---
phase: quick
plan: 260324-v0x
subsystem: coc-review
tags: [time-machine, deadline, submission-status]
dependency_graph:
  requires: [certificates.json, coc-utils, session-overrides]
  provides: [post-deadline-cert-movement]
  affects: [certificates-list, awaiting-review-tab, not-submitted-tab]
tech_stack:
  patterns: [session-override-merge, deterministic-sort-slice]
key_files:
  modified:
    - app/routes/v3/mvp-coc.js
decisions:
  - "Keep first 18 certs by orgId sort as not-submitted for realistic post-deadline state"
  - "Merge new overrides with existing accept/cancel overrides via Object.assign to preserve prior actions"
metrics:
  duration: 1min
  completed: 2026-03-24
---

# Quick Task 260324-v0x: Move most not-submitted items to awaiting review on advance-deadline

Advance-deadline handler generates session overrides for 277 of 295 not-submitted certs, moving them to Awaiting review tab with submission date 31 January 2027 and Pending review status. 18 certs remain in Not submitted tab deterministically (first 18 by orgId sort).

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Extend enrichCertificates override merge and generate overrides on advance-deadline | 808d223 | app/routes/v3/mvp-coc.js |

## What Changed

### enrichCertificates override merge (lines 50-65)
- Changed `reviewStatus` assignment to use `|| c.reviewStatus` fallback so deadline overrides (which set reviewStatus to Pending) don't clobber existing values when not present
- Added conditional merge of `submissionStatus` and `submissionDate` from override objects
- Preserves backward compatibility with existing accept/cancel overrides

### advance-deadline POST handler (lines 309-330)
- Replaced simple flag-set with full override generation logic
- Gets base certs with no overrides, filters to not-submitted, sorts by orgId for determinism
- Keeps first 18 as not-submitted, generates overrides for remaining 277
- Each override sets: submissionStatus Submitted, submissionDate 31 January 2027, reviewStatus Pending
- Merges new overrides with existing session overrides to preserve accept/cancel actions
- Still sets DEADLINE_PASSED flag for UI conditional rendering

## Verification Results

- Total not-submitted certs: 295
- Kept in not-submitted tab: 18
- Moved to awaiting review tab: 277
- Node verification script: PASS

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED
