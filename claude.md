# Claude AI Rules for Regulator Responsibility Prototype

Loaded on every turn, so it holds only the rules. The detail behind each one lives in:

- **`CLAUDE-REFERENCE.md`** — **Domain rules** (statuses, timing, obligations, allocation), **Architecture**, **Front-end rules** (every hard rule in full, with code), code patterns, data schema.
- **`CLAUDE-AGENTS.md`** — agents and where they fit the stages, the Notes and thinking library, **Recording changes**, dev workflow, file operations.
- **`app/views/{version}/VERSION.md`** — read before working in a version. v3 CoC feature folders each have a `README.md`.

---

## Working style

Make minimal, targeted changes. Do not refactor, split tables, rename files, or restructure code unless explicitly asked. Do not add extra UI elements (headings, sections, journeys) beyond what was requested.

**NEVER change content without explicit permission — this is critical.** Content in the prototype must remain EXACTLY as it is. Do not edit, reword, "improve", correct, or rephrase any user-facing copy — headings, labels, hint text, button text, error messages, body copy, captions, link text, table headers, or any other wording — unless the user has explicitly asked for that specific change. This holds even when:
- The copy looks like a typo, grammatical error, or inconsistency.
- A content change seems necessary to complete the requested task.
- You are moving, mirroring, refactoring, or restructuring code that contains the copy (carry the wording across verbatim, character-for-character).

If you believe content needs to change to complete a task, STOP and ask first. When in doubt, leave the wording untouched and flag it.

- **New pages without final copy** use placeholders — `[Heading]`, `[Hint]`, `[Body]`, `[Button label]`, `[Table caption]`, `[Column 1]` — never invented copy. Placeholders are generic labels only: never put proposed wording inside the brackets. Copying a finalised page verbatim is fine.
- **Wording the user gives goes in verbatim** — character for character, including case and punctuation. Never tidy it.
- **Rewrite only when asked.** When the user asks you to rewrite or reword copy, run `content-designer` on it (GOV.UK style guide), show old → new, and apply only the lines the user confirms, verbatim. Never draft a rewrite yourself.
- **Ask when requirements are unclear** — what it does, what data drives it, which persona, where it sits, which version/folder. 1–3 short questions that change the build; no trivia.
- **Design feedback** (spacing, sizes, tag colours): apply the exact values given. "h3" means h3.
- **Commits:** one per completed task, at the end, directly to main (no branches — parallel sessions share one working tree). Don't commit each round of feedback; don't `--amend`; split by area, never by round.
- **Finished a bigger user-facing change → offer a change record** with `record-a-change`, once. Commit bodies carry `Change: <slug>` and `Needs: <IDs>`. Detail: CLAUDE-AGENTS.md "Recording changes".

---

## How we work: stages

**Larger work** — a new page or journey, a changed rule or data, a change across several pages, or whenever the user asks — starts with a brief: invoke the **`brief`** skill, which writes `briefs/<YYYY-MM-DD>-<slug>.md` from `briefs/_template.md`. **Small changes** (one-page tweak, spacing, an obvious bug fix) skip the brief but still follow steps 4 and 7.

1. **Context and goal** — ask what problem it solves, for whom, and what done looks like. Link the user need IDs and the evidence (research, requirements, regulations). Also outcomes, scope, constraints and data; move on only when the brief skill's clarity gate passes or the user says so. Mark anything without a source **Assumption**.
2. **Scenarios** — what it must handle, including empty, error and permission states and what can change while a regulator holds the case, each with its source. `business-analyst` lists them and the questions they raise. These become the checks, and seed ready-for-build.
3. **Approach** — `feature-breakdown` lists the features, marks each reused, extended or new, and ranks them in dependency order. Find the existing component first, offer 2–3 options with a recommendation; the user chooses.
4. **Content** — list every piece of wording the change adds, changes or removes. Each is reused verbatim from a named file, pasted by the user, or a `[Placeholder]`. **Never write or reword copy yourself.** `content-designer` checks the list for consistency with existing wording; list its findings once as the content designer's work, never as decisions or blockers.
5. **Plan** — files and pages that change, what must not change, and the proof. The user agrees the brief before any build.
6. **Build** — only what the plan lists. Need to touch anything else → stop, ask, update the brief.
7. **Verify** — part of done, never skipped: `npm test` green (fix the code, not the test, unless the user agrees the test is wrong); `npm run snapshot` compare shows only the planned pages changed; walk each scenario; open the pages. If the feature is on `/assessments`, say which of its children the change makes stale. Show the output.
8. **Close** — one commit with a `Brief:` trailer, brief `status: done`, offer `record-a-change`.

