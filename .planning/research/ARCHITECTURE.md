# Architecture Patterns

**Domain:** GOV.UK Case Management Dashboard for pEPR Regulator Service
**Researched:** 2026-02-23

## Recommended Architecture

The v2 case management dashboard integrates into the existing versioned architecture as a new version folder (`v2/`) with its own routes, views, includes, and styles. It reuses the shared data layer (`submissions.json` via `data-loader.js`) and extends the shared business logic in `app/lib/` with new aggregation and priority functions.

### High-Level Structure

```
HTTP Request → /v2/*
    ↓
Version Middleware (already exists in routes.js, v2 already in validVersions)
    ↓
v2 Router (app/routes/v2/index.js)
    ↓
Feature Routes: dashboard.js, organisation-view.js, task-actions.js
    ↓
Shared Logic: data-loader.js → NEW: case-management.js (aggregation + priority)
    ↓
Views: app/views/v2/dashboard/, organisation/, task/
```

### Component Boundaries

| Component | Responsibility | Communicates With | New or Modified |
|-----------|---------------|-------------------|-----------------|
| `app/routes/v2/index.js` | Register v2 router, load route modules | All v2 route modules | **NEW** |
| `app/routes/v2/dashboard.js` | Dashboard page: load tasks, apply priority sort, render cards | `case-management.js`, `data-loader.js` | **NEW** |
| `app/routes/v2/organisation-view.js` | Org-centric page: aggregate all tasks for one org | `case-management.js`, `data-loader.js` | **NEW** |
| `app/routes/v2/task-actions.js` | Grant/refuse/accept/reject actions with fewer steps | `data-loader.js`, session data | **NEW** |
| `app/lib/case-management.js` | Priority calculation, task aggregation, org grouping | `data-loader.js` | **NEW** |
| `app/data/data-loader.js` | Load and flatten submissions | `submissions.json` | **EXISTING** (no changes needed) |
| `app/lib/registration-filtering.js` | Filtering, sorting, pagination | Called by route handlers | **EXISTING** (reuse where applicable) |
| `app/views/v2/` | All v2 templates | Route context data | **NEW** |
| `app/views/layouts/v2.njk` | V2 layout extending main | `main.html` | **NEW** |
| `app/assets/sass/_v2.scss` | V2-specific styles | Imported by `application.scss` | **NEW** |
| `app/config.json` | Version metadata | Read by `routes.js` | **MODIFIED** (add v2 entry) |
| `app/routes.js` | Main router, loads v2 routes | `app/routes/v2/` | **MODIFIED** (add `require("./routes/v2")`) |

## Data Flow

### Dashboard Data Flow

```
submissions.json
    ↓
loadSubmissions('v2')  [data-loader.js - existing, returns flattened array]
    ↓
extractTasks(submissions)  [case-management.js - NEW]
  → For each submission, extract discrete tasks:
    - Registration task (if registrationStatus === 'Pending')
    - Packaging data task (if packagingStatus === 'Pending')
    - Approved person tasks (for each person with pending application)
    - Organisation details task (if org details status pending)
    ↓
calculatePriority(task)  [case-management.js - NEW]
  → Parse submission date string ("15 Nov 2025")
  → Calculate age in days from today
  → Assign priority band: Overdue (>30d) / Urgent (15-30d) / Normal (<15d)
  → Return { ...task, ageDays, priorityBand, priorityLabel, priorityColour }
    ↓
groupTasksByType(tasks)  [case-management.js - NEW]
  → Group into: { registrations: [...], packagingData: [...], approvedPersons: [...], orgDetails: [...] }
  → Each group sorted by priority (oldest first)
  → Each group includes count and counts-by-priority-band
    ↓
dashboard.js route handler
  → Pass grouped tasks to template
  → Template renders task type cards with counts and priority indicators
```

### Organisation View Data Flow

```
loadSubmissions('v2')
    ↓
findSubmissionsByOrgId(orgId, submissions)  [case-management.js - NEW]
  → Filter submissions where orgId matches (handles compliance scheme nesting)
  → Return all submissions for that org
    ↓
extractTasks(orgSubmissions)  [reuse from above]
    ↓
calculatePriority(each task)  [reuse from above]
    ↓
organisation-view.js route handler
  → Build org summary: orgName, orgId, type, total pending tasks
  → Pass tasks grouped by type to template
  → Template renders single page with all pending work for that org
```

### Task Action Data Flow (Simplified Review)

```
User clicks "Grant" / "Refuse" / "Accept" / "Reject" on task
    ↓
POST /v2/task/[action]
  → req.body contains: refNumber, action, reason (if refuse/reject)
  → Store action result in session: req.session.data['taskAction'] = { ref, action, orgName }
  → Redirect back to source page (dashboard or org view)
    ↓
GET handler checks session flag
  → Display success banner: "Registration for [orgName] granted"
  → Clear flag immediately
```

