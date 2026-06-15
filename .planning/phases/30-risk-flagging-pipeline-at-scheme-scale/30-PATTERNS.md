# Phase 30: Risk-flagging pipeline at scheme scale - Pattern Map

**Mapped:** 2026-06-15
**Files analyzed:** 3 (1 data CREATE, 1 lib CREATE, 1 route MODIFY)
**Analogs found:** 3 / 3 (all exact or strong role-match)

> No RESEARCH.md for this phase — all patterns below come from real codebase analogs, which is the preferred source. The engine to copy already exists in `org-single-view-poc.js`; this phase generalises it from 1 producer to ~40 and lifts it into a `cw-` isolated lib.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/data/casework-poc.json` (CREATE) | data / mock fixture | batch / transform-input | `app/data/org-single-view-poc.json` | exact (scale 1 → ~40) |
| `app/lib/casework-engine.js` (CREATE — name at discretion) | service / pure-function lib | transform (compute signals + cases + split) | `app/routes/v3/org-single-view-poc.js` (`buildSignals` / `buildCompareRows`) + `app/lib/coc-utils.js` (lib shape) | exact engine, role-match for lib packaging |
| `app/routes/v3/casework.js` (MODIFY) | route / controller | request-response (dev debug dump) | itself (Phase 29 scaffold) + `org-single-view-poc.js` route GET (`loadPoc`, `res.render`/JSON) | exact |

**Discretion reminders from CONTEXT.md (D-09, D-11, Claude's Discretion):**
- Exact lib filename(s) + internal structure, exact `cw-` constant names, exact debug route/param, exact case-record field names, the `<period>` token convention — all at planner/implementer discretion. The excerpts below are the patterns to match, not prescribed names.

---

## Pattern Assignments

### `app/data/casework-poc.json` (data fixture, batch input — CREATE)

**Analog:** `app/data/org-single-view-poc.json` — the self-contained single-producer shape to scale 1 → ~40.

**Self-containment + fixed-demo-date convention** (analog lines 1–6). Carry this `_note` + demo-date anchoring verbatim in spirit — every figure/date/timeline is arranged around one fixed demo date so signals stay coherent. CONTEXT.md D-01 explicitly cites this `_note` precedent.
```json
{
  "_note": "Isolated mock data ... Self-contained: not used by any other route. Numbers, names and dates are illustrative and arranged around a fixed demo date so the timeline, tasks and PRN monitor stay coherent.",
  "demoDate": "2026-06-10",
  "demoDateLabel": "10 June 2026",
  "currentComplianceYear": "2026",
  "signedInUser": "Sarah Mitchell",
```

**Per-producer section shape to replicate ~40 times** (analog lines 8–193). Each producer carries the five process sections the engine reads. The single-producer file is a flat object; the scheme file scales to a **`producers: [ {...}, {...} ]` array** (Claude's discretion on exact wrapper), each element holding `org` + these sections:

- `org` block (analog 8–27): `orgName`, `orgId`, `typeLabel`, `companyNumber`, `nation`, address, `contactName`, `scheme.isMember`. **`orgId` is the case key component** (`<process>-<orgId>-<period>`, D-06) — must be unique per producer. **`companyNumber` feeds the new AP/CH-mismatch signal (D-05)** — see CH analog below.
- `registration.history[]` (analog 67–110): `{ year, submitted, submittedBy, actioned, status, fee, files, payment, orgFile, comments }`. The `status === "Pending review"` + `submitted` date drives the **registration-awaiting-decision signal** (≥3 months).
- `packagingData` (analog 113–153): `history[]` (each `{ period, ref, submitted, resubmitted, due, status, supersedes, changes, fileChecks }`) **and** a `compare` block `{ previousYear, currentYear, rows: [ { figure, previous, current, unit } ] }`. The `compare.rows` feed `buildCompareRows` (±20% YoY). `fileChecks[].outcome === "Failed"`, `supersedes`, and `submitted > due` drive the other three packaging signals.
- `prnPurchase` (analog 155–167): `{ complianceYear, monthsLeft, expectedPacePercent, materials: [ { material, obligation, acquired } ] }`. Drives the **PRN-pace behind signal** and the not-met certificate.
- `approvedPersons` (analog 169–186): `{ people: [ { name, type, role, status, ... } ], pendingChange, changes }`. The named person + `org.companyNumber` feed the **new CH-mismatch AP signal (D-05)**.
- `certificate` (analog 188–193): `{ schemeReports, history: [ { year, outcome, status } ] }`. `outcome === "Not met"` drives the not-met-history signal.

**Domain invariants the `mock-data-builder` agent MUST enforce** (from CLAUDE.md, restated in D-01): pEPR annual-cycle timing (data year Y−1, compliance year Y, certify Y+1); obligation-status rule — overall "Met" ⇒ every material row "Met", "Not met" ⇒ at least one "Not met"; persons schema (`name` for people, `type` of `Approved person`/`Delegated person`). **~40 producers, ~75% clean / ~25% flagged ≈ 10 flagged cases** (D-02), with the per-process signal mix spread so each signal type fires on at least one producer.

**Reference-only data for realistic names/periods/figures (read for shape, NOT consumed at runtime — D-01):**
- `app/data/submissions.json` — ARRAY of 125 records; realistic `orgName`, `orgId`, `companyNumber`, `persons[]` (`{ id, name, type, role, ... }`), period strings (`SubmissionPeriod: "January to June 2025"`).
- `app/data/certificates.json` — object **keyed by orgId** (`certificates["100032"]`), each `{ orgId, orgName, companyNumber, complianceYear, signer, materials: { aluminium: { obligationTonnes, acquiredTonnes }, ... } }` — the canonical CoC material shape.
- `app/data/previous-submissions.json` — object keyed by orgId; prior-year submission records (`{ type, refNumber, submissionPeriod, dateSubmitted, status }`) for realistic prior-year figures.

---

### `app/lib/casework-engine.js` (service / pure-function lib — CREATE, name at discretion)

**Primary analog (the engine to copy):** `app/routes/v3/org-single-view-poc.js` — copy `buildCompareRows` and `buildSignals` and generalise. **Engine code is COPIED, not imported** (D-03, D-11 — preserves E2E-03 isolation).
**Secondary analog (lib packaging conventions):** `app/lib/coc-utils.js` / `app/lib/prn-obligations.js` — pure-function module shape, header comment block, `module.exports = { ... }`.

**Lib module shape to follow** (`coc-utils.js` lines 1–28; `prn-obligations.js` lines 1–18): header comment block stating purpose + `Exports:` line + data source; `const data = require('../data/casework-poc.json')`; pure functions (take data, return computed result, no session access in the engine functions); named exports object at the bottom.

**Tag-class map to copy verbatim** (analog `org-single-view-poc.js` lines 23–30) — the engine's red/amber/green tone → GOV.UK tag class mapping:
```javascript
const TAG_CLASS = {
  green: 'govuk-tag--green',
  amber: 'govuk-tag--yellow',
  red: 'govuk-tag--red',
  blue: 'govuk-tag--blue',
  grey: 'govuk-tag--grey'
};
```

**`buildCompareRows` — copy and keep the ±20% / 10-tonne-floor logic** (analog lines 224–248). This is the packaging YoY engine. Generalise: it already takes `compare` per call, so call it once per producer's `packagingData.compare`.
```javascript
// ±20% flag; suppress below a 10-tonne absolute change so tiny materials
// don't trip on a meaningless few tonnes.
function buildCompareRows (compare) {
  return compare.rows.map(function (r) {
    const isMoney = r.unit === '£';
    const change = r.previous ? ((r.current - r.previous) / r.previous) * 100 : null;
    const absChange = Math.abs(r.current - r.previous);
    const floorOk = isMoney ? true : absChange >= 10;
    let flag = null;
    if (change !== null && Math.abs(change) >= 20 && floorOk) {
      const dir = change > 0 ? 'Up ' : 'Down ';
      flag = {
        label: dir + Math.abs(Math.round(change)) + '%',
        tagClass: Math.abs(change) >= 50 ? TAG_CLASS.red : TAG_CLASS.amber
      };
    }
    return { figure: r.figure, /* previous, current, change formatted */ flag: flag };
  });
}
```

**`buildSignals` — copy and generalise per producer; PRESERVE the signal object contract** (analog lines 361–477). This is the FLAG-02 contract (D-07) — keep the shape exactly. The signature today is `buildSignals(data, compareRows, base)`; generalise so it runs once per producer (pass that producer's slice + its `compareRows` + a per-process `base`/verify-link).

The **signal object shape to preserve verbatim** (analog 369–375 and the `.tag` decoration at 471–475):
```javascript
signals.push({
  severity: 'red',                    // 'red' = Investigate | 'amber' = Check
  title: '... what was noticed ...',   // plain-language headline
  detail: c.detail,                    // plain-language reason / evidence
  href: base + '?section=packaging&review=' + s.ref,  // DEEP-LINK OUT to verify
  linkText: 'Review the submission'
});
// ... after collecting all, sort red-first then tag each:
s.tag = s.severity === 'red'
  ? { label: 'Investigate', tagClass: TAG_CLASS.red }
  : { label: 'Check', tagClass: TAG_CLASS.amber };
```

The **seven existing signals to carry across** (D-04 — generalised from one producer to all), each block quoted by analog line range:
1. Failed automated file check — red (analog 366–377): iterate `packagingData.history`, `status` contains `awaiting review`, push for each `fileChecks` with `outcome === 'Failed'`.
2. PRN behind pace — red (analog 380–393): `prnPurchase.materials` where `(acquired/obligation)*100 < expectedPacePercent`.
3. Sharp YoY movement — red/amber (analog 396–407): from `compareRows.filter(r => r.flag)`; red if any flag is `TAG_CLASS.red`.
4. Resubmitted after first review — amber (analog 410–419): `history` items with `supersedes` and `awaiting review`.
5. Submitted late — amber (analog 422–435): `parseUkDate(submitted) > parseUkDate(due)`.
6. Prior certificate "Not met" — amber (analog 438–447): `certificate.history` where `outcome === 'Not met'`.
7. Registration awaiting decision ≥3 months — amber (analog 450–464): uses `parseUkDate` + `monthsBetween` helpers (analog 352–359 — copy these too).

**Date helpers to copy** (analog lines 352–359) — `parseUkDate`, `monthsBetween` — needed by signals 5 and 7.

**NEW signal — Companies House mismatch on the named approved/delegated person (D-05, red).** No existing analog inside `buildSignals` (the POC has no AP signal type). **Reuse the CH-validation concept** from:
- `app/lib/person-validator.js` `namesMatch(submittedName, chOfficerName)` (lines 125–129) and `validatePerson(person, officers)` (lines 223–281) — returns `{ status: 'red' | 'amber' | 'green' | 'not-checked', reason, matchedOfficer }`. `status === 'red'` = "No matching name found among Companies House officers" — this is the mismatch to flag.
- `app/lib/companies-house.js` `getCompanyProfile(companyNumber)` / `getCompanyOfficers(companyNumber)` (lines 249, 322) — return `{ success, data, error, meta }`; **mock mode is automatic when no API key** (lines 28–29), reading `app/data/mock/companies-house-mock.js` (keyed by 8-digit company number, e.g. `02837918`).

  **Isolation caveat (D-11):** `person-validator.js`/`companies-house.js` are shared **`app/lib/` utilities** (not CoC main / allocation / per-process tools), so importing them does NOT breach E2E-03 — the prohibition is on importing from CoC/allocation **modules** and the four allocation tools. Still, prefer the **simplest model-only path**: the engine can compute the mismatch from a precomputed flag/field baked into `casework-poc.json` (e.g. a `chMatch: false` or a deliberately-mismatched person name vs the mock CH officer for that `companyNumber`) rather than wiring the async CH client into a synchronous request-time engine. `getCompanyProfile`/`getCompanyOfficers` are **async** — calling them live would force the whole engine async. **Recommended: encode the mismatch in the mock data; quote `person-validator`'s `red` semantics as the conceptual source.** Confirm approach in planning.

**THE NEW WORK this lib adds beyond a copy (D-06, the case model + split):**
- **Case unit** keyed `<process>-<orgId>-<period>` — collapse all signals for one `(process, orgId, period)` into a single case item. Define a consistent `<period>` token per process (data year for packaging, compliance year for CoC, registration year, AP application period — Claude's discretion, document it).
- **Auto-approvable vs flagged split:** a case unit with **zero signals = auto-approvable**; **one or more = flagged**. Expose both lists.
- **Team-lead routing (D-08):** mark flagged cases team-lead-bound in the model (data only; Phase 31 surfaces it).
- Export shape (planner discretion): e.g. `module.exports = { buildAllCases, getSplit, THRESHOLDS, ... }`.

**Provisional thresholds config (D-09)** — single clearly-commented config object, each value labelled provisional / awaiting sign-off. Pattern precedent: `prn-obligations.js` reads a config object (`slaConfig.prnBased`, line 14/37). Pull the magic numbers currently inline in the engine into one object:
```javascript
// PROVISIONAL — awaiting sign-off. Exposed so a later UI (Phase 31) can show/change them.
const THRESHOLDS = {
  yoyVariancePercent: 20,        // ± movement that flags packaging YoY (provisional)
  yoyAbsoluteFloorTonnes: 10,    // suppress YoY flag below this absolute change (provisional)
  yoyRedPercent: 50,             // YoY movement at/above this is red not amber (provisional)
  prnExpectedPacePercent: 50,    // PRN acquired % below this = behind (provisional)
  registrationMonthsWaiting: 3   // months a reg decision can be outstanding before flag (provisional)
};
```

---

### `app/routes/v3/casework.js` (route / controller — MODIFY)

**Analog:** itself (Phase 29 scaffold, already read in full) + the route-GET load/render pattern from `org-single-view-poc.js`.

**Extend `SESSION_KEYS` — the single source of truth, `cw-` prefix is the isolation boundary** (current file lines 22–26). Add only what this phase needs; **every value MUST keep the `cw-` prefix** (D-11). The thresholds config lives in the lib (D-09), NOT a session key (runtime override was deferred — Deferred Ideas).
```javascript
var SESSION_KEYS = {
  PERSONA: 'cw-persona'
  // Phase 30 additions go here, cw-prefixed, e.g. case overrides if needed.
}
```

**Add a dev-only debug dump** (D-10) — `?debug=cases` JSON dump of the computed case list + auto-vs-flagged split, to prove SC3. Pattern to follow for loading data + responding: `org-single-view-poc.js` route GET (lines 789–793 `loadPoc()`, and 873 `res.render(...)`). For a JSON dump, respond with `res.json(...)` instead of rendering, guarded so it only fires when `req.query.debug === 'cases'`. Keep the Phase 29 persona stubs **bare** (D-10) — the debug branch sits before/around the existing `res.render` of the stub:
```javascript
router.get('/casework', function (req, res) {
  var view = req.query.view === 'caseworker' ? 'caseworker' : 'team-lead'
  applyPersonaForJourney(req, view)
  if (req.query.debug === 'cases') {           // dev-only verification dump (D-10)
    var engine = require('../../lib/casework-engine')  // local require keeps stub path clean
    return res.json({ cases: engine.buildAllCases(), split: engine.getSplit() })
  }
  res.render(version + '/casework/' + view, { activeView: view })
})
```
> Routes-vs-templates rule (CLAUDE.md): a raw JSON dump via `res.json` for a **dev-only** debug param is fine — it is data, not HTML built in a route. Do NOT build any HTML strings in the route.

**POST-redirect rule** (CLAUDE.md) — N/A this phase (no POST handlers added); if any are, use `'/' + version + '/casework...'`.

---

## Shared Patterns

### Isolation boundary (E2E-03 / D-11) — applies to ALL three files
**Source:** `casework.js` header comment (lines 9–15) + CONTEXT.md D-11.
- Reads/writes **only `cw-` session keys**; never touches `coc-`, `mvp-coc-`, `m3-`, `mr3-`, `v2-allocations`.
- Engine is **copied** into the lib, never imported from `org-single-view-poc.js` / CoC main / allocation / per-process allocation tools.
- Shared `app/lib/` utilities (`person-validator.js`, `companies-house.js`, date utils) are NOT part of that prohibited set — importing them is allowed, but prefer model-only mock-encoded mismatch (see AP signal note).
- All verify links **deep-link OUT** (the `href` in each signal) — never import the target journeys.

### Signal object contract (FLAG-02 / D-07) — applies to lib + any later UI
**Source:** `org-single-view-poc.js` lines 369–375, 471–475.
`{ severity: 'red'|'amber', title, detail, href, linkText, tag: { label: 'Investigate'|'Check', tagClass } }`. Plain-language `title`/`detail`, a verify `href`, **no opaque score**. Preserve verbatim.

### Tag-tone → GOV.UK class map — applies to lib
**Source:** `org-single-view-poc.js` lines 23–30 (`TAG_CLASS`). Note `amber → govuk-tag--yellow`.

### Pure-function lib module shape — applies to lib
**Source:** `coc-utils.js` lines 1–28, `prn-obligations.js` lines 1–18. Header comment with `Exports:`; data via `require('../data/...')`; pure functions; `module.exports = { ... }` at the foot.

### Self-contained mock fixture around a fixed demo date — applies to data file
**Source:** `org-single-view-poc.json` lines 1–6 (`_note` + `demoDate`). Carry the `_note` declaring isolation and the fixed-demo-date anchoring.

---

## No Analog Found

| Aspect | Role | Reason | Planner guidance |
|--------|------|--------|------------------|
| Cross-process **case record** keyed `<process>-<orgId>-<period>` + auto-vs-flagged split (D-06) | data model | The POC computes signals for ONE producer and renders them inline — it has no case abstraction, no split, no multi-producer aggregation. | This is the genuinely new logic of Phase 30. Build it in the lib on top of the copied `buildSignals` output. No analog to copy — design per D-06/D-08. |
| Multi-producer scale (~40) | data | The POC fixture is a single flat producer object. | Wrap in a `producers: [...]` array (discretion); engine iterates producers. |
| AP / CH-mismatch signal inside the engine (D-05) | signal | `buildSignals` has no approved-person signal type. | New signal block; reuse `person-validator.js` `red` semantics conceptually; prefer mock-encoded mismatch over live async CH calls. |

---

## Metadata

**Analog search scope:** `app/routes/v3/` (engine + scaffold + persona pattern + registration), `app/lib/` (CH validation, lib-shape conventions), `app/data/` (POC fixture + reference data shapes), `app/views/v3/org-single-view-poc/includes/` (signal render contract), `app/views/v3/casework/` (existing stubs).
**Files scanned:** 11 read in full/part + 6 shape-inspected via node.
**Pattern extraction date:** 2026-06-15
