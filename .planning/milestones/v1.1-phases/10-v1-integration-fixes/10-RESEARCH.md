# Phase 10: v1.0 Integration Fixes - Research

**Researched:** 2026-02-27
**Domain:** Express route logic, Nunjucks template rendering, session management
**Confidence:** HIGH

## Summary

Phase 10 addresses three integration bugs identified by the v1.0 milestone audit. All three are well-understood wiring issues -- no new libraries, patterns, or architectural decisions are needed. The fixes involve: (1) calling an existing but unused `initSeedAllocations()` function in the dashboard route, (2) reading `res.locals.currentUser` instead of `req.session.data['current-user']` in the action handler, and (3) adding priority tier colour tags to dashboard and org view task table templates.

Each fix touches 1-2 files with changes ranging from 1 line to ~20 lines of template markup. The task objects already carry `priority.tier`, `priority.colour`, and `priority.label` from `case-management.js` -- the data is available, it just needs to be wired through and rendered.

**Primary recommendation:** Fix all three bugs as a single wave. No new dependencies, no new patterns -- just connect existing code correctly.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ALLOC-01 | User sees only their allocated tasks on their dashboard (personal workqueue, not shared) | `initSeedAllocations` exists in `allocation.js` (line 123), exported and tested (25/25 pass). Dashboard route line 150-152 initialises allocations as `{}` instead of calling it. Fix: call `initSeedAllocations(sessionData, teamFilteredTasks, teamMembers)` when `v2-allocations === undefined`. |
| TASK-02 | User sees a success notification banner after completing a grant/refuse/accept/reject action | `setActionFlags` in `actions.js` line 134 reads `req.session.data['current-user']` which is never populated. RBAC middleware stores user context in `res.locals.currentUser`. Fix: pass `res.locals.currentUser` to `setActionFlags` or read it from `res.locals` inside the function. |
| DASH-03 | Each task shows an SLA/age indicator with colour-coded tag (red=overdue, yellow=approaching SLA, blue=on track) and text label showing days waiting | Every task object has `priority.tier`, `priority.colour`, `priority.label`, and `daysWaiting`. These are rendered in `task-card.njk`, detail pages, and management views, but NOT in dashboard or org view task tables. Fix: add `govukTag` with priority colour in table rows. |
</phase_requirements>

## Standard Stack

### Core

No new libraries needed. All fixes use existing project code:

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Already installed |
| Express.js | (bundled) | Route handling | Already in use |
| Nunjucks | (bundled) | Template rendering | Already in use |
| GOV.UK Frontend | v5.13.0 | `govukTag` macro | Already in use |

### Supporting

None required.

### Alternatives Considered

None -- these are bug fixes in existing code, not design decisions.

**Installation:**
No installation needed.

## Architecture Patterns

### Relevant Project Structure
```
app/
  lib/allocation.js          # initSeedAllocations (already exported)
  lib/case-management.js     # buildTaskList (already computes priority)
  lib/rbac.js                # attachCurrentUser middleware (sets res.locals.currentUser)
  routes/v2/dashboard.js     # Bug 1: line 150-152 (allocation init)
  routes/v2/actions.js       # Bug 2: line 134 (actionedBy)
  views/v2/dashboard.njk     # Bug 3: task table rows missing SLA tags
  views/v2/organisation.njk  # Bug 3: task detail views missing SLA tags
```

### Pattern 1: Allocation Seeding on Fresh Session

**What:** Call `initSeedAllocations` when `v2-allocations === undefined` to populate caseworker workqueues on first visit.

**Current code (dashboard.js line 148-152):**
```javascript
if (currentUser && currentUser.role === 'caseworker') {
  // Initialise allocations as empty object on first visit
  if (req.session.data['v2-allocations'] === undefined) {
    req.session.data['v2-allocations'] = {}  // BUG: bypasses seeding
  }
```

