# Claude AI Rules for Regulator Responsibility Prototype

## Working style

Make minimal, targeted changes. Do not refactor, split tables, rename files, or restructure code unless explicitly asked. Do not add extra UI elements (headings, sections, journeys) beyond what was requested.

**Never change content without being explicitly told to.** Do not edit headings, labels, hint text, button text, error messages, body copy, or any other user-facing wording unless the user has asked for that change. If a content change seems necessary to complete a task (e.g. you spot a typo, or copy that conflicts with the requested change), stop and ask before editing — do not make the change unilaterally.

**Commits:** Always commit in small, feature-scoped increments — one logical change per commit. Never batch unrelated changes into a single commit. Smaller is better.

---

## Project context

This is a **GOV.UK Prototype Kit** application for exploring solutions that support UK regulator agencies in receiving, reviewing, and assessing producer and compliance scheme registration and packaging data.

**User groups:** Information management staff, data analysts, compliance officers

**Developer:** Interaction Designer in a UK government digital delivery team with coding experience, seeking help with complex coding concepts and creating interactive, data-driven prototypes.

**Domain references:** See `CLAUDE-REFERENCE.md` for the full index. Key locations:
- Guidance and regulations: `app/docs/guidance/`
- Certificates of compliance: `app/docs/COC_*`
- MoJ Frontend v8 components: `app/docs/MOJ_FRONTEND.md`
- DWP Frontend v3 components and patterns: `app/docs/DWP_FRONTEND.md`

**Key domain timing (pEPR annual cycle):**
The annual cycle spans three years. Recycling obligations for a compliance year are based on packaging data from the **preceding** year, and certified in the **following** year:
- **Year Y-1 (data year):** Producer collects and reports packaging data. H1 due 1 Oct (Y-1), H2 due ~1 Apr (Y).
- **Year Y (compliance year):** Obligations calculated from full-year Y-1 data only after both H1 and H2 submissions are accepted (shows "no data" until then, ~May). Producer acquires PRNs/PERNs during Y.
- **Year Y+1 (certification):** Producer submits CoC by 31 Jan (Y+1) certifying whether Y obligations were met (Reg 41(2)).
Example: 2025 obligations are based on 2024 packaging data, and certified by 31 January 2026.

**Obligation-status data rules (must stay internally consistent):**
- Overall obligation status of "Met" ⇒ **every** material-level row must be "Met" (zero shortfall, acquired ≥ obligation).
- Overall obligation status of "Not met" ⇒ **at least one** material-level row must be "Not met".
- Mixed per-material states can never sit under a "Met" overall status. When mocking or deriving historical/synthetic data, enforce this rule before rendering.

---

## Tech stack / constraints

- **Framework:** GOV.UK Prototype Kit v13.18.1
- **Templating:** Nunjucks (`.njk` files)
- **Backend:** Node.js with Express.js
- **Frontend:** GOV.UK Frontend v5.13.0, MoJ Frontend v8, DWP Frontend v3
- **Styling:** Sass/SCSS
- **Data:** JSON-based with session management
- **Markdown:** Marked library for documentation rendering

This is a GOV.UK Prototype Kit project (v13). Use only macros and components available in Prototype Kit v13 — do NOT use `govukSectionBreak` or other macros not bundled with this version. Always check macro availability before using it.

---

## GOV.UK design principles

1. **Efficiency over simplicity** — Internal tool for power users. **Do not follow the one-thing-per-page pattern.** Group related fields on a single page. Use section headings, fieldsets, and spacing to organise multi-field pages clearly.

2. **Use clear labels and legends** — Use `label` or `legend` with heading classes (`govuk-label--m`, `govuk-fieldset__legend--m`) for field groups. Reserve `isPageHeading: true` with `--l` classes for the single main `<h1>`.

3. **Progressive disclosure** — Only ask for information you need. Use the Details component to hide supplementary content.

4. **Consistent component usage** — Always use GOV.UK Nunjucks macros rather than writing raw HTML. **Macros are globally available in Prototype Kit v13+ — no `{% from %}` imports needed.**

