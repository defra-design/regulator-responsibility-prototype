# Phase 18: Certificate Actions - Research

**Researched:** 2026-03-17
**Domain:** GOV.UK Prototype Kit session-based action flows (approve, query, cancel)
**Confidence:** HIGH

## Summary

Phase 18 adds three certificate actions (approve, query, cancel) to the existing CoC feature in v3. The codebase already has all the foundation pieces: session flag pattern pre-wired in the detail route (lines 408-416), banner placeholders in the detail template, `getMaterialBreakdown()` for query form checkboxes, and the v3 grant/refuse flows as direct structural precedents.

The core challenge is straightforward: three POST handlers, two GET form pages (query and cancel -- approve uses a confirm-button page), session-based status overrides so the list page reflects actions within the session, and template updates to show action buttons and action details. All patterns exist in the codebase already.

**Primary recommendation:** Follow the existing v3 refuse-reg pattern (single form page, POST sets flag, redirect to detail) for query and cancel. Follow the grant-reg confirm-button pattern for approve (no yes/no radio per CONTEXT.md). Use session overrides keyed by orgId to temporarily change reviewStatus for list display.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Three action buttons below header summary list on detail page -- green primary "Approve", grey secondary "Query", red warning "Cancel"
- Buttons appear between the header summary list and the material obligations table
- Approve flow: separate confirm page with heading "Are you sure you want to approve this certificate for [OrgName]?", single green "Approve certificate" button + Cancel link. No yes/no radio
- Query form: single page with material checkboxes + required free-text reason + "Send query" button. No check-your-answers step
- Material checkboxes always shown regardless of obligation status; not-met materials pre-selected
- Each checkbox label shows material name and shortfall amount (e.g., "Plastic -- shortfall of 270 tonnes")
- Required free-text reason below checkboxes using govukCharacterCount
- Cancel form: single page with required free-text reason (govukCharacterCount) + yes/no radio "Do you want to request a re-submission?" + red "Cancel certificate" button. No check-your-answers step
- Re-submission requested is a visual indicator only -- no actual re-submission flow
- Review status stays "Cancelled" -- no fourth "Awaiting re-submission" status
- Redirect to detail page with success banner after any action (pre-wired session flags)
- Banner text includes email note: "Certificate approved for [OrgName]. The organisation has been notified by email."
- Query/cancel details section on detail page between header summary and material table
- Session-only status override for list page; JSON data unchanged
- COC-ACT-04 (sorting) already implemented in Phase 16 -- no changes needed

### Claude's Discretion
- Exact contextual actions shown per review status (e.g., what actions appear on approved/queried/cancelled certificates)
- Character count limit for reason textareas
- Page heading wording for query and cancel pages
- How the back link on action pages works (detail page URL with orgId)
- Whether the "date actioned" shown in the query/cancel details section uses a hardcoded "today" or derives from session

### Deferred Ideas (OUT OF SCOPE)
- Query response tracking (QRT-01, QRT-02)
- Re-submission flow -- only the "Re-submission requested" indicator is in scope
- Batch approve from list page

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-ACT-01 | Approve action -- session flag set, redirect to detail page with success banner | Pre-wired flags in route (line 409) and template (lines 21-27); grant-reg pattern for confirm page |
| COC-ACT-02 | Query action -- notes form with material checkboxes and free-text reason | getMaterialBreakdown() provides checkbox data; refuse-reg pattern for form; govukCharacterCount + govukCheckboxes macros |
| COC-ACT-03 | Cancel action -- notes form with free-text reason and re-submission option | refuse-reg pattern for form; govukRadios for re-submission yes/no |
| COC-ACT-04 | Certificates with all obligations met sorted first on review tab | Already implemented in getReviewCertificates() (Phase 16) -- no work needed |
| COC-ACT-05 | After action, regulator sees status change on detail then returns to list | Session override mechanism changes cert.reviewStatus for template rendering |
| COC-ACT-06 | Approved/queried/cancelled certificates show updated status on list page | Session override checked in getReviewCertificates/getCompletedCertificates helpers |
| COC-ACT-07 | Queried certs show query reason; cancelled certs show cancellation reason and re-submission status | Session data stored at keyed location, read by detail template |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | 13.18.1 | Application framework | Project standard |
| GOV.UK Frontend | 5.13.0 | UI components (govukButton, govukCheckboxes, govukCharacterCount, govukRadios, govukNotificationBanner) | Project standard |
| Express.js | (bundled) | Route handlers for GET/POST action flows | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| coc-utils.js | N/A | getMaterialBreakdown() for query form checkboxes | Building query form checkbox items |
| coc-filtering.js | N/A | Tab filtering functions | If session overrides need to integrate with existing filter logic |

