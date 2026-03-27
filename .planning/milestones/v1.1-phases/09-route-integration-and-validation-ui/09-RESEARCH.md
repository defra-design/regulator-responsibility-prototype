# Phase 9: Route Integration and Validation UI - Research

**Researched:** 2026-03-01
**Domain:** Express route integration, Nunjucks template composition, async data fetching, GOV.UK component-based validation display
**Confidence:** HIGH

## Summary

Phase 9 wires the person-validator module and Companies House API client into the existing v2 approved-person review workflow. The route handler calls the API, runs validation, stores results in session, and passes structured data to the template. The template renders match/mismatch/partial-match/unavailable states using standard GOV.UK components (tags, notification banners, summary lists, details, warning text, inset text, tables).

There are two integration surfaces: (1) the organisation page (`organisation.njk`) where approved-person tasks are rendered inline within tabs, and (2) the standalone approved-person details page (`approved-person/details.njk`). Both share the same validation data -- the route handler runs validation once per submission and stores results in session keyed by orgId.

The route handlers become async because `getCompanyProfile` and `getCompanyOfficers` are async functions. Express supports async route handlers in prototype kit v13+, but errors in async handlers need to be caught to avoid unhandled promise rejections crashing the server.

**Primary recommendation:** Add validation logic to the organisation route handler (`dashboard.js` registerDashboardRoutes) and the approved-person detail page route (currently in `dashboard.js` as a redirect -- needs to be converted to a full render route). Create a shared Nunjucks include (`v2/includes/person-validation.njk`) for the validation UI to avoid duplicating template code across both surfaces.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Green `govukTag` ("Verified") next to person name in summary card header for match
- Expandable `govukDetails` inside card showing side-by-side comparison (submitted vs CH) -- shown even on full match
- Warning `govukNotificationBanner` at top of person card section for mismatch
- Side-by-side comparison uses `govukSummaryList` in two-column grid layout
- Partial match: amber warning banner with softer language ("Partial match -- role differs")
- Partial match: same comparison structure as mismatch, highlights only differing fields
- Validation results sit inside the person summary card
- Validation runs automatically server-side when page loads (no manual trigger)
- Same page/flow for both applications and add-person requests (CHUI-05 and CHUI-06)
- Company status warning (dissolved/inactive) appears at organisation level in org summary list
- Officer list table always visible on mismatch and partial match -- not on full match
- Table columns: Name, Role, Appointed date
- Officer names formatted from CH "SURNAME, Forename" to readable form
- On partial match, matched officer row is highlighted (bold or visual distinction)
- API unavailable: `govukInsetText` -- "Companies House check could not be completed."
- Dissolved/inactive: `govukWarningText` with exclamation icon at organisation level
- All warnings informational only -- approve/reject buttons remain active
- No retry mechanism -- page refresh retries

### Claude's Discretion
- Exact wording of validation messages and banner text
- Spacing and layout details within the card
- How side-by-side comparison columns are structured within two-thirds width
- Highlighting approach for matched officer row (bold, background colour, etc.)
- Loading state during async validation (if needed)

### Deferred Ideas (OUT OF SCOPE)
None
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CHUI-01 | Regulator sees success confirmation with expandable details when person data matches | Green "Verified" tag next to person name + `govukDetails` with side-by-side `govukSummaryList` showing submitted vs CH data |
| CHUI-02 | Regulator sees warning banner with side-by-side comparison when mismatch found | `govukNotificationBanner` (warning) + two-column `govukSummaryList` comparison in grid layout |
| CHUI-03 | Regulator sees full list of current CH officers when mismatch found | `govukTable` with Name, Role, Appointed date columns -- officer names reformatted to readable form |
| CHUI-04 | Regulator sees warning when company dissolved or inactive | `govukWarningText` in organisation summary list section -- separate from person-level validation |
| CHUI-05 | Validation results appear on approved person detail page | Validation UI rendered in organisation page approved-person tab section and standalone details page |
| CHUI-06 | Validation results appear when reviewing add-person requests | Same template include handles both -- add-person requests use the same task model as approved persons |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | (project version) | Runtime | Already in use |
| Express.js | (prototype kit) | Route handlers | Already in use |
| Nunjucks | (prototype kit) | Template rendering | Already in use |

