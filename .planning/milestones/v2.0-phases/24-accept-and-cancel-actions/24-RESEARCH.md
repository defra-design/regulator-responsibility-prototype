# Phase 24: Accept and cancel actions - Research

**Researched:** 2026-03-24
**Domain:** GOV.UK Prototype Kit session-based action workflows
**Confidence:** HIGH

## Summary

Phase 24 adds accept and cancel actions to the MVP certificate detail page. The exploration prototype already has working accept/cancel routes and templates in `app/routes/v3/certificates-of-compliance.js` (lines 988-1090) and corresponding `.njk` files. The MVP route module (`mvp-coc.js`) already has `SESSION_KEYS.STATUS_OVERRIDES` and an `enrichCertificates` function that applies overrides -- Phase 24 only needs to write to that override object.

The work is constrained: 4 new route handlers (GET/POST for accept and cancel), 2 new view templates, modifications to the existing detail page template, and 2 new session keys for success banners. No new libraries, no data schema changes, no new utilities. The resubmission simulation (D-09/D-10) resets `reviewStatus` to `'Pending'` with a `resubmission: true` flag, which `enrichCertificates` already handles since it reads overrides keyed by `orgId`.

**Primary recommendation:** Adapt the exploration templates and route handlers to the MVP namespace, using the established session override pattern and `mvp-coc-` prefixed session keys.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- D-01: Accept and Cancel buttons appear on the detail page below the certificate summary, visible only when `reviewStatus === 'Pending'` (or `'Accepted'` for cancel-after-acceptance per ACTION-05)
- D-02: Accept is a green primary button. Cancel is a red warning-style button. Both link to separate confirmation pages.
- D-03: After action completes, redirect back to the detail page with a green `govukNotificationBanner` success banner. Buttons disappear since status has changed.
- D-04: One cancel flow for all cancellation types (before acceptance, after acceptance, resubmissions) -- same page, same form
- D-05: Simplified cancellation reasons (3 radios): "Data issue", "Incorrect signer", "Other"
- D-06: Character count text area for note to the organisation (included in notification)
- D-07: `govukWarningText` on the cancel page: "Cancelling this submission will send a notification to the organisation explaining the reason."
- D-08: Simple confirmation page: "Are you sure you want to accept this [certificate/statement] for [org name]?" with Accept button and Cancel link
- D-09: After cancellation, the certificate's `reviewStatus` resets to `'Pending'` (simulating producer resubmission). It reappears in the "Awaiting review" tab.
- D-10: Resubmitted certificates show a visual indicator (tag or badge) so regulators know it's not a first submission. Track resubmission state in session overrides.
- D-11: Each accept/cancel action records regulator ID (from `currentUser`), date, and timestamp in the session override object. Satisfies REG-02 without requiring a database.
- D-12: Accept success: "Certificate accepted" / "Statement accepted" (using docType)
- D-13: Cancel success: "Submission cancelled"

### Claude's Discretion
- Session override data structure for tracking resubmission state and action history
- Exact button placement and styling within the detail page layout
- How to visually distinguish resubmitted certificates (tag text, colour)
- Whether to add the action timestamp to the detail page summary list after an action

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ACTION-01 | Regulator can accept a declaration of compliance or non-compliance | Accept confirmation page + POST handler writing `reviewStatus: 'Accepted'` to session overrides |
| ACTION-02 | Regulator can accept a resubmitted declaration | Same accept flow works for resubmissions -- `enrichCertificates` reads latest override regardless of resubmission state |
| ACTION-03 | Regulator can cancel a declaration before acceptance, with a reason | Cancel page with 3 radios + character count; POST writes `reviewStatus: 'Cancelled'` with reason and note |
| ACTION-04 | Regulator can cancel a resubmitted declaration before acceptance | Same cancel flow -- no distinction needed since the form is identical |
| ACTION-05 | Regulator can cancel after previous acceptance, with a reason | Detail page shows cancel button when `reviewStatus === 'Accepted'`; same cancel POST handler |
| ACTION-06 | Regulator is shown a cancellation notification will be sent | `govukWarningText` on cancel page with notification warning text |
| REG-02 | Regulator ID, date, and timestamp recorded for each action | Override object stores `reviewedBy` (from `currentUser.name`), `actionDate` (from `todayFormatted()`) |

</phase_requirements>

## Project Constraints (from CLAUDE.md)

