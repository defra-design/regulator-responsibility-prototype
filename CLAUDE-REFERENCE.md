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
- `app/docs/shared/guidance/ai-playbook.md` — Summary of the GDS AI Playbook for the UK Government (Feb 2025), with page links: the 10 principles, use cases to avoid, human oversight (UK GDPR Art 22), transparency, security, and what it means for this prototype. Use when a feature proposes AI or automation.
- `app/docs/shared/guidance/rpd_roles.md` — RPD roles and permissions matrix. Maps capabilities (inviting users, uploading/submitting data, approving/rejecting) to service roles (approved user, delegated user, admin, basic) and regulator roles (admin, basic). Use when building RBAC features or checking what actions each role can perform.

*Certificates of compliance (`app/docs/certificates-of-compliance/`):*
- `app/docs/certificates-of-compliance/overview/COC_OVERVIEW.md` — Certificate of compliance (CoC) and statement of compliance reference. Covers the statutory basis (Regs 41 and 56), who needs one, what it certifies, recycling targets, the regulator review process, data needed, enforcement consequences, and open questions. Use when building CoC review workflows, obligation verification features, or annual compliance cycle views.
- `app/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS.md` — Functional requirements for the CoC feature. User stories, business rules, certificate actions, data requirements for review and portfolio views, system constraints, and scope. Use when building or checking CoC features.
- `app/docs/certificates-of-compliance/research/COC_RESEARCH_FINDINGS.md` — Research findings from DAERA and NRW regulators. Observed behaviours, mental models, cross-regulator differences, compliance scheme specifics, and enforcement context. Use to understand how regulators actually work with certificates today.
- `app/docs/certificates-of-compliance/research/atos_product_doc.md` — Confluence product document for Certificates and Statements of Compliance regulator workflow.
- `app/docs/certificates-of-compliance/research/atos_ur_doc.md` — User research document for CoC feature.

*Archived CoC context (not up to date — only use when explicitly requested):*
- `app/docs/certificates-of-compliance/research/COC_PROTOTYPING_BRIEF.md` — Design direction for CoC prototyping. Design principles, pain points, scope decisions.
- `app/docs/certificates-of-compliance/reference/COC_MINIMUM_REGULATORY_REQUIREMENTS.md` — Minimum regulatory requirements analysis for CoC.

