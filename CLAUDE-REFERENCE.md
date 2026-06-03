# Claude AI Reference — Extended Patterns & Guides

This file contains detailed patterns, examples, and reference material extracted from CLAUDE.md to keep the main file under the performance threshold. Read this file when you need the full detail on any of these topics.

---

## Domain references

*Guidance and regulations (`app/docs/shared/guidance/`):*
- `app/docs/shared/guidance/PEPR_GUIDANCE.md` — pEPR submission rules, reporting frequencies, key dates, and typical organisation lifecycle. Use when building timeline data, setting realistic submission periods, or creating prototype content.
- `app/docs/shared/guidance/PEPR_REGULATIONS.md` — Summary of The Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024. The statutory instrument governing pEPR. Use when checking regulatory accuracy, understanding producer classes, compliance scheme rules, approved person requirements, enforcement powers, and how prototype features map to specific regulations.
- `app/docs/shared/guidance/PRN_OBLIGATIONS.md` — PRN/PERN obligations under EPR. Covers recycling targets by material (2025–2027), obligation calculation formulas, waste disposal fee rates, key dates/deadlines, compliance scheme responsibilities, and obligation status tracking. Use when building PRN dashboards, obligation tracking features, or compliance views.
- `app/docs/shared/guidance/epr-regs.md` — Full text of The Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024 (SI 2024/1332). Use as the authoritative statutory reference when you need to check exact regulation wording.
- `app/docs/shared/guidance/gov-guidance.md` — Government guidance on EPR exported from GOV.UK. Covers producers, fees, recycling obligations, compliance schemes, reprocessors, exporters, materials facilities, and online marketplaces. Use for scheme operation details, policy intent, and how guidance applies in practice.
- `app/docs/shared/guidance/q-and-a.md` — EPR Q&A reference. Covers common questions about payments, direct debits, registration, and scheme operation. Use for edge cases, practical interpretations, and helpdesk-level answers.
- `app/docs/shared/guidance/rpd_roles.md` — RPD roles and permissions matrix. Maps capabilities (inviting users, uploading/submitting data, approving/rejecting) to service roles (approved user, delegated user, admin, basic) and regulator roles (admin, basic). Use when building RBAC features or checking what actions each role can perform.

*Certificates of compliance (`app/docs/certificates-of-compliance/`):*
- `app/docs/certificates-of-compliance/overview/COC_OVERVIEW.md` — Certificate of compliance (CoC) and statement of compliance reference. Covers the statutory basis (Regs 41 and 56), who needs one, what it certifies, recycling targets, the regulator review process, data needed, enforcement consequences, and open questions. Use when building CoC review workflows, obligation verification features, or annual compliance cycle views.
- `app/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS.md` — Functional requirements for the CoC feature. User stories, business rules, certificate actions, data requirements for review and portfolio views, system constraints, and scope. Use when building or checking CoC features.
- `app/docs/certificates-of-compliance/research/COC_RESEARCH_FINDINGS.md` — Research findings from DAERA and NRW regulators. Observed behaviours, mental models, cross-regulator differences, compliance scheme specifics, and enforcement context. Use to understand how regulators actually work with certificates today.
- `app/docs/certificates-of-compliance/research/atos_product_doc.md` — Confluence product document for Certificates and Statements of Compliance regulator workflow.
- `app/docs/certificates-of-compliance/research/atos_ur_doc.md` — User research document for CoC feature.

*Archived CoC context (not up to date — only use when explicitly requested):*
- `app/docs/certificates-of-compliance/reference/COC_PROCESS_MAP.md` — Certificate of compliance user journeys and regulator workload stages.
- `app/docs/certificates-of-compliance/research/COC_PROTOTYPING_BRIEF.md` — Design direction for CoC prototyping. Design principles, pain points, scope decisions.
- `app/docs/certificates-of-compliance/reference/COC_MINIMUM_REGULATORY_REQUIREMENTS.md` — Minimum regulatory requirements analysis for CoC.

