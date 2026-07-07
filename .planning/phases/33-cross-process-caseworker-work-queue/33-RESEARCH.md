# Phase 33: Cross-process caseworker work queue - Research

**Researched:** 2026-07-07
**Domain:** GOV.UK Prototype Kit (Nunjucks + Express) — reuse-heavy in-repo feature; the isolated `cw-` casework module
**Confidence:** HIGH (all findings verified by reading the live codebase this session)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Queue shows **only cases allocated to the current caseworker** — `cw-caseworker-assignments` filtered to `caseworkerId === currentUser.id` (`cs-cw-01`). **No pool section** anywhere in the caseworker journey.
- **D-02:** **No claiming / self-assignment.** Allocation is the gate. "Start next" pull stays deferred (QUEUE-F1).
- **D-03:** **QUEUE-03 satisfied by omission** — the caseworker only sees their own work; nothing to distinguish it from on this page.
- **D-04:** Default order is **severity-first** — red (Investigate) above amber (Check), using the engine's `severity` field. **No new priority/deadline field, no composite score** (honours FLAG-02).
- **D-05:** Ties break by **process order** (`PROCESS_META` display order: packaging → registration → approved-person → certificate).
- **D-06:** Caseworker gets a **process filter** + **MoJ sortable column headers**. Mirrors `cases.njk` `?process=` filter; reuses the MoJ sortable-table pattern.
- **D-07:** Sortable link cells **MUST set `data-sort-value`**. Sortable table sits in its own module wrapper — one module per `data-module`; no multi-select on the caseworker queue.
- **D-08:** Each row shows the **process** *and* a **task-type label expressed as a review action per process** (verb-noun, one label per process).
- **D-09:** **Exact wording of task-type labels is left to the content designer** — bracketed placeholders only. The *model* (one review-action label per process) is locked; the strings are not.
- **D-10:** An actioned case **drops out of the queue** on return + **success notification banner** confirms it — reuse the `cw-` one-shot session-flash pattern (read-then-delete).
- **D-11:** Phase 33 builds the queue to **exclude an "actioned" set** (a `cw-` session key of actioned case keys) and render the flash banner. The **round-trip that populates that set is Phase 35** — in Phase 33 the "actioned" mechanism may be **stubbed/mocked** so the drop-out + banner is demoable.
- **D-12:** **Empty state** — "no cases assigned to you" using the `.app-empty-state` styling precedent.

### Claude's Discretion
- **Deep-link target (QUEUE-04):** default is open into the org single view via existing `openHref` (`producer-view/version-2?org=<orgId>`). The **per-process review-journey deep link** is a follow-on the researcher maps (reuse not rebuild). Placement (single "Open" vs org view + secondary per-process review link) is discretionary within QUEUE-04's "everything needed in one place" intent.
- **Route + view names:** wire the queue as the `caseworker` view at `GET /caseworking/casework` (`?view=caseworker`) and/or a dedicated `GET /caseworking/casework/queue`; extend `casework.js` with `getQueueData(req)` mirroring `getCasesData(req)`.
- **Session keys:** add a `cw-`-prefixed actioned-set key (e.g. `ACTIONED` / `cw-actioned-cases`); reuse the flash-banner pattern; all new keys go in `SESSION_KEYS` in `casework.js`.
- **Exact banner / empty-state copy:** structure only; wording to the content designer.

### Deferred Ideas (OUT OF SCOPE)
- "Start next" pull / claim-from-pool (QUEUE-F1).
- The actual deep-link round-trip wiring (Phase 35, E2E-01/E2E-02) — Phase 33 mocks the drop-out.
- Auto-approval log / spot-check / reversal (Phase 34).
- Confidence tiers / role-based saved views / richer filters (TRIAGE-F1, VIEW-F1).
- No pool/claim view, no self-assignment, no modifying per-process review journeys or CoC/allocation tools.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QUEUE-01 | Single priority-ordered queue spanning all four processes | Reuse `engine.buildAllCases()` + filter by `cw-caseworker-assignments[key].caseworkerId === currentUser.id`; sort severity-first then `PROCESS_ORDER`. `getQueueData(req)` mirrors `getCasesData(req)` (§ Standard Stack, § Pattern 1). |
| QUEUE-02 | Each item shows process and task type at a glance | `processLabel` column already built in `getCasesData`; add a per-process task-type label map keyed by process, bracketed placeholders (§ Pattern 3). |
| QUEUE-03 | Distinguish assigned work from the pool | Satisfied by omission (D-03): the queue IS the allocated set; keep assignee + severity + process in **separate columns** (Phase 31 D-02). No pool rendered. |
| QUEUE-04 | Open a case with everything in one place — org single view + deep link to review journey | `openHref` (`producer-view/version-2?org=`) already built; per-process review deep link = `?section=<map[process]>` on the SAME route, or reuse `case.signals[0].href` when present (§ Deep-Link Map — the primary research output). |
| QUEUE-05 | Filter and sort the queue | `?process=` filter (mirror `getCasesData`) + MoJ sortable-table raw-`<table>` pattern with `data-sort-value` on link cells (§ Pattern 2). |
| QUEUE-06 | Clear empty and just-actioned states | `.app-empty-state` (empty, D-12) + `govukNotificationBanner` fed by a `cw-` one-shot flash key; queue excludes a `cw-actioned-cases` set (D-10/D-11, stubbed). |
</phase_requirements>

