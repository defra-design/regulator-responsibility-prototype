# Technology Stack: Case Management Dashboard Patterns

**Project:** pEPR Regulator Case Management Prototype (v2)
**Researched:** 2026-02-23
**Note:** Web search and doc fetching tools were unavailable. Recommendations based on GOV.UK Design System knowledge (training data, May 2025) and codebase analysis. Confidence levels reflect this.

## Recommended Stack

The stack is **not changing** -- GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5. This research focuses on which components, patterns, and utilities within that stack are most relevant for building case management dashboard views.

### GOV.UK Components for the Dashboard

These are the components to use for the v2 dashboard and organisation-centric views. Ordered by importance.

| Component | Macro | Dashboard Use | Why | Confidence |
|-----------|-------|---------------|-----|------------|
| **Summary list with cards** | `govukSummaryList` with `card` option | Task cards grouped by type (registrations, packaging data, approved persons) | Cards provide a title, action links, and structured key-value content. Already used in v1 for org details. The `card.title` shows the task group name and `card.actions` can link to the full list. Each card row surfaces a pending item. | HIGH |
| **Tag** | `govukTag` | Priority/status indicators on each task | Colour-coded tags already used in v1 for submission status. Use `red` for overdue/urgent, `yellow` for approaching SLA, `blue` for pending/normal, `green` for completed, `grey` for inactive. | HIGH |
| **Table** | `govukTable` | List views within each task type (e.g., all pending registrations) | Already used in v1 for submission lists. Add a "Priority" or "Days waiting" column for v2. Use `format: "numeric"` for the age/days column. | HIGH |
| **Notification banner** | `govukNotificationBanner` | Success/action confirmations after completing a task | Already used in v1 for grant/refuse banners. Reuse the same session-flag pattern for v2 task completions. | HIGH |
| **Inset text** | `govukInsetText` | SLA warnings, priority context on detail pages | Use to highlight "This submission is X days old" or "SLA deadline: Y days remaining" without it being an error. | HIGH |
| **Warning text** | `govukWarningText` | Overdue SLA alerts | When a task has exceeded its SLA, show a warning with the exclamation icon. More urgent than inset text. | HIGH |
| **Tabs** | `govukTabs` | Organisation-centric view: group related tasks by type | Already used in v1 for org details (approved person, delegated persons, admin users). For v2 org view, tabs could separate "Registrations", "Packaging data", "Organisation details", "People". **However**: the project decision says "Single org page (not tabbed)" -- so consider using section headings instead. See Architecture notes. | MEDIUM |
| **Pagination** | `govukPagination` | Paginating long task lists | Already implemented in v1 for submission tables. Reuse the same pagination builder. | HIGH |
| **Back link** | `govukBackLink` | Navigation from detail pages back to dashboard | Standard pattern already in v1. | HIGH |
| **Button group** | `govukButton` with `govuk-button-group` | Action buttons on task detail pages (grant, refuse, query) | Already used in v1 detail pages. Keep the same pattern but potentially reduce to fewer steps. | HIGH |
| **Phase banner** | `govukPhaseBanner` | Mark v2 as Alpha/experimental | Signals to research participants this is an early prototype. | LOW (nice-to-have) |

### GOV.UK Components NOT Needed

| Component | Why Not |
|-----------|---------|
| **Task list** (`govukTaskList`) | Task list is for multi-step forms ("check your eligibility" style). The dashboard is a workqueue, not a guided flow. Do not confuse task management with the Task List component. |
| **Accordion** | Hides content by default -- bad for a dashboard where users need to scan quickly. Use visible sections instead. |
| **Details** (progressive disclosure) | Same issue -- dashboard should surface information, not hide it. Reserve for secondary info on detail pages only. |
| **Select/dropdown** | For filters, checkboxes are better (already used in v1). Radios for sort order. |

### Dashboard Layout Pattern

There is no official "dashboard" component in the GOV.UK Design System. The recommended pattern used by internal government services is:

**Pattern: Summary cards as a dashboard**

```nunjucks
{# Dashboard: grouped task cards #}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-full">
    <h1 class="govuk-heading-xl">Your tasks</h1>

    {# Registration tasks card #}
    {{ govukSummaryList({
      card: {
        title: { text: "Registration submissions" },
        actions: {
          items: [{
            href: "/" + version + "/registrations",
            text: "View all",
            visuallyHiddenText: "registration submissions"
          }]
        }
      },
      rows: registrationRows
    }) }}

    {# Packaging data card #}
    {{ govukSummaryList({
      card: {
        title: { text: "Packaging data submissions" },
        actions: {
          items: [{
            href: "/" + version + "/packaging-data",
            text: "View all",
            visuallyHiddenText: "packaging data submissions"
          }]
        }
      },
      rows: packagingRows
    }) }}
  </div>
</div>
```