**Fix:** Replace the empty `{}` initialisation with a call to `initSeedAllocations`:
```javascript
if (req.session.data['v2-allocations'] === undefined) {
  var teamCaseworkers = teamConfig.teams[currentUser.team]
    && teamConfig.teams[currentUser.team].members
    && teamConfig.teams[currentUser.team].members['caseworker'] || []
  initSeedAllocations(req.session.data, pendingTasks, teamCaseworkers)
}
```

**Key details:**
- `initSeedAllocations` checks `sessionData['v2-allocations'] !== undefined` internally, so it will only run once
- It assigns tasks round-robin across caseworker members for the team
- After calling, `v2-allocations` is set (no longer `undefined`), so subsequent visits skip seeding
- `pendingTasks` at this point is already team-filtered (line 140-141 runs before line 148)
- `initSeedAllocations` is already imported at line 17 of dashboard.js

### Pattern 2: Reading currentUser in setActionFlags

**What:** Pass the RBAC `currentUser` object to `setActionFlags` so `actionedBy` reflects the logged-in user.

**Current code (actions.js line 134):**
```javascript
var currentUser = req.session.data['current-user'] || {}
```

**Fix options (ranked):**

**Option A (recommended): Pass currentUser as parameter**
Change `setActionFlags` signature to accept `currentUser`:
```javascript
function setActionFlags (req, ref, actionType, task, taskType, currentUser) {
  // ...
  var actionedSubmission = {
    // ...
    actionedBy: (currentUser && currentUser.userName) || 'Caseworker',
    // ...
  }
}
```
All call sites in the POST handlers have access to `res.locals.currentUser` (set by `attachCurrentUser` middleware).

**Option B: Read from res.locals inside the function**
Would require passing `res` to the function, which changes the signature more and couples it to Express.

Option A is cleaner -- the function stays testable with plain objects.

**Call sites that need updating (3 total):**
- `router.post('/' + taskType + '/approve', ...)` -- line 242
- `router.post('/' + taskType + '/reject', ...)` -- line 261
- `router.post('/' + taskType + '/query', ...)` -- line 281

### Pattern 3: SLA Colour Tags in Task Tables

**What:** Add `govukTag` with `task.priority.colour` and `task.priority.label` to table rows in dashboard and org view templates.

**Existing pattern (from task-card.njk line 7-10):**
```nunjucks
{{ govukTag({
  text: task.priority.label,
  classes: "govuk-tag--" ~ task.priority.colour
}) }}
```

**Where to add in dashboard.njk:**
The dashboard has three table contexts:
1. "My tasks" tab tables (lines 200-244) -- caseworker allocated tasks
2. "Unallocated tasks" table (lines 301-326) -- caseworker unallocated section
3. "All tasks" tab tables (lines 410-450) -- team lead view

Each table context builds rows with `{% set statusHtml %}` blocks. The SLA tag should replace or supplement the static "Pending" tag in the `statusHtml` block. The most natural approach: add a `{% set priorityHtml %}` block and include it as a new column, or add it inside the existing status column.

**Recommended approach:** Add the SLA tag as a separate column ("Priority" or "SLA") in the task tables, matching how it appears in management views. This keeps status ("Pending"/"Re-submission") and priority ("Overdue"/"Approaching SLA"/"On track") as distinct concepts.

**Where to add in organisation.njk:**
The org view uses `govukSummaryList` (not tables) for individual task details. Each task type section has a "Status" row. Add a "Priority" row after status showing the coloured tag and days waiting text.

### Anti-Patterns to Avoid

- **Don't add a new "Status" column that combines Pending + SLA** -- keep them separate for clarity
- **Don't read `req.session.data['current-user']` anywhere** -- the RBAC middleware populates `res.locals.currentUser`, that is the canonical source
- **Don't duplicate the `initSeedAllocations` logic** -- the function already exists and is tested

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Allocation seeding | Custom allocation init in dashboard.js | `initSeedAllocations` from `allocation.js` | Already tested (25 tests), handles edge cases |
| Priority computation | Manual age/SLA calculation in templates | `task.priority` from `buildTaskList()` | Already computed on every task object |
| Colour tag rendering | Raw HTML with colour classes | `govukTag` macro with `task.priority.colour` | Consistent with task-card.njk and detail pages |

