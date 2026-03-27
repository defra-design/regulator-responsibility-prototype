---
phase: 05-allocation
verified: 2026-02-26T14:30:00Z
status: passed
score: 13/13 must-haves verified
re_verification: false
---

# Phase 05: Allocation Verification Report

**Phase Goal:** Session-persisted allocation model with caseworker personal workqueue and team lead auto-distribute
**Verified:** 2026-02-26T14:30:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | Test file exists and runs green with npx jest tests/lib/allocation.test.js | VERIFIED | 25/25 tests pass, all 7 function groups |
| 2  | Tests cover allocationKey, getAllocation, setAllocation, removeAllocation, getMemberWorkload, initSeedAllocations, autoDistribute | VERIFIED | All 7 describe blocks present in tests/lib/allocation.test.js |
| 3  | Tests verify cap enforcement and team-boundary constraints in autoDistribute | VERIFIED | "respects maxCap", "returns empty when all at cap" test cases confirmed |
| 4  | Caseworker dashboard shows "My tasks" section with allocated tasks | VERIFIED | dashboard.njk line 141: "My tasks" heading, myTasks array rendering |
| 5  | Caseworker dashboard shows "Unallocated tasks" section below divider | VERIFIED | dashboard.njk line 294: "Unallocated tasks ({{ unallocatedTasks \| length }})" |
| 6  | Dashboard stat cards reflect caseworker personal task counts only | VERIFIED | myTypeCounts passed to template separately from total typeCounts |
| 7  | Caseworker can self-assign an unallocated task | VERIFIED | POST /self-assign route with cap enforcement calls setAllocation |
| 8  | Caseworker can unassign a task with free text reason | VERIFIED | GET/POST /unassign routes, unassign.njk textarea, removeAllocation call |
| 9  | Context-aware return after unassign (org view or dashboard) | VERIFIED | POST /unassign counts remainingForOrg, redirects conditionally |
| 10 | Fresh session seeds realistic allocation deterministically | VERIFIED | initSeedAllocations called in dashboard GET when v2-allocations is undefined |
| 11 | Team lead management view shows real allocation counts | VERIFIED | simulateAllocation removed; getMemberWorkload reads v2-allocations session key |
| 12 | Team lead can auto-distribute with preview/confirm flow | VERIFIED | POST /management/distribute, GET /management/distribute-review, POST /management/distribute-confirm |
| 13 | Team lead can configure max allocation cap | VERIFIED | POST /management/set-cap route; maxAllocation passed to template |

**Score:** 13/13 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `tests/lib/allocation.test.js` | Unit tests for all allocation utility functions | VERIFIED | 337 lines, 25 test cases, 7 describe blocks |
| `app/lib/allocation.js` | Allocation utility: allocationKey, getAllocation, setAllocation, removeAllocation, getMemberWorkload, getMemberIdForUser, initSeedAllocations, autoDistribute | VERIFIED | 194 lines, all 8 functions exported |
| `app/views/v2/unassign.njk` | Unassign reason page with textarea and submit | VERIFIED | 57 lines, govukTextarea, hidden task-key + org-id inputs, posts to /v2/unassign |
| `app/views/v2/management/distribute-review.njk` | Auto-distribute preview page with per-person summary and drill-down | VERIFIED | 92 lines, govukDetails per member, confirm + cancel actions, remainingUnallocated inset |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| tests/lib/allocation.test.js | app/lib/allocation.js | require('../../app/lib/allocation') | WIRED | Line 3; all 7 function exports destructured |
| app/routes/v2/dashboard.js | app/lib/allocation.js | require('../../lib/allocation') | WIRED | Line 17; imports allocationKey, getAllocation, getMemberIdForUser, initSeedAllocations, getMemberWorkload, setAllocation, removeAllocation |
| app/routes/v2/actions.js | app/lib/allocation.js | removeAllocation | WIRED | Line 14 import; line 114 call in setActionFlags |
| app/lib/rbac.js | app/data/team-config.json | attachCurrentUser sets memberId from team-config member lookup | WIRED | Lines 83-85: looks up first member of role, sets memberId on currentUser |
| app/routes/v2/management.js | app/lib/allocation.js | require('../../lib/allocation') for real workload and auto-distribute | WIRED | Line 17; imports allocationKey, getMemberWorkload, autoDistribute |
| app/routes/v2/management.js | v2-allocations session key | reads real allocations instead of simulateAllocation() | WIRED | Line 123: var allocations = (req.session.data && req.session.data['v2-allocations']) \|\| {} |
| app/routes/v2/management.js | v2-proposed-allocations session key | stores/reads proposed auto-distribution awaiting confirmation | WIRED | Lines 127-128 (read), 569 (write), 664 (merge on confirm), 674 (delete on cancel) |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| ALLOC-01 | 05-01 | User sees only their allocated tasks on their dashboard | SATISFIED | Dashboard splits pendingTasks into myTasks (allocated to memberId) and unallocatedTasks. Stat cards use myTypeCounts. |
| ALLOC-02 | 05-01 | User can re-allocate a task from their queue to another team member | SATISFIED | Unassign flow (GET/POST /unassign) removes allocation via removeAllocation and returns task to unallocated pool with context-aware redirect |
| ALLOC-03 | 05-02 | Admin user can view all unallocated and allocated tasks across the team | SATISFIED | Management GET builds teamWorkload with real allocationKey reads; passes allocatedCount and unallocatedCount per team; simulateAllocation removed |
| ALLOC-04 | 05-02 | Admin user can allocate tasks to specific team members | SATISFIED | Individual allocation (GET/POST /management/allocate) persists to v2-allocations. Auto-distribute (POST /management/distribute → review → POST /management/distribute-confirm) merges proposed into real allocations. |

