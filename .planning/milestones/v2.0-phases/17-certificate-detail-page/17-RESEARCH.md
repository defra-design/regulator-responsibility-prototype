# Phase 17: Certificate Detail Page - Research

**Researched:** 2026-03-17
**Domain:** GOV.UK Prototype Kit — certificate detail page with CH validation integration
**Confidence:** HIGH

## Summary

Phase 17 builds a read-only detail page for certificate of compliance review. The page assembles data from three sources: `certificates.json` (certificate record with materials and history), `submissions.json` (registration record for signer-vs-approved-person comparison), and Companies House API (signer validation). All three data sources and the rendering patterns already exist in the codebase — this phase wires them together in a new template.

The primary technical challenge is adapting the v2 Companies House validation pattern for the CoC signer context. The v2 pattern validates a `persons[]` array from a submission, but CoC certificates have a single `signer` object with a different shape (`name`, `role`, `signedDate`). The signer must be wrapped into a person-like object to pass through `validatePerson()`, and the result must be structured to match what `person-validation.njk` expects.

**Primary recommendation:** Add a GET route handler in `certificates-of-compliance.js` that looks up the certificate by `orgId`, enriches it with `getMaterialBreakdown()` and CH validation, compares the signer against the registration approved person, and renders a new `certificate-details.njk` template with four sections: header summary list, material table, signer with CH validation, and compliance history.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Full-width page layout (`govuk-grid-column-full`)
- Header uses govukSummaryList: h1 org name, then Type, Org ID, Submission date, Obligation status tag, Review status tag, Auto-approve tag (when applicable)
- Auto-approve indicator is a tag in the header summary list only (no notification banner)
- Section order: Material obligations table -> Certificate signer + CH validation -> Compliance history
- Material table columns: Material | Obligation (tonnes) | Acquired (tonnes) | Shortfall | Status tag
- Shortfall column uses signed numbers: `-270` for shortfall, `0` or small positive for met
- No totals row — overall status in header
- No special near-miss treatment — all not-met materials get same red "Not met" tag
- Status tags: green "Met" / red "Not met"
- Data adjustment: certificates.json acquiredTonnes should not show significant surplus
- Signer section: summary list with name, role, signed date, then reuse v2 person-validation.njk include
- Flag if signer differs from registration approved person via inset text
- CH unavailable fallback: govukInsetText non-blocking message
- Compliance history: simple govukTable with Year, Outcome (tag), Date reviewed, Reviewer
- History rows not clickable
- Empty history: show heading + "No previous certificates. 2024 is the first compliance year under EPR."

### Claude's Discretion
- Tag colours for review status in header (Pending, Approved, Queried, Cancelled)
- Section heading sizes and spacing between sections
- How the back link works (preserving tab/filter state)
- Responsive behaviour on narrow viewports
- Whether signer summary list uses action links or plain values

### Deferred Ideas (OUT OF SCOPE)
None
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-DET-01 | Per-material obligation table with met/not met indicators | `getMaterialBreakdown()` already returns per-material status, shortfall, surplus. Template builds govukTable rows from this array. |
| COC-DET-02 | Approved person with CH validation | Reuse `validatePerson()` + `person-validation.njk`. Signer must be wrapped to match person object shape. Session cache pattern from v2 dashboard. |
| COC-DET-03 | Compliance history showing previous outcomes | Certificate `history[]` array already contains year, outcome, dateReviewed, reviewerName. Render as govukTable. |
| COC-DET-04 | Historical certificates accessible from detail page | History table rows in certificates.json already carry year/outcome data. No drill-down needed (locked decision: rows not clickable). |
| COC-DET-05 | Header with org identity, submission date, and overall status | Certificate record has orgName, typeLabel, orgId, submissionDate, submissionStatus. `getObligationStatus()` derives met/not-met/partial. |
| COC-DET-06 | Auto-approve indicator distinguishing from manual review | `isAutoApproveCandidate()` already returns boolean. Render as tag in header summary list when true. |
</phase_requirements>

## Standard Stack

### Core (already in project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Project foundation |
| GOV.UK Frontend | v5.13.0 | Components (govukTable, govukSummaryList, govukTag, govukInsetText) | All detail page sections use standard macros |
| Express.js | (bundled) | Route handler | GET route for certificate-details |

