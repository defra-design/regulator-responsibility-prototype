---
phase: 32-allocation
reviewed: 2026-07-01T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - app/lib/casework-allocation.js
  - app/routes/v3/casework.js
  - app/views/v3/caseworking/casework/assign.njk
  - app/views/v3/caseworking/casework/cases.njk
  - tests/lib/casework-allocation.test.js
findings:
  critical: 1
  warning: 4
  info: 5
  total: 10
status: issues_found
---

# Phase 32: Code Review Report

**Reviewed:** 2026-07-01
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Five files implement the Phase 32 casework allocation feature: a pure-function utility library (`casework-allocation.js`), a route module (`casework.js`), two Nunjucks templates (`assign.njk`, `cases.njk`), and a unit test suite. The unit tests are thorough and the overall design — pure functions, session whitelist validation, the stash-then-pick two-step pattern — is sound.

One critical issue was found: raw URL query parameters are injected into the `html:` property of a GOV.UK macro in `cases.njk` without escaping. The GOV.UK Frontend inset-text macro outputs `params.html | safe`, which bypasses all Nunjucks autoescaping. Nunjucks `autoescape: true` only protects `{{ variable }}` output blocks; it does not escape values used in macro argument expressions. Any value supplied to `?process=`, `?severity=`, or `?split=` is rendered as raw HTML.

Four further warnings cover a division-by-zero in the dashboard builder, a missing null guard on the `caseworker` argument to `applyAssignment`, a silent edge case on the single-case GET handler when `?case=` is multi-valued, and a hardcoded back link in `cases.njk` that always navigates to `/dashboard` regardless of where the user arrived from.

---

## Critical Issues

### CR-01: Reflected XSS — raw query params injected via `html:` in inset text

**File:** `app/views/v3/caseworking/casework/cases.njk:67`

**Issue:** `filterProcess`, `filterSeverity`, and `filterSplit` originate from `req.query.process`, `req.query.severity`, and `req.query.split` in `getCasesData()` (casework.js:270-272). They are stored unmodified in the locals:

```javascript
filterProcess: req.query.process || null,
filterSeverity: req.query.severity || null,
filterSplit: req.query.split || null,
```

In the template these are concatenated into the `html:` argument of `govukInsetText`:

```nunjucks
{{ govukInsetText({
  html: '[Showing cases filtered by: ' + (filterProcess or filterSeverity or filterSplit) + ']. <a ...>'
}) }}
```

The GOV.UK Frontend inset-text template (confirmed in `node_modules`) outputs:

```nunjucks
{{ params.html | safe | trim | indent(2) if params.html else params.text }}
```

The `| safe` filter explicitly bypasses escaping. Nunjucks `autoescape: true` only auto-escapes output via `{{ variable }}` blocks; it does NOT escape values within expression contexts used as macro arguments — string concatenation is plain value manipulation, not an output operation. The resulting concatenated string reaches `| safe` with the user-controlled substring intact.

A request to `/v3/caseworking/casework/cases?process=<img src=x onerror=alert(1)>` injects that attribute into rendered HTML. Any URL query parameter would work.

**Fix:** Escape the user-controlled portion before concatenation using the Nunjucks `escape` filter (aliased as `e`):

```nunjucks
{{ govukInsetText({
  html: '[Showing cases filtered by: ' + (filterProcess or filterSeverity or filterSplit) | e + ']. <a class="govuk-link" href="/' + version + '/caseworking/casework/cases">[Clear filter]</a>'
}) }}
```

Alternatively — and more robustly — switch to `text:` for the label portion and render the "Clear filter" link as a separate `<p>` element below the inset text, removing the need for `html:` entirely.

---

## Warnings

### WR-01: Division by zero producing `NaN`/`Infinity` in dashboard percentages

**File:** `app/routes/v3/casework.js:175-176`

**Issue:** `autoPct` and `flaggedPct` divide by `totalCount` before any zero-guard:

