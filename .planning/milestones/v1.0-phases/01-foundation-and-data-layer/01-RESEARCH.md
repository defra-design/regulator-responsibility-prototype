# Phase 1: Foundation and Data Layer - Research

**Researched:** 2026-02-23
**Domain:** GOV.UK Prototype Kit versioning, data transformation, date/SLA calculation
**Confidence:** HIGH

## Summary

Phase 1 creates a v2 scaffold (routes, views, layout, SCSS) that is fully independent of v1, and a case-management utility that transforms the existing `submissions.json` data into a flat, priority-sorted task array. The codebase already has established patterns for versioning (baseline and v1 exist with their own routes, views, layouts, and SCSS files) that v2 must follow exactly.

The core technical challenge is the case-management utility: it must parse the human-readable date format ("15 Nov 2025") already used in submissions.json, apply two different urgency models (deadline-based for registrations and packaging data; age-based for approved persons and org details changes), and produce a normalised flat task array sorted by urgency tier then age. No external libraries are needed -- Node.js built-in `Date` parsing handles the "DD Mon YYYY" format natively.

**Primary recommendation:** Follow the exact versioning patterns already established in the codebase (v1 as template), build the case-management utility as a pure function in `app/lib/case-management.js` with no side effects, and use Node.js native `Date` for all date parsing.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Two distinct urgency models coexist:
  - **Deadline-based** (packaging data, registrations): Fixed calendar deadlines drive urgency
    - Packaging deadline: 1 April and 1 October
    - Registration deadline: 1 April (large producers), 1 October (small producers)
    - Urgency colour derived from proximity to the relevant deadline date
  - **Age-based** (approved persons, org details changes): 28-day SLA from submission date
    - Yellow at 75% of 28 days (~21 days)
    - Red at 100% of 28 days (28+ days)
- Both models use the same three-tier colour scheme: red (overdue), yellow (approaching), blue (on track)
- Display text shows "submitted X days ago" for all task types -- colour is derived from deadline/SLA proximity, not from the displayed age
- Four task types: registrations, packaging data, approved persons, org details changes
- One task per type per organisation:
  - 1 registration task per org
  - 1 packaging data task per org
  - N approved person tasks per org (one per person)
  - 1 org details task per org (if changes pending)
- Org details changes are derived from existing submission fields (not a separate data source)
- Utility filters to **pending tasks only** -- completed/actioned items are excluded from the task list
- All four types exist in the current submissions.json data

### Claude's Discretion
- v2 scaffold structure (route/view/SCSS file organisation)
- Exact normalised field names and shapes in the flat task model
- How to derive org details change tasks from existing data fields
- Priority sorting implementation within urgency tiers

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FOUND-01 | v2 version scaffold exists with its own routes, views, layout, and SCSS (separate from v1) | Existing v1 scaffold pattern fully documented -- routes/v1/index.js, views/v1/, views/layouts/v1.njk, _v1.scss. v2 follows identical structure. |
| FOUND-02 | Priority/SLA calculation utility computes task age and urgency tier from submission dates | Date parsing verified with Node.js native Date; dual urgency model (deadline-based and age-based) documented with thresholds; configurable SLA config pattern specified. |
| FOUND-03 | Submission data is transformed into a flat task model with normalised fields across all task types | Data shape of submissions.json fully mapped; data-loader.js already provides flattened submissions; task extraction logic for all four types documented with field mapping. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| govuk-prototype-kit | 13.18.1 | Application framework | Already installed, provides Express router, Nunjucks, session management |
| govuk-frontend | 5.13.0 | UI component library | Already installed, provides all GOV.UK components |
| Node.js built-in Date | N/A | Date parsing and arithmetic | "15 Nov 2025" is valid input for `new Date()` -- no library needed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Jest | ^29.x | Unit testing for case-management utility | Wave 0 setup -- test the pure data transformation function |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native Date | date-fns or dayjs | Overkill -- only doing simple date parsing and day-difference math. Native Date handles "15 Nov 2025" correctly. |
| Jest | Vitest | Jest is already used by the Prototype Kit internally; simpler to stay consistent. |

**Installation:**
```bash
npm install --save-dev jest
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── config.json              # Add v2 version entry
├── routes.js                # Add require("./routes/v2") at bottom
├── routes/v2/
│   └── index.js             # v2 router, scoped to /v2
├── views/v2/
│   └── regulator-index.njk  # Bare v2 landing page
├── views/layouts/
│   └── v2.njk               # v2 layout extending main.html
├── lib/
│   ├── registration-filtering.js  # (existing v1 lib)
│   └── case-management.js         # NEW: task transformation utility
├── assets/sass/
│   ├── application.scss     # Add @import "v2.scss"
│   └── _v2.scss             # v2-specific styles (initially empty)
└── data/
    └── sla-config.json      # NEW: configurable SLA thresholds
```

