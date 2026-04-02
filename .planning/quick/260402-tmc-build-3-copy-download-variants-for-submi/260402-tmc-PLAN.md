---
phase: quick
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/views/v3/mvp/coc/certificates--copy-button-submissions.njk
  - app/views/v3/mvp/coc/includes/submissions-tabs--copy-button.njk
  - app/views/v3/mvp/coc/certificates--multi-select-submissions.njk
  - app/views/v3/mvp/coc/includes/submissions-tabs--multi-select.njk
  - app/views/v3/mvp/coc/certificates--clipboard-submissions.njk
  - app/views/v3/mvp/coc/includes/submissions-tabs--clipboard.njk
  - app/routes/v3/mvp-coc.js
  - app/views/index.njk
autonomous: true
requirements: []

must_haves:
  truths:
    - "Variant A shows a copy icon next to each org name that copies orgName + orgId to clipboard"
    - "Variant B shows MoJ multi-select checkboxes with select-all and a Download CSV button for selected rows"
    - "Variant C shows MoJ multi-select checkboxes with a Copy to clipboard button that produces tab-separated text"
    - "All three variants are accessible from the index page"
  artifacts:
    - path: "app/views/v3/mvp/coc/certificates--copy-button-submissions.njk"
      provides: "Variant A page"
    - path: "app/views/v3/mvp/coc/certificates--multi-select-submissions.njk"
      provides: "Variant B page"
    - path: "app/views/v3/mvp/coc/certificates--clipboard-submissions.njk"
      provides: "Variant C page"
  key_links:
    - from: "variant pages"
      to: "getCertificatesRenderData"
      via: "GET routes in mvp-coc.js"
      pattern: "getCertificatesRenderData"
---

<objective>
Build 3 copy/download variant pages for the submitted certificates tab to help regulators transfer data into an allocation spreadsheet.

Purpose: Currently regulators manually copy-paste individual org names from the table into a spreadsheet. These 3 variants explore different approaches to streamline that workflow.
Output: 3 variant page files, 3 variant tab includes, GET routes (+ 1 POST for CSV), index page links.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@app/views/v3/mvp/coc/certificates--cards-submissions.njk (existing variant to use as page template)
@app/views/v3/mvp/coc/includes/submissions-tabs.njk (base tabs include to duplicate and modify)
@app/routes/v3/mvp-coc.js (route handler with getCertificatesRenderData)
@app/views/index.njk (index page for variant links)

<interfaces>
<!-- From mvp-coc.js — getCertificatesRenderData returns: -->
```javascript
{
  tabData: [],          // Paginated array of cert objects for active tab
  activeTab: 'submitted',
  submittedCount: N,
  compliantCount: N,
  nonCompliantCount: N,
  cancelledCount: N,
  notSubmittedCount: N,
  totalOrgs: N,
  totalItems: N,
  searchTerm: '',
  searchResults: [],
  deadlinePassed: false,
  version: 'v3',
  pageNumber: 1,
  totalPages: N
}
```

<!-- Each cert object in tabData has: -->
```javascript
{
  orgName: 'Organisation Name',
  orgId: '123456',
  typeLabel: 'Large producer',
  obligationStatus: 'met' | 'not-met',
  obligationPercent: 85,
  submissionDate: '2027-01-15',
  reviewStatus: 'Pending',
  resubmission: false
}
```

