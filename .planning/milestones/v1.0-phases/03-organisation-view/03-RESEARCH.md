# Phase 3: Organisation View - Research

**Researched:** 2026-02-24
**Domain:** GOV.UK Prototype Kit - organisation-centric task aggregation, search, and contextual navigation
**Confidence:** HIGH

## Summary

Phase 3 adds an organisation view page that aggregates all pending tasks for a single organisation, a search feature on the dashboard, and context-aware navigation (breadcrumbs and back links). The existing codebase already has the core building blocks: `buildTaskList()` in `case-management.js` produces a flat normalised task array with `orgId` on every task, making it straightforward to group tasks by organisation. The dashboard route (`dashboard.js`) and four detail page templates already exist and need targeted modifications rather than new architectural patterns.

The main technical work is: (1) a new utility function to group the flat task list by `orgId`, (2) a new route and template for the org view page, (3) adding a search form to the dashboard with a GET handler that filters tasks across all types, and (4) modifying existing detail page templates and routes to support context-aware back links using a query parameter approach.

**Primary recommendation:** Extend the existing `case-management.js` with a `groupTasksByOrg()` function, add the org view as a new route in `dashboard.js`, and use a `?from=org&orgId=X` query parameter pattern on detail page links to enable context-aware back links. No new libraries or dependencies are needed.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Shared organisation info displayed as a summary at the top of the page (org name as h1, common data like org ID, type, etc. in a summary component)
- Tasks grouped by type below the org summary (registrations, packaging data, approved persons, org details)
- Each task rendered as a GOV.UK summary list component showing only task-specific information (not duplicating org-level data)
- Only organisations with pending tasks are navigable -- no empty org view state needed
- Search bar lives on the dashboard page
- Results appear as a separate list below the search bar showing matching organisations with links to their org view pages
- Partial matching: case-insensitive substring match on org name, org ID, and reference number
- No results: standard GDS pattern -- "No results found for [query]" with spelling/alternative terms suggestion
- Org view page uses breadcrumbs: Dashboard > Org Name
- Detail pages use a back link only (not breadcrumbs)
- Detail page back link is context-aware: returns to org view if user came from org view, returns to dashboard if user came from dashboard
- After completing a task action (Phase 4), user returns to where they came from (org view or dashboard) -- context-aware redirect
- Dashboard task cards link only to task detail pages (not to org view)
- Org view is reachable via: (1) search results on dashboard, (2) clicking org name link on a task detail page
- Search results link to org view pages (organisation-centric, not task-centric)
- Org view back link always goes to dashboard regardless of how user arrived
- Organisation name on detail pages should be a clickable link to the org view

### Claude's Discretion
- Exact summary list field selection for each task type on the org page
- Search results list styling and information shown per result
- How to track "where user came from" for context-aware back links (query params, referrer, session)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ORG-01 | User can view a single page showing all pending tasks for one organisation across all task types | `groupTasksByOrg()` utility groups flat task list by orgId; new `/v2/organisation` route renders org view template with tasks grouped by type |
| ORG-02 | When clicking into a task from the dashboard, the user sees the org context and any other tasks that also need doing for that org | Detail page templates updated to show org name as clickable link to org view; org view page lists all pending tasks for that org |
| ORG-03 | User can search across all task types by organisation name, ID, or reference number | Search form on dashboard submits GET to `/v2/dashboard` with `?search=` param; route handler filters tasks using case-insensitive substring match, then deduplicates results to unique organisations |
| ORG-04 | User can navigate using breadcrumbs showing context (Dashboard > Task Type > Organisation) and works correctly from any entry point | Org view uses `govukBreadcrumbs`; detail pages use context-aware back link via `?from=org&orgId=X` query params on links from org view |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Already in use; provides routing, session, auto-serving of views |
| GOV.UK Frontend | v5.13.0 | UI component library | Already in use; provides breadcrumbs, summary list, search input macros |
| Nunjucks | (bundled) | Templating | Already in use; all view templates use .njk |
| Express.js | (bundled) | HTTP routing | Already in use; v2 router handles all routes |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None | - | - | No new dependencies needed for this phase |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Query params for back-link context | Session-based tracking | Session adds complexity and breaks if user has multiple tabs; query params are simpler, stateless, and visible in URL for debugging |
| Separate search route | GET param on dashboard | Separate route would fragment the dashboard; a query param keeps search results on the same page |

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── lib/
│   └── case-management.js     # ADD: groupTasksByOrg() function
├── routes/v2/
│   └── dashboard.js           # ADD: org view route, search handler, update detail routes
├── views/v2/
│   ├── dashboard.njk          # MODIFY: add search form, search results section
│   ├── organisation.njk       # NEW: org view page template
│   ├── registration/details.njk      # MODIFY: context-aware back link, org name link
│   ├── packaging-data/details.njk    # MODIFY: context-aware back link, org name link
│   ├── approved-person/details.njk   # MODIFY: context-aware back link, org name link
│   └── org-details/details.njk       # MODIFY: context-aware back link, org name link
└── assets/sass/
    └── _v2.scss               # MODIFY: add org view and search results styles
