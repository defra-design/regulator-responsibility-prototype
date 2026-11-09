# Claude AI Rules for Regulator Responsibility Prototype

This file is the primary context Claude loads on every turn. Keep it lean. Detailed patterns live in:

- **`CLAUDE-REFERENCE.md`** — code patterns, utility classes, Sass mixins, components, data schema, screenshot analysis, design-variant guide.
- **`CLAUDE-AGENTS.md`** — quality-agent triggers, where agents fit the stages, dev workflow, sharing changes.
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

**Placeholder copy for new pages.** When creating a new page or component without final copy, use bracketed placeholder tokens — `[Heading]`, `[Hint]`, `[Body]`, `[Button label]`, `[Table caption]`, `[Column 1]` — never invent copy. This makes content-design gaps obvious and easy to grep; the content designer fills them in later. Copying an existing finalised page (e.g. mirroring from main) is fine — the rule only applies to fresh work with no source of truth yet.

**Ask follow-up questions when requirements are unclear.** Before building, if any of these are unclear — what the feature does, what data drives it, which user/persona triggers it, where it sits in the journey, or which version/folder to apply it to — stop and ask. Use 1–3 short, targeted questions; pick the questions where the answer materially changes the build. Don't ask trivia. Then proceed.

**Commits:** One commit per completed task, made at the end. While a task is still being iterated on — rounds of feedback on the same deliverable — leave the work uncommitted rather than committing each round, and do not `--amend` to collapse them. Still never batch unrelated changes: split by area, never by round of feedback.

**Offer a change record when a bigger piece of work is finished.** Once work that changed what someone sees or does is complete, ask the user whether to record it — a choice, never for every small edit. The before screenshot comes from git afterwards, so nothing needs capturing up front. See "Recording changes" below.

---

## How we work: stages

**Larger work** — a new page or journey, a changed rule or data, a change across several pages, or whenever the user asks — starts with a brief: invoke the **`brief`** skill, which writes `briefs/<YYYY-MM-DD>-<slug>.md` from `briefs/_template.md`. **Small changes** (one-page tweak, spacing, an obvious bug fix) skip the brief but still follow steps 4 and 7.

1. **Context and goal** — ask what problem it solves, for whom, and what done looks like. Link the user need IDs and the evidence (research, requirements, regulations). Mark anything without a source **Assumption**.
2. **Scenarios** — what it must handle, including empty, error and permission states, each with its source. These become the checks.
3. **Approach** — find the existing component first, offer 2–3 options with a recommendation; the user chooses.
4. **Content** — list every piece of wording the change adds, changes or removes. Each is reused verbatim from a named file, pasted by the user, or a `[Placeholder]`. **Never write or reword copy yourself.** `content-designer` checks the list for consistency with existing wording; its findings go to the user to decide.
5. **Plan** — files and pages that change, what must not change, and the proof. The user agrees the brief before any build.
6. **Build** — only what the plan lists. Need to touch anything else → stop, ask, update the brief.
7. **Verify** — part of done, never skipped: `npm test` green (fix the code, not the test, unless the user agrees the test is wrong); `npm run snapshot` compare shows only the planned pages changed; walk each scenario; open the pages. Show the output.
8. **Close** — one commit with a `Brief:` trailer, brief `status: done`, offer `record-a-change`.

**Enforced on every commit you make** (`.claude/settings.json`): `npm test` must pass, and `scripts/check-copy.js` blocks any wording added or removed in a `.njk` file that is not in an open brief's Content table. For a small change whose wording the user gave in chat, add a `Copy-from-user: <where they gave it>` trailer to the commit message. Never use the trailer for wording the user did not give.

---

## Project context

This is a **GOV.UK Prototype Kit** application for exploring solutions that support UK regulator agencies in receiving, reviewing, and assessing producer and compliance scheme registration and packaging data.

**User groups:** Information management staff, data analysts, compliance officers.

