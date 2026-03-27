# Phase 4: Task Actions - Research

**Researched:** 2026-02-24
**Domain:** GOV.UK Prototype Kit -- action flows, session-based state, detail page content
**Confidence:** HIGH

## Summary

Phase 4 replaces the four placeholder detail pages in v2 with full content and working approve/query/reject action flows. The existing v1 implementation provides a complete reference for all four task types -- registrations, packaging data, approved persons, and organisation details -- each with their own detail page layout and action patterns. The v2 detail pages currently show minimal summary lists with a "Phase 4" inset text placeholder.

The core technical challenge is twofold: (1) enriching the v2 task object to carry the additional fields needed for detail pages (currently the `buildTaskList` function strips most raw submission data), and (2) implementing the action flow pattern (detail page with buttons, confirmation/reason page, POST handler that sets session flags, redirect back to origin with banner). The v1 codebase demonstrates this exact pattern across all four task types, and the user has decided to simplify the approve confirmation from v1's yes/no radio to a confirm-button-only pattern.

**Primary recommendation:** Pass the full raw submission object alongside the existing task object to detail page templates, add action routes as a new module (`app/routes/v2/actions.js`) registered via the v2 index, and use the existing v1 session-flag-then-redirect pattern for success banners -- but redirect to the user's origin (dashboard or org view) instead of back to the detail page.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Keep the same information as v1 but with a cleaner layout (remove empty action columns, tidy structure)
- Each task type has its own tailored detail page -- registrations show Companies House info, approved persons show person details, etc.
- Include read-only producer and regulator comments sections
- Keep external links (Companies House register, Power BI) as they're part of the review process
- Separate confirmation page before completing any action (standard GDS pattern)
- Reason required for negative actions (refuse/reject) -- character count textarea like v1
- Positive actions (approve) use a confirm-button-only pattern: page heading asks the question, single "Approve [task type]" button plus "Cancel" link (no yes/no radio)
- Actions are status-aware: available actions change based on current task status
- Buttons at the bottom of the detail page (same position as v1 -- the cleaner page should be short enough)
- Three-button hierarchy: primary (green) for approve, secondary (grey) for query, warning (red) for reject
- Consistent labels across all four task types: "Approve", "Query", "Reject" (not type-specific wording)
- After completing an action, user returns to where they came from (dashboard if from dashboard, org view if from org view)
- Success notification banner follows v1 pattern: "[OrgName]'s [task type] has been [approved/rejected]" with "The organisation has been notified by email."
- Colour-coded banners: green success banner for approve, red error banner for reject
- Actioned tasks are removed from pending lists immediately

### Claude's Discretion
- Exact field ordering and grouping within each task type's detail page
- How the "Query" action works (simple page with textarea, or more structured)
- Comment section styling and placement
- How to handle edge cases in task status transitions

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TASK-02 | User sees a success notification banner after completing a grant/refuse/accept/reject action | Session flag pattern from v1 fully documented; v2 needs banner rendering on dashboard and org view pages (not on detail pages as v1 does); `govukNotificationBanner` macro usage verified across all four v1 task types |
| TASK-03 | Detail pages are simplified compared to v1, with fewer fields and action buttons above the fold | All four v1 detail pages analysed for field content; v2 task object field gap identified; action button pattern (3-button hierarchy) defined; cleaner layout removes empty action columns and card wrappers |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Already in use; pages auto-served as GET routes |
| GOV.UK Frontend | v5.13.0 | Component macros | Already in use; `govukNotificationBanner`, `govukCharacterCount`, `govukButton`, `govukSummaryList` all required |
| Express.js | (bundled) | Route handling | POST handlers for action forms |
| Nunjucks | (bundled) | Templating | Detail page templates |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Jest | ^30.2.0 | Testing | Already configured; `npm test` runs all tests |

