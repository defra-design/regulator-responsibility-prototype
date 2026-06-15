# Phase 29: Scaffold and isolation - Pattern Map

**Mapped:** 2026-06-15
**Files analyzed:** 7 (4 new, 3 modified)
**Analogs found:** 7 / 7

> No RESEARCH.md for this phase — CONTEXT.md pinned the analogs directly. All line
> references below were verified against the live files. Where CONTEXT.md gave an
> approximate line, the corrected line is noted.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `app/routes/v3/casework.js` (NEW) | route module | request-response | `app/routes/v3/allocation.js` + `app/routes/v3/main-coc.js` | exact (persona) + role-match (structure) |
| `app/views/v3/casework/*.njk` (NEW) | view (persona stub) | request-response | `app/views/v3/certificates-of-compliance/main/accept-certificate.njk` | role-match (bare template shell) |
| `app/routes/v3/casework-session-keys.js` or inline `SESSION_KEYS` (NEW) | config / constants | n/a | `SESSION_KEYS` block in `allocation.js:22-36` and `main-coc.js:37-46` | exact |
| `app/assets/sass/_v3-casework.scss` (NEW, optional) | config (SCSS partial) | n/a | `app/assets/sass/_v3.scss` (scoped `.v3 { }` wrapper) | exact |
| `app/routes/v3/index.js` (MODIFIED) | route registration | n/a | the `registerXxxRoutes` import + call convention in this same file | exact (self) |
| `app/views/index.njk` (MODIFIED) | view (index card) | n/a | the Iteration 2 allocation card, `index.njk:200-259` | role-match |
| `app/assets/sass/application.scss` (MODIFIED) | config (import) | n/a | the `@import "v3.scss";` line, `application.scss:11` | exact |

---

## Pattern Assignments

### `app/routes/v3/casework.js` (route module, request-response) — NEW

Two analogs combine here. **Persona machinery** is copied verbatim from `allocation.js`.
**File skeleton** (header comment, `var version = 'v3'`, `SESSION_KEYS` block, a
`registerXxxRoutes(router)` wrapper, `module.exports`) follows `main-coc.js` / `allocation.js`.

**File header + version + module export shape** (mirror `main-coc.js:1-23` and `:tail`):
```javascript
// ============================================
// V3 CASEWORK ROUTES — scaffold (Phase 29)
// ============================================
// Fourth isolated v3 module. Renders empty persona stubs; no feature UI.
// Reads/writes ONLY cw-* session keys. Never imports from CoC main, CoC
// allocation, or the per-process allocation tools — deep-links out only.
//
// Exports: registerCaseworkRoutes
// ============================================

var version = 'v3'
// ...
module.exports = { registerCaseworkRoutes }
```
(`main-coc.js:23` declares `var version = 'v3'`; `main-coc.js` last line is
`module.exports = { registerMainCocRoutes }`; `allocation.js` last line is
`module.exports = { registerM3AllocationRoutes }`.)

**`SESSION_KEYS` constants block** — this is SC3's single source of truth.
Mirror the shape of `allocation.js:22-36` / `main-coc.js:37-46`, but seed ONLY
the `cw-` keys the scaffold needs (per D-06, grow per later phase). E2E-03 (D-08):
no `coc-`, `mvp-coc-`, `m3-`, `mr3-`, or `v2-allocations` key may appear here.
```javascript
// app/routes/v3/main-coc.js:37-46 — the exact block shape to copy
var SESSION_KEYS = {
  SORT_BY: 'mvp-coc-sort-by',
  SUCCESS_BANNER: 'mvp-coc-success-banner',
  TAB: 'mvp-coc-tab',
  // ...all values share the 'mvp-coc-' prefix — this prefix IS the isolation boundary
}
```
Casework equivalent (seed thin — e.g. just the persona key, plus a banner key if a stub needs one):
```javascript
var SESSION_KEYS = {
  PERSONA: 'cw-persona'   // exact constant names are Claude's discretion (D-06)
  // grow per later phase — Phase 30 owns the case-record keys, not Phase 29
}
```
> Note: `currentUser` itself lives under the shared session key `'currentUser'`
> (not a `cw-` key) — that is the existing v3 convention (see `index.js:84`) and
> allocation writes to it the same way. Writing `currentUser` is allowed; it is
> the casework-specific *state* that must stay under `cw-`.