**Developer:** Interaction Designer in a UK government digital delivery team with coding experience, seeking help with complex coding concepts and creating interactive, data-driven prototypes.

**User needs (validate features against these):** `/docs/caseworking/research/regulator-user-needs` — the central user needs log, grouped by activity, each need with a stable ID: `MON` monitoring and auto-flagging, `CWM` casework management, `INV` active investigation and comparison, `ENG` engagement and contact, `AUD` audit inspection, `NFR` cross-cutting and non-functional. Numbers are two digits (`CWM-04`). Cite the ID when stating what a page/feature is meeting. The August 2026 `MA`/`CM`/`AI`/`EC`/`AP`/`XC` IDs and the older `CC`/`SPV`/`TD`/`CWA`/`PAY`/`SAN`/`ALLOC` IDs are dead — do not use them; the log's In prototype column names the older IDs each need replaces, and the model's crosswalk maps them. Refresh the log from a new export with `node scripts/import-user-needs.js <csv>` then `node scripts/generate-user-needs.js`.

**Domain references:** See `CLAUDE-REFERENCE.md` for the full index. Key locations:
- Guidance and regulations: `app/docs/shared/guidance/`
- Certificates of compliance: `app/docs/certificates-of-compliance/`
- MoJ Frontend v11 components: `app/docs/shared/reference/MOJ_FRONTEND.md`
- DWP Frontend v4 components and patterns: `app/docs/shared/reference/DWP_FRONTEND.md`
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
- **Registration submissions** (`submissions.json`): in the UI every submission is its own row — the original and each re-submission are never merged, so caseworkers can see something is a re-submission and compare it with the previous one. This does not apply to reporting sheets (Excel/CSV exports), which keep their own row shape. A compliance scheme's large and small submissions are separate submissions, each with its own status; the scheme's top-level `registrationStatus` is not a status of its own. Schemes register for all their members (one file can cover ~2,000 producers) and re-submit roughly monthly as membership changes.
  - **Original** statuses: **Pending, Queried, Granted, Refused, Cancelled**. **Cancelled applies only to an original registration**: it removes the producer from the public register and the regime and cancels their obligations.
  - **Re-submission** statuses: **Pending, Queried, Accepted, Rejected** — accept and reject work the same way as grant and refuse. A re-submission follows an original that was **Granted or Refused**; nothing follows a Pending or Queried original. A re-submission is never cancelled, only rejected, and its status is independent of the original's (a re-submission can be Rejected while the original stays Granted). The producer's current record is the latest submission that was decided in their favour: an Accepted re-submission becomes the current record, and a Rejected one leaves the original (e.g. Granted) as the current record.
  - Packaging data will follow the same re-submission rule later (not yet). **Cancelled does not apply to packaging data** or approved/delegated person applications.
  - **Why re-submissions happen (pEPR Regs 2024, `app/docs/shared/guidance/epr-regs.md`):** after a **refusal** the producer must submit a further application within 28 days of the refusal notice (Reg 28(3)(b)); the regulator serves that notice within 28 days of deciding, with reasons and the Reg 104 right of appeal (Reg 30(3)); fees are not refunded once the regulator has begun to consider the application (Sch 1 para 1(3)), so a re-submission pays again. While **registered**, the producer must tell the regulator about any material change to its details within 28 days (Reg 31(c)) — in RPD by re-submitting registration files (inferred). **Packaging data** found to be wrong must be re-submitted as an amended report with a resubmission charge (Reg 39(3)): £714 per producer for a direct registrant, £430 per producer through a scheme (Sch 1 paras 2(3), 3(3)). An outside summary quotes £807/£512 — possibly inflation-uplifted (Sch 1 para 8), unverified. The Regs set no resubmission charge for registration files.
- **CSoC submissions** (`certificates.json`): statuses are **Pending, Accepted, Cancelled, Not submitted** (reject and cancel are the same action). Cancelled certificates are historical records that sit outside the status tabs and leave a re-submission in the pot.