- **No `{% from %}` imports** -- GOV.UK macros are globally available in Prototype Kit v13+
- **Never build HTML in route files** -- pass raw data to templates
- **POST handlers must redirect** -- never render directly from POST
- **Always include version prefix in `res.redirect()`** -- use `'/' + version + '/path'`
- **Use `govuk-button-group`** wrapper for button groups
- **Session flags for banners** -- set flag, redirect, display, delete flag
- **Input naming** -- `lowercase-with-hyphens`
- **Sentence case** for all headings
- **Use GOV.UK macros** not raw HTML for components
- **No server-side validation** in prototype -- no error summary needed

## Standard Stack

No new libraries needed. Phase 24 uses only what is already installed.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Already installed; auto-serves GET routes |
| GOV.UK Frontend | v5.13.0 | Components | govukButton, govukRadios, govukCharacterCount, govukWarningText, govukNotificationBanner, govukTag |
| Express.js | (bundled) | Routing | POST handlers for accept/cancel |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| coc-utils.js | local | `getMaterialBreakdown` | Already used by `enrichCertificates` |

## Architecture Patterns

### File structure (new and modified files)

```
app/
├── routes/v3/mvp-coc.js                          # ADD: 4 route handlers (GET/POST accept, GET/POST cancel)
├── views/v3/mvp/coc/
│   ├── certificate-details.njk                    # MODIFY: add action buttons, success banner, resubmission tag, audit rows
│   ├── accept-certificate.njk                     # NEW: accept confirmation page
│   └── cancel-certificate.njk                     # NEW: cancel form page
```

### Pattern 1: Session override write (accept)

**What:** POST handler writes accept decision to session overrides keyed by orgId.
**When to use:** Accept action.

```javascript
// Source: exploration route lines 1006-1034, adapted for MVP namespace
router.post('/mvp/coc/accept-certificate', function (req, res) {
  var orgId = req.body.orgId
  // ... validate orgId exists in certificatesData ...

  var currentUser = req.session.data['currentUser']
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
    reviewStatus: 'Accepted',
    reviewedBy: (currentUser && currentUser.name) || 'Current user',
    actionDate: todayFormatted()
  }

  // Success banner flag
  req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId

  res.redirect('/' + version + '/mvp/coc/certificate-details?orgId=' + orgId)
})
```

### Pattern 2: Session override write (cancel with resubmission reset)

**What:** POST handler writes cancellation, then immediately resets to Pending with resubmission flag.
**When to use:** Cancel action.

```javascript
// Key difference from exploration: D-09 says cancellation RESETS to Pending
// So we write: reviewStatus = 'Pending', resubmission = true
// This means the cert reappears in "Awaiting review" tab automatically
router.post('/mvp/coc/cancel-certificate', function (req, res) {
  var orgId = req.body.orgId
  // ... validate ...

  var currentUser = req.session.data['currentUser']
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
    reviewStatus: 'Pending',       // D-09: resets to Pending
    resubmission: true,            // D-10: flag for visual indicator
    reviewedBy: (currentUser && currentUser.name) || 'Current user',
    actionDate: todayFormatted(),
    cancelReason: reasonLabel,
    cancelNote: req.body['cancel-note'] || ''
  }

  req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
  res.redirect('/' + version + '/mvp/coc/certificate-details?orgId=' + orgId)
})
```

### Pattern 3: Success banner display and clear

**What:** Detail page GET handler reads success flag, passes to template, deletes flag.
**When to use:** After redirect from accept/cancel POST.

```javascript
// In GET /mvp/coc/certificate-details handler:
var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

res.render(version + '/mvp/coc/certificate-details', {
  cert: cert,
  acceptSuccess: acceptSuccess === orgId,
  cancelSuccess: cancelSuccess === orgId,
  // ... other vars
})
```

### Pattern 4: Button visibility logic (template)

**What:** Nunjucks conditionals control which buttons appear based on `reviewStatus`.
**When to use:** Detail page template.

```nunjucks
{# Below the certificate summary list #}
{% if cert.reviewStatus == 'Pending' %}
  <div class="govuk-button-group govuk-!-margin-bottom-6">
    {{ govukButton({
      text: "Accept " + docTypeLower,
      href: "/" + version + "/mvp/coc/accept-certificate?orgId=" + cert.orgId
    }) }}
    {{ govukButton({
      text: "Cancel submission",
      classes: "govuk-button--warning",
      href: "/" + version + "/mvp/coc/cancel-certificate?orgId=" + cert.orgId
    }) }}
  </div>
{% elif cert.reviewStatus == 'Accepted' %}
  <div class="govuk-button-group govuk-!-margin-bottom-6">
    {{ govukButton({
      text: "Cancel submission",
      classes: "govuk-button--warning",
      href: "/" + version + "/mvp/coc/cancel-certificate?orgId=" + cert.orgId
    }) }}
  </div>
{% endif %}
```