*Component reference:*
- `app/docs/shared/reference/MOJ_FRONTEND.md` — MoJ Frontend v8 component reference. Lists all available components, when to use MoJ over GDS equivalents, overlapping component comparison, and setup requirements. Prefer MoJ components for internal staff-facing patterns (sortable tables, filters, sub-navigation, identity bars, timelines). Check this before building custom components.
- `app/docs/shared/reference/DWP_FRONTEND.md` — DWP Frontend v3 component and pattern reference (<https://design-system.dwp.gov.uk/>). Covers the installed macros (internal-service header/footer, side/horizontal navigation, timeline, quick reference, key details bar, language toggle, UC section/action cards) plus DWP's published patterns, templates, guidance, and research write-ups. Use as a third source of approved patterns after GOV.UK and MoJ — particularly for internal services without GOV.UK branding. Pinned to v3.4.0 (v4.x requires the GOV.UK Frontend rebrand colour API).

---

## GOV.UK utility classes

Use these in templates via `classes` property or directly in HTML:
- **Grid**: `govuk-grid-row`, `govuk-grid-column-two-thirds`, `govuk-grid-column-one-third`, `govuk-grid-column-full`, etc.
- **Typography**: `govuk-heading-xl/l/m/s`, `govuk-body`, `govuk-body-l/s`, `govuk-body-xs`
- **Spacing**: `govuk-!-margin-bottom-6`, `govuk-!-padding-top-4` (scale: 0-9) — covers margin/padding for all sides
- **Width**: `govuk-!-width-one-quarter`, `govuk-!-width-one-third`, `govuk-!-width-one-half`, `govuk-!-width-two-thirds`, `govuk-!-width-three-quarters`, `govuk-!-width-full` — use on table header cells via `classes` to control column width
- **Display**: `govuk-!-display-none`, `govuk-!-display-inline`, `govuk-!-display-inline-block`, `govuk-!-display-block`
- **Font**: `govuk-!-font-weight-bold`, `govuk-!-font-weight-regular`, `govuk-!-font-size-14/16/19/24/27/36/48/80`
- **Text alignment**: `govuk-!-text-align-left`, `govuk-!-text-align-centre`, `govuk-!-text-align-right`
- **Lists**: `govuk-list`, `govuk-list--bullet`, `govuk-list--number`, `govuk-list--spaced`
- **Links**: `govuk-link`, `govuk-link--no-visited-state`, `govuk-link--no-underline`, `govuk-link--inverse`
- **Visibility**: `govuk-visually-hidden`, `govuk-!-static-margin-0`
- **Input widths**: `govuk-input--width-20/10/5/4/3/2` for fixed character widths

---

## GOV.UK Sass mixins

Use these when you MUST write custom SCSS:
- `@include govuk-font($size: 19, $weight: bold)` — typography (never set `font-family` or `font-size` directly)
- `@include govuk-link-common` + `@include govuk-link-style-default` — link underline/hover behaviour
- `@include govuk-link-style-no-visited-state` — prevent visited colour
- `@include govuk-link-style-no-underline` — remove default underline
- `@include govuk-media-query($from: tablet)` — responsive breakpoints
- `@include govuk-focusable` — standard focus styles
- `govuk-spacing(4)` — spacing scale function (use instead of hardcoded px/rem values)
- `govuk-colour("blue")`, `govuk-colour("mid-grey")`, etc. — colour palette (never use hex colours that exist in the palette)
- `$govuk-focus-colour`, `$govuk-secondary-text-colour` — design tokens

---

## GOV.UK component quick reference

| Component | Macro | Common use |
|-----------|-------|------------|
| Button | `govukButton` | Form submission, CTAs |
| Text input | `govukInput` | Single-line text |
| Textarea | `govukTextarea` | Multi-line text |
| Radios | `govukRadios` | Single selection |
| Checkboxes | `govukCheckboxes` | Multiple selection |
| Select | `govukSelect` | Dropdown (use sparingly — radios preferred) |
| Date input | `govukDateInput` | Day/month/year entry (never a date picker) |
| File upload | `govukFileUpload` | File uploads |
| Character count | `govukCharacterCount` | Text with length limits |
| Summary list | `govukSummaryList` | Check your answers |
| Table | `govukTable` | Tabular data |
| Tabs | `govukTabs` | Organise content |
| Accordion | `govukAccordion` | Collapsible sections |
| Details | `govukDetails` | Progressive disclosure |
| Inset text | `govukInsetText` | Distinguishing information |
| Warning text | `govukWarningText` | Important warnings |
| Panel | `govukPanel` | Confirmation pages |
| Tag | `govukTag` | Status indicators |
| Phase banner | `govukPhaseBanner` | Alpha/Beta indicator |
| Notification banner | `govukNotificationBanner` | Important announcements |
| Error summary | `govukErrorSummary` | Form error list |
| Breadcrumbs | `govukBreadcrumbs` | Navigation hierarchy |
| Back link | `govukBackLink` | Previous page link |
| Pagination | `govukPagination` | Multi-page navigation |
| Task list | `govukTaskList` | Multi-section services |
| Exit this page | `govukExitThisPage` | Emergency exit |

---

## Error handling pattern (full example)

Every form page should handle validation errors:

1. Error summary at the top of the page (links to each field with an error)
2. Inline error message on each field
3. Red left border on the errored field's form group

```nunjucks
{% if errorSummary %}
  {{ govukErrorSummary({
    titleText: "There is a problem",
    errorList: [
      {
        text: "Enter your full name",
        href: "#full-name"
      }
    ]
  }) }}
{% endif %}

{{ govukInput({
  label: {
    text: "Full name",
    isPageHeading: true,
    classes: "govuk-label--l"
  },
  id: "full-name",
  name: "full-name",
  errorMessage: {
    text: "Enter your full name"
  } if errors['full-name']
}) }}
```

---

## Common patterns

### Check your answers
Use `govukSummaryList` with change links before submission. Always include `visuallyHiddenText` on change links for accessibility.

### Confirmation page
Use `govukPanel` with reference number and follow with clear next steps.

### Change links that return to check-your-answers
```nunjucks
{# On check-your-answers page #}
actions: {
  items: [{
    href: "/full-name?change=true",
    text: "Change",
    visuallyHiddenText: "name"
  }]
}
```
```javascript
// In routes.js
router.post('/full-name-answer', function (req, res) {
  if (req.query.change === 'true' || req.session.data['change']) {
    res.redirect('/check-your-answers')
  } else {
    res.redirect('/next-question')
  }
})
```

### Displaying radio values as readable text
```nunjucks
{% set licenceTypes = {
  "rod": "Rod fishing licence",
  "net": "Net fishing licence"
} %}
{{ licenceTypes[data['licence-type']] or data['licence-type'] }}
```

### Formatting dates from date input
```nunjucks
{# Date inputs store three separate values #}
{% set months = ['', 'January', 'February', 'March', 'April', 'May', 'June',
                 'July', 'August', 'September', 'October', 'November', 'December'] %}
{{ data['dob-day'] }} {{ months[data['dob-month'] | int] }} {{ data['dob-year'] }}
```

### Session-based UI patterns
**Example: Rejection Flow**
1. POST to reject endpoint → Set session flags
2. Redirect to details page with ID
3. GET details page → Check flags → Show banner
4. Clear flags immediately after displaying

### Filtering lists
```javascript
let filtered = submissions.filter(s => {
  if (searchTerm) {
    return s.orgName.toLowerCase().includes(searchTerm.toLowerCase());
  }
  return true;
});
```

### Finding by ID
```javascript
const submission = submissions.find(s =>
  s.orgId === id || s.refNumber === id
);
```

### Dynamic table rows
Use includes to build table rows dynamically:
```nunjucks
{% include "v1/includes/submission-table-rows.njk" %}
```

### Building govukTable rows dynamically
When table rows need conditional content, build the rows array with `.push()`:
```nunjucks
{% set tableRows = [] %}
{% for task in tasks %}
  {% set statusHtml %}
    {{ govukTag({ text: "Pending", classes: "govuk-tag--blue" }) }}
    {% if task.isResubmission %}
      <span style="display:block;height:8px"></span>
      {{ govukTag({ text: "Re-submission", classes: "govuk-tag--yellow" }) }}
    {% endif %}
  {% endset %}
  {% set tableRows = (tableRows.push([
    { text: task.orgName },
    { html: statusHtml, classes: "v2-status-column" },
    { html: actionHtml }
  ]), tableRows) %}
{% endfor %}

{{ govukTable({
  head: [
    { text: "Organisation", classes: "govuk-!-width-one-quarter" },
    { text: "Status" },
    { text: "Actions" }
  ],
  rows: tableRows
}) }}
```

### Grouping data by category in templates
When you need to display items grouped by a key (e.g., tasks by team), collect unique keys first, then filter items per key:
```nunjucks
{# Step 1: Collect unique keys #}
{% set teamKeys = [] %}
{% for task in allTasks %}
  {% if task.teamKey not in teamKeys %}
    {% set teamKeys = (teamKeys.push(task.teamKey), teamKeys) %}
  {% endif %}
{% endfor %}

{# Step 2: Render per group with heading + table #}
{% for key in teamKeys %}
  {% set groupTasks = [] %}
  {% for task in allTasks %}
    {% if task.teamKey == key %}
      {% set groupTasks = (groupTasks.push(task), groupTasks) %}
    {% endif %}
  {% endfor %}
  <h3 class="govuk-heading-m">{{ groupTasks[0].teamLabel }}</h3>
  {# ... build table from groupTasks ... #}
{% endfor %}
```

---

## Analysing screenshots to build flows

When the user provides one or more screenshots of an existing service, design, or Figma frame, use this process to derive the prototype structure before writing any code.

### Step 1: Identify each screen

For each screenshot, extract:

- **Page type** — What GDS pattern does this match? (question page, check your answers, task list, confirmation, etc.)
- **Page heading (h1)** — What is the question or title being asked?
- **Components present** — List every GOV.UK component visible (radios, input, date input, summary list, etc.)
- **Form field names** — Infer the `name` attribute values from labels (e.g. "Full name" → `full-name`)
- **Content** — Any hint text, body copy, warning text, inset text visible
- **Actions** — What buttons exist and what do they say? ("Continue", "Save and continue", "Confirm and submit", etc.)

### Step 2: Map the sequence

Once each screen is identified, establish the flow:

- **Order** — What is the likely sequence of screens based on their content and context?
- **Entry point** — Which screen is the start page or first question?
- **Branching** — Are there any screens that appear to be conditional routes? Look for: different follow-up questions based on a radio answer, optional screens, error states shown as separate screens, alternative paths (e.g. "UK address" vs "international address")
- **Terminal screens** — Which screen ends the flow? (confirmation panel, summary, etc.)

### Step 3: Define routes

Translate the flow into route definitions. For each screen, document:

```
Screen: [page name]
  File: app/views/[filename].njk
  Route: POST /[filename]-answer → redirect to [next-screen]
  Branch: if data['[field-name]'] === '[value]' → redirect to [branch-screen]
  Session data stored: [field-name-1], [field-name-2]
```

### Step 4: Output a flow plan

Before writing any code, present a structured summary for the user to confirm:

```
FLOW PLAN
─────────────────────────────
1. [screen-name].njk          Question: "..."    Components: radios
2. [screen-name].njk          Question: "..."    Components: input (text)
3. [screen-name].njk          Branch: if [x] → screen 3a, else → screen 4
   └─ 3a. [screen-name].njk   Question: "..."    Components: date input
4. check-your-answers.njk     Pattern: Check your answers
5. confirmation.njk           Pattern: Confirmation panel

Routes required:
  POST /[name]-answer → /[next]
  POST /[branch]-answer → branches to /[a] or /[b]

Session data keys: [list all field names]
```

Ask the user: "Does this flow look right before I build it?" — only proceed to code once confirmed.

### Screenshot analysis tips

- **Radio buttons visible** → infer a branching route is likely needed
- **Summary list with "Change" links** → this is a check-your-answers page; extract all the keys and values as field names for session data
- **Green panel with large text** → confirmation page; note the reference number format if visible
- **Multiple columns or a sidebar** → check if this is a task list pattern
- **Red border or error summary** → this is an error state of an existing page, not a new screen; map it to the same route with validation logic
- **"Back" link present** → note what screen it should link back to
- **Phase banner (Alpha/Beta)** → include `govukPhaseBanner` in the layout
- If a screen is unclear, state your best interpretation and flag it: "I'm reading this as a [X] page — is that right?"

### Example: Three screenshots → routes.js

Given screenshots of: (1) "Are you a UK resident?" radios, (2) "Enter your UK address" inputs, (3) "Enter your international address" inputs:

```javascript
router.post('/residency-answer', function (request, response) {
  if (request.session.data['residency'] === 'uk') {
    response.redirect('/uk-address')
  } else {
    response.redirect('/international-address')
  }
})

router.post('/uk-address-answer', function (request, response) {
  response.redirect('/check-your-answers')
})

router.post('/international-address-answer', function (request, response) {
  response.redirect('/check-your-answers')
})
```

---

## Design exploration variants (full guide)

When exploring different design approaches for a page or feature, create **design variant files** rather than overwriting existing work. This documents the design thinking and provides evidence of exploration for GDS assessments.

### Naming convention

Use a double-dash suffix on the base filename:

```
app/views/{version}/{page-name}--{variant-name}.njk
```

Examples:
- `organisation--tabbed.njk` — Tabbed workspace layout
- `organisation--sidenav.njk` — Left sidebar navigation layout
- `organisation--accordion.njk` — Accordion layout

### Variant file structure

Each variant file must include a **comment block at the top** documenting:
1. **Design variant name** and one-sentence summary
2. **Exploration rationale** — What hypothesis this variant tests
3. **Trade-offs** — Pros and cons of this approach

```nunjucks
{#
  Design variant: [Name]
  ======================
  [One-sentence summary of the layout approach]

  Exploration rationale: [What this tests / why it exists]

  Trade-offs:
  + [Pro 1]
  + [Pro 2]
  - [Con 1]
  - [Con 2]
#}
```

### Route handler pattern

Add variant paths to the existing route handler array and detect the template via `req.path`:

```javascript
router.get(['/page', '/page--variant-a', '/page--variant-b'], function (req, res) {
  var template = 'v2/page'
  if (req.path.indexOf('page--variant-a') !== -1) template = 'v2/page--variant-a'
  else if (req.path.indexOf('page--variant-b') !== -1) template = 'v2/page--variant-b'
  res.render(template, { /* same data for all variants */ })
})
```

All variants receive the **same data** — only the presentation differs. This ensures fair comparison.

### Shared includes

Extract repeated section content into `includes/` files to avoid duplicating logic across variants:
- `includes/org-banners.njk` — Notification banners
- `includes/org-tasks-table.njk` — Tasks summary table
- `includes/org-roles-list.njk` — Roles and permissions
- `includes/org-payments.njk` — Payment details
- `includes/org-submissions.njk` — Previous submissions table

### Current design explorations

| Page | Variants | Purpose |
|------|----------|---------|
| Organisation | `--tabbed_experiment`, `--v2` | Sub-navigation layout was chosen and promoted to the main `organisation.njk`. Original long-page design archived to `archive/organisation.html`. |

### When to create variants vs iterate

- **Create variants** when exploring fundamentally different layouts or information architecture (tabs vs sidebar vs accordion)
- **Iterate in place** when refining content, spacing, or component choices within an established layout
- **Keep variants** even after choosing a direction — they're evidence of design exploration for assessments

### Historical iterations (date-suffix convention)

When replacing a page design with a new direction, preserve the previous version as a **frozen static HTML snapshot** alongside the active file. Use a date suffix:

```
app/views/{version}/{page-name}--YYYY-MM-DD.html   ← dated iteration (frozen HTML)
app/views/{version}/{page-name}--{slug}.njk         ← layout variant (live Nunjucks)
```

Example:
- `certificate-details.njk` — active, routed, uses shared includes
- `certificate-details--2026-04-23.html` — frozen iteration snapshot
- `certificate-details--sticky-actions.njk` — alternative live layout variant

**Why static HTML for iterations?** Dated `.njk` files would extend shared layouts and includes, so later edits to those shared files silently change the historical snapshot — breaking the design-history record. Static HTML freezes the page at capture time.

**Capturing a snapshot:**

```bash
npm run dev                                            # dev server must be running
node scripts/snapshot-page.js <page-url> [date]        # defaults to today
```

Example: `node scripts/snapshot-page.js /v3/certificates-of-compliance/main/certificates 2026-04-23`

The "View other versions" modal in the v3 layout auto-detects these files — dated `.html` appears under "Page iterations", slug `.njk` appears under "Design exploration". See `app/utils/find-variants.js`.

**Routing:** Static `.html` files are served automatically by Prototype Kit. Layout variants (`.njk`) need a route if they need data.

**Snapshot gotchas:**

- **Conditional sections** — `{% if %}` branches not taken at capture time are absent from the snapshot forever. Pick a record (e.g. an orgId) whose state exercises the sections you want preserved.
- **Tabs** — the snapshot script enforces that any `<div class="govuk-tabs">` block has more than one `govuk-tabs__panel` child. The GOV.UK Tabs pattern requires every panel to be in the DOM so JS can toggle them; rendering only the active panel breaks tab navigation in static HTML. See "Tabbed list pages — snapshot rule" in `CLAUDE.md` and the reference implementation at `app/views/v3/certificates-of-compliance/main/includes/submissions-tabs--simplified.njk`.

---

## Coding conventions — detail

### Nunjucks page template

```nunjucks
{% extends "layouts/" + version + ".njk" %}

{% block pageTitle %}
  Question or page title – Service name – GOV.UK
{% endblock %}

{% block beforeContent %}
  {{ govukBackLink({
    text: "Back",
    href: "javascript:window.history.back()"
  }) }}
{% endblock %}

{% block content %}
  <div class="govuk-grid-row">
    <div class="govuk-grid-column-two-thirds">
      <!-- Content here -->
    </div>
  </div>
{% endblock %}
```

When editing templates, preserve existing grid wrappers (`govuk-grid-row`, `govuk-grid-column-*`) unless explicitly asked to remove them. Be careful with Nunjucks variable scoping — variables set inside blocks/loops may not be accessible outside them.

### Question page heading patterns

```nunjucks
{# Single input — label IS the heading #}
{{ govukInput({
  label: {
    text: "What is your email address?",
    isPageHeading: true,
    classes: "govuk-label--l"
  },
  id: "email",
  name: "email"
}) }}

{# Radios/checkboxes — legend IS the heading #}
{{ govukRadios({
  fieldset: {
    legend: {
      text: "Where do you live?",
      isPageHeading: true,
      classes: "govuk-fieldset__legend--l"
    }
  },
  name: "where-do-you-live",
  items: [...]
}) }}
```

### Express route GET pattern

```javascript
router.get('/page-name', function (req, res) {
  const submissions = req.session.data['submissions'] || [];
  const id = req.query.id;
  const submission = submissions.find(s => s.orgId === id);
  res.render('v1/folder/page-name', { submission: submission });
});
```

### Express POST handlers

- Validate required fields, store data in session, redirect (never render directly from POST).
- Always include the version prefix in `res.redirect()` URLs. Use `'/' + version + '/path'` — `res.redirect('/path')` is absolute and does NOT auto-prepend the mount prefix.

### Checkbox handler — full pattern

```javascript
router.post('/assign-to-caseworker', function (req, res) {
  var selected = req.body['selected-orgs']
  if (!selected) selected = []
  if (!Array.isArray(selected)) selected = [selected]
  // Filter Prototype Kit's `_unchecked` sentinel before counting/iterating
  selected = selected.filter(function (v) { return v && v !== '_unchecked' })

  selected.forEach(function (orgId) { /* ... */ })
  res.redirect('/' + version + '/next-page')
})
```

Applies to every POST that reads a checkbox array, not just `selected-orgs`.

---

## Data structure

### `submissions.json`

```json
{
  "orgName": "Organisation Name",
  "type": ["compliance-scheme"],
  "typeLabel": "Compliance scheme",
  "orgId": "123456",
  "refNumber": "R25EP1234567891",
  "date": "15 Nov 2025",
  "time": "14:32:00",
  "status": "Pending",
  "persons": [{ "name": "Person Name", "type": "Approved person" }]
}
```

### Key field rules

- `orgName` — organisation name (use this instead of `name`).
- `persons[].name` — person name (nested, stays as `name`).
- `refNumber` only applies to Registration submissions — don't display for other types.
- Always check field existence before accessing; use fallback values for optional fields.

---

## Best practices

### Data consistency

- Use `orgName` for organisation names, `name` for person names in `persons[]`.
- Keep field names consistent across versions.
- Document data usage (see `app/docs/caseworking/audits/CW_DATA_AUDIT.md`).

### Forms

- Button text is usually "Continue" (not "Next" or "Submit"); final submit "Accept and send".
- **Always clear session data after multi-step flow completion** — create a GET route that deletes session keys and redirects to the landing page.

### Notifications

- `govukNotificationBanner` macro with types: `"success"`, `"information"`, `"error"`.
- Clear session flags immediately after display (the "check flag → display → clear" pattern).

---

> **Note:** Workflow, agent pipeline, snapshot capture, and PR sharing now live in `CLAUDE-AGENTS.md`.
