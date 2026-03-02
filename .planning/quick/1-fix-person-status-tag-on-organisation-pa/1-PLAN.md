---
phase: quick
plan: 1
type: execute
wave: 1
depends_on: []
files_modified:
  - app/views/v2/organisation.njk
autonomous: true
requirements: [QUICK-1]
must_haves:
  truths:
    - "Person status tag on organisation page reflects the person's applicationStatus, not the submission status"
    - "Pending persons show a blue 'Pending' tag"
    - "Accepted persons show a green 'Accepted' tag (if ever shown in pending tasks — unlikely but handled)"
  artifacts:
    - path: "app/views/v2/organisation.njk"
      provides: "Person-specific status tag logic in approved-person tab"
      contains: "person.applicationStatus"
  key_links:
    - from: "app/views/v2/organisation.njk"
      to: "personsByTaskKey lookup"
      via: "person.applicationStatus field drives tag text and colour"
      pattern: "person\\.applicationStatus"
---

<objective>
Fix the person status tag in the approved-person tab of the organisation page so it displays the individual person's review status (from `person.applicationStatus`) rather than always showing a hardcoded "Pending" tag.

Purpose: Currently every person in the approved-person tab shows a blue "Pending" tag regardless of their actual status. The `person` object (looked up via `personsByTaskKey`) has an `applicationStatus` field with values like "Pending" or "Accepted" that should drive the tag.

Output: Updated organisation.njk with dynamic person status tags.
</objective>

<execution_context>
@/Users/alexcolbeck/.claude/get-shit-done/workflows/execute-plan.md
@/Users/alexcolbeck/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/views/v2/organisation.njk
@app/routes/v2/dashboard.js (lines 507-530 — personsByTaskKey lookup)
@app/data/submissions.json (person objects have applicationStatus field)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Replace hardcoded person status tag with dynamic applicationStatus-driven tag</name>
  <files>app/views/v2/organisation.njk</files>
  <action>
In the approved-person section of the template (around lines 450-456), replace the hardcoded status tag block:

```nunjucks
{% set statusHtml %}
  {{ govukTag({ text: "Pending", classes: "govuk-tag--blue" }) }}
  {% if task.isResubmission %}
    <span style="display:block;height:8px"></span>
    {{ govukTag({ text: "Re-submission", classes: "govuk-tag--yellow" }) }}
  {% endif %}
{% endset %}
```

With a dynamic version that reads from `person.applicationStatus` (where `person` is already looked up on line 438 as `personsByTaskKey[task.refNumber ~ '-' ~ task.personId]`):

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

Also apply the same fix to the unassigned tasks table for the approved-person tab (around lines 686-692), where `uStatusHtml` is built. Replace the hardcoded "Pending" tag there too, using `uPerson.applicationStatus` (where `uPerson` is already looked up on line 680).

The key insight: `person` is available before the `statusHtml` block because it is set on line 438 (`{% set person = personsByTaskKey[task.refNumber ~ '-' ~ task.personId] %}`). Similarly `uPerson` is set on line 680 for unassigned tasks.

Do NOT change the status tags in the registration, packaging-data, or org-details sections — those correctly show submission-level status.
  </action>
  <verify>Run `npm run dev` and visit `/v2/organisation?orgId=123456` — navigate to the "Approved and delegated person applications" tab. Person status tags should reflect individual applicationStatus values from the data, not always show "Pending".</verify>
  <done>Person status tags in the approved-person tab show the person's applicationStatus (e.g. "Pending" in blue, "Accepted" in green) instead of a hardcoded "Pending" for all persons.</done>
</task>

</tasks>

<verification>
- Visit organisation page for an org with approved-person tasks
- Confirm person status tags vary based on applicationStatus field
- Confirm registration/packaging-data/org-details tabs still show hardcoded "Pending" (unchanged)
- No template render errors
</verification>

<success_criteria>
- Person status tag on organisation page reflects individual person's applicationStatus
- Status tag colour matches the status value (blue=Pending, green=Accepted, red=Rejected, yellow=Queried)
- Re-submission tag still appears when task.isResubmission is true
- Unassigned persons table also shows correct per-person status
</success_criteria>

<output>
After completion, create `.planning/quick/1-fix-person-status-tag-on-organisation-pa/1-SUMMARY.md`
</output>
