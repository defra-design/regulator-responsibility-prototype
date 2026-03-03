---
phase: quick-3
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/routes/v2/actions.js
  - app/views/v2/organisation.njk
autonomous: true
requirements: [QUICK-3]

must_haves:
  truths:
    - "Clicking Approve on the org page immediately processes the approval without navigating to a confirmation page"
    - "After approval, the org page shows a success banner with an Undo link"
    - "Clicking Undo reverses the approval, restoring the task to the pending list"
    - "Reject and Query flows remain unchanged (still use confirmation pages)"
  artifacts:
    - path: "app/routes/v2/actions.js"
      provides: "Direct approve POST handler, undo GET route"
    - path: "app/views/v2/organisation.njk"
      provides: "Updated approval banner with undo link"
  key_links:
    - from: "app/views/v2/organisation.njk"
      to: "/v2/{taskType}/undo-approve"
      via: "Undo link in notification banner"
      pattern: "undo-approve"
    - from: "app/routes/v2/actions.js"
      to: "session actioned-refs and actioned-submissions"
      via: "Undo route removes task from actioned lists"
      pattern: "undo-approve"
---

<objective>
Replace the four approval confirmation pages (registration, packaging-data, approved-person, org-details) with direct-action approve + undo banner pattern.

Purpose: Reduce clicks for the most common caseworker action. Currently approval requires navigating to a separate "Are you sure?" page, then clicking confirm. This changes it to: click Approve -> immediate processing -> success banner with Undo link.

Output: Updated actions.js route handlers and organisation.njk banner template.
</objective>

<execution_context>
@/Users/alexcolbeck/.claude/get-shit-done/workflows/execute-plan.md
@/Users/alexcolbeck/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/routes/v2/actions.js
@app/views/v2/organisation.njk
@app/views/v2/registration/approve.njk
</context>

<interfaces>
<!-- Key functions and patterns the executor needs from actions.js -->

From app/routes/v2/actions.js:
```javascript
// findTask(ref, taskType, personId) — returns task object or null
// setActionFlags(req, ref, actionType, task, taskType, currentUser) — stores action in session:
//   - pushes composite key (ref:taskType[:personId]) to v2-actioned-refs
//   - pushes actionedSubmission object to v2-actioned-submissions
//   - sets v2-action-ref, v2-action-type, v2-action-orgName, v2-action-taskType (banner flags)
//   - calls removeAllocation() for the actioned task
// detailPageUrl(taskType, ref, from, orgId, personId) — builds detail page URL
// redirectUrl(from, orgId) — returns org page or dashboard URL
// TASK_TYPE_LABELS — { 'registration': 'registration', ... }
```

From app/views/v2/organisation.njk (banner pattern):
```nunjucks
<!-- actionBanner object has: ref, type, orgName, taskLabel -->
<!-- type == 'approved' shows success banner -->
<!-- type == 'rejected' shows important banner -->
<!-- type == 'queried' shows success banner -->
```

From app/routes/v2/dashboard.js (organisation route):
```javascript
// actionBanner is read from session flags v2-action-ref, v2-action-type, etc.
// Flags are deleted immediately after reading (one-time display pattern)
```
</interfaces>

<tasks>

<task type="auto">
  <name>Task 1: Convert approve routes from GET+POST confirmation to direct POST action with undo</name>
  <files>app/routes/v2/actions.js</files>
  <action>
In `registerActionRoutes`, for each of the four task types:

1. **Change the Approve button hrefs in organisation.njk from GET links to POST forms** — but first handle the route side:

2. **Remove the GET `/{taskType}/approve` route handlers** (lines 168-186 pattern). These served the confirmation pages which are no longer needed.

3. **Keep the POST `/{taskType}/approve` handlers** but change them to accept query params as well as body params. Currently the Approve buttons on the org page are `<a href="...">` links (GET). Change them to small inline `<form method="post">` submissions instead. The POST handler already works correctly — it calls `setActionFlags` and redirects. But it currently reads from `req.body`. Since we're converting from a form with hidden inputs to an inline form, keep reading from `req.body`.