No orphaned requirements — all four ALLOC requirements claimed by plans and evidenced in code.

---

### Anti-Patterns Found

No anti-patterns detected. Scanned:
- `app/lib/allocation.js` — return null / return {} are legitimate guard returns, not stubs
- `app/routes/v2/dashboard.js` — no TODO/FIXME/placeholder
- `app/routes/v2/management.js` — no TODO/FIXME/placeholder; simulateAllocation confirmed absent
- `app/views/v2/unassign.njk` — substantive page with real form and task context
- `app/views/v2/management/distribute-review.njk` — substantive page with govukDetails per member and task tables

---

### Human Verification Required

The following behaviours cannot be verified by static analysis and require manual walkthrough:

#### 1. Caseworker workqueue split on first load

**Test:** Start a fresh prototype session (clear cookies / new private window). Go to /v2/role-select, select Compliance Schemes + Caseworker. Navigate to /v2/dashboard.
**Expected:** "My tasks" section shows tasks seeded to Sarah Sheridan (cs-cw-01) in a deterministic round-robin pattern. "Unallocated tasks" section shows the rest. Stat cards reflect personal counts only.
**Why human:** Session seeding depends on runtime session state, not statically verifiable.

#### 2. Self-assign moves task to My tasks with banner

**Test:** As caseworker, click the self-assign link on an unallocated task.
**Expected:** Task disappears from "Unallocated tasks" and appears under "My tasks". A green notification banner confirms the assignment.
**Why human:** POST redirect and DOM state change requires browser interaction.

#### 3. Unassign with context-aware return

**Test:** Navigate to an org view as caseworker. Click "Unassign" on an allocated task. Enter a reason and submit.
**Expected (org has other tasks for you):** Returns to org view with success banner.
**Expected (last task for that org):** Returns to dashboard with success banner.
**Why human:** Two-branch redirect logic verified statically, but runtime correctness needs walkthrough.

#### 4. Auto-distribute preview and confirm

**Test:** As Team Lead, click "Distribute all unallocated tasks" on the management view. Review the distribute-review page.
**Expected:** Tasks grouped by caseworker with expandable detail tables. Lowest-workload member gets tasks first. Cap is respected. Confirming moves tasks to real allocation.
**Why human:** Rendered govukDetails interaction and cross-role visibility (switching to caseworker after distribute) needs manual verification.

#### 5. Team lead individual allocation updates count

**Test:** As Team Lead, click "Allocate" on an unallocated task. Confirm the radio labels show "Name (N tasks)" with real counts.
**Expected:** After allocation, the member's task count increments in subsequent allocate pages.
**Why human:** Session-updated counts require runtime navigation to verify.

---

### Gaps Summary

No gaps. All must-haves from all three plans (05-00, 05-01, 05-02) are verified at all three levels: artifact exists, is substantive (not a stub or placeholder), and is wired into the system. Unit tests run green (25/25). simulateAllocation is absent from management.js confirming the replacement is complete. All four ALLOC requirements are satisfied by codebase evidence.

---

_Verified: 2026-02-26T14:30:00Z_
_Verifier: Claude (gsd-verifier)_