5. **Accessible by default** — Don't override component styles or structure unless you have a strong reason. Always include hint text where it helps, fieldsets for related inputs, visible labels.

6. **Use the GOV.UK grid** — Layout uses `govuk-grid-row` and `govuk-grid-column-*` classes. Never use custom CSS grid or flexbox when GOV.UK grid classes work.

7. **Sentence case for headings** — Only capitalise the first letter and proper nouns. Applies to all headings, titles, labels, and navigation.

---

## Architecture principles

### 1. Versioned architecture
- Use **versioned routes and views** (`baseline/`, `v1/`, `v2/`, `v3/`)
- Keep **shared code** in `lib/`, `data/`, and `utils/` directories
- Store **version metadata** in `app/config.json`
- Each version has its own layout file in `views/layouts/`

### Prototype versions

When making changes to prototype variants or versioned folders (v1, v2, v3, m1, m2, m3), ask which version(s) to apply changes to. Default to applying across ALL relevant versions unless told otherwise. Never create a new version folder unless explicitly asked.

### 2. Feature folder structure
Within v3, certificate-of-compliance work lives under `app/views/v3/certificates-of-compliance/` in feature folders:

```
v3/certificates-of-compliance/
├── mvp/                      # Core review workflow (the live prototype)
├── dashboard/                # Dashboard + progress chart variants
├── allocation/               # Case allocation + data-transfer explorations
├── notifications/            # Bulk email notifications + contacted tags
├── historical-certificates/  # Search by org, view multi-year compliance history
└── exploration/              # Archived early-stage filter/layout explorations
```

**Each feature folder structure:**
```
{feature}/
├── certificates.njk          # Main list page (or equivalent)
├── certificate-details.njk   # Detail page (if applicable)
├── regulator-index.njk       # Entry point / landing page
├── includes/                 # Feature-specific Nunjucks includes
│   └── submissions-tabs.njk
└── README.md                 # Purpose, status, key pages, entry URL
```

**Routing:** Each feature has its own route file in `routes/v3/`:
- `mvp-coc.js` (1200 lines) — core MVP: certificates list, detail, accept, cancel, historical search, organisation-view
- `certificates-of-compliance.js` (1400 lines) — dashboard variants, exploration pages
- `notifications.js` (440 lines) — bulk email and contacted-tag features
- `allocation.js` (760 lines) — case allocation, distribute, assign, data-transfer variants

All registered in `routes/v3/index.js`.

**Design history (frozen snapshots):** Two complementary capture modes:

- **Per-page snapshot** — `node scripts/snapshot-page.js <url> [date]` writes a single `{page-name}--YYYY-MM-DD.html` next to the live file. Use for small evidence captures of one page.
- **Folder snapshot (preferred for stakeholder demos)** — `npm run snapshot:folder <target-folder>` reads `<target-folder>/.snapshot.json` and writes a self-contained dated bundle to `<target-folder>/snapshots/<date>/` with internal links rewritten, forms rewired GET-style, and a yellow "Snapshot" banner injected. The bundle includes an auto-generated `index.html` listing entry pages — that URL is the stakeholder demo. See `app/views/v3/certificates-of-compliance/mvp/.snapshot.json` for the manifest format.

Both modes feed the same "View other versions" modal in the v3 layout via `app/utils/find-variants.js`, which lists per-page `--YYYY-MM-DD.html` siblings AND `snapshots/<date>/<basename>.html` folder-snapshot siblings together under "Page iterations".

**Static demo folders — HARD RULE:** When building or updating a dated demo folder (e.g. `mvp/demo-YYYY-MM-DD/`), the demo represents the design as it stood on that date. Therefore:

1. **Only use information from dated snapshot files** with the matching suffix (e.g. `cancel-certificate-check--2026-04-23.html`). Treat the snapshot as the source of truth for content, copy, layout, components, table columns, and data.
2. **Never copy from the live `.njk` file or the most recent design** unless the user explicitly asks. The live file has moved on — pulling from it contaminates the demo with post-snapshot changes.
3. If a page needed for the demo has no dated snapshot, stop and ask the user before falling back to the live file or another date.
4. When updating an existing demo file, diff against the dated snapshot — not the live file — to confirm the change belongs in that frozen design.