### Supporting (already in project)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `lib/coc-utils.js` | local | getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown | Material table data enrichment |
| `lib/person-validator.js` | local | validatePerson | Signer CH validation |
| `lib/companies-house.js` | local | getCompanyProfile, getCompanyOfficers | CH API calls for signer |

No new packages needed.

## Architecture Patterns

### Recommended File Structure
```
app/
├── routes/v3/certificates-of-compliance.js   # Add GET route for certificate-details
├── views/v3/certificates-of-compliance/
│   └── certificate-details.njk               # NEW: detail page template
└── data/
    ├── certificates.json                      # Adjust acquiredTonnes (data tweak)
    └── submissions.json                       # Read-only lookup for signer comparison
```

### Pattern 1: Route Handler Data Enrichment
**What:** The route handler loads the certificate, runs all computations (material breakdown, CH validation, signer comparison), and passes flat data objects to the template. The template does zero data processing.
**When to use:** Every v3 detail page follows this pattern.
**Example:**
```javascript
router.get(detailPath, async function (req, res) {
  var orgId = req.query.orgId
  var cert = allCerts[orgId]
  if (!cert) return res.redirect(basePath)

  // Enrich
  var breakdown = getMaterialBreakdown(cert.materials)
  var obligationStatus = getObligationStatus(cert.materials)
  var autoApprove = isAutoApproveCandidate(cert)

  // CH validation for signer
  var personResult = null
  var formattedOfficers = []
  var validationResult = null
  // ... (see Code Examples below)

  // Signer vs registration approved person comparison
  var signerDiffers = false
  // ... lookup in submissions

  res.render(templatePath, {
    version: version,
    cert: cert,
    breakdown: breakdown,
    obligationStatus: obligationStatus,
    autoApprove: autoApprove,
    personResult: personResult,
    validationResult: validationResult,
    formattedOfficers: formattedOfficers,
    signerDiffers: signerDiffers
  })
})
```

### Pattern 2: Signer-to-Person Adapter
**What:** The certificate `signer` object has shape `{ name, role, signedDate }`. The `validatePerson()` function expects `{ id, name, type, role }`. A thin adapter wraps the signer.
**When to use:** When calling validatePerson for the CoC signer.
**Example:**
```javascript
// Wrap signer as a person-like object for validatePerson()
var signerAsPerson = {
  id: 'signer-' + cert.orgId,
  name: cert.signer.name,
  type: 'Approved person',  // Treat signer as approved person for CH validation
  role: cert.signer.role
}
var personResult = validatePerson(signerAsPerson, officers)
```

### Pattern 3: Session-Cached CH Validation (from v2)
**What:** CH API results are cached in `req.session.data['v3-coc-validation-results']` keyed by orgId. On subsequent visits, the cached result is used instead of re-calling the API.
**When to use:** Every time CH validation runs in a route handler.
**Key detail:** Use a v3-specific session key (`v3-coc-validation-results`) to avoid collisions with v2's `v2-validation-results`.

### Pattern 4: Cross-Version Include Reuse
**What:** The `person-validation.njk` include lives in `views/v2/includes/`. Nunjucks `{% include %}` can reference paths across version folders.
**When to use:** Reusing the CH validation UI in v3.
**Example:**
```nunjucks
{% include "v2/includes/person-validation.njk" %}
```
The include expects: `personResult`, `validationResult`, `formattedOfficers`, `showCompanyWarning`.

### Pattern 5: Signer vs Registration Approved Person Comparison
**What:** Look up the org in `submissions.json` by `orgId`, find the approved person in `persons[]`, compare names.
**When to use:** To flag when the certificate signer is not the registration approved person.
**Example:**
```javascript
var submissions = require('../../data/submissions.json')
var registration = submissions.find(s => s.orgId === cert.orgId)
var signerDiffers = false
if (registration && registration.persons) {
  var approvedPerson = registration.persons.find(p => p.type === 'Approved person')
  if (approvedPerson && approvedPerson.name !== cert.signer.name) {
    signerDiffers = true
  }
}
```