### Pattern 1: Version Scaffold (following established v1 pattern)
**What:** Each version is a self-contained set of routes, views, layout, and SCSS scoped by version name.
**When to use:** Always -- this is the established project convention.
**Example:**

```javascript
// app/routes/v2/index.js -- follows exact pattern of routes/v1/index.js
const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

// Register route modules here as they are created
// (Phase 1 has no POST routes -- just the bare scaffold)

module.exports = router;
```

```nunjucks
{# app/views/layouts/v2.njk -- follows exact pattern of layouts/v1.njk #}
{% extends "layouts/main.html" %}
{% set bodyClasses = version %}

{% block beforeContent %}
    {% set showBackLink = true %}
    {% include version ~ "/includes/before-content.njk" %}
{% endblock %}

{% block footer%}
  {% include version ~ "/includes/footer.njk" %}
{% endblock %}
```

```json
// app/config.json -- add v2 entry to versions
{
  "versions": {
    "v2": {
      "displayName": "Release 18",
      "description": "Case management dashboard prototype.",
      "order": 0
    },
    "v1": {
      "displayName": "Release 17",
      "description": "...",
      "order": 1
    },
    "baseline": {
      "displayName": "Baseline",
      "description": "...",
      "order": 2
    }
  }
}
```

### Pattern 2: Pure Function Data Transformation
**What:** The case-management utility is a pure function: takes submissions array in, returns tasks array out. No session, no req/res, no side effects.
**When to use:** For the task transformation logic. This enables unit testing and reuse across routes.
**Example:**

```javascript
// app/lib/case-management.js
const slaConfig = require('../data/sla-config.json');

/**
 * Transform raw (flattened) submissions into a sorted task array
 * @param {Array} submissions - Flattened submission array from data-loader
 * @param {Date} [now=new Date()] - Current date (injectable for testing)
 * @returns {Array} Sorted task array with normalised fields
 */
function buildTaskList(submissions, now = new Date()) {
  const tasks = [];

  for (const sub of submissions) {
    // Extract registration task (if pending)
    if (sub.registrationStatus === 'Pending') {
      tasks.push(buildRegistrationTask(sub, now));
    }
    // Extract packaging data task (if pending)
    if (sub.packagingStatus === 'Pending') {
      tasks.push(buildPackagingTask(sub, now));
    }
    // Extract approved person tasks (one per person, if pending)
    if (sub.persons && Array.isArray(sub.persons)) {
      for (const person of sub.persons) {
        // Approved persons with pending status
        tasks.push(buildApprovedPersonTask(sub, person, now));
      }
    }
    // Extract org details change task (if applicable)
    // Derived from resubmissionStatus field
    if (sub.resubmissionStatus === 'Pending') {
      tasks.push(buildOrgDetailsTask(sub, now));
    }
  }

  return sortByUrgency(tasks);
}
```

### Pattern 3: Configurable SLA Thresholds
**What:** SLA deadlines and thresholds stored in a JSON config file, not hard-coded.
**When to use:** For all urgency calculations.
**Example:**

```json
// app/data/sla-config.json
{
  "deadlines": {
    "registration": {
      "large": ["04-01", "10-01"],
      "small": ["04-01", "10-01"]
    },
    "packaging": ["04-01", "10-01"]
  },
  "ageBased": {
    "approvedPerson": {
      "slaDays": 28,
      "yellowPercent": 0.75
    },
    "orgDetails": {
      "slaDays": 28,
      "yellowPercent": 0.75
    }
  }
}
```

### Anti-Patterns to Avoid
- **Building HTML in routes:** Never construct HTML strings in route files. Pass data to templates. (Already documented in CLAUDE.md but critical to reinforce.)
- **Mutating session data in the utility:** The case-management utility must be pure. Read from session in routes, pass to utility, use result for rendering.
- **Hard-coding SLA thresholds:** All thresholds must come from sla-config.json, not magic numbers in code.
- **Storing computed tasks in session:** Compute on every request from source data. Session data should only hold raw submissions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date parsing | Custom string parser for "15 Nov 2025" | `new Date("15 Nov 2025")` | Native JS Date handles this format reliably. Verified: `new Date("15 Nov 2025")` produces `Sat Nov 15 2025`. |
| Version routing | Custom URL matching | `govukPrototypeKit.requests.setupRouter("/v2")` | Already used by v1. Handles path scoping automatically. |
| Data flattening | Re-implement compliance scheme expansion | Existing `data-loader.js` `loadSubmissions()` | Already flattens compliance schemes into individual entries. Reuse it. |
| Session data management | Custom session middleware | Prototype Kit built-in `req.session.data` | Already handles form data persistence. |

