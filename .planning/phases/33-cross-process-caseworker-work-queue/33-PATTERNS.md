# Phase 33: Cross-process caseworker work queue - Pattern Map

**Mapped:** 2026-07-07
**Files analyzed:** 4 (2 new, 2 modified/replaced)
**Analogs found:** 4 / 4 (all exact — this is a deliberate mirror phase)

This is a **reuse-heavy** phase: every file has a strong in-repo analog. Executors should copy the analog's structure verbatim and change only the deltas noted per file. No new libraries, no npm install, no external dependency.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/lib/casework-queue.js` (NEW) | utility (pure lib) | transform | `app/lib/casework-allocation.js` | exact (sibling pure-lib) |
| `app/routes/v3/casework.js` (MODIFY) | route (data builder + handler) | request-response / CRUD-read | `getCasesData(req)` + `registerCaseworkRoutes()` in the **same file** | exact (self-analog) |
| `app/views/v3/caseworking/casework/caseworker.njk` (REPLACE stub) | component (template) | request-response (read-only list) | `cases.njk` (page shell) + `submissions-tabs--allocation.njk` (sortable table) | exact (two-source mirror) |
| `tests/lib/casework-queue.test.js` (NEW) | test | — | `tests/lib/casework-allocation.test.js` | exact |

**Note on file-set scope:** The four files above match the orchestrator's expected set and the RESEARCH Wave-0 recommendation (extract pure logic to `casework-queue.js` so QUEUE-01/03/06 are unit-testable). RESEARCH Open Question 3 leaves "extract vs inline" as a planner decision — this map assumes **extract** (Phase-32 precedent). If the planner keeps logic inline in `getQueueData`, files 1 and 4 are dropped and their patterns fold into `casework.js`.

---

## Pattern Assignments

### `app/lib/casework-queue.js` (NEW — utility, pure transform)