### Anti-Patterns to Avoid
- **HTML in route handlers:** Never build tag HTML in the route. Pass status strings and let the template render `govukTag`.
- **Validation in templates:** Never call `getMaterialBreakdown()` in Nunjucks. All computation happens in the route.
- **Blocking on CH failure:** Wrap CH validation in try/catch. The page must render fully without validation data.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Material obligation status | Custom status logic | `getMaterialBreakdown()` from `coc-utils.js` | Already handles all edge cases (empty materials, zero obligations) |
| CH name matching | String comparison | `validatePerson()` from `person-validator.js` | Handles titles, suffixes, CH name format ("SURNAME, Forename") |
| CH API calls | Direct fetch | `getCompanyProfile()` / `getCompanyOfficers()` | Has caching, rate limiting, mock fallback, error handling |
| Auto-approve check | Manual conditions | `isAutoApproveCandidate()` from `coc-utils.js` | Three conditions (all met + Pending + Submitted) already encapsulated |
| Officer name formatting | Template string ops | `formatOfficerName()` helper in route | Already used in v2 dashboard — copy the same local helper |

## Common Pitfalls

### Pitfall 1: Signer type mismatch with validatePerson
**What goes wrong:** `validatePerson()` checks `person.type` and skips validation for non-Approved/Delegated types, returning `not-checked` status.
**Why it happens:** Certificate signer objects don't have a `type` field.
**How to avoid:** Always set `type: 'Approved person'` on the adapter object so validation runs.
**Warning signs:** Person validation include shows nothing (the `not-checked` state renders nothing).

### Pitfall 2: Cross-version include variable scope
**What goes wrong:** The `person-validation.njk` include reads variables from the current template scope. If variable names don't match exactly, the include renders nothing or errors.
**Why it happens:** Nunjucks includes share the parent template's scope — no explicit parameter passing.
**How to avoid:** Set all four expected variables before the include: `personResult`, `validationResult`, `formattedOfficers`, `showCompanyWarning`.

### Pitfall 3: Async route handler
**What goes wrong:** CH API calls are async. If the route handler isn't declared `async` or doesn't `await` the calls, the page renders before validation completes.
**Why it happens:** Express route handlers are synchronous by default.
**How to avoid:** Declare the route handler as `async function` and `await` both `getCompanyProfile()` and `getCompanyOfficers()`.

### Pitfall 4: Non-submitted certificates reaching the detail page
**What goes wrong:** "Not submitted" certificates have no signer, no materials data, and no submission date. The template crashes on null references.
**Why it happens:** The list page links all org names to the detail page, including non-submitted orgs.
**How to avoid:** Guard all sections with `{% if cert.signer %}`, `{% if breakdown | length > 0 %}`, etc. Or redirect non-submitted orgs back to the list page in the route handler.

### Pitfall 5: certificates.json acquiredTonnes surplus data
**What goes wrong:** The CONTEXT.md specifies that met materials should not show large surpluses (producers rarely over-acquire PRNs). Current data may have inflated acquiredTonnes.
**Why it happens:** Phase 15 data generation may not have enforced tight margins.
**How to avoid:** Audit certificates.json and adjust acquiredTonnes for met materials to be equal to or marginally above obligationTonnes (0-5% surplus range).

## Code Examples

### Material Obligations Table (template)
```nunjucks
{# Build material table rows from breakdown array #}
{% set materialRows = [] %}
{% for m in breakdown %}
  {% set shortfallValue = m.obligationTonnes - m.acquiredTonnes %}
  {% set shortfallText = shortfallValue | string if shortfallValue > 0 else "0" %}
  {% if shortfallValue > 0 %}
    {% set shortfallText = "-" + shortfallValue %}
  {% endif %}

  {% set statusHtml %}
    {% if m.status == 'met' %}
      {{ govukTag({ text: "Met", classes: "govuk-tag--green" }) }}
    {% else %}
      {{ govukTag({ text: "Not met", classes: "govuk-tag--red" }) }}
    {% endif %}
  {% endset %}

  {% set materialRows = (materialRows.push([
    { text: m.materialLabel },
    { text: m.obligationTonnes | string, format: "numeric" },
    { text: m.acquiredTonnes | string, format: "numeric" },
    { text: shortfallText, format: "numeric" },
    { html: statusHtml }
  ]), materialRows) %}
{% endfor %}

{{ govukTable({
  caption: "Material obligations for " + cert.complianceYear,
  captionClasses: "govuk-table__caption--m",
  head: [
    { text: "Material" },
    { text: "Obligation (tonnes)", format: "numeric" },
    { text: "Acquired (tonnes)", format: "numeric" },
    { text: "Shortfall", format: "numeric" },
    { text: "Status" }
  ],
  rows: materialRows
}) }}
```

