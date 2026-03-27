# Phase 2: Dashboard - Research

**Researched:** 2026-02-24
**Domain:** GOV.UK Prototype Kit dashboard UI with Nunjucks templating, Express routes, and SCSS
**Confidence:** HIGH

## Summary

Phase 2 builds the primary user-facing dashboard page for the v2 case management prototype. The foundation is already solid: Phase 1 delivered `buildTaskList()` in `app/lib/case-management.js`, which transforms raw submissions into a flat, priority-sorted array of normalised task objects with urgency tiers (red/yellow/blue). The dashboard consumes this array, groups tasks by `taskType`, and renders them as cards in a 2x2 responsive grid with a workload summary header.

The implementation is straightforward GOV.UK Prototype Kit work: an Express route that calls `buildTaskList()`, groups the results, and passes them to a Nunjucks template. The template uses GOV.UK Frontend macros (tags, grid classes) plus custom card styling in `_v2.scss`. No new libraries are needed. The main complexity is the card layout (custom HTML/CSS since GOV.UK Frontend has no "task card" component) and ensuring the 2x2 grid degrades properly on mobile.

**Primary recommendation:** Build the dashboard as a single route + template + SCSS file, with a small Nunjucks include for the repeating task card pattern. Use the existing `buildTaskList()` output directly -- group by `taskType` in the route handler and pass grouped data to the template.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Cards with borders (not table rows) -- each task is a distinct card with padding and subtle border
- Each card shows: organisation name (as link), reference number, urgency tag (colour-coded red/yellow/blue), days waiting text, submission date, task type label
- Urgency tag sits on the right side of the card, inline with the org name
- All tasks shown per group -- no truncation, pagination, or "view more"
- 2x2 responsive grid layout -- all task types visible at a glance when user has tasks in all 4 areas
- Only show groups for task types the user has allocated -- e.g. if a user has 2 types, show 2 groups
- Groups grow with content (no fixed height/internal scroll) -- accessible approach avoids nested scroll regions
- Task count shown as a GOV.UK tag/badge next to the group heading
- When only 1 task type allocated, the group spans full page width
- Personalised greeting in dashboard header (e.g. "Your tasks, Sarah")
- Total pending task count across all types
- Counts per task type in the summary area
- Organisation name is the clickable link on each card (standard GOV.UK blue underlined link, not whole-card clickable)
- Clicking a task goes straight to its detail/action page (not via org view)
- Back link from task detail returns to dashboard (explicit link, not browser history)
- No breadcrumbs on the dashboard page -- it is the top-level landing page

### Claude's Discretion
- Card spacing, border treatment, and responsive breakpoints for the 2x2 grid
- Typography and font sizing within cards
- Exact layout of card content (how org name, ref, tag, date, and type label are arranged within the card)
- Empty state design if a user has zero allocated tasks
- How the personalised greeting integrates with the summary counts

### Deferred Ideas (OUT OF SCOPE)
- Per-type semi-circle urgency charts as visual workload indicators -- experiment for future iteration
- Organisation search from the homepage or as a link on the dashboard -- relates to Phase 3 (Organisation View) but the "search from homepage" angle is a specific idea to carry forward
- Overall summary urgency chart combining all task types -- could complement per-type charts in future
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | User can see a personal dashboard showing their allocated tasks grouped by type (registrations, packaging data, approved persons, org details) as cards with counts | Route handler groups `buildTaskList()` output by `taskType`; template renders each group with card include; count derived from array length per group |
| DASH-02 | Tasks within each group are ordered by priority (oldest/most urgent first based on submission age and SLA proximity) | Already handled by `buildTaskList()` -- returns tasks sorted by `TIER_ORDER` then `daysWaiting` descending; grouping preserves sort order |
| DASH-03 | Each task shows an SLA/age indicator with colour-coded tag (red=overdue, yellow=approaching SLA, blue=on track) and text label showing days waiting | Each task object already has `priority.colour`, `priority.label`, and `daysWaiting`; template maps colour to `govukTag` classes |
| DASH-04 | Dashboard header shows total pending task counts per type as a workload summary | Route handler computes total count and per-type counts from grouped task arrays; passed to template as summary object |
| TASK-01 | User can click through from dashboard or org view to a detail page for any task type | Org name on each card links to `/v2/{task-type}/details?ref={refNumber}`; placeholder detail pages created per task type with back link to dashboard |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework, routing, auto-serving views | Already installed; the project runs on this |
| GOV.UK Frontend | v5.13.0 | Design system components (tags, grid, links) | Already installed; provides `govukTag`, grid classes, typography |
| Nunjucks | (bundled) | Templating engine for `.njk` files | Bundled with Prototype Kit; all templates use this |
| Express.js | (bundled) | Route handling for POST/data routes | Bundled with Prototype Kit; v2 router already at `/v2` scope |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `app/lib/case-management.js` | Phase 1 output | `buildTaskList()` for task transformation | Called in the dashboard route to get priority-sorted tasks |
| `app/data/data-loader.js` | Phase 1 output | `loadSubmissions()` for raw data loading | Called before `buildTaskList()` to get flattened submission data |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom card HTML | GOV.UK Summary Card | Summary Cards are for key-value pairs (check-your-answers pattern), not task lists; custom cards match the design better |
| CSS Grid for 2x2 layout | GOV.UK grid classes (`govuk-grid-column-one-half`) | GOV.UK grid is flexbox-based and responsive; use it for the 2x2 grid columns, no need for CSS Grid |
| Client-side grouping (JS) | Server-side grouping (route) | Server-side is simpler, no JavaScript needed; follows Prototype Kit conventions |