**Allocation — basic users never assign themselves work:** only the admin user allocates. A basic user works the queue they are given; they cannot browse unassigned submissions or assign work to themselves (no "Assign to me" for them). This is by design, not a gap — never flag it as one. They can still open and decide any case they reach, for example from search.

---

## Tech stack / constraints

- **Framework:** GOV.UK Prototype Kit v13.20.5
- **Templating:** Nunjucks (`.njk`)
- **Backend:** Node.js / Express.js
- **Frontend:** GOV.UK Frontend v6.5.1, MoJ Frontend v11, DWP Frontend v4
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
- Versioned folders: `baseline/`, `v1/`, `v2/`, `v3/`, `v4/`. Each has its own routes (`app/routes/{version}/`), views (`app/views/{version}/`), layout (`app/views/layouts/{version}.njk`), and SCSS (`app/assets/sass/_v{n}.scss`).
- **v3 and v4 are independent — never port changes between them.**
  - **v3** is the source of truth for certificates of compliance (`v3/certificates-of-compliance/main/`). Option 2 (`v3/cdp-migration/`) and the v3 CSoC allocation journey stay frozen there.
  - **v4** is the source of truth for the CDP migration: regulator index, every workflow, and allocation across them. All new CDP migration and allocation work goes in v4. It was Option 2.1 (`v3/cdp-migration__allocation/`, flattened into `v4/` on 16 Oct 2026). v4 has its own templates, layout, Sass, routes and allocation logic (`app/lib/v4/`); it shares only data (`app/data`, `app/lib/data`), decisions (`app/lib/state`) and chrome plumbing with v3. Read `app/views/v4/VERSION.md`.
- Shared logic lives in `lib/`, `data/`, `utils/`.
- Version metadata in `app/config.json`.

When changes affect versioned folders (v1, v2, v3, m1, m2, m3), ask which version(s) to apply to. Default to applying across ALL relevant versions unless told otherwise. Never create a new version folder unless explicitly asked.

### Feature folders (v3 CoC work)
Within v3, certificate-of-compliance work lives under `app/views/v3/certificates-of-compliance/` in feature folders: `main/` (canonical), `dashboard/`, `allocation/`, `notifications/`, `historical-certificates/`, `auto-accept/`, `exploration/`. Each folder has a README.md and its own route file in `app/routes/v3/`.

**Key principles:**
- **main/ stays clean** — never modify main files to add feature-specific explorations.
- **Self-contained features** — each folder can be demoed independently.
- **Shared session data** — folders share session keys (e.g. `mvp-coc-status-overrides`) so actions in one folder are visible in others.
- **Accept/cancel actions** — feature detail pages link to the shared main action routes.

For the per-feature page-and-route layout and the shared-include conventions, see `CLAUDE-REFERENCE.md`.

### File organization
`app/`: `config.json` (version config), `routes.js` (main routing), `routes/{version}/`, `views/{version}/`, `views/layouts/`, `lib/` (shared logic), `data/` (JSON + loaders), `utils/`, `assets/sass/`, `docs/`.

Pages in `app/views/` are auto-served as GET — `routes.js` is only needed for POST handlers and branching. Run with `npm run dev`.

---

## Hard rules

### v3 data — one source, variants by option
**Reusable by default, a variant only when asked.** Every v3 page reads the same data and the same decisions:
- Rows come from `app/lib/data/` (`certificates`, `registrations`, `packaging`, `applications`). Don't `require()` a data JSON into a v3 route to build rows of your own.
- Accept, cancel, grant, refuse and query go through `app/lib/state/` (`certificates`, `decisions`), into one shared store per record type, so a decision shows in every journey.
- A folder that needs different behaviour passes an option (its own wording, a rule flag, a separate store) and says why in its README. Don't copy the loader.
- Before and after any data or state change: `npm test` (runs jest, `check:data` and `check:journeys`), and `npm run snapshot capture <before>` / `capture <after>` / `compare <before> <after>` (v3 and v4 pages) to prove which pages changed.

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
Any tabbed page should render every tab panel into the DOM (use `govuk-tabs__panel--hidden` for inactive panels), so a static capture (e.g. a before/after screenshot) shows the full page and JS-off users can still reach every panel. Reference: `app/views/v3/certificates-of-compliance/main/includes/submissions-tabs.njk`.