### Header Summary List with Status Tags (template)
```nunjucks
{% set obligationTagHtml %}
  {% if obligationStatus == 'met' %}
    {{ govukTag({ text: "Met", classes: "govuk-tag--green" }) }}
  {% elif obligationStatus == 'partial' %}
    {{ govukTag({ text: "Partial", classes: "govuk-tag--yellow" }) }}
  {% else %}
    {{ govukTag({ text: "Not met", classes: "govuk-tag--red" }) }}
  {% endif %}
{% endset %}

{% set reviewTagHtml %}
  {% if cert.reviewStatus == 'Pending' %}
    {{ govukTag({ text: "Pending", classes: "govuk-tag--blue" }) }}
  {% elif cert.reviewStatus == 'Approved' %}
    {{ govukTag({ text: "Approved", classes: "govuk-tag--green" }) }}
  {% elif cert.reviewStatus == 'Queried' %}
    {{ govukTag({ text: "Queried", classes: "govuk-tag--yellow" }) }}
  {% elif cert.reviewStatus == 'Cancelled' %}
    {{ govukTag({ text: "Cancelled", classes: "govuk-tag--red" }) }}
  {% endif %}
{% endset %}
```

### CH Validation in Route Handler
```javascript
// CH validation for signer
var personResult = null
var formattedOfficers = []
var validationResult = null

if (cert.signer && cert.companyNumber) {
  try {
    var cachedResults = req.session.data['v3-coc-validation-results'] || {}

    if (cachedResults[orgId]) {
      validationResult = cachedResults[orgId].validation
      formattedOfficers = cachedResults[orgId].officers
      personResult = cachedResults[orgId].personResult
    } else {
      var profileResult = await getCompanyProfile(cert.companyNumber)
      var officersResult = await getCompanyOfficers(cert.companyNumber)

      // Build validation result for company status
      validationResult = {
        companyStatus: buildCompanyStatus(profileResult, cert.orgName)
      }

      // Validate signer as person
      var officers = (officersResult.success && officersResult.data) ? officersResult.data.officers : []
      var signerAsPerson = {
        id: 'signer-' + cert.orgId,
        name: cert.signer.name,
        type: 'Approved person',
        role: cert.signer.role
      }
      personResult = validatePerson(signerAsPerson, officers)

      // Format officers for template
      var rawOfficers = officers || []
      for (var i = 0; i < rawOfficers.length; i++) {
        formattedOfficers.push({
          formattedName: formatOfficerName(rawOfficers[i].name),
          role: rawOfficers[i].role,
          appointedOn: rawOfficers[i].appointedOn
        })
      }

      // Add formatted matched name
      if (personResult && personResult.matchedOfficer) {
        personResult.formattedMatchedName = formatOfficerName(personResult.matchedOfficer.name)
      }

      // Cache
      if (!req.session.data['v3-coc-validation-results']) {
        req.session.data['v3-coc-validation-results'] = {}
      }
      req.session.data['v3-coc-validation-results'][orgId] = {
        validation: validationResult,
        officers: formattedOfficers,
        personResult: personResult
      }
    }
  } catch (err) {
    console.error('CH validation error for CoC signer:', err.message)
    validationResult = null
    formattedOfficers = []
    personResult = null
  }
}
```