**Key insight:** This project already has solid infrastructure for versioning and data loading. The new code needed is primarily the case-management transformation logic -- everything else follows established patterns.

## Common Pitfalls

### Pitfall 1: Date Format Parsing Inconsistency
**What goes wrong:** The "15 Nov 2025" format works with `new Date()` but edge cases exist -- "9 Sep 2025" (single-digit day) is present in the data.
**Why it happens:** Different JS engines may handle edge cases differently, though modern Node.js (v18+) handles both consistently.
**How to avoid:** Always use `new Date(dateString)` and validate the result with `isNaN(date.getTime())`. Write a helper function that all date parsing goes through.
**Warning signs:** `NaN` appearing in age calculations, tasks showing incorrect urgency colours.

### Pitfall 2: Session Key Namespace Collisions
**What goes wrong:** v2 form inputs overwrite v1 session data if they use the same `name` attributes.
**Why it happens:** Prototype Kit stores all form data in a single flat `req.session.data` object, regardless of version.
**How to avoid:** Prefix all v2 input names with `v2-` (e.g., `v2-search-term` instead of `search-term`). This was flagged in STATE.md blockers.
**Warning signs:** Navigating between v1 and v2 causes unexpected data to appear in forms.

### Pitfall 3: Forgetting the v2 Layout Includes
**What goes wrong:** v2 layout references `v1/includes/before-content.njk` and `v1/includes/footer.njk` which don't exist at the v2 path.
**Why it happens:** Copying v1.njk layout without creating the v2 includes directory.
**How to avoid:** Create `app/views/v2/includes/` with at minimum `before-content.njk` and `footer.njk` (can copy from v1 initially). The layout uses `version ~ "/includes/..."` so it will look for `v2/includes/...`.
**Warning signs:** Nunjucks template errors when navigating to any v2 page.

### Pitfall 4: Deadline-Based Urgency -- Choosing the Right Deadline
**What goes wrong:** Using the wrong deadline (past instead of next upcoming) for urgency calculations.
**Why it happens:** Registration and packaging deadlines occur twice per year (April and October). The utility must pick the *next upcoming* deadline relative to the submission date, not just any deadline.
**How to avoid:** For each submission, find the next deadline that is >= the submission date. If the current date is past that deadline, the task is overdue (red).
**Warning signs:** All deadline-based tasks showing the same urgency regardless of submission date.

### Pitfall 5: Task Deduplication
**What goes wrong:** The data-loader flattens compliance schemes into multiple entries (one per producer type). A single org may appear multiple times with the same registration/packaging status.
**Why it happens:** `loadSubmissions()` expands `largeProducerSubmissions` and `smallProducerSubmissions` into separate entries that share the same `orgId`.
**How to avoid:** When extracting registration and packaging tasks, deduplicate by `orgId` + task type. The requirement says "1 registration task per org" and "1 packaging data task per org", so use the first matching entry per org, or process from the raw (non-flattened) data for these task types.
**Warning signs:** Dashboard showing duplicate tasks for the same organisation.

### Pitfall 6: Org Details Change Detection
**What goes wrong:** No clear "org details change" field exists in submissions.json. The `resubmissionStatus` field is the closest candidate but its semantics need careful interpretation.
**Why it happens:** The context says "Org details changes are derived from existing submission fields" but does not specify which field. Based on codebase analysis, `resubmissionStatus: "Pending"` on a submission whose `status` is already "Granted" suggests a change has been submitted.
**How to avoid:** Define a clear derivation rule: a submission has a pending org details change when `resubmissionStatus === "Pending"` (or similar). Document this rule in code comments. This is a Claude's Discretion item -- make a clear choice and document it.
**Warning signs:** Org details tasks either never appearing or appearing for every submission.

## Code Examples

