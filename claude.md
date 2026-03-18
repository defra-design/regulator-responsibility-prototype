# Claude AI Rules for Regulator Responsibility Prototype

## Project context

This is a **GOV.UK Prototype Kit** application for exploring solutions that support UK regulator agencies in receiving, reviewing, and assessing producer and compliance scheme registration and packaging data.

**User groups:**
- Information management staff
- Data analysts
- Compliance officers

**Developer:** Interaction Designer in a UK government digital delivery team with coding experience, seeking help with complex coding concepts and creating interactive, data-driven prototypes.

**Domain references:**

*Guidance and regulations (`docs/guidance/`):*
- `docs/guidance/PEPR_GUIDANCE.md` — pEPR submission rules, reporting frequencies, key dates, and typical organisation lifecycle. Use when building timeline data, setting realistic submission periods, or creating prototype content.
- `docs/guidance/PEPR_REGULATIONS.md` — Summary of The Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024. The statutory instrument governing pEPR. Use when checking regulatory accuracy, understanding producer classes, compliance scheme rules, approved person requirements, enforcement powers, and how prototype features map to specific regulations.
- `docs/guidance/PRN_OBLIGATIONS.md` — PRN/PERN obligations under EPR. Covers recycling targets by material (2025–2027), obligation calculation formulas, waste disposal fee rates, key dates/deadlines, compliance scheme responsibilities, and obligation status tracking. Use when building PRN dashboards, obligation tracking features, or compliance views.
- `docs/guidance/epr-regs.md` — Full text of The Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024 (SI 2024/1332). Use as the authoritative statutory reference when you need to check exact regulation wording.
- `docs/guidance/gov-guidance.md` — Government guidance on EPR exported from GOV.UK. Covers producers, fees, recycling obligations, compliance schemes, reprocessors, exporters, materials facilities, and online marketplaces. Use for scheme operation details, policy intent, and how guidance applies in practice.
- `docs/guidance/q-and-a.md` — EPR Q&A reference. Covers common questions about payments, direct debits, registration, and scheme operation. Use for edge cases, practical interpretations, and helpdesk-level answers.
- `docs/guidance/roles/rpd_roles.md` — RPD roles and permissions matrix. Maps capabilities (inviting users, uploading/submitting data, approving/rejecting) to service roles (approved user, delegated user, admin, basic) and regulator roles (admin, basic). Use when building RBAC features or checking what actions each role can perform.

*Certificates of compliance (`docs/COC_*`):*
- `docs/COC_OVERVIEW.md` — Certificate of compliance (CoC) and statement of compliance reference. Covers the statutory basis (Regs 41 and 56), who needs one, what it certifies, recycling targets, the regulator review process, data needed, enforcement consequences, and open questions. Use when building CoC review workflows, obligation verification features, or annual compliance cycle views.
- `docs/COC_PROCESS_MAP.md` — Certificate of compliance user journeys, focused on regulator workload. Covers the annual cycle as context, with detailed regulator stages: review and verification, query handling, enforcement, and non-submission response. Includes regulator work areas, scheme differences, data needs per task, and known pain points.
- `docs/COC_RESEARCH_FINDINGS.md` — Research findings from DAERA and NRW regulators. Observed behaviours, mental models, cross-regulator differences, compliance scheme specifics, and enforcement context. Use to understand how regulators actually work with certificates today.
- `docs/COC_REQUIREMENTS.md` — Functional requirements for the CoC feature. User stories, business rules, certificate actions, data requirements for review and portfolio views, system constraints, and scope. Use when building or checking CoC features.
- `docs/COC_PROTOTYPING_BRIEF.md` — Design direction for CoC prototyping. Design principles, pain points mapped to prototype responses, scope decisions, and themed feature areas. Use when planning what to build and test.

*Component reference:*
- `docs/MOJ_FRONTEND.md` — MoJ Frontend v8 component reference. Lists all available components, when to use MoJ over GDS equivalents, overlapping component comparison, and setup requirements. Prefer MoJ components for internal staff-facing patterns (sortable tables, filters, sub-navigation, identity bars, timelines). Check this before building custom components.