### Alternatives Considered
None -- the stack is fully established. No new dependencies needed for this phase.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── routes/v2/
│   ├── index.js              # Register action routes here
│   ├── dashboard.js           # Existing -- add banner flag checks to GET handlers
│   └── actions.js             # NEW -- approve/reject/query POST handlers
├── views/v2/
│   ├── registration/
│   │   ├── details.njk        # REPLACE placeholder with full content + action buttons
│   │   ├── approve.njk        # NEW -- confirm-button-only page
│   │   └── reject.njk         # NEW -- reason textarea page
│   ├── packaging-data/
│   │   ├── details.njk        # REPLACE placeholder
│   │   ├── approve.njk        # NEW
│   │   └── reject.njk         # NEW
│   ├── approved-person/
│   │   ├── details.njk        # REPLACE placeholder
│   │   ├── approve.njk        # NEW
│   │   └── reject.njk         # NEW
│   ├── org-details/
│   │   ├── details.njk        # REPLACE placeholder
│   │   ├── approve.njk        # NEW
│   │   └── reject.njk         # NEW
│   └── includes/
│       └── comments.njk       # NEW -- reusable read-only comments section
```

### Pattern 1: Enriched Task Object for Detail Pages
**What:** The current `buildTaskList()` in `case-management.js` creates a normalised task with ~12 fields. Detail pages need more data (registeredAddress, companiesHouseNumber, submittedBy, email, telephone, etc.). Rather than expanding the task object (which would bloat the dashboard), pass the raw submission alongside the task to detail page routes.
**When to use:** All four detail page GET routes.
**Example:**
```javascript
router.get('/registration/details', function (req, res) {
  const ref = req.query.ref
  const from = req.query.from
  const fromOrgId = req.query.orgId
  if (!ref) return res.redirect('/v2/dashboard')

  const submissions = loadSubmissions('v2')
  const tasks = buildTaskList(submissions)
  const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'registration' })

  // Find the raw submission for additional detail fields
  const submission = submissions.find(function (s) { return s.refNumber === ref })

  if (!task) return res.redirect('/v2/dashboard')

  // Check for success banner flags
  var showBanner = null
  var bannerAction = null
  if (req.session.data && req.session.data['v2-action-ref'] === ref) {
    bannerAction = req.session.data['v2-action-type']
    showBanner = true
    delete req.session.data['v2-action-ref']
    delete req.session.data['v2-action-type']
  }

  res.render('v2/registration/details', {
    task: task,
    submission: submission,
    from: from,
    fromOrgId: fromOrgId,
    showBanner: showBanner,
    bannerAction: bannerAction
  })
})
```

### Pattern 2: Approve Confirmation Page (Button-Only)
**What:** User decision: no yes/no radio for positive actions. Instead, a page heading asks the question, a primary button confirms, and a Cancel link returns to detail page.
**When to use:** All four approve confirmation pages.
**Example:**
```nunjucks
{% extends "layouts/" ~ version ~ ".njk" %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <form method="post" action="/v2/registration/approve">
      <input type="hidden" name="ref" value="{{ ref }}">
      <input type="hidden" name="from" value="{{ from }}">
      <input type="hidden" name="orgId" value="{{ fromOrgId }}">

      <h1 class="govuk-heading-l">Are you sure you want to approve this registration?</h1>
      <p class="govuk-body">{{ orgName }} will be notified by email.</p>

      <div class="govuk-button-group">
        {{ govukButton({ text: "Approve registration" }) }}
        <a href="/v2/registration/details?ref={{ ref }}&from={{ from }}&orgId={{ fromOrgId }}" class="govuk-link">Cancel</a>
      </div>
    </form>
  </div>
</div>
{% endblock %}
```

### Pattern 3: Reject with Reason Page
**What:** Character count textarea for rejection reason, warning-style submit button, cancel link.
**When to use:** All four reject pages.
**Example:**
```nunjucks
{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <form method="post" action="/v2/registration/reject">
      <input type="hidden" name="ref" value="{{ ref }}">
      <input type="hidden" name="from" value="{{ from }}">
      <input type="hidden" name="orgId" value="{{ fromOrgId }}">

      {{ govukCharacterCount({
        name: "rejectionReason",
        id: "rejectionReason",
        maxlength: 500,
        label: {
          text: "Why are you rejecting this registration?",
          classes: "govuk-label--l",
          isPageHeading: true
        },
        hint: {
          text: "The organisation will be sent this reason by email."
        }
      }) }}

      <div class="govuk-button-group">
        {{ govukButton({ text: "Reject registration", classes: "govuk-button--warning" }) }}
        <a href="/v2/registration/details?ref={{ ref }}&from={{ from }}&orgId={{ fromOrgId }}" class="govuk-link">Cancel</a>
      </div>
    </form>
  </div>
</div>
{% endblock %}
```

### Pattern 4: Session Flag → Redirect → Banner → Clear
**What:** The established v1 pattern for showing success/failure banners. After an action POST, set session flags with the task ref and action type, redirect to the return destination (dashboard or org view), render the banner on that destination page, then immediately clear the flags.
**When to use:** All action POST handlers.
**Critical difference from v1:** v1 redirects back to the detail page and shows the banner there. v2 redirects to the origin (dashboard or org view) per user decision. The banner must therefore render on the dashboard and org view templates, not the detail page.
**Example:**
```javascript
router.post('/registration/approve', function (req, res) {
  var ref = req.body.ref
  var from = req.body.from
  var orgId = req.body.orgId

  // Find task to get orgName for banner
  var submissions = loadSubmissions('v2')
  var tasks = buildTaskList(submissions)
  var task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'registration' })

  // Set session flags for banner
  req.session.data['v2-action-ref'] = ref
  req.session.data['v2-action-type'] = 'approved'
  req.session.data['v2-action-orgName'] = task ? task.orgName : ''
  req.session.data['v2-action-taskType'] = 'registration'

  // Redirect to origin
  if (from === 'org' && orgId) {
    res.redirect('/v2/organisation?orgId=' + orgId)
  } else {
    res.redirect('/v2/dashboard')
  }
})
```

### Pattern 5: Carrying Origin Context Through Action Flow
**What:** The `from` and `orgId` query params (established in Phase 3) must be carried through the entire action flow: detail page -> confirmation/reason page -> POST handler -> redirect. Use hidden form fields on confirmation pages.
**When to use:** Every confirmation/reason page and POST handler.

### Anti-Patterns to Avoid
- **Building HTML strings in route files:** Never construct banner HTML in routes. Pass data objects (`bannerAction`, `orgName`, `taskType`) and let templates render the banner markup.
- **Modifying the shared `case-management.js` task object:** Don't add all the raw submission fields to the task object. The task object is designed to be lightweight for dashboard rendering. Pass the raw submission as a separate template variable.
- **Rendering from POST handlers:** Always redirect after POST (PRG pattern). v1 follows this correctly.
- **Forgetting to clear session flags:** Banners will persist on page refresh if flags aren't deleted immediately after reading.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Character-counted textarea | Custom character counter | `govukCharacterCount` macro | Handles accessible announcements, JS counting, error states |
| Notification banners | Custom banner HTML | `govukNotificationBanner` macro | Handles colour coding, title, role="alert" for screen readers |
| Summary lists | Custom `<dl>` markup | `govukSummaryList` macro | Handles responsive layout, action links, accessibility |
| Comments section | Complex card layout | Simple `govukSummaryList` with card option or basic `govuk-summary-card` | Cleaner than v1's inline-style-heavy macro |

**Key insight:** v1's `summaryCardComments` macro uses inline styles (`style="padding: 30px;"`, `style="margin:0px;"`) which is against GOV.UK conventions. v2 should use standard `govuk-summary-card` markup or a simple styled section without inline styles.

## Common Pitfalls

### Pitfall 1: Session Flag Namespace Collisions
**What goes wrong:** v1 uses generic keys like `rejectionReason`, `justGrantedRef`. If v1 and v2 share a session, these flags could bleed between versions.
**Why it happens:** Both versions run in the same Express app with a shared session.
**How to avoid:** Prefix all v2 session keys with `v2-` (per STATE.md decision). Use keys like `v2-action-ref`, `v2-action-type`, `v2-action-orgName`, `v2-action-taskType`.
**Warning signs:** Banners appearing unexpectedly, or wrong data in banners.

### Pitfall 2: Lost Origin Context During Multi-Page Action Flows
**What goes wrong:** User arrives at detail page from org view (with `from=org&orgId=123456`). They click "Reject", fill in the reason, submit. The POST handler doesn't know they came from the org view because the `from`/`orgId` params weren't carried through.
**Why it happens:** Query params only persist on the URL. When the user navigates to a confirmation page, the params must be explicitly forwarded.
**How to avoid:** Pass `from` and `orgId` as hidden form fields on every confirmation/reason page. Read them from `req.body` in POST handlers.
**Warning signs:** Users always returning to dashboard after actions, regardless of where they started.

### Pitfall 3: Actioned Tasks Still Appearing in Pending Lists
**What goes wrong:** After approving a registration, the user returns to the dashboard and the task is still there.
**Why it happens:** In a prototype with JSON data (not a database), the submission data reloads fresh from file on every request. Session-based status changes don't persist across requests.
**How to avoid:** Store actioned task refs in session (e.g., `v2-actioned-refs` array). Filter these out in the dashboard and org view route handlers before rendering. This is a prototype-appropriate solution -- not production-grade.
**Warning signs:** Tasks reappearing after page refresh or navigation.

### Pitfall 4: Banner Showing on Wrong Page After Direct URL Access
**What goes wrong:** User completes an action, gets redirected with banner flags set, but then navigates away before the banner page loads. Next time they visit dashboard, an old banner appears.
**Why it happens:** Session flags persist until explicitly cleared.
**How to avoid:** Clear flags immediately after reading them in the GET handler, even if the banner isn't rendered (e.g., if the page errors). The v1 pattern does this correctly -- read flags, set template vars, delete flags, then render.

### Pitfall 5: Data Loader Caching Prevents Status Updates
**What goes wrong:** `data-loader.js` caches submissions in memory. If action routes modify submission status in the JSON data, the cache serves stale data.
**Why it happens:** `loadSubmissions()` returns cached data after first load.
**How to avoid:** Don't modify the JSON files for prototype actions. Use session-based status overrides (actioned refs list) and filter at the route level. This avoids cache invalidation complexity entirely.

## Code Examples

### Example 1: Three-Button Action Group on Detail Page
```nunjucks
{# Action buttons -- only show when task status allows #}
<div class="govuk-button-group">
  {{ govukButton({
    text: "Approve",
    href: "/v2/registration/approve?ref=" ~ task.refNumber ~ "&from=" ~ from ~ "&orgId=" ~ fromOrgId
  }) }}
  {{ govukButton({
    text: "Query",
    classes: "govuk-button--secondary",
    href: "/v2/registration/query?ref=" ~ task.refNumber ~ "&from=" ~ from ~ "&orgId=" ~ fromOrgId
  }) }}
  {{ govukButton({
    text: "Reject",
    classes: "govuk-button--warning",
    href: "/v2/registration/reject?ref=" ~ task.refNumber ~ "&from=" ~ from ~ "&orgId=" ~ fromOrgId
  }) }}
</div>
```

### Example 2: Success Banner on Dashboard/Org View
```nunjucks
{# Success/error banner after action #}
{% if actionBanner %}
  {% if actionBanner.type == 'approved' %}
    {% set bannerHtml %}
      <h3 class="govuk-notification-banner__heading">
        {{ actionBanner.orgName }}'s {{ actionBanner.taskLabel }} has been approved
      </h3>
      <p class="govuk-body">The organisation has been notified by email.</p>
    {% endset %}
    {{ govukNotificationBanner({
      html: bannerHtml,
      type: "success",
      titleText: "Success"
    }) }}
  {% elif actionBanner.type == 'rejected' %}
    {% set bannerHtml %}
      <h3 class="govuk-notification-banner__heading">
        {{ actionBanner.orgName }}'s {{ actionBanner.taskLabel }} has been rejected
      </h3>
      <p class="govuk-body">The organisation has been notified by email.</p>
    {% endset %}
    {{ govukNotificationBanner({
      html: bannerHtml,
      type: "error",
      titleText: "Rejected"
    }) }}
  {% endif %}
{% endif %}
```

### Example 3: Reading and Clearing Session Flags in Route
```javascript
// In dashboard GET handler -- check for action banner flags
var actionBanner = null
if (req.session.data && req.session.data['v2-action-ref']) {
  actionBanner = {
    ref: req.session.data['v2-action-ref'],
    type: req.session.data['v2-action-type'],
    orgName: req.session.data['v2-action-orgName'],
    taskLabel: req.session.data['v2-action-taskType']
  }
  // Clear immediately
  delete req.session.data['v2-action-ref']
  delete req.session.data['v2-action-type']
  delete req.session.data['v2-action-orgName']
  delete req.session.data['v2-action-taskType']
}

res.render('v2/dashboard', {
  // ... existing vars ...
  actionBanner: actionBanner
})
```

### Example 4: Filtering Actioned Tasks from Pending Lists
```javascript
// After building task list, filter out actioned tasks
var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
var pendingTasks = tasks.filter(function (t) {
  return actionedRefs.indexOf(t.refNumber) === -1
})
```

### Example 5: Clean Comments Section (v2 Replacement for v1 Macro)
```nunjucks
{# Read-only comments section #}
<h2 class="govuk-heading-m">Comments</h2>

{{ govukSummaryList({
  card: { title: { text: "Producer comments" } },
  rows: [{
    key: { text: "Comment" },
    value: { text: "We have provided the latest financial reports as requested." }
  }]
}) }}

{{ govukSummaryList({
  card: { title: { text: "Regulator comments" } },
  rows: [{
    key: { text: "Comment" },
    value: { text: "Reviewed the provided documents. All requirements met." }
  }]
}) }}
```

## Data Architecture

### Fields Available in Raw Submissions (After Flattening)
These fields exist in the flattened submission data and are needed by detail pages but NOT in the current task object:

| Field | Present in Task? | Needed by Detail Page | Task Types |
|-------|-----------------|----------------------|------------|
| `registeredAddress` | No | Yes | Registration, Org details |
| `companiesHouseNumber` | No | Yes | Registration, Approved person |
| `telephone` | No | Yes | All |
| `email` | No | Yes | All |
| `submittedBy` | No | Yes | All |
| `accountRole` | No | Yes | Registration, Packaging data |
| `registrationFees` | No | Yes | Registration |
| `SubmissionPeriod` | No | Yes | Packaging data |
| `time` | No | Yes | All (submission time) |
| `persons[]` | No (only personName/personId) | Yes | Approved person |
| `persons[].role` | No | Yes | Approved person |
| `persons[].telephone` | No | Yes | Approved person |
| `persons[].email` | No | Yes | Approved person |

### Task Type → Detail Page Field Map
| Task Type | v1 Fields Shown | v2 Simplified Fields |
|-----------|----------------|---------------------|
| Registration | Org type, org ID, ref, address, Companies House, Power BI, status, date/time, submitted by, account role, telephone, email, declared by, file downloads, payment details, comments | Org type, org ID, ref, address, Companies House link, Power BI link, submitted date, submitted by, comments |
| Packaging data | Org type, org ID, Power BI, submission period, status, date/time, submitted by, account role, telephone, email, packaging data file, warning text | Org type, org ID, ref, Power BI link, submission period, submitted date, submitted by, comments |
| Approved person | Org type, address, Companies House, registered nation, person name, type, company role, telephone, email, warning text | Person name, person type, company role, telephone, email, org type, Companies House link, comments |
| Org details | Org type, org ID, address, Companies House, Power BI, submission period, status, date/time, submitted by, account role, telephone, email, declared by, file downloads | Org type, org ID, address, Companies House link, Power BI link, submitted date, submitted by, comments |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest ^30.2.0 |
| Config file | package.json `"test": "jest"` |
| Quick run command | `npx jest --testPathPattern=tests/ --bail` |
| Full suite command | `npm test` |
| Estimated runtime | ~2 seconds |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TASK-02 | Success notification banner after action | unit (route handler) | `npx jest tests/routes/actions.test.js -x` | No -- Wave 0 gap |
| TASK-02 | Session flags set correctly on POST | unit (route handler) | `npx jest tests/routes/actions.test.js -x` | No -- Wave 0 gap |
| TASK-02 | Session flags cleared after banner display | unit (route handler) | `npx jest tests/routes/actions.test.js -x` | No -- Wave 0 gap |
| TASK-03 | Detail page renders with full submission data | unit (route handler) | `npx jest tests/routes/dashboard.test.js -x` | Partially -- existing test file covers groupTasks only |
| TASK-03 | Actioned tasks filtered from pending lists | unit | `npx jest tests/routes/actions.test.js -x` | No -- Wave 0 gap |

### Nyquist Sampling Rate
- **Minimum sample interval:** After every committed task -> run: `npx jest --bail`
- **Full suite trigger:** Before merging final task of any plan wave
- **Phase-complete gate:** Full suite green before verify-work runs
- **Estimated feedback latency per task:** ~2 seconds

### Wave 0 Gaps (must be created before implementation)
- [ ] `tests/routes/actions.test.js` -- covers TASK-02 (action POST handlers, session flags, redirects)
- [ ] Extend `tests/routes/dashboard.test.js` -- covers TASK-03 (actioned task filtering)

## Open Questions

1. **Query action implementation**
   - What we know: User wants a "Query" button (grey/secondary). v1 has no query flow implemented (the query button is present but non-functional).
   - What's unclear: Whether query needs a confirmation page with textarea, or just a simple confirmation, or should be left as a placeholder like v1.
   - Recommendation: Implement as a simple textarea page (similar to reject but without warning styling). This is Claude's discretion per CONTEXT.md. Keep it minimal -- heading "What do you want to query?", textarea, "Send query" button + Cancel link.

2. **Comment data source**
   - What we know: v1 hardcodes comment text directly in templates. There are no comment fields in `submissions.json`.
   - What's unclear: Whether comments should come from data or remain hardcoded.
   - Recommendation: Hardcode representative comment text in detail page templates (matching v1 approach). This is a prototype -- real comment data would come from a database.

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `app/views/v1/manage-registration/org-registration-details.njk` -- v1 registration detail page with full field list and action buttons
- Codebase analysis: `app/views/v1/manage-registration/grant-reg.njk` -- v1 grant confirmation (yes/no radio pattern to be simplified)
- Codebase analysis: `app/views/v1/manage-registration/refuse-reg.njk` -- v1 refuse with character count textarea
- Codebase analysis: `app/views/v1/approved-person-applications/approved-person-details.njk` -- v1 approved person detail with accept/reject
- Codebase analysis: `app/views/v1/packaging-data/packaging-data-details.njk` -- v1 packaging data detail with accept/reject
- Codebase analysis: `app/views/v1/manage-organisation-details/manage-organisation-details.njk` -- v1 org details with accept/reject
- Codebase analysis: `app/routes/v1/manage-registration.js` lines 377-506 -- v1 grant/refuse POST handlers with session flag pattern
- Codebase analysis: `app/routes/v2/dashboard.js` -- current v2 detail route handlers (placeholders)
- Codebase analysis: `app/lib/case-management.js` -- task object structure and buildTaskList function
- Codebase analysis: `app/data/data-loader.js` -- submission data loading with caching
- Codebase analysis: `app/data/submissions.json` -- raw data fields available

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all patterns established in codebase
- Architecture: HIGH -- v1 provides complete reference implementation for all patterns
- Pitfalls: HIGH -- identified from direct analysis of v1 session management code and v2 caching behaviour

**Research date:** 2026-02-24
**Valid until:** 2026-03-24 (stable -- prototype kit and patterns are well-established)
