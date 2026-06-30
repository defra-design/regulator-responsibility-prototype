# Phase 32: Allocation - Research

**Researched:** 2026-06-30
**Domain:** GOV.UK Prototype Kit — session-backed allocation actions (assign / reassign / unassign / bulk-assign) inside the isolated `cw-` casework module
**Confidence:** HIGH

## Summary

Phase 32 is **not** a new-technology phase — it is a feature extension entirely inside the existing GOV.UK Prototype Kit v13 codebase, reusing patterns the project has already shipped twice (CoC `allocation/admin-user/` multi-select assign, and v2 case allocation). No new npm packages, no new frameworks, no external services. [VERIFIED: package.json — stack is govuk-prototype-kit 13.x, no new deps required]

The work is to wire **real assign / reassign / unassign / bulk-assign** actions onto the existing `cases.njk` filtered list, editing the `cw-caseworker-assignments` session map that Phase 31 already seeds and the dashboard workload panel already reads. The single most important reference is `app/routes/v3/allocation.js` lines ~1361–1625 (the CoC admin-user assign-to-basic-user + unassign POST handlers) and its picker view `assign-to-basic-user.njk` — the exact pattern to **copy, never import** (E2E-03 isolation). [CITED: 32-CONTEXT.md canonical_refs]

**Primary recommendation:** Extend `casework.js` with a two-step picker flow modelled line-for-line on the CoC admin-user precedent — `POST .../assign-selected` (stash selected case keys in a new `cw-assign-pending` session key, redirect to picker GET) → `GET .../assign` (render radio picker from `MOCK_CASEWORKERS`, pre-select current assignee for single reassign) → `POST .../assign` (write the `cw-caseworker-assignments` map, set a `cw-assign-flash` banner key, redirect to `cases`). One picker page serves single and batch. The single critical divergence from the CoC precedent: **this module keys allocation by `case.key` (`<process>-<orgId>-<period>`), not by `orgId`** — every checkbox value, query param, and map write must use `case.key`.

## User Constraints (from CONTEXT.md)

### Locked Decisions

