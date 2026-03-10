# Technology Stack

**Project:** pEPR Regulator Prototype v1.2 -- PRN Obligation Tracking
**Researched:** 2026-03-10
**Scope:** New dependencies and utilities needed for PRN obligation tracking features ONLY

## Recommendation: No New Dependencies

The existing stack already contains everything needed for PRN obligation tracking. Adding dependencies to a GOV.UK Prototype Kit project increases maintenance burden and risks compatibility issues with the kit's build pipeline. The features required (date arithmetic, RAG thresholds, task generation) are well within what plain JavaScript and the existing utility patterns already handle.

## Existing Stack (validated, not changing)

| Technology | Version | Purpose |
|------------|---------|---------|
| GOV.UK Prototype Kit | 13.18.1 | Application framework |
| GOV.UK Frontend | 5.13.0 | UI components (tags for RAG, tables, summary lists) |
| MoJ Frontend | 8.0.1 | Internal staff patterns (sortable tables, sub-navigation, timelines) |
| Express.js | (bundled) | Route handling |
| Nunjucks | (bundled) | Templating |
| Node.js | (system) | Runtime |

## What Already Exists (reuse, do not rebuild)

### Date manipulation -- `app/lib/case-management.js`

The codebase already has date utilities that cover PRN timeline needs:

| Function | What it does | PRN use case |
|----------|-------------|--------------|
| `parseSubmissionDate(dateString)` | Parses "15 Nov 2025" format strings to Date objects | Parse PRN obligation dates, deadline dates |
| `daysBetween(from, to)` | Calculates whole days between two dates | Days until PRN evidence deadline |
| `findNextDeadline(date, deadlines, now)` | Finds next applicable deadline from MM-DD array | Next PRN evidence submission deadline |
| `getDeadlineBasedUrgency(date, now, config)` | Returns tier/colour/label based on deadline proximity | RAG status for PRN obligations |
| `getAgeBasedUrgency(date, now, config)` | Returns tier/colour/label based on age vs SLA | Fallback for obligations without fixed deadlines |

These are already exported and tested. PRN features should call them directly.

### SLA/threshold config -- `app/data/sla-config.json`

Existing pattern for configurable thresholds:

```json
{
  "deadlineBased": {
    "registration": { "deadlines": ["04-01", "10-01"], "yellowPercent": 0.75 }
  },
  "ageBased": {
    "approved-person": { "slaDays": 28, "yellowPercent": 0.75 }
  }
}
```

PRN obligations should add a new entry here (see New Utilities section below).

### Task builder pattern -- `app/lib/case-management.js`

The `buildTaskList()` function iterates submissions, builds normalised task objects, deduplicates by ID, and sorts by urgency. PRN "Chase evidence" tasks follow this exact same pattern -- add a `buildPrnChaseTask()` function and integrate it into `buildTaskList()`.

### RAG tag rendering -- GOV.UK Frontend `govukTag`

RAG status already renders via `govukTag` with colour classes:
- Red: `govuk-tag--red` (overdue)
- Yellow/amber: `govuk-tag--yellow` (approaching)
- Blue: `govuk-tag--blue` (on track)
- Green: `govuk-tag--green` (met/complete)

No custom components needed.

## New Utilities to Build (no external dependencies)

### 1. PRN obligation calculator -- `app/lib/prn-obligations.js`

**Purpose:** Calculate RAG status for PRN obligations based on evidence deadlines and tonnage thresholds.

**Why a new file:** Keeps PRN domain logic separate from general case management. The file should export pure functions that `case-management.js` can call.

**Key functions to build:**

| Function | Input | Output | Notes |
|----------|-------|--------|-------|
| `calculateObligationStatus(obligation, now)` | PRN obligation record, current date | `{ tier, colour, label, percentMet }` | Combines deadline urgency with evidence progress |
| `shouldGenerateChaseTask(obligation, now)` | PRN obligation record, current date | `boolean` | True when RAG is yellow/red AND evidence < target |
| `getObligationSummary(obligations)` | Array of obligation records | `{ total, met, partial, unmet }` | Aggregates for dashboard stats |

**Implementation approach:** These are plain JavaScript functions. Date arithmetic uses the existing `daysBetween` and `parseSubmissionDate` from `case-management.js`. No date library needed -- the calculations are simple deadline comparisons, not timezone-sensitive or locale-dependent formatting.

**RAG logic specifics:**

The PRN RAG status is a two-dimensional check -- time AND progress:

1. **Green (met):** `evidenceTonnes >= obligationTonnes` for all materials. Obligation fully met regardless of timeline.
2. **Blue (on track):** Evidence progress is proportional to time elapsed (or ahead), and deadline is not approaching. Calculated as `evidencePercent >= timeElapsedPercent`.
3. **Yellow (approaching):** Deadline is within the amber threshold (75%+ of window elapsed) AND evidence is incomplete. OR evidence is significantly behind schedule (`evidencePercent < timeElapsedPercent * 0.5`).
4. **Red (overdue):** Past deadline with incomplete evidence. OR well within the window but evidence is critically low (`evidencePercent < timeElapsedPercent * 0.25`).

This two-dimensional approach means an organisation that is 90% of the way through the year with only 10% of evidence will show red immediately, rather than waiting until January.

### 2. PRN SLA config addition -- `app/data/sla-config.json`

Add a new `deadlineBased` entry:

```json
{
  "deadlineBased": {
    "prn-evidence": {
      "deadlines": ["01-31"],
      "yellowPercent": 0.75
    }
  }
}
```

**Rationale:** PRN evidence must be obtained by 31 January following the obligation year (per Reg 40-41). Single annual deadline. The 75% yellow threshold means the amber warning triggers roughly early-mid November, giving regulators approximately 10 weeks to chase.

### 3. Mock PRN data -- `app/data/prn-obligations.json`

**Purpose:** Static JSON file with mock obligation records per organisation.

**Structure rationale:** Each obligation record ties to an `orgId` from `submissions.json` and contains material-level targets and evidence. This mirrors the real-world structure where obligations are calculated per material type per organisation.

```json
[
  {
    "orgId": "123456",
    "obligationYear": 2025,
    "materials": [
      {
        "material": "Glass",
        "obligationTonnes": 120.5,
        "evidenceTonnes": 95.0,
        "evidenceType": "PRN",
        "lastEvidenceDate": "15 Sep 2025"
      },
      {
        "material": "Paper",
        "obligationTonnes": 200.0,
        "evidenceTonnes": 200.0,
        "evidenceType": "PRN",
        "lastEvidenceDate": "10 Oct 2025"
      }
    ]
  }
]
```

**Fields explained:**

| Field | Purpose |
|-------|---------|
| `orgId` | Links to organisation in `submissions.json` |
| `obligationYear` | The compliance year (obligations apply from 2025 based on 2024 data) |
| `material` | Packaging material category: Glass, Paper, Plastic, Aluminium, Steel, Wood |
| `obligationTonnes` | Target tonnage the org must evidence recycling for |
| `evidenceTonnes` | How much recycling evidence (PRN/PERN) has been obtained so far |
| `evidenceType` | PRN (domestic reprocessor) or PERN (export) |
| `lastEvidenceDate` | When the most recent evidence was submitted -- used for "last activity" display |

**Material categories from regulations (Reg 40, Schedule 5):** Glass, Paper/card, Plastic, Aluminium, Steel, Wood, Other. The mock data should include a realistic spread -- most organisations will not have obligations across all materials.

**No separate data loader needed.** The existing pattern loads JSON via `require()` or session data. PRN data follows the same approach.

### 4. Task type addition in `case-management.js`

Add `buildPrnChaseTask()` following the exact pattern of `buildRegistrationTask()`, `buildPackagingTask()`, etc. The new task type `prn-chase` integrates into `buildTaskList()` with a new deduplication set.

The task builder needs access to PRN obligation data, so `buildTaskList()` should accept an optional `prnObligations` parameter (or the PRN data can be joined to submissions in the route handler before passing to `buildTaskList()`). The latter approach is cleaner -- it keeps `buildTaskList()` focused on submissions and lets the route handler merge PRN data.

**Recommended approach:** A new function `buildPrnChaseTasks(submissions, prnObligations, now)` in `prn-obligations.js` that returns an array of chase tasks. The route handler calls both `buildTaskList()` and `buildPrnChaseTasks()`, concatenates and re-sorts. This avoids modifying `buildTaskList()`'s signature.

## Alternatives Considered