### Date Parsing and Age Calculation
```javascript
// Source: Verified against submissions.json date format ("15 Nov 2025", "9 Sep 2025")
function parseSubmissionDate(dateString) {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    console.warn(`Invalid date: "${dateString}"`);
    return null;
  }
  return date;
}

function daysBetween(dateA, dateB) {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((dateB - dateA) / msPerDay);
}
```

### Age-Based Urgency Calculation
```javascript
// Source: CONTEXT.md locked decisions
function getAgeBasedUrgency(submissionDate, now, config) {
  const age = daysBetween(submissionDate, now);
  const { slaDays, yellowPercent } = config;
  const yellowThreshold = Math.floor(slaDays * yellowPercent);

  if (age >= slaDays) {
    return { tier: 'overdue', colour: 'red', label: `${age} days ago` };
  }
  if (age >= yellowThreshold) {
    return { tier: 'approaching', colour: 'yellow', label: `${age} days ago` };
  }
  return { tier: 'on-track', colour: 'blue', label: `${age} days ago` };
}
```

### Deadline-Based Urgency Calculation
```javascript
// Source: CONTEXT.md locked decisions
function getDeadlineBasedUrgency(submissionDate, now, deadlines) {
  // Find next applicable deadline after submission date
  const nextDeadline = findNextDeadline(submissionDate, deadlines, now);

  if (!nextDeadline) {
    return { tier: 'on-track', colour: 'blue', label: `submitted ${daysBetween(submissionDate, now)} days ago` };
  }

  const totalWindow = daysBetween(submissionDate, nextDeadline);
  const elapsed = daysBetween(submissionDate, now);

  if (now >= nextDeadline) {
    return { tier: 'overdue', colour: 'red', label: `submitted ${elapsed} days ago` };
  }

  const percentUsed = elapsed / totalWindow;

  if (percentUsed >= 0.75) {
    return { tier: 'approaching', colour: 'yellow', label: `submitted ${elapsed} days ago` };
  }
  return { tier: 'on-track', colour: 'blue', label: `submitted ${elapsed} days ago` };
}
```

### Normalised Task Shape
```javascript
// Source: Claude's discretion -- recommended normalised field names
const task = {
  taskType: 'registration',        // 'registration' | 'packaging-data' | 'approved-person' | 'org-details'
  orgName: 'Acme Recycling Ltd',   // from submission.orgName
  orgId: '123456',                 // from submission.orgId
  refNumber: 'R25EP1234567891',    // from submission.refNumber
  submissionDate: new Date('15 Nov 2025'),  // parsed Date object
  daysWaiting: 100,                // computed: daysBetween(submissionDate, now)
  priority: {
    tier: 'overdue',               // 'overdue' | 'approaching' | 'on-track'
    colour: 'red',                 // 'red' | 'yellow' | 'blue'
    label: 'submitted 100 days ago'
  },
  // Task-type-specific fields
  personName: null,                // only for approved-person tasks
  personId: null,                  // only for approved-person tasks
  producerType: 'large',           // 'large' | 'small' | null
  typeLabel: 'Compliance scheme: large producer'  // human-readable org type
};
```

