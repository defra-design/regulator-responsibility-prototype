# Phase 27: Bulk email notifications for producers - Research

**Researched:** 2026-04-01
**Domain:** GOV.UK Prototype Kit — bulk action flow, session state, Nunjucks templating
**Confidence:** HIGH

## Summary

This phase adds a bulk email notification feature to the CoC dashboard, allowing team leads to select a pre-defined email scenario, see how many producers match, preview the email, and trigger a simulated send. The feature lives in a new `v3/m2/` folder structure with its own route file, integrating with the existing `enrichCertificates()` pipeline and session override pattern.

The implementation is straightforward because all building blocks already exist: 4 email templates with the `emailPreview` macro, the `enrichCertificates()` function that calculates obligation data for filtering, the session override pattern for "Contacted" flags, and the success banner pattern for confirmation. The v2 bulk chase flow (`bulk-review.njk`, `bulk-chase.njk`) provides a proven multi-step pattern to follow.

**Primary recommendation:** Build the flow as a 3-step journey (select scenario > review count + preview > confirm send), store sent history and contacted flags in session, and extend the dashboard sub-navigation with a "Notifications" link.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Radio buttons present the available email scenarios — user picks one, system auto-filters matching producers
- **D-02:** Scenarios map to the 4 existing email templates: obligation met but not submitted, PRNs not accepted, near deadline need to purchase PRNs, reminder to purchase PRNs
- **D-03:** No individual recipient selection or deselection — system filters automatically based on scenario criteria
- **D-04:** Summary count only shown to team lead (e.g. "This will email 247 producers") with breakdown by type
- **D-05:** Fixed pre-written templates only — no editing by team lead
- **D-06:** Placeholders populated automatically in production
- **D-07:** Preview link available so team lead can check the email content before triggering
- **D-08:** Success notification banner after send (e.g. "Email sent to 247 producers")
- **D-09:** Sent history log on the notifications tab — shows scenario, count, date, and who triggered it
- **D-10:** "Contacted" flag visible on individual submission detail page and on the submissions list table
- **D-11:** New "Send notifications" tab or section on the dashboard overview pages (alongside Overview / Submissions)
- **D-12:** All new files in `v3/m2/` folder structure — separate from MVP work

### Claude's Discretion
- Route structure and session key naming for m2
- How the "Contacted" flag is stored (session override pattern like existing status overrides)
- Layout of the sent history table
- Whether notification tab shows on all dashboard variants or just one

### Deferred Ideas (OUT OF SCOPE)
- Periodic/scheduled reminder emails (auto-triggered on a schedule)
- Email editing/customisation by team leads
- Individual email send from certificate detail page
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| OUT-02 | Regulator can bulk email those at risk of non-compliance | Core feature — scenario selection, auto-filtering, send confirmation flow |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Project foundation |
| GOV.UK Frontend | v5.13.0 | UI components (radios, tables, buttons, banners) | Project standard |
| MoJ Frontend | v8 | Sub-navigation, notification badges, sortable table | Already used in dashboard |
| Nunjucks | (bundled) | Templating | Project standard |
| Express.js | (bundled) | Routing and session management | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| coc-utils.js | local | `getObligationStatus`, `getMaterialBreakdown`, `getObligationPercent` | Scenario filtering logic |
| date-utils.js | local | `formatDisplayDate` | Sent history date formatting |

No new dependencies required. Everything needed is already installed.

## Architecture Patterns

### Recommended File Structure
```
app/
├── routes/v3/
│   ├── index.js                    # Add: registerM2NotificationRoutes(router)
│   └── m2-notifications.js         # NEW: all notification route handlers
├── views/v3/m2/
│   ├── notifications/
│   │   ├── select-scenario.njk     # Step 1: radio button scenario selection
│   │   ├── review-send.njk         # Step 2: recipient count + preview link + confirm
│   │   ├── sent-history.njk        # Notifications tab: sent history log
│   │   └── includes/
│   │       └── notification-sub-nav.njk  # Shared sub-navigation include
│   └── coc/
│       └── (any modified list/detail pages if needed for Contacted flag)
└── assets/sass/
    └── _v3.scss                    # Add m2-specific styles inside .v3 { }
```