This is the same component already used in v1's `organisation-details.njk` for the approved person card. Scale it to multiple task groups.

**Alternative: Count-based dashboard with simple links**

For a higher-level overview, use heading + body text + count badges:

```nunjucks
<div class="govuk-grid-row">
  <div class="govuk-grid-column-one-third">
    <div class="app-card">
      <h2 class="govuk-heading-m">
        <a href="/{{ version }}/registrations" class="govuk-link govuk-link--no-visited-state">
          Registration submissions
        </a>
      </h2>
      <p class="govuk-body">
        <strong class="govuk-tag govuk-tag--red">3 overdue</strong>
        <strong class="govuk-tag govuk-tag--yellow">7 approaching SLA</strong>
        <strong class="govuk-tag govuk-tag--blue">12 pending</strong>
      </p>
    </div>
  </div>
  {# repeat for other task types #}
</div>
```

This would need minimal custom SCSS (`.app-card` for padding/border). Use the GOV.UK grid columns for the layout.

**Recommendation:** Start with summary cards (no custom CSS needed). If user research shows they want a higher-level count view first, add the count-based pattern as a second iteration.

### Priority/SLA Calculation Utilities

Build these in `app/lib/` or `app/utils/`. No npm packages needed -- the calculations are straightforward.

| Utility | Purpose | Implementation |
|---------|---------|----------------|
| `calculateAge(dateString)` | Convert submission date to days elapsed | Parse the existing "15 Nov 2025" format with `new Date()`, diff against `Date.now()`, return integer days |
| `getPriorityLevel(daysElapsed, slaConfig)` | Map age to priority tier | Simple thresholds: `> 30 days = overdue (red)`, `> 20 days = approaching (yellow)`, `<= 20 days = normal (blue)`. Make thresholds configurable per task type. |
| `sortByPriority(submissions)` | Sort submissions oldest-first | Sort by parsed date ascending (oldest = highest priority) |
| `groupByType(submissions)` | Group submissions by task type | Group by `registrationStatus`, `packagingStatus`, person applications etc. for dashboard cards |
| `getOrgTasks(submissions, orgId)` | Get all tasks for one organisation | Filter submissions by `orgId`, return grouped by type for the org-centric view |

**Do NOT install `date-fns`, `dayjs`, or `moment`.** The date calculations needed (day difference, date parsing) are trivial with native JavaScript `Date`. Adding a date library to a prototype is over-engineering. The existing date format "15 Nov 2025" can be parsed with `new Date("15 Nov 2025")` which works in all modern Node.js versions.

### Data Additions to submissions.json

The existing data structure supports most of what v2 needs. Minimal additions:

| Field | Type | Purpose | Notes |
|-------|------|---------|-------|
| No new fields needed for basic priority | -- | Age is calculated from existing `date` field | Parse "15 Nov 2025" at runtime |
| `slaDeadline` (optional) | String | Explicit SLA deadline if it differs from a standard calculation | Only add if different task types have different SLAs |

The existing `status`, `statusColour`, `date`, `type`, `orgId`, and `orgName` fields provide everything needed for dashboard grouping, filtering, and priority sorting.

### Session Data for v2

| Key | Purpose | Pattern |
|-----|---------|---------|
| `v2-sort-order` | Remember user's preferred sort (oldest first, newest first) | Store on filter POST, read on GET |
| `v2-active-filters` | Dashboard-level filters (task type, status) | Same pattern as v1 filter handling |
| `v2-show-success-banner` | One-time success message after task completion | Set flag -> redirect -> show banner -> clear flag (same as v1) |
| `v2-last-completed-task` | Context for the success banner (which task was just actioned) | Store org name and action type before redirect |

### SCSS for v2

Create `app/assets/sass/_v2.scss` and wrap all v2-specific styles in `.v2 { }`. Import in `application.scss`.

Expected custom styles needed (keep minimal):

```scss
.v2 {
  // Dashboard card count badges - override tag spacing for inline display
  .app-dashboard-counts .govuk-tag {
    margin-right: govuk-spacing(2);
    margin-bottom: govuk-spacing(1);
  }

  // Priority indicator on table rows
  .app-priority-overdue {
    border-left: 4px solid $govuk-colour("red");
    padding-left: govuk-spacing(2);
  }

  // Org view section spacing
  .app-org-section {
    margin-bottom: govuk-spacing(8);
  }
}
```

Use GOV.UK spacing and colour functions/variables, not hard-coded values.