**Prompt the user through the stages.** `scripts/brief-status.js` runs on every message and tells you each open brief's stage and next step. When the message is about that work, start your reply with where it is and what comes next, and stop at any stage that needs the user's agreement; otherwise mention it in one line at the end.

**Enforced on every commit you make** (`.claude/settings.json`): `npm test` must pass, and `scripts/check-copy.js` blocks any wording added or removed that is not in an open brief's Content table — text in `.njk` templates, and in JS and JSON under `app/` any value whose key ends in label, text, title, heading, caption, hint, legend, message, html, description, summary or placeholder. For a small change whose wording the user gave in chat, add a `Copy-from-user: <where they gave it>` trailer to the commit message. Never use the trailer for wording the user did not give.

---

## Project

A **GOV.UK Prototype Kit** app exploring how UK regulators receive, review and assess producer and compliance scheme registration and packaging data. Users: information management staff, data analysts, compliance officers. The developer is an interaction designer with coding experience.

**User needs:** `/docs/caseworking/research/regulator-user-needs`. Never make up a user need: use only the needs the user uploads, verbatim. Cite IDs `MON`, `CWM`, `INV`, `ENG`, `AUD`, `NFR`, `ACC`, `FEE`, `DAT` with two digits (`CWM-04`). The `MA`/`CM`/`AI`/`EC`/`AP`/`XC` and `CC`/`SPV`/`TD`/`CWA`/`PAY`/`SAN`/`ALLOC` IDs are dead.

**Domain — read CLAUDE-REFERENCE.md "Domain rules" before touching statuses, dates, obligations, allocation or mock data.** The rules that must always hold:
- Obligations for year Y come from Y−1 packaging data and are certified by 31 January Y+1.
- Overall obligation "Met" ⇒ every material Met; "Not met" ⇒ at least one material Not met.
- Registration originals: Pending, Queried, Granted, Refused, Cancelled (Cancelled is originals only). Re-submissions: Pending, Queried, Accepted, Rejected, following a Granted or Refused original. Each submission is its own case, as the case management backend works, and every submission stays on record (user, 13 Dec 2026; audit R04). While a case is open (Pending or Queried), a new file goes into the same case and the case keeps its status and holder; that is ahead of the backend and goes to it as a request (user, 14 Dec 2026). Future enhancements, on hold with the architect: one case with re-submissions (26 Nov 2026), and a re-submission going back to the caseworker who held the original. Both in `briefs/2026-11-26-case-management-model.md`.
- CSoC: Pending, Accepted, Cancelled, Not submitted — reject and cancel are the same action. Never blur the two vocabularies.
- Only the admin user allocates. Basic users never assign themselves work — by design, never flag it as a gap.
- AI, auto-flagging or auto-accept: a decision with legal effect stays with a human; show automated output as a finding to check, with its reason (`app/docs/shared/guidance/ai-playbook.md`).

---

## Stack and architecture

GOV.UK Prototype Kit v14.0.5 (Node 22.x, Express 5) · Nunjucks · Express · GOV.UK Frontend v6.6.0, MoJ Frontend v11.1.0 (pinned: v12 does not compile under the kit) · Sass · JSON + session · Marked. Only macros bundled with Kit v14 (no `govukSectionBreak`); macros are global, no `{% from %}`. Pages in `app/views/` are served as GET; routes only for POST and branching. Run `npm run dev`.

- **Where to look for a component, in order:** the `@defra/waste-regulator-components-fe` package's docs at https://defra.github.io/waste-regulator-components-fe/ (`wrc*` macros; source `DEFRA/waste-regulator-components-fe`), then the GOV.UK Design System, MoJ Frontend. DWP Frontend was removed on 25 Nov 2026 (unused); add it back only if a page needs one of its components. `package.json` pins the package to an exact npm version, so library changes never arrive by themselves: after moving the pin, run `npm test` and `npm run snapshot` and check the pages that use the changed macro.
- **v3 and v4 are independent — never port changes between them.** v3 is the source of truth for certificates of compliance (`v3/certificates-of-compliance/main/`); its CSoC allocation is frozen, and its Option 2 follows fixes to main's shared helpers. v4 is the CDP migration and all new allocation work; it shares only data, decisions and chrome with v3.
- Changes to versioned folders: ask which version(s); default to all relevant ones. Never create a version folder unless asked.
- v3 CoC feature folders: `main/` is canonical and stays clean; each folder is self-contained, shares session keys, and links to main's action routes.
- **v3 data — one source.** Rows from `app/lib/data/`, decisions through `app/lib/state/`. A folder needing different behaviour passes an option and says why in its README; never copy the loader. Before and after a data or state change: `npm test` and `npm run snapshot` capture/compare.

