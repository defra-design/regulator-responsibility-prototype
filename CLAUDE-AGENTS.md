# Claude AI Agents, Workflow, and Capture Reference

Process-side detail extracted from CLAUDE.md so the main rules file stays light. Read this when you're about to spawn an agent, start a new version, capture a snapshot, open a PR, or produce a plan/report.

---

## Documentation library (docs + artefacts, unified)

All human-facing documentation — markdown reference docs **and** rich HTML artefacts (plans, flow maps, design-option comparisons, audits, QA/test reports, research) — lives under one tree:

```
app/docs/<topic>/<type>/
```

- **Topics** (top-level folders): `certificates-of-compliance`, `caseworking`, `shared`. Add a new topic by adding it to `DOCS_TOPICS` in `app/routes.js`.
- **Types** (sub-folders, display order): `overview`, `requirements`, `design-options`, `audits`, `research`, `reference`, `guidance`.

Each type folder can hold **`.md`** (rendered via the `marked` pipeline) and **`.html`** (self-contained artefacts, served raw and tagged "Interactive" on the index). The `/docs` index scans the tree on every request and groups it topic → type, so a new file appears with no route change. Files prefixed with `_` (e.g. `app/docs/_template.html`) are hidden from the index. URL shape: `/docs/<topic>/<type>/<file>` (no extension). Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.

### When to write a rich HTML artefact

For a deliverable that benefits from layout — an implementation plan, journey/flow map, design-option comparison, prototype audit, QA/test report — write a **self-contained HTML artefact**. Per Anthropic's *"the unreasonable effectiveness of HTML"*: laid-out HTML makes intentions visible (tables, status colours, decision callouts) so the user can see what's about to be built before any code is written.

1. Copy `app/docs/_template.html` into the right `app/docs/<topic>/<type>/` folder with a descriptive name (e.g. `app/docs/certificates-of-compliance/design-options/allocation-reassign.html`).
2. Fill the head tags — `<title>`, `<meta name="description">`, `<meta name="artifact-type">`, `<meta name="artifact-date">` (today, `YYYY-MM-DD`).
3. Use the built-in callouts (`callout--decision`, `callout--warn`, `callout--good`, `callout--bad`) to make decisions, open questions, and risks explicit.
4. Keep it **self-contained** — inline CSS, base64 images, no external deps — so it renders anywhere and is shareable as a single file.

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
| `content-designer` | After modifying any `.njk` file that contains user-facing copy | haiku | background |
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
5. **Snapshot** — before the next redesign of a page or folder, freeze the current state (see "Design history snapshots" below).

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
- **Before redesigning**, capture the current state (see snapshots below).
- VERSION.md is technical reference only (folder structure, routes, data deps) — design history lives on each page via the variants modal.

---

## Design history snapshots

Two complementary capture modes — both feed the same "View other versions" modal in the v3 layout via `app/utils/find-variants.js`.

### Per-page snapshot

```bash
node scripts/snapshot-page.js <page-url> [date]
```

Writes a single `{page-name}--YYYY-MM-DD.html` next to the live file. Use for small evidence captures of one page.

Example: `node scripts/snapshot-page.js /v3/certificates-of-compliance/main/certificates 2026-04-23`.

### Folder snapshot (preferred for stakeholder demos and journeys)

```bash
npm run snapshot:folder <target-folder>
# or
node scripts/snapshot-folder.js <target-folder> [date] [--force]
```

Reads `<target-folder>/.snapshot.json` and writes a self-contained dated bundle to `<target-folder>/snapshots/<date>/` with:

- Internal links rewritten so the bundle works offline.
- Forms rewired GET-style.
- Yellow "Snapshot" banner injected.
- A fresh `variants-modal` injected per page so users can navigate between snapshots and back to the live version.
- Auto-generated `index.html` listing entry pages — that URL is the stakeholder demo.

Reference manifest: `app/views/v3/certificates-of-compliance/main/.snapshot.json`.

`find-variants.js` walks ancestor folders looking for `snapshots/` directories, so a single bundle at the feature root surfaces for every page it captures — including pages nested in sub-folders like `caseworker/` or `team-lead/`.

### Snapshot gotchas

