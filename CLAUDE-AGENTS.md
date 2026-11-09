# Claude AI Agents, Workflow, and Capture Reference

Process-side detail extracted from CLAUDE.md so the main rules file stays light. Read this when you're about to spawn an agent, start a new version, open a PR, or produce a plan/report.

---

## Notes and thinking library (docs + artefacts, unified)

The library is called **"Notes and thinking"** everywhere a reader sees it — the service navigation, the `/docs` heading, the tag on every page. It is where ideas, concepts and analysis get written down and made sense of; it is not finished work, and nothing in it is signed off. Write to get the thinking and the considerations down, not to produce a polished deliverable. That does not lower the bar on evidence — claims still carry their sources.

All of it — markdown reference docs **and** rich HTML artefacts (plans, flow maps, design-option comparisons, audits, QA/test reports, research) — lives under one tree:

```
app/docs/<topic>/<type>/
```

- **Topic folders** (top-level): `shared`, `cdp-across-journeys`, `certificates-of-compliance`, `caseworking`, `design-patterns`, plus the frozen Option 2.0 journey folders that now hold only `archive/`. **Don't add a topic or type folder without asking the user** — a new folder is how the library sprawled.
- **Type folders** (second level): use one that already exists in the topic (`overview`, `requirements`, `design-options`, `audits`, `flows`, `research`, `reference`, `guidance`, `plans`, `archive`). The type no longer drives the index; it just keeps files tidy.

Each type folder can hold **`.md`** (rendered via the `marked` pipeline) and **`.html`** (self-contained artefacts, served raw). The `/docs` index scans the tree on every request, so a new file appears with no route change. Files prefixed with `_` (e.g. `app/docs/_template.html`) are hidden from the index. URL shape: `/docs/<topic>/<type>/<file>` (no extension). Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.

**How the index groups them.** One map decides everything: `DOCS_SECTIONS` in `app/routes.js` — six sections by the question people arrive with (Users, rules and how teams work · CDP move & improve · Allocation · Certificates of compliance · Caseworking · Design system and prototype how-to). `DOCS_FOLDERS` gives each folder a default section; a section's `docs` list claims a doc from another folder; each section is a tab on the index listing all its docs: its `key` list first, then everything else, newest first by `artifact-date`. The tab row scrolls sideways, so a section can be added without the tabs wrapping; `/docs#<slug>` opens one. Folders stay as they are: the map is a display layer, so URLs never change when a doc is re-sectioned.

