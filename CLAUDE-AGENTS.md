# Claude AI Agents, Workflow, and Capture Reference

Process-side detail extracted from CLAUDE.md so the main rules file stays light. Read this when you're about to spawn an agent, start a new version, or produce a plan/report.

---

## Notes and thinking library (docs + artefacts, unified)

The library is called **"Notes and thinking"** everywhere a reader sees it — the service navigation, the `/docs` heading, the tag on every page. It is where ideas, concepts and analysis get written down and made sense of; it is not finished work, and nothing in it is signed off. Write to get the thinking and the considerations down, not to produce a polished deliverable. That does not lower the bar on evidence — claims still carry their sources.

All of it — markdown reference docs **and** rich HTML artefacts (plans, flow maps, design-option comparisons, audits, QA/test reports, research) — lives under one tree:

```
app/docs/<topic>/<type>/
```

- **Topic folders** (top-level): `shared`, `cdp-across-journeys`, `certificates-of-compliance`, `caseworking`, `design-patterns`. **Don't add a topic or type folder without asking the user** — a new folder is how the library sprawled.
- **Type folders** (second level): use one that already exists in the topic (`overview`, `requirements`, `design-options`, `audits`, `flows`, `research`, `reference`, `guidance`, `compliance-checks`, `problem-statements`, `product`, `patterns`). The type no longer drives the index; it just keeps files tidy.

Each type folder can hold **`.md`** (rendered via the `marked` pipeline) and **`.html`** (self-contained artefacts, served raw). The `/docs` index scans the tree on every request, so a new file appears with no route change. Files prefixed with `_` (e.g. `app/docs/_template.html`) are hidden from the index. URL shape: `/docs/<topic>/<type>/<file>` (no extension). Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.

**How the index groups them.** One map decides everything: `DOCS_SECTIONS` in `app/routes.js` — ten sections by the question people arrive with (Users, rules and how teams work · Across journeys · Registration · Packaging data · Approved and delegated people · Allocation · Certificates of compliance · Caseworking · Design system and prototype how-to · Decision records). `DOCS_FOLDERS` gives each folder a default section; a section's `docs` list claims a doc from another folder; each section is a card on the index listing all its docs: its `key` list first, then everything else, each newest first by `artifact-date` (a markdown doc gives its date as `<!-- date: YYYY-MM-DD -->`). `/docs#<slug>` opens one. Folders stay as they are: the map is a display layer, so URLs never change when a doc is re-sectioned.