### Pattern 1: Scenario-to-Filter Mapping
**What:** A configuration object maps each email scenario to a filter function and email template path.
**When to use:** Route handler for the review/send step.
**Example:**
```javascript
var SCENARIOS = {
  'obligation-met-not-submitted': {
    label: 'Obligations met but certificate not submitted',
    templatePath: 'email-obligation-met-not-submitted',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'met'
    }
  },
  'prns-not-accepted': {
    label: 'PRNs purchased but not accepted',
    templatePath: 'email-prns-not-accepted',
    filter: function (cert) {
      // PRNs acquired > 0 but obligation not met due to acceptance gap
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 50
    }
  },
  'near-deadline': {
    label: 'Near deadline — need to purchase PRNs',
    templatePath: 'email-nearly-met-deadline',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 75
    }
  },
  'reminder-prn-purchase': {
    label: 'Reminder to purchase PRNs',
    templatePath: 'email-reminder-prn-purchase',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent < 75
    }
  }
}
```

### Pattern 2: Session Override Extension for "Contacted" Flag
**What:** Extend the existing `mvp-coc-status-overrides` object to include a `contacted` property per orgId.
**When to use:** After the bulk send POST handler runs.
**Example:**
```javascript
// In POST /m2/notifications/send handler
var overrides = req.session.data['mvp-coc-status-overrides'] || {}
matchingCerts.forEach(function (cert) {
  overrides[cert.orgId] = Object.assign({}, overrides[cert.orgId] || {}, {
    contacted: true,
    contactedDate: new Date().toISOString().split('T')[0],
    contactedScenario: scenarioKey
  })
})
req.session.data['mvp-coc-status-overrides'] = overrides
```

### Pattern 3: Sent History Session Array
**What:** A session key storing an array of sent notification records.
**When to use:** After each bulk send action.
**Example:**
```javascript
var SESSION_KEYS = {
  SENT_HISTORY: 'm2-notification-sent-history',
  SEND_SUCCESS: 'm2-notification-send-success'
}

// After send
var history = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
history.unshift({
  scenario: scenarioLabel,
  count: matchingCerts.length,
  date: formatDisplayDate(new Date().toISOString().split('T')[0]),
  triggeredBy: (currentUser && currentUser.name) || 'Current user'
})
req.session.data[SESSION_KEYS.SENT_HISTORY] = history
```

### Pattern 4: Sub-Navigation Integration
**What:** Add "Notifications" as a third item in the existing `moj-sub-navigation` on dashboard overview pages.
**When to use:** On the cards-overview variant page (primary dashboard entry point).
**Example:**
```nunjucks
<nav class="moj-sub-navigation" aria-label="Certificate sections">
  <ul class="moj-sub-navigation__list">
    <li class="moj-sub-navigation__item">
      <a class="moj-sub-navigation__link" href="/{{ version }}/mvp/coc/certificates--cards-overview">Overview</a>
    </li>
    <li class="moj-sub-navigation__item">
      <a class="moj-sub-navigation__link" href="/{{ version }}/mvp/coc/certificates--cards-submissions">Submissions</a>
    </li>
    <li class="moj-sub-navigation__item">
      <a class="moj-sub-navigation__link" aria-current="page" href="/{{ version }}/m2/notifications/sent-history">Notifications</a>
    </li>
  </ul>
</nav>
```

### Anti-Patterns to Avoid
- **Building HTML strings in routes:** Never construct HTML in route files — pass data objects to templates (CLAUDE.md hard rule)
- **Mutating certificates.json data:** Always use session overrides, never modify the source JSON
- **Using `{% from %}` imports for GOV.UK macros:** Prototype Kit v13+ makes them globally available. Only use `{% from %}` for the custom `emailPreview` macro
- **Rendering directly from POST:** Always redirect after POST (PRG pattern)

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Email preview rendering | Custom email HTML template | Existing `emailPreview` macro from `includes/email-preview.njk` | Already styled with GOV.UK Notify appearance |
| Obligation calculation | Custom filtering logic | `enrichCertificates()` + `getObligationStatus()` from coc-utils | Already handles all material breakdown and percentage calculation |
| Success banners | Custom notification HTML | `govukNotificationBanner` macro with session flag pattern | Established pattern in Phase 24 |
| Tab navigation | Custom tab markup | MoJ `moj-sub-navigation` component | Already used on dashboard overview |
| Sortable tables | Custom sort implementation | `data-module="moj-sortable-table"` | Already used throughout the prototype |
| Date formatting | Custom date logic | `formatDisplayDate()` from date-utils | Consistent display format across prototype |