## Summary

This is a **reuse-heavy, code-only** phase inside an established GOV.UK Prototype Kit codebase. There is **no new library, no npm install, no external dependency** — every building block already exists in `app/routes/v3/casework.js`, `app/lib/casework-engine.js`, `app/views/v3/caseworking/casework/cases.njk`, and the CoC allocation sortable-table include. The work is to compose these into a new `getQueueData(req)` builder and replace the `caseworker.njk` stub with a queue table.

The single most valuable finding: **all four per-process review journeys are `?section=` deep links into the one `producer-view/version-2` route** (the org single view POC) — they are not separate routes. So QUEUE-04's "org single view PLUS a deep link to the relevant review journey" collapses into query params on one URL the engine already knows how to build. The engine's per-signal `href` values (e.g. `?section=packaging&review=<ref>`) are the ready-made per-process review deep links; a small `process → section` fallback map covers cases with no signals.

**Primary recommendation:** Add `getQueueData(req)` to `casework.js` mirroring `getCasesData(req)` — filter `buildAllCases()` to the current caseworker's assigned keys, sort severity-first then `PROCESS_ORDER`, exclude a stubbed `cw-actioned-cases` set, read-then-delete a `cw-` flash key. Build the queue table as a **raw `<table data-module="moj-sortable-table">`** (not the `govukTable` macro that `cases.njk` uses) so columns sort, with `data-sort-value` on link cells. Drop the checkbox/multi-select/assign toolbar entirely. Every new string is a bracketed placeholder.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Filter to allocated cases + order | API/Backend (`getQueueData` in `casework.js`) | — | Routes handle data/logic; templates render only (CLAUDE.md hard rule). |
| Severity-first + process-order sort | API/Backend (route builder) | Browser (MoJ re-sort) | Server sets the default order; MoJ sortable-table lets the caseworker re-sort client-side. |
| Task-type label per process | API/Backend (label map in `casework.js`) | — | No label-building in Nunjucks (matches `processLabelFor`). |
| Queue table + empty/actioned states | Frontend template (`caseworker.njk`) | — | All HTML in the template; route passes a plain data object. |
| Per-process review action | Deep-link OUT to `producer-view/version-2?section=` | — | Reuse, never import; the review journeys are sections of the org single view POC. |
| Actioned drop-out + banner | Browser round-trip (Phase 35) — **stubbed here** | Session (`cw-` flash + actioned set) | D-11: the real round-trip is Phase 35; Phase 33 mocks it. |

## Standard Stack

**No new packages.** Everything is already in the repo.

| Component | Location | Purpose | Reuse note |
|-----------|----------|---------|-----------|
| `casework.js` | `app/routes/v3/casework.js` | THE file to extend | Add `getQueueData(req)` + `TASK_LABELS` map + `SESSION_KEYS.ACTIONED`; point/extend the `?view=caseworker` route (and/or add `GET /caseworking/casework/queue`). |
| `casework-engine.js` | `app/lib/casework-engine.js` | Case source of truth | `buildAllCases()` returns the case shape below. Pure lib — only cross-module require allowed. |
| `getCasesData(req)` | `casework.js` L264–316 | The closest analog | Mirror its shape; swap the `?process/severity/split` filter for allocated-to-me + severity-first sort. |
| `seedCaseworkerAssignments(req)` | `casework.js` L98–120 | Seeds `cw-caseworker-assignments` | Idempotent; call it at the top of `getQueueData` (as `getCasesData`/`getDashboardData` do). |
| MoJ sortable-table pattern | `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk` L61–160 | Sortable table reference | Raw `<table data-module="moj-sortable-table">`; `aria-sort` on `<th>`; `data-sort-value` on `<td>`. |
| `.app-empty-state` | `app/assets/sass/_v3.scss` L1595 | Empty-state grey text | Under the `.v3` wrapper (body class `v3`) — available on all casework pages. |
| `_casework.scss` | `app/assets/sass/_casework.scss` | Casework-scoped styles | Wrap page in `<div class="casework">` (as `cases.njk` does) if any card/panel chrome is needed. |
| `casework-shell.njk` | `.../casework/includes/casework-shell.njk` | Header + sub-nav | **Team-lead oriented** (Dashboard / Cases). See Open Question 1 before reusing on the caseworker queue. |

**No installation, no version verification, no Package Legitimacy Audit** — this phase installs nothing.

## The `getCasesData(req)` analog — exact current shape to mirror

`casework.js` L264–316. `getQueueData(req)` should mirror this structure:

**Inputs / session reads:**
- Calls `seedCaseworkerAssignments(req)` first (idempotent seed of `cw-caseworker-assignments`).
- `require('../../lib/casework-engine')` (local require — the only cross-module import).
- Reads `req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]`.
- Reads `req.query.process`, `req.query.severity`, `req.query.split` (queue keeps `?process=` only, per D-06; can add `?severity=` if desired).

**Per-row object built (`.map`):**
```js
{
  key: c.key,                                  // '<process>-<orgId>-<period>'
  orgName: c.orgName,
  orgId: c.orgId,
  process: c.process,
  processLabel: processLabelFor(c.process),    // human label from PROCESS_META
  period: c.period,
  headlineReason: (c.signals[0] && c.signals[0].title) || '',
  tag: c.signals[0] && c.signals[0].tag,       // { label:'Investigate'|'Check', tagClass }
  severity: c.severity,                        // 'red' | 'amber' | null
  flagged: c.flagged,
  assigneeName: assigneeNameFor(assignments, c.key),  // caseworkerName or '[Unassigned]'
  openHref: '/' + version + '/caseworking/producer-view/version-2?org=' + c.orgId
}
```

**Flash read-then-delete (L296–301):**
```js
var successBanner = req.session.data[SESSION_KEYS.ASSIGN_FLASH]
delete req.session.data[SESSION_KEYS.ASSIGN_FLASH]
```
Mirror this for the new `cw-` actioned flash key.

**Returned object (L303–315):** `{ cases, filterProcess, filterProcessLabel, filterSeverity, filterSplit, successBanner, assignError, activeNav }`.

**What `getQueueData` changes vs `getCasesData`:**
1. **Filter:** replace the `?process/severity/split` filter with *allocated-to-me* — `assignments[c.key] && assignments[c.key].caseworkerId === currentUser.id` (currentUser from `req.session.data.currentUser`, set to `cs-cw-01` by `applyPersonaForJourney(req,'caseworker')`).
2. **Exclude actioned set (D-11):** `&& (actioned.indexOf(c.key) === -1)` where `actioned = req.session.data[SESSION_KEYS.ACTIONED] || []`.
3. **Sort severity-first then process order (D-04/D-05):** red before amber, ties by `PROCESS_ORDER` index. Reuse the do-next sort idiom from `getDashboardData` L199–203 (`a.severity === 'red' ? -1 : 1`), then a `PROCESS_META`-index tiebreak.
4. **Add task-type label** per row (see Pattern 3).
5. **Add review deep link** per row (see Deep-Link Map).
6. **Still apply `?process=` filter** for QUEUE-05, and `.slice(0, 25)` cap (prototype default; done in the template in `cases.njk` L73, or in the route).
7. **Drop** `assignError` / batch-assign concerns — the queue has no assign flow.

## `cw-caseworker-assignments` map shape (from Phase 32) — verified

Seeded by `seedCaseworkerAssignments(req)` (`casework.js` L98–120). Shape:

```js
req.session.data['cw-caseworker-assignments'] = {
  '<case.key>': { caseworkerId: 'cs-cw-01', caseworkerName: 'Sarah Sheridan' },
  // ...
}
```
- Key = `case.key` (`'<process>-<orgId>-<period>'`), e.g. `'packaging-123456-2025'`.
- Value = `{ caseworkerId, caseworkerName }`.
- Seeded set = the **11 flagged cases** round-robin across 3 caseworkers (4/4/3) **plus** `NON_FLAGGED_PER_CASEWORKER` (3) auto-approvable open cases per caseworker (9 total). So Sarah's queue includes **both flagged and non-flagged** allocated cases — the non-flagged ones have `signals: []` (relevant to the deep-link fallback map below).

**Filter to the current caseworker (`cs-cw-01`):**
```js
var currentUser = req.session.data['currentUser']            // set by applyPersonaForJourney(req,'caseworker')
var mine = engine.buildAllCases().filter(function (c) {
  var a = assignments[c.key]
  return a && a.caseworkerId === currentUser.id
})
```

**`PERSONAS.caseworker` identity** (`casework.js` L61–70): `{ id:'cs-cw-01', name:'Sarah Sheridan', role:'caseworker', team:'compliance-schemes', teamLabel:'Environment Agency', roleLabel:'Caseworker' }`. `applyPersonaForJourney(req,'caseworker')` sets `req.session.data.currentUser` to this. The queue route MUST call `applyPersonaForJourney(req,'caseworker')` first (every casework GET does its persona apply first).

## The case shape (`buildAllCases()`)

From `casework-engine.js` L353–370. Each case:
```js
{
  key: 'packaging-123456-2025',   // '<process>-<orgId>-<period>'
  process: 'packaging',           // 'packaging'|'registration'|'approved-person'|'certificate'
  orgId, orgName, period,
  signals: [ { process, severity:'red'|'amber', title, detail, href, linkText, tag } ],
  flagged: true,                  // signals.length > 0
  severity: 'red'|'amber'|null,   // red if any red signal, else amber if flagged, else null
  teamLeadBound: true             // === flagged
}
```
**There is no numeric priority, deadline, or task-type field** — `severity` is the only ordering signal (confirms D-04). The task-type label is a new per-process map layered on in `casework.js`.