4. **Add undo session data**: In `setActionFlags`, additionally store `v2-undo-data` in session with the info needed to reverse the approval:
   ```javascript
   req.session.data['v2-undo-data'] = {
     ref: ref,
     taskType: taskType,
     personId: task.personId || null,
     taskKey: taskKey,  // the composite key that was pushed to v2-actioned-refs
     orgId: task.orgId
   }
   ```
   Store this ONLY for 'approved' actions (not reject/query). Overwrite any previous undo data (only most recent approval is undoable).

5. **Add GET `/{taskType}/undo-approve` route** for each task type (inside the forEach loop):
   ```javascript
   router.get('/' + taskType + '/undo-approve', function (req, res) {
     var undoData = req.session.data['v2-undo-data']
     if (!undoData || undoData.taskType !== taskType) {
       return res.redirect('/v2/dashboard')
     }

     var orgId = undoData.orgId

     // Remove the task key from actioned refs
     var actionedRefs = req.session.data['v2-actioned-refs'] || []
     var idx = actionedRefs.indexOf(undoData.taskKey)
     if (idx !== -1) {
       actionedRefs.splice(idx, 1)
       req.session.data['v2-actioned-refs'] = actionedRefs
     }

     // Remove the corresponding actioned submission
     var actionedSubmissions = req.session.data['v2-actioned-submissions'] || []
     req.session.data['v2-actioned-submissions'] = actionedSubmissions.filter(function (s) {
       return !(s.refNumber === undoData.ref && s.orgId === orgId)
     })

     // Clear undo data (one-time use)
     delete req.session.data['v2-undo-data']

     // Clear any lingering action banner flags so the approval banner doesn't re-show
     delete req.session.data['v2-action-ref']
     delete req.session.data['v2-action-type']
     delete req.session.data['v2-action-orgName']
     delete req.session.data['v2-action-taskType']

     // Set undo-success banner flag
     req.session.data['v2-undo-success'] = true

     res.redirect('/v2/organisation?orgId=' + orgId)
   })
   ```

Keep reject and query GET/POST routes completely unchanged.
  </action>
  <verify>Run `npm run dev` and confirm the server starts without errors. Verify the four approval confirmation GET routes no longer exist by checking the route registrations in actions.js.</verify>
  <done>All four approve GET confirmation routes removed. POST approve routes still work. Undo route registered for all four task types. Undo data stored in session on approve. Reject/query flows untouched.</done>
</task>

<task type="auto">
  <name>Task 2: Update org page approve buttons to inline forms and add undo link to success banner</name>
  <files>app/views/v2/organisation.njk, app/routes/v2/dashboard.js</files>
  <action>
**In `app/views/v2/organisation.njk`:**