**Installation:**
No new packages needed. All dependencies are already installed.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── routes/v2/
│   ├── index.js              # Router setup (exists)
│   └── dashboard.js          # NEW: Dashboard route handler
├── views/v2/
│   ├── dashboard.njk         # NEW: Main dashboard page
│   ├── includes/
│   │   └── task-card.njk     # NEW: Reusable task card component
│   ├── registration/
│   │   └── details.njk       # NEW: Registration detail placeholder (TASK-01)
│   ├── packaging-data/
│   │   └── details.njk       # NEW: Packaging data detail placeholder (TASK-01)
│   ├── approved-person/
│   │   └── details.njk       # NEW: Approved person detail placeholder (TASK-01)
│   └── org-details/
│       └── details.njk       # NEW: Org details detail placeholder (TASK-01)
├── assets/sass/
│   └── _v2.scss              # Existing: Add card and grid styles
└── lib/
    └── case-management.js    # Existing: buildTaskList() (no changes)
```

### Pattern 1: Route Handler -- Grouping Tasks by Type
**What:** The dashboard route loads submissions, builds the task list, then groups by `taskType` for the template.
**When to use:** Always -- this is the single route that powers the dashboard page.
**Example:**
```javascript
// Source: Project conventions from CLAUDE.md + Phase 1 case-management.js API
const { loadSubmissions } = require('../../data/data-loader')
const { buildTaskList } = require('../../lib/case-management')

function registerDashboardRoutes (router) {
  router.get('/dashboard', function (req, res) {
    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)

    // Group tasks by taskType, preserving sort order within each group
    const grouped = {}
    const typeLabels = {
      'registration': 'Registrations',
      'packaging-data': 'Packaging data',
      'approved-person': 'Approved persons',
      'org-details': 'Organisation details'
    }

    for (const task of tasks) {
      if (!grouped[task.taskType]) {
        grouped[task.taskType] = {
          label: typeLabels[task.taskType] || task.taskType,
          tasks: []
        }
      }
      grouped[task.taskType].tasks.push(task)
    }

    // Compute summary counts
    const totalCount = tasks.length
    const typeCounts = {}
    for (const [type, group] of Object.entries(grouped)) {
      typeCounts[type] = group.tasks.length
    }

    res.render('v2/dashboard', {
      grouped: grouped,
      totalCount: totalCount,
      typeCounts: typeCounts,
      userName: 'Sarah'  // Hardcoded for prototype; allocation phase will make dynamic
    })
  })
}