### Pattern 5: Date formatting helper

**What:** `todayFormatted()` function for human-readable dates.
**When to use:** Every action that records a timestamp.

```javascript
// Source: exploration route line 32-34
// Must be added to mvp-coc.js since it's a local function
function todayFormatted () {
  return new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}
```

### Anti-Patterns to Avoid
- **Writing HTML in routes:** Never construct banner HTML or button HTML in route files. Pass `acceptSuccess` / `cancelSuccess` booleans and let the template render.
- **Rendering from POST:** Always redirect after POST. The success banner pattern handles display via session flags.
- **Forgetting version prefix:** `res.redirect('/mvp/coc/...')` will break. Must use `'/' + version + '/mvp/coc/...'`.
- **Overwriting override without preserving resubmission flag:** When accepting a resubmitted cert, the override should preserve `resubmission: true` so the tag still shows.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Success notifications | Custom alert HTML | `govukNotificationBanner` with `type: "success"` | Handles role="alert", focus management, styling |
| Character counting | Custom JS counter | `govukCharacterCount` macro | Accessible, aria-live, handles edge cases |
| Warning presentation | Custom warning div | `govukWarningText` macro | Provides screenreader "Warning" text, icon |
| Date formatting | Manual string concatenation | `toLocaleDateString('en-GB', ...)` | Handles month names, locale correctly |
| Status tags | Custom styled spans | `govukTag` with colour classes | Consistent Design System styling |

## Common Pitfalls

### Pitfall 1: Cancel resubmission status confusion
**What goes wrong:** Setting `reviewStatus: 'Cancelled'` instead of `'Pending'` after cancellation means the cert goes to "Completed" tab instead of "Awaiting review".
**Why it happens:** The exploration prototype sets status to `'Cancelled'` and has a separate resubmission mechanism. The MVP (D-09) simplifies this by resetting to `'Pending'` directly.
**How to avoid:** The cancel POST handler MUST set `reviewStatus: 'Pending'` (not `'Cancelled'`). The `resubmission: true` flag tracks that it was previously cancelled.
**Warning signs:** After cancelling, cert appears in "Completed" tab instead of "Awaiting review".

### Pitfall 2: Success banner showing on wrong certificate
**What goes wrong:** Banner shows on every detail page visit, not just the one that was actioned.
**Why it happens:** Session flag stores orgId but template doesn't check it matches current cert.
**How to avoid:** Compare the session flag value (orgId) to the current cert's orgId before displaying banner. Delete the flag in the GET handler regardless.
**Warning signs:** Visiting any cert detail page after an action shows the banner.

