# Architecture Research

**Domain:** Isolated unified-casework orchestration layer (team-lead dashboard + cross-process work queue + risk routing + auto-approval triage) on a GOV.UK Prototype Kit pEPR regulator prototype
**Researched:** 2026-06-15
**Confidence:** HIGH (grounded in the existing codebase — the patterns to mirror already ship in v3)

## Executive summary

The new v4.0 orchestration layer should be a **fourth isolated "casework" module** that follows the exact pattern the prototype already uses three times (org-single-view-poc, the m3/mr3/pd3 allocation tools, auto-accept-coc): one new route file registered in `app/routes/v3/index.js`, one new views folder under `app/views/v3/`, one new isolated JSON mock file under `app/data/`, and one new session-key prefix. It reads the existing `lib/coc-utils.js` functions (pure, safe to import), conceptually mirrors the allocation model **without sharing its session bags**, reuses the **org-single-view-poc as the case-detail surface**, and **deep-links OUT** to the existing per-process review pages and to main CoC — it never writes into `certificates-of-compliance/main`, `certificates-of-compliance/allocation`, or the per-process allocation tools.

The one genuinely new concept is a **scheme-wide cross-process work item**: a normalised "case" record that abstracts a packaging-data submission, a registration submission, an approved/delegated-person change, and a certificate of compliance into a single shape with `process`, `priority`, `riskFlag`, `assignedTo`, and `auditLog`. That normalisation lives in a new `lib/casework.js` (pure functions, mirroring how `coc-utils.js` and `iterations.js` are structured) over a new `app/data/casework-poc.json` mock file. Everything else is rendering and session-state plumbing that copies established prototype idioms.

## Standard Architecture

### System overview

```
┌───────────────────────────────────────────────────────────────────────────┐
│  ROLE / PERSONA LAYER  (applyPersonaForJourney pattern — copied)            │
│   ┌──────────────────────┐        ┌──────────────────────────────┐         │
│   │ Team lead (cw-tl-01)  │        │ Caseworker (cw-cw-01)         │         │
│   │ scheme oversight +    │        │ single cross-process queue +  │         │
│   │ allocate flagged work │        │ open case + action            │         │
│   └──────────┬───────────┘        └───────────────┬──────────────┘         │
├──────────────┼─────────────────────────────────────┼───────────────────────┤
│  ORCHESTRATION VIEWS  (NEW — app/views/v3/casework/)                        │
│   ┌──────────────────────┐  ┌────────────────────┐  ┌───────────────────┐  │
│   │ team-lead dashboard   │  │ caseworker queue   │  │ auto-approved log │  │
│   │ (scheme-wide stats,   │  │ (one priority list │  │ (spot-check)      │  │
│   │  flagged vs auto,     │  │  across 4 procs)   │  │                   │  │
│   │  allocate)            │  │                    │  │                   │  │
│   └──────────┬───────────┘  └─────────┬──────────┘  └───────────────────┘  │
├──────────────┼─────────────────────────┼───────────────────────────────────┤
│  CASE LOGIC  (NEW — app/lib/casework.js, pure functions)                    │
│   buildCases() ─ normalise 4 processes → unified work items                 │
│   analyseAndFlag() ─ run signals at scheme scale (reuses signal logic)      │
│   splitAutoVsFlagged() ─ isAutoAcceptCandidate + clean-submission rules     │
│   priority() ─ age/SLA-derived ordering   buildAuditLog() ─ per-case trail  │
├───────────────────────────────────────────────────────────────────────────┤
│  REUSED LOGIC (READ-ONLY imports — do NOT modify)                          │
│   lib/coc-utils.js: getObligationStatus, isAutoAcceptCandidate,            │
│                      getMaterialBreakdown, getObligationPercent,            │
│                      needsAttention   │  org-single-view-poc signal engine  │
│   (buildSignals / buildCompareRows / buildPrnRows logic — see note below)   │
├───────────────────────────────────────────────────────────────────────────┤
│  DATA + STATE                                                               │
│   app/data/casework-poc.json (NEW, isolated mock)                          │
│   session: cw-* keys (NEW prefix — assignments, decisions, audit, flash)    │
│   org-single-view-poc.json (REUSED as case-detail data, read-only)         │
├───────────────────────────────────────────────────────────────────────────┤
│  DEEP-LINKS OUT (navigation only — no writes into these areas)             │
│   → /v3/org-single-view-poc?section=…        (case detail surface)          │
│   → /v3/packaging-data/packaging-data-details (review)                      │
│   → /v3/manage-registration/org-registration-details (review)              │
│   → /v3/approved-person-applications/approved-person-details (review)       │
│   → /v3/certificates-of-compliance/main/certificate-details (review)       │
└───────────────────────────────────────────────────────────────────────────┘
```