**Key principles:**
- **mvp stays clean** — never modify mvp files to add feature-specific explorations
- **Self-contained features** — each folder can be demoed independently
- **Shared session data** — folders share the same session keys (e.g., `mvp-coc-status-overrides`) so actions in one folder are visible in others
- **Accept/cancel actions** — feature detail pages link to the shared mvp action routes
- **Each folder has a README.md** — purpose, status, key pages, entry URL for content designers

### 3. Reusable components
- Create **Nunjucks includes** for repeated UI patterns in `views/{version}/includes/`
- Use parameterized macros from GOV.UK Frontend components
- Build reusable logic functions in `lib/` and `utils/`

### 3. Data-driven design
- Primary data sources: `app/data/submissions.json` (registrations) and `app/data/certificates.json` (CoC)
- Use data loader (`app/data/data-loader.js`) for processing/flattening
- Reference data via `req.session.data` in routes
- Store temporary UI state flags in session (e.g., banner displays)
- `currentUser` object (team, role, teamLabel, roleLabel) is available in all templates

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

When editing Nunjucks templates, preserve existing grid wrappers (`govuk-grid-row`, `govuk-grid-column-*`) unless explicitly asked to remove them. Be careful with Nunjucks variable scoping — variables set inside blocks/loops may not be accessible outside them.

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
- Use filters sparingly; prefer route-side processing
- **Number formatting:** Use `{{ value | numComma }}` for thousands separators. Defined in `app/filters.js`.

**Nunjucks Limitations — Array/Object Manipulation:**
Nunjucks does NOT have `merge`, `concat`, `slice`, or `filter` array filters. Use the `.push()` pattern:
```nunjucks
{% set items = [] %}
{% for thing in allThings %}
  {% if thing.type == 'wanted' %}
    {% set items = (items.push(thing), items) %}
  {% endif %}
{% endfor %}
```
**Never use** `| merge()`, `| concat()`, `| filter()`, `| map()`, `| slice()` — they will cause template render errors.

**`govukTabs` macro does NOT support HTML in labels** — build tabs manually using `govuk-tabs` CSS classes if you need HTML (e.g., `govukTag`) inside tab labels.

For common code patterns and utility class references, see `CLAUDE-REFERENCE.md`.

**Input naming:** Use `lowercase-with-hyphens` for input `name` attributes (e.g., `full-name`, `date-of-birth`).

### Express routes

**Separation of concerns — HARD RULE:** Routes handle data, logic, and redirects. Templates handle ALL HTML and presentation. **NEVER build HTML strings in route files** — not even small fragments. Always pass raw data objects to the template and use Nunjucks to render them.

**Session Management:**
- Store form data in `req.session.data`
- Use temporary flags for one-time displays (clear after showing)
- Pattern: Check flag → Display → Clear flag

**Checkbox POST handlers — strip Prototype Kit's `_unchecked` sentinel:**
Prototype Kit's `auto-store-data.js` appends a hidden `<input value="_unchecked">` for every checkbox name on submit, so unchecked boxes leave a session trail. This means **any** POST body that reads a checkbox group (e.g. `selected-orgs`, `task-key`) will receive an extra `_unchecked` value alongside the real selections. If the handler counts or iterates the array, that sentinel becomes a phantom row — e.g. "selected 1, assigned 2". Always filter it out before counting/iterating:

```javascript
var selected = req.body['selected-orgs']
if (!selected) selected = []
if (!Array.isArray(selected)) selected = [selected]
selected = selected.filter(function (v) { return v && v !== '_unchecked' })
```

Applies to every POST that reads a checkbox array, not just `selected-orgs`.

**Route Pattern:**
```javascript
router.get('/page-name', function(req, res) {
  const submissions = req.session.data['submissions'] || [];
  const id = req.query.id;
  const submission = submissions.find(s => s.orgId === id);
  res.render('v1/folder/page-name', { submission: submission });
});
```

