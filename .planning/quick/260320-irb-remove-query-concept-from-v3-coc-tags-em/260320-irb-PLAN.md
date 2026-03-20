---
phase: quick
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/routes/v3/certificates-of-compliance.js
  - app/views/v3/certificates-of-compliance/query-certificate.njk
  - app/views/v3/certificates-of-compliance/certificate-details.njk
  - app/views/v3/certificates-of-compliance/email-organisation.njk
  - app/views/v3/certificates-of-compliance/email-edit.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--minimal-filters.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--moj-filters.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--receipt-decision.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--task-filters.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--top-filters.njk
  - app/views/v3/certificates-of-compliance/certificates-of-compliance--unified-status.njk
  - app/views/v3/includes/certificates-of-compliance/activity-log.njk
  - app/views/v3/includes/certificates-of-compliance/filter-certificates.njk
  - app/views/v3/includes/certificates-of-compliance/filter-completed.njk
  - app/lib/coc-filtering.js
autonomous: true
requirements: [QUICK-01]
must_haves:
  truths:
    - "No query-related UI elements appear anywhere in v3 CoC pages"
    - "Email workflow does not offer Query as a template option"
    - "Activity log does not display Queried entries"
    - "Filter options do not include Queried status"
    - "Application starts without errors after removal"
  artifacts:
    - path: "app/routes/v3/certificates-of-compliance.js"
      provides: "Routes with all query handlers and logic removed"
    - path: "app/views/v3/certificates-of-compliance/certificate-details.njk"
      provides: "Detail page without query button, banner, or status tag"
  key_links:
    - from: "app/routes/v3/certificates-of-compliance.js"
      to: "app/views/v3/certificates-of-compliance/"
      via: "res.render and context data"
      pattern: "No query-related context variables passed to templates"
---

<objective>
Remove all query-related functionality from the v3 Certificate of Compliance feature.

Purpose: The query concept is being removed from the CoC workflow. All references to querying certificates — routes, views, filters, activity log entries, email templates, status tags — must be stripped out.
Output: Clean v3 CoC with no trace of query functionality; application runs without errors.
</objective>

<execution_context>
@/Users/alexcolbeck/.claude/get-shit-done/workflows/execute-plan.md
@/Users/alexcolbeck/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/routes/v3/certificates-of-compliance.js
@app/lib/coc-filtering.js
@app/views/v3/certificates-of-compliance/query-certificate.njk
@app/views/v3/certificates-of-compliance/certificate-details.njk
@app/views/v3/certificates-of-compliance/email-organisation.njk
@app/views/v3/certificates-of-compliance/email-edit.njk
@app/views/v3/includes/certificates-of-compliance/activity-log.njk
@app/views/v3/includes/certificates-of-compliance/filter-certificates.njk
@app/views/v3/includes/certificates-of-compliance/filter-completed.njk
</context>

<tasks>

<task type="auto">
  <name>Task 1: Remove query logic from routes and filtering</name>
  <files>app/routes/v3/certificates-of-compliance.js, app/lib/coc-filtering.js</files>
  <action>
In `app/routes/v3/certificates-of-compliance.js` (1597 lines):
1. Remove the GET and POST handlers for `query-certificate` route entirely
2. In the email-organisation POST handler, remove the "query" template option — when `data['email-template']` is "query", it should no longer route to query logic or set `coc-just-queried` session flag
3. Remove the `mark-as-queried` logic from the email-edit POST handler (the radio option that marks a certificate as queried after sending email)
4. In list page GET handlers, remove "Queried" from the `reviewStatus` context variable (the review status used for tag rendering and counts)
5. Remove `previouslyQueried` flag logic wherever it appears
6. Remove any `coc-just-queried` banner flag logic
7. Remove query-related activity log seed entries (activity items with type "Queried" or similar)
8. Keep all non-query email templates (e.g., "request-information", "confirm-approval") intact

In `app/lib/coc-filtering.js` (191 lines):
1. Remove "Queried" from any review status filter arrays or switch cases
2. Ensure filtering still works for remaining statuses
  </action>
  <verify>
    <automated>cd /Users/alexcolbeck/Github/regulator-responsibility-prototype && grep -rn -i "query\|queried" app/routes/v3/certificates-of-compliance.js app/lib/coc-filtering.js | grep -v "// removed" | wc -l</automated>
  </verify>
  <done>Zero query references remain in route and filtering files. Non-query email and status functionality unchanged.</done>