**Rules — keep the library small:**
1. **Update before you create.** Before writing a doc, open the section's key docs and the area's running doc (the CDP requirements log, the area's design-options doc, the checklist, the requirements) and add to it. Start a new doc only for a genuinely new question.
2. **Point-in-time work doesn't go in the library.** Before/after audits, consistency and drift checks, QA and review outputs go in a change record (`record-a-change`) or stay in chat. Assessments are the exception: each one is a **child of a feature** in `app/docs/_assessments.json` (see "Feature assessments" below), lives in the topic's `audits/` (or `requirements/` for a requirements status), and is updated in place on each re-check. No separate build-readiness doc and no verdict in any doc: the verdict is worked out at `/assessments`.
3. **Superseded means deleted, in the same commit.** When an option, version or feature is replaced or archived in the prototype, or a doc is merged into another, delete the old doc (git history keeps it). There is no docs archive (deleted 2 Dec 2026). A merged doc's old name goes in `DOCS_RENAMED` (value may carry `#section`) so its URL keeps working.
4. **Place it.** A doc in a new place, or one that should be a key doc, goes in `DOCS_SECTIONS` in the same commit — don't leave it to land by folder default by accident.
5. **Pills follow the docs style guide.** Any doc that rates something (met, needs a decision, done) uses a `.status` pill with a label, colour and section from `app/docs/shared/guidance/docs-style-guide.md`, and never invents one: a new status goes in the guide first. Copies of the service's own statuses keep their GOV.UK tag.
6. **Date and describe it.** Every HTML doc carries `<meta name="artifact-date">` (bump it on a real change) and a `<meta name="description">` saying the question it answers. The order within a section reads the date, not file time.

**Deleting a doc.** Delete it, then `grep -rn` its slug and fix every link: point it at what replaced it, or remove the link and keep the text. A generated doc changes through its model and generator, never by hand.

### When to write a rich HTML artefact

For a deliverable that benefits from layout — an implementation plan, journey/flow map, design-option comparison, prototype audit, QA/test report — write a **self-contained HTML artefact**. Per Anthropic's *"the unreasonable effectiveness of HTML"*: laid-out HTML makes intentions visible (tables, status colours, decision callouts) so the user can see what's about to be built before any code is written.

1. Check rule 1 above first — is there a running doc to add to? If not, copy `app/docs/_template.html` into the right `app/docs/<topic>/<type>/` folder with a descriptive name (e.g. `app/docs/certificates-of-compliance/design-options/allocation-reassign.html`).
2. Fill the head tags — `<title>`, `<meta name="description">`, `<meta name="artifact-type">`, `<meta name="artifact-date">` (today, `YYYY-MM-DD`).
3. Use the built-in callouts (`callout--decision`, `callout--warn`, `callout--good`, `callout--bad`) to make decisions, open questions, and risks explicit.
4. Keep it **self-contained** — inline CSS, no external deps. Images go in `app/assets/images/docs/<slug>/` and are referenced by URL, never inlined as base64: an inlined screenshot set makes a 30 MB doc and adds it to git history on every regeneration.

### Design options docs — house style

Design options docs (`app/docs/<topic>/design-options/`) are **visual / UX / UI only**. They exist for a designer or stakeholder to compare options at a glance, so keep them lightweight and skimmable.

- **Contents on the left, always:** keep `_template.html`'s layout — the `moj-side-navigation` Contents list in a one-quarter column, one link per `<h2>` section, with each option or approach `<h3>` as a `moj-side-navigation__item--sub` link under its section, the doc in three-quarters. Never drop it for a full-width column.
- **Shared styles, never per doc:** section breaks (grey keyline above each top-level `<section>` or markdown `##`), screenshots (`<figure class="shot">` with an `<img>` and `<figcaption>`, on a light grey panel), comparison tables (`.compare`) and option cards (`.option-card`, `--recommended`) are styled in `app/assets/sass/_docs.scss`. Use the markup; don't add `.shot`, `.option-card` or section spacing rules to a doc's `<style>`.
- **One card per option:** a visual mockup (inline GOV.UK-style HTML, or a screenshot), a one-line description, a short one-line "watch out" takeaway, and a status tag (`Live` / kept for comparison / rejected). Tag the live or chosen option.
- **No code or technical detail.** No file paths, route names, variable or field names, component class names, data/route rationale, or long justification. Describe the design, not the implementation.
- **Lightweight — don't over-rationalise.** A sentence or two per option, not paragraphs. Cut anything that reads as internal reasoning.
- **Plain GOV.UK content style** — sentence case, short active sentences, plain words. Run the `content-designer` agent over the prose and show its findings to the user; apply only what they confirm.
- **One running record per design area** — add each new option to the same doc rather than starting a new one, so it stays the single history of what's been tried.
- Mockup numbers and content are illustrative; say so once.

### When to write markdown instead

Reference material, requirements, research notes, guidance — anything that's mostly prose and worth editing later — write as `.md` in the matching `app/docs/<topic>/<type>/` folder.

**Stays Markdown outside the library, deliberately:** `CLAUDE.md` (loaded every turn), `CLAUDE-REFERENCE.md`, `CLAUDE-AGENTS.md` and `briefs/*.md` (one working brief per larger piece of work).

**Don't make a deliverable for** short answers, quick edits, or direct questions — those stay as plain chat.

**Tell the user the URL** when you produce one, e.g. "Plan ready at `localhost:3000/docs/certificates-of-compliance/design-options/allocation-reassign`."

### Library rules (moved from CLAUDE.md)

The library at `/docs` is called **"Notes and thinking"** — a place to write ideas, concepts and analysis down and make sense of them, not finalised polished documentation. Nothing in it is signed off or approved by the team, and the index says so.

- All docs + artefacts live under `app/docs/<topic>/<type>/` in the folders that already exist — no new topic or type folder without asking. Markdown is rendered via `marked`; self-contained `.html` artefacts are served raw. See `CLAUDE-AGENTS.md` "Notes and thinking library".
- Served at `/docs/<topic>/<type>/<file>` (no extension). Inter-doc links should use this full path. Legacy `/artifacts` and flat `/docs/<file>` URLs 301-redirect into the tree.
- **Keep it small.** One map, `DOCS_SECTIONS` in `app/routes.js`, places every doc in one of ten sections. Update a running doc before creating one; delete what a new doc supersedes in the same commit (merged names go in `DOCS_RENAMED`); give every doc an `artifact-date` and a description. Full rules in `CLAUDE-AGENTS.md` "Notes and thinking library".
- **Docs are for people, not for Claude.** Never read a library `.html` doc to get its facts. Read the file it is made from: the JSON model, Markdown, data or script (for example `app/docs/caseworking/flows/_models.json` for the journey maps, `scripts/generate-pain-points.js` for the pain points log, the catalogue JSON for scenarios and gaps). A doc with no source: `grep` it for the lines you need, never read it whole. To edit a doc, read only the part you change. Why: markup is about 73% of the library's HTML (measured 12 Dec 2026), so reading a whole doc costs 3 to 4 times the tokens of its words, and up to 30 times for a generated diagram.
- **Always include inline source links** — link each insight or claim to where it specifically came from (exact file-spec section, research deck + observation number, or guidance page), not just a general "Sources" list. In provenance columns, distinguish grounded (file spec / GOV.UK guidance / research) from inferred, and flag inferences explicitly. Verify primary sources rather than assuming.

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
| `persona-journey-tracer` | After modifying anything that branches on `currentUser`, `req.session.data['v2-team']`, `req.session.data['v2-role']`, `assignedTo`, or files under `app/lib/allocation.js`, `app/lib/rbac.js`, `app/routes/v3/allocation.js`, `app/lib/v4/` or `app/routes/v4/` | sonnet | sequential |

### Build-on-request agents (spawn on intent, not on file changes)

- **`business-analyst`** — at stage 2 (Scenarios) of every brief, and when the user asks what could go wrong or what the edge cases are. Lists the scenarios, gotchas and questions, led by what changes while a regulator holds the case, so they are found before the build, not in ready-for-build. If the change is unclear it returns only clarifying questions: ask the user them and run it again with the answers (sonnet, sequential, read only).
- **`feature-breakdown`** — at stage 3 (Approach) of every brief, at the start of a piece of work, and when the user asks to break a workflow, page or change into its features ("break this down", "what do we need to build", "stack rank", "building blocks"). Works at micro level (a feature on an existing page) or macro level (journey, then pages, then building blocks, then features). It classes each feature as Reuse as is, Extend existing or New, citing `file:line` or the macro. It ranks them in dependency order, with no estimates, and draws a Mermaid diagram of the user's journey for stakeholders: areas of the task stacked top to bottom, each holding what the user does there as cards marked new, changed or no change for them, with the components each card uses, in the style of the capability maps. The table and diagram go to the caller for the brief's section 3 (Approach) or chat. If the request is unclear it returns clarifying questions plus the rows that hold either way (sonnet, sequential, read only).
- **`archiver`** — when the user wants to retire a page or experiment (sonnet, sequential).
- **`tech-architect`** — when restructuring code or auditing data models (sequential).

### Final sweep (after a feature is complete — not after every small change)

- **`qa-reviewer`** — after completing a set of feature implementations (sonnet, sequential). Walks each requirement, tests edge cases, checks cross-feature integration. Reports PASS/FAIL/WARNING with `file:line` references and fixes bugs found.
- **`doc-reviewer`** — after `qa-reviewer` passes (sonnet, sequential). Reads project docs (CLAUDE.md, CLAUDE-REFERENCE.md, CLAUDE-AGENTS.md, memory files) and updates any sections that no longer match the implementation.

### Pre-stakeholder design review (multi-agent, on request)

When the user asks for a design approach to be reviewed **before a stakeholder review** (e.g. "use a team of agents to review this before stakeholder review"), run a focused panel of specialists **in parallel** over the same target, then synthesise one prioritised readout. Don't run them sequentially, and don't dump the raw reports — filter false positives and relay the conclusion.

Default panel (adjust to the change under review):

| Agent | Lens |
|---|---|
| `design-reviewer` | GOV.UK Design System + project conventions. |
| `front-end-engineer` | Accessibility (WCAG 2.2 AA) + front-end correctness. |
| `persona-journey-tracer` | Trace the signed-in persona step-by-step; confirm it's coherent and demo-ready. |
| `content-designer` | Final copy pass. |

Synthesise into: a **verdict** (demo-ready?), the **strategic decisions for the room**, **fix-before-demo** items, and a short **"things I'm not worried about"** list so the user sees what you triaged out (review agents do produce false positives and occasionally form-breaking fix suggestions — verify findings against the code before relaying them). Then offer to apply the small fixes and to capture the strategic decisions as a one-page artefact.

### Trigger rule

If the user's prompt or your own changes match any trigger above, spawn the agent **without asking permission**. Only skip if the same agent ran successfully on the same file set earlier in the conversation.

### Where agents fit in the stages

The stages are in CLAUDE.md, "How we work: stages". Agents slot in:

2. **Scenarios** — `business-analyst` lists the scenarios, gotchas and questions.
3. **Approach** — `feature-breakdown` lists the features and building blocks, marks each reused, extended or new, and ranks them in dependency order.
4. **Content** — `content-designer` checks the brief's Content table for consistency; findings go to the user.
7. **Verify** — the post-change reviewers above, then `qa-reviewer` walks the brief's scenarios, then `doc-reviewer`.

Once a feature is in the prototype and before engineers build it, the `refine-a-feature` skill prepares the refinement or three amigos session. Its decisions feed the next brief.

### Feature assessments

One place says where each feature is up to: `/assessments` (index) and `/assessments/<feature>`, worked out on each request by `app/utils/find-assessments.js` from the registry `app/docs/_assessments.json` and git. Brief: `briefs/2026-11-18-feature-assessments.md`.

**Run an assessment** ("assess <feature>", "get it ready for build"): the `assess` skill (repo-only). It runs only what is missing or changed, in order: `refine-a-feature` (register) → `model-data-states` (where status rules matter) → `ready-for-build` (scenarios) → `accessibility-review`, then works through what is left with the picker. Each skill still runs on its own (user, 19 Nov 2026).

Each feature page is one table, **What needs looking at** (user, 19 Nov 2026): every item from every source page, sorted **To resolve** (blocking items, re-checks with what to re-run and the commits, checks never run) → **Not blocking** (medium and low gaps, Design exploration, Future release) → **Good to know** (what passes, as a count under the child's own pill, linking to the child, which holds the list). Columns: Priority · Item (ID link, title, Decide) · Status (the child's own pill) · Assessment (source page) · Section. Pills are the docs `.status` pills, with label, colour and section set by the **docs style guide**, `app/docs/shared/guidance/docs-style-guide.md` (`/docs/shared/guidance/docs-style-guide`). `PILLS` in `find-assessments.js` must equal it, and a test checks that. Severity is a text column. Both tables sort (MoJ sortable table). On `/docs`, each assessment child says "Assessment for <feature>". It answers two questions from its children. The children are existing docs; the registry only lists them.

| Lens | Child type | What it compares | Produced by | Open count read from |
|---|---|---|---|---|
| Doing the right thing | `register` | Agreed requirements, user needs, pain points, the live service and its code, the earlier design | `refine-a-feature` → `scripts/build-side-by-side.js` | Findings to resolve (gap, change, question, dropped, unresolved). Design exploration and Future release are listed as Not blocking |
| Doing the right thing | `requirements` | Status of an agreed requirements set | hand, by the run that checks it | The child's `items` in the registry |
| Built the right way | `scenarios` | Every scenario, broken flow, error and empty state and persona view: **the bug register** | `ready-for-build` → `build-scenarios-doc.js` | High-severity gaps only |
| Built the right way | `accessibility` | WCAG 2.2 AA | `accessibility-review` | The child's `items` in the registry (each Fail — A or AA) |
| Built the right way | `states` (optional) | Data against the state rules | `model-data-states` | Not counted yet; used for staleness |

**One page per feature for findings and scenarios (user, 20 Nov 2026: "lets make sure for future we arent making duplicates of docs doing the same thing").** Before adding to any doc, find the one that already covers that feature and question, and put it there. A feature's findings register and its scenarios and gaps are one generated page: the register model names the catalogue (`scenarios`) and the page (`out`), and `node scripts/build-side-by-side.js <register model>` writes it. A Met finding that a scenario proves is removed, and the scenario carries it (`proves`, `raisedBy`). After a scenarios run on such a feature, rebuild with that command, not the plugin's builder: `npm test` fails if the page lost its findings. v4 CSoC is the first (`briefs/2026-11-20-one-assessment-doc-v4-csoc.md`); the other features move one at a time.

**Rules (user, 18 Nov 2026):**
- A lens with no child is Not assessed. Built the right way needs scenarios **and** accessibility.
- Only high-severity scenario gaps block.
- Any commit to the feature's `paths` since a child's `assessed.sha` shows "Changed since <date>" and blocks Ready. A rebuild or wording change never updates `assessed`: only an assessment run does, setting `date` and the short sha of HEAD.
- Ready for build only when both lenses are Clear.

**Working with it:**
- **Working through a feature's To do** ("go through v4 allocation", "resolve what needs looking at"): take the To resolve rows in the page's order, one at a time, with the four-option picker from memory `feedback-analysis-doc-triage` (agree, fix now · challenge or void · open question · future release). Record each decision in the item's own doc, never on the page:
  - register finding → its `resolution` in the JSON, then rebuild
  - scenario gap → re-test, then `pass` with `resolvedGap`/`fixed`, or `notAGap`
  - requirements or accessibility item → the doc itself, then remove the item from the child's `items` in the registry
  - Re-check → re-run that child's assessment, then set its `assessed`

  Reload `/assessments/<feature>` after each so the list stays the source of truth.
- Hand-written children (requirements, accessibility) list their open items in the registry as `items` (`id`, `title`, optional `detail`, `decide`, `anchor`, and `pill` with the doc's own tag label and colour) and what passes as `passes` (`label`, `colour`, `count`), quoted word for word from the doc by the run that assessed them. Generated children are read from their JSON.
- Asked to audit, check gaps, run scenarios or check accessibility: find the feature in the registry, update its child of that type, set `assessed`, and say what the page now shows. A new child only where the feature has none of that type. A new feature entry only for work going to build.
- **Check the regulators' own spreadsheets first** (user, 19 Nov 2026). Before any assessment or analysis, look in `app/assets/spreadsheets/Grey IT spreadsheets/` and `Compliance checklists/` for one that covers the same process, read every tab, and use it as evidence of today's workflow and of gaps. Cite the file and tab; keep its status words. None for this process → ask the user once whether they can add one. Agents cannot open an `.xlsx`, so pass them a tab summary.
- QA, route and persona findings that are real bugs: offer to add them as `gap` scenarios to the feature's scenarios child. Otherwise they stay in chat.
- Build guides, refinement packs, flows, sitemaps and source docs are **evidence**: listed on the feature page, never carrying their own build verdict.
- `npm test` checks the registry is valid and every listed file exists. It never fails because a feature lacks a child.
- On Heroku there is no git, so the page says it can't check for changes.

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
- VERSION.md is technical reference only (folder structure, routes, data deps) — design history is recorded via change records (see the Recording changes section below and `/changes`).

---

## Design history

Design history is recorded via change records — see the Recording changes section below and `/changes`.

---

## Sharing design changes

Commit directly to main — no feature branches or PRs (parallel sessions share one working tree). To share a change, `npm run screenshot-page <page-url>` and attach the PNG, or offer a change record (`record-a-change`).
---

## Design exploration variants

Use `--variant-name` suffix on filenames (e.g. `organisation--tabbed.njk`). See `CLAUDE-REFERENCE.md` for the full variant guide including comment-block format, route handler patterns, and shared includes.

- **Create variants** for fundamentally different layouts (tabs vs sidebar vs accordion).
- **Iterate in place** for refining content/spacing within an established layout.
- **Keep variants** as evidence of design exploration for GDS assessments.
- **Never copy a macro or include** for a page variant — extend it with a param, slot or `params.variant` (CLAUDE.md "Workflow and agents").

---

## Key principles

- **CLAUDE.md** holds only the rules; detail lives in the two reference files.
- **CLAUDE-REFERENCE.md** holds the patterns, components, schemas, and detailed worked examples.
- **CLAUDE-AGENTS.md** (this file) holds the process — agents, workflow, captures.
- **Briefs** (`briefs/`) hold the goal, evidence, scenarios, wording and plan for each larger piece of work — see "How we work: stages" in CLAUDE.md.
- **Memory files** (`.claude/projects/*/memory/MEMORY.md`) persist lessons learned, gotchas, and quick-reference notes across sessions.
- After any implementation + QA cycle, run the documentation review pass to keep all three in sync.

---

## Recording changes (moved from CLAUDE.md)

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

## File operations (moved from CLAUDE.md)

When restructuring or moving files, update ALL references: routes, templates, index pages, links, and documentation (especially `CLAUDE-REFERENCE.md`). Verify with grep after moving.

When starting agent-heavy work, use a sub-agent to audit all route files for broken references after the restructuring. The agent should ONLY read and report — do not edit any files.
