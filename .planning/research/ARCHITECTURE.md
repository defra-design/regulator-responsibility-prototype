# Architecture Patterns

**Domain:** PRN obligation tracking integrated into pEPR case management prototype
**Researched:** 2026-03-10

## Recommended Architecture

PRN obligation tracking integrates as a **new data layer and task type** alongside the existing four task types (registration, packaging-data, approved-person, org-details). It follows every established pattern: separate data file, shared lib for calculation, route registration via `index.js`, and includes for template composition.

The key architectural insight is that PRN obligations differ from existing tasks in one fundamental way: existing tasks are **submission-driven** (a user submits something, creating a pending task). PRN tasks are **threshold-driven** (the system detects that an organisation has not met its recycling evidence requirements, creating a proactive chase task). This means the task generation logic works differently, but the resulting tasks feed into the exact same dashboard pipeline.

### High-level integration map

```
NEW FILES                          MODIFIED FILES
------------------------------     --------------------------------
app/data/prn-obligations.json      app/lib/case-management.js
app/lib/prn-calculator.js          app/data/sla-config.json
app/routes/v2/obligations.js       app/data/team-config.json
app/views/v2/includes/             app/routes/v2/index.js
  org-obligations.njk              app/routes/v2/dashboard.js
  obligation-detail.njk            app/routes/v2/management.js
app/assets/sass/_v2.scss           app/views/v2/organisation.njk
                                   app/views/v2/dashboard.njk
                                   app/views/v2/management/*.njk
```

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `prn-obligations.json` | Static mock data: material tonnages, PRN evidence acquired, obligation year | `prn-calculator.js`, route handlers |
| `prn-calculator.js` | RAG calculation per material and overall, days-to-deadline, percentage met | `case-management.js` (via task builder), `sla-config.json` |
| `obligations.js` (routes) | Chase PRN action POST handler | `prn-obligations.json`, session data (action flags) |
| `org-obligations.njk` | Organisation page obligations section: material table with RAG tags | Organisation route handler data |
| `case-management.js` (modified) | New `buildPrnTask()` builder, PRN tasks in `buildTaskList()` | `prn-calculator.js`, `sla-config.json` |
| `dashboard.js` (modified) | Load obligations data, pass to `buildTaskList()`, add type label | `case-management.js` output |
| `team-config.json` (modified) | `'prn-chase'` added to compliance-schemes and direct-producers taskTypes | `rbac.js` (reads config dynamically, no code change) |

### Data Flow

```
1. prn-obligations.json loaded by route handler
   Keyed by orgId, contains per-material obligation data per year

2. Route handler calls buildTaskList(submissions, now, prnObligations)
   buildTaskList() calls prn-calculator for each org with obligations

3. prn-calculator.calculateObligationStatus(orgObligation, now)
   Returns per-material RAG + overall org RAG
   Considers both % evidence acquired AND days to 31 January deadline

4. For orgs with red/amber overall RAG:
   buildPrnTask() creates a 'prn-chase' task object
   Priority tier maps: red -> 'overdue', amber -> 'approaching'

5. PRN chase tasks enter the same sorted task array as all other types
   Filtered by team (rbac.js reads taskTypes from team-config.json)
   Grouped by type in groupTasks() for dashboard display
   Grouped by org in groupTasksByOrg() for search results

6. Organisation page loads prn-obligations.json for specific orgId
   Calculates per-material RAG for detailed display
   Renders org-obligations.njk with material breakdown table
```

## New Components (detailed)

### 1. `app/data/prn-obligations.json` -- Mock PRN data

**Pattern:** Follows `notes.json` and `previous-submissions.json` -- a JSON object keyed by `orgId`.

```json
{
  "123456": {
    "obligationYear": "2025",
    "materials": [
      {
        "material": "Plastic",
        "obligationTonnes": 142.5,
        "evidenceTonnes": 78.4,
        "target": 0.55,
        "evidenceType": "PRN",
        "lastUpdated": "15 Jan 2026"
      },
      {
        "material": "Paper/board",
        "obligationTonnes": 310.0,
        "evidenceTonnes": 280.0,
        "target": 0.75,
        "evidenceType": "PRN",
        "lastUpdated": "20 Jan 2026"
      },
      {
        "material": "Glass",
        "obligationTonnes": 85.0,
        "evidenceTonnes": 85.0,
        "target": 0.74,
        "evidenceType": "PERN",
        "lastUpdated": "10 Jan 2026"
      },
      {
        "material": "Aluminium",
        "obligationTonnes": 12.0,
        "evidenceTonnes": 0,
        "target": 0.61,
        "evidenceType": null,
        "lastUpdated": null
      },
      {
        "material": "Steel",
        "obligationTonnes": 45.0,
        "evidenceTonnes": 36.0,
        "target": 0.80,
        "evidenceType": "PRN",
        "lastUpdated": "8 Jan 2026"
      },
      {
        "material": "Wood",
        "obligationTonnes": 20.0,
        "evidenceTonnes": 20.0,
        "target": 0.45,
        "evidenceType": "PRN",
        "lastUpdated": "5 Jan 2026"
      }
    ]
  }
}
```