- **Conditional sections** — `{% if %}` branches not taken at capture time are absent from the snapshot forever. Pick a record (e.g. an orgId) whose state exercises the sections you want preserved.
- **Tabs** — see CLAUDE.md "Tabbed list pages — render every panel". `snapshot-page.js` enforces it.

---

## Automatic snapshots on UI change

Snapshots also fire **automatically** whenever a user-facing change is made, so design history isn't lost to a forgotten manual capture. Both **content** (`.njk` → rendered HTML) and **visual** (`.scss` → compiled CSS) changes trigger a capture; data and route changes do not. Everything lives in `scripts/snapshot/` and is config-driven by `scripts/snapshot/watch.config.json` (`extensions`, `captureCss`, `autoDiscover`, `onePerDay`).

### How it works

`scripts/snapshot/on-change.js <changed-file>…` is the engine both triggers call:

1. **`deps.js`** — Nunjucks include/extends graph. Expands a changed file to every page that renders it. Editing a shared include (e.g. `submissions-tabs.njk`) or `layouts/v3.njk` correctly fans out to all dependent pages.
2. **`registry.js`** — the union of every `.snapshot.json` under `watchedRoots` (currently `app/views/v3`). These manifests supply each page's URL *with the query for a full render*, so we never guess query params. (`autoDiscover` can also pull in standalone page templates at their bare URL — off by default.)
3. **`capture.js`** — renders each affected URL from the dev server, **strips the variants modal** (which grows with each snapshot — leaving it in would make every snapshot trigger another), hashes the result, and compares to `.hash-cache.json`. Only a genuine difference counts as changed.
4. Changed manifest folders are re-captured with `snapshot-folder.js` (handles multi-state pages + tabs); changed standalone pages with `snapshot-page.js`. **One bundle per folder per day** — same-day re-runs overwrite. Captures surface in the variants modal automatically via `find-variants.js`.

**SCSS / visual changes** (`captureCss: true`): a `.scss` edit doesn't change rendered HTML, so the per-page diff can't see it. Instead `on-change.js` watches the *compiled* stylesheet (`/public/stylesheets/application.css`) — polling briefly because the kit recompiles asynchronously — and when it genuinely changes, re-snapshots **all** folders. Because snapshots normally link the live stylesheet (so old captures silently restyle), every auto-captured bundle is also **CSS-frozen**: the compiled CSS is written once to `app/assets/snapshot-css/app-<hash>.css` (content-addressed → identical CSS stored once, served at `/public/snapshot-css/…`) and the bundle's stylesheet link is repointed at it. Cosmetic SCSS edits with no compiled effect do nothing.

It never throws into the caller: a stopped dev server, render error, or capture failure is logged to `scripts/snapshot/snapshot.log` and skipped.

### The two triggers

- **Claude session** — a `PostToolUse` hook (`Edit|Write|MultiEdit`) in `.claude/settings.local.json` runs `scripts/snapshot/claude-hook.js`, which fires `on-change.js` **detached** so edits stay instant.
- **Manual edits** — `.git/hooks/post-commit` re-snapshots any `.njk` or `.scss` changed in the commit. Source of truth is the committed `scripts/snapshot/git-post-commit.sh` (`.git/hooks/` isn't tracked — reinstall with `cp scripts/snapshot/git-post-commit.sh .git/hooks/post-commit && chmod +x .git/hooks/post-commit`).

Both call the same idempotent engine, so they never double-capture. **The dev server must be running** (`npm run dev`) for any capture to happen.

### Requirements & limits

- A page can only auto-snapshot if it's in some `.snapshot.json`. All seven v3 CoC folders now have one: `main/`, `allocation/`, `historical-certificates/`, `auto-accept/`, `notifications/`, `dashboard/`, `exploration/`.
- **Tabbed list pages must render every panel** to be in a manifest — `snapshot-folder.js` aborts otherwise. Several list/dashboard pages (e.g. `notifications/certificates--cards-submissions`, `dashboard/certificates--charts|stats|five-tabs`, `exploration/certificates-of-compliance`) only render the active panel, so they're deliberately omitted until their tabs include is fixed to the `main/includes/submissions-tabs.njk` all-panels pattern. Each manifest's `description` notes its exclusions.
- **Cover a future version:** add its views root to `watchedRoots` and drop a `.snapshot.json` in its feature folder(s).
- Run manually any time: `npm run snapshot:on-change <changed-file>`.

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