## Common Pitfalls

### Pitfall 1: Scenario filter overlap
**What goes wrong:** Multiple scenarios match the same producer, leading to double-counting or confusing recipient numbers.
**Why it happens:** The 4 email scenarios address overlapping populations (e.g., "not submitted + met obligations" vs "not submitted + not met").
**How to avoid:** Make filter conditions mutually exclusive by using obligation percentage thresholds. The SCENARIOS config object should produce non-overlapping sets. Test with `enrichCertificates()` output to verify counts add up.
**Warning signs:** Total recipients across all scenarios exceeds total not-submitted count.

### Pitfall 2: Session override collision with existing flags
**What goes wrong:** The "Contacted" flag overwrites existing session overrides (reviewStatus, cancelReason, etc.).
**Why it happens:** Using `Object.assign` without preserving existing override properties.
**How to avoid:** Always merge with existing override: `Object.assign({}, existingOverride, { contacted: true })` — never replace the entire override object for an orgId.
**Warning signs:** Accepted/cancelled certificates losing their status after a bulk send.

### Pitfall 3: Missing version prefix in redirects
**What goes wrong:** Redirects go to wrong URL (e.g., `/m2/notifications/` instead of `/v3/m2/notifications/`).
**Why it happens:** Forgetting that the router is mounted at `/v3` but `res.redirect()` needs the full path.
**How to avoid:** Always use `'/' + version + '/m2/...'` pattern in all redirects.
**Warning signs:** 404 errors after form submissions.

### Pitfall 4: Email preview page expects cert-specific data
**What goes wrong:** The existing email templates use `{% extends "layouts/" + version + ".njk" %}` and expect to be rendered as standalone pages with cert-specific data.
**Why it happens:** Bulk preview should show the template with placeholder text, not cert-specific data.
**How to avoid:** For bulk preview, link directly to the existing email template page (it already uses placeholder text like `[approved person name]`). No new preview page needed.
**Warning signs:** Trying to build a new preview template that duplicates existing content.

### Pitfall 5: Contacted flag not visible across tab views
**What goes wrong:** The "Contacted" tag appears on the detail page but not in the table rows.
**Why it happens:** The `submissions-tabs.njk` include reads from enriched cert data but doesn't check for contacted override.
**How to avoid:** The `enrichCertificates()` function in the route file needs to merge the `contacted` property from session overrides. Then the template include can check `cert.contacted` to show the tag.
**Warning signs:** Tag visible on detail page but missing from list view.

## Code Examples

### Existing email template reuse (preview link)
```nunjucks
{# Link to existing email template — already shows placeholder text #}
{{ govukButton({
  text: "Preview email",
  classes: "govuk-button--secondary",
  href: "/" + version + "/mvp/coc/" + scenario.templatePath
}) }}
```

### Radio button scenario selection (D-01)
```nunjucks
{{ govukRadios({
  name: "notification-scenario",
  fieldset: {
    legend: {
      text: "Which notification do you want to send?",
      isPageHeading: true,
      classes: "govuk-fieldset__legend--l"
    }
  },
  items: [
    {
      value: "obligation-met-not-submitted",
      text: "Obligations met but certificate not submitted",
      hint: { text: scenarioCounts['obligation-met-not-submitted'] + " producers" }
    },
    {
      value: "prns-not-accepted",
      text: "PRNs purchased but not accepted",
      hint: { text: scenarioCounts['prns-not-accepted'] + " producers" }
    },
    {
      value: "near-deadline",
      text: "Near deadline — need to purchase PRNs",
      hint: { text: scenarioCounts['near-deadline'] + " producers" }
    },
    {
      value: "reminder-prn-purchase",
      text: "Reminder to purchase PRNs",
      hint: { text: scenarioCounts['reminder-prn-purchase'] + " producers" }
    }
  ]
}) }}
```

### Success banner after send (D-08)
```nunjucks
{% if sendSuccess %}
  {{ govukNotificationBanner({
    type: "success",
    text: sendSuccess
  }) }}
{% endif %}
```

### Sent history table (D-09)
```nunjucks
{{ govukTable({
  caption: "Notification history",
  captionClasses: "govuk-table__caption--m",
  head: [
    { text: "Notification" },
    { text: "Recipients", format: "numeric" },
    { text: "Sent" },
    { text: "Sent by" }
  ],
  rows: historyRows
}) }}
```

