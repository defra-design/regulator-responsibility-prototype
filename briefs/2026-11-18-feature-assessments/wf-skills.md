# Inventory of assessment processes (read only, 17 Nov 2026)

Repo: /Users/alexcolbeck/Github/regulator-responsibility-prototype. There is no `.claude/workflows/` folder, so the repo has no saved workflows. `.claude/skills/_shared/` holds only `doc-export-client.js`, a helper with no process of its own.

## A. Processes

Lens: **RT** = right thing (checks against requirements, needs, pain points, live service, law). **RW** = right way (bugs, flows, states, accessibility, design system, content).

| Name | What it assesses or produces | Lens | Data sets compared | Output written to | Brief stage | Trigger |
|---|---|---|---|---|---|---|
| **brief** (skill) | Plan for one piece of work: goal, evidence, scenarios, approach, content, plan, verification | Both, at planning level | User needs log, research, guidance, memory, scenarios catalogue, states model | `briefs/<YYYY-MM-DD>-<slug>.md` (20 files today). Status goes draft → agreed → building → done | 1–8 (it runs the stages) | "/brief", "plan this", larger work |
| **brief-status.js** (UserPromptSubmit hook) | Stage and next step for each open brief | Neither (tracking) | Briefs against `_template.md` | stdout into context on every prompt | All | Every prompt |
| **check-copy.js** (PreToolUse hook) | Wording added or removed against the open briefs' Content tables | RW (content) | `.njk` and `app/` JS/JSON copy against the briefs | Blocks the commit | 4 and 7 | `git commit` |
| **npm test** (PreToolUse hook) | Test suite | RW | Code against tests | Blocks the commit | 7 | `git commit` |
| **business-analyst** (agent, read only) | Scenarios, gotchas, in-flight changes, questions | RT, shift left | Code, README/VERSION, `app/docs/*/audits/_*-scenarios.json`, `app/docs/*/reference/*-states.model.json`, user needs, RPD pain points, PEPR guidance and regulations, `*-refinement.md` | Returned to the caller, then into the brief's Scenarios table. It "seeds the ready-for-build catalogue" | 2 | Every brief, "what could go wrong" |
| **content-designer** (agent) | GOV.UK style and consistency of copy and doc prose | RW (content) | Templates and docs against the GOV.UK, pEPR and Defra style guides | Returned to the caller; the user decides | 4, 7, docs | Any `.njk` or `app/docs` prose change (auto) |
| **design-reviewer** (agent) | GOV.UK Design System and project conventions, plus how automated output is shown | RW | Templates against GDS and CLAUDE rules | Returned | 7 | Any `.njk` change (auto) |
| **route-checker** (agent) | Express session, POST and redirect patterns | RW (bugs) | Route files | Returned | 7 | Route change (auto) |
| **data-auditor** (agent) | JSON consistency | RW (data) | `app/data/submissions.json`, `team-config.json`, `sla-config.json` (a stale list: v3 data now comes from `app/lib/data/`) | Returned | 7 | `app/data` JSON change (auto) |
| **persona-journey-tracer** (agent) | What each persona sees at each step | RW (logic) | Routes and templates against the intended persona view in VERSION.md | Returned | 7 | Changes to `currentUser`, rbac, allocation or v4 files (auto) |
| **qa-reviewer** (agent) | Walks each requirement, edge cases, cross-feature integration | Both | `app/docs/{topic}/requirements/` against the code | Returned (PASS/FAIL/WARNING, file:line); fixes once the user agrees | 7, final sweep | After a feature set; ready-for-build gate 3 |
| **front-end-engineer** (agent) | WCAG 2.2 AA, front-end correctness | RW (a11y) | Templates, Sass, JS | Returned | 6–7, pre-stakeholder panel | On request |
| **tech-architect** (agent) | Architecture, DRY, data model | RW (code) | Code | Returned | — | On request |
| **doc-reviewer** (agent) | Whether CLAUDE.md, REFERENCE, AGENTS, memory and requirements docs still match the code | Neither (doc sync) | Docs against the code | Edits the docs | After QA | After qa-reviewer |
| **archiver** (agent) | Retires pages | Neither | — | `app/views/{version}/archive/*.html` | — | On request |
| **Pre-stakeholder panel** (CLAUDE-AGENTS.md) | design-reviewer, front-end-engineer, persona-journey-tracer and content-designer in parallel, then one readout | RW | — | Chat. A one-page artefact is offered | Before a demo | "review before stakeholder review" |
| **model-data-states** (skill) | States, transitions and rules, each traced to a source, then the data checked against them | Both (rules against law, data against rules) | Legislation in `app/docs/shared/guidance/`, docs, decisions, the mock data | `app/docs/<topic>/reference/<area>-states.model.json` and `.html`, an adapter, and a built page (`/states/<area>` or `/docs/<topic>/reference/<area>-states`) | 1–2 and before build | "model the states" |
| **ready-for-build** (skill) | (1) Scenarios catalogue and gaps, tested in the running prototype. (2) Four gates: functionality, error and empty states, requirements and needs, a11y. (3) Fit with the live front-end repo. (4) Build guide | Both | Code, routes, memory, research, user needs, requirements docs, live FE repo (read only), plus results from qa-reviewer, accessibility-review, route-checker, design-reviewer, content-designer and persona-journey-tracer | `app/docs/<topic>/audits/_<feature>-scenarios.json` → `<area>-prototype-gaps[-x].html` (older ones `*-scenarios-and-gaps.html`); verdict in `doc.summary`; `app/docs/<topic>/requirements/<feature>-build-guide.html` (listed at `/build-guides`) | After build, at handover | "ready for build", "build guide" |
| **refine-a-feature** (skill) | (1) Audit of old against new → findings register. (2) Coverage of 10 areas → refinement pack, rules, questions, running order. (3) Decisions after the session | Both, mostly RT | Live service screens (capture-a-site), live service code, earlier design (v3 main), user needs, pain points, newest agreed requirements, decisions, plus the outputs of ready-for-build, model-data-states, accessibility-review and service-assessment-check | Register: `app/docs/<topic>/audits/_<slug>.json` → `scripts/build-side-by-side.js` → `.html`. Pack: `app/docs/<topic>/requirements/<feature>-refinement.md`. Baselines: `app/docs/<topic>/requirements/current-service-<feature>-requirements.html` and `live-regulator-service-requirements` | Before engineers (between 8 and the next brief) | "three amigos", "audit this feature", "compare old and new", "gap analysis" |
| **service-assessment-check** (skill) | 14 Service Standard points rated RAG | Both, at service level | Research, decisions, team answers, journeys, roles, AI playbook, plus ready-for-build and a11y results | `app/docs/<topic>/audits/<section>-service-standard-readiness.html` | Before a GDS panel | "Service Standard", "service assessment" |
| **accessibility-review** (skill) | axe-core plus manual WCAG 2.2 AA checks, **then fixes** | RW (a11y) | Running prototype, Nunjucks, Sass | `app/docs/<topic>/audits/<feature>-accessibility.html` | 7, ready-for-build gate 4 | "a11y", "WCAG check" |
| **capture-a-site** (skill) | Screenshots of the live service. Captures only, assesses nothing | Input to RT | Live service | `~/capture-a-site/<host>-screens/<NN-journey>/...png` (outside the repo) | Input to refine | "screenshot the live service" |
| **sitemap-diagram** (skill) | Every page and link, optionally beside the live service's screens | Evidence for both | Prototype against the live service | `app/assets/flows/<slug>.sitemap.json` → `app/docs/<topic>/audits\|flows/*.html`; images in `app/assets/images/docs/<slug>/` | Evidence for refine | "make a sitemap" |
| **userflow-diagram** (skill) | One lane of screens per scenario | Evidence (RW) | Prototype | `app/docs/<topic>/flows/*.html` plus a `.flow.json` | Evidence for refine | "show the userflow" |
| **build-a-journey-map** (skill) | As-is swimlane with pain points and opportunities | RT (discovery) | Research and guidance | `app/docs/caseworking/flows/_models.json` → `<key>-journey-map.html` | Before 1 | "journey map" |
| **record-a-change** (skill) | Before and after of a finished change, for the BA | Neither (change log) | git before against after | `app/data/changes/<slug>.json`, `app/assets/images/changes/`, `/changes` | 8 | Offered at close |
| **confluence-snapshot** (skill) | Screenshot pack for sharing | Neither | — | `~/Downloads/<name>-<date>/` | — | "put in Confluence" |
| change-copy-everywhere, include-or-macro, start-a-prototype (skills) | Build helpers. change-copy-everywhere checks for copy drift | RW (incidental) | — | Edits the code | 6 | On request |

