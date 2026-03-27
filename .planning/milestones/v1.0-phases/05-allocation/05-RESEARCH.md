# Phase 5: Allocation - Research

**Researched:** 2026-02-26
**Domain:** Session-based task allocation, personal workqueues, and admin distribution in GOV.UK Prototype Kit
**Confidence:** HIGH

## Summary

Phase 5 transforms the v2 dashboard from a shared task list into a personal workqueue system with team lead oversight. The core technical challenge is replacing the existing `simulateAllocation()` deterministic index-based allocation (in `management.js`) with a session-persisted allocation model where tasks have explicit `allocatedTo` ownership that survives page loads and is manipulated through user actions (self-assign, unassign, team lead allocate, auto-distribute).

The existing codebase already has all the building blocks: `team-config.json` defines team members with IDs, `attachCurrentUser` middleware provides `currentUser` context in every route, the management view already renders unallocated task lists and an allocation page with radio-button member selection, and session flags pattern (`v2-actioned-refs`, `v2-action-ref`) is well-established for temporary state.

**Primary recommendation:** Build a session-persisted allocation map (`v2-allocations` keyed by task composite key) with a shared allocation utility module (`app/lib/allocation.js`). Replace `simulateAllocation()` with real session reads. Keep all allocation state in `req.session.data` -- no JSON file changes needed.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Caseworker dashboard shows "My tasks" grouped by type at the top, then a clear divider, then "Unallocated tasks" section below
- Caseworkers can self-assign unallocated tasks directly (click to claim)
- Empty state when no tasks allocated: "You have no tasks allocated" message, with unallocated tasks still visible below so they can pick up work
- Dashboard stat cards should reflect personal allocation (my task counts, not all tasks)
- Caseworkers do NOT send tasks to specific people -- they "unassign" tasks back to the unallocated pool
- Only team leads handle directing tasks to specific people
- Unassign action lives on the task detail page only (not on dashboard list)
- Free text reason required when unassigning (text area, no predefined options)
- Context-aware return after unassign: if caseworker still has other allocated tasks for that organisation, return to org view with success banner; if no more allocated tasks for that org, return to dashboard with success banner
- Allocation actions live on the existing management view (not a separate page)
- Individual allocation: radio list of team members showing name + current task count (e.g., "Jane Smith (4 tasks)")
- Auto-distribute: "Distribute all" button that spreads ALL unallocated tasks across team members
- Auto-distribute shows a preview/summary before confirming -- summary grouped by person with drill-down to see/edit individual task assignments
- Team lead can accept the proposed distribution or edit it before confirming
- New submissions are auto-distributed by the system using lowest-workload-first algorithm
- Auto-distributed tasks are held in a "proposed" state -- NOT visible to caseworkers until team lead confirms
- Team lead sees a notification banner on their management view: "X new tasks have been auto-distributed. Review and confirm allocation."
- Banner links to a review page: summary per person (name + count), with drill-down to see/edit individual assignments
- Team lead can accept all, edit individual assignments, or redistribute before confirming
- Fixed cap number across all team members (same limit for everyone)
- When all members are at cap, new tasks stay unallocated (flagged for team lead attention)
- Cap is configurable by team lead via a setting on the management view