### Contacted tag in table row (D-10)
```nunjucks
{# Inside submissions-tabs.njk or equivalent #}
{% if cert.contacted %}
  {{ govukTag({ text: "Contacted", classes: "govuk-tag--blue govuk-!-font-size-14 govuk-!-margin-left-1" }) }}
{% endif %}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| v2 bulk chase with manual message editing | v3/m2 fixed templates with auto-filtering | Phase 27 | Simpler UX — team lead picks scenario, system does the rest |
| Individual email from detail page | Bulk email from dashboard notifications tab | Phase 27 | Scales to hundreds of producers |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype) |
| Config file | None — GOV.UK prototypes don't use automated tests |
| Quick run command | `npm run dev` then manual browser check |
| Full suite command | Manual walkthrough of all flows |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OUT-02 | Bulk email to at-risk producers | manual | Browser walkthrough of select > review > send flow | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` — verify page renders without errors
- **Per wave merge:** Full manual walkthrough: select scenario, review count, preview email, send, check history, check contacted flag
- **Phase gate:** All 4 scenarios show correct counts, sent history populates, contacted flag appears on list and detail pages

### Wave 0 Gaps
None — this is a GOV.UK Prototype Kit project with no automated test infrastructure. Manual browser testing is the standard approach.

## Open Questions

1. **Exact filter criteria for "PRNs not accepted" scenario**
   - What we know: The email template says "PRNs purchased but not yet accepted" — this implies a gap between purchased and accepted PRNs
   - What's unclear: The certificates.json data has `acquiredTonnes` and `obligationTonnes` but no separate "purchased but not accepted" field
   - Recommendation: Use obligation percentage as a proxy (e.g., 50-99% met = "purchased but some not accepted"). The planner should define specific thresholds. Since this is a prototype, approximate filtering is acceptable.

2. **Which dashboard variant gets the Notifications sub-nav link**
   - What we know: There are 4+ dashboard overview variants (charts, stats, doughnut, cards)
   - What's unclear: Whether to add the link to all variants or just the primary one
   - Recommendation: Add to the cards-overview variant only (identified as entry point in CONTEXT.md). Other variants are design explorations and can be updated later if needed.

## Project Constraints (from CLAUDE.md)

- **Never build HTML in routes** — pass data objects to templates
- **Always redirect after POST** — never render directly from POST handlers
- **Version prefix in redirects** — use `'/' + version + '/path'`
- **GOV.UK macros globally available** — no `{% from %}` imports for standard components
- **Session override pattern** — extend certificates without mutating JSON
- **Use GOV.UK components** — radios for scenario selection, `govukTable` for history, `govukNotificationBanner` for success
- **Sentence case for headings** — only capitalise first letter and proper nouns
- **SCSS in version file** — new styles go inside `.v3 { }` block in `_v3.scss`
- **Input naming** — use `lowercase-with-hyphens` (e.g., `notification-scenario`)
- **Run quality agents after completion** — design-reviewer for .njk, route-checker for routes

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/mvp-coc.js` — enrichCertificates(), session override pattern, getCertificatesRenderData()
- `app/views/v3/mvp/coc/email-*.njk` — all 4 email templates with placeholder text
- `app/views/v3/mvp/coc/includes/email-preview.njk` — reusable emailPreview macro
- `app/views/v3/mvp/coc/includes/submissions-tabs.njk` — table structure for contacted flag integration
- `app/views/v3/mvp/coc/certificates--cards-overview.njk` — dashboard entry point with sub-navigation
- `app/views/v2/chase/bulk-chase.njk` and `bulk-review.njk` — prior bulk action patterns
- `app/routes/v3/index.js` — route registration pattern
- `app/lib/coc-utils.js` — obligation status calculation functions
- `app/data/certificates.json` — data structure with materials, submission/review status

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions D-01 through D-12 — user decisions constraining implementation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already in use, no new dependencies
- Architecture: HIGH — follows established patterns from Phases 24-26 and v2 bulk chase
- Pitfalls: HIGH — identified from direct code analysis of existing override and session patterns

**Research date:** 2026-04-01
**Valid until:** 2026-05-01 (stable — prototype kit and data structure unlikely to change)