No new packages needed. All functionality uses existing GOV.UK macros and project utilities.

## Architecture Patterns

### New Files
```
app/
├── views/v3/certificates-of-compliance/
│   ├── approve-certificate.njk      # Confirm page (button-only, no form fields)
│   ├── query-certificate.njk        # Checkboxes + character count form
│   └── cancel-certificate.njk       # Character count + radios form
└── routes/v3/certificates-of-compliance.js  # Extended with 5 new route handlers
```

### Pattern 1: Session Flag Action Flow (existing v3 pattern)
**What:** POST handler sets a session flag keyed by orgId, redirects to detail page. GET handler reads flag, passes to template, deletes flag.
**When to use:** All three actions (approve, query, cancel).
**Example (from existing codebase):**
```javascript
// POST: Set flag and redirect
router.post('/certificates-of-compliance/approve-certificate', function (req, res) {
  var orgId = req.body.orgId
  req.session.data['coc-just-approved'] = orgId
  res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
})

// GET: Already pre-wired in detail route (lines 408-416)
var showApprovalBanner = req.session.data['coc-just-approved'] === orgId
if (showApprovalBanner) delete req.session.data['coc-just-approved']
```

### Pattern 2: Session Status Override (new for this phase)
**What:** After an action, store the new reviewStatus in session keyed by orgId. List page helpers check session before using JSON data.
**When to use:** Making actioned certificates appear with correct status on list and detail pages without modifying JSON.
**Example:**
```javascript
// In POST handler (e.g., approve)
if (!req.session.data['coc-status-overrides']) {
  req.session.data['coc-status-overrides'] = {}
}
req.session.data['coc-status-overrides'][orgId] = {
  reviewStatus: 'Approved',
  actionDate: '17 Mar 2026'
}

// In getReviewCertificates / getCompletedCertificates / detail route
// Check session overrides and apply before filtering
```

### Pattern 3: Confirm-Button Page (approve)
**What:** Simple page with heading, single primary button, and cancel link. No form fields.
**When to use:** Approve action where the regulator has already reviewed evidence.
**Example (based on CONTEXT.md decision -- NOT the grant-reg yes/no radio pattern):**
```nunjucks
<h1 class="govuk-heading-l">Are you sure you want to approve this certificate for {{ cert.orgName }}?</h1>
<form method="post" action="approve-certificate">
  <input type="hidden" name="orgId" value="{{ cert.orgId }}">
  <div class="govuk-button-group">
    {{ govukButton({ text: "Approve certificate" }) }}
    <a class="govuk-link" href="/v3/certificates-of-compliance/certificate-details?orgId={{ cert.orgId }}">Cancel</a>
  </div>
</form>
```

### Pattern 4: Action Form Page (query / cancel)
**What:** Form with input fields, single action button, and cancel link. Based on refuse-reg.njk pattern.
**When to use:** Query and cancel actions that capture reason text and options.

### Anti-Patterns to Avoid
- **Modifying certificates.json** -- all status changes are session-only. The JSON data file never changes at runtime in this prototype.
- **Building HTML in route handlers** -- CLAUDE.md hard rule. Pass raw data to templates; let Nunjucks render.
- **Using `{% from %}` imports** -- GOV.UK macros are globally available in Prototype Kit v13+. The refuse-reg.njk has a stale import that should not be copied.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Material checkboxes | Manual HTML checkboxes | `govukCheckboxes` macro with dynamically built items array | Accessibility, error handling, checked state |
| Character-limited textarea | Custom textarea with JS counter | `govukCharacterCount` macro | Built-in counter, ARIA live announcements |
| Success banners | Custom notification HTML | `govukNotificationBanner` with `type: "success"` | Already pre-wired in template |
| Button hierarchy | Custom styled buttons | `govukButton` with `classes: "govuk-button--warning"` / `"govuk-button--secondary"` | GOV.UK button group pattern |

