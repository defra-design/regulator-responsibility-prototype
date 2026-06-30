# Claude AI Rules for Regulator Responsibility Prototype

This file is the primary context Claude loads on every turn. Keep it lean. Detailed patterns live in:

- **`CLAUDE-REFERENCE.md`** — code patterns, utility classes, Sass mixins, components, data schema, screenshot analysis, design-variant guide.
- **`CLAUDE-AGENTS.md`** — quality-agent triggers and pipeline, dev workflow, snapshot capture, PR sharing.
- **`app/views/{version}/VERSION.md`** — what each version explores; read before working in a version.
- **`app/views/v3/certificates-of-compliance/{feature}/README.md`** — per-feature folder context.

---

## Working style

Make minimal, targeted changes. Do not refactor, split tables, rename files, or restructure code unless explicitly asked. Do not add extra UI elements (headings, sections, journeys) beyond what was requested.

**NEVER change content without explicit permission — this is critical.** Content in the prototype must remain EXACTLY as it is. Do not edit, reword, "improve", correct, or rephrase any user-facing copy — headings, labels, hint text, button text, error messages, body copy, captions, link text, table headers, or any other wording — unless the user has explicitly asked for that specific change. This holds even when:
- The copy looks like a typo, grammatical error, or inconsistency.
- A content change seems necessary to complete the requested task.
- You are moving, mirroring, refactoring, or restructuring code that contains the copy (carry the wording across verbatim, character-for-character).

If you believe content needs to change to complete a task, STOP and ask first. Only change content when the user requests that change. When in doubt, leave the wording untouched and flag it.

**Placeholder copy for new pages.** When creating a new page or component without being given final copy, use bracketed placeholder tokens — never invent copy:

```nunjucks
<h1 class="govuk-heading-l">[Heading]</h1>
<p class="govuk-hint">[Hint]</p>
<p class="govuk-body">[Body]</p>

{{ govukButton({ text: "[Button label]" }) }}

{{ govukTable({
  caption: "[Table caption]",
  head: [ { text: "[Column 1]" }, { text: "[Column 2]" } ],
  rows: rows
}) }}
```

This makes content-design gaps obvious in the prototype and easy to grep. The content designer fills them in later when prompted. Copying an existing finalised page (e.g. when mirroring from main) is fine — the rule only applies to fresh work that has no source of truth yet.

**Ask follow-up questions when requirements are unclear.** Before building, if any of these are unclear — what the feature does, what data drives it, which user/persona triggers it, where it sits in the journey, or which version/folder to apply it to — stop and ask. Use 1–3 short, targeted questions; pick the questions where the answer materially changes the build. Don't ask trivia. Then proceed.

**Commits:** Always commit in small, feature-scoped increments — one logical change per commit. Never batch unrelated changes into a single commit. Smaller is better.

---

## Project context

This is a **GOV.UK Prototype Kit** application for exploring solutions that support UK regulator agencies in receiving, reviewing, and assessing producer and compliance scheme registration and packaging data.

**User groups:** Information management staff, data analysts, compliance officers.

**Developer:** Interaction Designer in a UK government digital delivery team with coding experience, seeking help with complex coding concepts and creating interactive, data-driven prototypes.

**User needs (validate features against these):** `/docs/caseworking/research/regulator-user-needs` — the regulator capability's user needs, each with a stable ID (whole-service: `CC`/`SPV`/`TD`/`CWA`/`PAY`/`SAN`; allocation: `ALLOC-01`…`ALLOC-22`). Cite the ID when stating what a page/feature is meeting.

**Domain references:** See `CLAUDE-REFERENCE.md` for the full index. Key locations:
- Guidance and regulations: `app/docs/shared/guidance/`
- Certificates of compliance: `app/docs/certificates-of-compliance/`
- MoJ Frontend v8 components: `app/docs/shared/reference/MOJ_FRONTEND.md`
- DWP Frontend v3 components and patterns: `app/docs/shared/reference/DWP_FRONTEND.md`