### Tables — always wrap in the MoJ scrollable pane
Every table sits in `<div class="moj-scrollable-pane" role="region" tabindex="0">` so it scrolls horizontally within its own container on narrow viewports instead of pushing the page sideways (MoJ Frontend component, CSS only). Applies to raw `<table>` markup and `govukTable` alike, inside tab panels or not. `application.js` names each pane from its caption with `aria-labelledby`, so do not add an `aria-label`. In allocation tables the pane goes *inside* the multi-select root, so neither MoJ module is affected. Do not use it on a table with multi-line cells that must grow vertically.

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

Full detail in `CLAUDE-AGENTS.md` — read it before spawning an agent or starting a version. Headlines:

- **Human-facing deliverables → the notes and thinking library, updating a running doc before creating one.** Plans, flow maps, design-option comparisons, research. Add to the area's existing doc where there is one; otherwise copy `app/docs/_template.html` into `app/docs/<topic>/<type>/` and tell the user the URL. One-off before/after audits, drift checks and QA reports go in a change record or chat, not the library. Short answers and quick edits stay as chat; CLAUDE.md and `briefs/` stay Markdown. See "Notes and thinking library".
- **Exploring a design challenge → a design options doc by default** — one running record per design area, visual/UX/UI only (no code or technical detail). See "Design options docs".
- **Quality agents auto-spawn** on file-change triggers (`.njk` → `design-reviewer` + `content-designer`, route → `route-checker`, main → `cross-folder-consistency-checker`). Run in background, don't ask permission. Full trigger table in `CLAUDE-AGENTS.md`.
- **Run `content-designer`** on a brief's Content table (step 4) and after any wording change, to check consistency with existing wording. Its findings go to the user; never apply them yourself. Prototype copy comes only from the user or verbatim from an existing page.
- **Before working in a version**, read `app/views/{version}/VERSION.md`.
- **Building a reusable fragment → invoke the `include-or-macro` skill.** It decides include vs macro on the evidence, confirms with you, then builds it to the govuk-frontend shape and proves the rendered HTML did not change. Anything rendered twice on one page must be a macro: with includes the second caller's `{% set %}` block overwrites the first's and the second render shows the first's data, silently.
- **A variant extends the existing component — never a copied file.** Before building, find the macro or include that already does the job. Different links, labels or an optional section → a param on it (e.g. `journeyBase`, `showActivity`), defaulting to main's design. A swapped section → a slot (`caller()` or an `…Html` param). A genuine design alternative → `params.variant` choosing a second template inside the same macro folder. No `--suffix` copies in feature folders. Worked example: `v3/includes/detail-body.njk`, one body for main, option 2 and every allocation persona.
- **Finished a bigger user-facing change → offer a record** with the **`record-a-change`** skill: ask once, at the end. See "Recording changes".
- **Changing wording, or mirroring copy between folders → invoke the `change-copy-everywhere` skill.** It finds every copy, asks how far the change reaches (one folder, a version, everywhere) and never changes anything outside that radius.
- **Commit directly to main**, one commit per completed task — do **not** create feature branches (parallel sessions share one working tree). To share a change, `npm run screenshot-page <url>` and attach the screenshot.
- **Analysing screenshots to build flows**: identify → sequence → routes → flow plan; confirm with the user before coding. Detail in `CLAUDE-REFERENCE.md`.

---

## Recording changes

