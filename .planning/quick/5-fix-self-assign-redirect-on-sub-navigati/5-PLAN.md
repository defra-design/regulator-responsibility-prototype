---
phase: quick
plan: 5
type: execute
wave: 1
depends_on: []
files_modified:
  - app/views/v2/includes/org-tasks-table.njk
  - app/routes/v2/dashboard.js
autonomous: true
requirements: [BUG-5]
must_haves:
  truths:
    - "Self-assign from a variant org page redirects back to that same variant page"
    - "Self-assign from the base organisation page still works as before"
    - "Unassign from a variant org page redirects back to that same variant page"
  artifacts:
    - path: "app/views/v2/includes/org-tasks-table.njk"
      provides: "Hidden from-page field in self-assign form"
      contains: "from-page"
    - path: "app/routes/v2/dashboard.js"
      provides: "Variant-aware redirect in self-assign and unassign handlers"
      contains: "from-page"
  key_links:
    - from: "app/views/v2/includes/org-tasks-table.njk"
      to: "app/routes/v2/dashboard.js"
      via: "POST form hidden field from-page"
      pattern: "from-page"
---

<objective>
Fix self-assign (and unassign) redirect so users return to the correct organisation page variant instead of always landing on the base `/v2/organisation` page.

Purpose: When a caseworker self-assigns a task from a design variant page (e.g. sub-navigation experiment), they currently get bounced to the base organisation page, losing their place.
Output: Both self-assign and unassign POST handlers use a `from-page` field to redirect back to the originating variant.
</objective>

<execution_context>
@/Users/alexcolbeck/.claude/get-shit-done/workflows/execute-plan.md
@/Users/alexcolbeck/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/routes/v2/dashboard.js
@app/views/v2/includes/org-tasks-table.njk
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add from-page hidden field and fix redirect handlers</name>
  <files>app/views/v2/includes/org-tasks-table.njk, app/routes/v2/dashboard.js</files>
  <action>
1. In `app/views/v2/includes/org-tasks-table.njk`, in the self-assign form (around line 120-124), add a hidden field after the existing `from-org` field:
   ```
   <input type="hidden" name="from-page" value="{{ orgPageVariant or '' }}">
   ```
   The variable `orgPageVariant` will be set by variant templates before they include this file (e.g. `organisation--sub-navigation_experiment`). When not set (base page), it defaults to empty string.

2. In `app/routes/v2/dashboard.js`, update the `POST /self-assign` handler (line 335-341):
   - Read `req.body['from-page']`
   - Validate it against an allowlist of known variant suffixes: `['organisation--v2', 'organisation--tabbed_experiment', 'organisation--sub-navigation_experiment', 'organisation--accordion_experiment']`
   - If valid, redirect to `/v2/{from-page}?orgId={fromOrg}`
   - If not valid or empty, use existing behaviour: redirect to `/v2/organisation?orgId={fromOrg}`

3. Apply the same pattern to the `POST /unassign` handler (line 426-430) and the `GET /unassign` handler (line 367, 372) — read `from-page` from `req.body` (POST) or `req.query` (GET), validate against same allowlist, redirect accordingly.

4. For the unassign flow, the `GET /unassign` renders the unassign confirmation page — pass `fromPage` through to the template so the confirmation form can include it as a hidden field. Update `app/views/v2/unassign.njk` to add `<input type="hidden" name="from-page" value="{{ fromPage }}">` in the form. Also pass `fromPage` as a query param on the unassign link in `org-tasks-table.njk`.

5. In each variant template that includes org-tasks-table.njk, set the variable before the include. For example in `organisation--sub-navigation_experiment.njk`, add `{% set orgPageVariant = "organisation--sub-navigation_experiment" %}` near the top (after extends, before content block usage). Do the same for `--tabbed_experiment`, `--accordion_experiment`, and `--v2` variants.

IMPORTANT: Use an allowlist for validation — never redirect to an arbitrary user-supplied path. The allowlist is the array of known variant page names.
  </action>
  <verify>
    <automated>cd /Users/alexcolbeck/Github/regulator-responsibility-prototype && grep -n "from-page" app/views/v2/includes/org-tasks-table.njk app/routes/v2/dashboard.js app/views/v2/organisation--*.njk app/views/v2/unassign.njk</automated>
  </verify>
  <done>Self-assign from any variant org page redirects back to that variant. Unassign from any variant org page redirects back to that variant. Base organisation page behaviour unchanged. All redirects validated against allowlist of known variants.</done>
</task>

</tasks>

<verification>
1. Start dev server with `npm run dev`
2. Navigate to `/v2/organisation--sub-navigation_experiment?orgId={someOrg}`
3. Click "Self-assign" on an unassigned task
4. Confirm redirect lands on `/v2/organisation--sub-navigation_experiment?orgId={someOrg}` (not base `/v2/organisation`)
5. Repeat for base `/v2/organisation` — should still redirect to base page
</verification>

<success_criteria>
- Self-assign from variant pages redirects back to the same variant
- Self-assign from base page redirects back to base page (no regression)
- Unassign flow preserves variant context through GET confirm and POST action
- No open redirect vulnerability (allowlist validation in place)
</success_criteria>

<output>
After completion, create `.planning/quick/5-fix-self-assign-redirect-on-sub-navigati/5-SUMMARY.md`
</output>