### Supporting
No additional libraries needed. All building blocks exist:
- `app/lib/person-validator.js` -- validation logic (Phase 8)
- `app/lib/companies-house.js` -- API client (Phase 7)
- GOV.UK Frontend components -- all UI components available globally

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Inline validation in route | Middleware-based validation | Adds complexity; route-level is simpler and more explicit for a prototype |
| Per-person API calls | Batch validation for all persons at once | `validateSubmission` already handles all persons in one call -- no batching needed |

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── routes/v2/
│   ├── dashboard.js              # MODIFY — add async validation to organisation route
│   └── index.js                  # No changes needed
├── views/v2/
│   ├── organisation.njk          # MODIFY — add validation UI in approved-person tab section
│   ├── approved-person/
│   │   └── details.njk           # MODIFY — add validation UI (standalone page)
│   └── includes/
│       └── person-validation.njk # NEW — shared validation UI include
├── lib/
│   ├── person-validator.js       # Existing — no changes
│   └── companies-house.js        # Existing — no changes
```

### Pattern 1: Async Route Handler with Validation
**What:** The organisation route handler calls the CH API, runs validation, caches results in session, and passes them to the template as context.
**When to use:** On `GET /v2/organisation` when the organisation has approved-person tasks.
**Example:**
```javascript
const { getCompanyProfile, getCompanyOfficers } = require('../../lib/companies-house')
const { validateSubmission } = require('../../lib/person-validator')

// Inside the existing organisation GET handler, after building orgTasks:
// Check if there are approved-person tasks that need validation
var approvedPersonTasks = orgTasks.filter(function (t) {
  return t.taskType === 'approved-person'
})

var validationResult = null
if (approvedPersonTasks.length > 0 && firstSub && firstSub.companyNumber) {
  // Check session cache first
  var cachedResults = req.session.data['v2-validation-results'] || {}
  if (cachedResults[orgId]) {
    validationResult = cachedResults[orgId]
  } else {
    // Fetch from API and validate
    try {
      var profileResult = await getCompanyProfile(firstSub.companyNumber)
      var officersResult = await getCompanyOfficers(firstSub.companyNumber)
      validationResult = validateSubmission(firstSub, profileResult, officersResult)

      // Cache in session
      cachedResults[orgId] = validationResult
      req.session.data['v2-validation-results'] = cachedResults
    } catch (err) {
      // API failure — validation result stays null, template handles gracefully
      validationResult = null
    }
  }
}