## B. Overlaps

1. **Gap and coverage analysis happens in three skills that each write their own doc.**
   - ready-for-build gate 3: "All linked requirements and user needs met", written to `*-prototype-gaps.html`.
   - refine-a-feature: "the user needs, pain points and agreed requirements, each checked against the proposal… one findings register", written to `audits/_<slug>.json`, plus the pack in `requirements/`.
   - service-assessment-check point 1/2: "Research, decisions, team answers, plus ready-for-build's results", written to `audits/<section>-service-standard-readiness.html`.

   Each one hands work to the next: refine "run[s] only the 'Scenarios and gaps' part of `ready-for-build`", and the assessment "reuses ready-for-build and accessibility-review results rather than testing again". But they produce **three separate verdict vocabularies**: Ready/Not ready with PASS/GAP/N/A, Met/Partly/Missing/Needs a decision, and Red/Amber/Green. No one doc rolls them up.

2. **Scenarios are produced in three places.** business-analyst says it finds "the scenarios that `ready-for-build` would otherwise find at the end… seeds the ready-for-build catalogue". The brief has a Scenarios table "S1…", and ready-for-build keeps a catalogue `<PREFIX>-S-001`. refine-a-feature also has its own "Unhappy paths" list. The IDs are different and nothing links them.

3. **States are modelled in two places.** model-data-states writes `*-states.model.json`. The ready-for-build catalogue has a `state-x-page` lens, and refine says "The scenarios and gaps page checks each state too, under 'Data states'".