**Key domain timing (pEPR annual cycle):** Spans three years. Recycling obligations for a compliance year are based on packaging data from the **preceding** year, and certified in the **following** year:
- **Year Y−1 (data year):** Producer collects and reports packaging data. H1 due 1 Oct (Y−1), H2 due ~1 Apr (Y).
- **Year Y (compliance year):** Obligations calculated from full Y−1 data only after both H1 and H2 submissions are accepted (shows "no data" until then, ~May). Producer acquires PRNs/PERNs during Y.
- **Year Y+1 (certification):** Producer submits CoC by 31 Jan (Y+1) certifying whether Y obligations were met (Reg 41(2)).

Example: 2025 obligations are based on 2024 packaging data, certified by 31 January 2026.

**Obligation-status data rules (must stay internally consistent):**
- Overall obligation status "Met" ⇒ **every** material-level row must be "Met" (zero shortfall, acquired ≥ obligation).
- Overall obligation status "Not met" ⇒ **at least one** material-level row must be "Not met".
- Mixed per-material states can never sit under a "Met" overall status. When mocking historical/synthetic data, enforce this before rendering.

---

## Tech stack / constraints

- **Framework:** GOV.UK Prototype Kit v13.18.1
- **Templating:** Nunjucks (`.njk`)
- **Backend:** Node.js / Express.js
- **Frontend:** GOV.UK Frontend v5.13.0, MoJ Frontend v8, DWP Frontend v3
- **Styling:** Sass/SCSS
- **Data:** JSON with session management
- **Markdown:** Marked

Use only macros available in Prototype Kit v13 — do NOT use `govukSectionBreak` or other macros not bundled with this version. Check macro availability before using it.

---

## GOV.UK design principles

1. **Efficiency over simplicity** — Internal tool for power users. **Do not follow the one-thing-per-page pattern.** Group related fields on a single page. Use section headings, fieldsets, and spacing to organise multi-field pages clearly.
2. **Use clear labels and legends** — `label` or `legend` with heading classes (`govuk-label--m`, `govuk-fieldset__legend--m`) for field groups. Reserve `isPageHeading: true` with `--l` classes for the single main `<h1>`.
3. **Progressive disclosure** — Only ask for information you need. Use the Details component to hide supplementary content.
4. **Consistent component usage** — Always use GOV.UK Nunjucks macros rather than raw HTML. **Macros are globally available in Prototype Kit v13+ — no `{% from %}` imports needed.**
5. **Accessible by default** — Don't override component styles or structure without a strong reason. Include hint text where it helps; fieldsets for related inputs; visible labels.
6. **Use the GOV.UK grid** — `govuk-grid-row` and `govuk-grid-column-*`. Never custom CSS grid or flexbox when GOV.UK grid classes work.
7. **Sentence case for headings** — Only capitalise the first letter and proper nouns. Applies to all headings, titles, labels, and navigation.

---

## Architecture

### Versioned routes and views
- Versioned folders: `baseline/`, `v1/`, `v2/`, `v3/`. Each has its own routes (`app/routes/{version}/`), views (`app/views/{version}/`), layout (`app/views/layouts/{version}.njk`), and SCSS (`app/assets/sass/_v{n}.scss`).
- Shared logic lives in `lib/`, `data/`, `utils/`.
- Version metadata in `app/config.json`.

When changes affect versioned folders (v1, v2, v3, m1, m2, m3), ask which version(s) to apply to. Default to applying across ALL relevant versions unless told otherwise. Never create a new version folder unless explicitly asked.

### Feature folders (v3 CoC work)
Within v3, certificate-of-compliance work lives under `app/views/v3/certificates-of-compliance/` in feature folders: `main/` (canonical), `dashboard/`, `allocation/`, `notifications/`, `historical-certificates/`, `auto-accept/`, `exploration/`. Each folder has a README.md, a `.snapshot.json` manifest where appropriate, and its own route file in `app/routes/v3/`.