### Component responsibilities

| Component | Responsibility | New / Reused | Implementation |
|-----------|----------------|--------------|----------------|
| `routes/v3/casework.js` | Register all casework GET/POST routes; persona application; session plumbing | **NEW** | Mirrors `org-single-view-poc.js` + `allocation.js` structure; `registerCaseworkRoutes(router)` exported and wired in `index.js` |
| `lib/casework.js` | Pure functions: normalise 4 processes into unified cases, run flagging at scheme scale, split auto vs flagged, derive priority, build per-case audit log | **NEW** | Pure module like `coc-utils.js` / `iterations.js` — takes data + session, returns computed structures, builds no HTML |
| `data/casework-poc.json` | Isolated mock: scheme-wide submissions across all 4 processes with the fields flagging needs (dates, prior-year figures, file checks, outcomes) | **NEW** | Self-contained, fixed demo date, `_note` header — copies the `org-single-view-poc.json` discipline |
| `views/v3/casework/` | Team-lead dashboard, caseworker queue, auto-approved log, allocate picker, plus section includes | **NEW** | `index.njk` + `includes/`; mirrors `org-single-view-poc/index.njk` `?section=`-driven include switch |
| `lib/coc-utils.js` | Obligation status, auto-accept candidacy, material breakdown, needs-attention | **REUSED (import only)** | Pure — already consumed by 4 routes; safe to add a 5th consumer |
| org-single-view-poc (route + views + JSON) | The deep **case-detail surface** — overview tasks, process tabs, signals, compare, PRN, deep-links to review pages | **REUSED (deep-link target)** | Casework queue links to `?section=` views; POC is unchanged |
| Per-process review pages | Where a decision is actually recorded (accept/reject/grant/cancel) | **REUSED (deep-link target)** | Casework "Open / Review" links land here; routes untouched |
| `data/team-config.json` | Team lead + caseworker rosters | **REUSED (read-only)** | `compliance-schemes` team already has 1 team-lead + 10 caseworkers — exactly the two roles needed |
| `caseworking-patterns/*` chrome | Defra header, context strip, case-nav, footer | **REUSED (include only)** | Same chrome the POC uses, for visual continuity |

> **Signal-engine reuse note:** the producer-level risk logic (`buildSignals`, `buildCompareRows`, `buildPrnRows`) currently lives **inside** `routes/v3/org-single-view-poc.js`, not in a shared lib. There are two honest options. (1) **Recommended for isolation:** lift the signal-generation logic into a new `lib/casework-signals.js` (or fold it into `lib/casework.js`) by **copying** it — the milestone explicitly forbids touching the POC, and the prototype already accepts this kind of deliberate duplication (see `allocation.js` "Duplicated from mvp-coc.js"). The casework layer then runs the same shape of analysis at scheme scale. (2) Refactor the POC to export the logic — **rejected**, because it modifies an isolated POC the milestone says to leave alone and risks regressions. Duplicate-and-diverge is the prototype's established trade-off (correctness/isolation over DRY) and is the right call here.

## Recommended Project Structure

```
app/
├── routes/v3/
│   ├── index.js                      # MODIFIED: one line — register casework routes
│   └── casework.js                   # NEW: all casework routes (team-lead, caseworker,
│                                      #      auto-approved log, allocate, open-case redirect)
├── lib/
│   ├── coc-utils.js                  # REUSED (import only)
│   ├── casework.js                   # NEW: buildCases / analyseAndFlag / splitAutoVsFlagged /
│   │                                 #      priority / buildAuditLog (pure, no HTML)
│   └── casework-signals.js           # NEW (optional): copied scheme-scale signal logic
├── data/
│   ├── casework-poc.json             # NEW: isolated scheme-wide mock (4 processes)
│   ├── org-single-view-poc.json      # REUSED as case-detail data (read-only)
│   └── team-config.json              # REUSED (read-only) — team-lead + caseworker rosters
└── views/v3/casework/
    ├── index.njk                     # ?view= switch (dashboard | queue | auto-log | allocate)
    ├── README.md                     # feature-folder context (project convention)
    └── includes/
        ├── team-lead-dashboard.njk   # scheme-wide stats, by-process panels, flagged vs auto
        ├── caseworker-queue.njk      # one cross-process priority list (govukTable, every tab in DOM)
        ├── auto-approved-log.njk     # spot-check list of auto-approved items
        ├── allocate-picker.njk       # assign flagged cases to caseworkers (moj-multi-select)
        ├── case-row.njk              # shared row partial — process tag + priority + risk flag
        ├── audit-trail.njk           # per-case audit log (analysed → flagged → allocated → actioned)
        └── flash-banner.njk          # one-shot success banner (check → display → clear)
```