4. **Requirements walk-throughs.** qa-reviewer "Verifies implemented features against requirements by walking through each requirement". This is the same job as ready-for-build gate 3, which spawns qa-reviewer, and as refine's audit. qa-reviewer's output goes only to chat.

5. **Accessibility is checked three ways.** accessibility-review (full, and it fixes), the front-end-engineer agent ("Accessibility first (WCAG 2.2 AA)") and design-reviewer (Critical "for genuine accessibility"). ready-for-build gate 4 and refine both defer to accessibility-review.

6. **Several reviewers are bundled in more than one place.** The pre-stakeholder panel, ready-for-build step 4 ("Spawn… `route-checker`, `design-reviewer`, `content-designer`, `qa-reviewer`… Here also `persona-journey-tracer`") and the post-change auto reviewers are the same agents in different bundles, and none of them persist their findings.

7. **The "audits" folder is a mix.** `app/docs/*/audits/` holds scenarios catalogues, prototype-gaps docs, a11y reports, Service Standard readiness, side-by-side registers and sitemaps. There are also docs no skill makes: `cdp-across-journeys/audits/error-states.html` and `live-service-v4-gap-analysis.html` ("Each live regulator service requirement checked against the v4 designs"), which overlaps refine's register. A banned `allocation-build-readiness-registration-packaging-approved-people.html` still sits beside its `allocation-prototype-gaps-…` successor, against ready-for-build: "Older separate `*-build-readiness.html` docs are archived… do not write new ones".

8. **Requirements docs are spread out.** They sit in `requirements/` as `*-requirements-log.html`, `current-service-*-requirements.html`, `live-regulator-service-requirements.html`, `*-refinement.md`, `*-build-guide.html` and `ITERATION_1_REQUIREMENTS.html`. Build guides and refinement packs share this folder with the source requirements.

## C. Gaps