**Key domain timing (pEPR annual cycle):**
The annual cycle spans three years. Recycling obligations for a compliance year are based on packaging data from the **preceding** year, and certified in the **following** year:
- **Year Y-1 (data year):** Producer collects and reports packaging data. H1 due 1 Oct (Y-1), H2 due ~1 Apr (Y).
- **Year Y (compliance year):** Obligations calculated from full-year Y-1 data only after both H1 and H2 submissions are accepted (shows "no data" until then, ~May). Producer acquires PRNs/PERNs during Y.
- **Year Y+1 (certification):** Producer submits CoC by 31 Jan (Y+1) certifying whether Y obligations were met (Reg 41(2)).
Example: 2025 obligations are based on 2024 packaging data, and certified by 31 January 2026.

---

## Core technologies

- **Framework:** GOV.UK Prototype Kit v13.18.1
- **Templating:** Nunjucks (`.njk` files)
- **Backend:** Node.js with Express.js
- **Frontend:** GOV.UK Frontend v5.13.0, MoJ Frontend v8
- **Styling:** Sass/SCSS
- **Data:** JSON-based with session management
- **Markdown:** Marked library for documentation rendering

---

## GOV.UK design principles

When building pages, always follow these principles from the GDS Design System and Service Standard:

1. **Efficiency over simplicity** — This is an internal tool for power users (caseworkers, compliance officers). **Do not follow the one-thing-per-page pattern.** Group related fields on a single page where it makes sense. Users value speed and fewer clicks over step-by-step hand-holding. Use section headings, fieldsets, and spacing to organise multi-field pages clearly.

2. **Use clear labels and legends** — Use `label` or `legend` with appropriate heading classes (`govuk-label--m`, `govuk-fieldset__legend--m`) for field groups within a page. Reserve `isPageHeading: true` with `govuk-label--l` / `govuk-fieldset__legend--l` for the single main `<h1>` on the page, not for every field.

3. **Progressive disclosure** — Only ask for information you need. Use the Details component to hide supplementary content. Don't front-load users with information.

4. **Consistent component usage** — Always use GOV.UK Nunjucks macros rather than writing raw HTML. The macros handle accessibility, error states, and responsive behaviour correctly. **Macros are globally available in Prototype Kit v13+ — you do NOT need `{% from %}` import statements.**

5. **Accessible by default** — GOV.UK Frontend components meet WCAG 2.2 AA. Don't override component styles or structure unless you have a strong reason. Always include hint text where it helps, always use fieldsets to group related inputs, always provide visible labels.

6. **Use the GOV.UK grid** — Layout uses `govuk-grid-row` and `govuk-grid-column-*` classes. Main content is typically `two-thirds` width. Never use custom CSS grid or flexbox when the GOV.UK grid classes work.

7. **Sentence case for headings** — Follow the GDS content style guide: use sentence case for all headings, titles, and labels. Only capitalise the first letter and proper nouns. For example, "Check your answers" not "Check Your Answers". This applies to page headings, section titles, navigation links, and documentation.

---

## Architecture principles

### 1. Versioned architecture
- Use **versioned routes and views** (`baseline/`, `v1/`, etc.)
- Keep **shared code** in `lib/`, `data/`, and `utils/` directories
- Store **version metadata** in `app/config.json`
- Each version has its own layout file in `views/layouts/`

### 2. Reusable components
- Create **Nunjucks includes** for repeated UI patterns
- Store includes in `views/{version}/includes/`
- Use parameterized macros from GOV.UK Frontend components
- Build reusable logic functions in `lib/` and `utils/`

### 3. Data-driven design
- Primary data source: `app/data/submissions.json`
- Use data loader (`app/data/data-loader.js`) for processing/flattening
- Reference data via `req.session.data` in routes
- Store temporary UI state flags in session (e.g., banner displays)