### Route Structure for v2

```
app/routes/v2/
  index.js            # Dashboard route - loads data, groups, sorts, renders
  registrations.js    # Registration list + detail + actions
  packaging-data.js   # Packaging data list + detail + actions
  approved-persons.js # Approved person list + detail + actions
  org-details.js      # Organisation details submissions
  organisation.js     # Organisation-centric view (all tasks for one org)
```

Each route module follows the v1 pattern: load submissions via `data-loader.js`, filter/sort/group in the route handler, pass clean data objects to templates.

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Dashboard layout | Summary cards (`govukSummaryList` with `card`) | Custom card component with HTML/SCSS | Summary cards are a standard GOV.UK component, accessible by default, no custom build needed |
| Priority display | Coloured `govukTag` components | Custom badge/pill component | Tags are the standard GOV.UK way to show status. Users of government services already understand them |
| Date calculations | Native `Date` in `app/utils/` | `date-fns` or `dayjs` npm package | Prototype needs only day-difference calculation. Adding a library is unnecessary complexity |
| Organisation view | Sections with headings (no tabs) | `govukTabs` component | Project decision explicitly says "Single org page (not tabbed)" -- show everything visible |
| Task grouping | Route-side grouping with `Array.reduce` | Client-side JavaScript filtering | Prototype Kit is server-rendered. Do all data processing in routes, pass to templates |
| Sorting | Server-side sort in route handler | Client-side table sort JS | Keep it simple. Server-side sort with a form control (radios for sort order) is more accessible |

## GOV.UK Services Using Similar Patterns

These government services use case management / dashboard patterns worth studying (based on training data knowledge -- verify independently):

| Service | Relevant Pattern | Confidence |
|---------|-----------------|------------|
| **HMCTS case management** (Courts and Tribunals) | Workqueue with case cards, status tags, priority ordering | MEDIUM |
| **DWP agent tools** | Caseworker dashboard showing pending claims grouped by type and age | MEDIUM |
| **HMRC internal tools** | Task-based views with SLA indicators and priority colouring | MEDIUM |
| **Environment Agency waste permits** | Submission review queues with status filtering | MEDIUM |
| **NHS England** eReferral Service | Referral queues with age-based priority | LOW |

Note: Most internal government services are not publicly accessible. The GOV.UK Design System Community Backlog and the cross-government Slack (#design, #prototype-kit channels) are the best places to find examples of dashboard patterns from other teams.

## Key References

| Resource | URL | Use |
|----------|-----|-----|
| GOV.UK Summary list (with cards) | https://design-system.service.gov.uk/components/summary-list/ | Primary dashboard component |
| GOV.UK Tag component | https://design-system.service.gov.uk/components/tag/ | Status and priority indicators |
| GOV.UK Table component | https://design-system.service.gov.uk/components/table/ | List views |
| GOV.UK Warning text | https://design-system.service.gov.uk/components/warning-text/ | SLA overdue alerts |
| GOV.UK Notification banner | https://design-system.service.gov.uk/components/notification-banner/ | Action confirmations |
| GOV.UK Prototype Kit docs | https://prototype-kit.service.gov.uk/docs/ | Routing, session, templates |
| GOV.UK Design System Community | https://github.com/alphagov/govuk-design-system-backlog | Dashboard/casework pattern discussions |

## Installation

No new packages needed. The existing stack covers everything:

```bash
# No changes to package.json
# v2 uses only existing dependencies:
#   - govuk-prototype-kit 13.18.1
#   - govuk-frontend 5.13.0
#   - marked 17.0.1 (if docs needed)
```

New files to create (not packages):

```bash
# Route files
app/routes/v2/index.js
app/routes/v2/registrations.js
app/routes/v2/packaging-data.js
app/routes/v2/approved-persons.js
app/routes/v2/org-details.js
app/routes/v2/organisation.js

# Shared utilities
app/utils/priority-utils.js    # calculateAge, getPriorityLevel, sortByPriority
app/utils/grouping-utils.js    # groupByType, getOrgTasks

# Styles
app/assets/sass/_v2.scss

# Views
app/views/v2/dashboard.njk
app/views/v2/layouts/  (copy from v1, update version variable)
app/views/v2/includes/ (dashboard cards, org sections)
```

## Sources

- Codebase analysis of existing v1 implementation (HIGH confidence)
- GOV.UK Design System component documentation (training data, May 2025 -- MEDIUM confidence, verify component APIs against current docs)
- GOV.UK Prototype Kit v13 documentation (training data -- MEDIUM confidence)
- Internal government service patterns (training data -- LOW confidence, based on publicly available references)

---

*Stack research: 2026-02-23*