- **No parent doc or roll-up per feature.** Nothing joins brief → scenarios → states model → gaps verdict → a11y → refinement register and pack → Service Standard → build guide → change record. `DOCS_SECTIONS` groups docs by topic, not by feature or assessment state. brief-status.js tracks only briefs, not assessments.
- **Pain points.** No skill runs a dedicated pain-points audit. They come in incidentally through business-analyst (search only), refine (one baseline row) and service-assessment-check. Memory says "consult [RPD pain points] for every v4 section", but no process enforces it.
- **Legislation.** model-data-states traces rules to legislation. Otherwise only business-analyst cites regulation numbers. No requirement-to-regulation check exists.
- **Old codebases and the live service.** Only refine-a-feature step 2 ("one agent per workflow reads the controllers…") and ready-for-build's live front-end conformance cover them. Neither can run on its own as "audit the live service code against the requirements". capture-a-site only captures. The existing live-service gap analysis and error-states docs were made outside any skill.
- **Bugs.** The `/bugs` page and `app/data/bugs/` exist ("Bugs raised from reviewing production against the prototype"), but the folder holds only a README. **No skill or agent writes bug records**, and route-checker, qa-reviewer and design-reviewer findings stay in chat. Prototype bugs found by refine go to "What the prototype needs to change" in the pack. There is no bug register for prototype bugs.
- **Error and empty states across a whole version.** Only ready-for-build gate 2 covers them, per feature. The cross-journey `error-states.html` has no owning skill.
- **Accessibility status over time.** Reports are per feature, with no index of which features have a current report. Refine notes "Accessibility report out of date: do not re-run it here".
- **Agent findings never persist.** design-reviewer, route-checker, data-auditor, persona-journey-tracer and qa-reviewer return to chat only, so "where assessments are up to" cannot be read back.
- **data-auditor targets stale files** (`submissions.json`, `team-config.json`, `sla-config.json`), not `app/lib/data/` and `app/lib/state/`, the v3 single source.
- **No one assessment for "is the prototype doing the right thing"** across requirements, needs, pain points and the live service. refine-a-feature comes closest, but it is framed as prep for a three amigos session.

## D. Existing rules on where docs go

From CLAUDE-AGENTS.md, "Notes and thinking library":
- "All of it… lives under one tree: `app/docs/<topic>/<type>/`". There is to be "no new topic or type folder without asking — a new folder is how the library sprawled." The type folders are overview, requirements, design-options, audits, flows, research, reference, guidance, plans and archive.
- Rule 1: "**Update before you create.** …add to [the area's running doc]… Start a new doc only for a genuinely new question."
- Rule 2: "**Point-in-time work doesn't go in the library.** Before/after audits, consistency and drift checks, QA and review outputs go in a change record… or stay in chat. `ready-for-build` output… is evidence for the build guide, never a key doc; archive the build-readiness verdict once its gaps close. `service-assessment-check` output… lives in `audits/`, never a key doc, and is updated on each re-check."
- Rule 3: "**Superseded means archived, in the same commit.** …move the old doc to `<topic>/archive/`… A merged doc's old name goes in `DOCS_RENAMED`." There are about 82 files in archive folders today.
- Rule 4: placement goes through `DOCS_SECTIONS` in `app/routes.js` (six sections). Rule 5: every doc has an `artifact-date` and a description.
- "One running record per design area" applies to design-options docs.

Rules in individual skills:
- ready-for-build: "If the feature already has one, update it rather than writing a second", with "One doc holds the verdict and its [evidence]".
- refine: "Keep one register per feature and update it", "If the area already has a pack, update it", and "links to the evidence… rather than repeating it".
- service-assessment-check: "If the section already has a report, update it… rather than writing a second one".
- record-a-change "supersedes the ad-hoc before/after audit as a temp HTML doc".

From memory:
- `feedback-readiness-docs-non-technical`: "one home per fact, build readiness archived".
- `project-scenarios-and-gaps-in-ready-for-build`: generated from catalogue JSON, never hand-edited.
- `project-build-guides`: `<feature>-build-guide.html` in requirements/, listed at /build-guides.

Briefs and the CLAUDE files stay Markdown outside the library on purpose.

---
I did not read every SKILL.md in full. The descriptions and output sections were enough for capture-a-site, sitemap-diagram, userflow-diagram, build-a-journey-map, record-a-change and confluence-snapshot. I only checked the contents of the `audits/` and `requirements/` folders, not every topic folder. Watch out for one thing in the design: the docs index already gives every doc a home through `DOCS_SECTIONS`, so a parent doc per feature needs to plug into it rather than add a new type folder, because "no new topic or type folder without asking".