A Business Analyst has to keep requirements in step with the prototype. They should be able to open the most recent change, see what changed and why, and update requirements — **without clicking through the prototype**. That is what a change record is for. It does the job a pull request body would, but it is served by the prototype itself, so it needs no GitHub access to the private repo.

Milestone cards show their last 3 changes; `/changes` holds the full list; `/changes/<slug>` is one record. Which commits belong to which milestone is inferred from the files each commit touches, matched against the folder paths in `app/data/milestones.json`.

**When to offer a record:** once a piece of work is finished and it changed what someone sees or does — a page added or removed, a journey rerouted, fields or columns changed, wording changed across pages, a rule changed. Ask the user with a choice; if they say no, don't ask again for that work. **Not** for small tweaks, rounds of feedback still in progress, docs edits, refactors with no visual change, or data fixes — those still surface on the cards via their commit description, which is enough. Don't let the overhead swamp a repo doing ~400 commits a month.

**→ Use the `record-a-change` skill.** It runs the whole process: confirm the commit the work started from → capture the before from git (`--from`) and the after, cropped the same → write the record → check whether it supersedes an earlier record (ask before updating/merging/removing it) → `npm run changelog`. It carries the crop flags, the `why` house style and the gotchas.

Commit message shape — `Change:` is the only mandatory addition, and it is what groups the commits into one change:

```
feat(allocation): add unassign action to admin search results

Why admin users had no way to reverse a mis-assignment without opening
the case detail page.

Change: unassign-from-admin-search
Needs: CWM-08
```

Keep writing bodies as well as you already do — where no record exists, the commit body *is* what the card shows.

**When you rename or move a folder**, add its old path to that milestone's `historicalPaths` in `app/data/milestones.json` and never delete one. git reports paths as they were at the time, so without this the history before the rename silently vanishes from the card.

This supersedes the ad-hoc before/after audit as a temp HTML doc — same information, but it now lands somewhere permanent and linked from the card.

---

## Notes and thinking

The library at `/docs` is called **"Notes and thinking"** — a place to write ideas, concepts and analysis down and make sense of them, not finalised polished documentation. Nothing in it is signed off or approved by the team, and the index says so.

- All docs + artefacts live under `app/docs/<topic>/<type>/` in the folders that already exist — no new topic or type folder without asking. Markdown is rendered via `marked`; self-contained `.html` artefacts are served raw. See `CLAUDE-AGENTS.md` "Notes and thinking library".
- Served at `/docs/<topic>/<type>/<file>` (no extension). Inter-doc links should use this full path. Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.
- **Keep it small.** One map, `DOCS_SECTIONS` in `app/routes.js`, places every doc in one of six sections. Update a running doc before creating one; archive what a new doc supersedes in the same commit (merged names go in `DOCS_RENAMED`); give every doc an `artifact-date` and a description. Full rules in `CLAUDE-AGENTS.md` "Notes and thinking library".
- **Always include inline source links** — link each insight or claim to where it specifically came from (exact file-spec section, research deck + observation number, or guidance page), not just a general "Sources" list. In provenance columns, distinguish grounded (file spec / GOV.UK guidance / research) from inferred, and flag inferences explicitly. Verify primary sources rather than assuming.

---

## File operations

When restructuring or moving files, update ALL references: routes, templates, index pages, links, and documentation (especially `CLAUDE-REFERENCE.md`). Verify with grep after moving.

When starting agent-heavy work, use a sub-agent to audit all route files for broken references after the restructuring. The agent should ONLY read and report — do not edit any files.

---

## Reminders

- **Never commit sensitive data** to the repository.
- **Check every package before adding it** — confirm it exists on npm and is the real one, not a hallucinated name (AI Playbook p.94).
- **Prefer GOV.UK components** over custom HTML.
- **Keep it simple** — prototype, don't over-engineer.
- **Use real-looking data** for realistic testing.
- **Set `spellcheck: false`** for names, references, codes, emails.
- **Use `autocomplete` attributes** for browser autofill.