**Key insight:** All the data and logic already exist. Phase 10 is pure wiring -- connecting existing outputs to existing render points.

## Common Pitfalls

### Pitfall 1: initSeedAllocations needs team-filtered tasks

**What goes wrong:** Calling `initSeedAllocations` with ALL tasks (not team-filtered) would assign cross-team tasks to team members who shouldn't have them.
**Why it happens:** The pending tasks list at line 150 is already team-filtered (line 140-141), but it is important to call `initSeedAllocations` AFTER the filter, not before.
**How to avoid:** Call `initSeedAllocations(req.session.data, pendingTasks, teamCaseworkers)` where `pendingTasks` is the post-filter variable.
**Warning signs:** Caseworker dashboard shows tasks from other teams in "My tasks".

### Pitfall 2: initSeedAllocations members parameter

**What goes wrong:** Passing incorrect member array (e.g., team lead array instead of caseworker array, or members from wrong team).
**Why it happens:** `teamConfig.teams[team].members` has sub-keys for `caseworker` and `team-lead`.
**How to avoid:** Use `teamConfig.teams[currentUser.team].members['caseworker']` explicitly.
**Warning signs:** Tasks allocated to team lead IDs, or allocation counts don't match.

### Pitfall 3: setActionFlags call sites must all be updated

**What goes wrong:** Fixing one call site but forgetting others -- some actions record the correct user, others still say "Caseworker".
**Why it happens:** `setActionFlags` is called in 3 POST handlers (approve, reject, query) inside a `forEach` loop.
**How to avoid:** The function is called inside the `forEach` loop body, so all three call sites are in the same block. Pass `res.locals.currentUser` at each call.
**Warning signs:** Approve shows correct user but reject/query still shows "Caseworker".

### Pitfall 4: Organisation view uses summary lists, not tables

**What goes wrong:** Looking for table rows to modify in organisation.njk but finding `govukSummaryList` instead.
**Why it happens:** Dashboard uses `govukTable` but org view uses `govukSummaryList` for inline detail display.
**How to avoid:** For org view, add a new summary list row `{ key: "Priority", value: { html: priorityTagHtml } }` in each task type section.
**Warning signs:** SLA tags appear on dashboard but not on org view.

## Code Examples

### Fix 1: Allocation Seeding (dashboard.js)

```javascript
// Replace lines 149-152 in dashboard.js
if (req.session.data['v2-allocations'] === undefined) {
  var teamCaseworkers = (teamConfig.teams[currentUser.team]
    && teamConfig.teams[currentUser.team].members
    && teamConfig.teams[currentUser.team].members['caseworker']) || []
  initSeedAllocations(req.session.data, pendingTasks, teamCaseworkers)
}
```

Note: `initSeedAllocations` is already imported at line 17. `teamConfig` is already imported at line 19.

### Fix 2: actionedBy User Identity (actions.js)

```javascript
// Change setActionFlags signature (line 98)
function setActionFlags (req, ref, actionType, task, taskType, currentUser) {
  // ... existing code ...
  // Replace line 134:
  //   var currentUser = req.session.data['current-user'] || {}
  // With: (currentUser is now a parameter)
  var actionedSubmission = {
    // ...
    actionedBy: (currentUser && currentUser.userName) || 'Caseworker',
    // ...
  }
}

// At each POST handler call site, pass res.locals.currentUser:
setActionFlags(req, ref, 'approved', task, taskType, res.locals.currentUser)
```

### Fix 3: SLA Tags in Dashboard Tables (dashboard.njk)

