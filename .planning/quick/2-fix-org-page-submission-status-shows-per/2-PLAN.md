---
phase: quick
plan: 2
type: execute
wave: 1
depends_on: []
files_modified:
  - app/views/v2/organisation.njk
autonomous: true
requirements: []
must_haves:
  truths:
    - "Approved-person tab Status row shows submission status (Pending tag), not person applicationStatus"
    - "Companies House match row only appears for Approved person and Delegated person types"
    - "Admin user and Basic user person entries do not show a Companies House match row"
  artifacts:
    - path: "app/views/v2/organisation.njk"
      provides: "Fixed approved-person summary list"
  key_links: []
---

<objective>
Fix two bugs on the organisation page approved-person tab summary list.

Purpose: The Status row incorrectly shows the person's applicationStatus instead of the submission status, and the Companies House match row appears for person types that are never validated against CH.
Output: Corrected organisation.njk template
</objective>

<execution_context>
@/Users/alexcolbeck/.claude/get-shit-done/workflows/execute-plan.md
@/Users/alexcolbeck/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/views/v2/organisation.njk
@app/lib/person-validator.js
</context>

<tasks>

<task type="auto">
  <name>Task 1: Fix submission status and conditional CH match row</name>
  <files>app/views/v2/organisation.njk</files>
  <action>
In the approved-person tab block (around lines 436-510), make two changes:

**Bug 1 — Status row shows person status instead of submission status:**

Replace the personStatus/statusHtml block (lines 450-463) so the Status row shows the submission status, not the person's applicationStatus. The submission status for active tasks is always "Pending" (matching the pattern used by the registration tab at lines 203-209). Replace:

```nunjucks
{% set personStatus = person.applicationStatus if person else 'Pending' %}
{% set statusTagClasses = {
  'Pending': 'govuk-tag--blue',
  'Accepted': 'govuk-tag--green',
  'Rejected': 'govuk-tag--red',
  'Queried': 'govuk-tag--yellow'
} %}
{% set statusHtml %}
  {{ govukTag({ text: personStatus, classes: statusTagClasses[personStatus] or 'govuk-tag--blue' }) }}
  {% if task.isResubmission %}
    <span style="display:block;height:8px"></span>
    {{ govukTag({ text: "Re-submission", classes: "govuk-tag--yellow" }) }}
  {% endif %}
{% endset %}
```

With:

```nunjucks
{% set statusHtml %}
  {{ govukTag({ text: "Pending", classes: "govuk-tag--blue" }) }}
  {% if task.isResubmission %}
    <span style="display:block;height:8px"></span>
    {{ govukTag({ text: "Re-submission", classes: "govuk-tag--yellow" }) }}
  {% endif %}
{% endset %}
```

This matches the registration tab pattern — active tasks always show "Pending" as their submission status.

**Bug 2 — CH match row appears for non-validated person types:**

The summaryRows array (lines 481-506) unconditionally includes the "Companies House match" row. Change it so the CH match row is only added when the person type is "Approved person" or "Delegated person". Use the `.push()` pattern to conditionally add the row after the base array.

Replace the summaryRows definition (lines 481-506) with:

```nunjucks
{% set summaryRows = [
    {
      key: { text: "Status" },
      value: { html: statusHtml }
    },
    {
      key: { text: "Person type" },
      value: { text: person.type or task.personType or 'Not provided' }
    },
    {
      key: { text: "Company role" },
      value: { text: person.role or task.personRole or 'Not provided' }
    },
    {
      key: { text: "Telephone" },
      value: { text: person.telephone or task.personTelephone or submission.telephone or 'Not provided' }
    },
    {
      key: { text: "Email" },
      value: { text: person.email or task.personEmail or submission.email or 'Not provided' }
    }
  ] %}

{% set personType = person.type or task.personType %}
{% if personType == 'Approved person' or personType == 'Delegated person' %}
  {% set summaryRows = (summaryRows.push({
    key: { text: "Companies House match" },
    value: { html: chMatchHtml }
  }), summaryRows) %}
{% endif %}
```

This ensures the CH match row only appears for the two person types that person-validator.js actually validates (see lines 225-226 of person-validator.js).
  </action>
  <verify>npm run dev -- start and visually check the organisation page: (1) Status row for approved persons shows "Pending" tag, not the person's applicationStatus; (2) Admin user and Basic user entries do not show a "Companies House match" row; (3) Approved person and Delegated person entries still show the CH match row.</verify>
  <done>Status row displays submission-level "Pending" status. Companies House match row only renders for Approved person and Delegated person types.</done>
</task>

</tasks>

<verification>
- Open an organisation page with mixed person types (Approved person, Admin user, Basic user)
- Confirm Status row shows "Pending" for all, not per-person applicationStatus values
- Confirm CH match row is absent for Admin user and Basic user entries
- Confirm CH match row is present for Approved person and Delegated person entries
</verification>

<success_criteria>
Both bugs fixed in a single template edit. No regression to other tabs or summary list rows.
</success_criteria>

<output>
After completion, create `.planning/quick/2-fix-org-page-submission-status-shows-per/2-SUMMARY.md`
</output>