**Key principles:**
- **main/ stays clean** — never modify main files to add feature-specific explorations.
- **Self-contained features** — each folder can be demoed independently.
- **Shared session data** — folders share session keys (e.g. `mvp-coc-status-overrides`) so actions in one folder are visible in others.
- **Accept/cancel actions** — feature detail pages link to the shared main action routes.

For the per-feature page-and-route layout and the shared-include conventions, see `CLAUDE-REFERENCE.md`.

### Static demo folders — HARD RULE
When building or updating a dated demo folder (e.g. `main/demo-YYYY-MM-DD/`), the demo represents the design as it stood on that date. Therefore:

1. **Only use information from dated snapshot files** with the matching suffix (e.g. `cancel-certificate-check--2026-04-23.html`). Treat the snapshot as the source of truth for content, copy, layout, components, table columns, and data.
2. **Never copy from the live `.njk` file or the most recent design** unless the user explicitly asks. The live file has moved on — pulling from it contaminates the demo with post-snapshot changes.
3. If a page needed for the demo has no dated snapshot, stop and ask the user before falling back to the live file or another date.
4. When updating an existing demo file, diff against the dated snapshot — not the live file — to confirm the change belongs in that frozen design.

### File organization
```
app/
├── config.json              # Version configuration
├── routes.js                # Main routing
├── routes/{version}/        # Version-specific route handlers
├── views/{version}/         # Version-specific templates
├── views/layouts/           # Layout templates per version
├── lib/                     # Shared logic
├── data/                    # JSON data & loaders
├── utils/                   # Helpers
├── assets/sass/             # SCSS per version
└── docs/                    # Markdown docs
```

Pages in `app/views/` are auto-served as GET — `routes.js` is only needed for POST handlers and branching. Run with `npm run dev`.

---

## Hard rules

### Routes vs templates — separation of concerns
Routes handle data, logic, and redirects. Templates handle ALL HTML and presentation. **Never build HTML strings in route files** — not even small fragments. Pass raw data objects to the template and render in Nunjucks.

### POST redirects — include the version prefix
Use `'/' + version + '/path'` in `res.redirect()`. `res.redirect('/path')` is absolute and does NOT auto-prepend the mount prefix.

### Checkbox POST handlers — strip `_unchecked`
Prototype Kit's `auto-store-data.js` appends a hidden `_unchecked` value for every checkbox group on submit. Always filter it out before counting/iterating:
```javascript
selected = (Array.isArray(selected) ? selected : [selected].filter(Boolean))
  .filter(function (v) { return v && v !== '_unchecked' })
```

### Nunjucks array filters do not exist
Nunjucks has no `merge`, `concat`, `slice`, `filter`, or `map` array filters — they will cause template render errors. Use the `.push()` pattern. See `CLAUDE-REFERENCE.md` ("Building govukTable rows dynamically" and "Grouping data by category in templates").

### Number formatting
Use `{{ value | numComma }}` for thousands separators. Defined in `app/filters.js`.

### Input naming
Use `lowercase-with-hyphens` for input `name` attributes (e.g. `full-name`, `date-of-birth`).

### Page sub-captions — don't reference the regulator persona
The `govuk-caption-l` above an H1 describes the **subject** of the page (e.g. "Compliance year 2026"), not the regulator type or role. The exception is a persona-picker / regulator-index page whose entire job is to disambiguate regulator type. When mirroring a page from main, copy the caption verbatim.

### Tabbed list pages — render every panel
Any tabbed page that may be snapshotted must render every tab panel into the DOM (use `govuk-tabs__panel--hidden` for inactive panels). Snapshots are static HTML; inactive panels are lost forever. `scripts/snapshot-page.js` enforces this and aborts if a `govuk-tabs` block has only one panel. Reference: `app/views/v3/certificates-of-compliance/main/includes/submissions-tabs.njk`.