**Key design decisions:**
- **Separate file, not embedded in `submissions.json`.** PRN obligations are per-org-per-year, not per-submission. Submissions represent events (a registration, a packaging data upload). Obligations represent ongoing compliance state. Different lifecycle, different file
- **Six material types** match the regulatory categories from Regulation 40 and Schedule 5: Plastic, Paper/board, Glass, Aluminium, Steel, Wood
- **`target`** is the regulatory recycling percentage for 2025 (e.g. 0.55 = 55% for plastic). Source: Schedule 5 of the Regulations
- **`evidenceTonnes`** represents PRNs/PERNs acquired. The gap between `evidenceTonnes` and `obligationTonnes * target` drives the RAG calculation
- **Populate 10-15 organisations** with varied profiles: some fully met (all green), some partial (mix of amber/green), some with zero evidence on one or more materials (red), some with no obligations at all (small producers don't have recycling obligations)
- **Only large producers have recycling obligations** -- small producers and compliance schemes acting on behalf of small producers are exempt. The mock data should only include organisations whose type includes `large-producer`

### 2. `app/lib/prn-calculator.js` -- RAG calculation engine

**Pattern:** Follows `person-validator.js` -- a pure function module with no side effects, no session access, no API calls.

Core logic:

```javascript
var slaConfig = require('../data/sla-config.json')

/**
 * Calculate obligation status for a single material.
 *
 * @param {object} material - Material object from prn-obligations.json
 * @param {number} obligationYear - The obligation year (e.g. 2025)
 * @param {Date} now - Current date
 * @returns {object} { material, required, evidenceTonnes, percentMet, rag, daysToDeadline }
 */
function getMaterialStatus(material, obligationYear, now) {
  var required = material.obligationTonnes * material.target
  var percentMet = required > 0 ? material.evidenceTonnes / required : 1

  // Deadline: 31 January following the obligation year
  var deadline = new Date(obligationYear + 1, 0, 31)
  var daysToDeadline = Math.floor((deadline - now) / (1000 * 60 * 60 * 24))

  var thresholds = slaConfig.prnObligation.ragThresholds
  var rag = 'green'

  if (daysToDeadline <= 0) {
    // Past deadline
    rag = percentMet >= 1.0 ? 'green' : 'red'
  } else if (percentMet < thresholds.red.percentBelow && daysToDeadline <= thresholds.red.daysWithin) {
    rag = 'red'
  } else if (percentMet < thresholds.amber.percentBelow && daysToDeadline <= thresholds.amber.daysWithin) {
    rag = 'amber'
  }

  return {
    material: material.material,
    required: required,
    evidenceTonnes: material.evidenceTonnes,
    percentMet: percentMet,
    rag: rag,
    daysToDeadline: daysToDeadline,
    evidenceType: material.evidenceType,
    lastUpdated: material.lastUpdated
  }
}

/**
 * Calculate overall obligation status for an organisation.
 *
 * @param {object} orgObligation - Obligation object from prn-obligations.json
 * @param {Date} now - Current date
 * @returns {object} { overallRag, materialStatuses, daysToDeadline, obligationYear }
 */
function calculateObligationStatus(orgObligation, now) {
  var year = parseInt(orgObligation.obligationYear)
  var materialStatuses = orgObligation.materials.map(function(m) {
    return getMaterialStatus(m, year, now)
  })

  // Overall RAG = worst material RAG
  var overallRag = 'green'
  for (var i = 0; i < materialStatuses.length; i++) {
    if (materialStatuses[i].rag === 'red') { overallRag = 'red'; break }
    if (materialStatuses[i].rag === 'amber') overallRag = 'amber'
  }

  var deadline = new Date(year + 1, 0, 31)
  var daysToDeadline = Math.floor((deadline - now) / (1000 * 60 * 60 * 24))

  return {
    overallRag: overallRag,
    materialStatuses: materialStatuses,
    daysToDeadline: daysToDeadline,
    obligationYear: orgObligation.obligationYear
  }
}
```

**RAG threshold design rationale:**
- The thresholds combine **two dimensions**: percentage of evidence acquired AND time remaining to deadline. This prevents false alarms early in the year when organisations reasonably have not yet started acquiring PRNs
- Red: less than 50% evidence AND fewer than 60 days to deadline (urgent -- likely to miss)
- Amber: less than 80% evidence AND fewer than 90 days to deadline (needs monitoring)
- Green: on track (either enough evidence acquired or plenty of time remaining)
- These thresholds are configurable via `sla-config.json`, not hardcoded

**Add to `sla-config.json`:**
```json
{
  "prnObligation": {
    "deadline": "01-31",
    "ragThresholds": {
      "red": { "percentBelow": 0.50, "daysWithin": 60 },
      "amber": { "percentBelow": 0.80, "daysWithin": 90 }
    }
  }
}
```

### 3. `app/routes/v2/obligations.js` -- Route handler

**Pattern:** Follows `notes.js` -- exports `registerObligationRoutes(router)`, called from `index.js`.

This route file handles PRN-specific **actions** only. The obligation data loading and display happens in the existing organisation route (in `dashboard.js`).

```javascript
var prnObligations = require('../../data/prn-obligations.json')

function registerObligationRoutes(router) {
  // POST: Record a chase action
  router.post('/chase-prn', function(req, res) {
    var orgId = req.body['org-id']
    var material = req.body['material']

    // Set session flag for success banner
    req.session.data['v2-chase-success'] = {
      orgId: orgId,
      material: material
    }

    // Clean up auto-stored form fields
    delete req.session.data['org-id']
    delete req.session.data['material']

    // Redirect back to org page
    res.redirect('/v2/organisation?orgId=' + orgId + '&section=obligations')
  })
}

module.exports = { registerObligationRoutes }
```

### 4. Template includes

**`org-obligations.njk`** -- Renders on the organisation page as a section (or tab in the tabbed variant):

- Overall RAG indicator (govukTag with red/amber/green)
- Obligation year and days to deadline
- Table of materials: Material | Obligation (tonnes) | Evidence (tonnes) | Target % | % met | Status (RAG tag) | Last updated
- "Record chase action" button for materials with red/amber status (links to POST /chase-prn)
- Uses standard `govukTable` and `govukTag` components

**`obligation-detail.njk`** -- Optional inline detail within the table (could use `govukDetails` for expandable rows showing evidence type and suggested chase action).

## Modified Components (detailed)

### 1. `app/lib/case-management.js`

**What changes:**
- New `buildPrnTask(orgId, orgName, typeLabel, obligationStatus, now)` function
- `buildTaskList()` signature gains optional third parameter: `buildTaskList(submissions, now, prnObligations)`
- New deduplication set: `seenPrnChase` keyed by orgId
- For each org in `prnObligations` with red or amber overall RAG, creates one `'prn-chase'` task
- Priority mapping: red -> `{ tier: 'overdue', colour: 'red', label: 'PRN evidence overdue' }`, amber -> `{ tier: 'approaching', colour: 'yellow', label: 'PRN evidence needed' }`

**What does NOT change:**
- Existing task builders (buildRegistrationTask, buildPackagingTask, etc.) remain untouched
- `sortByUrgency()` works unchanged (PRN tasks use the same tier system)
- `groupTasksByOrg()` works unchanged (groups by orgId)
- Existing exports remain backwards-compatible (prnObligations parameter is optional)

**PRN task object shape** (matches existing task shape for dashboard compatibility):
```javascript
{
  taskType: 'prn-chase',
  orgName: 'Aluminium Packaging Recycling Organisation',
  orgId: '123456',
  refNumber: 'PRN-2025-123456',  // Synthetic ref for allocation key
  submissionDate: null,           // No submission date (threshold-driven)
  submissionTime: null,
  daysWaiting: 45,                // Days to deadline (inverted meaning)
  priority: { tier: 'overdue', colour: 'red', label: 'PRN evidence overdue' },
  personName: null,
  personId: null,
  typeLabel: 'Compliance scheme',
  prnStatus: {                    // Extra field for org page detail
    overallRag: 'red',
    materialCount: 6,
    materialsNotMet: 2,
    daysToDeadline: 45
  }
}
```

**Note on `refNumber`:** Existing tasks use the submission reference number as part of the allocation key. PRN tasks have no submission, so we generate a synthetic reference: `'PRN-' + obligationYear + '-' + orgId`. This ensures the allocation system works without modification.

### 2. `app/data/sla-config.json`

Add `prnObligation` key at the top level alongside `deadlineBased` and `ageBased`. No structural changes to existing keys.

### 3. `app/data/team-config.json`

Add `'prn-chase'` to `taskTypes` arrays:

- `compliance-schemes.taskTypes`: add `'prn-chase'`
- `direct-producers.taskTypes`: add `'prn-chase'`
- `enrolment.taskTypes`: unchanged (enrolment handles approved persons only)

**No code changes needed in `rbac.js`** -- `filterTasksForTeam()` reads `taskTypes` from config dynamically.

### 4. `app/routes/v2/dashboard.js`

Changes needed:
- Load `prn-obligations.json` at the top: `var prnObligations = require('../../data/prn-obligations.json')`
- Pass obligations to `buildTaskList()`: `buildTaskList(submissions, undefined, prnObligations)`
- Add `'prn-chase': 'PRN obligation chasers'` to `TYPE_LABELS`
- **Organisation route:** load PRN obligations for current org, call `calculateObligationStatus()`, pass to template as `obligationStatus` and `prnMaterials`
- Add chase success banner handling (same pattern as existing banners)

### 5. `app/routes/v2/management.js`

Add `'prn-chase'` to `DETAIL_URLS` and `TYPE_LABELS`. No other changes -- management view uses `groupTasks()` which handles any task type generically.

### 6. `app/routes/v2/index.js`

Add two lines:
```javascript
const { registerObligationRoutes } = require('./obligations')
// After other route registrations:
registerObligationRoutes(router)
```

### 7. `app/views/v2/organisation.njk` (and variants)

Add obligations section with `{% include "v2/includes/org-obligations.njk" %}`. Position: after the existing submissions section, before notes. The section is conditionally rendered only when the org has obligation data.

### 8. `app/views/v2/dashboard.njk`

- Add `'prn-chase'` to `typeLabels` map and `statOrder` array
- PRN chase tasks render using the existing task table/card pattern -- no new card design needed. The task card shows org name, overall RAG tag, materials not met count, and days to deadline

## Patterns to Follow

### Pattern 1: Separate data file per domain concept
**What:** PRN obligations live in `prn-obligations.json`, not in `submissions.json`
**When:** Data has a different lifecycle or granularity than existing data
**Example:** `notes.json` is keyed by orgId with arrays of note objects. `previous-submissions.json` is keyed by orgId with arrays of historical submissions. `prn-obligations.json` follows this same pattern.

### Pattern 2: Pure calculation in lib/, side-effect-free
**What:** `prn-calculator.js` takes data in, returns results. No session access, no req/res.
**When:** Any business logic that determines status, priority, or derived values
**Example:**
```javascript
// Pure function -- testable with fixture data
var status = calculateObligationStatus(orgObligation, new Date('2026-01-15'))
// status.overallRag === 'red'
// status.materialStatuses[0].percentMet === 0.55
```

### Pattern 3: Task type as first-class citizen
**What:** PRN chase tasks flow through `buildTaskList()` -> `groupTasks()` -> template, exactly like registration or packaging-data tasks
**When:** Adding any new work item type to the dashboard
**Why:** Leverages existing sorting, grouping, allocation, team filtering, search, and action patterns with zero special-casing in templates.

### Pattern 4: Config-driven team assignment
**What:** Adding `'prn-chase'` to `team-config.json` taskTypes arrays controls which teams see PRN tasks
**When:** Any new task type
**Why:** `rbac.js` reads config dynamically. Zero code changes for team filtering.

### Pattern 5: Session flags for action feedback
**What:** POST `/chase-prn` sets session flag, redirects to org page, banner reads and clears the flag
**When:** Any user action that needs confirmation feedback
**Why:** Established pattern used by grant, refuse, accept, reject, self-assign, unassign, and notes throughout the codebase.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Embedding obligation data in submissions.json
**What:** Adding `prnObligations: [...]` arrays inside each submission record
**Why bad:** Submissions are per-event. Obligations are per-org-per-year. The cardinality mismatch means duplicating obligation data across multiple submissions for the same org, creating sync issues in the mock data and making updates painful.
**Instead:** Separate `prn-obligations.json` keyed by orgId.

### Anti-Pattern 2: Building a separate obligations dashboard
**What:** Creating a new `/v2/obligations` page with its own table, search, and filters
**Why bad:** Fragments the caseworker workflow. The entire value proposition of v2 is a unified dashboard. A separate page means context-switching.
**Instead:** PRN chase tasks appear as a task type in the existing dashboard. Obligation detail lives on the organisation page as a section/tab.

### Anti-Pattern 3: Complex RAG with too many states
**What:** Having red/amber/yellow/light-green/green or percentage-based granularity
**Why bad:** GOV.UK tag component has limited colour options (red, yellow/orange, blue, green, grey). More states means more cognitive load for caseworkers with no clear action difference between adjacent states.
**Instead:** Three states: Red (needs immediate chase), Amber (needs monitoring), Green (on track). Maps directly to the existing priority tier system (overdue, approaching, on-track).

### Anti-Pattern 4: Making PRN data part of the task model
**What:** Storing per-material breakdown inside the task object in `buildTaskList()`
**Why bad:** The task model is intentionally flat and uniform across types. Adding material arrays to one task type breaks the pattern and complicates `groupTasks()`.
**Instead:** The task object carries a summary (`prnStatus.materialsNotMet`, `prnStatus.daysToDeadline`). The full material breakdown is loaded separately on the organisation page.

## Suggested Build Order

Build order follows dependency chains. Each phase produces a testable increment.

### Phase 1: Data and calculation (no UI changes)
1. Create `prn-obligations.json` with 10-15 orgs, varied profiles
2. Create `prn-calculator.js` with RAG calculation logic
3. Add `prnObligation` config to `sla-config.json`
4. **Testable:** Run calculator against mock data in Node REPL to verify RAG thresholds

### Phase 2: Task pipeline integration (dashboard tasks appear)
5. Add `buildPrnTask()` to `case-management.js`
6. Modify `buildTaskList()` to accept and process PRN obligations
7. Add `'prn-chase'` to `team-config.json`
8. Update `dashboard.js` to load obligations and pass to `buildTaskList()`
9. Add `'prn-chase'` to `TYPE_LABELS` in `dashboard.js` and `management.js`
10. **Testable:** PRN chase tasks appear on dashboard, sorted by priority, filtered by team

### Phase 3: Organisation page obligations section
11. Update organisation route to load PRN obligations for current org
12. Call `calculateObligationStatus()` and pass results to template
13. Create `org-obligations.njk` include with material breakdown table
14. Add obligations section to `organisation.njk` (and variants)
15. **Testable:** Organisation page shows material breakdown with RAG indicators

### Phase 4: Chase action flow
16. Create `obligations.js` route with POST `/chase-prn`
17. Register in `index.js`
18. Add chase button to `org-obligations.njk`
19. Add success banner pattern for chase confirmation on org page
20. **Testable:** Full flow: dashboard -> org page -> chase -> banner

### Phase 5: Dashboard polish
21. Add PRN chase count to dashboard stat cards
22. Update `statOrder` array in dashboard template
23. Add PRN chase task card rendering (org name, RAG tag, materials count)
24. Style adjustments in `_v2.scss` if needed
25. **Testable:** Complete end-to-end flow with stat cards and full styling

**Phase ordering rationale:**
- Phase 1 has zero dependencies on existing code (all new files). Lowest risk, establishes data foundation
- Phase 2 touches shared code (`case-management.js`) -- this is the riskiest integration point. Doing it early surfaces any issues with the task model before investing in UI
- Phase 3 is organisation-page UI only, depends on calculator (Phase 1) and benefits from dashboard tasks existing (Phase 2) for navigation
- Phase 4 depends on Phase 3 (chase button lives on org page obligations section)
- Phase 5 is cosmetic refinement, can be done last or in parallel with Phase 4

## Sources

- Existing codebase analysis (HIGH confidence): `app/lib/case-management.js`, `app/data/data-loader.js`, `app/routes/v2/dashboard.js`, `app/routes/v2/index.js`, `app/routes/v2/notes.js`, `app/data/team-config.json`, `app/data/sla-config.json`, `app/lib/rbac.js`, `app/lib/allocation.js`
- Domain context (HIGH confidence): `docs/PEPR_GUIDANCE.md` (PRN/PERN obligations section), `docs/PEPR_REGULATIONS.md` (Part 3 Chapter 3: Regulations 40-41 on recycling obligations, Schedule 5 targets)
- [GOV.UK: Extended producer responsibility for packaging - recycling obligations and waste disposal fees](https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees) -- material types, targets by material, 31 January deadline, per-material independence
- [House of Commons Library: Packaging extended producer responsibility](https://commonslibrary.parliament.uk/research-briefings/cbp-10352/) -- 2025 recycling targets: Plastic 55%, Paper/board 75%, Glass 74%, Aluminium 61%, Steel 80%, Wood 45%

---

*Architecture research: 2026-03-10 -- v1.2 PRN Obligation Tracking milestone*