<!-- MoJ multi-select table markup pattern: -->
```html
<table class="govuk-table" data-module="moj-multi-select" data-id-prefix="certs-">
  <thead>
    <tr>
      <th id="certs-select-all"></th>  <!-- JS injects select-all checkbox here -->
      <th>Organisation</th>
      ...
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <div class="govuk-checkboxes__item govuk-checkboxes--small moj-multi-select__checkbox">
          <input type="checkbox" class="govuk-checkboxes__input" id="cert-{{ orgId }}">
          <label class="govuk-label govuk-checkboxes__label" for="cert-{{ orgId }}">
            <span class="govuk-visually-hidden">Select {{ orgName }}</span>
          </label>
        </div>
      </td>
      <td>...</td>
    </tr>
  </tbody>
</table>
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create 3 variant tab includes and page files</name>
  <files>
    app/views/v3/mvp/coc/includes/submissions-tabs--copy-button.njk
    app/views/v3/mvp/coc/includes/submissions-tabs--multi-select.njk
    app/views/v3/mvp/coc/includes/submissions-tabs--clipboard.njk
    app/views/v3/mvp/coc/certificates--copy-button-submissions.njk
    app/views/v3/mvp/coc/certificates--multi-select-submissions.njk
    app/views/v3/mvp/coc/certificates--clipboard-submissions.njk
  </files>
  <action>
    **Create 3 tab include files** by duplicating `submissions-tabs.njk` and modifying the table in each:

    **A. `submissions-tabs--copy-button.njk`:**
    - In the Organisation cell, after the orgName link + orgId hint, add a small copy button:
      `<button class="govuk-link govuk-body-s" style="cursor:pointer; border:none; background:none; padding:0; text-decoration:underline; margin-left:4px;" onclick="navigator.clipboard.writeText('{{ cert.orgName }}\t{{ cert.orgId }}'); this.textContent='Copied'; setTimeout(function(){this.textContent='Copy'}.bind(this),1500)">Copy</button>`
    - The button copies orgName + tab + orgId (tab-separated so it pastes into two Excel cells).
    - Place the button on the orgId hint line, after the orgId text.

    **B. `submissions-tabs--multi-select.njk`:**
    - Add `data-module="moj-multi-select" data-id-prefix="certs-"` to the `<table>` element. Remove `data-module="moj-sortable-table"` (cannot have two data-module values).
    - Add a new first `<th>` in the header row with `id="certs-select-all"` and empty content (JS auto-fills the select-all checkbox).
    - Add a new first `<td>` in each body row containing the MoJ checkbox markup (see interfaces above) using `cert.orgId` for the id and `cert.orgName` for the visually-hidden label.
    - Add a data attribute `data-org='{{ cert.orgName | replace("'", "&#39;") }}' data-orgid='{{ cert.orgId }}' data-type='{{ cert.typeLabel }}' data-obligation='{{ "Met" if cert.obligationStatus == "met" else "Not met" }}' data-date='{{ cert.submissionDate | displayDate or "" }}'` on each `<tr>` in tbody, so the CSV POST route can read these.
    - Above the table (after the existing "Download list (CSV)" button), add a conditional action bar:
      ```
      <div id="multi-select-actions" style="display:none" class="govuk-!-margin-bottom-4">
        <form method="post" action="/{{ version }}/mvp/coc/export-selected">
          <input type="hidden" name="selected-orgs" id="selected-orgs-input" value="">
          {{ govukButton({ text: "Download selected (CSV)", classes: "govuk-button--secondary" }) }}
        </form>
      </div>
      ```
    - Add an inline `<script>` at the bottom that: (1) listens for change events on `.govuk-checkboxes__input` inside the table, (2) collects checked checkbox ids → extracts orgIds, (3) shows/hides the action bar, (4) sets the hidden input value to a JSON array of orgIds.

    **C. `submissions-tabs--clipboard.njk`:**
    - Same multi-select checkbox table as variant B (same `data-module="moj-multi-select"` etc.).
    - Same data attributes on `<tr>` rows.
    - Instead of the CSV download form, the action bar has:
      ```
      <div id="multi-select-actions" style="display:none" class="govuk-!-margin-bottom-4">
        <button class="govuk-button govuk-button--secondary" id="copy-selected-btn">Copy selected to clipboard</button>
        <span id="copy-feedback" class="govuk-body-s govuk-!-margin-left-2" style="display:none">Copied!</span>
      </div>
      ```
    - Add an inline `<script>` that: (1) same checkbox listener as B for show/hide, (2) on #copy-selected-btn click, reads data attributes from checked rows, (3) builds tab-separated text with header row "Organisation\tOrg ID\tType\tObligation\tSubmitted" then one row per selected cert, (4) copies to clipboard via `navigator.clipboard.writeText()`, (5) shows "Copied!" feedback for 2 seconds.

    **Create 3 page files** by duplicating `certificates--cards-submissions.njk` for each variant:

    Each page file follows the exact same structure as `certificates--cards-submissions.njk` but:
    - Update the variant comment block at top with variant name, rationale, trade-offs.
    - Change the sub-nav "Submissions" link to point to the variant's own URL.
    - Change `{% include "v3/mvp/coc/includes/submissions-tabs.njk" %}` to include the variant's tab file.
    - Keep the Overview sub-nav link pointing to `certificates--cards-overview`.

    Specific sub-nav link updates:
    - Variant A: `href="/{{ version }}/mvp/coc/certificates--copy-button-submissions"`
    - Variant B: `href="/{{ version }}/mvp/coc/certificates--multi-select-submissions"`
    - Variant C: `href="/{{ version }}/mvp/coc/certificates--clipboard-submissions"`
  </action>
  <verify>
    <automated>ls -la app/views/v3/mvp/coc/certificates--copy-button-submissions.njk app/views/v3/mvp/coc/certificates--multi-select-submissions.njk app/views/v3/mvp/coc/certificates--clipboard-submissions.njk app/views/v3/mvp/coc/includes/submissions-tabs--copy-button.njk app/views/v3/mvp/coc/includes/submissions-tabs--multi-select.njk app/views/v3/mvp/coc/includes/submissions-tabs--clipboard.njk && echo "All 6 files exist"</automated>
  </verify>
  <done>6 new template files exist — 3 page files and 3 tab includes with variant-specific markup</done>