### Pitfall 3: Accept button on resubmitted cancelled cert calls accept but override still has cancel data
**What goes wrong:** After cancellation resets to Pending, accepting the resubmission should create a clean override but old cancel fields (cancelReason, cancelNote) persist.
**Why it happens:** `Object.assign` merges over existing object keys but doesn't remove old ones.
**How to avoid:** Replace the entire override object on accept (don't merge). Write a fresh object with only accept-relevant fields.
**Warning signs:** After accepting a resubmitted cert, the summary still shows cancel reason.

### Pitfall 4: enrichCertificates not propagating resubmission flag
**What goes wrong:** Template can't show resubmission tag because `enrichCertificates` only copies `reviewStatus`, `reviewedBy`, `reviewDate` from overrides.
**Why it happens:** The function in mvp-coc.js (line 41-43) only merges three specific fields.
**How to avoid:** Update `enrichCertificates` to also copy `resubmission` flag from the override.
**Warning signs:** Purple "Resubmitted" tag never appears.

### Pitfall 5: govukButton href vs form submission confusion
**What goes wrong:** Using `govukButton` with `href` on the detail page makes them links (GET), but the accept/cancel pages submit via POST forms. This is correct -- buttons on detail page are navigation links, buttons on action pages are form submits.
**Why it happens:** Mixing up which buttons are links and which are form submits.
**How to avoid:** Detail page: `govukButton` with `href` (links to action pages). Action pages: `govukButton` inside `<form>` without `href` (submits the form).

## Code Examples

### Success banner in template

```nunjucks
{# Source: GOV.UK Design System notification banner pattern #}
{% if acceptSuccess %}
  {{ govukNotificationBanner({
    type: "success",
    text: docType + " accepted"
  }) }}
{% elif cancelSuccess %}
  {{ govukNotificationBanner({
    type: "success",
    text: "Submission cancelled"
  }) }}
{% endif %}
```

### Resubmission tag in summary list

```nunjucks
{# Source: UI-SPEC resubmission indicator specification #}
{% set resubmissionRow = [] %}
{% if cert.resubmission %}
  {% set resubTagHtml %}
    {{ govukTag({ text: "Resubmitted", classes: "govuk-tag--purple" }) }}
  {% endset %}
  {% set resubmissionRow = [{
    key: { text: "Resubmission" },
    value: { html: resubTagHtml }
  }] %}
{% endif %}
```

### Audit trail rows in summary list

```nunjucks
{# Source: D-11, UI-SPEC audit trail specification #}
{% set auditRows = [] %}
{% if cert.reviewedBy %}
  {% set auditRows = [
    { key: { text: "Reviewed by" }, value: { text: cert.reviewedBy } },
    { key: { text: "Review date" }, value: { text: cert.reviewDate } }
  ] %}
{% endif %}
```

### Cancel reason mapping

```javascript
// Source: D-05, simplified from exploration 5 options to 3
var reasonLabels = {
  'data-issue': 'Data issue',
  'incorrect-signer': 'Incorrect signer',
  'other': 'Other'
}
```

### SESSION_KEYS additions

```javascript
// Source: UI-SPEC session keys table
var SESSION_KEYS = {
  SORT_BY: 'mvp-coc-sort-by',
  SUCCESS_BANNER: 'mvp-coc-success-banner',
  TAB: 'mvp-coc-tab',
  SEARCH: 'mvp-coc-search',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  ACCEPT_SUCCESS: 'mvp-coc-accept-success',    // NEW
  CANCEL_SUCCESS: 'mvp-coc-cancel-success'     // NEW
}
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype) |
| Config file | none |
| Quick run command | `npm run dev` then manual verification |
| Full suite command | Manual walkthrough of all action paths |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ACTION-01 | Accept first submission, status changes to Accepted | manual | Browse to Pending cert, click Accept, confirm, verify banner and status | N/A |
| ACTION-02 | Accept resubmitted cert | manual | Cancel a cert, then accept the resubmitted version, verify banner and status | N/A |
| ACTION-03 | Cancel before acceptance with reason | manual | Browse to Pending cert, click Cancel, fill form, verify redirect and Pending status (resubmission) | N/A |
| ACTION-04 | Cancel resubmitted cert before acceptance | manual | After resubmission, cancel again, verify same flow works | N/A |
| ACTION-05 | Cancel after acceptance | manual | Accept a cert, return to detail, click Cancel button, complete cancel flow | N/A |
| ACTION-06 | Warning about notification shown | manual | On cancel page, verify govukWarningText is visible | N/A |
| REG-02 | Audit trail recorded | manual | After accept/cancel, verify "Reviewed by" and "Review date" rows in summary list | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` and verify changed pages render without error
- **Per wave merge:** Walk through accept, cancel, and resubmission flows end-to-end
- **Phase gate:** All 7 requirements verified manually

### Wave 0 Gaps
None -- no automated test infrastructure for this prototype project. All verification is manual browser testing.

## Open Questions

1. **Cancel-after-acceptance override structure**
   - What we know: When a previously accepted cert is cancelled, the override must reset to `'Pending'` with `resubmission: true` (per D-09). The accept data (reviewedBy, reviewDate) is replaced.
   - What's unclear: Should the previous acceptance audit data be preserved alongside the new cancellation data? The UI-SPEC only shows latest action.
   - Recommendation: Store only the latest action in the override. The prototype doesn't need action history -- just current state. This keeps the data model simple.

## Sources

### Primary (HIGH confidence)
- Exploration route handlers: `app/routes/v3/certificates-of-compliance.js` lines 988-1097
- Exploration templates: `app/views/v3/certificates-of-compliance/accept-certificate.njk` and `cancel-certificate.njk`
- MVP route module: `app/routes/v3/mvp-coc.js` -- existing `enrichCertificates` and `SESSION_KEYS`
- MVP detail template: `app/views/v3/mvp/coc/certificate-details.njk`
- Phase 24 CONTEXT.md decisions D-01 through D-13
- Phase 24 UI-SPEC: session keys, interaction contract, component inventory

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new dependencies, all GOV.UK Frontend macros already in use
- Architecture: HIGH -- direct adaptation of working exploration code to MVP namespace
- Pitfalls: HIGH -- identified from examining the actual code diff between exploration and MVP patterns

**Research date:** 2026-03-24
**Valid until:** 2026-04-24 (stable -- GOV.UK Prototype Kit and project patterns are well-established)