## Common Pitfalls

### Pitfall 1: Session Override Not Applied to Both List Helpers
**What goes wrong:** Actioned certificate appears in review tab (still Pending in JSON) instead of moving to completed tab.
**Why it happens:** Only `getCompletedCertificates` checks session overrides, but `getReviewCertificates` still sees the cert as Pending.
**How to avoid:** Both `getReviewCertificates` AND `getCompletedCertificates` must check `coc-status-overrides` session data. Review helper must EXCLUDE overridden certs; completed helper must INCLUDE them.
**Warning signs:** Actioned cert appears on both tabs simultaneously.

### Pitfall 2: Session Data Not Passed to Detail Template
**What goes wrong:** Query/cancel details section never renders because the action data is in session but not passed via `res.render()`.
**Why it happens:** The detail route only passes the certificate JSON object, not the session action data.
**How to avoid:** Detail route must check `coc-status-overrides[orgId]` and pass action data (reason, queried materials, re-submission flag) alongside the cert object.

### Pitfall 3: Back Link on Action Pages
**What goes wrong:** Using `javascript:window.history.back()` causes problems when the user navigates back after a POST redirect.
**Why it happens:** History stack includes the POST response.
**How to avoid:** Use explicit href back to the detail page: `/v3/certificates-of-compliance/certificate-details?orgId={{ orgId }}`. This is the established pattern in refuse-reg.njk.

### Pitfall 4: Checkbox Pre-selection for Query Form
**What goes wrong:** All materials checked by default instead of only not-met materials.
**Why it happens:** Forgetting to conditionally set `checked: true` based on material status.
**How to avoid:** Build checkbox items array from `getMaterialBreakdown()`, setting `checked: true` only when `m.status === 'not-met'`.

### Pitfall 5: Stale Nunjucks Import in Template
**What goes wrong:** Template includes `{% from "govuk/components/..." import ... %}` which is unnecessary in Prototype Kit v13+ and may cause path resolution issues.
**Why it happens:** Copying from refuse-reg.njk which has a stale import line.
**How to avoid:** Do not include `{% from %}` statements. Macros are globally available.

## Code Examples

### Action Buttons on Detail Page (between header summary and material table)
```nunjucks
{# Only show action buttons for Pending certificates #}
{% if cert.reviewStatus == 'Pending' %}
  <div class="govuk-button-group govuk-!-margin-bottom-6">
    {{ govukButton({
      text: "Approve",
      href: "/" + version + "/certificates-of-compliance/approve-certificate?orgId=" + cert.orgId
    }) }}
    {{ govukButton({
      text: "Query",
      href: "/" + version + "/certificates-of-compliance/query-certificate?orgId=" + cert.orgId,
      classes: "govuk-button--secondary"
    }) }}
    {{ govukButton({
      text: "Cancel",
      href: "/" + version + "/certificates-of-compliance/cancel-certificate?orgId=" + cert.orgId,
      classes: "govuk-button--warning"
    }) }}
  </div>
{% endif %}
```

### Building Checkbox Items from Material Breakdown
```javascript
// In query-certificate GET route
var breakdown = getMaterialBreakdown(cert.materials)
var checkboxItems = breakdown.map(function (m) {
  var label = m.materialLabel
  if (m.status === 'not-met') {
    label += ' — shortfall of ' + m.shortfall + ' tonnes'
  }
  return {
    value: m.materialKey,
    text: label,
    checked: m.status === 'not-met'
  }
})
```

### Session Override Application in Helper
```javascript
function getReviewCertificates (allCerts, sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(allCerts)

  // Exclude certs that have been actioned in this session
  var review = certs.filter(function (cert) {
    var override = overrides[cert.orgId]
    if (override && override.reviewStatus !== 'Pending') return false
    return cert.submissionStatus !== 'Not submitted' && cert.reviewStatus === 'Pending'
  })
  // ... rest of enrichment unchanged
}
```

