---
type: quick-task
description: Post-deadline time machine — toggle past 31 Jan 2027 deadline
files_modified:
  - app/routes/v3/mvp-coc.js
  - app/views/v3/mvp/coc/certificates.njk
  - app/views/v3/mvp/coc/certificate-details.njk
  - app/views/v3/includes/footer.njk
autonomous: true
---

<objective>
Add a "time machine" toggle that simulates the 31 January 2027 CoC submission deadline having passed. When activated, action buttons change (no cancel, no actions on non-submitters), a deadline-passed info banner appears on all MVP pages, and an "Export list" CSV download becomes available for non-submitters.

Purpose: Let the team demonstrate post-deadline enforcement workflows without waiting for actual dates.
Output: Working time machine button in footer, conditional UI behaviour, CSV export route.
</objective>

<context>
@app/routes/v3/mvp-coc.js
@app/views/v3/mvp/coc/certificates.njk
@app/views/v3/mvp/coc/certificate-details.njk
@app/views/v3/includes/footer.njk
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add time machine routes (advance-deadline POST + CSV export GET) and pass deadlinePassed to all renders</name>
  <files>app/routes/v3/mvp-coc.js, app/views/v3/includes/footer.njk</files>
  <action>
In app/routes/v3/mvp-coc.js:

1. Add session key `DEADLINE_PASSED: 'mvp-coc-deadline-passed'` to SESSION_KEYS object.

2. In EVERY existing res.render() call (certificates GET, certificate-details GET, accept-certificate GET, cancel-certificate GET), add `deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED]` to the render data object.

3. Add new POST route `/mvp/coc/advance-deadline`:
   - Sets `req.session.data[SESSION_KEYS.DEADLINE_PASSED] = true`
   - Redirects to `'/' + version + '/mvp/coc/certificates'`

4. Add new GET route `/mvp/coc/export-not-submitted`:
   - Gets enriched certificates, filters to `submissionStatus === 'Not submitted' || submissionStatus === 'Late'`
   - Builds CSV string with headers: `Organisation name,Organisation ID,Type,Obligation status,Obligations met (%)`
   - For each cert row: `cert.orgName`, `cert.orgId`, `cert.typeLabel`, `cert.obligationStatus === 'met' ? 'Met' : 'Not met'`, `cert.obligationPercent`
   - Quote any field containing commas with double quotes
   - Set response headers: `Content-Type: text/csv`, `Content-Disposition: attachment; filename="not-submitted-coc-2026.csv"`
   - Send the CSV string with `res.send(csvString)`

In app/views/v3/includes/footer.njk:

5. Add a prototype tools section ABOVE the existing `<footer>` tag:
```nunjucks
{% if not deadlinePassed %}
  <div class="govuk-width-container govuk-!-padding-top-4 govuk-!-padding-bottom-4">
    <details class="govuk-details govuk-!-margin-bottom-0">
      <summary class="govuk-details__summary">
        <span class="govuk-details__summary-text">Prototype tools</span>
      </summary>
      <div class="govuk-details__text">
        <form method="post" action="/v3/mvp/coc/advance-deadline">
          {{ govukButton({
            text: "Advance past deadline",
            classes: "govuk-button--secondary govuk-!-margin-bottom-0"
          }) }}
          <p class="govuk-hint govuk-!-margin-top-2">Simulates the 31 January 2027 submission deadline having passed. This cannot be undone (clear session data to reset).</p>
        </form>
      </div>
    </details>
  </div>
{% endif %}
```

Use a `govuk-details` component to keep the footer clean — the button is inside a collapsible "Prototype tools" section. Hide the entire section once deadline is already passed (no point showing it). Use `govuk-button--secondary` for a green-tinted button that is visually distinct from primary actions.
  </action>
  <verify>Run `npm run dev` and confirm: (1) "Prototype tools" details component appears above footer on certificates page, (2) clicking "Advance past deadline" sets session and redirects back to list, (3) GET /v3/mvp/coc/export-not-submitted returns a CSV file download.</verify>
  <done>Time machine POST route sets session flag and redirects. CSV export route returns valid CSV with correct headers and data for non-submitters. Footer shows advance button when not yet activated, hidden after activation.</done>
</task>

<task type="auto">
  <name>Task 2: Conditionally hide actions and show deadline banner based on deadlinePassed flag</name>
  <files>app/views/v3/mvp/coc/certificates.njk, app/views/v3/mvp/coc/certificate-details.njk</files>
  <action>
In app/views/v3/mvp/coc/certificates.njk:

1. Add a blue info notification banner immediately after the h1 heading (before the search panel), shown only when `deadlinePassed` is true:
```nunjucks
{% if deadlinePassed %}
  <div class="govuk-grid-row govuk-!-margin-bottom-6">
    <div class="govuk-grid-column-two-thirds">
      {{ govukNotificationBanner({
        text: "The submission deadline of 31 January 2027 has passed."
      }) }}
    </div>
  </div>
{% endif %}
```