### Structure rationale

- **`routes/v3/casework.js` (single file):** matches every other v3 feature module. Registered alongside the others in `index.js` with one `registerCaseworkRoutes(router)` line. Routes own data, logic and redirects only — all HTML lives in the views (CLAUDE.md hard rule).
- **`lib/casework.js` (pure logic):** the cross-process normalisation and flagging is the genuinely new logic. Keeping it pure (data in, structures out — like `coc-utils.js`) makes it testable, keeps the route thin, and lets the team-lead dashboard and the caseworker queue share one source of truth for what a "case" is.
- **`data/casework-poc.json` (isolated):** the absolute isolation guarantee. No other route reads it; nothing it does can affect `certificates.json`, `submissions.json`, or the POC's data. Mirrors the `org-single-view-poc.json` `_note` + fixed-demo-date discipline so the timeline, queue ages and auto/flagged split stay coherent.
- **`views/v3/casework/` (own folder):** sibling to `org-single-view-poc/`, not nested in `certificates-of-compliance/`. This keeps it visibly separate from the CoC area the milestone protects, and gives it its own `README.md` per the feature-folder convention.

## Architectural Patterns

### Pattern 1: Isolated feature module (the prototype's core isolation idiom)

**What:** A self-contained module = own route file + own views folder + own JSON mock + own session-key prefix, registered once in `routes/v3/index.js`. Used by org-single-view-poc, auto-accept-coc, and each allocation tool.
**When to use:** Any new concept that must not risk existing work. Exactly the v4.0 hard constraint.
**Trade-offs:** Some deliberate code/data duplication vs guaranteed isolation. The prototype consistently chooses isolation.

**Example (the registration line — the only change to existing files):**
```javascript
// app/routes/v3/index.js
const { registerCaseworkRoutes } = require('./casework');
// …after the other registrations…
registerCaseworkRoutes(router);   // <- the single touch-point
```

### Pattern 2: Unified cross-process case model (the new abstraction)

**What:** A normalisation layer that maps each of the four process records into one shape so the dashboard and queue treat them uniformly. The three existing allocation tools deliberately do NOT do this — each is single-process with its own `*-allocations` bag keyed by `orgId`/`refNumber`. The orchestration layer sits *above* them with its own model and its own bag, so it never couples to m3/mr3/pd3.
**When to use:** Whenever a list or stat must span more than one process.
**Trade-offs:** A new model to maintain, but it is the whole point of the milestone and the only way to get one priority-ordered queue.

**Example shape (pure function output from `lib/casework.js`):**
```javascript
// One unified case item
{
  caseId: 'pkg-100332-H1-2025',     // stable, process-prefixed
  process: 'packaging-data',         // packaging-data | registration | approved-person | certificate
  processTag: { label: 'Packaging data', tagClass: 'govuk-tag--blue' },
  orgId: '100332',
  orgName: 'Quality Pack Ltd',
  taskType: 'review',                // review | monitor | verify
  riskFlag: { severity: 'red', label: 'Investigate', reasons: [ /* signal evidence */ ] },
  priority: 1,                       // derived from age/SLA — NOT manually set (project rule)
  receivedDate: '2 October 2025',
  assignedTo: null,                  // resolved from cw-assignments bag
  openHref: '/v3/org-single-view-poc?section=packaging&review=P25EP1003320001',
  reviewHref: '/v3/packaging-data/packaging-data-details?...'  // deep-link to the decision page
}
```

### Pattern 3: Risk-led split — auto-approved vs flagged

**What:** `lib/casework.js` runs each submission through clean-vs-flagged logic. Clean items (reuse `isAutoAcceptCandidate` from `coc-utils.js` for CoC; analogous "no signals + on time + passes file checks" rule for the other processes) are marked auto-approved and kept OUT of the caseworker queue; flagged items are routed to the team-lead dashboard for allocation. The dashboard shows the split; the auto-approved log lets the team lead spot-check.
**When to use:** This is the milestone's central operating model.
**Trade-offs:** Auto-approval is **mocked** (a design concept, per PROJECT.md), so the rules can be simple and deterministic — no production logic.