| Need | Recommended | Alternative | Why Not |
|------|-------------|-------------|---------|
| Date arithmetic | Native `Date` + existing helpers | `date-fns` or `dayjs` | Existing helpers already handle all needed operations. Adding a date library for 3-4 simple calculations is unnecessary overhead in a prototype |
| RAG calculation | Custom pure functions in `prn-obligations.js` | Configurable rules engine | Over-engineering for a prototype. Simple threshold logic is readable, testable, and matches the existing urgency pattern |
| Mock data | Static JSON file | Programmatic data generation | Static JSON is easier to hand-tune for specific user research scenarios. Regulators need to see realistic specific examples, not random data |
| Data visualisation | GOV.UK tags + stat cards | Chart.js or similar | GOV.UK prototypes should not use charts that are not in the design system. RAG tags and numeric summaries are the established pattern for status dashboards |
| PRN API integration | Mock data only | Real NPWD API | Out of scope per PROJECT.md. Mock data is sufficient for user research |
| Task integration | Separate `buildPrnChaseTasks()` function | Modify `buildTaskList()` to accept PRN data | Keeps `buildTaskList()` backwards compatible. PRN tasks are conceptually different -- they are generated from obligation status, not from pending submissions |

## What NOT to Add

| Technology | Why Not |
|------------|---------|
| `date-fns` / `dayjs` / `moment` | Existing date helpers in `case-management.js` cover all PRN needs (parse, diff, deadline comparison). Adding a date library for a handful of calculations adds a dependency for no benefit |
| `chart.js` / `d3` | GOV.UK Design System does not include charts. Dashboard should use stat cards, tags, and tables -- all already available |
| Database (SQLite, etc.) | This is a prototype using JSON and session data. Adding a DB layer is over-engineering |
| Cron / scheduled tasks | PRN RAG status is calculated on each page load from current date vs deadlines. No background processing needed in a prototype |
| State management library | Express session + JSON data is the established pattern. PRN data fits the same model |
| Testing framework additions | Jest is already installed at v30.2.0. PRN utility functions are pure functions -- testable with the existing setup |

## Integration Points

### Where PRN features connect to existing code

| Existing file | What changes | Type of change |
|---------------|-------------|----------------|
| `app/data/sla-config.json` | Add `prn-evidence` deadline config | Addition (new key) |
| `app/routes/v2/` | New route handlers for PRN obligation views, chase task flow | New files |
| `app/views/v2/` | New templates for PRN dashboard sections and obligation detail views | New files |
| `app/views/v2/includes/` | New includes for PRN status tags, obligation summary tables, material breakdown | New files |
| `app/assets/sass/_v2.scss` | Minimal styling for any PRN-specific layout (stat cards pattern already exists) | Extension |

### Files that should NOT change

| File | Why leave it alone |
|------|-------------------|
| `app/lib/case-management.js` | PRN chase tasks should be built in `prn-obligations.js` and merged in the route handler. Avoids changing the existing task builder signature |
| `app/data/submissions.json` | PRN obligation data lives in its own file. Submissions represent incoming work items; obligations are a different data domain |
| `app/lib/companies-house.js` | PRN features have no Companies House dependency |
| `app/lib/person-validator.js` | PRN features have no person validation dependency |

### Data flow

```
prn-obligations.json (static mock data)
       |
       v
prn-obligations.js (calculateObligationStatus, shouldGenerateChaseTask, buildPrnChaseTasks)
       |
       v
v2 route handlers (merge PRN chase tasks with buildTaskList output, pass both to templates)
       |
       v
v2 templates (render RAG tags, obligation tables, chase task rows, dashboard stat cards)
```

## Installation

No new packages to install. All PRN features are built with existing dependencies.

```bash
# Nothing to install. Create these new files:
# app/lib/prn-obligations.js       -- obligation status calculator + chase task builder
# app/data/prn-obligations.json    -- mock PRN obligation data
# (Plus new routes, views, and includes in v2/)

# Update this existing file:
# app/data/sla-config.json         -- add prn-evidence deadline entry
```

## Sources

- Existing codebase: `app/lib/case-management.js` -- date helpers, urgency calculation, task builder pattern (HIGH confidence)
- Existing codebase: `app/data/sla-config.json` -- threshold configuration pattern (HIGH confidence)
- Existing codebase: `package.json` -- current dependency list (HIGH confidence)
- `docs/PEPR_REGULATIONS.md` -- Reg 40-41 (recycling obligations), Schedule 5 (material targets) (HIGH confidence)
- `docs/PEPR_GUIDANCE.md` -- PRN/PERN obligation timeline, key dates (HIGH confidence)
- `.planning/PROJECT.md` -- v1.2 scope and constraints (HIGH confidence)
- PRN evidence deadline of 31 January -- based on training data knowledge of NPWD/EA guidance (MEDIUM confidence, verify with domain expert)

---

*Stack research for v1.2 milestone: 2026-03-10*