**POST Handlers:**
- Validate required fields, store data in session, redirect (never render directly from POST)
- **CRITICAL: Always include the version prefix in `res.redirect()` URLs.** Use `'/' + version + '/path'` for all redirects — `res.redirect('/path')` is absolute and does NOT auto-prepend the mount prefix.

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
  "persons": [{ "name": "Person Name", "type": "Approved person" }]
}
```

**Key Fields:**
- `orgName`: Organisation name (use this instead of `name`)
- `persons[].name`: Person name (nested, stays as `name`)
- `refNumber` only applies to Registration submissions — don't display for other types
- Always check field existence before accessing; use fallback values for optional fields

### SCSS/Styling

- Each version has its own SCSS file (e.g., `_v1.scss`) wrapped in `.v1 { ... }`
- **STRICT RULE: Always use GOV.UK Design System classes, mixins, and utilities before writing ANY custom CSS.** See `CLAUDE-REFERENCE.md` for the full utility class and Sass mixin lists.
- Checklist: (1) GOV.UK utility class? (2) GOV.UK Sass mixin? (3) Combine existing classes? (4) Only then write custom SCSS.

---

## Component guidance

- Use inline radios only for yes/no questions with 2 options
- Avoid select/dropdown wherever possible — radios are almost always better
- Never use a date picker — three text inputs are faster and more accessible
- Always include a `caption` on tables
- Use `format: "numeric"` only for purely numeric data (currency, totals) — not for "14 days" style text
- Always include `visuallyHiddenText` on summary list change links
- Use `behaviour: "exclusive"` for "None of the above" checkbox options
- Always include "Select all that apply" hint text on checkboxes
- Error handling: use `govukErrorSummary` at page top + inline `errorMessage` on each field

### Page sub-captions (`govuk-caption-l`) — don't reference the regulator persona

The sub-caption above an H1 should describe the **subject** of the page (e.g. "Compliance year 2026", "Certificate of compliance 2026"), not the regulator type or role viewing it. Don't put strings like "Environment Agency · Team lead view", "Caseworker view", or "Devolved nations regulator · Wales" in the sub-caption — they're noise once a user is inside a journey, and they drift from the matching mvp page.

The one exception is a **persona-picker / regulator-index** page whose entire job is to disambiguate regulator type. There, the caption can name the persona model.

When mirroring a page from the mvp folder, copy the caption verbatim. If you find yourself wanting to add persona context to a caption, that's a smell — it usually means the page heading or the persona link wording isn't doing enough work.

### Tabbed list pages — snapshot rule

Any tabbed page that may be snapshotted (`scripts/snapshot-page.js`) **must render every tab panel into the DOM**, with `govuk-tabs__panel--hidden` on the inactive ones. The route helper passes data for all tabs; the template renders all panels; GOV.UK Tabs JS handles toggling.

**Why:** snapshots are static HTML. If the template only renders the active panel, every other tab's content is lost from the snapshot forever — clicking a tab in a snapshot does nothing because the panel does not exist.

**Reference implementation:** `app/views/v3/certificates-of-compliance/mvp/includes/submissions-tabs.njk` (paired with `getSimplifiedTabsData()` in `app/routes/v3/mvp-coc.js`).

`scripts/snapshot-page.js` enforces this rule — it aborts if it detects a `<div class="govuk-tabs">` block with only one `govuk-tabs__panel` child. Fix the include before snapshotting.

### MoJ Frontend modules — one module per `data-module` attribute

Two MoJ Frontend modules **cannot share a single `data-module` attribute** on the same element. govuk-frontend's `createAll` (which MoJ's `initAll` delegates to) uses an exact-match selector — `[data-module="moj-multi-select"]` — and a value like `"moj-multi-select moj-sortable-table"` matches neither selector. Both modules silently fail to attach. No console error.

**Symptoms:** the table looks like normal HTML — column headers don't become sort buttons, the select-all checkbox never appears in the thead, action-bar/select-all UI is missing.

**Pattern to use:** put each module on its own element. For multi-select tables that also need sorting, wrap the table:

```nunjucks
<div data-module="moj-multi-select" data-moj-multi-select-id-prefix="select-{{ id }}-">
  <table class="govuk-table" data-module="moj-sortable-table">
    <thead>
      <tr>
        <th id="select-{{ id }}-select-all"></th>          {# MultiSelect injects select-all here #}
        <th aria-sort="none">Organisation name</th>        {# SortableTable wires this column #}
        ...
```

The wrapper is the multi-select root; MultiSelect queries inside it for `#${idPrefix}select-all` to find where to inject the select-all checkbox, and for `tbody input.govuk-checkboxes__input` to find the row checkboxes. The table is the sortable-table root, independent of the wrapper.

**Reference implementation:** `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk`. The pre-existing `allocation/assign.njk` pattern (`data-module="moj-multi-select moj-sortable-table"` on one `<table>`) is **broken** — don't copy it.

---

## Best practices

### Data consistency
- Use `orgName` for organization names, `name` for person names in `persons[]`
- Keep field names consistent across versions
- Document data usage (see `app/docs/CW_DATA_AUDIT.md`)

### Forms
- Button text is usually "Continue" (not "Next" or "Submit"); final submit: "Accept and send"
- **Always clear session data after multi-step flow completion** — create a GET route that deletes session keys and redirects to landing page.

### Notifications
- Use `govukNotificationBanner` macro with types: `"success"`, `"information"`, `"error"`
- Clear session flags after display

---

## Documentation

- Keep documentation in `app/docs/` folder as markdown
- Use `marked` library to render markdown as HTML
- **Inter-doc links must omit the `.md` extension** — docs are served at `/docs/FILENAME`. The route handler appends `.md` when reading from disk.
- **Always include source links** — inline hyperlinks to source material throughout the document.

---

## Development workflow

### Before working on a version
- **Always read `app/views/{version}/VERSION.md` first** — it documents what the version explores, key pages, route files, data dependencies, and design variants. This is your primary context source for version-specific work.

### Creating new pages
1. Create template in `views/{version}/` (automatically served as GET route)
2. Add POST route handler in `routes/{version}/` only if needed
3. Test with real data from `submissions.json`

### Creating new versions
```bash
node scripts/create-version.js
```
The script auto-generates `app/views/{version}/VERSION.md`.

### Maintaining version documentation
- **After adding significant features** to a version, update `app/views/{version}/VERSION.md` (key pages, route files, data deps, folder structure)
- **Before redesigning**, capture the current state. For one page: `node scripts/snapshot-page.js <page-url>`. For a whole folder (preferred — captures the journey, not just a page): `npm run snapshot:folder <target-folder>`. Both auto-list in the "View other versions" modal.
- VERSION.md is technical reference only (folder structure, routes, data deps) — design history now lives on each page via the variants modal

### Sharing design changes
Each feature change ships as a small Pull Request so the team has a single shareable link with a visual record. The loop:

1. `git checkout -b feat/<short-name>` (before or after the work).
2. Commit feature-scoped changes as normal.
3. `npm run screenshot-page <page-url>` — captures a PNG of the local dev server to `/tmp/<basename>.png`. Single page only — for bulk version captures use `npm run screenshot`.
4. `git push -u origin feat/<short-name>` and `gh pr create -w`.
5. `.github/PULL_REQUEST_TEMPLATE.md` populates the body. Drag the PNG from `/tmp/` into the **Screenshot** section — GitHub uploads it and gives a stable URL.
6. Merge. The PR URL is the link to share with the team.

---

## Analysing screenshots to build flows

When the user provides screenshots of an existing service, design, or Figma frame, follow the 4-step process in `CLAUDE-REFERENCE.md`: (1) Identify each screen's page type, heading, components, fields, content, actions. (2) Map the sequence — order, entry point, branching, terminals. (3) Define routes. (4) Output a flow plan and confirm with the user before coding.

---

## UI refinement

For iterative UI refinement sessions: when user gives design feedback (spacing, font size, margins, tag colors), apply the exact values specified. Do not interpret or adjust. If user says 'h3', use h3, not h2.

---

## Prototype UI defaults

- **Stack dashboard sections vertically** (full width) — no multi-column grids for section layout
- **Use `govukTable` for lists** — not card layouts (cards only for summary/stat sections)
- **Limit displayed data to 15–25 items** using `.slice()` in route handlers
- **Apply generous spacing** — `govuk-spacing(4)` to `govuk-spacing(6)` for custom containers
- **Always apply `govuk-link` class** to links in custom components
- **Search boxes**: icon-only button (magnifying glass SVG) flush against input, no gap

---

## File operations

When restructuring or moving files, always update ALL references: routes, templates, index pages, links, and documentation (especially `CLAUDE-REFERENCE.md`). Verify with grep after moving.

When starting agent-heavy work, use a sub-agent to audit all route files for broken references after the restructuring. The agent should ONLY read and report — do not edit any files.

---

## Design exploration variants

Use `--variant-name` suffix on filenames (e.g., `organisation--tabbed.njk`). Include a comment block documenting the variant name, rationale, and trade-offs. See `CLAUDE-REFERENCE.md` for the full variant guide including route handler patterns and shared includes.

- **Create variants** for fundamentally different layouts (tabs vs sidebar vs accordion)
- **Iterate in place** for refining content/spacing within an established layout
- **Keep variants** as evidence of design exploration for GDS assessments

---

## Quality agents and pipeline

Claude must spawn these agents automatically on the listed triggers — do not wait for the user to ask. Run them in the background where possible so the user can keep working.

### Post-change reviewers (always run after the matching change)

- **design-reviewer** — after modifying any `.njk` file (haiku, background)
- **data-auditor** — after modifying any JSON data file in `app/data/` (haiku, background)
- **route-checker** — after modifying any route file in `app/routes/` (haiku, background)
- **content-designer** — after modifying any `.njk` file that contains user-facing copy (haiku, background)
- **cross-folder-consistency-checker** — after modifying any `.njk` in `app/views/v3/certificates-of-compliance/mvp/`, or any time the user says "mirror to", "apply across folders", "align with mvp" (haiku, background)
- **persona-journey-tracer** — after modifying anything that branches on `currentUser`, `req.session.data['v2-team']`, `req.session.data['v2-role']`, `assignedTo`, or files under `app/lib/allocation.js`, `app/lib/rbac.js`, or `app/routes/v3/allocation.js` (sonnet, sequential)

### Build-on-request agents (spawn on intent, not on file changes)

- **mock-data-builder** — when the user asks to "add test data", "create scenarios", "generate certificates", "seed allocations", "add a producer who…", "add a CoC that…", or to extend `app/data/*.json` with new records (sonnet, sequential)
- **design-explorer** — when the user asks for design options, variants, or alternatives before committing (sonnet, sequential)
- **business-analyst** / **context-police** — before starting any new feature or significant change when the request is vague (sonnet, sequential)

### Final sweep (run after a feature is complete, not after every small change)

- **qa-reviewer** — after completing a set of feature implementations (sonnet, sequential)
- **doc-reviewer** — after qa-reviewer passes (sonnet, sequential)

**Trigger rule:** if the user's prompt or your own changes match any trigger above, spawn the agent **without asking permission**. Only skip if the same agent ran successfully on the same file set earlier in the conversation.

**Design history snapshots:** Before replacing a design, freeze the current version. Per-page: `node scripts/snapshot-page.js <page-url> [date]` writes `<page>--YYYY-MM-DD.html` next to the live file. Folder-wide (preferred for journeys/stakeholder demos): `npm run snapshot:folder <target-folder>` reads `.snapshot.json` and writes a self-contained `<target-folder>/snapshots/<date>/` bundle. Both surface in the "View other versions" modal under "Page iterations".

**Pipeline order:** requirements (REQUIREMENTS.md with IDs) → parallel implementation agents → qa-reviewer → doc-reviewer → snapshot (before next redesign). See `CLAUDE-REFERENCE.md` for the full pipeline description.

---

## Reminders

- **Never commit sensitive data** to the repository
- **Prefer GOV.UK components** over custom HTML
- **Keep it simple** — prototype, don't over-engineer
- **Use real-looking data** for realistic testing
- **Set `spellcheck: false`** for names, references, codes, emails
- **Use `autocomplete` attributes** for browser autofill