module.exports = { registerDashboardRoutes }
```

### Pattern 2: Template -- 2x2 Responsive Grid with GOV.UK Classes
**What:** Use `govuk-grid-column-one-half` for the 2x2 grid. Each group occupies half width. When only 1 group, use `govuk-grid-column-full`.
**When to use:** Dashboard template layout.
**Example:**
```nunjucks
{# Source: GOV.UK Frontend grid system #}
<div class="govuk-grid-row">
  {% for taskType, group in grouped %}
    {% if groupCount == 1 %}
      <div class="govuk-grid-column-full">
    {% else %}
      <div class="govuk-grid-column-one-half">
    {% endif %}
      <h2 class="govuk-heading-m">
        {{ group.label }}
        {{ govukTag({ text: group.tasks | length ~ "", classes: "govuk-tag--grey govuk-!-margin-left-2" }) }}
      </h2>
      {% for task in group.tasks %}
        {% include "v2/includes/task-card.njk" %}
      {% endfor %}
    </div>
  {% endfor %}
</div>
```

### Pattern 3: Task Card Include
**What:** A reusable Nunjucks include for rendering a single task card with org name link, ref number, urgency tag, days waiting, and submission date.
**When to use:** Inside each group's task loop.
**Example:**
```nunjucks
{# Source: GOV.UK Design System link and tag patterns #}
<div class="v2-task-card">
  <div class="v2-task-card__header">
    <a href="/v2/{{ task.taskType }}/details?ref={{ task.refNumber }}" class="govuk-link govuk-link--no-visited-state govuk-!-font-weight-bold">
      {{ task.orgName }}
    </a>
    {{ govukTag({
      text: task.priority.label,
      classes: "govuk-tag--" + task.priority.colour
    }) }}
  </div>
  <div class="v2-task-card__body">
    <span class="govuk-body-s govuk-!-margin-bottom-0">{{ task.refNumber }}</span>
    <span class="govuk-body-s govuk-!-margin-bottom-0">{{ task.daysWaiting }} days waiting</span>
  </div>
</div>
```

### Pattern 4: Detail Page Placeholder (TASK-01)
**What:** Minimal detail pages per task type that show the task's basic info with a back link to the dashboard. These are placeholders for Phase 4 (Task Actions).
**When to use:** One per task type, served at `/v2/{task-type}/details?ref=...`.
**Example:**
```nunjucks
{% extends "layouts/" ~ version ~ ".njk" %}

{% block beforeContent %}
  {% set showBackLink = true %}
  {% set backLinkHref = "/v2/dashboard" %}
  {% set backLinkText = "Back to dashboard" %}
  {% include version ~ "/includes/before-content.njk" %}
{% endblock %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <h1 class="govuk-heading-l">{{ submission.orgName }}</h1>
    <p class="govuk-body">Reference: {{ submission.refNumber }}</p>
    <p class="govuk-body">This detail page will be built in Phase 4 (Task Actions).</p>
  </div>
</div>
{% endblock %}
```

### Pattern 5: Route Registration Pattern (follows v1 convention)
**What:** Each route module exports a registration function that accepts the router.
**When to use:** All v2 route modules.
**Example:**
```javascript
// In app/routes/v2/index.js
const { registerDashboardRoutes } = require('./dashboard')
registerDashboardRoutes(router)
```

### Anti-Patterns to Avoid
- **Building HTML strings in routes:** Never construct HTML in route handlers. Pass data objects to templates and use Nunjucks for all markup. This project's CLAUDE.md explicitly forbids this.
- **Whole-card clickable areas:** User decision locks this out. Only the org name is a link.
- **Fixed-height groups with internal scroll:** User decision explicitly avoids this for accessibility.
- **Using `{% from %}` imports for GOV.UK macros:** Prototype Kit v13+ makes all macros globally available. No imports needed.
- **Using `data['field']` session references for dashboard data:** Dashboard data comes from `buildTaskList()` in the route, not from session `data` object. Session data is for form inputs.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Task prioritisation and sorting | Custom sorting logic in route | `buildTaskList()` from `case-management.js` | Already built, tested with 21 Jest tests; handles all four task types, deduplication, two urgency models |
| Data flattening (compliance scheme nesting) | Manual object spreading in route | `loadSubmissions()` from `data-loader.js` | Already built; handles compliance scheme flattening, caching, version-specific data files |
| Colour-coded urgency tags | Custom tag HTML | `govukTag({ classes: "govuk-tag--" + colour })` | GOV.UK Frontend provides red, yellow, blue tag variants matching the design requirement |
| Responsive grid | Custom CSS Grid or media queries | `govuk-grid-column-one-half` / `govuk-grid-column-full` | GOV.UK grid is already responsive with tested breakpoints |
| Back link component | Custom `<a>` with back styling | `govukBackLink` macro | Accessible, correctly styled, consistent with design system |

**Key insight:** The Phase 1 utilities (`buildTaskList`, `loadSubmissions`) do all the heavy data work. The dashboard is a presentation layer that groups and renders -- it should NOT contain any priority calculation, date parsing, or sorting logic.

## Common Pitfalls

### Pitfall 1: Losing Sort Order When Grouping
**What goes wrong:** Using `Object.keys()` or `for...in` on grouped objects may not preserve insertion order in older Node versions, or the grouping logic itself re-orders tasks.
**Why it happens:** JavaScript objects preserve insertion order for string keys in modern Node (v12+), but grouping with `reduce` or map operations can accidentally disrupt the sorted order from `buildTaskList()`.
**How to avoid:** Group by iterating the already-sorted array in order. Push to group arrays sequentially. The sort from `buildTaskList()` is preserved within each group because tasks of the same type remain in their relative positions.
**Warning signs:** Overdue tasks appearing after on-track tasks within the same group.

### Pitfall 2: GOV.UK Tag Colour Class Naming
**What goes wrong:** Using `govuk-tag--red` when GOV.UK Frontend uses different class names for tag colours.
**Why it happens:** Assuming colour names map directly to class names.
**How to avoid:** GOV.UK Frontend v5 tag colour classes are: `govuk-tag--red`, `govuk-tag--yellow`, `govuk-tag--blue`, `govuk-tag--green`, `govuk-tag--grey`, `govuk-tag--orange`, `govuk-tag--pink`, `govuk-tag--purple`, `govuk-tag--turquoise`. The `priority.colour` values from `case-management.js` are `red`, `yellow`, `blue` -- these map directly to `govuk-tag--red`, `govuk-tag--yellow`, `govuk-tag--blue`. No translation needed.
**Warning signs:** Tags rendering without colour (falling back to default blue).

### Pitfall 3: Missing `version` Variable in Templates
**What goes wrong:** Template cannot find includes or layout because `version` is undefined.
**Why it happens:** The `version` variable is set by middleware in `routes.js` via `res.locals.version`. If rendering from a route that doesn't go through this middleware, or if the URL path doesn't start with a valid version prefix, `version` will be undefined.
**How to avoid:** The v2 router is scoped to `/v2` via `setupRouter("/v2")`, and the middleware in `routes.js` detects `v2` in the path. As long as routes use the scoped router, `version` will always be `"v2"`. Always use `version` (not hardcoded `"v2"`) in templates for consistency.
**Warning signs:** Nunjucks errors about missing template files or undefined variables.

### Pitfall 4: Before-Content Block Override
**What goes wrong:** Dashboard page shows a back link when it should not (it is the top-level landing page).
**Why it happens:** The v2 layout includes `before-content.njk` which shows a back link when `showBackLink` is true. The layout sets `showBackLink = true` by default.
**How to avoid:** In the dashboard template, override `{% block beforeContent %}` and set `showBackLink` to `false` (or omit it). Detail pages should set `showBackLink = true` with an explicit `backLinkHref` pointing to `/v2/dashboard`.
**Warning signs:** Back link appearing on the dashboard page.

### Pitfall 5: Card Layout Breaking on Mobile
**What goes wrong:** The 2x2 grid doesn't collapse to single column on small screens, or cards overflow their containers.
**Why it happens:** GOV.UK grid classes (`govuk-grid-column-one-half`) collapse to full width at the `tablet` breakpoint (641px) by default. Custom card styles might not accommodate this.
**How to avoid:** Use GOV.UK grid classes for the column structure -- they handle responsiveness. For the card itself, use percentage-based or auto widths, avoid fixed pixel widths. Test at mobile viewport (320px-640px).
**Warning signs:** Horizontal scrolling on mobile, overlapping card content.

## Code Examples

Verified patterns from the existing codebase:

### Loading and Transforming Data (Established Pattern)
```javascript
// Source: app/routes/v1/manage-registration.js lines 22-23
const { loadSubmissions } = require('../../data/data-loader')
const allSubmissions = loadSubmissions('v2')

// Source: app/lib/case-management.js line 311
const { buildTaskList } = require('../../lib/case-management')
const tasks = buildTaskList(allSubmissions)
// tasks is already sorted: overdue first, then approaching, then on-track
// Within each tier, oldest (highest daysWaiting) first
```

### Task Object Shape (From Phase 1)
```javascript
// Source: app/lib/case-management.js lines 170-183 (registration task builder)
// Every task has these normalised fields:
{
  taskType: 'registration',        // 'registration' | 'packaging-data' | 'approved-person' | 'org-details'
  orgName: 'Acme Recycling Ltd',
  orgId: '123456',
  refNumber: 'R25EP1234567891',
  submissionDate: Date,            // Parsed Date object
  daysWaiting: 101,                // Integer, days since submission
  priority: {
    tier: 'overdue',               // 'overdue' | 'approaching' | 'on-track'
    colour: 'red',                 // 'red' | 'yellow' | 'blue'
    label: 'Overdue'               // Human-readable label
  },
  personName: null,                // Only populated for approved-person tasks
  personId: null,                  // Only populated for approved-person tasks
  producerType: 'large',           // 'large' | 'small' | null
  typeLabel: 'Large producer'      // Display label from submission data
}
```

### GOV.UK Tag Macro Usage
```nunjucks
{# Source: GOV.UK Frontend v5 tag component #}
{{ govukTag({
  text: "Overdue",
  classes: "govuk-tag--red"
}) }}

{{ govukTag({
  text: "3",
  classes: "govuk-tag--grey"
}) }}
```

### Nunjucks Include With Loop Variable Access
```nunjucks
{# Source: Nunjucks documentation - includes inherit calling scope #}
{% for task in group.tasks %}
  {# task variable is available inside the include #}
  {% include "v2/includes/task-card.njk" %}
{% endfor %}
```

### Route Module Registration (v1 Convention)
```javascript
// Source: app/routes/v1/index.js lines 19-28
const { registerManageRegistrationRoutes } = require('./manage-registration')
registerManageRegistrationRoutes(router)
```

### Back Link Override Pattern
```nunjucks
{# Source: app/views/v2/includes/before-content.njk lines 10-16 #}
{% block beforeContent %}
  {% set showBackLink = true %}
  {% set backLinkHref = "/v2/dashboard" %}
  {% set backLinkText = "Back to dashboard" %}
  {% include version ~ "/includes/before-content.njk" %}
{% endblock %}
```

### SCSS Card Styling Pattern
```scss
// Source: Project convention from _v1.scss and CLAUDE.md
.v2 {
  .v2-task-card {
    padding: govuk-spacing(3);
    border: 1px solid $govuk-border-colour;
    margin-bottom: govuk-spacing(3);

    &__header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }

    &__body {
      margin-top: govuk-spacing(2);
    }
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| v1: Separate pages per task type (manage-registration, packaging-data, etc.) | v2: Single dashboard with all task types grouped | Phase 2 (this phase) | Users see everything in one place instead of navigating between separate sections |
| v1: Table-based task listing | v2: Card-based task listing | Phase 2 (this phase) | Cards allow richer per-task information display (urgency tags, days waiting) |
| v1: No priority/urgency indicators | v2: Colour-coded urgency tiers from SLA calculation | Phase 1 (built) | Users can identify urgent tasks at a glance |

**Deprecated/outdated:**
- v1's `regulator-index.njk` list-of-links pattern is replaced by the dashboard pattern for v2. The v1 version remains untouched.

## Open Questions

1. **Detail page URL structure for approved-person tasks**
   - What we know: Registration, packaging-data, and org-details tasks are identified by `refNumber`. Approved-person tasks also have a `personId`.
   - What's unclear: Should the detail page URL use `ref` + `personId` (e.g., `/v2/approved-person/details?ref=R25EP...&personId=app-1000`), or just `ref`? Multiple persons can share the same `refNumber`.
   - Recommendation: Use both `ref` and `personId` in the URL for approved-person tasks to uniquely identify the task. Other task types use `ref` only.

2. **Personalised user name source**
   - What we know: Dashboard header says "Your tasks, Sarah". This is a prototype.
   - What's unclear: Where should the user name come from? Phase 5 (Allocation) introduces user identity.
   - Recommendation: Hardcode a default name (e.g., "Sarah") in the route handler for now. Add a `TODO` comment noting Phase 5 will make this dynamic. Could also use `req.session.data['v2-user-name']` to allow switching via URL parameter for testing.

3. **Dashboard URL vs regulator-index**
   - What we know: v2 currently has `regulator-index.njk` as its landing page. The dashboard should be the landing page.
   - What's unclear: Should the dashboard replace `regulator-index.njk` or be a separate page?
   - Recommendation: Create `dashboard.njk` as a new page and update `regulator-index.njk` to redirect to `/v2/dashboard`. This keeps the convention that each version has a `regulator-index` entry point (used by the index page discovery system) while making the dashboard the actual landing experience.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest v30.2.0 |
| Config file | `jest.config.js` (exists, roots: `tests/`) |
| Quick run command | `npx jest --testPathPattern dashboard` |
| Full suite command | `npx jest` |
| Estimated runtime | ~2 seconds |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DASH-01 | Tasks grouped by type with correct counts | unit | `npx jest tests/routes/dashboard.test.js -t "groups" -x` | No -- Wave 0 gap |
| DASH-02 | Tasks within groups maintain priority sort order | unit | `npx jest tests/routes/dashboard.test.js -t "sort" -x` | No -- Wave 0 gap |
| DASH-03 | Each task has colour-coded tag and days waiting | unit (existing) | `npx jest tests/lib/case-management.test.js -t "urgency" -x` | Yes -- covered by Phase 1 tests |
| DASH-04 | Summary shows total and per-type counts | unit | `npx jest tests/routes/dashboard.test.js -t "summary" -x` | No -- Wave 0 gap |
| TASK-01 | Click-through links resolve to detail pages | manual-only | Manual browser test | N/A -- template output, no route logic to test |

### Nyquist Sampling Rate
- **Minimum sample interval:** After every committed task, run: `npx jest`
- **Full suite trigger:** Before merging final task of any plan wave
- **Phase-complete gate:** Full suite green before `/gsd:verify-work` runs
- **Estimated feedback latency per task:** ~2 seconds

### Wave 0 Gaps (must be created before implementation)
- [ ] `tests/routes/dashboard.test.js` -- covers DASH-01, DASH-02, DASH-04 (grouping logic, sort preservation, summary counts)
- Note: DASH-03 is already covered by `tests/lib/case-management.test.js` (urgency calculations). TASK-01 is template-level (link href values) and best verified by manual browser testing.

The grouping and summary logic in the dashboard route handler is the testable unit. Extract the grouping function so it can be tested independently of Express req/res. The template rendering (card HTML, grid layout, tag display) is verified manually.

## Sources

### Primary (HIGH confidence)
- `app/lib/case-management.js` -- Phase 1 output; `buildTaskList()` API, task object shape, sorting logic
- `app/data/data-loader.js` -- Phase 1 output; `loadSubmissions()` API
- `app/data/sla-config.json` -- SLA thresholds configuration
- `app/routes/v1/index.js` -- Established route module registration pattern
- `app/routes/v1/manage-registration.js` -- Established detail page route pattern
- `app/views/layouts/v2.njk` -- v2 layout structure, before-content include pattern
- `app/views/v2/includes/before-content.njk` -- Back link and phase banner pattern
- `app/assets/sass/_v1.scss` -- Established SCSS scoping pattern (`.v1 { }`)
- `app/routes.js` -- Version detection middleware, route loading
- `tests/lib/case-management.test.js` -- Existing test patterns and Jest configuration
- `.planning/phases/01-foundation-and-data-layer/01-VERIFICATION.md` -- Confirmed Phase 1 outputs

### Secondary (MEDIUM confidence)
- GOV.UK Frontend tag component classes (`govuk-tag--red`, `govuk-tag--yellow`, `govuk-tag--blue`) -- based on GOV.UK Design System documentation and v5 source
- GOV.UK grid responsive behaviour (`govuk-grid-column-one-half` collapses at tablet breakpoint) -- based on GOV.UK Frontend grid documentation

### Tertiary (LOW confidence)
- None -- all findings verified against existing codebase

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all dependencies already installed, no new packages needed
- Architecture: HIGH -- follows established v1 patterns, Phase 1 utilities are verified and tested
- Pitfalls: HIGH -- identified from direct codebase inspection, not hypothetical

**Research date:** 2026-02-24
**Valid until:** 2026-03-24 (stable -- GOV.UK Prototype Kit and project structure unlikely to change)