## Patterns to Follow

### Pattern 1: Task Extraction from Submissions

Each submission in `submissions.json` contains multiple potential tasks. The v2 architecture needs a function that decomposes submissions into discrete actionable tasks.

**What:** A single submission has `registrationStatus`, `packagingStatus`, and `persons[]` array. Each of these represents a separate task if its status is actionable (Pending, Queried).

**When:** Every dashboard load, every org view load.

**Example:**
```javascript
// app/lib/case-management.js

function extractTasks(submissions) {
  const tasks = [];

  submissions.forEach(submission => {
    // Registration task
    if (['Pending', 'Queried'].includes(submission.registrationStatus)) {
      tasks.push({
        taskType: 'registration',
        taskLabel: 'Registration',
        orgName: submission.orgName,
        orgId: submission.orgId,
        refNumber: submission.refNumber,
        status: submission.registrationStatus,
        statusColour: submission.registrationStatusColour,
        date: submission.date,
        typeLabel: submission.typeLabel
      });
    }

    // Packaging data task
    if (['Pending', 'Queried'].includes(submission.packagingStatus)) {
      tasks.push({
        taskType: 'packaging-data',
        taskLabel: 'Packaging data',
        orgName: submission.orgName,
        orgId: submission.orgId,
        refNumber: submission.refNumber,
        status: submission.packagingStatus,
        statusColour: submission.packagingStatusColour,
        date: submission.date,
        submissionPeriod: submission.SubmissionPeriod
      });
    }

    // Approved person tasks
    if (submission.persons && submission.persons.length > 0) {
      submission.persons.forEach(person => {
        tasks.push({
          taskType: 'approved-person',
          taskLabel: 'Approved person application',
          orgName: submission.orgName,
          orgId: submission.orgId,
          refNumber: submission.refNumber,
          personId: person.id,
          personName: person.name,
          personType: person.type,
          date: person.applicationDate || submission.date,
          status: 'Pending' // persons in data are pending by default
        });
      });
    }
  });

  return tasks;
}
```

### Pattern 2: Priority Calculation from Date Age

**What:** Parse the human-readable date string from submissions and calculate days elapsed. Assign a priority band based on configurable thresholds.

**When:** After task extraction, before rendering.

**Example:**
```javascript
// app/lib/case-management.js

const PRIORITY_BANDS = {
  overdue: { minDays: 30, label: 'Overdue', colour: 'red' },
  urgent: { minDays: 15, label: 'Urgent', colour: 'orange' },
  normal: { minDays: 0, label: 'Normal', colour: 'blue' }
};

function calculatePriority(task) {
  const submissionDate = parseSubmissionDate(task.date);
  const now = new Date();
  const ageDays = Math.floor((now - submissionDate) / (1000 * 60 * 60 * 24));

  let priorityBand = 'normal';
  if (ageDays >= PRIORITY_BANDS.overdue.minDays) {
    priorityBand = 'overdue';
  } else if (ageDays >= PRIORITY_BANDS.urgent.minDays) {
    priorityBand = 'urgent';
  }

  return {
    ...task,
    ageDays,
    priorityBand,
    priorityLabel: PRIORITY_BANDS[priorityBand].label,
    priorityColour: PRIORITY_BANDS[priorityBand].colour
  };
}

function parseSubmissionDate(dateStr) {
  // Handles "15 Nov 2025" format
  return new Date(dateStr);
}
```

### Pattern 3: Reuse Existing Route Registration Pattern

**What:** Follow the exact pattern from `app/routes/v1/index.js` for registering v2 routes.

**When:** Setting up the v2 router.

**Example:**
```javascript
// app/routes/v2/index.js
const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

const { registerDashboardRoutes } = require('./dashboard');
const { registerOrganisationViewRoutes } = require('./organisation-view');
const { registerTaskActionRoutes } = require('./task-actions');

registerDashboardRoutes(router);
registerOrganisationViewRoutes(router);
registerTaskActionRoutes(router);

module.exports = router;
```

### Pattern 4: Session Flag for Action Feedback

**What:** Reuse the existing set-flag-then-redirect pattern from v1 for showing success banners after task actions.

**When:** After any grant/refuse/accept/reject action.

