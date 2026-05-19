# Claude AI Agents, Workflow, and Capture Reference

Process-side detail extracted from CLAUDE.md so the main rules file stays light. Read this when you're about to spawn an agent, start a new version, capture a snapshot, or open a PR.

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
| `cross-folder-consistency-checker` | After modifying any `.njk` in `app/views/v3/certificates-of-compliance/mvp/`, or when the user says "mirror to", "apply across folders", "align with mvp" | haiku | background |
| `persona-journey-tracer` | After modifying anything that branches on `currentUser`, `req.session.data['v2-team']`, `req.session.data['v2-role']`, `assignedTo`, or files under `app/lib/allocation.js`, `app/lib/rbac.js`, or `app/routes/v3/allocation.js` | sonnet | sequential |

### Build-on-request agents (spawn on intent, not on file changes)

- **`mock-data-builder`** — when the user asks to "add test data", "create scenarios", "generate certificates", "seed allocations", "add a producer who…", "add a CoC that…", or to extend `app/data/*.json` with new records (sonnet, sequential).
- **`design-explorer`** — when the user asks for design options, variants, or alternatives before committing (sonnet, sequential).
- **`business-analyst`** / **`context-police`** — before starting any new feature or significant change when the request is vague (sonnet, sequential).

### Final sweep (after a feature is complete — not after every small change)

- **`qa-reviewer`** — after completing a set of feature implementations (sonnet, sequential). Walks each requirement, tests edge cases, checks cross-feature integration. Reports PASS/FAIL/WARNING with `file:line` references and fixes bugs found.
- **`doc-reviewer`** — after `qa-reviewer` passes (sonnet, sequential). Reads project docs (CLAUDE.md, CLAUDE-REFERENCE.md, CLAUDE-AGENTS.md, REQUIREMENTS.md, memory files) and updates any sections that no longer match the implementation.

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

Example: `node scripts/snapshot-page.js /v3/certificates-of-compliance/mvp/certificates 2026-04-23`.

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

Reference manifest: `app/views/v3/certificates-of-compliance/mvp/.snapshot.json`.

`find-variants.js` walks ancestor folders looking for `snapshots/` directories, so a single bundle at the feature root surfaces for every page it captures — including pages nested in sub-folders like `caseworker/` or `team-lead/`.

### Snapshot gotchas

- **Conditional sections** — `{% if %}` branches not taken at capture time are absent from the snapshot forever. Pick a record (e.g. an orgId) whose state exercises the sections you want preserved.
- **Tabs** — see CLAUDE.md "Tabbed list pages — render every panel". `snapshot-page.js` enforces it.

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