// Pass to template
res.render('v2/organisation', {
  // ... existing context ...
  validationResult: validationResult
})
```

### Pattern 2: Shared Validation Include
**What:** A Nunjucks include file that renders the appropriate validation UI based on the person's validation result status.
**When to use:** Included in both `organisation.njk` (approved-person tab) and `approved-person/details.njk`.
**Example:**
```nunjucks
{# person-validation.njk — expects: personResult, validationResult, officerList #}

{% if personResult %}
  {% if personResult.status == 'green' %}
    {# Success: verified tag + expandable details #}
    {{ govukDetails({
      summaryText: "View Companies House match details",
      html: comparisonHtml
    }) }}

  {% elif personResult.status == 'amber' %}
    {# Partial match: amber notification banner #}
    {{ govukNotificationBanner({
      html: partialMatchBannerHtml,
      titleText: "Partial match"
    }) }}
    {# Side-by-side comparison + officer table #}

  {% elif personResult.status == 'red' %}
    {# No match: warning notification banner #}
    {{ govukNotificationBanner({
      html: mismatchBannerHtml,
      titleText: "No match found"
    }) }}
    {# Officer table for cross-reference #}
  {% endif %}
{% endif %}
```

### Pattern 3: Officer Name Formatting in Templates
**What:** A Nunjucks helper pattern to convert CH officer names from "SURNAME, Forename" to "Forename Surname" format for display.
**When to use:** When rendering the officer list table.
**Approach:** Format officer names in the route handler before passing to the template (not in Nunjucks -- string manipulation in templates is fragile). Add a formatted name field to each officer object.
**Example:**
```javascript
// In route handler, after getting officersResult:
function formatOfficerName (chName) {
  if (!chName) return ''
  var parts = chName.split(',')
  if (parts.length < 2) return chName
  var surname = parts[0].trim()
  var forename = parts[1].trim()
  // Title case: "KING" -> "King", "Graham" stays "Graham"
  surname = surname.charAt(0).toUpperCase() + surname.slice(1).toLowerCase()
  return forename + ' ' + surname
}

// Build formatted officers array for template
var formattedOfficers = officers.map(function (o) {
  return {
    formattedName: formatOfficerName(o.name),
    role: o.role,
    appointedOn: o.appointedOn
  }
})
```

### Pattern 4: Two-Column Comparison Layout
**What:** Using the GOV.UK grid within a summary card to show submitted data alongside CH data.
**When to use:** For match/mismatch/partial-match comparison display.
**Constraint:** The overall page content is in `govuk-grid-column-full` on the organisation page. The comparison sits inside a tab panel.
**Example:**
```nunjucks
<div class="govuk-grid-row">
  <div class="govuk-grid-column-one-half">
    <h4 class="govuk-heading-s">Submitted data</h4>
    {{ govukSummaryList({
      rows: [
        { key: { text: "Name" }, value: { text: personResult.personName } },
        { key: { text: "Role" }, value: { text: personResult.submittedRole } }
      ]
    }) }}
  </div>
  <div class="govuk-grid-column-one-half">
    <h4 class="govuk-heading-s">Companies House data</h4>
    {{ govukSummaryList({
      rows: [
        { key: { text: "Name" }, value: { text: personResult.matchedOfficer.name | formatOfficerName } },
        { key: { text: "Role" }, value: { text: personResult.matchedOfficer.role } }
      ]
    }) }}
  </div>
</div>
```

### Pattern 5: Session-Cached Validation Results
**What:** Validation results are stored in session keyed by orgId so they persist across page navigations within a session and don't require re-fetching on every page load.
**When to use:** After running validation for any organisation.
**Session key:** `v2-validation-results` -- an object mapping orgId to validation result.
**Cache invalidation:** Results are overwritten on next validation run. No explicit TTL in session -- the API client itself has a 30-minute cache. Session results persist for the prototype session lifetime.
**Example:**
```javascript
var cachedResults = req.session.data['v2-validation-results'] || {}
cachedResults[orgId] = validationResult
req.session.data['v2-validation-results'] = cachedResults
```

### Anti-Patterns to Avoid
- **Building HTML in route handlers:** CLAUDE.md hard rule -- routes handle data, templates handle ALL HTML. Format officer names and prepare data objects in the route, but never construct HTML strings.
- **Making the route synchronous:** `getCompanyProfile` and `getCompanyOfficers` are async. The route handler must be async or use `.then()` chains.
- **Blocking page render on API failure:** If the API is down, the page must still render with an "unavailable" message. Wrap API calls in try/catch.
- **Duplicating validation UI across templates:** Use a shared include file to keep the validation display in one place.
- **Running validation for non-approved-person task types:** Only approved-person and delegated-person tasks need validation. Don't call the API when viewing registration or packaging-data tasks.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Officer name formatting | Complex regex parser | Simple `split(',')` and title-case | CH format is consistent "SURNAME, Forename" -- no need for a general parser |
| Notification banners | Custom warning HTML | `govukNotificationBanner` macro | Already handles accessible markup, ARIA roles, styling |
| Expandable details | Custom accordion | `govukDetails` macro | Standard progressive disclosure component |
| Status tags | Custom badge HTML | `govukTag` with colour classes | Consistent with existing status display patterns in v2 |
| Side-by-side layout | Custom CSS grid | `govuk-grid-row` + `govuk-grid-column-one-half` | GOV.UK grid is the standard approach |

## Common Pitfalls

### Pitfall 1: Async Route Handler Errors
**What goes wrong:** Unhandled promise rejection crashes the prototype server.
**Why it happens:** Express route handlers with `async function` don't automatically catch errors and pass them to the error handler.
**How to avoid:** Wrap the entire handler body in try/catch. On error, log and continue rendering without validation data.
**Warning signs:** Server crashes when API is unreachable or returns unexpected data.

### Pitfall 2: companyNumber vs companiesHouseNumber
**What goes wrong:** Using the wrong field name to look up the company.
**Why it happens:** Submissions have two related fields: `companyNumber` (8-character CH company number for API lookups, added in Phase 7) and `companiesHouseNumber` (display-only, found inside nested submissions). The validator needs `companyNumber`.
**How to avoid:** Always use `submission.companyNumber` for API calls. Check existence before calling. Fall back to `submission.companiesHouseNumber` if `companyNumber` is absent.
**Warning signs:** API returns `invalid_number` errors for some organisations.

### Pitfall 3: Persons Array Location
**What goes wrong:** Validation returns 0 person results because persons are not found.
**Why it happens:** Some submissions have `persons` at the top level, others have them nested inside `submissions[].persons`. The validator's `validateSubmission` function accesses `submission.persons`.
**How to avoid:** The route handler must ensure `submission.persons` contains the correct array. The `loadSubmissions('v2')` already flattens data, and the top-level `persons` array is present on all submissions. Confirmed by inspecting `submissions.json`.
**Warning signs:** Person results array is empty for some organisations.

### Pitfall 4: Officer Name Display in Template
**What goes wrong:** Officer names display as "KING, Graham" in the table instead of "Graham King".
**Why it happens:** Template receives raw CH format names and doesn't reformat them.
**How to avoid:** Format officer names in the route handler before passing to template. Add a `formattedName` field to each officer object.
**Warning signs:** Names appear in ALL CAPS or with comma-separated format in the UI.

### Pitfall 5: Validation Running on Every Page Load
**What goes wrong:** The CH API is called on every navigation to the organisation page, causing unnecessary API calls and slow page loads.
**Why it happens:** No session caching of validation results.
**How to avoid:** Cache validation results in `req.session.data['v2-validation-results']` keyed by orgId. Only re-fetch if no cached result exists. The API client also has its own 30-minute memory cache, so repeated calls are somewhat protected, but session caching avoids even hitting the client.
**Warning signs:** Slow page loads, API rate limiting.

### Pitfall 6: Standalone Details Page Route
**What goes wrong:** The approved-person details page (`/v2/approved-person/details`) currently redirects to the organisation page instead of rendering its own view.
**Why it happens:** In Phase 4, detail pages were consolidated into the organisation view. The redirect was added in `dashboard.js` lines 591-605.
**How to avoid:** For Phase 9, the existing redirect should remain -- the organisation page IS the primary review surface. However, the standalone `approved-person/details.njk` template also exists and is linked from the dashboard task cards. The route needs to either: (a) keep redirecting to org page (which now shows validation), or (b) render the standalone page with validation data. Decision: keep the redirect to org page. The standalone details page may be updated later but is not the primary integration target.
**Warning signs:** Two different views showing different validation states.

### Pitfall 7: Template Rendering Before Async Data Ready
**What goes wrong:** Template renders before API calls complete, showing no validation data.
**Why it happens:** Using `res.render()` outside the `await` chain or in a `.then()` callback that doesn't wait properly.
**How to avoid:** Use `async/await` pattern. Make the route handler function `async` and `await` both API calls before calling `res.render()`.
**Warning signs:** Validation section always shows "unavailable" even when API is working.

## Code Examples

### Complete Route Handler Integration
```javascript
// In dashboard.js, modify the organisation GET handler to be async:
router.get('/organisation', async function (req, res) {
  try {
    // ... existing code for loading submissions, tasks, filtering ...

    // Validation: run for orgs with approved-person tasks
    var validationResult = null
    var formattedOfficers = []

    if (byType['approved-person'] && byType['approved-person'].length > 0 && firstSub && firstSub.companyNumber) {
      var cachedResults = (req.session.data && req.session.data['v2-validation-results']) || {}

      if (cachedResults[orgId]) {
        validationResult = cachedResults[orgId]
      } else {
        var profileResult = await getCompanyProfile(firstSub.companyNumber)
        var officersResult = await getCompanyOfficers(firstSub.companyNumber)
        validationResult = validateSubmission(firstSub, profileResult, officersResult)

        cachedResults[orgId] = validationResult
        req.session.data['v2-validation-results'] = cachedResults
      }

      // Format officer names for template display
      if (validationResult && validationResult.personResults) {
        // Build officers list from the API result (may need to re-extract if not cached)
        // Store officers alongside validation result for template use
      }
    }

    res.render('v2/organisation', {
      // ... existing context ...
      validationResult: validationResult
    })
  } catch (err) {
    // On any error, render page without validation
    res.render('v2/organisation', {
      // ... existing context ...
      validationResult: null
    })
  }
})
```

### Validation Result Lookup in Template
```nunjucks
{# In the approved-person tab section of organisation.njk #}
{% if validationResult and validationResult.personResults %}
  {% set personResult = null %}
  {% for pr in validationResult.personResults %}
    {% if pr.personId == task.personId %}
      {% set personResult = pr %}
    {% endif %}
  {% endfor %}

  {% if personResult %}
    {% include version ~ "/includes/person-validation.njk" %}
  {% endif %}
{% endif %}
```

### Company Status Warning in Org Summary
```nunjucks
{# Add to organisation summary list section when company is not active #}
{% if validationResult and validationResult.companyStatus.status == 'warning' and validationResult.companyStatus.chStatus and validationResult.companyStatus.chStatus != 'active' %}
  {{ govukWarningText({
    text: "This company is shown as '" ~ validationResult.companyStatus.chStatus ~ "' on Companies House. It is not listed as active.",
    iconFallbackText: "Warning"
  }) }}
{% endif %}
```

## Integration Points

### Files to Modify

| File | Change Type | Description |
|------|-------------|-------------|
| `app/routes/v2/dashboard.js` | MODIFY | Make organisation route async; add CH API calls, validation, session caching; pass validation result to template; format officer names |
| `app/views/v2/organisation.njk` | MODIFY | Add company status warning to org summary; add validation UI to approved-person tab section using shared include |
| `app/views/v2/approved-person/details.njk` | MODIFY | Add validation UI to standalone details page using shared include (if standalone page is used -- may remain as redirect) |

### Files to Create

| File | Description |
|------|-------------|
| `app/views/v2/includes/person-validation.njk` | Shared include for validation display: match tag, comparison details, mismatch banner, officer table |

### Files NOT to Modify

| File | Reason |
|------|--------|
| `app/lib/person-validator.js` | Complete and tested -- no changes needed |
| `app/lib/companies-house.js` | Complete and tested -- no changes needed |
| `app/routes/v2/actions.js` | Action routes (approve/reject/query) don't change -- validation is informational only |
| `app/routes/v2/index.js` | Route registration is unchanged |

## Data Flow

```
Page Load (GET /v2/organisation?orgId=X)
  │
  ├── loadSubmissions('v2') → find submission with companyNumber
  │
  ├── Check session cache: req.session.data['v2-validation-results'][orgId]
  │   ├── HIT → use cached validationResult
  │   └── MISS →
  │       ├── getCompanyProfile(companyNumber) → profileResult
  │       ├── getCompanyOfficers(companyNumber) → officersResult
  │       ├── validateSubmission(submission, profileResult, officersResult) → validationResult
  │       └── Cache in session
  │
  ├── Format officer names for display
  │
  └── res.render('v2/organisation', { validationResult, ... })
        │
        ├── Org summary list → company status warning (if dissolved/inactive)
        │
        └── Approved-person tab → for each person task:
            ├── Find personResult by personId
            └── Include person-validation.njk
                ├── GREEN → "Verified" tag + expandable details with comparison
                ├── AMBER → Warning banner + comparison + officer table (matched row highlighted)
                ├── RED → Warning banner + officer table
                └── NOT-CHECKED → No validation display (Admin/Basic users)
```

## Template Variables Contract

The route handler passes `validationResult` to the template. The shared include `person-validation.njk` expects:

| Variable | Type | Description |
|----------|------|-------------|
| `personResult` | object | Single person's validation result from `validationResult.personResults[]` |
| `validationResult` | object | Full validation result (for officer list and company status) |
| `formattedOfficers` | array | Officer objects with `formattedName`, `role`, `appointedOn` fields |

The `personResult` object shape (from `person-validator.js`):
```javascript
{
  personId: 'app-1000',
  personName: 'Graham King',
  personType: 'Approved person',
  submittedRole: 'Director',
  status: 'green',           // 'green' | 'amber' | 'red' | 'not-checked'
  reason: 'Name and role match Companies House records',
  matchedOfficer: {           // null for red/not-checked
    name: 'KING, Graham',
    role: 'director'
  }
}
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (already configured) |
| Config file | `jest.config.js` |
| Quick run command | `npx jest --verbose` |
| Full suite command | `npx jest --verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CHUI-01 | Success confirmation with expandable details on match | Manual | Visual inspection of organisation page | N/A |
| CHUI-02 | Warning banner with side-by-side comparison on mismatch | Manual | Visual inspection of organisation page | N/A |
| CHUI-03 | Full CH officer list displayed on mismatch | Manual | Visual inspection of organisation page | N/A |
| CHUI-04 | Warning for dissolved/inactive company | Manual | Visual inspection of organisation page | N/A |
| CHUI-05 | Validation on approved person detail page | Manual | Navigate to org page with approved person task | N/A |
| CHUI-06 | Validation on add-person request review page | Manual | Navigate to org page with delegated person task | N/A |

**Note:** This phase is primarily UI work. The underlying validation logic is already tested (50/50 tests in Phase 8). Phase 9 testing is manual visual verification that the correct GOV.UK components render with the right data in the right states.

### Sampling Rate
- **Per task commit:** Visual check of affected page(s)
- **Per wave merge:** Full walkthrough of all validation states (match, mismatch, partial match, unavailable, dissolved)
- **Phase gate:** All 6 CHUI requirements manually verified across both surfaces

### Wave 0 Gaps
None -- no new test files needed. This phase creates template files and modifies route handlers.

## Key Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| API timeout slows page load | Medium | Low | API client has 5s timeout; session caching prevents repeat calls; try/catch ensures page renders regardless |
| Mock data doesn't cover all validation states | Low | Medium | Mock data already has active company, dissolved company, matching officers, and non-matching scenarios |
| Nunjucks template complexity | Medium | Low | Use shared include to keep logic in one place; format data in route handler, not template |
| Breaking existing approve/reject flow | Low | High | Validation is additive -- no changes to action routes or existing button links |

## Open Questions

1. **Standalone details page vs org page redirect**
   - What we know: The `GET /v2/approved-person/details` route currently redirects to the organisation page. The standalone `approved-person/details.njk` template exists but is accessed via direct navigation (e.g., from dashboard task cards).
   - What's unclear: Whether the user expects validation to appear on the standalone details page too, or only on the organisation page.
   - Recommendation: Keep the redirect. The organisation page is the primary review surface. Both CHUI-05 and CHUI-06 are satisfied by the organisation page since that's where the approve/reject/query buttons are. The standalone details page could be updated as a follow-up.

2. **Officers list data source for cached results**
   - What we know: `validateSubmission` returns `personResults` and `companyStatus` but does not include the raw officers list. The officer table needs the full list of officers.
   - What's unclear: Whether to store officers separately in the validation result or re-extract from the API result.
   - Recommendation: Store the formatted officers array alongside the validation result in session cache. Add a `officers` field to the cached data (not inside `validateSubmission` -- that function stays pure). The route handler adds this before caching.

## Sources

### Primary (HIGH confidence)
- `app/lib/person-validator.js` -- validation function signatures and return shapes (Phase 8, 337 lines, 50/50 tests passing)
- `app/lib/companies-house.js` -- API client functions, response wrapper pattern (Phase 7, tested)
- `app/routes/v2/dashboard.js` -- existing organisation route handler (lines 374-555), detail page redirects (lines 591-605)
- `app/views/v2/organisation.njk` -- existing template with org summary list, tabs, approved-person section (763 lines)
- `app/views/v2/approved-person/details.njk` -- standalone details page template (107 lines)
- `app/data/submissions.json` -- data structure with `companyNumber` field on submissions
- `app/data/mock/companies-house-mock.js` -- mock officer/profile data for development
- `.planning/phases/09-route-integration-and-validation-ui/09-CONTEXT.md` -- user decisions for this phase

### Secondary (MEDIUM confidence)
- `app/routes/v2/actions.js` -- action flow patterns, session flag conventions (confirmed no changes needed)
- `app/routes/v2/index.js` -- route registration order (confirmed no changes needed)

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all existing infrastructure
- Architecture: HIGH -- follows established route handler and template include patterns from v2
- Pitfalls: HIGH -- integration points are clearly identified; data flow is traceable through existing code

**Research date:** 2026-03-01
**Valid until:** 2026-04-01 (stable -- existing patterns are well-established)
