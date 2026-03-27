# Phase 6: RBAC - Ability to Change the View Based on the Team Using the Tool - Research

**Researched:** 2026-02-25
**Domain:** Session-based role switching, team-filtered views, GOV.UK Prototype Kit patterns
**Confidence:** HIGH

## Summary

This phase adds role-based access control (RBAC) to the existing v2 case management dashboard so that the view adapts based on the user's team and seniority level. The implementation is entirely session-based (no real authentication) using Express session data and Nunjucks template conditionals -- patterns the prototype already uses extensively.

The core challenge is **filtering and routing logic**, not technology. The existing `buildTaskList()` returns tasks with a `typeLabel` property derived from the submission's `type` array (values: `compliance-scheme`, `producer`, `large-producer`). Tasks also carry a `taskType` property (`registration`, `packaging-data`, `approved-person`, `org-details`). The team-filtering logic must map these two dimensions (org type + task type) to the three teams defined in CONTEXT.md.

**Primary recommendation:** Store team and role in session via a landing page form. Add a middleware function that reads session team/role and attaches a `currentUser` object to `res.locals`. Filter tasks in route handlers based on team. Create a separate management view for Team Leads rather than extending the existing dashboard.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Three teams: **Compliance Schemes**, **Direct Producers**, **Enrolment**
- Two roles per team: **Caseworker** and **Team Lead**
- Compliance Schemes team handles registrations and packaging data from compliance scheme organisations only
- Direct Producers team handles registrations and packaging data from direct producer organisations only
- Enrolment team handles approved person applications and changes to organisation user details
- Task type labels stay generic ("Registrations", "Packaging data") -- filtering is by org type behind the scenes
- Simple role selector on a landing page before the dashboard -- pick team then role
- No quick-switch or header toggle -- return to landing page to change role
- User's team and role displayed next to their name in the UI header
- Session-based: selection stored in session data
- Caseworker dashboard shows only task groups relevant to their team's domain (hide irrelevant groups entirely)
- Caseworker org view shows only task types within their domain when viewing an organisation
- Caseworker search defaults to own domain only, with a toggle to search across all teams
- When searching across all teams and finding a task outside their domain: can view details and request allocation (team lead approves)
- No visibility into teammates' tasks or workloads for caseworkers
- Team Lead gets a separate management view (not just the standard dashboard with extras)
- Team Lead management view focuses equally on: task allocation AND team workload distribution
- Team Lead can see all tasks across all three workstreams
- Team Lead can act on tasks themselves (grant/refuse/etc) -- they are senior caseworkers
- Team Lead allocates tasks to caseworkers within own team directly
- Cross-team allocation via request to the other team's lead
- Notification queue for incoming cross-team allocation requests from other leads
- Team Lead is the highest role -- no super admin above
- Implementation should support creating multiple pages exploring different design concepts for the same feature
- Build for rapid iteration -- different layout options, search toggle approaches, management view structures

### Claude's Discretion
- Landing page layout and styling for role selector
- Management view layout and information architecture
- Notification queue design pattern
- How the search domain toggle is presented (filter chip, radio, checkbox, etc.)
- How cross-team allocation requests are submitted and displayed