### Sort Implementation
```javascript
// Source: Success criteria requirement -- "sorted by urgency tier (overdue first, then approaching SLA, then on track) and within each tier by age descending"
const TIER_ORDER = { 'overdue': 0, 'approaching': 1, 'on-track': 2 };

function sortByUrgency(tasks) {
  return tasks.sort((a, b) => {
    // Primary: urgency tier (overdue first)
    const tierDiff = TIER_ORDER[a.priority.tier] - TIER_ORDER[b.priority.tier];
    if (tierDiff !== 0) return tierDiff;

    // Secondary: within same tier, older tasks first (higher daysWaiting)
    return b.daysWaiting - a.daysWaiting;
  });
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Hard-coded status colours in data (`statusColour: "blue"`) | Computed urgency from dates and SLA config | v2 (this phase) | Colours are dynamic, not static data. The existing `statusColour` fields in submissions.json are for v1 display and should be ignored by v2. |
| Flat list of all submissions | Task-centric view (one task per actionable item) | v2 (this phase) | Users see tasks, not submissions. One submission may generate multiple tasks. |

**Deprecated/outdated:**
- `statusColour`, `registrationStatusColour`, `packagingStatusColour` fields in submissions.json: These are v1 static values. v2 computes colour dynamically from dates.

## Open Questions

1. **Org details change derivation rule**
   - What we know: `resubmissionStatus` field exists on some submissions and can be "Pending" or "Accepted". The v1 routes reference this field.
   - What's unclear: Is `resubmissionStatus === "Pending"` the definitive indicator of an org details change needing review? Or is there additional logic?
   - Recommendation: Use `resubmissionStatus === "Pending"` as the derivation rule. This is the simplest interpretation that aligns with the data. If wrong, it's easy to adjust the filter predicate.

2. **Approved person pending status**
   - What we know: Each submission has a `persons` array. The v1 views show approved person applications. Each person has `type: "Approved person"` or `type: "Delegated person"`.
   - What's unclear: Should ALL persons in the array generate tasks, or only those with `type: "Approved person"`? Is there a "pending" status per person, or is the person's presence in the array the indicator?
   - Recommendation: Generate a task for each person in the `persons` array (regardless of type). The `applicationDate` field on each person suggests they are all pending review. The task type label can distinguish "Approved person" vs "Delegated person" via the `person.type` field.

3. **Deadline-based urgency: which year's deadline?**
   - What we know: Deadlines are 1 April and 1 October each year. Submissions span from mid-2025.
   - What's unclear: If a submission was made in November 2025, is the next deadline 1 April 2026? If the current date is past that deadline, is it overdue?
   - Recommendation: Find the next deadline >= submission date. Compare that deadline to `now`. If `now > deadline`, tier is overdue. The `findNextDeadline` function should look at both the current and next calendar year.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (to be installed as devDependency) |
| Config file | None -- Wave 0 gap (create `jest.config.js`) |
| Quick run command | `npx jest --testPathPattern=case-management` |
| Full suite command | `npx jest` |
| Estimated runtime | ~2-3 seconds |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FOUND-01 | v2 scaffold renders at /v2 without affecting v1 | smoke (manual) | Manual: `npm run dev`, navigate to /v2 and /v1 | N/A -- manual verification |
| FOUND-02 | Priority/SLA calculation computes age and urgency tier | unit | `npx jest --testPathPattern=case-management` | No -- Wave 0 gap |
| FOUND-03 | Submissions transformed into flat task model with normalised fields | unit | `npx jest --testPathPattern=case-management` | No -- Wave 0 gap |

### Nyquist Sampling Rate
- **Minimum sample interval:** After every committed task -> run: `npx jest --testPathPattern=case-management`
- **Full suite trigger:** Before merging final task of any plan wave
- **Phase-complete gate:** Full suite green before `/gsd:verify-work` runs
- **Estimated feedback latency per task:** ~2-3 seconds

### Wave 0 Gaps (must be created before implementation)
- [ ] `jest.config.js` -- Jest configuration at project root
- [ ] `tests/lib/case-management.test.js` -- unit tests covering FOUND-02 and FOUND-03
- [ ] Framework install: `npm install --save-dev jest`

## Sources

### Primary (HIGH confidence)
- **Codebase analysis** -- Direct inspection of all files listed below:
  - `app/routes.js` -- main routing, version detection middleware, version list includes 'v2'
  - `app/routes/v1/index.js` -- v1 router pattern using `setupRouter("/v1")`
  - `app/views/layouts/v1.njk` -- v1 layout pattern
  - `app/views/layouts/main.njk` -- base layout extending `govuk-prototype-kit/layouts/govuk-branded.njk`
  - `app/config.json` -- version metadata structure
  - `app/data/data-loader.js` -- data loading and flattening logic
  - `app/data/submissions.json` -- raw data structure (all fields, date formats, status values)
  - `app/assets/sass/application.scss` -- SCSS import pattern
  - `app/assets/sass/_v1.scss` -- version-scoped SCSS pattern
  - `app/lib/registration-filtering.js` -- existing lib pattern
  - `app/utils/date-utils.js` -- existing date utility pattern
  - `app/utils/route-utils.js` -- existing route utility pattern
  - `package.json` -- dependencies and scripts

### Secondary (MEDIUM confidence)
- **Node.js Date parsing** -- `new Date("15 Nov 2025")` verified to work correctly in Node.js 18+ (the Prototype Kit requires Node 18+). Tested the specific date formats found in submissions.json.

### Tertiary (LOW confidence)
- None -- all findings verified against codebase.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in use except Jest (well-established choice)
- Architecture: HIGH - Following exact patterns already established in the codebase
- Pitfalls: HIGH - Identified from direct codebase analysis and data inspection
- Validation: MEDIUM - Jest is standard but no test infrastructure exists yet; Wave 0 setup needed

**Research date:** 2026-02-23
**Valid until:** 2026-03-23 (stable -- Prototype Kit and data format unlikely to change)