1. **Replace all four Approve button `<a href>` links with inline POST forms.** There are four button groups (registration ~line 306, packaging-data ~line 406, approved-person ~line 511, org-details ~line 634). For each, replace the Approve govukButton (which currently uses `href`) with a small form:

   For registration (line 306-309):
   ```nunjucks
   <form method="post" action="/v2/registration/approve" class="govuk-!-margin-bottom-0" style="display:inline">
     <input type="hidden" name="ref" value="{{ task.refNumber }}">
     <input type="hidden" name="from" value="org">
     <input type="hidden" name="orgId" value="{{ org.orgId }}">
     {{ govukButton({ text: "Approve" }) }}
   </form>
   ```

   For packaging-data (line 406-409): same pattern with `action="/v2/packaging-data/approve"`.

   For approved-person (line 512-515): same pattern with `action="/v2/approved-person/approve"` and add `<input type="hidden" name="personId" value="{{ task.personId }}">`.

   For org-details (line 635-638): same pattern with `action="/v2/org-details/approve"`.

   Keep Reject, Query, and Unassign buttons exactly as they are (they use `href` and that's correct — they go to confirmation/reason pages).

2. **Update the approval success banner** (lines 35-46) to include an Undo link. Replace the existing `actionBanner.type == 'approved'` block:

   ```nunjucks
   {% if actionBanner.type == 'approved' %}
     {% set bannerHtml %}
       <h3 class="govuk-notification-banner__heading">
         {{ actionBanner.orgName }}'s {{ actionBanner.taskLabel }} has been approved
       </h3>
       <p class="govuk-body">The organisation has been notified by email.</p>
       {% if undoAvailable %}
         <p class="govuk-body">
           <a href="/v2/{{ actionBanner.undoTaskType }}/undo-approve" class="govuk-link govuk-link--no-visited-state">Undo this approval</a>
         </p>
       {% endif %}
     {% endset %}
     {{ govukNotificationBanner({
       html: bannerHtml,
       type: "success",
       titleText: "Success"
     }) }}
   ```

3. **Add undo success banner** after the existing banner blocks (after the unassignBanner block, around line 107):
   ```nunjucks
   {% if undoSuccessBanner %}
     <div class="govuk-grid-row">
       <div class="govuk-grid-column-two-thirds">
         {% set undoBannerHtml %}
           <h3 class="govuk-notification-banner__heading">
             Approval has been undone
           </h3>
           <p class="govuk-body">The task has been restored to the pending list.</p>
         {% endset %}
         {{ govukNotificationBanner({
           html: undoBannerHtml,
           type: "success",
           titleText: "Success"
         }) }}
       </div>
     </div>
   {% endif %}
   ```

**In `app/routes/v2/dashboard.js` (organisation route handler, ~line 428):**

4. **Pass undo availability and task type to template.** After reading the actionBanner flags (around line 441), add:
   ```javascript
   // Check if undo is available for this approval
   var undoAvailable = false
   var undoData = req.session.data['v2-undo-data']
   if (actionBanner && actionBanner.type === 'approved' && undoData) {
     undoAvailable = true
     actionBanner.undoTaskType = undoData.taskType
   }
   ```

5. **Read and clear undo success banner flag** (after the unassign banner block, around line 455):
   ```javascript
   var undoSuccessBanner = false
   if (req.session.data && req.session.data['v2-undo-success']) {
     undoSuccessBanner = true
     delete req.session.data['v2-undo-success']
   }
   ```

6. **Pass new variables to template render** — add `undoAvailable`, `undoSuccessBanner` to the `res.render` call (around line 640):
   ```javascript
   undoAvailable: undoAvailable,
   undoSuccessBanner: undoSuccessBanner
   ```

Note: The Approve button is inside a `govuk-button-group` alongside Reject, Query, and Unassign. Wrapping just the Approve in a form while the others remain as links is fine — the `display:inline` on the form and the `govuk-button-group` flex layout will handle spacing correctly. If the spacing looks off, add `class="govuk-!-margin-right-3"` to the form element.
  </action>
  <verify>Run `npm run dev`. Navigate to an organisation page with pending tasks. Click Approve — should immediately process and show success banner with "Undo this approval" link. Click Undo — task should reappear in the pending list with an "Approval has been undone" banner. Verify Reject and Query buttons still navigate to their confirmation/reason pages.</verify>
  <done>Approve buttons are inline forms (no confirmation page). Success banner shows undo link. Undo restores the task. Reject and query flows unchanged.</done>
</task>

</tasks>

<verification>
1. All four task types (registration, packaging-data, approved-person, org-details) approve directly without confirmation page
2. Success banner appears after each approval with undo link
3. Clicking undo restores the task to the pending list and shows undo confirmation banner
4. Reject flow still goes to reason page for all four types
5. Query flow still goes to query page for all four types
6. Server starts cleanly with `npm run dev`
</verification>

<success_criteria>
- Approve action is one click from the org page (no intermediate page)
- Undo link in success banner reverses the approval
- Reject and query flows are completely unchanged
- No JavaScript errors or server crashes
</success_criteria>

<output>
After completion, create `.planning/quick/3-replace-approval-confirmation-pages-with/3-SUMMARY.md`
</output>