</task>

<task type="auto">
  <name>Task 2: Add routes and CSV POST handler, update index page</name>
  <files>
    app/routes/v3/mvp-coc.js
    app/views/index.njk
  </files>
  <action>
    **Add 3 GET routes** in `mvp-coc.js` inside `registerMvpCocRoutes`, following the existing pattern (e.g., the `certificates--cards-submissions` route):

    ```javascript
    // GET /mvp/coc/certificates--copy-button-submissions
    router.get('/mvp/coc/certificates--copy-button-submissions', function (req, res) {
      var data = getCertificatesRenderData(req)
      res.render(version + '/mvp/coc/certificates--copy-button-submissions', data)
    })

    // GET /mvp/coc/certificates--multi-select-submissions
    router.get('/mvp/coc/certificates--multi-select-submissions', function (req, res) {
      var data = getCertificatesRenderData(req)
      res.render(version + '/mvp/coc/certificates--multi-select-submissions', data)
    })

    // GET /mvp/coc/certificates--clipboard-submissions
    router.get('/mvp/coc/certificates--clipboard-submissions', function (req, res) {
      var data = getCertificatesRenderData(req)
      res.render(version + '/mvp/coc/certificates--clipboard-submissions', data)
    })
    ```

    **Add 1 POST route** for variant B's CSV download of selected rows:

    ```javascript
    // POST /mvp/coc/export-selected — CSV of selected certificates
    router.post('/mvp/coc/export-selected', function (req, res) {
      var selectedOrgIds = []
      try { selectedOrgIds = JSON.parse(req.body['selected-orgs'] || '[]') } catch (e) { selectedOrgIds = [] }
      if (!selectedOrgIds.length) {
        return res.redirect('/' + version + '/mvp/coc/certificates--multi-select-submissions')
      }

      var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
      var selected = allCerts.filter(function (c) { return selectedOrgIds.indexOf(c.orgId) !== -1 })

      function csvEscape (val) {
        var str = (val === undefined || val === null) ? '' : String(val)
        if (/^[=+\-@\t\r]/.test(str)) { str = "'" + str }
        return '"' + str.replace(/"/g, '""') + '"'
      }

      var rows = ['Organisation name,Organisation ID,Type,Obligation,Submission date']
      selected.forEach(function (cert) {
        var obligationLabel = cert.obligationStatus === 'met' ? 'Met' : 'Not met - ' + cert.obligationPercent + '%'
        var dateLabel = formatDisplayDate(cert.submissionDate) || ''
        rows.push([csvEscape(cert.orgName), cert.orgId, csvEscape(cert.typeLabel), obligationLabel, dateLabel].join(','))
      })

      res.setHeader('Content-Type', 'text/csv')
      res.setHeader('Content-Disposition', 'attachment; filename="selected-coc-2026.csv"')
      res.send(rows.join('\n'))
    })
    ```

    **Update `index.njk`:** Add a new `govukDetails` section after the existing "Portfolio list variants (2)" details component (around line 190, before the "Archived variants" details). Insert:

    ```nunjucks
    {{ govukDetails({
      summaryText: "Data transfer variants (3)",
      html: '<p class="govuk-body-s govuk-!-margin-bottom-2">Three approaches to copying certificate data into an allocation spreadsheet.</p>
        <ul class="govuk-list govuk-list--spaced govuk-!-margin-bottom-0">
          <li>
            <a href="/v3/mvp/coc/certificates--copy-button-submissions" class="govuk-link">A. Copy button (per-row)</a><br>
            <span class="govuk-body-s">Small copy button next to each org name, copies org name and ID to clipboard</span>
          </li>
          <li>
            <a href="/v3/mvp/coc/certificates--multi-select-submissions" class="govuk-link">B. Multi-select + CSV download</a><br>
            <span class="govuk-body-s">MoJ multi-select checkboxes with bulk CSV download of selected rows</span>
          </li>
          <li>
            <a href="/v3/mvp/coc/certificates--clipboard-submissions" class="govuk-link">C. Multi-select + Copy to clipboard</a><br>
            <span class="govuk-body-s">MoJ multi-select checkboxes with bulk copy as tab-separated text for pasting into spreadsheets</span>
          </li>
        </ul>'
    }) }}
    ```
  </action>
  <verify>
    <automated>cd /Users/alexcolbeck/Github/regulator-responsibility-prototype && grep -c "copy-button-submissions\|multi-select-submissions\|clipboard-submissions" app/routes/v3/mvp-coc.js && grep -c "Data transfer variants" app/views/index.njk && npm run dev -- --port 3999 &>/dev/null & sleep 3 && curl -s -o /dev/null -w "%{http_code}" http://localhost:3999/v3/mvp/coc/certificates--copy-button-submissions && curl -s -o /dev/null -w "%{http_code}" http://localhost:3999/v3/mvp/coc/certificates--multi-select-submissions && curl -s -o /dev/null -w "%{http_code}" http://localhost:3999/v3/mvp/coc/certificates--clipboard-submissions && kill %1 2>/dev/null; echo " done"</automated>
  </verify>
  <done>3 GET routes and 1 POST route registered, all 3 variant pages return 200, index page lists all 3 variants under "Data transfer variants"</done>
</task>

</tasks>

<verification>
- All 3 variant pages load at their URLs without errors
- Variant A: clicking Copy next to an org name copies text to clipboard
- Variant B: checkboxes appear, select-all works, Download CSV generates a file with selected rows
- Variant C: checkboxes appear, select-all works, Copy to clipboard produces tab-separated text
- Index page shows "Data transfer variants (3)" details component with links to all 3
</verification>

<success_criteria>
- 6 new template files created (3 pages + 3 tab includes)
- 3 GET routes and 1 POST route added to mvp-coc.js
- Index page updated with variant links
- All pages render without Nunjucks errors
</success_criteria>

<output>
After completion, create `.planning/quick/260402-tmc-build-3-copy-download-variants-for-submi/260402-tmc-SUMMARY.md`
</output>