**Single-assign entry and flow**
- **D-01:** The 'Assign' (or 'Change') action link lives **in the action column of each case row in `cases.njk`** — team lead stays in context and can assign multiple cases in sequence without returning to the dashboard.
- **D-02:** Clicking 'Assign'/'Change' opens a **dedicated caseworker picker page** with GOV.UK radio buttons per mock caseworker — mirrors the CoC allocation/admin-user pattern (copy, don't import). The page is shared by both single and batch paths (D-05).
- **D-03:** After a successful assign POST, **redirect back to `cases.njk`** with a session-flashed success notification banner — no confirmation page. The updated assignee shows immediately in the row.

**Batch-assign pattern**
- **D-04:** `cases.njk` gains a **MoJ multi-select checkbox column** so the team lead can select multiple cases; a 'Assign selected' toolbar appears when items are checked — mirrors the CoC allocation admin-user multi-select precedent.
- **D-05:** 'Assign selected' routes to the **same caseworker picker page** as single-assign; the chosen caseworker is applied to all selected cases at once. One picker page serves both paths.

**Reassign and unassign**
- **D-06:** The picker page **pre-selects the current caseworker** when a case is already assigned (reassign path). An **'Unassign'** radio option at the bottom handles removal — one page handles assign, reassign, and unassign.
- **D-07:** The action link label in the cases list row is **'Assign' when the case is unassigned** and **'Change' when it already has an assignee** — GOV.UK 'change' pattern language signals that an existing value is being edited.

**Post-assign feedback**
- **D-08:** Assignment confirmation is a **success notification banner on return to `cases.njk`** — not a full confirmation page. Keeps the workflow fast for the team lead who may be assigning many cases in sequence.
- **D-09:** The banner is **specific**: it names who was assigned or unassigned (e.g. '[Case] assigned to [Caseworker name]', '[Case] unassigned'). Content is session-flashed and cleared after one render.

### Claude's Discretion
- **Exact route paths and view filenames** for the picker page — suggest `/caseworking/casework/assign` (GET for picker, POST to commit) within the existing `casework.js` route file, consistent with the established path pattern.
- **Session key for the pending selection and flash banner** — suggest extending `SESSION_KEYS` in `casework.js` with `ASSIGN_PENDING` (the case key(s) being assigned) and `ASSIGN_FLASH` (the banner message); both cleared after use.
- **MoJ multi-select module wiring** — one `<div data-module="moj-multi-select">` wrapper around the checkbox table, separate from any sortable table wrapper (CLAUDE.md one-module-per-data-module rule).
- **Picker page caseworker list** — use `MOCK_CASEWORKERS` constant from `casework.js` (already defined); pass it to the template; no new data structure needed.
- **Exact notification banner copy** — leave to the content designer; structure is: action verb + case identifier + caseworker name or 'unassigned'.

### Deferred Ideas (OUT OF SCOPE)
- **Full caseworker work queue (Phase 33)** — `cases.njk` is a lightweight filtered list; the full queue with my-work vs pool split, filter/sort, empty + just-actioned states, and priority ordering comes in Phase 33.
- **Auto-approval log, spot-check, reversal (Phase 34)** — dashboard shows the auto-approved count; the log and spot-check come later.
- **End-to-end wiring (Phase 35)** — verifying the full journey and that existing tools are untouched.
- Real auth or caseworker accounts; auto-approval actions; changes to CoC main, CoC allocation, or per-process allocation tools (E2E-03).

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ALLOC-01 | Team lead can assign a flagged case to a caseworker | Picker GET/POST flow (CoC admin-user precedent, `allocation.js` ~1375–1489); writes `cw-caseworker-assignments[caseKey] = { caseworkerId, caseworkerName }`; flash banner on redirect |
| ALLOC-02 | Team lead can reassign or unassign a case | Same picker page pre-selects current assignee (`assigneeNameFor` lookup → match `MOCK_CASEWORKERS` id); 'Unassign' radio option deletes the map entry (`delete allocations[caseKey]`), mirrors `allocation.js` ~1591–1625 |
| ALLOC-03 | Allocation state shown separately from review status | Already enforced in `cases.njk` — assignee is its own column, severity tag its own column (Phase 31 D-02). Phase 32 must not merge them; the new 'Assign'/'Change' link sits in the existing Action column, the assignee text stays in the 'Assigned to' column |
| ALLOC-04 | Team lead can assign a batch of flagged cases at once | MoJ multi-select checkbox column + 'Assign selected' button; POST stashes selected `case.key`s in `cw-assign-pending` → picker GET → one caseworker applied to all (CoC precedent `allocation.js` ~1375–1399) |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Selecting cases + clicking Assign/Change | Browser (form + MoJ multi-select JS) | — | Pure client interaction; checkbox state + select-all toggle handled by `moj-multi-select` module |
| Validating selection, writing the assignment map, deriving flash text | Backend route (`casework.js`) | — | CLAUDE.md hard rule: routes own all data/logic/redirects; never build HTML in routes |
| Rendering picker radios, the cases table, the banner | Template (Nunjucks `.njk`) | — | CLAUDE.md hard rule: templates own all HTML/presentation |
| Persisting assignment state across requests | Session store (`req.session.data['cw-...']`) | — | Prototype Kit session is the only persistence layer; `cw-` prefix is the isolation boundary |
| Reflecting updated workload on the dashboard | Backend builder (`getDashboardData`) | — | Already re-reads the session map on each load — no change needed (CONTEXT canonical_refs) |

**Note:** every tier here lives inside the single `cw-` module. There is no real API, database, or auth tier — this is a session-backed design prototype for user research (mocked analysis per REQUIREMENTS v4.0). [CITED: REQUIREMENTS.md line 8]

## Standard Stack

No new packages. The phase uses only what is already installed and already in use across the casework module. [VERIFIED: package.json + existing casework.js/cases.njk]

### Core (already present)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| govuk-prototype-kit | 13.18.1 | App framework, session data, auto-served GET pages | Project framework (CLAUDE.md) |
| govuk-frontend | 5.13.0 | `govukRadios`, `govukNotificationBanner`, `govukButton`, `govukTable`, `govukErrorSummary` macros | Project design system; macros globally available, no imports |
| @ministryofjustice/frontend (MoJ) | v8 | `moj-multi-select` module (checkbox select-all + selection state) | The established multi-select pattern for batch actions in this repo |
| nunjucks | (bundled) | `.njk` templating | Project templating |

### Supporting (already present)
| Asset | Location | Purpose | When to Use |
|-------|----------|---------|-------------|
| `MOCK_CASEWORKERS` | `casework.js` (3 caseworkers: Sarah Sheridan / James Okafor / Priya Nair) | Radio items on the picker page | Pass straight to the picker template; no new data structure (CONTEXT discretion) |
| `assigneeNameFor(assignments, key)` | `casework.js` | Look up current assignee name by case key | Re-use for pre-selection logic on reassign (D-06) |
| `seedCaseworkerAssignments(req)` | `casework.js` | Idempotent seed of the `cw-caseworker-assignments` map | Call at the top of every new route handler before reading the map |
| `numComma` filter | `app/filters.js` | Thousands separators | Any numeric count display |

**Installation:** None. `npm run dev` runs the existing kit. [VERIFIED: package.json scripts]

## Package Legitimacy Audit

Not applicable — Phase 32 installs **zero** new packages. All capabilities are delivered by packages already in `package.json` and already imported by the running prototype. No registry lookups, slopcheck, or postinstall review required for this phase. [VERIFIED: no `npm install` in scope; CONTEXT lists no new dependencies]

## Architecture Patterns

### System Architecture Diagram

```
                       ┌─────────────────────────────────────────────┐
  Team lead browser    │  cases.njk  (filtered case list)             │
  ───────────────────► │  • per-row "Assign"/"Change" link  (D-01/07) │
                       │  • checkbox column + "Assign selected" button │
                       │    wrapped in ONE <form> + one                │
                       │    <div data-module="moj-multi-select">  (D-04)│
                       └───────┬───────────────────────┬───────────────┘
            single path        │                       │   batch path
   GET /casework/assign?case=K │                       │ POST /casework/assign-selected
                               │                       │   body: selected[] = case.keys
                               ▼                       ▼
                     ┌──────────────────────────────────────────────┐
                     │ casework.js route handlers                    │
                     │ • strip _unchecked sentinel from selected[]   │
                     │ • stash case keys → cw-assign-pending          │
                     │ • redirect (version-prefixed) to picker GET    │
                     └───────────────────────┬──────────────────────┘
                                              ▼
                     ┌──────────────────────────────────────────────┐
                     │ GET /casework/assign  → render assign.njk      │
                     │ • radios from MOCK_CASEWORKERS                  │
                     │ • pre-select current assignee if 1 case & set  │
                     │   (D-06); "Unassign" radio at the bottom       │
                     └───────────────────────┬──────────────────────┘
                                              │ POST /casework/assign
                                              ▼
                     ┌──────────────────────────────────────────────┐
                     │ POST handler                                   │
                     │ • value == "unassign" → delete map[key]         │
                     │ • else map[key] = {caseworkerId,caseworkerName}│
                     │ • set cw-assign-flash banner (D-09)            │
                     │ • clear cw-assign-pending                      │
                     │ • redirect to /v3/.../cases  (D-03)            │
                     └───────────────────────┬──────────────────────┘
                                              ▼
                     cases.njk renders banner (read → display → clear),
                     updated assignee already visible in its column.
                     Dashboard workload-panel.njk reflects the map on
                     next load — NO change needed there.
```

### Recommended Route Structure (in existing `casework.js`)
```
GET  /caseworking/casework/cases            # existing — extend the view only
GET  /caseworking/casework/assign           # NEW picker (reads cw-assign-pending)
POST /caseworking/casework/assign           # NEW commit (assign OR unassign)
POST /caseworking/casework/assign-selected  # NEW batch entry (stash keys → redirect to picker GET)
```
Single-assign needs no separate POST: the row link is a GET to `/assign?case=<key>` whose handler sets `cw-assign-pending = [key]` then renders the picker. Both single and batch converge on `cw-assign-pending` (an array), so the picker GET and commit POST are identical for both paths. [VERIFIED: mirrors allocation.js PENDING_ASSIGN_KEY two-step flow, lines 1373–1489]

### Pattern 1: Two-step stash-then-pick (copy from CoC admin-user)
**What:** POST stashes the in-flight selection in a session key; a redirect lands on a GET that renders the picker from the stash; the final POST commits and clears.
**When to use:** Any batch action where the picker must survive a refresh and the POST must stay render-free (CLAUDE.md routes-vs-templates).
**Example:**
```javascript
// Source: app/routes/v3/allocation.js lines 1375–1399, 1440–1489 (adapt orgId → case.key)
// SESSION_KEYS additions in casework.js (CONTEXT discretion: ASSIGN_PENDING / ASSIGN_FLASH):
//   ASSIGN_PENDING: 'cw-assign-pending'
//   ASSIGN_FLASH:   'cw-assign-flash'

// Batch entry
router.post('/caseworking/casework/assign-selected', function (req, res) {
  var selected = req.body['selected-cases']
  if (!selected) selected = []
  if (!Array.isArray(selected)) selected = [selected]
  selected = selected.filter(function (v) { return v && v !== '_unchecked' }) // CLAUDE.md hard rule
  var listUrl = '/' + version + '/caseworking/casework/cases'
  if (selected.length === 0) {
    req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { problem: 'empty' }
    return res.redirect(listUrl)
  }
  req.session.data[SESSION_KEYS.ASSIGN_PENDING] = selected
  res.redirect('/' + version + '/caseworking/casework/assign') // version-prefixed (CLAUDE.md)
})

// Single entry — a plain GET link from the row, converges on the same stash
router.get('/caseworking/casework/assign', function (req, res) {
  applyPersonaForJourney(req, 'team-lead')
  seedCaseworkerAssignments(req)
  if (req.query.case) req.session.data[SESSION_KEYS.ASSIGN_PENDING] = [req.query.case]
  var pending = req.session.data[SESSION_KEYS.ASSIGN_PENDING]
  if (!pending || pending.length === 0) {
    return res.redirect('/' + version + '/caseworking/casework/cases')
  }
  res.render(version + '/caseworking/casework/assign', buildPickerLocals(req, pending))
})
```

### Pattern 2: Commit handler — assign OR unassign on one POST (D-06)
```javascript
// Source: synthesised from allocation.js assign (1449–1489) + unassign (1591–1625)
router.post('/caseworking/casework/assign', function (req, res) {
  var pending = req.session.data[SESSION_KEYS.ASSIGN_PENDING] || []
  var choice = req.body['assign-to']            // a caseworker id, OR 'unassign'
  var listUrl = '/' + version + '/caseworking/casework/cases'
  if (pending.length === 0) return res.redirect(listUrl)

  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] || {}

  if (choice === 'unassign') {
    pending.forEach(function (key) { delete assignments[key] })
    req.session.data[SESSION_KEYS.ASSIGN_FLASH] = { type: 'unassign', count: pending.length }
  } else {
    var cw = MOCK_CASEWORKERS.filter(function (m) { return m.id === choice })[0]
    if (!cw) {                                   // missing/invalid → re-render with inline error
      var locals = buildPickerLocals(req, pending)
      locals.errors = { summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
                        assignTo: { text: 'Select a caseworker' } }
      return res.render(version + '/caseworking/casework/assign', locals)
    }
    pending.forEach(function (key) {
      assignments[key] = { caseworkerId: cw.id, caseworkerName: cw.name }
    })
    req.session.data[SESSION_KEYS.ASSIGN_FLASH] = { type: 'assign', count: pending.length, caseworkerName: cw.name }
  }
  req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] = assignments
  delete req.session.data[SESSION_KEYS.ASSIGN_PENDING]
  res.redirect(listUrl)
})
```

### Pattern 3: Flash banner — read → display → clear
The cases route reads and **immediately deletes** the flash key, then passes it to the template, which renders a `govukNotificationBanner`.
```javascript
// In getCasesData(req) or the cases route — mirrors allocation.js lines 1280–1283
var flash = req.session.data[SESSION_KEYS.ASSIGN_FLASH]
delete req.session.data[SESSION_KEYS.ASSIGN_FLASH]
// ... return { ..., successBanner: flash }
```
```nunjucks
{# In cases.njk — mirrors team-lead-list-body.njk lines 24–46.
   Copy value structure verbatim; leave the exact wording to the content designer
   (CONTEXT discretion). Use bracketed placeholders until then (CLAUDE.md). #}
{% if successBanner %}
  {% if successBanner.type == 'assign' %}
    {{ govukNotificationBanner({ type: "success",
       text: "[" + successBanner.count + " case(s) assigned to " + successBanner.caseworkerName + "]" }) }}
  {% elif successBanner.type == 'unassign' %}
    {{ govukNotificationBanner({ type: "success",
       text: "[" + successBanner.count + " case(s) unassigned]" }) }}
  {% endif %}
{% endif %}
```

### Pattern 4: Picker radios with pre-selection + 'Unassign' option (D-06)
```javascript
// buildPickerLocals(req, pending) — derive checked id for single reassign
function buildPickerLocals (req, pending) {
  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] || {}
  var currentId = null
  if (pending.length === 1 && assignments[pending[0]]) {
    currentId = assignments[pending[0]].caseworkerId   // pre-select on single reassign
  }
  return {
    caseworkers: MOCK_CASEWORKERS,
    pendingCount: pending.length,
    currentCaseworkerId: currentId,
    isReassign: !!currentId,
    cancelHref: '/' + version + '/caseworking/casework/cases',
    version: version,
    activeNav: 'cases'
  }
}
```
```nunjucks
{# assign.njk — mirrors assign-to-basic-user.njk lines 41–101. All copy bracketed. #}
{% set radioItems = [] %}
{% for cw in caseworkers %}
  {% set radioItems = (radioItems.push({
    value: cw.id, text: cw.name, checked: (cw.id == currentCaseworkerId)
  }), radioItems) %}
{% endfor %}
{% if isReassign %}
  {% set radioItems = (radioItems.push({ divider: "or" }), radioItems) %}
  {% set radioItems = (radioItems.push({ value: "unassign", text: "[Unassign]" }), radioItems) %}
{% endif %}
{{ govukRadios({ name: "assign-to", fieldset: { legend: {
     text: "[Who should this work be assigned to?]", isPageHeading: true,
     classes: "govuk-fieldset__legend--l" } },
   errorMessage: errors.assignTo if errors, items: radioItems }) }}
```

### Anti-Patterns to Avoid
- **Keying the assignment map by `orgId`** (the CoC precedent's key) — this module keys by `case.key` (`<process>-<orgId>-<period>`). One org can have flagged cases across multiple processes; using `orgId` would collide them. [VERIFIED: casework-engine.js line 358 + seedCaseworkerAssignments in casework.js keys by `c.key`]
- **Building checkbox/banner HTML in the route file** — CLAUDE.md hard rule; pass data objects only.
- **`govukTabs` with HTML labels / a single `data-module` shared by two MoJ modules** — not relevant here (cases.njk has no tabs and no sortable table), but if a sortable table is ever added, the multi-select wrapper must be a separate `data-module` div (CLAUDE.md).
- **Inventing banner / link copy** — leave wording to the content designer; use bracketed placeholders (CLAUDE.md placeholder rule).
- **`res.redirect('/...')` without the version prefix** — drops the mount prefix (CLAUDE.md hard rule).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Caseworker picker UI | Custom radio HTML | `govukRadios` macro with `items[]` + `checked` | Accessible, error-summary-linked, matches `assign-to-basic-user.njk` |
| Success message | Custom `<div>` alert | `govukNotificationBanner({ type: "success" })` | Project notification standard (CLAUDE-REFERENCE.md line 610) |
| Batch checkbox select-all + selection | Custom checkbox JS | `<div data-module="moj-multi-select">` wrapper | MoJ module auto-inits via govuk-frontend `createAll`; already used in CoC allocation |
| Error when nothing selected | Silent no-op | `govukErrorSummary` + `cw-assign-error` flash | Matches CoC `ASSIGN_ERROR` pattern (allocation.js 1383–1386) |
| Multi-step state across redirect | URL-encoding many keys | A session key (`cw-assign-pending`) | Survives refresh, keeps POST render-free (allocation.js PENDING_ASSIGN_KEY) |

**Key insight:** Both reusable building blocks (the picker flow and the multi-select table) already exist, fully worked-out, in the CoC `allocation/admin-user/` family. The phase's risk is not "how do I build this" but "copy it faithfully while (a) re-keying orgId → case.key and (b) keeping every reference `cw-` namespaced so isolation (E2E-03) holds."

## Runtime State Inventory

> This is a feature-extension phase that adds session keys, not a rename — but it edits a session map shared with Phase 31, so the state surface is worth stating explicitly.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | None — no database. The only persisted state is the in-memory/cookie `req.session.data['cw-caseworker-assignments']` map seeded by Phase 31. [VERIFIED: casework.js seedCaseworkerAssignments] | Code edit only — read/write the same map; no migration |
| Live service config | None — no external service. | None |
| OS-registered state | None. | None |
| Secrets/env vars | None — no auth, no API keys (mock prototype, REQUIREMENTS v4.0). | None |
| Build artifacts | None — no compile step; Nunjucks rendered at request time, Sass compiled by the kit's dev server. | None |
| New session keys | Adding `cw-assign-pending` and `cw-assign-flash` (CONTEXT discretion `ASSIGN_PENDING` / `ASSIGN_FLASH`); optionally `cw-assign-error`. All MUST carry the `cw-` prefix (the isolation boundary) and be declared in the `SESSION_KEYS` object — the single source of truth. [VERIFIED: casework.js lines 28–33] | Add to `SESSION_KEYS`; clear after one render |
| Shared session map | `cw-caseworker-assignments` is read by Phase 31's `getDashboardData()` (workload panel) — Phase 32 writes to it. | No change to the dashboard/panel; updated map flows through on next load (CONTEXT canonical_refs) |

**The canonical check:** after an assign/unassign POST, the only state that changed is one session map plus a one-shot flash key. The dashboard, workload panel, and engine all re-derive from that map on their next request, so no other code path needs touching.

## Common Pitfalls

### Pitfall 1: Keying by orgId instead of case.key
**What goes wrong:** Copy the CoC handler verbatim and it keys allocations by `orgId`; two flagged cases for the same org (e.g. packaging + registration) overwrite each other.
**Why it happens:** The CoC precedent operates on certificates (one per org); the casework module operates on cases (`<process>-<orgId>-<period>`).
**How to avoid:** Use `case.key` everywhere — checkbox `value`, the `?case=` query param, and every `assignments[...]` write/delete. The seed already keys by `c.key`. [VERIFIED: casework.js lines 100, 107; casework-engine.js line 358]
**Warning signs:** Assigning a registration case changes the assignee shown on the same org's packaging case.

### Pitfall 2: The `_unchecked` sentinel
**What goes wrong:** Prototype Kit's `auto-store-data.js` appends a hidden `_unchecked` value to every checkbox group on POST; un-filtered, the batch handler counts a phantom selection and "assigns" nothing meaningful.
**How to avoid:** `selected = (Array.isArray(s) ? s : [s].filter(Boolean)).filter(v => v && v !== '_unchecked')` — exactly as the CoC handler does (allocation.js line 1379). [VERIFIED: CLAUDE.md hard rule + allocation.js]
**Warning signs:** "1 case assigned" banner when zero rows were checked.

### Pitfall 3: Multi-select needs a `<form>` + wrapper around the table — `govukTable` alone won't do it
**What goes wrong:** `cases.njk` currently renders a complete `<table>` via the `govukTable` macro with `.push()`-built rows. The macro emits a self-contained table — it has no hook for a wrapping form, a `data-module` div, or a select-all header checkbox.
**How to avoid:** Two viable approaches — (a) wrap the `govukTable` output in `<form method="post" action=".../assign-selected">` and a `<div data-module="moj-multi-select">`, injecting the per-row checkbox via a cell's `{ html: ... }` and the select-all via a head cell's `{ html: ... }`; or (b) follow the CoC precedent and hand-build the `<table>` (the `renderRowsTable` macro in `submissions-tabs--allocation.njk` does exactly this because of the same constraint). Approach (a) is the smaller diff and keeps the existing row-building; recommend it unless the select-all proves unreliable, in which case fall back to (b). [VERIFIED: cases.njk lines 64–96 use govukTable; submissions-tabs--allocation.njk hand-builds for this reason]
**Warning signs:** Checkboxes render but `moj-multi-select` never attaches (no select-all, no count) — usually because the `data-module` div is missing or the table is also tagged `moj-sortable-table` (one module per `data-module`, CLAUDE.md).

### Pitfall 4: Forgetting to clear the flash / pending keys
**What goes wrong:** The banner re-appears on every subsequent `cases` load, or a stale `cw-assign-pending` makes the picker show the wrong cases.
**How to avoid:** Read-then-`delete` the flash key in the cases route before render (allocation.js 1280–1283); `delete cw-assign-pending` in the commit POST after writing the map.
**Warning signs:** Banner sticks across navigation; picker opens with cases the user didn't select.

### Pitfall 5: Quietly changing existing `cases.njk` copy
**What goes wrong:** While adding columns/links you "tidy" the bracketed placeholder headers or the `[Open]` link text.
**How to avoid:** CLAUDE.md hard rule — never change existing copy without explicit permission. Carry every existing string verbatim; for new elements use bracketed placeholders (`[Assign]`, `[Change]`, `[Assign selected]`) and let the content designer fill them.

### Pitfall 6: Pre-selecting on a batch with mixed assignees
**What goes wrong:** D-06 says pre-select the current caseworker — but a batch of cases may have different (or no) current assignees, so there is no single value to pre-select.
**How to avoid:** Only pre-select when `pending.length === 1` and that case is currently assigned; for batches, render all radios unchecked and omit the 'Unassign' option (or show it only when every selected case is currently assigned). [Derived from D-06 single-reassign intent]

## Code Examples

The four patterns above (stash-then-pick, assign/unassign commit, flash banner, picker radios) are the verified, copy-ready examples. Their sources:
- `app/routes/v3/allocation.js` lines **1375–1399** (batch stash), **1440–1447** (picker GET), **1449–1489** (assign confirm), **1591–1625** (unassign), **1280–1283** (flash read+clear). [VERIFIED: read in session]
- `app/views/v3/certificates-of-compliance/allocation/admin-user/assign-to-basic-user.njk` lines **41–101** (radio picker page structure). [VERIFIED: read in session]
- `app/views/v3/certificates-of-compliance/allocation/includes/team-lead-list-body.njk` lines **24–76** (success banner + error summary rendering by type). [VERIFIED: read in session]
- `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk` lines **61–135** (MoJ multi-select wrapper + checkbox column structure, one-module-per-data-module). [VERIFIED: read in session]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| v2 case allocation (auto-distribute + assign) | v3 CoC admin-user multi-select picker | v3.0 (2026-05) | The CoC pattern is the current, refined precedent — mirror it, not the older v2 code |
| `mvp/` folder name | `main/` (renamed) | May 2026 | Use `main/` paths if referencing CoC main; not directly relevant here |

**Deprecated/outdated:**
- The pre-existing `allocation/assign.njk` MoJ multi-select pattern is **broken** (two modules sharing one `data-module`) — CLAUDE.md explicitly says do not copy it. Use `submissions-tabs--allocation.njk` as the working reference instead.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Single-assign can be a plain GET link (`/assign?case=<key>`) that sets `cw-assign-pending`, converging with the batch path on one picker | Architecture Patterns / Pattern 1 | Low — if the team prefers a POST for the single path, the picker locals builder is unchanged; only the row link element differs |
| A2 | Wrapping the existing `govukTable` in a form + `moj-multi-select` div (approach a) is sufficient and the select-all attaches reliably | Pitfall 3 | Medium — if MoJ's select-all proves flaky over govukTable's markup, fall back to a hand-built table (approach b, the CoC precedent). Both are documented |
| A3 | `MOCK_CASEWORKERS` (3 caseworkers) is the complete roster for the picker; no "all nations" filtering needed | Standard Stack | Low — casework module is single-nation EA (PERSONAS team-lead = Environment Agency); within-nation allocation rule from CoC does not add a filter here |
| A4 | Pre-selection + 'Unassign' option only apply to single-case reassign; batches render unchecked with no unassign | Pitfall 6 | Low — derived from D-06's single-reassign wording; confirm with designer if batch-unassign is wanted (CoC supports bulk unassign, so it is feasible if requested) |
| A5 | Banner/link/error wording left as bracketed placeholders for the content designer | throughout | None — explicitly CONTEXT discretion + CLAUDE.md placeholder rule |

## Open Questions

1. **Batch unassign — in or out?**
   - What we know: CONTEXT scopes 'Unassign' via the picker's radio option (single-case reassign path, D-06). The CoC precedent also supports a separate bulk 'Unassign cases' button.
   - What's unclear: whether the team lead should be able to multi-select and unassign a batch in one go.
   - Recommendation: build single + bulk **assign** (ALLOC-04) and single **unassign** (ALLOC-02) as specified; treat bulk-unassign as a fast follow only if the designer asks — the handler already supports an array, so it is a small toolbar-button addition.

2. **'Assign selected' toolbar — always visible or JS show-on-select?**
   - What we know: D-04 says the toolbar "appears when items are checked"; the CoC precedent renders the action button **always visible** above the table.
   - What's unclear: whether show/hide-on-selection is required or a nice-to-have.
   - Recommendation: render the button always-visible (matches the working precedent, no extra JS); add show/hide later if the designer wants it. Flag to discuss-phase if D-04 is read strictly.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js / GOV.UK Prototype Kit | Running the app | ✓ | kit 13.18.1 | — |
| govuk-frontend macros | Radios, banner, table | ✓ | 5.13.0 | — |
| MoJ Frontend `moj-multi-select` | Batch select | ✓ (already used in CoC allocation) | v8 | Hand-built checkbox + plain submit if module unavailable |

No missing dependencies. No external tools, services, or new installs in scope. [VERIFIED: package.json + existing CoC multi-select usage]

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json` — section included. [VERIFIED: config.json]

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 30.2.0 (`testEnvironment: 'node'`) [VERIFIED: package.json, jest.config.js] |
| Config file | `jest.config.js` — `roots: ['<rootDir>/tests']`, `testMatch: ['**/*.test.js']` |
| Quick run command | `npx jest tests/lib/casework-allocation.test.js` (the new file) |
| Full suite command | `npm test` |

**Critical gap:** `casework.js` currently exports **only** `registerCaseworkRoutes` — the assignment logic is not extractable as-is. The existing test style (e.g. `tests/routes/dashboard.test.js` imports a pure `groupTasks` function) requires pure functions to be exported. [VERIFIED: casework.js line 361 exports + dashboard.test.js line 1 import pattern]

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ALLOC-01 | Assigning a case writes `{caseworkerId,caseworkerName}` under `case.key` | unit | `npx jest -t "assigns a case to a caseworker"` | ❌ Wave 0 |
| ALLOC-02 | Reassign overwrites the entry; unassign deletes the key | unit | `npx jest -t "reassign|unassign"` | ❌ Wave 0 |
| ALLOC-03 | Assignee data stays separate from severity/review fields in the row shape | unit | `npx jest -t "assignee separate from status"` | ❌ Wave 0 |
| ALLOC-04 | Batch assign applies one caseworker to all pending keys; `_unchecked` filtered | unit | `npx jest -t "batch assign"` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx jest tests/lib/casework-allocation.test.js`
- **Per wave merge:** `npm test`
- **Phase gate:** full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] Extract the assignment mutators into pure, exported functions in `casework.js` (or a small `lib/casework-allocation.js`) so Jest can import them without booting Express — e.g. `applyAssignment(assignments, keys, caseworker)`, `applyUnassign(assignments, keys)`, `pickerLocalsFor(assignments, pending)`. Then the route handlers call these. This mirrors how `dashboard.test.js` tests `groupTasks`.
- [ ] `tests/lib/casework-allocation.test.js` — covers ALLOC-01..04 against the extracted functions (no session/HTTP needed).
- [ ] No new framework install — Jest is already configured.

*Manual-only checks (no automated coverage): the MoJ multi-select select-all behaviour, the notification banner render, and the 'Assign'/'Change' label toggle are DOM/visual — verify via the design-reviewer agent and a manual click-through, not Jest.*

## Security Domain

> `security_enforcement` is not set in config → treated as enabled. This is a **mock, no-auth design prototype** (REQUIREMENTS v4.0: "Real analysis / auto-approval logic — out of scope"; no real auth in scope per CONTEXT). The applicable surface is narrow but not zero.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No real auth — personas are session stubs (mock prototype) |
| V3 Session Management | partial | Prototype Kit cookie session; `cw-` keys only — no sensitive data stored |
| V4 Access Control | no | No real RBAC; persona is decorative for research |
| V5 Input Validation | **yes** | Validate `assign-to` against `MOCK_CASEWORKERS` ids (reject unknown); validate `case.key`s against the engine's known cases before writing the map; strict-equality filtering only, no eval/file access (the existing `getCasesData` filter already follows this) |
| V6 Cryptography | no | None — no secrets, no crypto |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unvalidated `assign-to` id written to the map | Tampering | Whitelist against `MOCK_CASEWORKERS` (Pattern 2 already does — invalid → inline error, no write) |
| Arbitrary `?case=` / `selected[]` keys injected | Tampering | Match incoming keys against `engine.buildAllCases()` keys before mutating; ignore unknowns (mirrors the strict-equality filter in `getCasesData`) |
| Reflected HTML in banner via case/caseworker name | XSS | Names come from the fixed `MOCK_CASEWORKERS` constant, not user input; use `text:` (auto-escaped) not `html:` in `govukNotificationBanner` |

Because all identifiers are server-controlled constants and there is no real data or auth, the residual risk is minimal — the one control worth enforcing is **whitelist validation of `assign-to` and incoming case keys** so a hand-crafted POST can't write garbage into the session map.

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/casework.js` — SESSION_KEYS, MOCK_CASEWORKERS, assigneeNameFor, seedCaseworkerAssignments, getDashboardData, getCasesData, registerCaseworkRoutes (read in full)
- `app/routes/v3/allocation.js` lines 1280–1283, 1361–1659 — the assign/unassign/assign-count POST handlers + flash pattern (read)
- `app/views/v3/caseworking/casework/cases.njk` — current case-list view to extend (read in full)
- `app/views/v3/caseworking/casework/includes/workload-panel.njk`, `casework-shell.njk` — shared includes (read in full)
- `app/views/v3/certificates-of-compliance/allocation/admin-user/assign-to-basic-user.njk` — picker view precedent (read in full)
- `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk` + `team-lead-list-body.njk` — multi-select + banner precedents (read)
- `app/lib/casework-engine.js` line 358 — case.key format `<process>-<orgId>-<period>` (verified via grep)
- `package.json`, `jest.config.js`, `tests/routes/dashboard.test.js` — test framework + style (read)
- `CLAUDE.md`, `CLAUDE-REFERENCE.md` (notification section) — project hard rules (read)
- `.planning/phases/32-allocation/32-CONTEXT.md`, `REQUIREMENTS.md`, `STATE.md`, `PROJECT.md` (read)

### Secondary (MEDIUM confidence)
- None — all findings sourced from in-repo verified code.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new packages; everything verified in package.json + live code
- Architecture: HIGH — patterns lifted from two shipped precedents in the same repo, read in full
- Pitfalls: HIGH — each grounded in a CLAUDE.md hard rule or a verified code line (case.key vs orgId, `_unchecked`, govukTable+multi-select, flash clearing)
- Validation: MEDIUM — Jest is configured and the style is clear, but the assignment logic must first be extracted into exported pure functions (Wave 0 gap)

**Research date:** 2026-06-30
**Valid until:** 2026-07-30 (stable — internal-codebase patterns, no fast-moving external deps)