**PERSONAS map — copy verbatim, reduced to two keys** (`allocation.js:992-1042`;
CONTEXT.md cited ~989, actual is **992**):
```javascript
// app/routes/v3/allocation.js:992 — string-keyed map → currentUser object
var PERSONAS = {
  'team-lead': {
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Team Lead'
    }
  },
  'caseworker': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Caseworker'
    }
  }
  // drop self-organising and allocate-by-preassigned-list — casework needs only
  // team-lead and caseworker (D-01)
}
```

**`applyPersonaForJourney(req, key)` — copy verbatim** (`allocation.js:1047-1058`;
CONTEXT.md cited ~1044, actual is **1047**). **This is the exact pattern to copy.**
```javascript
// app/routes/v3/allocation.js:1047 — sets currentUser from a persona string on route entry
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  // Compare role as well as id: two personas can share the same person id
  // ... so a stale role must be refreshed when switching journeys.
  if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
    req.session.data['currentUser'] = persona.currentUser
  }
}
```

**Route entry that applies persona then renders** (mirror `allocation.js:1075-1077`
`renderTeamLeadCerts`, simplified to a bare render — `res.render` shape from
`main-coc.js:921,935`). Per D-02/D-03: read `?view=`, default to `team-lead`:
```javascript
function registerCaseworkRoutes (router) {
  router.get('/casework', function (req, res) {
    // ?view=team-lead|caseworker (D-02). Default landing = team-lead (D-03, flippable).
    var view = req.query.view === 'caseworker' ? 'caseworker' : 'team-lead'
    applyPersonaForJourney(req, view)
    // routes-vs-templates rule (CLAUDE.md): pass raw data, no HTML in the route
    res.render(version + '/casework/' + view, { activeView: view })
  })
}
```
> `allocation.js:1076` calls `applyPersonaForJourney(req, 'team-lead')` at the
> top of the GET handler — the same "apply on entry so any direct link / bookmark
> / snapshot lands in the right persona" pattern. Casework drives the key off
> `?view=` instead of hard-coding it per route.
> `main-coc.js:935`: `res.render(version + '/certificates-of-compliance/main/certificates', data)`
> — the version-prefixed view-path render convention.

**Isolation guard (E2E-03 / D-08):** this file must `require` nothing from
`main-coc.js`, `allocation.js`, `manage-*-allocation.js`, or the CoC `main/`
views/includes. Contrast: `allocation.js:13-15` requires shared `certificates.json`,
`coc-utils`, `team-config.json` — casework Phase 29 needs **none** of these (the
data file is Phase 30, per D-07). Keep the require block empty bar core node/kit.

---

### `app/views/v3/casework/team-lead.njk` and `caseworker.njk` (view, request-response) — NEW

**Analog:** `app/views/v3/certificates-of-compliance/main/accept-certificate.njk`
(smallest, cleanest v3 view that extends the v3 layout).

Per D-04: a **bare placeholder** — `<h1>` + a bracketed `[content coming]` token
(CLAUDE.md placeholder-copy rule), reusing `layouts/v3.njk`. No shared casework
header/nav shell yet.

**Layout extend + content block shape** (`accept-certificate.njk:1,14,17-18,56-58`):
```nunjucks
{% extends "layouts/" + version + ".njk" %}

{% block pageTitle %}[Page title] - GOV.UK{% endblock %}

{% block content %}
  <div class="govuk-grid-row">
    <div class="govuk-grid-column-two-thirds">
      <h1 class="govuk-heading-l">[Casework — team lead]</h1>
      <p class="govuk-body">[content coming]</p>
    </div>
  </div>
{% endblock %}
```
> `layouts/v3.njk` is extended via `"layouts/" + version + ".njk"` and supplies the
> phase banner, before-content back link, footer, and variants modal automatically
> (`layouts/v3.njk:18-45`) — the stubs get all of that for free. Do NOT add a
> `{% block beforeContent %}` back link unless a stub needs one.
> Per CLAUDE.md: headings in sentence case; use bracketed `[...]` placeholder
> tokens, never invented copy. Caption rule: no `govuk-caption-l` naming the
> persona/regulator on a stub.

---

### `cw-` session-key constants module (config) — NEW