```javascript
var autoPct = Math.round((autoCount / totalCount) * 100)
var flaggedPct = Math.round((flaggedCount / totalCount) * 100)
```

If `engine.buildAllCases()` returns no cases (empty mock data, future engine change, or test scenario), `totalCount` is `0`. `Math.round(Infinity)` = `Infinity`; `Math.round(NaN)` = `NaN`. Both stringify in Nunjucks and would render as `"Infinity"` or `"NaN"` in the percentage display instead of a number.

**Fix:**

```javascript
var autoPct = totalCount > 0 ? Math.round((autoCount / totalCount) * 100) : 0
var flaggedPct = totalCount > 0 ? Math.round((flaggedCount / totalCount) * 100) : 0
```

---

### WR-02: `applyAssignment` dereferences `caseworker` without a null guard

**File:** `app/lib/casework-allocation.js:29-31`

**Issue:** The function reads `caseworker.id` and `caseworker.name` unconditionally:

```javascript
result[key] = { caseworkerId: caseworker.id, caseworkerName: caseworker.name }
```

If `caseworker` is `null` or `undefined`, this throws `TypeError: Cannot read properties of null`. The exported module contract documents the parameter type as `{ id, name }` but provides no runtime defense. The route guards this call with `validCaseworker()` first, but `applyAssignment` is exported as a public API and could be called directly from tests, future callers, or after a refactor that removes the guard.

**Fix:** Add an early return or throw with a clear message:

```javascript
function applyAssignment (assignments, keys, caseworker) {
  if (!caseworker) return Object.assign({}, assignments)
  var result = Object.assign({}, assignments)
  keys.forEach(function (key) {
    result[key] = { caseworkerId: caseworker.id, caseworkerName: caseworker.name }
  })
  return result
}
```

---

### WR-03: GET `/assign` — `req.query.case` as array silently redirects user with no feedback

**File:** `app/routes/v3/casework.js:441-443`

**Issue:** When the `?case=` parameter appears more than once in the URL (e.g. `?case=foo&case=bar`), Express parses `req.query.case` as an array. The handler wraps it in another array:

```javascript
var safeCase = alloc.filterKnownKeys([req.query.case], knownKeys)
```

`[req.query.case]` becomes `[['foo', 'bar']]`. `filterKnownKeys` checks `knownKeys.indexOf(['foo', 'bar'])`, which is always `-1` (array reference equality). `safeCase` is `[]`, `ASSIGN_PENDING` is set to `[]`, `pending.length === 0` fires, and the user is silently redirected to the cases list with no indication of what happened.

**Fix:** Flatten the case param before calling `filterKnownKeys`:

```javascript
if (req.query.case) {
  var rawCase = Array.isArray(req.query.case) ? req.query.case[0] : req.query.case
  var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
  var safeCase = alloc.filterKnownKeys([rawCase], knownKeys)
  req.session.data[SESSION_KEYS.ASSIGN_PENDING] = safeCase
}
```

---

### WR-04: Back link in `cases.njk` hardcoded to `/dashboard` regardless of entry path

**File:** `app/views/v3/caseworking/casework/cases.njk:15-18`

**Issue:** The back link always resolves to `/v3/caseworking/casework/dashboard`:

```nunjucks
{{ govukBackLink({
  text: "Back",
  href: "/" + version + "/caseworking/casework/dashboard"
}) }}
```

After a batch assign/unassign, the route redirects to `/cases` (the unfiltered case list). The user is then on the cases page with the back link pointing to dashboard — not to the filtered list they were on before the assignment, and not back to the assign picker. Users who arrived via the "Assign" row-level link from a filtered view (`?process=packaging&split=flagged`) lose their filter context if they use the back link.

**Fix:** Pass a `backHref` local from the route that preserves query string context, or use the Referer header as a fallback. At minimum, the cases route should pass `backHref: listUrl` (which already includes any active `?process=&split=` params if they are carried through the redirect) and the template should use that:

```nunjucks
{{ govukBackLink({ text: "Back", href: backHref or "/" + version + "/caseworking/casework/dashboard" }) }}
```

---

## Info

### IN-01: Missing test coverage for edge cases in `casework-allocation.js`

**File:** `tests/lib/casework-allocation.test.js`

**Issue:** Three edge cases exercised by the routes are not tested:

1. `applyAssignment` called with an empty `keys` array (`[]`) — should return a copy of assignments unchanged. Not tested, though behavior is correct (forEach is a no-op).
2. `validCaseworker` called with `null` or `undefined` as the id — returns `null` (correct), but not explicitly tested. This path is hit whenever the POST body omits `assign-to`.
3. `pickerLocalsFor` called with an empty `pending` array — the route guards this, but the function itself is not tested with `[]` as input.

**Fix:** Add the three missing cases to the relevant `describe` blocks.

---

### IN-02: `processLabelFor` silently falls back to raw process key

**File:** `app/routes/v3/casework.js:251-254`

**Issue:**

```javascript
function processLabelFor (key) {
  var found = PROCESS_META.filter(function (p) { return p.key === key })[0]
  return found ? found.label : key
}
```

If the engine ever produces a case with a `process` value not in `PROCESS_META` (e.g. a future `'fees'` process), the function returns the raw key string. This could surface technical tokens in the UI without any console warning.

**Fix:** Log a warning on the unknown key so it surfaces during development:

```javascript
if (!found) { console.warn('[casework] Unknown process key:', key) }
return found ? found.label : key
```

---

### IN-03: `require()` calls inside route handler functions rather than at module top

**File:** `app/routes/v3/casework.js:102, 345, 402-403, 434-435, 467-468`

**Issue:** `require('../../lib/casework-allocation')` and `require('../../lib/casework-engine')` are called inside route handler functions (`seedCaseworkerAssignments`, the debug branch, and each Phase 32 handler). Node.js caches `require()` so there is no repeated I/O cost, but the dependency graph of the module is not visible at the top of the file. This makes it harder to audit imports and contradicts the style used for `PERSONAS`, `MOCK_CASEWORKERS`, and other constants that are declared at module scope.

**Fix:** Hoist to the top of the file alongside the other module-level declarations:

```javascript
var alloc = require('../../lib/casework-allocation')
var engine = require('../../lib/casework-engine')
```

Remove the inline `require()` calls within each handler.

---

### IN-04: Inset text shows raw process key instead of human label; filter priority inconsistent with caption

**File:** `app/views/v3/caseworking/casework/cases.njk:67`

**Issue (separate from the XSS):** The inset text uses `(filterProcess or filterSeverity or filterSplit)` — the raw query-param values in priority order `process > severity > split`. The caption block at lines 45-55 uses the opposite priority: `filterSplit > filterProcess > filterSeverity`. When both `?process=packaging&split=flagged` are active (the normal dashboard drill-down path), the caption reads "[Flagged cases]" but the inset text reads "[Showing cases filtered by: packaging]" — two different characterisations of the same filter state on the same page.

Additionally, `filterProcessLabel` (the human-readable label "Packaging data") is available in locals (computed at casework.js:309) but not used in the inset text; it shows the raw key "packaging" instead.

**Fix:** Align the inset text priority order with the caption, and use `filterProcessLabel` (or `filterSplitLabel` if you add one) rather than the raw key. Since all this copy is bracketed placeholder, the exact wording is for the content designer — but the variable to use is `filterProcessLabel`.

---

### IN-05: Module header comment describes version as `v4.0`

**File:** `app/routes/v3/casework.js:3`

**Issue:** The header comment reads `// CASEWORK ROUTES (v4.0 — unified casework workflow)` but the module constant is `var version = 'v3'` and the routes are mounted under the `v3` prefix. This is comment drift and could confuse a reader trying to understand which version this file serves.

**Fix:** Update the comment to reflect the actual version: `// CASEWORK ROUTES (v3 — unified casework workflow)`.

---

_Reviewed: 2026-07-01_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