**Rules — keep the library small:**
1. **Update before you create.** Before writing a doc, open the section's key docs and the area's running doc (the CDP requirements log, the area's design-options doc, the checklist, the requirements) and add to it. Start a new doc only for a genuinely new question.
2. **Point-in-time work doesn't go in the library.** Before/after audits, consistency and drift checks, QA and review outputs go in a change record (`record-a-change`) or stay in chat. `ready-for-build` output (scenarios and gaps, build readiness) is evidence for the build guide, never a key doc; archive the build-readiness verdict once its gaps close. `service-assessment-check` output (Service Standard readiness) is the same kind of exception: it lives in `audits/`, never a key doc, and is updated on each re-check.
3. **Superseded means archived, in the same commit.** When an option, version or feature is replaced or archived in the prototype, or a doc is merged into another, move the old doc to `<topic>/archive/` (or delete it if nothing links to it and it can be regenerated) and link to it from whatever replaced it. A merged doc's old name goes in `DOCS_RENAMED` (value may carry `#section`) so its URL keeps working.
4. **Place it.** A doc in a new place, or one that should be a key doc, goes in `DOCS_SECTIONS` in the same commit — don't leave it to land by folder default by accident.
5. **Date and describe it.** Every HTML doc carries `<meta name="artifact-date">` (bump it on a real change) and a `<meta name="description">` saying the question it answers. The order within a section reads the date, not file time.

**Archiving a doc.** Move it into `app/docs/<topic>/archive/`, then update the links that point at it (`grep -rn` the slug). Archived docs all list in one Archive details at the foot of the index. A stale link to the doc's old type folder 301-redirects to the archive copy, and a doc moved to another topic is found by filename, so nothing hard-breaks if a reference is missed.

### When to write a rich HTML artefact

For a deliverable that benefits from layout — an implementation plan, journey/flow map, design-option comparison, prototype audit, QA/test report — write a **self-contained HTML artefact**. Per Anthropic's *"the unreasonable effectiveness of HTML"*: laid-out HTML makes intentions visible (tables, status colours, decision callouts) so the user can see what's about to be built before any code is written.

1. Check rule 1 above first — is there a running doc to add to? If not, copy `app/docs/_template.html` into the right `app/docs/<topic>/<type>/` folder with a descriptive name (e.g. `app/docs/certificates-of-compliance/design-options/allocation-reassign.html`).
2. Fill the head tags — `<title>`, `<meta name="description">`, `<meta name="artifact-type">`, `<meta name="artifact-date">` (today, `YYYY-MM-DD`).
3. Use the built-in callouts (`callout--decision`, `callout--warn`, `callout--good`, `callout--bad`) to make decisions, open questions, and risks explicit.
4. Keep it **self-contained** — inline CSS, no external deps. Images go in `app/assets/images/docs/<slug>/` and are referenced by URL, never inlined as base64: an inlined screenshot set makes a 30 MB doc and adds it to git history on every regeneration.

### Design options docs — house style

Design options docs (`app/docs/<topic>/design-options/`) are **visual / UX / UI only**. They exist for a designer or stakeholder to compare options at a glance, so keep them lightweight and skimmable.

- **One card per option:** a visual mockup (inline GOV.UK-style HTML, or a screenshot), a one-line description, a short one-line "watch out" takeaway, and a status tag (`Live` / kept for comparison / rejected). Tag the live or chosen option.
- **No code or technical detail.** No file paths, route names, variable or field names, component class names, data/route rationale, or long justification. Describe the design, not the implementation.
- **Lightweight — don't over-rationalise.** A sentence or two per option, not paragraphs. Cut anything that reads as internal reasoning.
- **Plain GOV.UK content style** — sentence case, short active sentences, plain words. Run the `content-designer` agent over the prose and apply its fixes.
- **One running record per design area** — add each new option to the same doc rather than starting a new one, so it stays the single history of what's been tried.
- Mockup numbers and content are illustrative; say so once.

### When to write markdown instead

Reference material, requirements, research notes, guidance — anything that's mostly prose and worth editing later — write as `.md` in the matching `app/docs/<topic>/<type>/` folder.

**Stays Markdown outside the library, deliberately:** `CLAUDE.md`, `CLAUDE-REFERENCE.md`, `CLAUDE-AGENTS.md` (loaded into context every turn) and `.planning/*.md` (GSD-managed).

**Don't make a deliverable for** short answers, quick edits, or direct questions — those stay as plain chat.

**Tell the user the URL** when you produce one, e.g. "Plan ready at `localhost:3000/docs/certificates-of-compliance/design-options/allocation-reassign`."

---

## Quality agents and pipeline

Claude must spawn these agents automatically on the listed triggers — do not wait for the user to ask. Run them in the background where possible so the user can keep working.

### Post-change reviewers (always run after the matching change)

| Agent | Trigger | Model | Mode |
|---|---|---|---|
| `design-reviewer` | After modifying any `.njk` file | haiku | background |
| `data-auditor` | After modifying any JSON data file in `app/data/` | haiku | background |
| `route-checker` | After modifying any route file in `app/routes/` | haiku | background |
| `content-designer` | After modifying any `.njk` file that contains user-facing copy, and after writing or editing prose in `app/docs/` | haiku | background |
| `cross-folder-consistency-checker` | After modifying any `.njk` in `app/views/v3/certificates-of-compliance/main/`, or when the user says "mirror to", "apply across folders", "align with main" | haiku | background |
| `persona-journey-tracer` | After modifying anything that branches on `currentUser`, `req.session.data['v2-team']`, `req.session.data['v2-role']`, `assignedTo`, or files under `app/lib/allocation.js`, `app/lib/rbac.js`, or `app/routes/v3/allocation.js` | sonnet | sequential |

### Build-on-request agents (spawn on intent, not on file changes)

- **`mock-data-builder`** — when the user asks to "add test data", "create scenarios", "generate certificates", "seed allocations", "add a producer who…", "add a CoC that…", or to extend `app/data/*.json` with new records (sonnet, sequential).
- **`design-explorer`** — when the user asks for design options, variants, or alternatives before committing (sonnet, sequential).
- **`business-analyst`** / **`context-police`** — before starting any new feature or significant change when the request is vague (sonnet, sequential).

### Final sweep (after a feature is complete — not after every small change)

- **`qa-reviewer`** — after completing a set of feature implementations (sonnet, sequential). Walks each requirement, tests edge cases, checks cross-feature integration. Reports PASS/FAIL/WARNING with `file:line` references and fixes bugs found.
- **`doc-reviewer`** — after `qa-reviewer` passes (sonnet, sequential). Reads project docs (CLAUDE.md, CLAUDE-REFERENCE.md, CLAUDE-AGENTS.md, REQUIREMENTS.md, memory files) and updates any sections that no longer match the implementation.

### Pre-stakeholder design review (multi-agent, on request)

When the user asks for a design approach to be reviewed **before a stakeholder review** (e.g. "use a team of agents to review this before stakeholder review"), run a focused panel of specialists **in parallel** over the same target, then synthesise one prioritised readout. Don't run them sequentially, and don't dump the raw reports — filter false positives and relay the conclusion.

Default panel (adjust to the change under review):

| Agent | Lens |
|---|---|
| `product-manager` | Is the approach sound? User value, Service Standard, and the questions/objections stakeholders will raise. |
| `design-reviewer` | GOV.UK Design System + project conventions. |
| `front-end-engineer` | Accessibility (WCAG 2.2 AA) + front-end correctness. |
| `persona-journey-tracer` | Trace the signed-in persona step-by-step; confirm it's coherent and demo-ready. |
| `content-designer` | Final copy pass. |

Synthesise into: a **verdict** (demo-ready?), the **strategic decisions for the room**, **fix-before-demo** items, and a short **"things I'm not worried about"** list so the user sees what you triaged out (review agents do produce false positives and occasionally form-breaking fix suggestions — verify findings against the code before relaying them). Then offer to apply the small fixes and to capture the strategic decisions as a one-page artefact.

### Trigger rule

If the user's prompt or your own changes match any trigger above, spawn the agent **without asking permission**. Only skip if the same agent ran successfully on the same file set earlier in the conversation.

### Pipeline order

1. **Requirements first** — document features as numbered requirements in REQUIREMENTS.md with unique IDs (e.g. FR-01, VA-07). Ask clarifying questions until the picture is complete.
2. **Parallel implementation agents** — one per independent feature. Each reads existing code, implements end-to-end, verifies its own build.
3. **`qa-reviewer`** — after all implementation agents complete. Catches integration bugs individual agents miss.
4. **`doc-reviewer`** — after QA passes. Keeps CLAUDE-*, REQUIREMENTS.md, and memory in sync with code.

---

## Development workflow

### Before working on a version

Always read `app/views/{version}/VERSION.md` first — it documents what the version explores, key pages, route files, data dependencies, and design variants. This is your primary context source for version-specific work.

### Creating new pages

1. Create the template in `app/views/{version}/` — automatically served as GET.
2. Add a POST handler in `app/routes/{version}/` only if needed.
3. Test with real data from `submissions.json` / `certificates.json`.
4. Use placeholder copy (`[Heading]`, `[Body]`, etc.) per the rule in CLAUDE.md until the content designer fills it in.

### Creating new versions

```bash
node scripts/create-version.js
```

The script auto-generates `app/views/{version}/VERSION.md`. Never create a new version folder by hand and never create one without the user explicitly asking.

### Maintaining version documentation

- **After adding significant features** to a version, update `app/views/{version}/VERSION.md` (key pages, route files, data deps, folder structure).
- VERSION.md is technical reference only (folder structure, routes, data deps) — design history is recorded via change records (see the Recording changes section in the main instructions and `/changes`).

---

## Design history

Design history is recorded via change records — see the Recording changes section in the main instructions and `/changes`.

---

## Sharing design changes via PR

Each feature change ships as a small Pull Request so the team has one shareable link with a visual record.

1. `git checkout -b feat/<short-name>` (before or after the work).
2. Commit feature-scoped changes as normal.
3. `npm run screenshot-page <page-url>` — captures a PNG of the local dev server to `/tmp/<basename>.png`. Single page only — for bulk version captures use `npm run screenshot`.
4. `git push -u origin feat/<short-name>` and `gh pr create -w`.
5. `.github/PULL_REQUEST_TEMPLATE.md` populates the body. Drag the PNG from `/tmp/` into the **Screenshot** section — GitHub uploads it and gives a stable URL.
6. Merge. The PR URL is the link to share with the team.

---

## Design exploration variants

Use `--variant-name` suffix on filenames (e.g. `organisation--tabbed.njk`). See `CLAUDE-REFERENCE.md` for the full variant guide including comment-block format, route handler patterns, and shared includes.

- **Create variants** for fundamentally different layouts (tabs vs sidebar vs accordion).
- **Iterate in place** for refining content/spacing within an established layout.
- **Keep variants** as evidence of design exploration for GDS assessments.

---

## Key principles

- **CLAUDE.md** is the primary context file — it must always reflect the true state of the architecture, patterns, and conventions.
- **CLAUDE-REFERENCE.md** holds the patterns, components, schemas, and detailed worked examples.
- **CLAUDE-AGENTS.md** (this file) holds the process — agents, workflow, captures, PRs.
- **REQUIREMENTS.md** tracks what the app is supposed to do — updated when features are added or behaviour changes.
- **Memory files** (`.claude/projects/*/memory/MEMORY.md`) persist lessons learned, gotchas, and quick-reference notes across sessions.
- After any implementation + QA cycle, run the documentation review pass to keep all three in sync.