*Component reference:*
- `app/docs/shared/reference/MOJ_FRONTEND.md` — MoJ Frontend v11 component reference. Lists all available components, when to use MoJ over GDS equivalents, overlapping component comparison, and setup requirements. Prefer MoJ components for internal staff-facing patterns (sortable tables, filters, sub-navigation, identity bars, timelines). Check this before building custom components.
- `app/docs/shared/reference/DWP_FRONTEND.md` — DWP Frontend v5 component and pattern reference (package not installed since 25 Nov 2026) (<https://design-system.dwp.gov.uk/>). Covers the installed macros (internal-service header/footer, side/horizontal navigation, timeline, quick reference, key details bar, language toggle, UC section/action cards) plus DWP's published patterns, templates, guidance, and research write-ups. Use as a third source of approved patterns after GOV.UK and MoJ — particularly for internal services without GOV.UK branding. Pinned to v4.1.0 (v4.x requires GOV.UK Frontend 6).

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

**Where a reusable fragment goes:** a fragment lives at the lowest folder that can see everything using it, in an `includes/` folder there (or `macros/`, if it takes params or renders twice on a page). The position is what says how widely it is shared.

The v2 organisation page is the original worked example, extracting its repeated sections into `v2/includes/` — `org-banners.njk`, `org-tasks-table.njk`, `org-roles-list.njk`, `org-payments.njk`, `org-submissions.njk`. Those are v2-only and stay there.

### Current design explorations

| Page | Variants | Purpose |
|------|----------|---------|
| Organisation | `--tabbed_experiment`, `--v2` | Sub-navigation layout was chosen and promoted to the main `organisation.njk`. Original long-page design archived to `archive/organisation.html`. |

### When to create variants vs iterate

- **Create variants** when exploring fundamentally different layouts or information architecture (tabs vs sidebar vs accordion)
- **Iterate in place** when refining content, spacing, or component choices within an established layout
- **Keep variants** even after choosing a direction — they're evidence of design exploration for assessments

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

> **Note:** Workflow, agent pipeline, and PR sharing now live in `CLAUDE-AGENTS.md`.

---

## Domain rules (moved from CLAUDE.md)

Read before touching statuses, dates, obligations, allocation or mock data.

**User needs (validate features against these):** `/docs/caseworking/research/regulator-user-needs` — the central user needs log, grouped by activity, each need with a stable ID: `MON` monitoring and auto-flagging, `CWM` casework management, `INV` active investigation and comparison, `ENG` engagement and contact, `AUD` audit inspection, `NFR` cross-cutting and non-functional, `ACC` accounts and approved persons, `FEE` fees and payments, `DAT` data access and reporting. The November 2026 log renumbered nine needs (MON-04, MON-05, INV-03 to INV-08, NFR-03): the model's `crosswalk.october2026` maps each old ID to its new one. Numbers are two digits (`CWM-04`). Cite the ID when stating what a page/feature is meeting. The August 2026 `MA`/`CM`/`AI`/`EC`/`AP`/`XC` IDs and the older `CC`/`SPV`/`TD`/`CWA`/`PAY`/`SAN`/`ALLOC` IDs are dead — do not use them; the log's In prototype column names the older IDs each need replaces, and the model's crosswalk maps them. Refresh the log from a new export with `node scripts/import-user-needs.js <csv>` then `node scripts/generate-user-needs.js`.

**Domain references:** See "Domain references" at the top of this file for the full index. Key locations:
- Guidance and regulations: `app/docs/shared/guidance/`
- Certificates of compliance: `app/docs/certificates-of-compliance/`
- MoJ Frontend v11 components: `app/docs/shared/reference/MOJ_FRONTEND.md`
- DWP Frontend v5 components and patterns: `app/docs/shared/reference/DWP_FRONTEND.md` (not installed since 25 Nov 2026)
- GDS AI Playbook (Feb 2025) summary: `app/docs/shared/guidance/ai-playbook.md`. Apply it whenever a design proposes AI, auto-flagging or auto-accept: start from the need; a decision with legal effect (grant, refuse, accept, reject, cancel) stays with a human, and automation only supports it (playbook p.73; whether UK GDPR Art 22 applies is for legal to confirm); show automated output as a finding to check, with its reason.

**Key domain timing (pEPR annual cycle):** Spans three years. Recycling obligations for a compliance year are based on packaging data from the **preceding** year, and certified in the **following** year:
- **Year Y−1 (data year):** Producer collects and reports packaging data. H1 due 1 Oct (Y−1), H2 due ~1 Apr (Y).
- **Year Y (compliance year):** Obligations calculated from full Y−1 data only after both H1 and H2 submissions are accepted (shows "no data" until then, ~May). Producer acquires PRNs/PERNs during Y.
- **Year Y+1 (certification):** Producer submits CoC by 31 Jan (Y+1) certifying whether Y obligations were met (Reg 41(2)).

Example: 2025 obligations are based on 2024 packaging data, certified by 31 January 2026.

**Obligation-status data rules (must stay internally consistent):**
- Overall obligation status "Met" ⇒ **every** material-level row must be "Met" (zero shortfall, acquired ≥ obligation).
- Overall obligation status "Not met" ⇒ **at least one** material-level row must be "Not met".
- Mixed per-material states can never sit under a "Met" overall status. When mocking historical/synthetic data, enforce this before rendering.

**Status vocabularies — registration vs CSoC submissions (keep them distinct, never blur):**
- **Registration submissions** (`submissions.json`): every submission is its own case, as the case management backend works, and stays on record (user, 13 Dec 2026; `app/docs/cdp-across-journeys/audits/v4-against-production-code.md` R04). In the UI every submission is its own row. **Future enhancements**, on hold with the architect (`briefs/2026-11-26-case-management-model.md`): one case with re-submissions (user, 26 Nov 2026), and a re-submission going back to the caseworker who held the original — the backend has no link between cases and assigns nothing at intake, so a re-submission arrives Unassigned (audit R05). The original and each re-submission are never merged, so caseworkers can see something is a re-submission and compare it with the previous one. This does not apply to reporting sheets (Excel/CSV exports), which keep their own row shape. A compliance scheme's large and small submissions are separate submissions, each with its own status; the scheme's top-level `registrationStatus` is not a status of its own. Schemes register for all their members (one file can cover ~2,000 producers) and re-submit roughly monthly as membership changes.
  - **Original** statuses: **Pending, Queried, Granted, Refused, Cancelled**. **Cancelled applies only to an original registration**: it removes the producer from the public register and the regime and cancels their obligations.
  - **Re-submission** statuses: **Pending, Queried, Accepted, Rejected** — accept and reject work the same way as grant and refuse. A re-submission follows an original that was **Granted or Refused**; nothing follows a Pending or Queried original. A re-submission is never cancelled, only rejected, and its status is independent of the original's (a re-submission can be Rejected while the original stays Granted). The producer's current record is the latest submission that was decided in their favour: an Accepted re-submission becomes the current record, and a Rejected one leaves the original (e.g. Granted) as the current record.
  - Packaging data will follow the same re-submission rule later (not yet). **Cancelled does not apply to packaging data** or approved/delegated person applications.
  - **Why re-submissions happen (pEPR Regs 2024, `app/docs/shared/guidance/epr-regs.md`):** after a **refusal** the producer must submit a further application within 28 days of the refusal notice (Reg 28(3)(b)); the regulator serves that notice within 28 days of deciding, with reasons and the Reg 104 right of appeal (Reg 30(3)); fees are not refunded once the regulator has begun to consider the application (Sch 1 para 1(3)), so a re-submission pays again. While **registered**, the producer must tell the regulator about any material change to its details within 28 days (Reg 31(c)) — in RPD by re-submitting registration files (inferred). **Packaging data** found to be wrong must be re-submitted as an amended report with a resubmission charge (Reg 39(3)): £714 per producer for a direct registrant, £430 per producer through a scheme (Sch 1 paras 2(3), 3(3)). An outside summary quotes £807/£512 — possibly inflation-uplifted (Sch 1 para 8), unverified. The Regs set no resubmission charge for registration files.
- **CSoC submissions** (`certificates.json`): statuses are **Pending, Accepted, Cancelled, Not submitted** (reject and cancel are the same action). Cancelled certificates are historical records that sit outside the status tabs and leave a re-submission in the pot.

**Allocation — basic users never assign themselves work:** only the admin user allocates. A basic user works the queue they are given; they cannot browse unassigned submissions or assign work to themselves (no "Assign to me" for them). This is by design, not a gap — never flag it as one. **Only the person a case is assigned to can action it** (v4, BA requirement, user 2 Dec 2026; replaces the 22 Oct 2026 "anyone can decide" rule). Anyone can open a case to read it. A final decision (grant, refuse, accept, reject, cancel) leaves that submission held by no one and in the decider's Completed; the producer's other work stays with its holder, and a later re-submission goes back to the producer's last holder. Query keeps the holder. To cancel a decided case, the admin user assigns it from Completed first. Brief: `briefs/2026-12-02-action-only-assigned-cases.md`.

---

## Architecture (moved from CLAUDE.md)

#### Versioned routes and views
- Versioned folders: `baseline/`, `v1/`, `v2/`, `v3/`, `v4/`. Each has its own routes (`app/routes/{version}/`), views (`app/views/{version}/`), layout (`app/views/layouts/{version}.njk`), and SCSS (`app/assets/sass/_v{n}.scss`).
- **v3 and v4 are independent — never port changes between them.**
  - **v3** is the source of truth for certificates of compliance (`v3/certificates-of-compliance/main/`). Option 2 (`v3/cdp-migration/`) and the v3 CSoC allocation journey stay frozen there.
  - **v4** is the source of truth for the CDP migration: regulator index, every workflow, and allocation across them. All new CDP migration and allocation work goes in v4. It was Option 2.1 (`v3/cdp-migration__allocation/`, flattened into `v4/` on 16 Oct 2026). v4 has its own templates, layout, Sass, routes and allocation logic (`app/lib/v4/`); it shares only data (`app/data`, `app/lib/data`), decisions (`app/lib/state`) and chrome plumbing with v3. Read `app/views/v4/VERSION.md`.
- Shared logic lives in `lib/`, `data/`, `utils/`.
- Version metadata in `app/config.json`.

When changes affect versioned folders (v1, v2, v3, m1, m2, m3), ask which version(s) to apply to. Default to applying across ALL relevant versions unless told otherwise. Never create a new version folder unless explicitly asked.

#### Feature folders (v3 CoC work)
Within v3, certificate-of-compliance work lives under `app/views/v3/certificates-of-compliance/` in feature folders: `main/` (canonical), `dashboard/`, `allocation/`, `notifications/`, `historical-certificates/`, `auto-accept/`, `exploration/`. Each folder has a README.md and its own route file in `app/routes/v3/`.

**Key principles:**
- **main/ stays clean** — never modify main files to add feature-specific explorations.
- **Self-contained features** — each folder can be demoed independently.
- **Shared session data** — folders share session keys (e.g. `mvp-coc-status-overrides`) so actions in one folder are visible in others.
- **Accept/cancel actions** — feature detail pages link to the shared main action routes.

For the per-feature page-and-route layout and the shared-include conventions, see `CLAUDE-REFERENCE.md`.

#### File organization
`app/`: `config.json` (version config), `routes.js` (main routing), `routes/{version}/`, `views/{version}/`, `views/layouts/`, `lib/` (shared logic), `data/` (JSON + loaders), `utils/`, `assets/sass/`, `docs/`.

Pages in `app/views/` are auto-served as GET — `routes.js` is only needed for POST handlers and branching. Run with `npm run dev`.

---

## Front-end rules (moved from CLAUDE.md)

### Tech stack / constraints

- **Framework:** GOV.UK Prototype Kit v14.0.3 (needs Node 22 or later)
- **Templating:** Nunjucks (`.njk`)
- **Backend:** Node.js / Express.js 5. Route paths: a wildcard needs a name (`/*splat`), and there are no inline patterns such as `:name(a|b)`. A request with no body gets `{}` from shared middleware in `app/routes.js`
- **Frontend:** GOV.UK Frontend v6.6.0, MoJ Frontend v11.1.0 (pinned: v12 needs `node_modules` on the Sass load path, which the kit does not set). DWP Frontend is not installed (removed 25 Nov 2026)
- **Styling:** Sass/SCSS
- **Data:** JSON with session management
- **Markdown:** Marked

Use only macros available in Prototype Kit v14 — do NOT use `govukSectionBreak` or other macros not bundled with this version. Check macro availability before using it.

### GOV.UK design principles

1. **Efficiency over simplicity** — Internal tool for power users. **Do not follow the one-thing-per-page pattern.** Group related fields on a single page. Use section headings, fieldsets, and spacing to organise multi-field pages clearly.
2. **Use clear labels and legends** — `label` or `legend` with heading classes (`govuk-label--m`, `govuk-fieldset__legend--m`) for field groups. Reserve `isPageHeading: true` with `--l` classes for the single main `<h1>`.
3. **Progressive disclosure** — Only ask for information you need. Use the Details component to hide supplementary content.
4. **Consistent component usage** — Always use GOV.UK Nunjucks macros rather than raw HTML. **Macros are globally available in Prototype Kit v13+ — no `{% from %}` imports needed.**
5. **Accessible by default** — Don't override component styles or structure without a strong reason. Include hint text where it helps; fieldsets for related inputs; visible labels.
6. **Use the GOV.UK grid** — `govuk-grid-row` and `govuk-grid-column-*`. Never custom CSS grid or flexbox when GOV.UK grid classes work.
7. **Sentence case for headings** — Only capitalise the first letter and proper nouns. Applies to all headings, titles, labels, and navigation.

#### v3 data — one source, variants by option
**Reusable by default, a variant only when asked.** Every v3 page reads the same data and the same decisions:
- Rows come from `app/lib/data/` (`certificates`, `registrations`, `packaging`, `applications`). Don't `require()` a data JSON into a v3 route to build rows of your own.
- Accept, cancel, grant, refuse and query go through `app/lib/state/` (`certificates`, `decisions`), into one shared store per record type, so a decision shows in every journey.
- A folder that needs different behaviour passes an option (its own wording, a rule flag, a separate store) and says why in its README. Don't copy the loader.
- Before and after any data or state change: `npm test` (runs jest, `check:data` and `check:journeys`), and `npm run snapshot capture <before>` / `capture <after>` / `compare <before> <after>` (v3 and v4 pages) to prove which pages changed.

#### Routes vs templates — separation of concerns
Routes handle data, logic, and redirects. Templates handle ALL HTML and presentation. **Never build HTML strings in route files** — not even small fragments. Pass raw data objects to the template and render in Nunjucks.

#### POST redirects — include the version prefix
Use `'/' + version + '/path'` in `res.redirect()`. `res.redirect('/path')` is absolute and does NOT auto-prepend the mount prefix.

#### Checkbox POST handlers — strip `_unchecked`
Prototype Kit's `auto-store-data.js` appends a hidden `_unchecked` value for every checkbox group on submit. Always filter it out before counting/iterating:
```javascript
selected = (Array.isArray(selected) ? selected : [selected].filter(Boolean))
  .filter(function (v) { return v && v !== '_unchecked' })
```

#### Nunjucks array filters do not exist
Nunjucks has no `merge`, `concat`, `slice`, `filter`, or `map` array filters — they will cause template render errors. Use the `.push()` pattern. See `CLAUDE-REFERENCE.md` ("Building govukTable rows dynamically" and "Grouping data by category in templates").

#### Number formatting
Use `{{ value | numComma }}` for thousands separators. Defined in `app/filters.js`.

#### Input naming
Use `lowercase-with-hyphens` for input `name` attributes (e.g. `full-name`, `date-of-birth`).

#### Page sub-captions — don't reference the regulator persona
The `govuk-caption-l` above an H1 describes the **subject** of the page (e.g. "Compliance year 2026"), not the regulator type or role. The exception is a persona-picker / regulator-index page whose entire job is to disambiguate regulator type. When mirroring a page from main, copy the caption verbatim.

#### Tabbed list pages — render every panel
Any tabbed page should render every tab panel into the DOM (use `govuk-tabs__panel--hidden` for inactive panels), so a static capture (e.g. a before/after screenshot) shows the full page and JS-off users can still reach every panel. Reference: `app/views/v3/certificates-of-compliance/main/includes/submissions-tabs.njk`.

**Exception: the v4 allocation lists** (CSoC, registration, packaging data, approved people) use the `@defra/waste-regulator-components-fe` package's `wrcTabsList`, `wrcSortingColumnHeader` and pagination include. Each tab is a link to its own page, and only the active panel is rendered. The route reads `sort=column[direction]` and `page=N`, sorts the tab and passes one page of 20 rows: `serverTab` in `app/routes/v4/cdp-migration.js`, `sortAndPageTab` in `app/lib/v4/allocation-list-view.js` (certificates), both over `app/lib/v4/server-list.js`. The package's pagination template reads a page-level `pagination`; a `{% set %}` inside a macro does not reach it, so the route passes it.

#### Tables — always wrap in the MoJ scrollable pane
Every table sits in `<div class="moj-scrollable-pane" role="region" tabindex="0">` so it scrolls horizontally within its own container on narrow viewports instead of pushing the page sideways (MoJ Frontend component, CSS only). Applies to raw `<table>` markup and `govukTable` alike, inside tab panels or not. `application.js` names each pane from its caption with `aria-labelledby`, so do not add an `aria-label`. In allocation tables the pane goes *inside* the multi-select root, so neither MoJ module is affected. Do not use it on a table with multi-line cells that must grow vertically.

#### `govukTabs` macro does not support HTML in labels
Build tabs manually using `govuk-tabs` CSS classes if you need HTML (e.g. `govukTag`) inside tab labels.

#### MoJ Frontend modules — one module per `data-module`
Two MoJ Frontend modules cannot share a single `data-module` attribute. govuk-frontend's `createAll` uses exact-match selectors and both modules silently fail to attach. Wrap a sortable table in a separate `<div data-module="moj-multi-select">` if both behaviours are needed.

Reference (working): `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk`. The pre-existing `allocation/assign.njk` pattern is **broken** — don't copy it.

#### SCSS — GOV.UK first
Always use GOV.UK Design System classes, mixins, and utilities before writing custom CSS. Checklist: (1) GOV.UK utility class? (2) GOV.UK Sass mixin? (3) Combine existing classes? (4) Only then custom SCSS. Each version has its own SCSS file (e.g. `_v1.scss`) wrapped in `.v1 { ... }`. Utility class list and Sass mixin reference in `CLAUDE-REFERENCE.md`.

### Component anti-patterns

- Inline radios only for yes/no questions with 2 options.
- Avoid select/dropdown — radios are almost always better.
- Never a date picker — three text inputs are faster and more accessible.
- Always a `caption` on tables.
- `format: "numeric"` only for purely numeric data (currency, totals) — not for "14 days" style text.
- Always `visuallyHiddenText` on summary list change links.
- `behaviour: "exclusive"` for "None of the above" checkbox options.
- Always "Select all that apply" hint text on checkboxes.
- Errors: `govukErrorSummary` at page top + inline `errorMessage` on each field.

#### Question page heading rules
For single inputs, the label IS the heading (`isPageHeading: true` + `classes: "govuk-label--l"`). For radios/checkboxes, the legend IS the heading (`isPageHeading: true` + `classes: "govuk-fieldset__legend--l"`). See `CLAUDE-REFERENCE.md` for code examples.

### Prototype UI defaults

- **Stack dashboard sections vertically** (full width) — no multi-column grids for section layout.
- **Use `govukTable` for lists** — not card layouts (cards only for summary/stat sections).
- **Limit displayed data to 15–25 items** using `.slice()` in route handlers.
- **Apply generous spacing** — `govuk-spacing(4)` to `govuk-spacing(6)` for custom containers.
- **Always apply `govuk-link` class** to links in custom components.
- **Search boxes**: a search that submits the page by GET uses the `@defra/waste-regulator-components-fe` package's `wrcSearch` macro, imported in `layouts/main.njk` (example: `v4/certificates-of-compliance/includes/list-search.njk`). It has a text button and takes `action`, `hiddenFields`, `id`, `name`, `label`, `searchTerm` and `errorMessage`; it cannot set input attributes. A search it cannot do (a POST form, or a filter that does not submit) uses the MoJ search component (https://design-patterns.service.justice.gov.uk/components/search/), inline layout with the icon button (`iconButton: true`); v4's shared button: `v4/includes/search-button.njk`. Keep the component's own spacing and width — no custom SCSS. v3 searches are hand-built and unchanged.

### Data conventions

- Primary sources: `app/data/submissions.json` (registrations), `app/data/certificates.json` (CoC).
- Use `app/data/data-loader.js` for processing/flattening.
- `orgName` for organisation names; `name` for person names in `persons[]`.
- `refNumber` only applies to Registration submissions — don't display for other types.
- Always check field existence before accessing; use fallback values for optional fields.
- Reference data via `req.session.data`. Store temporary UI flags in session (check → display → clear).
- `currentUser` object (team, role, teamLabel, roleLabel) is available in all templates.

Full schema and form/notification conventions in `CLAUDE-REFERENCE.md`.