`PROCESS_ORDER` (engine L345–350) and `PROCESS_META` (casework.js L149–154) are the same order: `packaging → registration → approved-person → certificate`. Use `PROCESS_META`'s index for the D-05 tie-break.

## Per-process review-journey Deep-Link Map (QUEUE-04 — the key output)

**Critical finding: the four per-process review journeys are all `?section=` views of ONE route — `producer-view/version-2` (the org single view POC).** They are NOT separate routes. Verified in `org-single-view-poc.js` (`SECTIONS = ['overview','registration','packaging','approved-persons','certificate']`, L673; single handler L789–909).

| Process (`case.process`) | Section token | Review deep-link href | Decision POST target | What the caseworker can do there |
|--------------------------|---------------|-----------------------|----------------------|----------------------------------|
| `packaging` | `packaging` | `…/producer-view/version-2?org=<id>&section=packaging` (or `&review=<ref>` when a pending submission exists) | `POST …/version-2/packaging-decision` | Accept / reject a packaging submission; YoY comparison. **Full decide journey.** |
| `registration` | `registration` | `…?org=<id>&section=registration` (or `&submission=<year>`) | `POST …/version-2/registration-decision` (+ `/registration-query`) | Grant / reject / query a registration. **Full decide journey.** |
| `approved-person` | `approved-persons` *(note the plural)* | `…?org=<id>&section=approved-persons` (or `&review=<id>`) | `POST …/version-2/ap-decision` | Accept / reject a change of approved person; remove / nominate. **Full decide journey.** |
| `certificate` | `certificate` | `…?org=<id>&section=certificate` | **none** | PRN purchase monitor — **view-only, no accept/reject journey exists.** |