```nunjucks
{# Add priority tag HTML block inside each table row builder #}
{% set priorityHtml %}
  {{ govukTag({
    text: task.priority.label,
    classes: "govuk-tag--" ~ task.priority.colour
  }) }}
  <br>
  <span class="govuk-body-s govuk-!-margin-bottom-0">{{ task.daysWaiting }} days</span>
{% endset %}

{# Then add to row array: #}
{ html: priorityHtml }
```

### Fix 3b: SLA Tags in Org View Summary Lists (organisation.njk)

```nunjucks
{# Add as new summary list row after Status row #}
{
  key: { text: "Priority" },
  value: {
    html: govukTag({
      text: task.priority.label,
      classes: "govuk-tag--" ~ task.priority.colour
    }) ~ " <span class='govuk-body-s'>" ~ task.daysWaiting ~ " days waiting</span>"
  }
}
```

## State of the Art

Not applicable -- this phase fixes integration bugs in existing code, no technology evolution involved.

## Open Questions

1. **SLA tag placement in dashboard tables: new column vs inside status column?**
   - What we know: Management views show priority as a separate column. Detail pages show it as a tag next to the heading. Dashboard currently has a "Status" column with "Pending"/"Re-submission".
   - What's unclear: Whether to add a new "Priority" column or embed the SLA tag within the existing "Status" column.
   - Recommendation: Add as a separate "Priority" column for consistency with management views and to avoid overloading the status column. If the table feels too wide, consider replacing the static "Pending" tag (which provides no information -- all tasks are pending) with the priority tag.

2. **Org view priority display: summary list row vs inline with status?**
   - What we know: Org view uses `govukSummaryList` for each task. There is a "Status" row.
   - What's unclear: Whether priority should be a separate row or combined with status.
   - Recommendation: Separate "Priority" row for clarity, placed immediately after "Status".

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 30.2.0 |
| Config file | package.json (`"test": "jest"`) |
| Quick run command | `npx jest --testPathPattern="allocation\|actions" --no-coverage` |
| Full suite command | `npx jest` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ALLOC-01 | initSeedAllocations called on fresh session, populates workqueue | unit | `npx jest tests/lib/allocation.test.js -x` | Yes (25 tests) |
| TASK-02 | actionedBy reflects currentUser.userName, not hardcoded 'Caseworker' | unit | `npx jest tests/routes/dashboard.test.js -x` | Yes (but may need new test) |
| DASH-03 | Priority colour tags rendered in dashboard/org view tables | manual-only | Manual browser check | N/A -- template rendering |

### Sampling Rate
- **Per task commit:** `npx jest tests/lib/allocation.test.js tests/routes/dashboard.test.js --no-coverage`
- **Per wave merge:** `npx jest`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/routes/actions.test.js` -- test that `setActionFlags` sets `actionedBy` from passed currentUser (file does not exist; alternatively add test to existing `dashboard.test.js`)
- No framework install needed (Jest 30.2.0 already configured)

## Sources

### Primary (HIGH confidence)
- `app/lib/allocation.js` lines 123-136 -- `initSeedAllocations` function signature and implementation
- `app/routes/v2/dashboard.js` lines 148-152 -- bug location for empty allocation init
- `app/routes/v2/actions.js` lines 98-156 -- `setActionFlags` function with hardcoded fallback
- `app/lib/rbac.js` lines 66-98 -- `attachCurrentUser` middleware setting `res.locals.currentUser`
- `app/lib/case-management.js` lines 65-77, 119-147 -- priority computation returning `{ tier, colour, label }`
- `app/views/v2/includes/task-card.njk` lines 7-10 -- existing priority tag rendering pattern
- `.planning/v1.0-MILESTONE-AUDIT.md` -- integration issue descriptions and line references
- `app/data/team-config.json` -- team member structure for seeding

### Secondary (MEDIUM confidence)
- None needed -- all findings verified against source code

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all existing code
- Architecture: HIGH -- fixes are well-defined wiring changes with clear before/after states
- Pitfalls: HIGH -- all pitfalls identified from direct code analysis

**Research date:** 2026-02-27
**Valid until:** Indefinite -- bug fixes in stable codebase