**Example:**
```javascript
function splitAutoVsFlagged(cases) {
  const auto = [], flagged = [];
  cases.forEach(c => (c.riskFlag ? flagged : auto).push(c));
  return { auto, flagged };
}
```

### Pattern 4: Session-state plumbing with a dedicated prefix

**What:** All mutable demo state lives in `req.session.data` under a `cw-*` prefix, exactly mirroring `osv-poc-*`, `m3-*`, `mr3-*`, `pd3-*`. One-shot flash/error banners are read-and-cleared on GET. Decisions, assignments and audit entries persist until "Clear data".
**When to use:** Every interactive action in the layer.
**Trade-offs:** None for a prototype — this is the kit-native approach.

**Suggested key scheme:**
```javascript
const SK = {
  ASSIGNMENTS: 'cw-assignments',   // { '<caseId>': '<caseworkerId>' }
  DECISIONS:   'cw-decisions',     // { '<caseId>': { decision, by, on } } (for queue-side status)
  AUDIT:       'cw-audit',         // { '<caseId>': [ { ts, actor, event } ] }
  AUTO_LOG:    'cw-auto-seen',     // caseIds the team lead has spot-checked
  FLASH:       'cw-flash',         // one-shot success banner
  ERRORS:      'cw-errors'         // one-shot validation errors
};
```
Remember the Prototype Kit `_unchecked` sentinel on every checkbox group (allocate picker) — filter it out before counting (CLAUDE.md hard rule, already handled in `allocation.js`).

## Data Flow

### End-to-end journey (the milestone's required flow)

```
Producer submits (mocked in casework-poc.json across 4 processes)
        ↓
lib/casework.js buildCases()           ── normalise 4 processes → unified cases
        ↓
analyseAndFlag()                       ── run scheme-scale signals (reuse/copy POC logic
                                          + coc-utils obligation/auto-accept checks)
        ↓
splitAutoVsFlagged()
        ├── auto-approved → kept out of queue → auto-approved log (spot-check)
        └── flagged ──────────────────────────────┐
                                                   ↓
TEAM LEAD DASHBOARD  (?view=dashboard)
  scheme-wide stats by process · flagged vs auto split · "where the issues are"
        ↓ allocate (moj-multi-select → caseworker)   [writes cw-assignments + cw-audit]
        ↓
CASEWORKER QUEUE  (?view=queue)
  one priority-ordered list across all 4 processes · process tag · priority · risk flag
        ↓ open case
        ↓
ORG SINGLE VIEW (deep-link, REUSED)  /v3/org-single-view-poc?section=…
  everything in one place · signals · compare · PRN · process tabs
        ↓ Review (deep-link, REUSED)
        ↓
EXISTING PER-PROCESS REVIEW PAGE  → action (accept/reject/grant/cancel)
        ↓ (decision recorded in that area's own state — unchanged)
        ↓
cw-audit gets "actioned" entry on return → queue item resolves → dashboard counts update
```

### State management

```
GET (dashboard / queue / log)
  loadCasework()                       (fresh read of casework-poc.json each request)
  apply cw-assignments / cw-decisions  (overlay session state onto mock — POC's applyX pattern)
  buildCases → analyseAndFlag → split → priority sort
  render view with computed structures + read-and-clear flash/errors

POST (allocate / record-audit)
  validate → write cw-* session bag → append cw-audit → set cw-flash → redirect (PRG)
  redirect path includes version prefix '/' + version + '/casework…' (CLAUDE.md hard rule)
```

### Key data flows

1. **Normalisation:** four heterogeneous process records → one `case` shape. The only new transform; everything downstream consumes the unified shape.
2. **Flagging at scheme scale:** the POC computes signals for *one* producer; the casework layer computes them across the mock's whole population, then aggregates into dashboard stats (counts by process, flagged vs auto).
3. **Allocation overlay:** like the allocation tools, assignment is a session map keyed by `caseId` (not `orgId`, because one org can have multiple cases across processes) — this is the key difference from the per-process tools and the reason it cannot share their bags.
4. **Audit trail:** every state change (analysed, flagged, allocated, opened, actioned) appends to `cw-audit[caseId]`, rendered by `audit-trail.njk`. This is the new "audit log" requirement, distinct from the POC's per-context notes/activity.