2. In the `in-progress` tab panel section (between the summary text paragraph and the table), add an "Export list" link when `deadlinePassed` is true and `tabData.length > 0`:
```nunjucks
{% if deadlinePassed and tabData and tabData.length > 0 %}
  <p class="govuk-body govuk-!-margin-bottom-4">
    <a href="/{{ version }}/mvp/coc/export-not-submitted" class="govuk-link" download>Export list (CSV)</a>
  </p>
{% endif %}
```

In app/views/v3/mvp/coc/certificate-details.njk:

3. Add the same blue info notification banner after the h1 heading (after the `govuk-heading-xl` h1, before the cancellation reason summary card), shown when `deadlinePassed` is true:
```nunjucks
{% if deadlinePassed %}
  <div class="govuk-grid-row govuk-!-margin-bottom-3">
    <div class="govuk-grid-column-two-thirds">
      {{ govukNotificationBanner({
        text: "The submission deadline of 31 January 2027 has passed."
      }) }}
    </div>
  </div>
{% endif %}
```

4. Modify the sticky action panel logic at the bottom of certificate-details.njk. The current condition is `{% if not isMonitoring and cert.reviewStatus != 'Cancelled' %}`. Update the inner logic:

   - When `deadlinePassed` is true AND `cert.reviewStatus == 'Pending'`: show ONLY the "Accept" button (no cancel button)
   - When `deadlinePassed` is true AND `cert.reviewStatus == 'Accepted'`: show NO action panel at all (read-only)
   - When `deadlinePassed` is false: keep existing behaviour unchanged

   Replace the sticky action panel block with:
```nunjucks
{% if not isMonitoring and cert.reviewStatus != 'Cancelled' %}
  {% if cert.reviewStatus == 'Pending' %}
    <div class="v3-sticky-action-panel" role="region" aria-label="Certificate actions">
      <div class="govuk-width-container">
        <div class="govuk-button-group">
          {{ govukButton({
            text: "Accept " + docTypeLower,
            href: "/" + version + "/mvp/coc/accept-certificate?orgId=" + cert.orgId
          }) }}
          {% if not deadlinePassed %}
            {{ govukButton({
              text: "Cancel submission",
              classes: "govuk-button--warning",
              href: "/" + version + "/mvp/coc/cancel-certificate?orgId=" + cert.orgId
            }) }}
          {% endif %}
        </div>
      </div>
    </div>
  {% elif cert.reviewStatus == 'Accepted' and not deadlinePassed %}
    <div class="v3-sticky-action-panel" role="region" aria-label="Certificate actions">
      <div class="govuk-width-container">
        <div class="govuk-button-group">
          {{ govukButton({
            text: "Cancel submission",
            classes: "govuk-button--warning",
            href: "/" + version + "/mvp/coc/cancel-certificate?orgId=" + cert.orgId
          }) }}
        </div>
      </div>
    </div>
  {% endif %}
{% endif %}
```

This ensures:
- Pre-deadline: Pending shows accept + cancel; Accepted shows cancel (unchanged)
- Post-deadline: Pending shows accept only; Accepted shows nothing; monitoring shows nothing (unchanged)
  </action>
  <verify>Run `npm run dev`. (1) Before activating time machine: all buttons appear as before. (2) After activating: blue banner on list and detail pages, no cancel button on Pending certs, no action panel on Accepted certs, "Export list (CSV)" link on Not yet submitted tab, no actions on monitoring certs (unchanged).</verify>
  <done>Post-deadline mode conditionally hides cancel buttons, removes action panel from accepted certs, shows deadline-passed info banner on all MVP pages, and adds CSV export link on not-yet-submitted tab.</done>
</task>

</tasks>

<verification>
1. Visit /v3/mvp/coc/certificates — no banner, all actions work normally
2. Open "Prototype tools" in footer, click "Advance past deadline"
3. Blue banner "The submission deadline of 31 January 2027 has passed." appears on list page
4. Awaiting review tab: click into a pending cert — only "Accept" button visible, no cancel
5. Accept a cert, view it — no action panel (read-only)
6. Not yet submitted tab: "Export list (CSV)" link visible, click downloads CSV
7. Open CSV — has correct headers and data rows for non-submitters
8. Detail page for not-yet-submitted org — no actions (same as before), banner shows
9. Clear session data — returns to pre-deadline state, time machine button reappears
</verification>

<success_criteria>
- Time machine button in footer toggles post-deadline mode
- Info banner displays on all MVP CoC pages when post-deadline
- Cancel button hidden on all detail pages post-deadline
- Accepted certs are read-only post-deadline (no action panel)
- Not yet submitted tab shows CSV export link post-deadline
- CSV downloads with correct headers and non-submitter data
- Pre-deadline behaviour is completely unchanged
- Clearing session data resets to pre-deadline state
</success_criteria>