### Claude's Discretion
- Exact auto-distribution algorithm implementation details
- How self-assign button appears on unallocated tasks (link vs button styling)
- Management view layout changes to accommodate allocation controls
- Notification banner wording and styling
- How the "proposed" allocation state is stored in session data
- Success banner text for allocation/unassign actions

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ALLOC-01 | User sees only their allocated tasks on their dashboard (personal workqueue, not shared) | Allocation map in session filters dashboard tasks by currentUser; dashboard template split into "My tasks" and "Unallocated tasks" sections |
| ALLOC-02 | User can re-allocate a task from their queue to another team member | Caseworkers unassign (return to pool) via task detail page; team leads can direct-allocate via management allocation page |
| ALLOC-03 | Admin user can view all unallocated and allocated tasks across the team | Management overview reads full allocation map; shows team workload with real allocation counts |
| ALLOC-04 | Admin user can allocate tasks to specific team members | Existing allocation page enhanced with task count display; new auto-distribute flow with preview/confirm |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Already in use |
| Express.js | (bundled) | Route handling, session middleware | Already in use |
| Nunjucks | (bundled) | Template rendering | Already in use |
| GOV.UK Frontend | v5.13.0 | UI components | Already in use |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| express-session | (bundled) | Session data persistence | Already used for all v2 state |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Session-based allocation map | JSON file mutation | Session is simpler for prototype, no file I/O, resets on restart (acceptable for prototype) |
| Composite task key for allocation map | Separate allocation collection | Composite key matches existing `v2-actioned-refs` pattern |

**Installation:**
No new packages required. All allocation logic uses existing Express session and Nunjucks.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── lib/
│   └── allocation.js          # NEW: allocation utilities (get, set, distribute, cap logic)
├── routes/v2/
│   ├── dashboard.js           # MODIFIED: filter by allocation, split my/unallocated
│   ├── management.js          # MODIFIED: real allocation, auto-distribute, cap config
│   └── actions.js             # MODIFIED: add unassign POST handler
├── views/v2/
│   ├── dashboard.njk          # MODIFIED: two-section layout (my tasks / unallocated)
│   ├── organisation.njk       # MODIFIED: add unassign button on task detail
│   ├── management/
│   │   ├── overview.njk       # MODIFIED: real allocation counts, distribute button, cap setting
│   │   ├── allocation.njk     # MODIFIED: show task count per member in radio labels
│   │   ├── distribute-review.njk  # NEW: auto-distribute preview/edit page
│   │   └── unassign.njk       # NEW: unassign reason page (caseworker flow)
│   └── includes/
│       └── unassign-form.njk  # NEW: reusable unassign textarea + submit
├── data/
│   └── team-config.json       # MODIFIED: add default maxAllocation cap
```

### Pattern 1: Session-Persisted Allocation Map
**What:** A single session key `v2-allocations` stores an object mapping task composite keys to member IDs. A parallel key `v2-proposed-allocations` holds auto-distributed tasks awaiting team lead confirmation.
**When to use:** Every route that needs to know who owns a task.
**Example:**
```javascript
// Session data structure
// req.session.data['v2-allocations'] = {
//   'R25EP1234567891:registration': 'cs-cw-01',
//   'R25EP9876543210:packaging-data': 'cs-cw-02',
//   'R25EP1111111111:approved-person:app-1000': 'en-cw-01'
// }
//
// req.session.data['v2-proposed-allocations'] = {
//   'R25EP5555555555:registration': 'cs-cw-01',
//   ...same structure, awaiting team lead confirmation
// }
//
// req.session.data['v2-max-allocation'] = 15  // configurable cap

// Composite key function (matches existing taskKey pattern in dashboard.js)
function allocationKey (task) {
  var key = task.refNumber + ':' + task.taskType
  if (task.personId) key += ':' + task.personId
  return key
}
```

### Pattern 2: Allocation Utility Module
**What:** Centralised `app/lib/allocation.js` with pure functions for reading/writing allocations, counting per-member workload, and running the auto-distribute algorithm.
**When to use:** Imported by dashboard.js, management.js, and actions.js.
**Example:**
```javascript
// app/lib/allocation.js

/**
 * Get the member ID a task is allocated to, or null if unallocated.
 */
function getAllocation (sessionData, task) {
  var allocations = sessionData['v2-allocations'] || {}
  return allocations[allocationKey(task)] || null
}

/**
 * Count how many tasks are allocated to each member in a team.
 */
function getMemberWorkload (sessionData, tasks, teamMembers) {
  var allocations = sessionData['v2-allocations'] || {}
  var counts = {}
  teamMembers.forEach(function (m) { counts[m.id] = 0 })
  tasks.forEach(function (t) {
    var memberId = allocations[allocationKey(t)]
    if (memberId && counts[memberId] !== undefined) {
      counts[memberId]++
    }
  })
  return counts
}