**Analog:** `app/lib/casework-allocation.js` (Phase 32's extracted pure functions). Mirror its file header, JSDoc-per-function style, `var`-only + ES5 `function` declarations, immutable inputs, and the named-object `module.exports` block.

**Header + export style to copy** (`casework-allocation.js` L1-14, L124-131):
```js
// ============================================
// CASEWORK QUEUE PURE FUNCTIONS (Phase 33)
// ============================================
//
// Pure data-in, data-out utilities for the caseworker work queue.
// No Express, no session, no CoC / allocation imports — pure Node.js only.
//
// Called by:  app/routes/v3/casework.js
// Tested by:  tests/lib/casework-queue.test.js
//
// Exports: filterAssignedTo, excludeActioned, sortSeverityFirst, taskLabelFor, reviewSectionFor
// ============================================
```
```js
module.exports = {
  filterAssignedTo: filterAssignedTo,
  excludeActioned: excludeActioned,
  sortSeverityFirst: sortSeverityFirst,
  taskLabelFor: taskLabelFor,
  reviewSectionFor: reviewSectionFor
}
```

**Immutability idiom to mirror** (`casework-allocation.js` L27-33 / L44-50 — never mutate the input, return a new array/map; sort on a `.slice()` copy):
```js
function applyAssignment (assignments, keys, caseworker) {
  var result = Object.assign({}, assignments)   // copy, never mutate
  keys.forEach(function (key) { ... })
  return result
}
```

**Pure functions to build (logic sourced from RESEARCH Pattern 1 + Pattern 3 + Deep-Link Map):**
1. `filterAssignedTo(cases, assignments, userId)` → cases where `assignments[c.key] && assignments[c.key].caseworkerId === userId` (QUEUE-01/03, D-01).
2. `excludeActioned(cases, actionedKeys)` → cases where `actionedKeys.indexOf(c.key) === -1` (QUEUE-06, D-11).
3. `sortSeverityFirst(cases, processOrder)` → red before amber, ties by process-order index. **Copy the severity comparator verbatim from `getDashboardData`** (`casework.js` L199-203):
   ```js
   .sort(function (a, b) {
     if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1  // red first
     return order[a.process] - order[b.process]                          // then process order (D-05)
   })
   ```
   (dashboard breaks ties by `period`; the queue breaks ties by `PROCESS_META` index instead — that is the only change.)
4. `taskLabelFor(process)` → bracketed placeholder from the `TASK_LABELS` map (D-08/D-09; see UI-SPEC Task-Type Label Map). **Placeholders only — never invent final copy.**
5. `reviewSectionFor(process)` → the `REVIEW_SECTION` map (`approved-person → approved-persons` plural; RESEARCH Pitfall 5).

**Whitelist helper:** the `mark-actioned` stub needs to whitelist `?case=` against known keys. `casework-allocation.filterKnownKeys` (L76-78) already does exactly this — **reuse it, do not duplicate.**

---

### `app/routes/v3/casework.js` (MODIFY — route data builder + handler)

**Analog:** the existing `getCasesData(req)` builder and `registerCaseworkRoutes()` **in this same file**. Mirror the builder shape; add a queue route beside the existing `dashboard` / `cases` siblings.

**1. Add to `SESSION_KEYS`** (single source of truth, L28-42 — keep the `cw-` prefix, the isolation boundary):
```js
ACTIONED: 'cw-actioned-cases',   // array of case.key strings actioned this session (D-11, stubbed)
ACTION_FLASH: 'cw-action-flash'  // one-shot just-actioned success banner (D-10)
```

**2. `getQueueData(req)` — mirror `getCasesData` (L264-316).** The current builder to copy the shape of:
```js
function getCasesData (req) {
  seedCaseworkerAssignments(req)                                   // idempotent seed — call this first
  var engine = require('../../lib/casework-engine')               // ONLY cross-module require
  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]

  var process = req.query.process
  // ...filter...
  var cases = engine.buildAllCases().filter(function (c) { ... }).map(function (c) {
    return {
      key: c.key,
      orgName: c.orgName,
      orgId: c.orgId,
      process: c.process,
      processLabel: processLabelFor(c.process),
      period: c.period,
      headlineReason: (c.signals[0] && c.signals[0].title) || '',
      tag: c.signals[0] && c.signals[0].tag,
      severity: c.severity,
      flagged: c.flagged,
      assigneeName: assigneeNameFor(assignments, c.key),
      openHref: '/' + version + '/caseworking/producer-view/version-2?org=' + c.orgId
    }
  })

  var successBanner = req.session.data[SESSION_KEYS.ASSIGN_FLASH]  // read-then-delete flash
  delete req.session.data[SESSION_KEYS.ASSIGN_FLASH]
  var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
  delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

  return { cases, filterProcess, filterProcessLabel, filterSeverity, filterSplit, successBanner, assignError, activeNav: 'cases' }
}
```

**Deltas for `getQueueData` (what changes vs `getCasesData`):**
- **currentUser identity:** read `req.session.data['currentUser']` (set to `cs-cw-01` by `applyPersonaForJourney(req,'caseworker')`).
- **Filter:** replace the `?process/severity/split` block with `casework-queue.filterAssignedTo(..., currentUser.id)` then `excludeActioned(..., actioned)` where `actioned = req.session.data[SESSION_KEYS.ACTIONED] || []`. **Keep** the `?process=` filter for QUEUE-05.
- **Sort:** `casework-queue.sortSeverityFirst(cases, PROCESS_META)` (D-04/D-05) — the map's index is the tie-break order.
- **Per row, add:** `taskLabel: taskLabelFor(c.process)` (QUEUE-02) and `reviewHref: (c.signals[0] && c.signals[0].href) || (openHref + '&section=' + reviewSectionFor(c.process))` (QUEUE-04; RESEARCH Pitfall 3/5). Keep `openHref` verbatim.
- **Flash:** read-then-delete `SESSION_KEYS.ACTION_FLASH` (mirror the `ASSIGN_FLASH` two lines above) → `successBanner`.
- **Drop:** `assignError` and all batch-assign concerns — the queue has no assign flow.
- **Cap:** `.slice(0, 25)` (route or template; `cases.njk` does it in the template at L73).
- `activeNav`: `'queue'` (or omit — depends on Open Question 1 header decision).

**Module-level maps to add near `PROCESS_META` (L149-154):** `TASK_LABELS` (bracketed placeholders, D-09) and `REVIEW_SECTION` (`approved-person → approved-persons` plural). Both feed the pure lib functions, or live in the lib and are imported — planner's call.

**3. Queue route — add beside the `dashboard`/`cases` siblings (L364-379).** Mirror this exact handler shape:
```js
router.get('/caseworking/casework/cases', function (req, res) {
  applyPersonaForJourney(req, 'team-lead')
  res.render(version + '/caseworking/casework/cases', getCasesData(req))
})
```
→ becomes (persona is **caseworker**, RESEARCH Pitfall 4 — must apply first):
```js
router.get('/caseworking/casework/queue', function (req, res) {
  applyPersonaForJourney(req, 'caseworker')
  res.render(version + '/caseworking/casework/caseworker', getQueueData(req))
})
```
Also point the existing `?view=caseworker` branch (L338-353) at the queue — either render `caseworker` with `getQueueData(req)` or redirect to `/queue` (RESEARCH Open Question 2, both entry points work).

**4. `mark-actioned` STUB route (D-11 — clearly label Phase-35-replaced).** Mirror the whitelist-then-write-then-version-prefixed-redirect pattern from the assign POST (L415-425 for the whitelist; L515 `res.redirect('/' + version + ...)` for the prefix rule):
```js
// GET /caseworking/casework/queue/mark-actioned?case=<key>  (STUB — Phase 35 replaces with the real return trip)
router.get('/caseworking/casework/queue/mark-actioned', function (req, res) {
  var engine = require('../../lib/casework-engine')
  var alloc = require('../../lib/casework-allocation')        // reuse filterKnownKeys
  var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
  var safe = alloc.filterKnownKeys([req.query.case], knownKeys)   // whitelist tainted ?case=
  var actioned = req.session.data[SESSION_KEYS.ACTIONED] || []
  safe.forEach(function (k) { if (actioned.indexOf(k) === -1) actioned.push(k) })
  req.session.data[SESSION_KEYS.ACTIONED] = actioned
  if (safe.length) req.session.data[SESSION_KEYS.ACTION_FLASH] = { key: safe[0] }
  res.redirect('/' + version + '/caseworking/casework/queue')   // version-prefixed (CLAUDE.md)
})
```
**Do NOT build the real deep-link return trip (Phase 35, out of scope).**

**Isolation reminders (from the file header L9-15):** reads/writes ONLY `cw-*` session keys; `casework-engine` (and now `casework-queue` + `casework-allocation`) are the only cross-module requires; never import CoC main / CoC allocation / manage-* allocation. Deep-links out only.

---

### `app/views/v3/caseworking/casework/caseworker.njk` (REPLACE stub — template)

Current content is a bare stub (`[content coming]`, 14 lines) — replace entirely. Two analog sources:

#### Source A — page shell, flash block, filter, `.slice()` cap, empty state: `cases.njk`

**Extends + page structure** (`cases.njk` L8, L21-25):
```njk
{% extends "layouts/" + version + ".njk" %}
...
{% block content %}
  <div class="casework">
  <div class="govuk-grid-row">
    <div class="govuk-grid-column-full">
```

**Success flash banner block** (`cases.njk` L35-41 — mirror for the `cw-action-flash`; `text:` not `html:`, auto-escaped):
```njk
{% if successBanner %}
  {{ govukNotificationBanner({ type: "success", text: "[Banner: <action verb> — <org/case identifier>]" }) }}
{% endif %}
```

**Caption (subject, not persona) + single H1** (`cases.njk` L44-57 — sub-caption describes the subject; CLAUDE.md "Page sub-captions"):
```njk
<span class="govuk-caption-l">[Your work queue]</span>
<h1 class="govuk-heading-xl govuk-!-margin-bottom-6">[Heading]</h1>
```

**Active-filter inset + clear-filter link** (`cases.njk` L65-69, mirror for `?process=` only):
```njk
{% if filterProcess %}
  {{ govukInsetText({ html: '[Showing: ' + filterProcessLabel + ']. <a class="govuk-link" href="/' + version + '/caseworking/casework/queue">[Clear filter]</a>' }) }}
{% endif %}
```

**Slice cap + row-count hint** (`cases.njk` L73-77 — copy verbatim):
```njk
{% set displayCases = cases.slice(0, 25) %}
{% if cases | length > 25 %}
  <p class="govuk-hint">[Showing 25 of {{ cases | length }} cases]</p>
{% endif %}
```

**Empty state** — UI-SPEC prescribes `.app-empty-state` (grey), NOT the `govukInsetText` that `cases.njk` L146 uses. Replace the `{% else %}` branch with:
```njk
{% if cases | length > 0 %}
  ...table...
{% else %}
  <p class="app-empty-state">[Empty-state message: no cases assigned to you]</p>
{% endif %}
```

**DROP from `cases.njk`:** the `<form method="post" ...assign-selected>` wrapper (L86), the `[Assign selected]` toolbar (L90-92), the checkbox cell (L107), the `moj-multi-select` div (L125), the Assign/Change column (L110), and the `assignError` `govukErrorSummary` (L29-34). The queue is read-only — no form, no batch, no multi-select (UI-SPEC "One module per data-module").

#### Source B — the sortable table itself: `submissions-tabs--allocation.njk` (the GOOD sortable pattern)

Swap `cases.njk`'s `govukTable` **macro** for a **raw `<table data-module="moj-sortable-table">`**. Copy the head/body structure from `submissions-tabs--allocation.njk`:

**Table + caption + sortable headers** (L68-90):
```njk
<table class="govuk-table" data-module="moj-sortable-table">
  <caption class="govuk-table__caption govuk-visually-hidden">[Your work queue]</caption>
  <thead class="govuk-table__head">
    <tr class="govuk-table__row">
      <th class="govuk-table__header" scope="col" aria-sort="none">[Producer]</th>
      ...
      <th class="govuk-table__header" scope="col" aria-sort="descending">[Severity]</th>  {# default: severity-first #}
```
Note the `moj-sortable-table` module sits **alone** on the `<table>` — no `moj-multi-select` wrapper (UI-SPEC / CLAUDE.md one-module rule).

**Link cell with `data-sort-value`** (L136-138 — every link/tag cell MUST set it or it sorts by href; D-07):
```njk
<td class="govuk-table__cell" data-sort-value="{{ case.orgName | lower }}">
  <a href="{{ case.openHref }}" class="govuk-link">{{ case.orgName }}</a>
</td>
```

**Severity tag cell with boolean sort key** (L141-147 — the `'1'/'0'` idiom; UI-SPEC extends it to `-1` for the non-flagged `[Auto-approved]` fallback):
```njk
<td class="govuk-table__cell" data-sort-value="{{ '1' if case.severity == 'red' else ('0' if case.severity == 'amber' else '-1') }}">
  {% if case.tag %}
    {{ govukTag({ text: case.tag.label, classes: case.tag.tagClass + ' govuk-!-font-size-16' }) }}
  {% else %}
    {{ govukTag({ text: "[Auto-approved]", classes: "govuk-tag--green govuk-!-font-size-16" }) }}
  {% endif %}
</td>
```
(the tag fallback + `govuk-!-font-size-16` class comes from `cases.njk` L96-101.)

**Row/column contract (left→right, from UI-SPEC):** `[Producer]` | `[Process]` (`case.processLabel`) | `[Task type]` (`case.taskLabel`) | `[Severity]` (tag, default sort) | `[Assigned to]` (`case.assigneeName`) | `[Open]` (→ `case.openHref`) | `[Review]` (→ `case.reviewHref`).

**Accessibility — repeated `[Open]`/`[Review]` links** (UI-SPEC): each MUST carry an accessible name naming the org. Use the `govuk-visually-hidden` suffix idiom already in `cases.njk` L107/L130 (`<span class="govuk-visually-hidden">[Select {{ case.orgName }}]</span>`), e.g. `<a class="govuk-link" href="{{ case.openHref }}">[Open]<span class="govuk-visually-hidden"> {{ case.orgName }}</span></a>`.

**Nunjucks gotcha:** if building rows dynamically use the `.push()` pattern (`cases.njk` L94-121) — no `merge`/`concat`/`map` array filters (CLAUDE.md). The `.slice()` filter on a variable is fine (used at L73).

**Header/nav (Open Question 1):** do NOT reuse `casework-shell.njk` as-is (its nav is team-lead-oriented — Dashboard/Cases). UI-SPEC recommends a minimal caseworker caption + H1. Planner confirms.

---

### `tests/lib/casework-queue.test.js` (NEW — unit tests)

**Analog:** `tests/lib/casework-allocation.test.js`. Mirror the destructured `require`, the fixture block, and the `describe`/`test` grouping (one `describe` per exported function, requirement IDs in test names).

**Require + fixtures block to mirror** (`casework-allocation.test.js` L1-23):
```js
const {
  filterAssignedTo,
  excludeActioned,
  sortSeverityFirst,
  taskLabelFor,
  reviewSectionFor
} = require('../../app/lib/casework-queue')

// Fixtures — mirror the case shape from casework-engine.buildAllCases()
var MOCK_CASES = [
  { key: 'packaging-123456-2025', process: 'packaging', orgName: '...', severity: 'red', signals: [{ href: '...' }] },
  { key: 'registration-789012-2025', process: 'registration', severity: 'amber', signals: [] },
  ...
]
var PROCESS_META = [
  { key: 'packaging', label: 'Packaging data' },
  { key: 'registration', label: 'Registration' },
  { key: 'approved-person', label: 'Approved person' },
  { key: 'certificate', label: 'Certificate of compliance' }
]
```

**Test coverage (from RESEARCH requirement→test map):**
- `filterAssignedTo` — QUEUE-01/03: only `cs-cw-01`'s cases returned; does not mutate input.
- `excludeActioned` — QUEUE-06: an actioned key drops out; empty actioned set is a no-op.
- `sortSeverityFirst` — QUEUE-01: red before amber; ties broken by `PROCESS_META` index (D-04/D-05); sort does not mutate input (assert original order preserved, mirroring the L39-43 / L101-108 "does not mutate" tests).
- `taskLabelFor` — QUEUE-02: returns the bracketed placeholder per process + fallback.
- `reviewSectionFor` — QUEUE-04: `approved-person → approved-persons` (the plural mapping, Pitfall 5).

**Run:** `npx jest tests/lib/casework-queue.test.js` (per-commit); `npm test` green at the phase gate (isolation E2E-03).

---

## Shared Patterns

### Read-then-delete one-shot flash
**Source:** `casework.js` L298-299 (`ASSIGN_FLASH`).
**Apply to:** the new `cw-action-flash` in `getQueueData`, and the `caseworker.njk` banner block.
```js
var successBanner = req.session.data[SESSION_KEYS.ASSIGN_FLASH]
delete req.session.data[SESSION_KEYS.ASSIGN_FLASH]
```

### Version-prefixed redirect
**Source:** `casework.js` L515.
**Apply to:** the `mark-actioned` stub redirect (CLAUDE.md hard rule — `res.redirect('/path')` does NOT auto-prepend the mount prefix).
```js
res.redirect('/' + version + '/caseworking/casework/queue')
```

### Whitelist tainted query keys before a session write
**Source:** `casework.js` L415-417 + `casework-allocation.filterKnownKeys` (L76-78).
**Apply to:** the `mark-actioned` stub's `?case=` param (RESEARCH Security Domain / Pitfall).
```js
var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
var safe = alloc.filterKnownKeys([req.query.case], knownKeys)
```

### Persona-apply-first in every casework GET
**Source:** `casework.js` L365, L377, L432.
**Apply to:** the new `/queue` route — `applyPersonaForJourney(req, 'caseworker')` FIRST or the allocated-to-me filter reads a stale `currentUser` (RESEARCH Pitfall 4).

### `data-sort-value` on every link/tag cell
**Source:** `submissions-tabs--allocation.njk` L136 (link → `| lower`), L141 (tag → `'1'/'0'`).
**Apply to:** every sortable `<td>` in `caseworker.njk` (D-07; established codebase rule — otherwise MoJ sorts by raw href/markup).

### Routes-vs-templates separation
**Source:** CLAUDE.md hard rule + `casework.js` L140-146 header.
**Apply to:** `getQueueData` returns a plain data object (incl. `taskLabel`, `reviewHref`); all HTML is built in `caseworker.njk`. Never build HTML strings in the route.

### Never-invent-copy (bracketed placeholders)
**Source:** CLAUDE.md + `cases.njk` (every string bracketed).
**Apply to:** all new strings — `TASK_LABELS`, banner text, empty-state, headers, caption. The MODEL is locked; the WORDING is for the content designer (D-09).

---

## No Analog Found

None. Every file has a strong in-repo analog — this phase is a deliberate mirror. The only genuinely new asset is the `mark-actioned` **stub** route, and even that mirrors the existing assign-POST whitelist+redirect shape; it is intentionally throwaway (Phase 35 replaces it).

---

## Metadata

**Analog search scope:** `app/lib/`, `app/routes/v3/`, `app/views/v3/caseworking/casework/`, `app/views/v3/certificates-of-compliance/allocation/includes/`, `tests/lib/`.
**Files scanned (read this session):** `casework.js`, `casework-allocation.js`, `casework-allocation.test.js`, `cases.njk`, `caseworker.njk`, `submissions-tabs--allocation.njk` — plus CONTEXT/RESEARCH/UI-SPEC (all pre-verified against these same files).
**Pattern extraction date:** 2026-07-07