**Two ready-made sources for the per-row review href — use in this precedence:**
1. **`case.signals[0].href`** — the engine already builds a fully-formed review deep link per signal (e.g. `?section=packaging&review=<ref>`, `?section=registration&submission=<year>`, `?section=approved-persons`, `?section=certificate`). For flagged cases this is the most specific link (lands on the exact pending review item). See engine L149–276.
2. **Fallback `process → section` map** for cases with **no signals** (the non-flagged allocated cases in Sarah's queue — see the assignments seed). Build once in `casework.js`:
   ```js
   var REVIEW_SECTION = {
     'packaging': 'packaging',
     'registration': 'registration',
     'approved-person': 'approved-persons',   // plural in the POC
     'certificate': 'certificate'
   }
   // reviewHref = openHref + '&section=' + REVIEW_SECTION[c.process]
   ```
   Recommended row rule: `reviewHref = (c.signals[0] && c.signals[0].href) || (openHref + '&section=' + REVIEW_SECTION[c.process])`.

**Important limitation (verify-before-asserting):** `producer-view/version-2` **does not read `req.query.org`** — it always renders the single hero producer from `org-single-view-poc.json` (confirmed: the handler never references `req.query.org`; `loadPoc()` reads one fixed file). So `?org=<orgId>` is **decorative** — the deep link lands on the right *section* but always shows the one hero producer, regardless of which org the caseworker clicked. This is a **pre-existing, deliberate limitation of the whole casework module** (the existing `openHref` in `getCasesData`/`getDashboardData` already does exactly this) — Phase 33 is consistent with it, not introducing a regression. **Do not try to make the org single view per-org — that is out of scope (reuse, not rebuild).**

**Recommendation on placement (QUEUE-04 discretion):** the "org single view" and the "per-process review journey" are the **same route with different `?section=`**. Simplest honouring of QUEUE-04's "everything in one place": a single **"Open" link → `openHref`** (lands on the org single view overview, which itself surfaces the per-process "Things to action" tasks with review deep links), **plus optionally a secondary per-process "Review" link** (`reviewHref`) that jumps straight to the relevant section. Given the org-view overview already contains per-process deep links, a single Open link technically satisfies QUEUE-04; a second explicit Review-per-process link makes the "task type = what to do" intent (D-08) more tangible. **Recommend: two links per row (Open → overview; Review → section)**, both bracketed-labelled, so the caseworker can go straight to the action. Flag the `certificate` process as view-only (no decision) so the planner does not expect an accept/reject there.

## Architecture Patterns

### System flow (Phase 33 slice)
```
GET /caseworking/casework?view=caseworker  (or /casework/queue)
   │  applyPersonaForJourney(req,'caseworker')  → currentUser = cs-cw-01
   │  getQueueData(req):
   │     seedCaseworkerAssignments(req)              (idempotent)
   │     buildAllCases()  ──filter──▶  assigned to cs-cw-01
   │                        ──exclude──▶ cw-actioned-cases  (stubbed set, D-11)
   │                        ──filter──▶ ?process=  (QUEUE-05)
   │                        ──sort──▶ severity-first, then PROCESS_META order
   │                        ──map──▶ row { …, taskLabel, openHref, reviewHref }
   │     read-then-delete cw- actioned flash  (D-10)
   ▼
render caseworker.njk
   raw <table data-module="moj-sortable-table">  (data-sort-value on link cells)
   ├─ govukNotificationBanner (just-actioned flash)     QUEUE-06
   ├─ ?process= filter control                          QUEUE-05
   ├─ columns: Producer | Process | Task type | Severity | Assigned to | Open | Review
   └─ .app-empty-state when no rows                     QUEUE-06 / D-12
        │
        └─ Open / Review link ──deep-links OUT──▶ producer-view/version-2?section=…
                                                  (reuse, never import)
```

### Pattern 1: `getQueueData(req)` — mirror `getCasesData`
**What:** a route-level data builder returning a plain object; no HTML.
**When:** the queue route handler.
**Key idiom (severity-first + process-order sort):**
```js
var order = {}; PROCESS_META.forEach(function (p, i) { order[p.key] = i })
mine.sort(function (a, b) {
  if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1  // red first
  return order[a.process] - order[b.process]                          // then process order
})
```
Source idiom: `getDashboardData` do-next sort, `casework.js` L199–203.

### Pattern 2: MoJ sortable table (raw `<table>`, not `govukTable`)
**What:** the sortable queue table.
**Why not `govukTable`:** `cases.njk` uses the `govukTable` macro because it needs no client sort. The **sortable** pattern in the codebase uses a **raw `<table class="govuk-table" data-module="moj-sortable-table">`** with `aria-sort` on each `<th>` and `data-sort-value` on link/tag `<td>`s. Reference: `submissions-tabs--allocation.njk` L61–160.
```html
<table class="govuk-table" data-module="moj-sortable-table">
  <caption class="govuk-table__caption govuk-visually-hidden">[Your work queue]</caption>
  <thead class="govuk-table__head">
    <tr class="govuk-table__row">
      <th class="govuk-table__header" scope="col" aria-sort="none">[Producer]</th>
      <th class="govuk-table__header" scope="col" aria-sort="none">[Process]</th>
      <th class="govuk-table__header" scope="col" aria-sort="none">[Task type]</th>
      <th class="govuk-table__header" scope="col" aria-sort="ascending">[Severity]</th>
      ...
    </tr>
  </thead>
  <tbody class="govuk-table__body">
    {% for case in cases %}
    <tr class="govuk-table__row">
      {# Link cell MUST carry data-sort-value or it sorts by href, not visible text (D-07) #}
      <td class="govuk-table__cell" data-sort-value="{{ case.orgName | lower }}">{{ case.orgName }}</td>
      ...
      <td class="govuk-table__cell" data-sort-value="{{ '1' if case.severity == 'red' else '0' }}">
        {{ govukTag({ text: case.tag.label, classes: case.tag.tagClass }) if case.tag }}
      </td>
      <td class="govuk-table__cell"><a class="govuk-link" href="{{ case.openHref }}">[Open]</a></td>
    </tr>
    {% endfor %}
  </tbody>
</table>
```
- **Severity sort:** set `data-sort-value="1"` for red, `"0"` for amber so the sort matches the visual priority (mirrors the allocation include's boolean-to-`1`/`0` idiom, L141).
- **One module per `data-module` (CLAUDE.md / D-07):** the queue has **no** multi-select, so `moj-sortable-table` sits alone on the `<table>` — no wrapper clash. Do NOT add `moj-multi-select`.
- If building rows dynamically in Nunjucks, use the `.push()` pattern (no `merge`/`concat`/`filter`/`map` array filters — they error). See `cases.njk` L94–121.

### Pattern 3: Task-type label map (QUEUE-02 / D-08 / D-09)
**What:** one review-action label per process, added in the route (not Nunjucks), bracketed placeholders.
```js
// PLACEHOLDER copy — content designer confirms wording (D-09, never-invent-copy).
var TASK_LABELS = {
  'packaging': '[Review packaging data]',
  'registration': '[Review registration]',
  'approved-person': '[Verify approved person]',
  'certificate': '[Check PRN purchases]'
}
// row: taskLabel: TASK_LABELS[c.process] || '[Review]'
```
Wording hints (for the content designer, from the engine's `linkText` values — do NOT hard-adopt): "Review the submission", "Review the approved person", "View PRN monitor". Keep Process and Task type in **separate columns** (D-08).

### Pattern 4: `cw-` one-shot flash + actioned-set stub (QUEUE-06 / D-10 / D-11)
**Existing flash pattern** (`casework.js` L296–301, the `ASSIGN_FLASH` read-then-delete). Reuse verbatim for a new key.

**Add to `SESSION_KEYS` (single source of truth, casework.js L28–42):**
```js
ACTIONED: 'cw-actioned-cases',   // array of case.key strings actioned this session (D-11)
ACTION_FLASH: 'cw-action-flash'  // one-shot just-actioned banner (D-10)
```

**Stub the drop-out so it is demoable without the Phase 35 round-trip (D-11):** provide a dev-only way to push a key into `cw-actioned-cases` and set the flash, then redirect back to the queue. Recommended minimal stub — a GET the "Review"/"Action" link (or a demo control) hits:
```js
// GET /caseworking/casework/queue/mark-actioned?case=<key>  (STUB — Phase 35 replaces with the real return trip)
router.get('/caseworking/casework/queue/mark-actioned', function (req, res) {
  var key = req.query.case
  var actioned = req.session.data[SESSION_KEYS.ACTIONED] || []
  if (key && actioned.indexOf(key) === -1) actioned.push(key)   // whitelist against buildAllCases keys, as the assign route does
  req.session.data[SESSION_KEYS.ACTIONED] = actioned
  req.session.data[SESSION_KEYS.ACTION_FLASH] = { key: key }
  res.redirect('/' + version + '/caseworking/casework/queue')
})
```
`getQueueData` excludes `cw-actioned-cases` and read-then-deletes `cw-action-flash` → the case drops out + the banner shows. Whitelist the incoming key against `engine.buildAllCases()` keys (same defensive pattern as `filterKnownKeys` in the assign route, L416/L441). Label the stub clearly as Phase-35-replaced. **Do NOT build the real deep-link return trip** (Phase 35, out of scope).

### Anti-patterns to avoid
- **Building HTML in `casework.js`** — CLAUDE.md hard rule; return a plain object, render in `caseworker.njk`.
- **Using `govukTable` macro for the sortable queue** — it doesn't carry the `aria-sort`/`data-sort-value` markup the proven codebase pattern uses; use a raw `<table>` (Pattern 2).
- **Adding `moj-multi-select`** — no batch/assign on the caseworker queue; a second module on one `data-module` silently breaks both (CLAUDE.md).
- **Inventing copy** — every new string is a bracketed placeholder (D-09; CLAUDE.md never-invent-copy).
- **Nunjucks array filters** (`merge`/`concat`/`slice` on arrays inside templates beyond the documented `.slice()` on a variable) — use `.push()` / slice in the route.
- **Trying to make `producer-view/version-2` per-org** — it is a single-producer POC by design; out of scope.
- **`res.redirect('/path')` without the version prefix** — use `'/' + version + '/...'` (CLAUDE.md).

## Don't Hand-Roll

| Problem | Don't build | Use instead | Why |
|---------|-------------|-------------|-----|
| Case list / severity / signals | A new data model | `casework-engine.buildAllCases()` | Single source of truth; already computes severity + signals + keys. |
| Allocated-to-me filter | A new assignment store | `cw-caseworker-assignments` (Phase 32) | Already seeded, keyed by `case.key`. |
| Sortable columns | Custom JS sort | `data-module="moj-sortable-table"` | MoJ Frontend v8 module already bundled; proven in allocation views. |
| Empty-state styling | Custom CSS | `.app-empty-state` (`_v3.scss`) | Established grey precedent under the `.v3` wrapper. |
| Flash banner | Custom session logic | `ASSIGN_FLASH` read-then-delete idiom | Proven one-shot pattern in `getCasesData`. |
| Per-process review page | A new review journey | `producer-view/version-2?section=` deep links | Reuse, not rebuild (E2E-03 isolation; explicit out-of-scope). |
| Process label / order | Hard-coded strings | `PROCESS_META` / `processLabelFor()` | Single source; caption + column never drift. |

**Key insight:** the entire phase is composition. The riskiest temptation is rebuilding a review page or making the org view per-org — both are explicitly out of scope; the deep links are decorative-org by design and that is acceptable for the prototype.

## Common Pitfalls

### Pitfall 1: Sorting a link/tag column by href instead of visible text
**What goes wrong:** MoJ sortable-table sorts by cell text content; a `<td>` whose only content is an `<a href>` or a `govukTag` sorts by the raw markup/href.
**How to avoid:** set `data-sort-value` on every link/tag `<td>` (D-07). Severity → `data-sort-value="1"` (red) / `"0"` (amber); org name → `| lower`. Reference: `submissions-tabs--allocation.njk` L136–157.

### Pitfall 2: Two MoJ modules on one `data-module`
**What goes wrong:** `moj-sortable-table` + `moj-multi-select` on the same element → govuk-frontend `createAll` exact-match selector attaches neither.
**How to avoid:** the caseworker queue has no multi-select — put `moj-sortable-table` alone on the `<table>`. Do not copy `cases.njk`'s multi-select wrapper.

### Pitfall 3: Non-flagged allocated cases have no signal href
**What goes wrong:** `case.signals[0].href` is undefined for the ~9 non-flagged auto-approvable cases Phase 32 assigns to caseworkers → broken review link.
**How to avoid:** fall back to the `REVIEW_SECTION` map (`openHref + '&section=' + REVIEW_SECTION[c.process]`). Also guard `headlineReason`/`tag` (already `|| ''` / conditional in `getCasesData`).

### Pitfall 4: Persona not applied → wrong `currentUser`
**What goes wrong:** if the queue route skips `applyPersonaForJourney(req,'caseworker')`, `currentUser` may be a stale team-lead/other persona and the allocated-to-me filter returns nothing (or the wrong set).
**How to avoid:** call `applyPersonaForJourney(req,'caseworker')` first in the queue handler (every casework GET does its persona apply first). Then filter by `currentUser.id === 'cs-cw-01'`.

### Pitfall 5: `approved-person` vs `approved-persons` token mismatch
**What goes wrong:** the case/process token is `approved-person` (singular, engine `PROCESS.APPROVED_PERSON`), but the org-view section token is `approved-persons` (plural, `SECTIONS`). A naive `?section=<c.process>` 404s to overview.
**How to avoid:** use the explicit `REVIEW_SECTION` map that maps `'approved-person' → 'approved-persons'`.

### Pitfall 6: `?org=` assumed to select the producer
**What goes wrong:** planner or reviewer expects the deep link to open the clicked producer; it always shows the hero producer.
**How to avoid:** document it (done here). It is a pre-existing module-wide limitation; consistent, not a regression; out of scope to fix.

## Runtime State Inventory

Not a rename/refactor phase — greenfield-within-module feature. No stored data, live-service config, OS-registered state, secrets, or build artifacts are renamed or migrated. New session keys are additive (`cw-actioned-cases`, `cw-action-flash`) under the existing `cw-` isolation boundary. **None — verified by reading `casework.js` SESSION_KEYS and the phase scope.**

## Validation Architecture

`nyquist_validation: true` in `.planning/config.json`. Jest 30 is configured (`"test": "jest"`); existing casework tests live in `tests/lib/` (`casework-allocation.test.js`, `allocation.test.js`) and `tests/routes/`.

### Test framework
| Property | Value |
|----------|-------|
| Framework | Jest ^30.2.0 |
| Config | `package.json` `"test": "jest"` (no separate config file) |
| Quick run | `npx jest tests/lib/<file>.test.js` |
| Full suite | `npm test` |

### Phase requirements → test map
The sortable table, filter control, empty/actioned rendering are **UI behaviours** best verified manually in `npm run dev` (prototype convention). The **orderable/filterable data logic** is unit-testable **if** the pure ordering/filter logic is extracted into a small lib (as Phase 32 did with `casework-allocation.js`).

| Req | Behaviour | Test type | Command | File exists? |
|-----|-----------|-----------|---------|-------------|
| QUEUE-01 | Allocated-to-me filter + severity-first/process-order sort | unit (if extracted to a pure fn) | `npx jest tests/lib/casework-queue.test.js` | ❌ Wave 0 |
| QUEUE-03 | Only current caseworker's cases returned | unit | same | ❌ Wave 0 |
| QUEUE-06 | Actioned-set exclusion drops a key | unit | same | ❌ Wave 0 |
| QUEUE-02/04/05 | Task label / deep links / sort+filter UI | manual (`npm run dev`) | browser | n/a |

### Sampling rate
- **Per task commit:** `npx jest tests/lib/casework-queue.test.js` (if a pure queue lib is created).
- **Per wave / phase gate:** `npm test` green.

### Wave 0 gaps
- [ ] **Recommended:** extract the ordering + allocated-filter + actioned-exclusion into a pure `app/lib/casework-queue.js` (mirroring the Phase 32 `casework-allocation.js` split) so it is unit-testable; then `tests/lib/casework-queue.test.js`. If the logic stays inline in `getQueueData`, it is only manually verifiable — acceptable for a prototype but weaker. **Planner decision.**
- If kept inline: no new test files; verify manually. Existing suite (`npm test`) must stay green (isolation — E2E-03).

## Security Domain

Internal regulator prototype, mocked data, no auth changes, no new external input beyond query params that are already strictly whitelisted elsewhere.

| ASVS category | Applies | Control |
|---------------|---------|---------|
| V5 Input Validation | yes (light) | `?process=`, `?case=` query params — strict-equality match against `PROCESS_META` keys / whitelist incoming case keys against `buildAllCases()` (same as the assign route's `filterKnownKeys`, L416/L441). Nunjucks auto-escapes; use `text:` not `html:` for user/data-derived strings. |
| V4 Access Control | no | Persona is a demo switch (`?view=`), not real authz; out of scope. |
| Others (V2/V3/V6) | no | No auth/session-secret/crypto surface in this phase. |

**Threat note:** the only tainted inputs are query params. The `mark-actioned` stub must whitelist `?case=` against known case keys before pushing to the session set (matches the existing assign-route defensive pattern). No SQL/DB (JSON fixtures), no file writes.

## State of the Art

No moving ecosystem here — stack is pinned (GOV.UK Frontend 5.13.0, MoJ Frontend v8, Prototype Kit v13.18.1, Jest 30). No deprecations relevant to this phase. The MoJ sortable-table module and `govukNotificationBanner` are current and already in use.

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | Task-type label wording placeholders (`[Review packaging data]` etc.) | Pattern 3 | LOW — deliberately bracketed; content designer confirms (D-09). No functional risk. |
| A2 | Two links per row (Open + Review) best honours QUEUE-04 | Deep-Link Map | LOW — discretionary (Claude's Discretion); planner/discuss may prefer a single Open link. Both satisfy QUEUE-04. |
| A3 | `cs-cw-01` (Sarah) has a non-empty allocated set from the Phase 32 seed | filter section | LOW — verified in `seedCaseworkerAssignments` (4/4/3 flagged + 3 non-flagged round-robin includes `cs-cw-01`). Confirmed by reading L106–118. |

All other claims are `[VERIFIED: codebase]` — read directly from the files this session.

## Open Questions (RESOLVED at planning, 2026-07-07)

> All three resolved by the Phase 33 plans (33-01/02/03): (1) **minimal caseworker header** — do NOT reuse the team-lead `casework-shell.njk` nav (33-03); (2) **add `GET /caseworking/casework/queue`** and point the `?view=caseworker` stub at it (33-02); (3) **extract to a pure `app/lib/casework-queue.js` lib** with Jest tests (33-01, per the Validation Architecture Wave 0). Original questions and recommendations retained below for audit trail.

1. **Does the caseworker queue reuse `casework-shell.njk`?**
   - What we know: the shell nav is **team-lead oriented** (Dashboard / Cases links → team-lead routes). The caseworker persona arguably should not navigate into the team-lead dashboard.
   - What's unclear: whether the caseworker page shows the shell (with a new "Queue" nav item), a stripped shell, or its own caption/header.
   - Recommendation: give the caseworker queue its own minimal header (caption + H1) OR add a caseworker-scoped nav; do **not** expose team-lead Dashboard/Cases to the caseworker. **Planner decision** — low risk either way.

2. **Route: extend `?view=caseworker` in place, or add `GET /caseworking/casework/queue`?**
   - What we know: `?view=caseworker` currently renders the bare `caseworker.njk` stub with `{ activeView }` and no data builder. A dedicated `/queue` route is cleaner for drill-down/deep-linking and matches the `/dashboard`, `/cases` sibling pattern.
   - Recommendation: add `GET /caseworking/casework/queue` calling `applyPersonaForJourney(req,'caseworker')` + `getQueueData(req)`, and point the `?view=caseworker` stub at (or redirect it to) the queue so both entry points work. **Discretionary** (CONTEXT.md offers both).

3. **Extract queue logic to a pure lib for unit tests, or keep inline?**
   - See Validation Architecture Wave 0. Recommend extraction (Phase 32 precedent) for testability; acceptable to keep inline for a prototype. **Planner decision.**

## Environment Availability

No external dependencies — code/config-only change inside the running Prototype Kit app. `npm run dev` (existing) serves it; `npm test` (Jest, installed) runs the suite. Nothing to probe.

## Sources

### Primary (HIGH — read this session)
- `app/routes/v3/casework.js` — `SESSION_KEYS`, `PERSONAS.caseworker`, `seedCaseworkerAssignments`, `getCasesData`, `getDashboardData`, `PROCESS_META`, `processLabelFor`, `assigneeNameFor`, route registration, `openHref`.
- `app/lib/casework-engine.js` — `buildAllCases`, case shape, `PROCESS_ORDER`, severity, signal `href` shape.
- `app/routes/v3/org-single-view-poc.js` — `SECTIONS`, per-process section/review/decision routing; confirmed `?org=` is not read.
- `app/views/v3/caseworking/casework/cases.njk` — analog layout, flash block, `.push()` row pattern, `.slice()` cap, multi-select wrapper (to DROP).
- `app/views/v3/caseworking/casework/caseworker.njk` — the stub to replace.
- `app/views/v3/caseworking/casework/includes/casework-shell.njk` — shell nav (team-lead oriented).
- `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk` L61–160 — MoJ sortable-table raw-`<table>` + `aria-sort` + `data-sort-value` reference.
- `app/assets/sass/_v3.scss` L1595 (`.app-empty-state`), `app/assets/sass/_casework.scss` (`.casework` scope).
- `.planning/phases/33-.../33-CONTEXT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/config.json`, `package.json`.

## Metadata

**Confidence breakdown:**
- Standard stack / reuse map: HIGH — all files read directly.
- Deep-link map (QUEUE-04): HIGH — section tokens and `?org=` behaviour verified in `org-single-view-poc.js`.
- Task-label wording: N/A (placeholders by design, D-09).
- Sortable-table pattern: HIGH — proven working reference cited (CLAUDE.md flags the `assign.njk` variant as broken; the `submissions-tabs--allocation.njk` one is the good one).

**Research date:** 2026-07-07
**Valid until:** 2026-08-07 (stable in-repo; only invalidated if `casework.js`, `casework-engine.js`, or `org-single-view-poc.js` are restructured).