```

### Pattern 1: Group Tasks by Organisation
**What:** Transform the flat task array into a map keyed by orgId, with each entry containing org-level data and tasks grouped by type.
**When to use:** Org view route handler and search result deduplication.
**Example:**
```javascript
// In app/lib/case-management.js
function groupTasksByOrg (tasks) {
  const orgs = {}

  for (const task of tasks) {
    if (!orgs[task.orgId]) {
      orgs[task.orgId] = {
        orgId: task.orgId,
        orgName: task.orgName,
        typeLabel: task.typeLabel,
        tasks: [],
        byType: {}
      }
    }

    orgs[task.orgId].tasks.push(task)

    if (!orgs[task.orgId].byType[task.taskType]) {
      orgs[task.orgId].byType[task.taskType] = []
    }
    orgs[task.orgId].byType[task.taskType].push(task)
  }

  return orgs
}
```

### Pattern 2: Context-Aware Back Links via Query Parameters
**What:** Pass `from=org&orgId=X` as query parameters on links from the org view to detail pages. Detail page templates read these to determine back link destination.
**When to use:** All detail page links from the org view, and all detail page back link rendering.
**Example:**
```javascript
// In route handler, pass context to template
router.get('/registration/details', function (req, res) {
  const ref = req.query.ref
  const from = req.query.from  // 'org' or undefined (dashboard)
  const fromOrgId = req.query.orgId  // org ID when from=org
  // ... find task ...
  res.render('v2/registration/details', {
    task: task,
    from: from,
    fromOrgId: fromOrgId
  })
})
```
```nunjucks
{# In detail template beforeContent block #}
{% if from == 'org' and fromOrgId %}
  {% set backLinkHref = "/v2/organisation?orgId=" ~ fromOrgId %}
  {% set backLinkText = "Back" %}
{% else %}
  {% set backLinkHref = "/v2/dashboard" %}
  {% set backLinkText = "Back to dashboard" %}
{% endif %}
```

### Pattern 3: Search with GET Parameters on Dashboard
**What:** Add a search form that submits as GET to `/v2/dashboard?search=term`. The route handler runs the search and passes both normal dashboard data and search results.
**When to use:** Dashboard route handler.
**Example:**
```javascript
router.get('/dashboard', function (req, res) {
  const searchTerm = req.query.search || ''
  const submissions = loadSubmissions('v2').slice(0, 10)
  const tasks = buildTaskList(submissions)

  // Normal dashboard grouping
  const result = groupTasks(tasks)

  // Search results (only when search term present)
  let searchResults = null
  if (searchTerm.trim()) {
    const orgMap = groupTasksByOrg(tasks)
    const term = searchTerm.toLowerCase()
    searchResults = Object.values(orgMap).filter(function (org) {
      if (org.orgName.toLowerCase().includes(term)) return true
      if (org.orgId.toLowerCase().includes(term)) return true
      // Check all ref numbers across tasks
      return org.tasks.some(function (t) {
        return t.refNumber.toLowerCase().includes(term)
      })
    })
  }

  res.render('v2/dashboard', {
    // ... existing data ...
    searchTerm: searchTerm,
    searchResults: searchResults
  })
})
```

### Pattern 4: Breadcrumbs on Org View
**What:** Use `govukBreadcrumbs` macro on the org view page. Replace back link with breadcrumbs.
**When to use:** Org view template only (detail pages keep back links per user decision).
**Example:**
```nunjucks
{% block beforeContent %}
  {{ govukPhaseBanner({
    tag: { html: "Prototype: &nbsp" ~ version, classes: 'govuk-tag--green' },
    html: 'This is used to test new ideas and get feedback from users.'
  }) }}
  {{ govukBreadcrumbs({
    items: [
      { text: "Dashboard", href: "/v2/dashboard" },
      { text: org.orgName }
    ]
  }) }}
{% endblock %}
```

### Anti-Patterns to Avoid
- **Session-based "from" tracking:** Breaks with multiple browser tabs, adds state management complexity. Use query params instead.
- **Building HTML strings in route handlers:** All presentation must stay in Nunjucks templates. Pass data objects only.
- **Duplicating org-level data in summary lists:** The org summary section at the top shows shared data (name, ID, type). Task summary lists below must show only task-specific fields (ref number, status, days waiting, person name for approved person).
- **Creating a separate search results page:** User decision is that results appear on the dashboard page below the search bar. Keep it on the same page.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Breadcrumb navigation | Custom HTML breadcrumb trail | `govukBreadcrumbs` macro | Accessibility, consistent styling, responsive behaviour all handled |
| Search input | Custom text input with button | `govukInput` + `govukButton` in a `<form method="get">` | Standard GDS pattern; keep it simple |
| Summary lists for task data | Custom HTML key-value lists | `govukSummaryList` macro | Consistent component with built-in accessibility |
| Tag status indicators | Custom styled spans | `govukTag` macro with colour classes | Matches existing dashboard pattern |

**Key insight:** This phase uses only existing GOV.UK Frontend components. The complexity is in data transformation and navigation flow, not in UI component construction.

## Common Pitfalls

### Pitfall 1: Search Matching on refNumber Across Org Tasks
**What goes wrong:** Searching by ref number should find the org even if only one task under that org has the matching ref number. A naive search on org-level data only would miss this.
**Why it happens:** refNumber is a task-level field, not an org-level field. Different tasks for the same org can have different ref numbers.
**How to avoid:** Search must iterate through all tasks within each org to check ref numbers, not just check org-level fields.
**Warning signs:** Search by ref number returns no results when it should.

### Pitfall 2: beforeContent Block Override in Org View Template
**What goes wrong:** The org view needs breadcrumbs instead of the standard back link. The layout's `beforeContent` block includes the back link by default via `before-content.njk`.
**Why it happens:** The v2 layout defines a default `beforeContent` block that includes the phase banner and back link. The org view must override this to show breadcrumbs instead.
**How to avoid:** In the org view template, override the entire `beforeContent` block. Include the phase banner manually, then use `govukBreadcrumbs` instead of the back link include. Alternatively, use `showBackLink = false` and add breadcrumbs after the include.
**Warning signs:** Both breadcrumbs and back link appear on the page.

### Pitfall 3: Org Name Link on Detail Pages Must Preserve Context
**What goes wrong:** The org name link on detail pages links to the org view, but loses the "from" context for the back link on that org view page.
**Why it happens:** The org view always has "Back to dashboard" as decided by the user, so this is actually fine. The org view back link is always dashboard. But if someone accidentally makes the org view back link context-aware too, it would break.
**How to avoid:** Org view back link (breadcrumb to dashboard) is always static. Only detail page back links are context-aware.
**Warning signs:** N/A as long as user decision is followed.

### Pitfall 4: Data Cache in data-loader.js
**What goes wrong:** `loadSubmissions()` caches data in memory. During development, changes to submissions.json are not reflected until server restart.
**Why it happens:** The `require()` call and `dataCache` object prevent re-reading the file.
**How to avoid:** This is a known prototype limitation. Restart server after data changes. Not a blocker for this phase.
**Warning signs:** Newly added test data not appearing.

### Pitfall 5: Dashboard Loads Only First 10 Submissions
**What goes wrong:** The current dashboard route calls `loadSubmissions('v2').slice(0, 10)`. Search needs to operate on all submissions to find all matching organisations.
**Why it happens:** The `slice(0, 10)` was likely added for performance during Phase 2 prototyping.
**How to avoid:** Either remove the slice for search (search all, display dashboard subset), or load all submissions and slice only for the dashboard task card display. The search must operate on the full dataset.
**Warning signs:** Search misses organisations that exist in the data but are beyond the first 10 submissions.

## Code Examples

### Org View Route Handler
```javascript
// Source: Pattern derived from existing dashboard.js route structure
router.get('/organisation', function (req, res) {
  const orgId = req.query.orgId
  if (!orgId) return res.redirect('/v2/dashboard')

  const submissions = loadSubmissions('v2')
  const tasks = buildTaskList(submissions)
  const orgTasks = tasks.filter(function (t) { return t.orgId === orgId })

  if (orgTasks.length === 0) return res.redirect('/v2/dashboard')

  // Group tasks by type for display
  const byType = {}
  for (const task of orgTasks) {
    if (!byType[task.taskType]) byType[task.taskType] = []
    byType[task.taskType].push(task)
  }

  // Org-level data from first task (all tasks share orgId, orgName)
  const org = {
    orgId: orgTasks[0].orgId,
    orgName: orgTasks[0].orgName,
    typeLabel: orgTasks[0].typeLabel
  }

  res.render('v2/organisation', {
    org: org,
    byType: byType,
    taskCount: orgTasks.length
  })
})
```

### Search Form on Dashboard Template
```nunjucks
{# Source: GOV.UK Design System search pattern #}
<form method="get" action="/v2/dashboard" class="govuk-!-margin-bottom-6">
  <div class="govuk-form-group">
    {{ govukInput({
      label: {
        text: "Search by organisation name, ID, or reference number",
        classes: "govuk-label--m"
      },
      id: "search",
      name: "search",
      value: searchTerm,
      spellcheck: false
    }) }}
  </div>
  {{ govukButton({
    text: "Search"
  }) }}
</form>

{% if searchTerm %}
  {% if searchResults | length > 0 %}
    <h2 class="govuk-heading-m">{{ searchResults | length }} organisation{{ "s" if searchResults | length != 1 }} found for "{{ searchTerm }}"</h2>
    <ul class="govuk-list">
      {% for org in searchResults %}
        <li>
          <a href="/v2/organisation?orgId={{ org.orgId }}" class="govuk-link govuk-link--no-visited-state">{{ org.orgName }}</a>
          <span class="govuk-hint govuk-!-margin-bottom-1">{{ org.orgId }} - {{ org.tasks | length }} pending task{{ "s" if org.tasks | length != 1 }}</span>
        </li>
      {% endfor %}
    </ul>
  {% else %}
    <p class="govuk-body">No results found for "{{ searchTerm }}".</p>
    <p class="govuk-body">Check the spelling or try searching with a different term.</p>
  {% endif %}
{% endif %}
```

### Org View Template Structure
```nunjucks
{# Source: GOV.UK summary list pattern #}
{% extends "layouts/" ~ version ~ ".njk" %}

{% set typeLabels = {
  'registration': 'Registrations',
  'packaging-data': 'Packaging data',
  'approved-person': 'Approved persons',
  'org-details': 'Organisation details'
} %}

{% block beforeContent %}
  {{ govukPhaseBanner({
    tag: { html: "Prototype: &nbsp" ~ version, classes: 'govuk-tag--green' },
    html: 'This is used to test new ideas and get feedback from users.'
  }) }}
  {{ govukBreadcrumbs({
    items: [
      { text: "Dashboard", href: "/v2/dashboard" },
      { text: org.orgName }
    ]
  }) }}
{% endblock %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <h1 class="govuk-heading-xl">{{ org.orgName }}</h1>
    {{ govukSummaryList({
      rows: [
        { key: { text: "Organisation ID" }, value: { text: org.orgId } },
        { key: { text: "Organisation type" }, value: { text: org.typeLabel } }
      ]
    }) }}
  </div>
</div>

<div class="govuk-grid-row">
  <div class="govuk-grid-column-full">
    {% for typeKey, tasks in byType %}
      <h2 class="govuk-heading-m">{{ typeLabels[typeKey] or typeKey }}</h2>
      {% for task in tasks %}
        {# Task-specific summary list per task #}
      {% endfor %}
    {% endfor %}
  </div>
</div>
{% endblock %}
```

### Context-Aware Detail Page Link from Org View
```nunjucks
{# Link from org view to detail page carries context #}
{% set detailHref = "/v2/" ~ task.taskType ~ "/details?ref=" ~ task.refNumber ~ "&from=org&orgId=" ~ org.orgId %}
{% if task.personId %}
  {% set detailHref = detailHref ~ "&personId=" ~ task.personId %}
{% endif %}
<a href="{{ detailHref }}" class="govuk-link">View details</a>
```

### Org Name as Clickable Link on Detail Pages
```nunjucks
{# In detail page template, replace plain h1 with linked org name #}
<h1 class="govuk-heading-l">
  <a href="/v2/organisation?orgId={{ task.orgId }}" class="govuk-link govuk-link--no-visited-state govuk-link--no-underline">{{ task.orgName }}</a>
</h1>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Session-based navigation tracking | Query parameter context passing | Common modern prototype pattern | Simpler, stateless, works with multiple tabs |
| Separate search page | In-page search with GET params | Standard GDS pattern | Fewer page loads, search context preserved in URL |

**Deprecated/outdated:**
- None relevant -- GOV.UK Prototype Kit v13 and GOV.UK Frontend v5 are current

## Open Questions

1. **Task type ordering on org view page**
   - What we know: Tasks should be grouped by type (registrations, packaging data, approved persons, org details)
   - What's unclear: Should the groups always appear in a fixed order (e.g., registrations first), or only show types that have tasks?
   - Recommendation: Use a fixed display order matching the dashboard (registration, packaging-data, approved-person, org-details) and only render sections that have tasks. This is a Claude's Discretion item.

2. **Summary list fields per task type on org view**
   - What we know: Each task should show only task-specific info, not duplicating org-level data
   - What's unclear: Exact fields per task type (this is explicitly Claude's Discretion)
   - Recommendation: Registration/packaging-data show ref number, status tag, days waiting. Approved person additionally shows person name. Org details shows ref number, status tag, days waiting. All include a "View details" action link.

3. **Search results count and pagination**
   - What we know: Dashboard currently loads first 10 submissions. Full search needs all data.
   - What's unclear: Whether search results need pagination for large result sets
   - Recommendation: For prototype, show all matching results without pagination. The `slice(0, 10)` on the dashboard should be reconsidered -- either load all data or load all for search and slice for dashboard display.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (via package.json `"test": "jest"`) |
| Config file | Default Jest config (no jest.config.js found -- uses package.json) |
| Quick run command | `npm test` |
| Full suite command | `npm test` |
| Estimated runtime | ~2 seconds |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ORG-01 | groupTasksByOrg groups tasks by orgId with correct structure | unit | `npm test -- --testPathPattern=case-management` | Needs new tests in existing file |
| ORG-02 | Detail page links from org view carry context params | manual-only | Visual inspection of rendered links | N/A (template logic) |
| ORG-03 | Search filters tasks by orgName, orgId, refNumber (case-insensitive, partial match) | unit | `npm test -- --testPathPattern=dashboard` | Needs new tests in existing file |
| ORG-04 | Breadcrumbs render on org view; back links are context-aware | manual-only | Visual inspection | N/A (template logic) |

### Nyquist Sampling Rate
- **Minimum sample interval:** After every committed task, run: `npm test`
- **Full suite trigger:** Before merging final task of the phase
- **Phase-complete gate:** Full suite green before `/gsd:verify-work` runs
- **Estimated feedback latency per task:** ~2 seconds

### Wave 0 Gaps (must be created before implementation)
- [ ] Add `groupTasksByOrg` tests to `tests/lib/case-management.test.js` -- covers ORG-01
- [ ] Add search filtering tests to `tests/routes/dashboard.test.js` -- covers ORG-03
- [ ] Add org view route handler tests (new describe block in `tests/routes/dashboard.test.js` or new file `tests/routes/organisation.test.js`) -- covers ORG-01

## Sources

### Primary (HIGH confidence)
- Codebase inspection: `app/lib/case-management.js` -- task model structure, buildTaskList() API, orgId field on all tasks
- Codebase inspection: `app/routes/v2/dashboard.js` -- existing route patterns, groupTasks(), detail route handlers
- Codebase inspection: `app/data/data-loader.js` -- loadSubmissions() API, caching behaviour, flattening logic
- Codebase inspection: `app/views/v2/dashboard.njk` -- existing template patterns, macro usage
- Codebase inspection: `app/views/v2/*/details.njk` -- existing detail page patterns, back link implementation
- Codebase inspection: `tests/` -- Jest test patterns, makeSubmission/makeTask helpers
- GOV.UK Design System breadcrumbs component: uses `govukBreadcrumbs` macro with `items` array

### Secondary (MEDIUM confidence)
- GOV.UK search pattern: GET-based search with results on same page is standard GDS practice
- Query parameter context tracking: common prototype pattern for stateless navigation context

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all patterns verified in existing codebase
- Architecture: HIGH -- extends existing patterns (route handlers, template structure, case-management utilities)
- Pitfalls: HIGH -- identified from direct codebase analysis (slice(0,10) limit, cache behaviour, beforeContent override)

**Research date:** 2026-02-24
**Valid until:** 2026-03-24 (stable -- no external dependency changes expected)