**Analog:** the `SESSION_KEYS` object literal in `allocation.js:22-36` and
`main-coc.js:37-46`. Both keep the prefixed keys in one block at the top of the
route file. Claude's discretion (D-06) whether this is an inline `var SESSION_KEYS`
in `casework.js` or a tiny separate module — but the established pattern is
**inline at the top of the route file** (no separate constants module exists in
`lib/` for the other isolated modules). Recommend inline to match precedent.

Whichever form: it is the **single source of truth from day one** (SC3). Every
`cw-` key the casework area ever uses must be declared here, and no foreign-prefix
key may appear. See the excerpt in the `casework.js` section above.

---

### `app/assets/sass/_v3-casework.scss` (config, SCSS partial) — NEW, optional

**Analog:** `app/assets/sass/_v3.scss:1-3` — the scoped-wrapper pattern.

Only create if the stubs need styling (D-04 stubs likely need none — defer until
a later phase if so). If created, scope under a `.casework` wrapper, mirroring how
`_v3.scss` scopes everything under `.v3 { }`:
```scss
// app/assets/sass/_v3.scss:1 — version-scoped wrapper
.v3 {
  .v3-declaration-box { /* ... */ }
  .v3-link-card { /* ... */ }
}
```
Casework equivalent:
```scss
.casework {
  // casework-only styles — kept out of the shared .v3 scope
}
```
> CLAUDE.md "SCSS — GOV.UK first": exhaust GOV.UK utility classes / mixins before
> any custom CSS. A bare stub should need zero custom SCSS.

---

### `app/routes/v3/index.js` (route registration) — MODIFIED

**Analog:** the `registerXxxRoutes` import + call convention in this same file.

One import line (group with the other `require`s, `index.js:64-80`) and one
registration call (group with the other calls, `index.js:98-112`):
```javascript
// import block (index.js:74-77 region)
const { registerMainCocRoutes } = require('./main-coc');
const { registerM3AllocationRoutes } = require('./allocation');
// ADD:
const { registerCaseworkRoutes } = require('./casework');

// registration block (index.js:107-112 region)
registerMainCocRoutes(router);
registerM3AllocationRoutes(router);
// ADD:
registerCaseworkRoutes(router);
```
> **Critical isolation note (CONTEXT canonical_refs):** `index.js:83-93` sets a
> *default* `currentUser` for any v3 request that has none. Casework must NOT rely
> on this default — like allocation, it sets `currentUser` per route via
> `applyPersonaForJourney` so `?view=` always wins. The default is only a fallback.
> SC4 / E2E-03: after adding these two lines, CoC main, CoC allocation, and the
> per-process allocation tools must all still load unchanged — the registration is
> additive, touching no existing call.

---

### `app/views/index.njk` (index card) — MODIFIED

**Analog:** the **Iteration 2 allocation card** at `index.njk:200-259`. It is the
closest precedent: a card that surfaces `team-lead` / `caseworker` persona entry
points side by side.

Per D-05: casework is a **new top-level area**, not a CoC `main/` feature folder,
so `app/lib/iterations.js`'s `featureDelta` change-flags do **NOT** apply (those
power the `{{ changeTags(...) }}` / `{{ changeFiles(...) }}` macros at
`index.njk:202,258`, fed by `routes.js:501-504`'s `cocChanges` only for the five
CoC folders). Add an explicit **manual "new" marker** by hand.

**Card + persona-links structure to mirror** (`index.njk:200-217`, simplified —
drop the `changeTags`/`changeFiles` macros, drop the multi-tab `govukTabs`, add a
manual `govuk-tag--green` "new" marker):
```nunjucks
<div class="index__card--mvp govuk-!-margin-top-4">
  <h3 class="govuk-heading-m govuk-!-margin-bottom-2">
    [Casework heading] <strong class="govuk-tag govuk-tag--green govuk-!-margin-left-2">New</strong>
  </h3>
  <p class="govuk-body govuk-!-margin-bottom-4">[Description]</p>
  <ul class="govuk-list govuk-list--spaced govuk-!-margin-bottom-0">
    <li><a href="/v3/casework?view=team-lead" class="govuk-link">Team lead</a></li>
    <li><a href="/v3/casework?view=caseworker" class="govuk-link">Caseworker</a></li>
  </ul>
</div>
```
> The manual "New" tag mirrors the existing `govuk-tag--green` "new" marker used by
> `changeTags` (`index.njk:21`) — here hand-written because no `featureDelta` feed
> exists for a top-level area. The two persona deep links mirror the allocation
> card's `<li><a ...>Team lead</a></li>` / `Caseworker` pair (`index.njk:215-216`),
> repointed to `/v3/casework?view=...` (D-02 querystring persona).
> Card placement and exact copy are Claude's discretion (use bracketed placeholders).
> Likely placement: under the CoC `{% if cocVersion %}` tab block, near the
> allocation card — confirm during planning. `index.njk` is 679 lines.