</task>

<task type="auto">
  <name>Task 2: Remove query references from all view templates</name>
  <files>
    app/views/v3/certificates-of-compliance/query-certificate.njk,
    app/views/v3/certificates-of-compliance/certificate-details.njk,
    app/views/v3/certificates-of-compliance/email-organisation.njk,
    app/views/v3/certificates-of-compliance/email-edit.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--minimal-filters.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--moj-filters.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--receipt-decision.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--task-filters.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--top-filters.njk,
    app/views/v3/certificates-of-compliance/certificates-of-compliance--unified-status.njk,
    app/views/v3/includes/certificates-of-compliance/activity-log.njk,
    app/views/v3/includes/certificates-of-compliance/filter-certificates.njk,
    app/views/v3/includes/certificates-of-compliance/filter-completed.njk
  </files>
  <action>
1. DELETE `query-certificate.njk` entirely (the full query action page)

2. In `certificate-details.njk`:
   - Remove the "Query certificate" button/link from the actions section
   - Remove the "queried" notification banner (coc-just-queried)
   - Remove any "Queried" status tag rendering in the status display

3. In `email-organisation.njk`:
   - Remove the "Query" radio option from the email template selection
   - Keep other template options (request info, confirm approval, etc.)

4. In `email-edit.njk`:
   - Remove the "queried materials" checkboxes section (conditional block shown when query template selected)
   - Remove the "mark as queried" radio options
   - Keep all other email editing functionality

5. In all 7 list page variants (certificates-of-compliance.njk and 6 --variant files):
   - Remove "Queried" status tag rendering from certificate rows
   - Remove queried count/reference from any status summary sections
   - Keep all other status tags (Pending, Approved, etc.)

6. In `activity-log.njk` include:
   - Remove the conditional block that renders "Queried" activity type entries
   - Keep all other activity types

7. In `filter-certificates.njk` and `filter-completed.njk` includes:
   - Remove "Queried" from the review status filter checkbox options
   - Keep all other filter options
  </action>
  <verify>
    <automated>cd /Users/alexcolbeck/Github/regulator-responsibility-prototype && grep -rn -i "query\|queried" app/views/v3/certificates-of-compliance/ app/views/v3/includes/certificates-of-compliance/activity-log.njk app/views/v3/includes/certificates-of-compliance/filter-certificates.njk app/views/v3/includes/certificates-of-compliance/filter-completed.njk 2>/dev/null | wc -l</automated>
  </verify>
  <done>Zero query references in any v3 CoC view template. query-certificate.njk deleted. All other functionality intact.</done>
</task>

<task type="auto">
  <name>Task 3: Verify application starts and pages render</name>
  <files></files>
  <action>
1. Run `npm run dev` and verify the application starts without errors
2. Confirm these key pages render without template errors by checking the server log for any Nunjucks errors:
   - The main CoC list page
   - A certificate detail page
   - The email-organisation page
3. Grep the entire v3 directory one final time for any remaining query/queried references that were missed
  </action>
  <verify>
    <automated>cd /Users/alexcolbeck/Github/regulator-responsibility-prototype && timeout 15 npm run dev 2>&1 | head -20 ; grep -rn -i "query\|queried" app/routes/v3/certificates-of-compliance.js app/lib/coc-filtering.js app/views/v3/certificates-of-compliance/ app/views/v3/includes/certificates-of-compliance/ 2>/dev/null | grep -v "node_modules" | wc -l</automated>
  </verify>
  <done>Application starts cleanly. Zero query references remain across all v3 CoC routes, views, includes, and filtering. No Nunjucks render errors.</done>
</task>

</tasks>

<verification>
1. `grep -rni "query\|queried" app/routes/v3/certificates-of-compliance.js app/lib/coc-filtering.js app/views/v3/certificates-of-compliance/ app/views/v3/includes/certificates-of-compliance/` returns zero results
2. Application starts with `npm run dev` without errors
3. Non-query functionality (approve, cancel, email with other templates) still works as expected
</verification>

<success_criteria>
- All query-related code removed from routes, views, includes, and filtering
- query-certificate.njk page deleted
- Email workflow no longer offers Query template
- Filters no longer show Queried option
- Activity log no longer renders Queried entries
- Application runs without errors
</success_criteria>

<output>
After completion, create `.planning/quick/260320-irb-remove-query-concept-from-v3-coc-tags-em/260320-irb-SUMMARY.md`
</output>