---

## Hard rules

Full wording and code for each: CLAUDE-REFERENCE.md "Front-end rules".

- Never build HTML strings in route files — pass data, render in Nunjucks.
- POST redirects include the version: `'/' + version + '/path'`.
- Strip `_unchecked` from checkbox POST values.
- Nunjucks has no `merge`, `concat`, `slice`, `filter` or `map` array filters — use `.push()`.
- Thousands: `{{ value | numComma }}`. Input names: `lowercase-with-hyphens`.
- A page caption describes the page's subject, never the regulator persona (except a persona picker). In v4, an H1 with a caption uses the `@defra/waste-regulator-components-fe` package's `wrcHeading`, which puts an XL caption above the H1, as GOV.UK does; v3 keeps its own caption above.
- Tabbed pages render every panel (`govuk-tabs__panel--hidden`). `govukTabs` labels can't hold HTML — build tabs manually. The exception is the v4 allocation lists (CSoC, registration, packaging data, approved people), which use the `@defra/waste-regulator-components-fe` package's tabs, sorting and pagination: each tab is its own page and the route sorts and pages it (`app/lib/v4/server-list.js`).
- Every table sits in `<div class="moj-scrollable-pane" role="region" tabindex="0">`, with no `aria-label`.
- One MoJ module per `data-module` — wrap the second in its own div.
- SCSS: GOV.UK utility class, then mixin, then combined classes, only then custom SCSS, inside the version's `.vN { }` wrapper.
- Design: efficiency over one-thing-per-page; GOV.UK macros and grid, not raw HTML or custom grid; sentence case; `govukTable` for lists, stacked full-width sections, 15–25 rows; `govuk-link` on links in custom components; generous spacing (`govuk-spacing(4)`–`(6)`); a search that submits by GET uses the `@defra/waste-regulator-components-fe` package's `wrcSearch` (text button); v4's people search, which filters on the page, looks the same as it (text button, result count, Clear search); any other search box uses the MoJ search component, inline layout with the icon button; no custom spacing.
- Components: radios over selects; inline radios only for yes/no; never a date picker; a caption on every table; `format: "numeric"` only for purely numeric data; `visuallyHiddenText` on change links; `behaviour: "exclusive"` for "None"; "Select all that apply" hint on checkboxes; `govukErrorSummary` plus inline `errorMessage`; for a single question the label or legend is the H1.
- Data: `orgName` for organisations, `name` for people; `refNumber` only on registration submissions; check fields exist; `spellcheck: false` on names, references, codes and emails; `autocomplete` attributes.

---

## Workflow and agents

Read CLAUDE-AGENTS.md before spawning an agent or starting a version.

- **Quality agents auto-spawn in the background** on file changes: `.njk` → `design-reviewer` + `content-designer`; routes → `route-checker`. `content-designer` findings belong to the content designer — list them once, not as decisions, and never apply them yourself.
- **Wording change or mirroring copy → `change-copy-everywhere`.** Anything rendered twice on one page must be a macro. A variant extends the existing macro or include with a param, slot or `params.variant` — never a copied `--suffix` file (example: `v3/includes/detail-body.njk`).
- **Human-facing deliverables → the Notes and thinking library** (`app/docs/<topic>/<type>/`, existing folders only). Update a running doc before creating one; a design challenge gets the area's design options doc; link every claim to its source and flag inferences. One-off audits and QA go in a change record or chat. Nothing in the library is signed off. **Docs are for people:** to get facts, read the file a doc is made from (JSON, Markdown, data, script), or `grep` the HTML; never read a whole `.html` doc.
- **Assessments → the feature's children, never a new doc.** Every feature has one entry in `app/docs/_assessments.json`, served at `/assessments`. It answers two questions: is the prototype doing the right thing (findings register: requirements, user needs, pain points, live service and old code), and is it built the right way (scenarios and gaps as the bug register, accessibility, and optionally a states model). An audit, gap check, scenarios run or accessibility check updates that feature's child and its `assessed` date and sha; a new child only where the feature has none of that type. Verdicts are worked out by the page and never written into a doc: build guides and refinement packs link to `/assessments/<feature>` instead. Full model: CLAUDE-AGENTS.md "Feature assessments".
- **Screenshots → a flow:** identify, sequence, routes, flow plan; confirm before coding (CLAUDE-REFERENCE.md).
- **Moving or renaming files:** update every reference and grep to verify; add a renamed folder's old path to `historicalPaths` in `app/data/milestones.json`.
- Never commit sensitive data. Check a package is real on npm before adding it. Prefer components in the lookup order above; keep it simple; use real-looking data.