---

### `app/assets/sass/application.scss` (import) — MODIFIED, only if SCSS added

**Analog:** the `@import "v3.scss";` line at `application.scss:11`.

Add one line in the import block (`application.scss:7-15`), only if
`_v3-casework.scss` is created:
```scss
@import "v3.scss";
@import "v3-casework.scss";   // ADD — only if a partial was created
```

---

## Shared Patterns

### Persona = `currentUser` in session, applied on route entry
**Source:** `app/routes/v3/allocation.js:992` (`PERSONAS`) + `:1047`
(`applyPersonaForJourney`) + `:1076` (call site).
**Apply to:** every casework route GET. Persona is "sticky" via session
`currentUser`; re-applied from `?view=` on each entry. No visible toggle (D-02).
```javascript
applyPersonaForJourney(req, req.query.view === 'caseworker' ? 'caseworker' : 'team-lead')
```

### Session-key prefix = the isolation boundary (E2E-03)
**Source:** the prefixed `SESSION_KEYS` blocks — `allocation.js:22-36` (`m3-`,
plus the shared `mvp-coc-status-overrides`) and `main-coc.js:37-46` (`mvp-coc-`).
**Apply to:** the casework `SESSION_KEYS` block. Use the new `cw-` prefix
exclusively. Live prefixes that casework must never read or write:
`coc-`, `mvp-coc-`, `m3-`, `mr3-`, `v2-allocations` (D-08). The shared
`'currentUser'` key is the only non-`cw-` key casework touches.

### Routes vs templates separation
**Source:** CLAUDE.md hard rule; every v3 route (`main-coc.js:935`,
`allocation.js`) passes a raw data object to `res.render(version + '/...', data)`.
**Apply to:** `casework.js` — never build HTML in the route; pass `{ activeView }`
(or similar) and render in Nunjucks. POST redirects (none in Phase 29) would need
the `'/' + version + '/...'` prefix.

### One-line registration convention
**Source:** `app/routes/v3/index.js:64-80` (imports) + `:98-112` (calls).
**Apply to:** the `index.js` edit — one `require`, one `registerCaseworkRoutes(router)`.

### Version-scoped SCSS partial
**Source:** `_v3.scss:1` (`.v3 { }` wrapper) imported at `application.scss:11`.
**Apply to:** `_v3-casework.scss` under a `.casework` wrapper, imported once — only
if styling is needed.

---

## No Analog Found

None. Every file in scope has a close existing analog.

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| — | — | — | All seven files matched an existing pattern. |

> The one design choice without a direct precedent is **whether `?view=` is a
> querystring on a single `/casework` route (this plan) or path segments like
> allocation's `/allocation/team-lead/...` (`index.njk:215`)**. CONTEXT D-02 pins
> the querystring (`?view=team-lead|caseworker`, roadmap SC2), so the
> view-toggle.njk querystring precedent (`?view=all|mine`,
> `allocation/includes/view-toggle.njk:4,30`) governs — not allocation's path
> segments. No visible toggle component is built in Phase 29.

---

## Metadata

**Analog search scope:** `app/routes/v3/`, `app/views/v3/`, `app/views/`,
`app/assets/sass/`, `app/lib/`, `app/routes.js`.
**Files scanned:** ~15 (route modules, index view/route, layout, SCSS partials,
lib listing).
**Pattern extraction date:** 2026-06-15
**Line-reference corrections vs CONTEXT.md:** `PERSONAS` is at `allocation.js:992`
(CONTEXT said ~989); `applyPersonaForJourney` is at `allocation.js:1047` (CONTEXT
said ~1044); index render is at `routes.js:506` (CONTEXT said ~506 — confirmed).