### Query/Cancel Details Section on Detail Page
```nunjucks
{# Show action details for queried/cancelled certificates #}
{% if actionData %}
  <div class="govuk-!-margin-bottom-6">
    {% if actionData.reviewStatus == 'Queried' %}
      <h2 class="govuk-heading-m">Query details</h2>
      {{ govukSummaryList({
        rows: [
          { key: { text: "Queried materials" }, value: { text: actionData.queriedMaterialLabels } },
          { key: { text: "Reason" }, value: { text: actionData.reason } },
          { key: { text: "Date queried" }, value: { text: actionData.actionDate } }
        ]
      }) }}
    {% elif actionData.reviewStatus == 'Cancelled' %}
      <h2 class="govuk-heading-m">Cancellation details</h2>
      {# Build rows dynamically to include re-submission if requested #}
    {% endif %}
  </div>
{% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| grant-reg uses yes/no radios | Phase 18 approve uses confirm-button only | CONTEXT.md decision | Simpler approve flow, faster processing |
| refuse-reg has stale `{% from %}` import | Prototype Kit v13+ auto-registers macros | v13 upgrade | Do not copy the import line |

## Open Questions

1. **Contextual actions for already-actioned certificates**
   - What we know: CONTEXT.md says approved certs could show "Revoke", queried could show "Re-review"
   - What's unclear: Exact button set per status -- this is Claude's discretion
   - Recommendation: Keep minimal for prototype. Approved: no further actions (or a single "Revoke" secondary button). Queried: "Approve" and "Cancel" buttons (re-review path). Cancelled: no further actions (or "Re-open" secondary button). This keeps it simple while showing the concept.

2. **Character count limit**
   - What we know: CONTEXT.md says govukCharacterCount, Claude's discretion on limit
   - Recommendation: 500 characters, matching refuse-reg.njk precedent

3. **Date actioned display**
   - What we know: Claude's discretion
   - Recommendation: Hardcode "17 March 2026" (today's date as static string) in session data at action time. Simpler than date formatting logic for a prototype.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype) |
| Config file | None |
| Quick run command | `npm run dev` then manual walkthrough |
| Full suite command | Manual end-to-end walkthrough of all 3 action flows |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-ACT-01 | Approve sets flag, redirects with banner | manual | Browse to cert detail, click Approve, confirm | N/A |
| COC-ACT-02 | Query form with checkboxes + reason | manual | Browse to cert detail, click Query, fill form, submit | N/A |
| COC-ACT-03 | Cancel form with reason + re-submission radio | manual | Browse to cert detail, click Cancel, fill form, submit | N/A |
| COC-ACT-04 | Met certs sorted first on review tab | manual | Check review tab order | Already done (Phase 16) |
| COC-ACT-05 | Status change visible on detail page after action | manual | Complete action, check detail page review status tag | N/A |
| COC-ACT-06 | Status change visible on list page | manual | Complete action, navigate to list, check completed tab | N/A |
| COC-ACT-07 | Query/cancel details shown on detail page | manual | Query a cert, revisit detail, check details section | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + manual walkthrough of changed flow
- **Per wave merge:** Full walkthrough of all 3 action types
- **Phase gate:** All 7 requirements verified via manual browser testing

### Wave 0 Gaps
None -- no automated test infrastructure in this prototype project.

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/certificates-of-compliance.js` -- existing route structure, pre-wired session flags (lines 408-416), helper functions
- `app/routes/v3/manage-registration.js` lines 420-505 -- grant/refuse pattern (session flag, POST redirect, reason capture)
- `app/views/v3/certificates-of-compliance/certificate-details.njk` -- existing detail template with banner placeholders
- `app/views/v3/manage-registration/refuse-reg.njk` -- form page pattern (character count, button group, cancel link)
- `app/views/v3/manage-registration/grant-reg.njk` -- confirm page pattern (radios, but CONTEXT.md overrides to button-only)
- `app/lib/coc-utils.js` -- getMaterialBreakdown() returns materialKey, materialLabel, status, shortfall per material
- `app/data/certificates.json` -- certificate data structure with reviewStatus, materials, orgId

### Secondary (MEDIUM confidence)
- CLAUDE.md project conventions -- session flag pattern, separation of concerns, no HTML in routes, govuk-button-group pattern

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all existing project patterns
- Architecture: HIGH -- direct extension of existing routes/templates with established patterns
- Pitfalls: HIGH -- identified from direct codebase inspection of actual helper functions and template structure

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable -- internal prototype, no external dependency changes)