---

## File organization

```
app/
├── config.json              # Version configuration
├── routes.js                # Main routing & page discovery
├── routes/{version}/        # Version-specific route handlers
├── views/{version}/         # Version-specific templates
├── views/layouts/           # Layout templates per version
├── lib/                     # Shared reusable logic
├── data/                    # JSON data & loaders
├── utils/                   # Helper utilities
├── assets/sass/             # SCSS with version-specific files
└── docs/                    # Documentation (markdown)
```

Key points about Prototype Kit v13+:
- The kit is an npm package — core files live in `node_modules`, not the project
- Pages in `app/views/` are automatically served as GET routes — you only need `routes.js` for POST handlers and branching
- Run with `npm run dev`

---

## Coding conventions

### Nunjucks templates

**Page Template Structure:**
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

**GOV.UK Components:**
- Always use GOV.UK macros (e.g., `govukButton`, `govukTable`, `govukSummaryList`)
- Macros are globally available — no imports needed
- Use utility classes (e.g., `govuk-!-margin-bottom-6`) for spacing/styling overrides
- Avoid inline styles; prefer utility classes or SCSS

**Question page heading rules:**
```nunjucks
{# For single inputs — label IS the heading #}
{{ govukInput({
  label: {
    text: "What is your email address?",
    isPageHeading: true,
    classes: "govuk-label--l"
  },
  id: "email",
  name: "email"
}) }}

{# For radios/checkboxes — legend IS the heading #}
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

**Data References:**
- Use `data` object for form inputs and session data
- Use `or` for fallbacks: `{{ data['full-name'] or 'Not provided' }}`
- Loop over arrays with `{% for item in items %}`
- Use filters sparingly; prefer route-side processing
- **Number formatting:** Use `{{ value | numComma }}` to format numbers with thousands separators (e.g., `2,385`). Defined in `app/filters.js`. Always use this for tonnage, currency, and other large numbers.

**Nunjucks Limitations — Array/Object Manipulation:**
Nunjucks does NOT have `merge`, `concat`, `slice`, or `filter` array filters. When you need to build arrays dynamically in templates, use the `.push()` pattern:
```nunjucks
{# Building an array dynamically #}
{% set items = [] %}
{% for thing in allThings %}
  {% if thing.type == 'wanted' %}
    {% set items = (items.push(thing), items) %}
  {% endif %}
{% endfor %}

{# Building ordered arrays (e.g., current team first) #}
{% set orderedKeys = [] %}
{% if currentUser.team in allKeys %}
  {% set orderedKeys = (orderedKeys.push(currentUser.team), orderedKeys) %}
{% endif %}
{% for key in allKeys %}
  {% if key != currentUser.team %}
    {% set orderedKeys = (orderedKeys.push(key), orderedKeys) %}
  {% endif %}
{% endfor %}
```
**Never use** `| merge()`, `| concat()`, `| filter()`, `| map()`, `| slice()` — they will cause template render errors.

**`govukTabs` macro does NOT support HTML in labels** — the `label` property renders via `{{ item.label }}` without `| safe`, so HTML gets escaped. If you need HTML inside tab labels (e.g., `govukTag` components), build the tabs markup manually using the `govuk-tabs` CSS classes and structure.

**Input naming:** Use `lowercase-with-hyphens` for input `name` attributes (e.g., `full-name`, `date-of-birth`). This is how data gets stored in session and referenced via `{{ data['full-name'] }}`.

### Express routes

**Separation of concerns — HARD RULE:** Routes handle data, logic, and redirects. Templates handle ALL HTML and presentation. **NEVER build HTML strings in route files** — not even small fragments like links, tags, or summary list rows. Always pass raw data objects to the template and use Nunjucks (`{% set %}`, `{% if %}`, `{% for %}`, macros) to render them. This keeps markup easy to find and update for non-developers on the team.

**Session Management:**
- Store form data in `req.session.data`
- Use temporary flags for one-time displays (clear after showing)
- Pattern: Check flag → Display → Clear flag

**Route Pattern:**
```javascript
router.get('/page-name', function(req, res) {
  const submissions = req.session.data['submissions'] || [];
  const id = req.query.id;
  const submission = submissions.find(s => s.orgId === id);

  res.render('v1/folder/page-name', {
    submission: submission,
    // other context
  });
});
```

**POST Handlers and Branching:**
```javascript
// Simple redirect after form submission
router.post('/question-one-answer', function (req, res) {
  res.redirect('/question-two')
})

// Branching based on radio button answer
router.post('/country-answer', function (req, res) {
  if (req.session.data['country'] === 'uk') {
    res.redirect('/uk-address')
  } else {
    res.redirect('/international-address')
  }
})
```

- Validate required fields
- Store data in session
- Redirect with query params or session flags
- Don't render directly from POST (always redirect)
- **CRITICAL: Always include the version prefix in `res.redirect()` URLs.** Routes registered with `router.get('/path', ...)` are relative to the router mount point (e.g., `/v3`), but `res.redirect('/path')` is absolute — it does NOT auto-prepend the mount prefix. Use `'/' + version + '/path'` for all redirects. Failing to do this causes 404s when the redirect drops the version segment.

### Data structure

**submissions.json:**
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
  "persons": [
    {
      "name": "Person Name",
      "type": "Approved person"
    }
  ]
}
```

**Key Fields:**
- `orgName`: Organisation name (use this instead of `name`)
- `persons[].name`: Person name (nested, stays as `name`)
- `refNumber` / Application reference only applies to Registration submissions — do not display it for other submission types (e.g., Packaging data)
- Always check field existence before accessing
- Use fallback values for optional fields

### SCSS/Styling

**Version-Specific Styles:**
- Each version has its own SCSS file (e.g., `_v1.scss`)
- Wrap version styles in version class: `.v1 { ... }`
- Import in `application.scss`

**STRICT RULE: Always use GOV.UK Design System classes, mixins, and utilities before writing ANY custom CSS.** This is the single most important styling rule. Custom SCSS should be a last resort — only for genuinely novel visual patterns that have zero GOV.UK equivalent. If you find yourself writing custom CSS, stop and check the lists below first.

**GOV.UK Utility Classes (use these in templates via `classes` property or directly in HTML):**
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

**GOV.UK Sass Mixins (use these when you MUST write custom SCSS):**
- `@include govuk-font($size: 19, $weight: bold)` — typography (never set `font-family` or `font-size` directly)
- `@include govuk-link-common` + `@include govuk-link-style-default` — link underline/hover behaviour
- `@include govuk-link-style-no-visited-state` — prevent visited colour
- `@include govuk-link-style-no-underline` — remove default underline
- `@include govuk-media-query($from: tablet)` — responsive breakpoints
- `@include govuk-focusable` — standard focus styles
- `govuk-spacing(4)` — spacing scale function (use instead of hardcoded px/rem values)
- `govuk-colour("blue")`, `govuk-colour("mid-grey")`, etc. — colour palette (never use hex colours that exist in the palette)
- `$govuk-focus-colour`, `$govuk-secondary-text-colour` — design tokens

**Checklist before writing custom CSS:**
1. Can this be achieved with a GOV.UK utility class in the template? → Use the class
2. Can this be achieved with a GOV.UK Sass mixin? → Use the mixin
3. Can this be achieved by combining existing GOV.UK classes? → Combine them
4. Is this a genuinely new visual pattern? → Only then write custom SCSS, and use GOV.UK mixins/functions within it

**Override GOV.UK Styles:**
```scss
.v1 {
  .govuk-table .govuk-table__body .govuk-table__cell {
    font-size: 1rem;
  }
}
```

---

## Error handling pattern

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

**Component guidance:**
- Use inline radios only for yes/no questions with 2 options
- Avoid select/dropdown wherever possible — radios are almost always better
- Never use a date picker — three text inputs are faster and more accessible
- Always include a `caption` on tables
- Use `format: "numeric"` on header and cell objects for number columns (right-aligns them) — but **only for purely numeric data** like currency or totals. Don't use it for text that happens to contain numbers (e.g., "14 days")
- Always include `visuallyHiddenText` on summary list change links
- Use `behaviour: "exclusive"` for "None of the above" checkbox options
- Always include "Select all that apply" hint text on checkboxes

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

## Best practices

### Data consistency
- Use `orgName` for organization names in submissions
- Use `name` for person names in `persons[]` array
- Keep field names consistent across versions
- Document data usage (see `docs/DATA_AUDIT.md`)

### Don't repeat yourself (DRY)
- Extract repeated table rows into includes
- Create shared utility functions for date formatting, filtering
- Reuse banner patterns across pages

### Forms
- Always validate required fields
- Show errors using `govukErrorMessage` with `govukErrorSummary` at the top
- Store form values in session for persistence
- Button text is usually "Continue" (not "Next" or "Submit")
- Final submit button should be "Accept and send" or similar
- **Always clear session data after multi-step flow completion** — create a GET route (e.g., `/flow-name/clear`) that deletes all session keys used by that flow and redirects to the landing page. Link the confirmation page's exit action through this clear route.

### Notifications
- Use `govukNotificationBanner` macro
- Types: `"success"`, `"information"`, `"error"`
- Clear session flags after display
- Include helpful context in banner text

---

## Documentation

- Keep documentation in `docs/` folder as markdown
- Update `DATA_AUDIT.md` when changing data structure
- Document new versions in `CREATING_NEW_VERSION.md`
- Use `marked` library to render markdown as HTML
- **Inter-doc links must omit the `.md` extension** — docs are served at `/docs/FILENAME` (e.g., `/docs/DATA_SETS`), not `/docs/FILENAME.md`. When linking between docs, use `[link text](FILENAME)` or `[link text](FILENAME#heading-anchor)`, never `[link text](FILENAME.md)`. The route handler appends `.md` when reading from disk.
- **Always include source links** — when creating reference documentation in `docs/` that cites regulations, guidance, or external sources, include inline hyperlinks to the source material throughout the document (not just in a sources section at the end). This ensures transparency and allows readers to verify claims without scrolling to the bottom.

---

## Development workflow

### Creating new pages
1. Create template in `views/{version}/` (automatically served as GET route)
2. Add POST route handler in `routes/{version}/` only if needed for form handling or branching
3. Test with real data from `submissions.json`

### Creating new versions
```bash
node scripts/create-version.js
```
Follow prompts to copy from existing version and configure.

### Working with data
1. Edit `app/data/submissions.json` directly
2. Use `data-loader.js` for any data transformation
3. Access via `req.session.data['submissions']`
4. Update `DATA_AUDIT.md` when adding/changing fields

### Testing
- Test all user journeys manually
- Test with different data scenarios
- Verify session state management
- Check responsive design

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

## Prototype UI defaults

These defaults reflect established preferences. Follow them unless the user explicitly asks for something different.

### Layout
- **Stack dashboard sections vertically** (full width) by default — do not use multi-column grids for section layout. Full-width stacked sections give more room for tables and are easier to scan.
- **Use `govukTable` for lists of items** (organisations, tasks, submissions) — not card layouts. Cards take too much vertical space. Cards are only appropriate for summary/stat sections or single-item detail views.
- **Limit displayed data to 15–25 items** in list/table views. Use `.slice()` in the route handler. Prototypes need enough data to look realistic, not exhaustive.

### Spacing and links
- **Apply generous spacing by default** — use `govuk-spacing(4)` to `govuk-spacing(6)` for padding on custom containers. Don't deliver visually cramped output that needs multiple rounds of correction.
- **When placing tags or badges next to text**, add spacing (e.g., `govuk-!-margin-left-1`).
- **Always apply `govuk-link` class** to links in custom components. Never create an unstyled `<a>` element.

### Search boxes
- Use the **GOV.UK search pattern**: an input field with an icon-only search button (magnifying glass SVG) sitting flush against the right edge of the input with no gap or border between them. Do not use a standard `govukButton` with text for search.

---

## Quality agents

After completing work that touches relevant files, proactively run the appropriate quality agent to catch issues early:

- **design-reviewer** — Run after creating or modifying `.njk` template files. Checks GOV.UK Design System compliance, accessibility, component usage, and project conventions.
- **data-auditor** — Run after modifying JSON data files (`submissions.json`, `team-config.json`, etc.) or adding new submission records. Checks structural consistency, required fields, and format correctness.
- **route-checker** — Run after adding or modifying Express route files in `app/routes/`. Checks POST/redirect pattern, session management, separation of concerns, and cleanup routes.
- **qa-reviewer** — Run after completing a set of feature implementations. Verifies requirements, tests cross-feature integration, and fixes bugs. Uses sonnet for deeper analysis.
- **doc-reviewer** — Run after an implementation + QA cycle. Verifies CLAUDE.md, REQUIREMENTS.md, and memory files match the actual codebase. Uses sonnet.

The audit agents (design-reviewer, data-auditor, route-checker) live in `.claude/agents/` and use the `haiku` model for fast, cheap audits. Spawn them in the background where possible so they don't block ongoing work. The qa-reviewer and doc-reviewer use `sonnet` for deeper analysis and should run sequentially as part of the pipeline.

---

## Development workflow — agent team pipeline

When implementing new features, use a structured pipeline of specialized sub-agents that research, build, test, and document in sequence.

### 1. Requirements first

Before any code is written, document the features as numbered requirements in a REQUIREMENTS.md. Each requirement gets a unique ID (e.g., FR-01, VA-07) for traceability. Ask clarifying questions until you have a complete picture.

### 2. Parallel implementation agents

Launch one agent per independent feature. Each agent:
- Reads the existing codebase to understand conventions
- Implements its feature end-to-end (shared logic + platform UI)
- Verifies its own build compiles

Features that touch different files can run in parallel. If agents touch shared files, a post-merge build verification is required.

### 3. QA agent (`qa-reviewer`)

After all implementation agents complete, spawn the **qa-reviewer** agent. It:
- Reads every modified file
- Walks through each requirement checking correctness
- Tests edge cases and cross-feature integration (e.g., Feature A + Feature B interacting)
- Reports PASS/FAIL/WARNING with file:line references
- Fixes any bugs it finds, then rebuilds to confirm

This is where most integration bugs are caught — individual agents don't see how their work interacts with other agents' changes.

### 4. Documentation review agent (`doc-reviewer`)

After QA passes, spawn the **doc-reviewer** agent. It:
- Reads all project docs (CLAUDE.md, REQUIREMENTS.md, memory files)
- Reads the actual code to verify docs match implementation
- Updates any outdated sections, adds missing information
- Ensures future agents will have accurate context

### Key principles

- **CLAUDE.md** is the primary context file — it must always reflect the true state of the architecture, patterns, and conventions
- **REQUIREMENTS.md** tracks what the app is supposed to do — updated when features are added or behaviour changes
- **Memory files** (`.claude/projects/*/memory/MEMORY.md`) persist lessons learned, gotchas, and quick-reference notes across sessions
- After any implementation + QA cycle, always run the documentation review pass to keep all three in sync

---

## Design exploration variants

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

---

## Reminders

- **Never commit sensitive data** to the repository
- **Prefer GOV.UK components** over custom HTML — never write raw HTML for things that have a macro
- **Test on mobile** viewport sizes
- **Keep it simple** — prototype, don't over-engineer
- **Use real-looking data** for realistic testing
- **Set `spellcheck: false`** for names, references, codes, emails
- **Use `autocomplete` attributes** to help browsers autofill (e.g., `name`, `email`, `tel`, `postal-code`)
- **Document your decisions** in code comments
