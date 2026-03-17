# Phase 20: Simple Allocation - Research

**Researched:** 2026-03-17
**Domain:** MOJ multi-select + session-based allocation for GOV.UK Prototype Kit
**Confidence:** HIGH

## Summary

Phase 20 adds certificate allocation to the CoC review tab. Regulators select certificates using MOJ multi-select checkboxes, pick a regulator name from a dropdown, and click "Assign". The assignee then appears on the review tab table and the certificate detail page. A filter allows filtering by assigned regulator.

The implementation is straightforward because all building blocks already exist in the codebase: MOJ multi-select is used in v2's dashboard (manual HTML table with checkbox column), session-based allocation uses the `v2-allocations` pattern from `allocation.js`, the filter panel follows the established `coc-filtering.js` AND/OR pattern, and seed allocations follow `initSeedAllocations` from v2.

**Primary recommendation:** Build a simpler v3-specific allocation utility (orgId-keyed, no task keys) using session storage, add checkboxes + action bar to the review tab table using manual HTML (matching v2 dashboard pattern), extend the filter and detail page.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Reuse member names from `team-config.json` -- merge all teams into one flat list of regulator names for the assign dropdown
- No "who am I" identity step -- v3 has no current user concept for allocation. User simply picks a name from the dropdown when assigning
- No roles, no teams, no caps -- flat allocation model. Any regulator can be assigned any certificate
- Multi-select checkboxes on the **review tab only** -- not tracking or completed tabs
- MOJ multi-select component with "Select all" checkbox in the header row
- **Action bar above table** -- appears above the review tab table with assignee dropdown and "Assign" button. Follows MOJ multi-select + action bar pattern
- After assignment: **redirect back to same review tab with success banner** (e.g., "3 certificates assigned to Sarah Thompson"). Checkboxes cleared
- **New "Assigned to" column** on review tab table -- shows assignee name or "Unassigned" in grey
- **Summary list row** on certificate detail page -- "Assigned to" row in the header summary list alongside Organisation, Submission date, Obligation status
- **Filterable** -- add "Assigned to" filter group in the review tab filter panel with checkboxes per regulator name + "Unassigned"
- **Pre-assign seed data** -- seed 5-8 certificates as pre-assigned to different regulators on first load (like v2's `initSeedAllocations` pattern)

### Claude's Discretion
- Exact MOJ multi-select JS initialisation and integration with existing sortable table
- How seed allocations are distributed (round-robin, random, weighted)
- "Unassigned" styling (grey text, grey tag, or dash)
- Whether action bar is always visible or only appears when checkboxes are checked
- Session key naming for v3 allocation data

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-ALLOC-01 | MOJ multi-select pattern for selecting and assigning one or more certificates to a regulator from the list page | MOJ multi-select component available in MoJ Frontend v8, auto-initialized via `data-module="moj-multi-select"`. v2 dashboard has working reference implementation. Action bar is CSS-only (`moj-action-bar` class). POST route follows existing approve/query/cancel pattern. |
| COC-ALLOC-02 | Assigned certificates show their assignee on the list page and detail page | Session-keyed allocation map (`v3-coc-allocations`) stores orgId -> regulatorName. Review tab table adds "Assigned to" column. Detail page adds summary list row. Filter extends `coc-filtering.js`. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @ministryofjustice/frontend | v8 | Multi-select component, action bar CSS, sortable table | Already installed and working in project |
| GOV.UK Frontend | v5.13.0 | Table, checkboxes, buttons, select, tags, summary list | Standard for all views |
| Express.js session | (built-in) | Session-based allocation storage | Prototype Kit pattern |

### Supporting
No additional libraries needed. Everything is in-project.

## Architecture Patterns

### Recommended Approach

#### 1. Flat regulator list from team-config.json
Build a flat array of `{ name, id }` objects by merging all teams and all roles from `team-config.json`:
```javascript
var teamConfig = require('../../data/team-config.json')
function getAllRegulators () {
  var regulators = []
  var seen = {}
  for (var teamKey in teamConfig.teams) {
    var team = teamConfig.teams[teamKey]
    for (var roleKey in team.members) {
      var members = team.members[roleKey]
      for (var i = 0; i < members.length; i++) {
        if (!seen[members[i].id]) {
          regulators.push({ name: members[i].name, id: members[i].id })
          seen[members[i].id] = true
        }
      }
    }
  }
  return regulators
}
```
This produces 9 unique regulators (3 teams x 3 members each). Pass this list to both the template (for dropdown) and the filter panel.

#### 2. Session key: `v3-coc-allocations`
Simple orgId-to-regulatorId map:
```javascript
// Session structure
req.session.data['v3-coc-allocations'] = {
  'ORG001': 'cs-cw-01',  // Sarah Sheridan
  'ORG005': 'dp-cw-02',  // Emily Chen
  // ...
}
```
No task keys needed -- v3 allocates at certificate (org) level, not task level.

#### 3. Multi-select table structure
The review tab currently uses `govukTable` macro. Multi-select requires manual HTML table because:
- A checkbox column must be the first cell in each row
- The header needs `id="[prefix]select-all"` for the multi-select "Select all" injection
- `govukTable` does not support checkbox cells or `data-module` on arbitrary elements

**Reference:** The v2 dashboard at `app/views/v2/dashboard.njk` lines 396-456 already implements this exact pattern with manual `<table>` HTML, checkbox cells, and inline `<script>` for select-all.

**Important: dual data-module conflict.** The existing review table uses `data-module="moj-sortable-table"`. Adding `data-module="moj-multi-select"` to the same table element is problematic because GOV.UK Frontend only supports one `data-module` per element. The v2 dashboard solved this by using manual JS for select-all (inline `<script>` tag) rather than `data-module="moj-multi-select"`. The v3 implementation should follow the same pattern: manual JS for select-all, keep `data-module="moj-sortable-table"` on the table.

#### 4. Action bar above table
The `moj-action-bar` is CSS-only (no JS). Structure:
```html
<div class="moj-action-bar govuk-!-margin-bottom-4">
  <select class="govuk-select" id="coc-assign-to" name="coc-assign-to">
    <option value="">Select a regulator</option>
    {% for reg in regulators %}
      <option value="{{ reg.id }}">{{ reg.name }}</option>
    {% endfor %}
  </select>
  {{ govukButton({
    text: "Assign",
    classes: "govuk-button--secondary govuk-!-margin-bottom-0"
  }) }}
</div>
```
Wrap the entire action bar + table in a `<form method="post" action="...">`.

**Recommendation: Always visible.** Keep the action bar visible at all times (not conditionally shown on checkbox check) to match v2 dashboard simplicity and avoid JS complexity.

#### 5. POST route for assignment
```javascript
router.post('/certificates-of-compliance/assign-certificates', function (req, res) {
  var selectedOrgIds = normalise(req.body['selected-certificates'])
  var assignTo = req.body['coc-assign-to']

  if (selectedOrgIds.length === 0 || !assignTo) {
    return res.redirect(basePath + '?tab=review')
  }

  // Set allocations
  if (!req.session.data['v3-coc-allocations']) {
    req.session.data['v3-coc-allocations'] = {}
  }
  selectedOrgIds.forEach(function (orgId) {
    req.session.data['v3-coc-allocations'][orgId] = assignTo
  })

  // Find regulator name for banner
  var regulators = getAllRegulators()
  var reg = regulators.find(function (r) { return r.id === assignTo })
  var name = reg ? reg.name : assignTo

  // Set banner flag
  req.session.data['coc-just-assigned'] = {
    count: selectedOrgIds.length,
    regulatorName: name
  }

  // Clear form data from session
  delete req.session.data['coc-assign-to']
  delete req.session.data['selected-certificates']

  res.redirect(basePath + '?tab=review')
})
```

#### 6. Seed allocations on first load
In the GET handler, before rendering, seed allocations if not yet set:
```javascript
if (req.session.data['v3-coc-allocations'] === undefined) {
  var regulators = getAllRegulators()
  var allocations = {}
  var reviewCerts = getReviewCertificates(allCerts, sessionOverrides, scenarioActive)
  // Seed first 6 certs round-robin across first 3 regulators
  var seedCount = Math.min(6, reviewCerts.length)
  for (var i = 0; i < seedCount; i++) {
    allocations[reviewCerts[i].orgId] = regulators[i % 3].id
  }
  req.session.data['v3-coc-allocations'] = allocations
}
```

#### 7. Extend review tab enrichment
In `getReviewCertificates` or the GET route, attach allocation data to each cert:
```javascript
var allocations = req.session.data['v3-coc-allocations'] || {}
var regulators = getAllRegulators()
tabData.forEach(function (cert) {
  var regId = allocations[cert.orgId]
  if (regId) {
    var reg = regulators.find(function (r) { return r.id === regId })
    cert.assignedTo = reg ? reg.name : null
    cert.assignedToId = regId
  }
})
```

#### 8. Filter extension
Add to `coc-filtering.js`:
- New session key: `coc-assigned-to` (checkbox group with regulator IDs + "unassigned")
- Filter logic: OR within group, AND with other groups
- Clear route: delete `coc-assigned-to`

Add to `filter-review.njk`:
- New checkbox group "Assigned to" with dynamically built items from regulator list + "Unassigned" option

#### 9. Detail page "Assigned to" row
Add one row to the header summary list in `certificate-details.njk`:
```nunjucks
{% set headerRows = (headerRows.push({
  key: { text: "Assigned to" },
  value: { text: assignedToName or "Unassigned" }
}), headerRows) %}
```
Pass `assignedToName` from the GET route by looking up `v3-coc-allocations[orgId]`.

#### 10. "Unassigned" styling
**Recommendation: Grey text.** Use `<span class="govuk-body-s" style="color: #505a5f">Unassigned</span>` (GOV.UK secondary text colour) or a grey tag `govukTag({ text: "Unassigned", classes: "govuk-tag--grey" })`. Grey text is simpler and less noisy than a tag.

### Anti-Patterns to Avoid
- **Do NOT reuse v2 `allocation.js` directly** -- it uses task keys (`ref:taskType:personId`) which are irrelevant for v3's orgId-based model. Write a simpler utility.
- **Do NOT add `data-module="moj-multi-select"` alongside `data-module="moj-sortable-table"`** -- only one `data-module` per element is supported. Use manual JS for select-all.
- **Do NOT use `govukTable` macro for the review tab** -- checkboxes require manual `<table>` HTML. The other columns can still follow GOV.UK table class structure.
- **Do NOT store regulator names in allocations** -- store regulator IDs and look up names at render time from `team-config.json`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Select-all checkbox | Custom toggle logic | Copy v2 dashboard inline JS pattern | Already tested, handles edge cases |
| Action bar CSS | Custom toolbar styling | `moj-action-bar` CSS class | Standard MoJ pattern, already imported |
| Filter AND/OR logic | Custom filter code | Extend `coc-filtering.js` pattern | Consistent with existing 3 tabs |
| Session seed check | Custom initialisation | Follow `initSeedAllocations` undefined check | `undefined` vs empty `{}` distinction is critical |

## Common Pitfalls

### Pitfall 1: Dual data-module on table element
**What goes wrong:** Adding both `data-module="moj-sortable-table"` and `data-module="moj-multi-select"` to the same `<table>` element. Only one module initializes.
**Why it happens:** Both are MoJ table enhancements that seem compatible.
**How to avoid:** Keep `data-module="moj-sortable-table"` on the table. Implement select-all with inline JS (matching v2 dashboard pattern).
**Warning signs:** Select-all checkbox doesn't work, or sorting breaks.

### Pitfall 2: Form data pollution in session
**What goes wrong:** Prototype Kit auto-stores all form field values in `req.session.data`. The checkbox values (`selected-certificates`) and dropdown (`coc-assign-to`) persist across page loads.
**Why it happens:** Prototype Kit session storage is automatic for named form fields.
**How to avoid:** Delete `req.session.data['selected-certificates']` and `req.session.data['coc-assign-to']` in the POST handler after processing.
**Warning signs:** Checkboxes appear pre-checked on next visit, or dropdown has a stale selection.

### Pitfall 3: Seed allocation runs every page load
**What goes wrong:** Seed allocations overwrite user-assigned allocations on every GET request.
**Why it happens:** Check is `if (!allocations)` instead of `if (allocations === undefined)`.
**How to avoid:** Use strict `=== undefined` check (not falsy check). An empty `{}` means the user cleared allocations deliberately.
**Warning signs:** Manually assigned certificates revert to seed assignments.

### Pitfall 4: govukTable macro incompatible with checkbox column
**What goes wrong:** Trying to use `govukTable` with a checkbox cell. The macro doesn't support input elements in cells without `html` property, and doesn't support adding attributes to `<tr>` elements.
**Why it happens:** `govukTable` is designed for display, not interactive form elements.
**How to avoid:** Use manual `<table>` HTML with GOV.UK table CSS classes (`govuk-table`, `govuk-table__head`, etc.). This is exactly what v2 dashboard does.
**Warning signs:** Checkbox rendering issues, missing form submission data.

### Pitfall 5: Filter includes need regulator list passed from route
**What goes wrong:** The filter panel template needs the list of regulators to render "Assigned to" checkboxes, but the data isn't passed.
**Why it happens:** Other filter groups use hardcoded checkbox items (met/partial/not-met). The assignee filter is dynamic.
**How to avoid:** Pass `regulators` array to the template from the GET route handler, and use it in `filter-review.njk` to build checkbox items dynamically.
**Warning signs:** Empty "Assigned to" filter group, or template error.

## Code Examples

### Manual HTML table with checkboxes (from v2 dashboard)
```html
<!-- Source: app/views/v2/dashboard.njk lines 396-456 -->
<form method="post" action="/v3/certificates-of-compliance/assign-certificates">
  <div class="moj-action-bar govuk-!-margin-bottom-4">
    <select class="govuk-select" id="coc-assign-to" name="coc-assign-to">
      <option value="">Select a regulator</option>
      {% for reg in regulators %}
        <option value="{{ reg.id }}">{{ reg.name }}</option>
      {% endfor %}
    </select>
    {{ govukButton({
      text: "Assign",
      classes: "govuk-button--secondary govuk-!-margin-bottom-0"
    }) }}
  </div>

  <table class="govuk-table" data-module="moj-sortable-table">
    <thead class="govuk-table__head">
      <tr class="govuk-table__row">
        <th class="govuk-table__header" id="coc-select-all" scope="col">
          <div class="govuk-checkboxes__item govuk-checkboxes--small moj-multi-select__checkbox">
            <input type="checkbox" class="govuk-checkboxes__input" id="select-all-coc" aria-label="Select all">
            <label class="govuk-label govuk-checkboxes__label" for="select-all-coc">
              <span class="govuk-visually-hidden">Select all</span>
            </label>
          </div>
        </th>
        <th class="govuk-table__header" scope="col" aria-sort="ascending">Organisation</th>
        <!-- ... other headers ... -->
      </tr>
    </thead>
    <tbody class="govuk-table__body">
      {% for cert in tabData %}
        <tr class="govuk-table__row">
          <td class="govuk-table__cell">
            <div class="govuk-checkboxes__item govuk-checkboxes--small moj-multi-select__checkbox">
              <input type="checkbox" class="govuk-checkboxes__input"
                     id="select-cert-{{ loop.index }}"
                     name="selected-certificates"
                     value="{{ cert.orgId }}">
              <label class="govuk-label govuk-checkboxes__label" for="select-cert-{{ loop.index }}">
                <span class="govuk-visually-hidden">Select {{ cert.orgName }}</span>
              </label>
            </div>
          </td>
          <td class="govuk-table__cell">
            <a href="..." class="govuk-link govuk-link--no-visited-state">{{ cert.orgName }}</a>
          </td>
          <!-- ... other cells ... -->
        </tr>
      {% endfor %}
    </tbody>
  </table>
</form>
```

### Select-all inline JS (from v2 dashboard)
```javascript
// Source: app/views/v2/dashboard.njk lines 458-470
<script>
  (function () {
    var selectAll = document.getElementById('select-all-coc')
    if (!selectAll) return
    var checkboxes = document.querySelectorAll('input[name="selected-certificates"]')
    selectAll.addEventListener('click', function () {
      checkboxes.forEach(function (cb) { cb.checked = selectAll.checked })
    })
    checkboxes.forEach(function (cb) {
      cb.addEventListener('click', function () {
        selectAll.checked = Array.from(checkboxes).every(function (c) { return c.checked })
      })
    })
  })()
</script>
```

### Allocation lookup in route handler
```javascript
// Enrich review certs with allocation data
var allocations = req.session.data['v3-coc-allocations'] || {}
var regulators = getAllRegulators()
var regMap = {}
regulators.forEach(function (r) { regMap[r.id] = r.name })

tabData = tabData.map(function (cert) {
  var regId = allocations[cert.orgId]
  return Object.assign({}, cert, {
    assignedTo: regId ? (regMap[regId] || null) : null,
    assignedToId: regId || null
  })
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MoJ multi-select via `data-module` | Manual JS for select-all when combined with sortable table | MoJ Frontend v8 | Cannot use dual data-module; inline JS required |
| v2 task-key allocation | v3 orgId-based allocation | Phase 20 | Simpler model, no task types |

## Open Questions

1. **Should sorting still work on the review tab with manual HTML table?**
   - What we know: `data-module="moj-sortable-table"` works on manual `<table>` elements (v2 uses it)
   - What's unclear: Whether adding a checkbox column breaks sort indexing
   - Recommendation: Keep `aria-sort` attributes on sortable header cells (not on the checkbox header). Test after implementation.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (prototype) |
| Config file | none |
| Quick run command | `npm run dev` then manual browser testing |
| Full suite command | Manual walkthrough of all scenarios |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-ALLOC-01 | Select certificates and assign to regulator | manual | Browser test: select checkboxes, pick regulator, click Assign, verify banner | N/A |
| COC-ALLOC-02 | Assignee shown on list and detail page | manual | Browser test: verify "Assigned to" column and summary list row | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` and verify changed page renders without error
- **Per wave merge:** Full walkthrough of assign flow + filter + detail page
- **Phase gate:** All scenarios verified manually

### Wave 0 Gaps
None -- existing prototype infrastructure covers all needs. No test framework to install.

## Sources

### Primary (HIGH confidence)
- `app/views/v2/dashboard.njk` lines 390-470 -- Working MOJ multi-select implementation with manual HTML table, select-all JS, and action bar
- `app/lib/allocation.js` -- v2 allocation utility with `initSeedAllocations`, `setAllocation` patterns
- `app/data/team-config.json` -- Source of regulator names (9 members across 3 teams)
- `app/lib/coc-filtering.js` -- Filter pattern to extend (AND between groups, OR within)
- `node_modules/@ministryofjustice/frontend/moj/components/multi-select/multi-select.mjs` -- Component source showing `data-module="moj-multi-select"` and config schema
- `node_modules/@ministryofjustice/frontend/moj/all.mjs` -- Confirms MultiSelect auto-initializes via `initAll`

### Secondary (MEDIUM confidence)
- [MoJ Design Patterns - Multi-select](https://design-patterns.service.justice.gov.uk/components/multi-select/) -- Official component guidance (status: "To be reviewed")

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed and used in project
- Architecture: HIGH -- patterns directly copied from v2 dashboard with simplifications
- Pitfalls: HIGH -- identified from actual codebase issues (dual data-module, session pollution)

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable -- all dependencies locked in project)