### `govukTabs` macro does not support HTML in labels
Build tabs manually using `govuk-tabs` CSS classes if you need HTML (e.g. `govukTag`) inside tab labels.

### MoJ Frontend modules — one module per `data-module`
Two MoJ Frontend modules cannot share a single `data-module` attribute. govuk-frontend's `createAll` uses exact-match selectors and both modules silently fail to attach. Wrap a sortable table in a separate `<div data-module="moj-multi-select">` if both behaviours are needed.

Reference (working): `app/views/v3/certificates-of-compliance/allocation/includes/submissions-tabs--allocation.njk`. The pre-existing `allocation/assign.njk` pattern is **broken** — don't copy it.

### SCSS — GOV.UK first
Always use GOV.UK Design System classes, mixins, and utilities before writing custom CSS. Checklist: (1) GOV.UK utility class? (2) GOV.UK Sass mixin? (3) Combine existing classes? (4) Only then custom SCSS. Each version has its own SCSS file (e.g. `_v1.scss`) wrapped in `.v1 { ... }`. Utility class list and Sass mixin reference in `CLAUDE-REFERENCE.md`.

---

## Component anti-patterns

- Inline radios only for yes/no questions with 2 options.
- Avoid select/dropdown — radios are almost always better.
- Never a date picker — three text inputs are faster and more accessible.
- Always a `caption` on tables.
- `format: "numeric"` only for purely numeric data (currency, totals) — not for "14 days" style text.
- Always `visuallyHiddenText` on summary list change links.
- `behaviour: "exclusive"` for "None of the above" checkbox options.
- Always "Select all that apply" hint text on checkboxes.
- Errors: `govukErrorSummary` at page top + inline `errorMessage` on each field.

### Question page heading rules
For single inputs, the label IS the heading (`isPageHeading: true` + `classes: "govuk-label--l"`). For radios/checkboxes, the legend IS the heading (`isPageHeading: true` + `classes: "govuk-fieldset__legend--l"`). See `CLAUDE-REFERENCE.md` for code examples.

---

## Prototype UI defaults

- **Stack dashboard sections vertically** (full width) — no multi-column grids for section layout.
- **Use `govukTable` for lists** — not card layouts (cards only for summary/stat sections).
- **Limit displayed data to 15–25 items** using `.slice()` in route handlers.
- **Apply generous spacing** — `govuk-spacing(4)` to `govuk-spacing(6)` for custom containers.
- **Always apply `govuk-link` class** to links in custom components.
- **Search boxes**: icon-only button (magnifying glass SVG) flush against input, no gap.

---

## Data conventions

- Primary sources: `app/data/submissions.json` (registrations), `app/data/certificates.json` (CoC).
- Use `app/data/data-loader.js` for processing/flattening.
- `orgName` for organisation names; `name` for person names in `persons[]`.
- `refNumber` only applies to Registration submissions — don't display for other types.
- Always check field existence before accessing; use fallback values for optional fields.
- Reference data via `req.session.data`. Store temporary UI flags in session (check → display → clear).
- `currentUser` object (team, role, teamLabel, roleLabel) is available in all templates.

Full schema and form/notification conventions in `CLAUDE-REFERENCE.md`.

---

## UI refinement

When the user gives design feedback (spacing, font size, margins, tag colours), apply the exact values specified. Do not interpret or adjust. If the user says "h3", use h3, not h2.

---

## Workflow and agents

Detail in `CLAUDE-AGENTS.md`. Headline points:

- **Human-facing deliverables go in the docs library as self-contained HTML** — plans, flow maps, design-option comparisons, audits, QA/test reports, research summaries. Copy `app/docs/_template.html` into the matching `app/docs/<topic>/<type>/` folder (e.g. `certificates-of-compliance/design-options/`), fill the head meta tags, use the decision/warning callouts to make intentions explicit, and tell the user the URL (`localhost:3000/docs/<topic>/<type>/<file>`). Short answers and quick edits stay as chat. CLAUDE.md and `.planning/` stay Markdown. Full convention in `CLAUDE-AGENTS.md` "Documentation library".
- **Exploring a design challenge → create a design options doc by default.** Whenever there's more than one way to approach a design decision (header layout, component placement, journey, page structure, etc.), build a self-contained HTML "design options" artefact in `app/docs/<topic>/design-options/`, and keep adding to the same doc as new options emerge so it stays the running record. **These docs are visual/UX/UI only** — lightweight and skimmable: one card per option (a mockup — inline GOV.UK-style HTML or a screenshot — plus a one-line description, a short "watch out" line, and a status tag), with the live/chosen option tagged. **No code, file paths, route/field names or technical rationale, and don't over-rationalise.** Write in GOV.UK content style and run `content-designer` over the prose. Tell the user the URL. Full house style in `CLAUDE-AGENTS.md` → "Design options docs".
- **Quality agents auto-spawn** on file-change triggers (e.g. `design-reviewer` after editing a `.njk`, `route-checker` after editing a route, `cross-folder-consistency-checker` after editing main). Run in background. Don't ask permission — `CLAUDE-AGENTS.md` lists every trigger.
- **Always run the `content-designer` agent on any content you write or are asked to change, and whenever building design concepts** — new pages, design concepts/options, journeys and flows, new or reworded `.njk` copy (headings, labels, hint text, buttons, errors, body copy), and any docs, requirements or artefacts under `app/docs/`. Treat the agent as the content authority: it focuses on **GDS-style content, less is more, human-centred plain English, and clear guidance** — short sentences, everyday words, active voice, no jargon, cut anything that doesn't earn its place. After drafting, run the agent to review, then apply its suggestions. This does **not** override "never change existing prototype copy without permission" above — it applies only to content you are creating or have explicit permission to change.
- **Before working in a version**, read `app/views/{version}/VERSION.md`.
- **Before replacing a design**, snapshot it. Per-page: `node scripts/snapshot-page.js <url> [date]`. Folder/journey: `npm run snapshot:folder <target-folder>`.
- **Sharing changes**: `feat/<short-name>` branch → `npm run screenshot-page <url>` → PR with screenshot in the template.
- **Analysing screenshots to build flows**: 4-step process (identify → sequence → routes → flow plan). Detail in `CLAUDE-REFERENCE.md`. Confirm the flow plan with the user before coding.

---

## Documentation

- All docs + artefacts live under `app/docs/<topic>/<type>/` (topics: `certificates-of-compliance`, `caseworking`, `shared`; types: `overview`, `requirements`, `design-options`, `audits`, `research`, `reference`, `guidance`). Markdown is rendered via `marked`; self-contained `.html` artefacts are served raw. See `CLAUDE-AGENTS.md` "Documentation library".
- Served at `/docs/<topic>/<type>/<file>` (no extension). Inter-doc links should use this full path. Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.
- Always include source links — inline hyperlinks to source material throughout the document. **Always add a link to where each insight or claim specifically came from** — the exact file-spec section, research deck and observation number, or guidance page — not just a general "Sources" list. In provenance/source columns, distinguish what is grounded (file spec / GOV.UK guidance / research) from what is inferred, and flag inferences explicitly. Verify primary sources rather than assuming.

---

## File operations

When restructuring or moving files, update ALL references: routes, templates, index pages, links, and documentation (especially `CLAUDE-REFERENCE.md`). Verify with grep after moving.

When starting agent-heavy work, use a sub-agent to audit all route files for broken references after the restructuring. The agent should ONLY read and report — do not edit any files.

---

## Reminders

- **Never commit sensitive data** to the repository.
- **Prefer GOV.UK components** over custom HTML.
- **Keep it simple** — prototype, don't over-engineer.
- **Use real-looking data** for realistic testing.
- **Set `spellcheck: false`** for names, references, codes, emails.
- **Use `autocomplete` attributes** for browser autofill.