### Compliance History Table (template)
```nunjucks
<h2 class="govuk-heading-m">Compliance history</h2>

{% if cert.history and cert.history | length > 0 %}
  {% set historyRows = [] %}
  {% for h in cert.history %}
    {% set outcomeHtml %}
      {% if h.outcome == 'Approved' %}
        {{ govukTag({ text: "Approved", classes: "govuk-tag--green" }) }}
      {% elif h.outcome == 'Queried' %}
        {{ govukTag({ text: "Queried", classes: "govuk-tag--yellow" }) }}
      {% elif h.outcome == 'Cancelled' %}
        {{ govukTag({ text: "Cancelled", classes: "govuk-tag--red" }) }}
      {% endif %}
    {% endset %}
    {% set historyRows = (historyRows.push([
      { text: h.year },
      { html: outcomeHtml },
      { text: h.dateReviewed },
      { text: h.reviewerName }
    ]), historyRows) %}
  {% endfor %}

  {{ govukTable({
    head: [
      { text: "Year" },
      { text: "Outcome" },
      { text: "Date reviewed" },
      { text: "Reviewer" }
    ],
    rows: historyRows
  }) }}
{% else %}
  <p class="govuk-body">No previous certificates. 2024 is the first compliance year under EPR.</p>
{% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| v2 multi-tab org page | v3 single-purpose detail pages | v3 scaffold | Detail page focuses on one feature area, simpler templates |
| `validateSubmission()` for full submission | `validatePerson()` for single signer | This phase | Only need single-person validation, not full submission |
| v2-validation-results session key | v3-coc-validation-results session key | This phase | Prevents cross-version cache collisions |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (GOV.UK Prototype Kit) |
| Config file | none |
| Quick run command | `npm run dev` then visit `/v3/certificates-of-compliance/certificate-details?orgId=123456` |
| Full suite command | Manual walkthrough of all page states |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-DET-01 | Material table with 6 materials and met/not-met tags | manual | Visit `?orgId=606162` (6 materials, mixed status) | N/A |
| COC-DET-02 | Signer with CH validation | manual | Visit `?orgId=123456` (has companyNumber, signer matches submission AP) | N/A |
| COC-DET-03 | Compliance history shows previous outcomes | manual | Visit `?orgId=123456` (has history array) | N/A |
| COC-DET-04 | Historical certificates accessible | manual | History table rows visible with year/outcome | N/A |
| COC-DET-05 | Header with org identity and status | manual | Visit any submitted cert, check header summary list | N/A |
| COC-DET-06 | Auto-approve indicator | manual | Visit `?orgId=123456` (all met + Pending + Submitted = auto-approve) | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` and load detail page for 3 test orgs (auto-approve, partial, queried)
- **Per wave merge:** Check all 6 requirements against 4 cert states (auto-approve, partial/not-met, queried, cancelled)
- **Phase gate:** All 6 requirements verified manually before `/gsd:verify-work`

### Wave 0 Gaps
None — no automated test infrastructure in this prototype project. Manual testing only.

## Open Questions

1. **Shortfall calculation direction**
   - What we know: CONTEXT.md says shortfall uses signed numbers: `-270` for shortfall. `getMaterialBreakdown()` returns `shortfall` as a positive number (obligation - acquired when not met).
   - What's unclear: The template must negate the shortfall value and prefix with `-` for not-met rows. For met rows, the shortfall column should show `0` (not the surplus).
   - Recommendation: In the template, display `-{shortfall}` for not-met materials and `0` for met materials. Do not show surplus values in the shortfall column.

2. **Back link state preservation**
   - What we know: The list page has three tabs (review, tracking, completed) with per-tab filters and pagination.
   - What's unclear: How to preserve the active tab and filter state when returning from the detail page.
   - Recommendation: Use `javascript:window.history.back()` for the back link (standard GOV.UK pattern). The browser preserves the previous page state including tab selection.

## Sources

### Primary (HIGH confidence)
- `app/lib/coc-utils.js` — Verified getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown function signatures and return shapes
- `app/lib/person-validator.js` — Verified validatePerson expects `{ id, name, type, role }` and returns `{ status, reason, matchedOfficer, ... }`
- `app/lib/companies-house.js` — Verified getCompanyProfile/getCompanyOfficers API with mock fallback
- `app/views/v2/includes/person-validation.njk` — Verified expected variables: personResult, validationResult, formattedOfficers, showCompanyWarning
- `app/routes/v2/dashboard.js` — Verified session caching pattern for CH validation results
- `app/data/certificates.json` — Verified data shape: orgId-keyed, signer object, materials object, history array
- `app/data/submissions.json` — Verified persons array with type field for approved person comparison
- `app/routes/v3/certificates-of-compliance.js` — Verified registerCocRoutes pattern, existing imports, basePath conventions

### Secondary (MEDIUM confidence)
- `app/views/v3/manage-registration/org-registration-details.njk` — Reference for v3 detail page template structure (header + summary lists + action buttons)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already in use, no new dependencies
- Architecture: HIGH — all patterns directly observed in existing v2/v3 codebase
- Pitfalls: HIGH — identified from actual code inspection (validatePerson type check, async handlers, null guards)

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable — internal prototype, no external dependency changes)