## Integration Points

### Internal boundaries (all one-way OUT)

| Boundary | Communication | Notes |
|----------|---------------|-------|
| casework → org-single-view-poc | Deep-link (`?section=…&review=…`) | Case-detail surface. POC already builds these exact URLs (`buildDeepLinks`); reuse the same query convention. Read-only. |
| casework → packaging-data review | Deep-link `/v3/packaging-data/packaging-data-details` | Decision page for packaging cases |
| casework → manage-registration review | Deep-link `/v3/manage-registration/org-registration-details` (+ grant-reg / refuse-reg) | Decision pages for registration cases |
| casework → approved-person review | Deep-link `/v3/approved-person-applications/approved-person-details` | Decision page for AP cases |
| casework → main CoC detail | Deep-link `/v3/certificates-of-compliance/main/certificate-details` | Decision page for CoC cases — **link only, never write into main** |
| casework → team-config.json | Direct import (read-only) | `compliance-schemes` team = 1 team-lead + 10 caseworkers, the two roles needed |
| casework → coc-utils.js | Direct import (read-only) | Pure functions; adding a consumer is safe |

### Boundaries it must NOT cross (hard constraints)

| Forbidden coupling | Why | Enforcement |
|--------------------|-----|-------------|
| Reading/writing `m3-*`, `mr3-*`, `pd3-*` session bags | Couples to the three per-process allocation models the milestone protects | Use a distinct `cw-*` prefix; key by `caseId` not `orgId` |
| Editing `certificates-of-compliance/main` or `/allocation` views/routes | Canonical + protected | Deep-link only; never `res.render` a main/allocation template from casework |
| Writing `certificates.json` / `submissions.json` / `org-single-view-poc.json` | Shared/owned data | Own `casework-poc.json`; treat all others read-only |
| Refactoring the POC's `buildSignals` into a shared module | Modifies a protected isolated POC | Copy the logic into `lib/casework.js` (prototype-sanctioned duplication) |

## Suggested build order

Ordered by dependency; each step is independently demoable and respects the no-touch rule.

1. **Mock data + pure logic foundation** — `data/casework-poc.json` (scheme-wide, 4 processes, fixed demo date) and `lib/casework.js` (`buildCases`, `priority`, `splitAutoVsFlagged`). No views yet. *Depends on: nothing. Unblocks everything.*
2. **Route skeleton + wiring** — `routes/v3/casework.js` with `registerCaseworkRoutes`, persona application (team-lead/caseworker), the one-line registration in `index.js`, and a `?view=` switch rendering empty `views/v3/casework/index.njk`. *Depends on: 1.*
3. **Caseworker queue** — `caseworker-queue.njk`: one priority-ordered cross-process list with process tag + priority + risk flag; "Open case" deep-links to the POC. *Depends on: 1, 2. Demoable: the cross-process queue.*
4. **Flagging engine** — `analyseAndFlag()` (copy/adapt POC signal logic to scheme scale) + `coc-utils` checks; attach `riskFlag` to cases; queue shows only flagged + assigned work. *Depends on: 1, 3.*
5. **Team-lead dashboard** — `team-lead-dashboard.njk`: scheme-wide stats by process, flagged-vs-auto split, "where the issues are". *Depends on: 1, 4. Demoable: oversight view.*
6. **Allocation** — `allocate-picker.njk` (moj-multi-select, single `data-module` per the MoJ rule) + POST writing `cw-assignments`; flagged cases route from dashboard → caseworker queue. *Depends on: 4, 5. Demoable: flag → team lead → allocate → queue.*
7. **Auto-approved log + audit trail** — `auto-approved-log.njk` (spot-check) and `audit-trail.njk` + `cw-audit` writes on every state change. *Depends on: 4, 6. Demoable: the auto/flagged split with audit.*
8. **End-to-end wiring + deep-links to review pages** — confirm "Open case → org single view → Review → existing decision page → return" round-trips; flash banners; PRG redirects with version prefix; `README.md`. *Depends on: all. Demoable: full journey.*

## Anti-Patterns (specific to this build)

### Anti-Pattern 1: Keying assignments by orgId (copying the allocation tools too literally)
**What people do:** Reuse the allocation tools' `{ orgId: caseworkerId }` bag shape.
**Why it's wrong:** One organisation legitimately has several open cases across the four processes; an `orgId` key collapses them into one assignment and breaks the cross-process queue.
**Do this instead:** Key the `cw-assignments` bag by the unified `caseId` (`<process>-<orgId>-<period>`).