### Deferred Ideas (OUT OF SCOPE)
- Service Manager role (cross-team super admin with override capabilities) -- potential future phase if needed
- Caseworker team transparency (seeing teammates' workloads for self-organising) -- could revisit based on user research findings
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Already in use; provides Express, session management, auto-routing |
| GOV.UK Frontend | v5.13.0 | UI components | Already in use; provides all needed macros (radios, tabs, summary lists, notification banners) |
| Express.js session | Built-in | Session-based user/role storage | Already used for `req.session.data`; no additional dependency needed |
| Nunjucks | Built-in | Template conditionals and filtering | Already in use; `{% if %}` blocks for role-based content |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None | - | - | No new dependencies required for this phase |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Session-based roles | Cookie-based roles | Session already used everywhere; cookies would add complexity for no benefit |
| Landing page selector | URL query params | Landing page matches user expectation of "logging in"; query params would be bookmarkable but leaky |

**Installation:**
```bash
# No new packages required
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── data/
│   └── team-config.json          # Team definitions, member names, team-to-filter mappings
├── lib/
│   └── rbac.js                   # Team filtering logic, user resolution, permission checks
├── routes/v2/
│   ├── index.js                  # Updated to register new route modules
│   ├── dashboard.js              # Updated with team filtering
│   ├── actions.js                # Unchanged (actions work regardless of role)
│   ├── role-select.js            # Landing page POST handler
│   └── management.js             # Team Lead management view routes
├── views/v2/
│   ├── role-select.njk           # Landing page: pick team + role
│   ├── dashboard.njk             # Updated with conditional sections
│   ├── management/
│   │   ├── overview.njk          # Team Lead main view
│   │   ├── allocation.njk        # Task allocation interface
│   │   └── requests.njk          # Cross-team allocation request queue
│   └── includes/
│       └── header-user-info.njk  # Team/role display in header area
```

### Pattern 1: Session-Based User Context
**What:** Store team and role selection in `req.session.data` with a `v2-` prefix (consistent with existing session key convention). A middleware function reads these values and attaches a structured `currentUser` object to `res.locals` so every template can access it.
**When to use:** On every v2 request.
**Example:**
```javascript
// In role-select route handler (POST)
router.post('/role-select', function (req, res) {
  var team = req.session.data['v2-team']
  var role = req.session.data['v2-role']
  // Prototype Kit auto-stores form inputs in session.data
  // so v2-team and v2-role are already set by the form submission
  if (role === 'team-lead') {
    res.redirect('/v2/management')
  } else {
    res.redirect('/v2/dashboard')
  }
})

// Middleware to build currentUser on every request
function attachCurrentUser (req, res, next) {
  var team = req.session.data && req.session.data['v2-team']
  var role = req.session.data && req.session.data['v2-role']
  if (team && role) {
    res.locals.currentUser = {
      team: team,
      role: role,
      teamLabel: TEAM_LABELS[team] || team,
      roleLabel: ROLE_LABELS[role] || role,
      userName: TEAM_MEMBERS[team] && TEAM_MEMBERS[team][role] || 'Unknown User'
    }
  }
  next()
}
```

### Pattern 2: Team-Based Task Filtering
**What:** Filter the flat task array from `buildTaskList()` based on the user's team. Each team maps to specific org types and task types. The filter function lives in a shared `rbac.js` utility.
**When to use:** In dashboard and organisation view route handlers.
**Example:**
```javascript
// Team-to-filter mapping
var TEAM_FILTERS = {
  'compliance-schemes': {
    // Filter tasks where the org is a compliance scheme
    orgTypeMatch: function (task) {
      return task.typeLabel === 'Compliance scheme' ||
             task.typeLabel === 'Compliance scheme: large producer' ||
             task.typeLabel === 'Compliance scheme: small producer'
    },
    taskTypes: ['registration', 'packaging-data']
  },
  'direct-producers': {
    // Filter tasks where the org is a direct producer
    orgTypeMatch: function (task) {
      return task.typeLabel !== 'Compliance scheme' &&
             task.typeLabel !== 'Compliance scheme: large producer' &&
             task.typeLabel !== 'Compliance scheme: small producer'
    },
    taskTypes: ['registration', 'packaging-data']
  },
  'enrolment': {
    // Enrolment team handles people tasks regardless of org type
    orgTypeMatch: function () { return true },
    taskTypes: ['approved-person', 'org-details']
  }
}

function filterTasksForTeam (tasks, team) {
  var filter = TEAM_FILTERS[team]
  if (!filter) return tasks // team-lead sees all
  return tasks.filter(function (task) {
    return filter.taskTypes.indexOf(task.taskType) !== -1 && filter.orgTypeMatch(task)
  })
}
```

### Pattern 3: Design Exploration Pages
**What:** Create multiple page variants for the same feature to support user research. Use the existing `_experiment` suffix convention (already supported by the page discovery system in `routes.js`).
**When to use:** When building management views, search toggles, and allocation interfaces.
**Example:**
```
views/v2/management/
├── overview.njk                    # Primary design concept
├── overview_experiment.njk         # Alternative layout for testing
├── allocation.njk                  # Primary allocation design
└── allocation_experiment.njk       # Alternative allocation design
```

### Pattern 4: Redirect Guard for Unauthenticated Users
**What:** If no team/role is set in session, redirect to the role-select page. This prevents broken views when someone navigates directly to the dashboard.
**When to use:** As middleware on all v2 routes except role-select.
**Example:**
```javascript
function requireRole (req, res, next) {
  // Skip for role-select page and regulator-index
  if (req.path === '/role-select' || req.path === '/regulator-index') return next()
  var team = req.session.data && req.session.data['v2-team']
  var role = req.session.data && req.session.data['v2-role']
  if (!team || !role) {
    return res.redirect('/v2/role-select')
  }
  next()
}
```

### Anti-Patterns to Avoid
- **Duplicating route files per team:** Don't create separate route files for each team. Use a single set of routes with filtering logic. The views are the same templates with conditional blocks.
- **Checking role in templates instead of routes:** Template conditionals should only control display (show/hide sections). Route handlers should control data access (which tasks are passed to the template). Don't load all tasks and filter in Nunjucks.
- **Hardcoding user names in templates:** Pass user context from routes via `res.locals.currentUser`. Templates read from this object.
- **Creating a separate v3 for RBAC:** This builds on v2's existing views. Add to the v2 route structure, don't create a new version.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Form input to session storage | Custom session write logic | Prototype Kit auto-storage | Kit automatically stores `name` attribute values in `req.session.data` |
| Notification display with auto-clear | Custom cookie/flag mechanism | Existing session flag pattern from Phase 4 | `setActionFlags` + immediate clear after display is already proven |
| Tab component | Custom HTML tabs | `govukTabs` macro | Accessible, tested, already used in dashboard and org view |
| Role selector UI | Custom form layout | `govukRadios` with conditional reveals | Standard GDS pattern for selecting from a list with follow-up questions |

**Key insight:** The Prototype Kit's session auto-storage and the existing Phase 4 session flag patterns handle 90% of the state management needed. The new code is primarily filtering logic and new view templates.

## Common Pitfalls

### Pitfall 1: Org Type Mapping Inconsistency
**What goes wrong:** The `type` array in submissions.json uses different values at different levels. Raw data uses `["compliance-scheme"]` for parent schemes, but after flattening, the data-loader produces entries with `["compliance-scheme", "large-producer"]` or `["compliance-scheme", "small-producer"]`. Meanwhile, direct producers use `["large-producer"]`, `["producer"]`, etc. The `typeLabel` field is more consistent but varies ("Compliance scheme", "Large producer", "Companies House Company", "Sole Trader").
**Why it happens:** The data-loader flattens nested compliance scheme submissions and assigns type arrays during flattening.
**How to avoid:** Use the existing `getOrgTypeLabel()` function from `case-management.js` which already normalises to "Compliance scheme" or "Direct producer". Or check the `type` array for the presence of `"compliance-scheme"` as the first element. The `typeLabel` on the task object (set by `getOrgTypeLabel()`) is the most reliable discriminator.
**Warning signs:** Tasks showing up in the wrong team's view; compliance scheme tasks appearing for direct producers team.

### Pitfall 2: Session Key Collisions
**What goes wrong:** New session keys for team/role could collide with existing v2 session keys or be overwritten by form submissions on other pages.
**Why it happens:** Prototype Kit stores all form inputs with matching `name` attributes in the same flat `req.session.data` object.
**How to avoid:** Use the established `v2-` prefix convention. Use specific, descriptive names: `v2-team`, `v2-role`. These won't collide with any existing keys (`v2-actioned-refs`, `v2-action-ref`, etc.).
**Warning signs:** Role mysteriously changing after submitting an unrelated form.

### Pitfall 3: Team Lead Seeing Filtered View Instead of Full View
**What goes wrong:** Team Lead is described as being able to "see all tasks across all three workstreams" but also belongs to a specific team. If filtering is applied based on team alone, Team Leads would only see their team's tasks.
**Why it happens:** Mixing up team membership with view scope.
**How to avoid:** Check role first: if `role === 'team-lead'`, skip team filtering entirely for the task list. Team affiliation for leads determines which team they can directly allocate to, not what they can see.
**Warning signs:** Team Lead dashboard showing same content as caseworker for that team.

### Pitfall 4: Search Across Teams Breaking Org View Links
**What goes wrong:** Caseworker searches across all teams, finds an org outside their domain, clicks through to org view, and sees all task types including ones outside their domain. Or worse, the org view crashes because the task filtering removes all tasks.
**Why it happens:** Org view filtering doesn't account for cross-team search context.
**How to avoid:** When a caseworker accesses an org outside their domain via cross-team search, the org view should show read-only details with a "Request allocation" action instead of the normal action buttons. Pass a `crossTeam: true` flag to the template.
**Warning signs:** Action buttons appearing on tasks the caseworker shouldn't be able to action; empty org views.

### Pitfall 5: Enrolment Team Filtering
**What goes wrong:** The Enrolment team handles approved person and org-details tasks, which exist across ALL organisation types (both compliance schemes and direct producers). Filtering by org type would incorrectly exclude tasks.
**Why it happens:** Applying the same org-type filter pattern used for Compliance Schemes and Direct Producers teams.
**How to avoid:** The Enrolment team filter should match on `taskType` only (`approved-person` and `org-details`), not on org type. This is a task-type-only filter, not an org-type filter.
**Warning signs:** Enrolment team missing tasks from compliance scheme organisations.

## Code Examples

Verified patterns from the existing codebase:

### Landing Page Role Selector (GOV.UK Radios with Conditional Reveal)
```nunjucks
{# role-select.njk #}
{% extends "layouts/" ~ version ~ ".njk" %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <form method="post" action="/v2/role-select">

      {{ govukRadios({
        fieldset: {
          legend: {
            text: "Which team are you in?",
            isPageHeading: true,
            classes: "govuk-fieldset__legend--l"
          }
        },
        name: "v2-team",
        items: [
          { value: "compliance-schemes", text: "Compliance Schemes" },
          { value: "direct-producers", text: "Direct Producers" },
          { value: "enrolment", text: "Enrolment" }
        ]
      }) }}

      {{ govukRadios({
        fieldset: {
          legend: {
            text: "What is your role?",
            classes: "govuk-fieldset__legend--m"
          }
        },
        name: "v2-role",
        items: [
          { value: "caseworker", text: "Caseworker" },
          { value: "team-lead", text: "Team Lead" }
        ]
      }) }}

      {{ govukButton({ text: "Continue" }) }}
    </form>
  </div>
</div>
{% endblock %}
```

### Dashboard Route with Team Filtering
```javascript
// Modified dashboard.js GET handler
router.get('/dashboard', function (req, res) {
  var currentUser = res.locals.currentUser
  var submissions = loadSubmissions('v2')
  var tasks = buildTaskList(submissions)

  // Filter out actioned tasks
  var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
  var pendingTasks = tasks.filter(function (t) {
    return actionedRefs.indexOf(t.refNumber) === -1
  })

  // Apply team filter for caseworkers; team leads see all
  if (currentUser.role === 'caseworker') {
    pendingTasks = filterTasksForTeam(pendingTasks, currentUser.team)
  }

  var result = groupTasks(pendingTasks)
  // ... rest of existing handler
})
```

### Displaying User Info in Header Area
```nunjucks
{# In before-content.njk or a new header-user-info include #}
{% if currentUser %}
  <div class="v2-user-context">
    <span class="govuk-body-s govuk-!-margin-bottom-0">
      {{ currentUser.userName }} — {{ currentUser.teamLabel }}, {{ currentUser.roleLabel }}
    </span>
    <a href="/v2/role-select" class="govuk-link govuk-body-s">Change role</a>
  </div>
{% endif %}
```

### Team Config Data Structure
```json
{
  "teams": {
    "compliance-schemes": {
      "label": "Compliance Schemes",
      "taskTypes": ["registration", "packaging-data"],
      "orgTypeFilter": "compliance-scheme",
      "members": {
        "caseworker": [
          { "name": "Sarah Sheridan", "id": "cs-cw-01" },
          { "name": "James Cooper", "id": "cs-cw-02" }
        ],
        "team-lead": [
          { "name": "Rachel Adams", "id": "cs-tl-01" }
        ]
      }
    },
    "direct-producers": {
      "label": "Direct Producers",
      "taskTypes": ["registration", "packaging-data"],
      "orgTypeFilter": "producer",
      "members": {
        "caseworker": [
          { "name": "Tom Richards", "id": "dp-cw-01" },
          { "name": "Emily Chen", "id": "dp-cw-02" }
        ],
        "team-lead": [
          { "name": "Mark Wilson", "id": "dp-tl-01" }
        ]
      }
    },
    "enrolment": {
      "label": "Enrolment",
      "taskTypes": ["approved-person", "org-details"],
      "orgTypeFilter": null,
      "members": {
        "caseworker": [
          { "name": "Lisa Thompson", "id": "en-cw-01" },
          { "name": "David Green", "id": "en-cw-02" }
        ],
        "team-lead": [
          { "name": "Karen Hughes", "id": "en-tl-01" }
        ]
      }
    }
  },
  "roleLabels": {
    "caseworker": "Caseworker",
    "team-lead": "Team Lead"
  }
}
```

### Cross-Team Search Toggle
```nunjucks
{# In dashboard search area, shown only for caseworkers #}
{% if currentUser and currentUser.role == 'caseworker' %}
  {{ govukCheckboxes({
    name: "v2-search-all-teams",
    classes: "govuk-checkboxes--small",
    items: [
      {
        value: "yes",
        text: "Search across all teams",
        checked: searchAllTeams
      }
    ]
  }) }}
{% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Hardcoded `userName = 'Sarah Sheridan'` | Dynamic user from session-based role selection | This phase | Dashboard hero caption and all user references become dynamic |
| All tasks visible to all users | Team-filtered task lists | This phase | Dashboard, org view, and search all respect team boundaries |
| Single dashboard view | Dashboard (caseworker) + Management view (team lead) | This phase | Two distinct primary views with different information architecture |
| No landing page flow | Role selector landing page before dashboard | This phase | Entry point changes from regulator-index directly to dashboard, to role-select then dashboard/management |

**Deprecated/outdated:**
- The `TODO: Phase 5 will make userName dynamic` comment in `dashboard.js` line 125 will be addressed by this phase's user context system (or Phase 5 if it precedes this work)

## Open Questions

1. **Phase 5 Dependency**
   - What we know: Phase 6 depends on Phase 5 (Allocation). Phase 5 introduces personal workqueues and task allocation to specific team members (ALLOC-01 through ALLOC-04). Phase 6 adds team-based filtering on top of that.
   - What's unclear: Phase 5 is not yet planned or implemented. The allocation data model (how tasks are assigned to users, what the allocation data structure looks like) will heavily influence Phase 6's filtering and management views.
   - Recommendation: If Phase 5 introduces an `allocatedTo` field on tasks and a team member list, Phase 6 can build directly on that. If Phase 5 is skipped or deferred, Phase 6 can still implement team filtering without personal allocation (tasks filtered by team domain rather than individual assignment). The planner should check Phase 5's state before creating plans.

2. **Cross-Team Allocation Request Mechanism**
   - What we know: Team Leads can request allocation of tasks from other teams. There should be a notification queue for incoming requests.
   - What's unclear: What data structure represents an allocation request? Is it stored in session data (volatile, per-user) or in a shared JSON file (persistent, shared)?
   - Recommendation: Use session data with a simulated notification array. Since this is a prototype, prepopulate some example requests in the team-config data. The notification queue pattern can use the existing session flag approach (similar to action banners) but with an array of pending requests rather than a single flag.

3. **Management View Information Architecture**
   - What we know: It should focus equally on task allocation and team workload distribution. It is separate from the standard dashboard.
   - What's unclear: Exact layout -- is it a single page with sections, tabbed interface, or multi-page flow?
   - Recommendation: Build multiple design concepts (as requested). Start with: (a) single-page overview with summary stats at top and task table below, (b) tabbed view separating "Unallocated tasks" from "Team workload" from "Cross-team requests". The `_experiment` suffix convention supports this.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype) |
| Config file | None |
| Quick run command | `npm run dev` then browser verification |
| Full suite command | N/A (no automated tests) |
| Estimated runtime | Manual: ~5 minutes per scenario |

### Phase Requirements --> Test Map

No formal requirement IDs were assigned for Phase 6 in REQUIREMENTS.md. The following are derived from CONTEXT.md decisions:

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| RBAC-01 | Landing page allows team + role selection, stored in session | manual-only | Browse to /v2/role-select, select team/role, verify session | N/A |
| RBAC-02 | Caseworker dashboard shows only their team's task types | manual-only | Select caseworker role, verify dashboard filters tasks | N/A |
| RBAC-03 | Team Lead sees all tasks across all workstreams | manual-only | Select team-lead role, verify full task list visible | N/A |
| RBAC-04 | User's team and role displayed in header | manual-only | After role selection, verify header shows team/role | N/A |
| RBAC-05 | Search defaults to own domain for caseworkers | manual-only | Search as caseworker, verify filtered results | N/A |
| RBAC-06 | Search across all teams toggle works | manual-only | Enable toggle, search, verify cross-team results appear | N/A |
| RBAC-07 | Team Lead management view loads with allocation + workload | manual-only | Select team-lead, verify management view renders | N/A |
| RBAC-08 | Redirect to role-select when no role in session | manual-only | Clear session, navigate to /v2/dashboard, verify redirect | N/A |

### Nyquist Sampling Rate
- **Minimum sample interval:** After each committed task, run `npm run dev` and manually verify the specific feature in browser
- **Full suite trigger:** Before completing the final task of each plan wave, test all role/team combinations (6 combinations: 3 teams x 2 roles)
- **Phase-complete gate:** All 6 role/team combinations tested across dashboard, org view, and search flows
- **Estimated feedback latency per task:** ~3-5 minutes manual testing

### Wave 0 Gaps (must be created before implementation)
- [ ] `app/data/team-config.json` -- team definitions, member names, filter mappings
- [ ] `app/lib/rbac.js` -- team filtering utility, user context builder
- [ ] `app/views/v2/role-select.njk` -- landing page for team/role selection

## Sources

### Primary (HIGH confidence)
- Existing codebase analysis: `app/routes/v2/dashboard.js`, `app/lib/case-management.js`, `app/data/data-loader.js` -- current architecture patterns
- Existing codebase analysis: `app/data/submissions.json` -- org type values (`compliance-scheme`, `producer`, `large-producer`) and task structure
- Existing codebase analysis: `app/routes.js` -- version middleware, `_experiment` page convention
- GOV.UK Prototype Kit session management -- auto-storage of form inputs in `req.session.data`

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions -- user requirements gathered from discussion phase
- STATE.md accumulated decisions -- session key prefix convention (`v2-`), userName TODO

### Tertiary (LOW confidence)
- None -- all findings derived from direct codebase analysis

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all patterns already in use
- Architecture: HIGH -- direct extension of existing route/view/session patterns
- Pitfalls: HIGH -- derived from reading actual data structures and code paths
- Team filtering logic: HIGH -- org type values verified in submissions.json and data-loader.js

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (stable prototype, no external dependency changes expected)