**Example:**
```javascript
// In task-actions.js
router.post('/task/grant-registration', function(req, res) {
  const refNumber = req.body.refNumber;
  const submission = findSubmissionByRef(refNumber, allSubmissions);

  req.session.data['taskActionType'] = 'granted';
  req.session.data['taskActionOrgName'] = submission.orgName;
  req.session.data['taskActionRef'] = refNumber;

  // Redirect back to where user came from
  const returnTo = req.body.returnTo || '/v2/dashboard/dashboard';
  res.redirect(returnTo);
});
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Reading JSON Directly in Routes

**What:** Several v1 routes read `submissions.json` directly with `fs.readFileSync` instead of using `data-loader.js`.

**Why bad:** Bypasses the flattening logic, misses cache, duplicates file reading code.

**Instead:** Always use `loadSubmissions(version)` from `data-loader.js`. The approved-person and packaging-data v1 routes read the raw JSON directly -- v2 should not repeat this mistake. If v2 needs the raw (unflattened) data for any reason, add a method to the data loader rather than reading the file directly.

### Anti-Pattern 2: Duplicating Business Logic in Route Handlers

**What:** The v1 approved-person route handler contains ~80 lines of inline filtering logic rather than extracting it to `app/lib/`.

**Why bad:** Can't reuse the logic across routes. Dashboard and org view both need task extraction.

**Instead:** Put all task extraction, priority calculation, and aggregation logic in `app/lib/case-management.js`. Route handlers should call library functions, not implement business logic.

### Anti-Pattern 3: Building HTML in Route Handlers

**What:** Constructing display strings or HTML in JavaScript rather than passing raw data to templates.

**Why bad:** Mixes presentation with logic. Hard to maintain.

**Instead:** Pass data objects to templates. Let Nunjucks handle all display formatting. For example, pass `ageDays` and `priorityBand` to the template and let it decide how to render the tag colour and text.

## New Files Required (Build Order)

The build order is driven by dependencies. Each phase below depends on the one before it.

### Phase 1: Foundation (No UI Dependencies)

These files are needed before any pages can render.

| File | Type | Purpose |
|------|------|---------|
| `app/config.json` | MODIFY | Add v2 version entry |
| `app/routes.js` | MODIFY | Add `require("./routes/v2")` |
| `app/views/layouts/v2.njk` | NEW | V2 layout extending `main.html` |
| `app/assets/sass/_v2.scss` | NEW | V2 styles (initially empty) |
| `app/assets/sass/application.scss` | MODIFY | Import `_v2.scss` |
| `app/routes/v2/index.js` | NEW | V2 router setup |

### Phase 2: Data Layer (No View Dependencies)

Business logic that routes will depend on.

| File | Type | Purpose |
|------|------|---------|
| `app/lib/case-management.js` | NEW | `extractTasks()`, `calculatePriority()`, `groupTasksByType()`, `findSubmissionsByOrgId()` |

### Phase 3: Dashboard (Depends on Phase 1 + 2)

The main entry point for v2.

| File | Type | Purpose |
|------|------|---------|
| `app/routes/v2/dashboard.js` | NEW | Dashboard route handler |
| `app/views/v2/dashboard/dashboard.njk` | NEW | Dashboard page with task type cards |
| `app/views/v2/includes/task-card.njk` | NEW | Reusable card component for task type group |
| `app/views/v2/includes/priority-tag.njk` | NEW | Priority indicator tag component |
| `app/views/v2/regulator-index.njk` | NEW | V2 index page (redirects to or is the dashboard) |

### Phase 4: Organisation View (Depends on Phase 2 + 3)

Organisation-centric aggregation page.

| File | Type | Purpose |
|------|------|---------|
| `app/routes/v2/organisation-view.js` | NEW | Org view route handler |
| `app/views/v2/organisation/organisation-overview.njk` | NEW | All tasks for one org on a single page |
| `app/views/v2/includes/org-task-summary.njk` | NEW | Task summary rows for org view |

### Phase 5: Task Actions (Depends on Phase 3 + 4)

Simplified review and action flows.

| File | Type | Purpose |
|------|------|---------|
| `app/routes/v2/task-actions.js` | NEW | POST handlers for grant/refuse/accept/reject |
| `app/views/v2/task/registration-review.njk` | NEW | Simplified registration review page |
| `app/views/v2/task/packaging-review.njk` | NEW | Simplified packaging data review page |
| `app/views/v2/task/approved-person-review.njk` | NEW | Simplified approved person review page |
| `app/views/v2/includes/action-banner.njk` | NEW | Reusable success/action notification banner |

### Phase 6: Polish (Depends on all above)

| File | Type | Purpose |
|------|------|---------|
| `app/assets/sass/_v2.scss` | MODIFY | Dashboard card styles, priority indicators |
| `app/views/v2/includes/before-content.njk` | NEW | Shared before-content include (back link, phase banner) |

## Integration Points with Existing Architecture

### 1. Data Layer (No Changes Needed)

`data-loader.js` already supports version-specific data files and falls through to shared `submissions.json`. The v2 routes call `loadSubmissions('v2')` which will use the shared data. If v2 needs different test data later, create `submissions-v2.json` and the loader handles it automatically.

### 2. Version Detection Middleware (Already Configured)

The `validVersions` array in `app/routes.js` already includes `'v2'`. No change needed for middleware. `res.locals.version` will be set to `'v2'` automatically for all `/v2/*` requests.

### 3. Route Registration (One Line Change)

Add to `app/routes.js` at the bottom:
```javascript
require("./routes/v2");
```

### 4. Config Registration (Add v2 Entry)

Add to `app/config.json`:
```json
"v2": {
  "displayName": "Case Management Dashboard",
  "description": "Unified task dashboard with priority ordering and organisation-centric views.",
  "order": 0
}
```
Order `0` makes it appear as the current/latest version on the index page.

### 5. Shared Library Extension

The new `app/lib/case-management.js` sits alongside `app/lib/registration-filtering.js`. It can import functions from the existing filtering library if needed (e.g., `findSubmissionByRef`). The existing library remains untouched.

### 6. Session Data Namespace

V2 task actions should use distinct session keys to avoid conflicts with v1:
- `v2-taskActionType` instead of `justGrantedRef`
- Or prefix all v2 session keys with `v2-`

This prevents switching between v1 and v2 during testing from causing ghost banners.

## Template Structure for Key Pages

### Dashboard Page (`dashboard.njk`)

```
┌─────────────────────────────────────────────┐
│ pEPR: Regulators' Service                   │
│ Case Management Dashboard                    │
├─────────────────────────────────────────────┤
│ [Success banner if task just completed]      │
├─────────────────────────────────────────────┤
│ ┌─────────────────┐ ┌─────────────────┐    │
│ │ Registrations    │ │ Packaging Data   │    │
│ │ 12 pending       │ │ 8 pending        │    │
│ │ 3 overdue (red)  │ │ 1 overdue (red)  │    │
│ │ [View all →]     │ │ [View all →]     │    │
│ └─────────────────┘ └─────────────────┘    │
│ ┌─────────────────┐ ┌─────────────────┐    │
│ │ Approved Persons │ │ Org Details      │    │
│ │ 5 pending        │ │ 3 pending        │    │
│ │ 0 overdue        │ │ 0 overdue        │    │
│ │ [View all →]     │ │ [View all →]     │    │
│ └─────────────────┘ └─────────────────┘    │
├─────────────────────────────────────────────┤
│ Recent organisations with pending work       │
│ ┌───────────────────────────────────────┐   │
│ │ Org Name  │ Tasks │ Oldest │ [View →] │   │
│ │ Acme Ltd  │ 4     │ 32d    │          │   │
│ │ Beta Corp │ 2     │ 18d    │          │   │
│ └───────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

### Organisation View (`organisation-overview.njk`)

```
┌─────────────────────────────────────────────┐
│ ← Back to dashboard                          │
│ Acme Recycling Ltd                           │
│ Compliance scheme · Org ID: 123456           │
├─────────────────────────────────────────────┤
│ Registration                                 │
│ ┌───────────────────────────────────────┐   │
│ │ Ref: R25EP1234567891                   │   │
│ │ Status: Pending  Priority: Overdue     │   │
│ │ Submitted: 15 Nov 2025 (32 days ago)   │   │
│ │ [Review registration →]                │   │
│ └───────────────────────────────────────┘   │
│                                              │
│ Packaging Data                               │
│ ┌───────────────────────────────────────┐   │
│ │ Period: January to June 2025           │   │
│ │ Status: Pending  Priority: Overdue     │   │
│ │ [Review packaging data →]              │   │
│ └───────────────────────────────────────┘   │
│                                              │
│ Approved Person Applications                 │
│ ┌───────────────────────────────────────┐   │
│ │ Graham King · Director                 │   │
│ │ Applied: 15 Nov 2025                   │   │
│ │ [Review application →]                 │   │
│ └───────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

## Scalability Considerations

| Concern | Current (~50 submissions) | At 500 submissions | At 5000 submissions |
|---------|--------------------------|--------------------|--------------------|
| Data loading | In-memory cache, fast | Still fine, JSON fits in memory | Would need pagination at data layer |
| Task extraction | Loop once per load | Add caching to `extractTasks` | Pre-compute on server start |
| Priority sort | Sort in memory | Fine | Fine (JS sort handles 5000 items trivially) |
| Org aggregation | Filter in memory | Fine | Index by orgId in cache |

For a prototype, none of these are concerns. The existing data has ~30 top-level submissions that flatten to ~50-60 records. All operations are sub-millisecond.

## Sources

- Existing codebase analysis (HIGH confidence): `app/routes/v1/index.js`, `app/data/data-loader.js`, `app/lib/registration-filtering.js`, `app/routes.js`, `app/config.json`
- GOV.UK Prototype Kit v13 patterns (HIGH confidence): Versioned routing, auto-served GET routes, session data management
- GOV.UK Design System component patterns (HIGH confidence): Cards, tags, summary lists, notification banners

---

*Architecture research: 2026-02-23*