/**
 * Auto-distribute unallocated tasks using lowest-workload-first.
 * Respects maxAllocation cap. Returns proposed allocation map.
 */
function autoDistribute (unallocatedTasks, currentWorkload, teamMembers, maxCap) {
  var proposed = {}
  // Sort members by current workload ascending
  var sortedMembers = teamMembers.slice().sort(function (a, b) {
    return (currentWorkload[a.id] || 0) - (currentWorkload[b.id] || 0)
  })

  for (var i = 0; i < unallocatedTasks.length; i++) {
    // Find member with lowest total (current + proposed)
    var bestMember = null
    var bestCount = Infinity
    for (var j = 0; j < sortedMembers.length; j++) {
      var m = sortedMembers[j]
      var total = (currentWorkload[m.id] || 0) + countProposed(proposed, m.id)
      if (total < maxCap && total < bestCount) {
        bestCount = total
        bestMember = m
      }
    }
    if (bestMember) {
      proposed[allocationKey(unallocatedTasks[i])] = bestMember.id
    }
    // If no member available (all at cap), task stays unallocated
  }
  return proposed
}
```

### Pattern 3: Dashboard Two-Section Layout
**What:** Dashboard template renders "My tasks" (allocated to current user) at top, then a visual divider, then "Unallocated tasks" below. Stat cards count only "my" tasks.
**When to use:** Caseworker dashboard view.
**Example:**
```nunjucks
{# My tasks section #}
{% if myTasks | length > 0 %}
  <h2 class="govuk-heading-m">My tasks</h2>
  {# ... existing tabbed/grouped task display using myTasks ... #}
{% else %}
  {{ govukInsetText({
    text: "You have no tasks allocated. You can self-assign tasks from the unallocated list below."
  }) }}
{% endif %}

<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">

{# Unallocated tasks section #}
<h2 class="govuk-heading-m">Unallocated tasks</h2>
{% if unallocatedTasks | length > 0 %}
  {# Table with self-assign links #}
{% else %}
  <p class="govuk-body">All tasks have been allocated.</p>
{% endif %}
```

### Pattern 4: Context-Aware Return After Unassign
**What:** After caseworker unassigns a task, redirect depends on whether they have remaining allocated tasks for that org.
**When to use:** POST handler for unassign action.
**Example:**
```javascript
router.post('/unassign', function (req, res) {
  var taskKey = req.body['unassign-task-key']
  var orgId = req.body['unassign-org-id']
  var reason = req.body['unassign-reason']

  // Remove from allocations
  var allocations = req.session.data['v2-allocations'] || {}
  delete allocations[taskKey]
  req.session.data['v2-allocations'] = allocations

  // Check if user still has tasks for this org
  var currentUserId = getCurrentMemberId(req.session.data)
  var hasRemainingOrgTasks = Object.keys(allocations).some(function (key) {
    return allocations[key] === currentUserId && keyBelongsToOrg(key, orgId, allTasks)
  })

  // Set success banner
  req.session.data['v2-unassign-success'] = { reason: reason }

  if (hasRemainingOrgTasks) {
    res.redirect('/v2/organisation?orgId=' + orgId)
  } else {
    res.redirect('/v2/dashboard')
  }
})
```

### Pattern 5: Auto-Distribute Review Flow
**What:** Three-step flow: (1) team lead clicks "Distribute all", (2) system computes proposed allocations and shows review page, (3) team lead confirms or edits before proposed allocations become real.
**When to use:** Management view auto-distribute feature.
**Example:**
```javascript
// Step 1: Compute and store proposed
router.post('/management/distribute', function (req, res) {
  var proposed = autoDistribute(unallocatedTasks, currentWorkload, caseworkers, maxCap)
  req.session.data['v2-proposed-allocations'] = proposed
  res.redirect('/v2/management/distribute-review')
})

// Step 2: Review page renders proposed grouped by person
// (template reads v2-proposed-allocations from session)

// Step 3: Confirm merges proposed into real allocations
router.post('/management/distribute-confirm', function (req, res) {
  var proposed = req.session.data['v2-proposed-allocations'] || {}
  var allocations = req.session.data['v2-allocations'] || {}
  Object.assign(allocations, proposed)
  req.session.data['v2-allocations'] = allocations
  delete req.session.data['v2-proposed-allocations']
  res.redirect('/v2/management')
})
```

### Anti-Patterns to Avoid
- **Mutating `submissions.json` for allocation state:** Never write allocation data back to the JSON data file. Session is the right layer for prototype state.
- **Duplicating allocation logic across routes:** Centralise in `allocation.js` -- dashboard, management, and actions all import the same functions.
- **Building allocation map from scratch on every request:** The map is small (tens of entries); reading it from session is O(1) per task lookup. No caching needed.
- **Storing allocation by member name instead of ID:** Names can collide; IDs are unique. Use `member.id` from `team-config.json`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Task composite keys | New key format | Existing `taskKey()` pattern from dashboard.js | Consistency with `v2-actioned-refs` |
| Session flag patterns | New pattern | Existing set-flag/read-flag/delete pattern from actions.js | Well-tested in Phase 4 |
| Team member lookup | Custom lookup | `team-config.json` members arrays | Already defines all members with IDs |
| Success banners | Custom HTML | `govukNotificationBanner` macro | Established pattern from Phase 4 |
| Lowest-workload algorithm | Complex scheduling | Simple sort-by-count round-robin | Prototype only needs demonstrable behaviour |

**Key insight:** The existing codebase already has every pattern needed -- composite task keys, session flag lifecycles, team member data, and notification banners. Phase 5 is primarily about wiring these existing patterns together with a new allocation map, not inventing new infrastructure.

## Common Pitfalls

### Pitfall 1: Task Key Mismatch Between Allocation and Actioned Lists
**What goes wrong:** If `v2-allocations` uses a different composite key format than `v2-actioned-refs`, tasks can appear both allocated and actioned, or neither.
**Why it happens:** The composite key format evolved across phases. Dashboard uses `ref:type:personId`, actions use the same.
**How to avoid:** Extract a single `allocationKey()` function in `allocation.js` that matches the existing `taskKey()` in dashboard.js exactly.
**Warning signs:** Tasks appearing in wrong sections, or disappearing entirely after action.

### Pitfall 2: Proposed Allocations Leaking to Caseworker View
**What goes wrong:** If dashboard reads `v2-proposed-allocations` alongside `v2-allocations`, caseworkers see tasks they shouldn't.
**Why it happens:** Forgetting that proposed allocations are team-lead-only until confirmed.
**How to avoid:** Dashboard route ONLY reads `v2-allocations`. Management route reads both. Clear separation.
**Warning signs:** Caseworker seeing tasks that haven't been confirmed by team lead.

### Pitfall 3: Stale Allocation Counts After Task Action
**What goes wrong:** After a caseworker approves/rejects a task, it's in `v2-actioned-refs` but still in `v2-allocations`. Workload counts overstate.
**Why it happens:** The action flow doesn't clean up the allocation map.
**How to avoid:** In `setActionFlags()` (actions.js), also remove the task from `v2-allocations` when it's actioned.
**Warning signs:** Team lead sees non-zero allocation count for member, but those tasks are already completed.

### Pitfall 4: Auto-Distribute Ignoring Cross-Team Boundaries
**What goes wrong:** Auto-distribute assigns compliance scheme tasks to direct producer caseworkers.
**Why it happens:** Auto-distribute receives all unallocated tasks without team filtering.
**How to avoid:** Auto-distribute always operates within a single team's tasks. Use `filterTasksForTeam()` before passing to auto-distribute.
**Warning signs:** Tasks appearing in wrong team member's queue.

### Pitfall 5: Cap Setting Lost on Session Reset
**What goes wrong:** Team lead sets max allocation cap, session resets, cap reverts to default.
**Why it happens:** Prototype Kit clears session data on restart.
**How to avoid:** Store a sensible default in `team-config.json` (e.g., `"defaultMaxAllocation": 15`). Session value overrides it. On fresh session, default is used.
**Warning signs:** Cap always reverting to default -- acceptable for prototype, but document for user.

### Pitfall 6: Unassign Route Not Checking Ownership
**What goes wrong:** A caseworker unassigns a task they don't own (URL manipulation).
**Why it happens:** POST handler doesn't validate that the task is allocated to the current user.
**How to avoid:** In unassign POST, verify `allocations[taskKey] === currentUser.memberId` before removing.
**Warning signs:** Tasks disappearing from other caseworkers' queues.

## Code Examples

### Self-Assign from Dashboard (Caseworker)
```javascript
// Route: POST /v2/self-assign
router.post('/self-assign', function (req, res) {
  var taskKey = req.body['task-key']
  var currentUser = res.locals.currentUser

  // Look up member ID from team config
  var memberId = getMemberIdForUser(currentUser)
  if (!memberId || !taskKey) return res.redirect('/v2/dashboard')

  // Check cap
  var allocations = req.session.data['v2-allocations'] || {}
  var maxCap = req.session.data['v2-max-allocation'] || teamConfig.defaultMaxAllocation || 99
  var myCount = Object.values(allocations).filter(function (id) { return id === memberId }).length
  if (myCount >= maxCap) {
    req.session.data['v2-assign-error'] = 'You have reached your maximum task allocation.'
    return res.redirect('/v2/dashboard')
  }

  allocations[taskKey] = memberId
  req.session.data['v2-allocations'] = allocations

  req.session.data['v2-self-assign-success'] = true
  res.redirect('/v2/dashboard')
})
```

### Filtering Tasks by Allocation in Dashboard Route
```javascript
// Inside dashboard GET handler
var allocations = (req.session.data && req.session.data['v2-allocations']) || {}
var currentMemberId = getMemberIdForUser(currentUser)

var myTasks = pendingTasks.filter(function (t) {
  return allocations[allocationKey(t)] === currentMemberId
})

var unallocatedTasks = pendingTasks.filter(function (t) {
  return !allocations[allocationKey(t)]
})
```

### Team Lead Individual Allocation with Task Count
```nunjucks
{# Radio items showing name + current count #}
{% set memberItems = [] %}
{% for member in teamMembers %}
  {% set memberItems = (memberItems.push({
    value: member.id,
    text: member.name ~ " (" ~ memberWorkload[member.id] ~ " tasks)"
  }), memberItems) %}
{% endfor %}

{{ govukRadios({
  name: "v2-allocate-to",
  fieldset: {
    legend: {
      text: "Select a team member to allocate this task to",
      isPageHeading: false,
      classes: "govuk-fieldset__legend--m"
    }
  },
  items: memberItems
}) }}
```

### Auto-Distribute Notification Banner
```nunjucks
{% if proposedCount > 0 %}
  {{ govukNotificationBanner({
    html: '<p class="govuk-notification-banner__heading">' ~ proposedCount ~ ' new tasks have been auto-distributed. <a class="govuk-notification-banner__link" href="/v2/management/distribute-review">Review and confirm allocation</a>.</p>'
  }) }}
{% endif %}
```

### Max Cap Configuration Form
```nunjucks
<form action="/v2/management/set-cap" method="post" class="govuk-!-margin-top-4">
  {{ govukInput({
    label: {
      text: "Maximum tasks per team member",
      classes: "govuk-label--s"
    },
    id: "v2-max-allocation",
    name: "v2-max-allocation",
    value: maxAllocation | string,
    classes: "govuk-input--width-3",
    inputmode: "numeric",
    spellcheck: false
  }) }}
  {{ govukButton({
    text: "Save",
    classes: "govuk-button--secondary"
  }) }}
</form>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `simulateAllocation()` deterministic index | Session-persisted allocation map | Phase 5 | Tasks persist allocation across page loads |
| Dashboard shows all team tasks | Dashboard shows personal workqueue | Phase 5 | Caseworkers see only their tasks + unallocated |
| Hardcoded allocation in management view | Real allocation with team lead controls | Phase 5 | Team leads can distribute, allocate, and set caps |

**Deprecated/outdated:**
- `simulateAllocation()` in management.js: Replaced entirely by session-based allocation reads. Remove the function.

## Open Questions

1. **Member ID Resolution for Current User**
   - What we know: `currentUser` has `team`, `role`, `userName` but no `memberId`. Team config has member IDs.
   - What's unclear: Best way to add `memberId` to `currentUser` object.
   - Recommendation: Extend `attachCurrentUser` middleware in `rbac.js` to also set `memberId` from the first matching member in team-config. This is a 3-line change.

2. **Initial Seed Allocation**
   - What we know: On fresh session, `v2-allocations` is empty, so all tasks appear unallocated.
   - What's unclear: Should there be a seed allocation for realistic demo?
   - Recommendation: Add an `initAllocations()` function that seeds allocations when session is fresh (first dashboard load). Use a deterministic algorithm similar to current `simulateAllocation()` but persisting to session. This gives a realistic starting state.

3. **Editing Individual Assignments in Distribute Review**
   - What we know: User wants drill-down from summary to edit individual assignments before confirming.
   - What's unclear: Exact interaction pattern for editing (inline radios? Separate page per person?).
   - Recommendation: Render the review page with expandable details per person (GOV.UK Details component). Each expanded section shows tasks with a "Reassign" link that goes to the individual allocation page with a `returnTo=distribute-review` param. This avoids complex inline editing.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (via jest.config.js) |
| Config file | `jest.config.js` |
| Quick run command | `npx jest --testPathPattern allocation -x` |
| Full suite command | `npx jest` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ALLOC-01 | Dashboard filters tasks by allocation to current user | unit | `npx jest tests/lib/allocation.test.js -x` | No -- Wave 0 |
| ALLOC-02 | Unassign removes task from allocation map | unit | `npx jest tests/lib/allocation.test.js -x` | No -- Wave 0 |
| ALLOC-03 | Management view reads full allocation map for team overview | unit | `npx jest tests/lib/allocation.test.js -x` | No -- Wave 0 |
| ALLOC-04 | Auto-distribute assigns tasks using lowest-workload-first | unit | `npx jest tests/lib/allocation.test.js -x` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx jest tests/lib/allocation.test.js -x`
- **Per wave merge:** `npx jest`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/lib/allocation.test.js` -- covers ALLOC-01 through ALLOC-04 (allocation map CRUD, auto-distribute algorithm, cap enforcement)
- No framework install needed (Jest already configured)

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `app/routes/v2/dashboard.js`, `app/routes/v2/management.js`, `app/routes/v2/actions.js` -- current route patterns, session flag lifecycle, task key format
- Codebase analysis: `app/lib/rbac.js`, `app/lib/case-management.js` -- team filtering, task building, user context middleware
- Codebase analysis: `app/data/team-config.json` -- team structure, member IDs, role definitions
- Codebase analysis: `app/views/v2/dashboard.njk`, `app/views/v2/management/overview.njk` -- current template structure, component usage

### Secondary (MEDIUM confidence)
- GOV.UK Design System patterns (notification banner, inset text, details component) -- from project CLAUDE.md and existing template usage

### Tertiary (LOW confidence)
- None -- all findings based on direct codebase analysis

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries needed, all patterns exist in codebase
- Architecture: HIGH -- allocation map pattern is a direct extension of existing session patterns
- Pitfalls: HIGH -- identified from direct code analysis of existing key formats and session lifecycle

**Research date:** 2026-02-26
**Valid until:** 2026-03-28 (stable -- prototype codebase, no external dependencies changing)