### Anti-Pattern 2: Building case rows / stats in the route file
**What people do:** Assemble HTML fragments or `govukTable` rows in `casework.js`.
**Why it's wrong:** Violates the routes-vs-templates separation hard rule.
**Do this instead:** Route passes raw case objects + computed stats; the `.njk` includes build all markup (use the `.push()` row pattern — Nunjucks has no array `map`/`filter`).

### Anti-Pattern 3: Refactoring the POC to share its signal engine
**What people do:** Export `buildSignals` from `org-single-view-poc.js` to avoid duplication.
**Why it's wrong:** Modifies a protected isolated POC and risks regressing it — exactly what the milestone forbids.
**Do this instead:** Copy the logic into `lib/casework.js` / `lib/casework-signals.js`. The prototype explicitly accepts this duplication (`allocation.js`: "Duplicated from mvp-coc.js so the allocation pages can render … without coupling").

### Anti-Pattern 4: Manual priority controls
**What people do:** Add a "set priority" control on the dashboard/queue.
**Why it's wrong:** PROJECT.md lists "Manual priority assignment by managers" as out of scope — priority is derived from age/SLA.
**Do this instead:** Compute `priority` in `lib/casework.js` from received date / deadline; render it read-only.

### Anti-Pattern 5: A tabbed queue that renders only the active panel
**What people do:** Render only the selected tab's rows.
**Why it's wrong:** Snapshots are static HTML; inactive panels are lost forever (`snapshot-page.js` aborts). CLAUDE.md hard rule.
**Do this instead:** Render every panel into the DOM with `govuk-tabs__panel--hidden` on inactive ones — or prefer a single sorted list with filters over tabs.

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Isolation strategy | HIGH | Directly copies three existing isolated modules in the same codebase |
| Reuse of coc-utils | HIGH | Pure functions already imported by 4 routes; verified signatures |
| Case-detail reuse (POC) | HIGH | POC already builds `?section=`/`?review=` deep-links and a signal engine; read the route in full |
| Deep-link targets | HIGH | Confirmed every per-process review route path exists |
| Signal-engine reuse approach | MEDIUM | Copy-vs-export is a judgement call; copy recommended to honour the no-touch rule, but it adds maintenance |
| Cross-process case model shape | MEDIUM | New abstraction not yet in the codebase; shape proposed from observed data, will firm up against the v4 mock during build step 1 |

## Sources

- `app/routes/v3/org-single-view-poc.js` — isolated POC pattern, signal engine (`buildSignals`), compare/PRN builders, deep-link builder, session plumbing (read in full)
- `app/routes/v3/allocation.js` — m3 allocation model, personas (`applyPersonaForJourney`), team-config usage, deliberate-duplication precedent (read in full + lines 1141–1740)
- `app/lib/coc-utils.js` — reusable pure functions: `getObligationStatus`, `isAutoAcceptCandidate`, `getMaterialBreakdown`, `getObligationPercent`, `needsAttention` (read in full)
- `app/data/org-single-view-poc.json` — isolated-mock discipline and shape to mirror (read in full)
- `app/routes/v3/index.js` — single-line module registration pattern and default `currentUser`
- `app/routes/v3/auto-accept-coc.js` — isolated session-key namespacing precedent for auto-approval
- `app/routes/v3/manage-registration-allocation.js`, `manage-packaging-data-allocation.js` — `mr3-*` / `pd3-*` per-process session-key prefixes (the bags NOT to share)
- `app/data/team-config.json` — `compliance-schemes` team = 1 team-lead + 10 caseworkers (the two roles)
- `app/data/certificates.json`, `app/data/submissions.json` — cross-process data shapes
- `app/views/layouts/v3.njk`, `app/views/v3/org-single-view-poc/index.njk`, `app/views/caseworking-patterns/*` — layout + chrome reuse
- `.planning/PROJECT.md` — v4.0 milestone goal, roles, isolation constraint, out-of-scope (manual priority)
- `CLAUDE.md` — routes-vs-templates separation, version-prefix redirects, `_unchecked` sentinel, snapshot panel rule, MoJ single-`data-module` rule, sentence-case content

---
*Architecture research for: isolated unified-casework orchestration layer*
*Researched: 2026-06-15*
