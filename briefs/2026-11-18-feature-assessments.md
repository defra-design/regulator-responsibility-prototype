---
title: Feature assessments
status: done
started: 2026-11-18
area: Notes and thinking library, skills and agents (all versions)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Feature assessments

## 1. Context and goal

- **Problem and trigger:** Audits, readiness checks, gap analyses, build guides, refinement packs and findings registers are spread across about 30 live docs in six folders. Most verdicts are out of date, two docs disagree on the same feature, and only the allocation lists have an accessibility check. The user said on 17 Nov 2026: "I currently have no idea where things are or where assessments are up to."
- **Who:** The interaction designer who runs the prototype, and the product, BA and dev colleagues they hand features to.
- **User needs:** Not applicable. This is about how the team works, not about regulators.
- **Evidence:** Workflow `assessment-docs-consolidation`, 17 Nov 2026. It produced an inventory of the docs, the skills and agents, and the generators and memory, and an adversarial review of the proposal. Reports are copied verbatim beside this brief, in `briefs/2026-11-18-feature-assessments/`: `wf-docs.md`, `wf-skills.md`, `wf-gens.md`, `wf-proposal.md`, `wf-challenge.md`.
- **Outcomes:**
  - One page answers, for every feature: is the prototype doing the right thing, is it built the right way, and is it ready for build.
  - Any new assessment updates a child of a feature, never starts a parallel doc.
- **Done looks like:**
  - `/assessments` lists every feature with both answers, a verdict and what needs a re-check.
  - Each feature page links its child docs.
  - CLAUDE.md, CLAUDE-AGENTS.md, the four producing skills and memory all say the same rule.
- **In scope:**
  - A registry of features and their children.
  - The index page and the feature page, built when someone opens them.
  - The verdict logic and its test.
  - Accessibility evidence for the allocation lists moved verbatim from the old readiness doc into its own child, and the old readiness doc archived.
  - Build verdicts removed from children, so the only verdict is the computed one.
  - One summary line in `brief-status.js`.
  - Rule changes in CLAUDE.md and CLAUDE-AGENTS.md.
  - Edits to the ready-for-build, refine-a-feature, accessibility-review, service-assessment-check and brief skills, plus a repo-only note in qa-reviewer, persona-journey-tracer and route-checker.
  - Memory: one new file, plus updates to the files that describe the old readiness model.
- **Out of scope:**
  - Re-running the stale assessments. Those are the next pieces of work, one feature at a time, once this page shows what is stale.
  - Folding the live service gap analysis into the registers. It is a bigger content job; until then it stays as evidence.
  - Publishing the skills to the claude-skills repo, which has its own review and new-kit routine.
  - Generating the states-model count. The states child is shown and used for staleness, but no open count is read from it yet.
  - Unrelated housekeeping found in passing: the two error-states URLs that return 404, the data-auditor retarget, and stale memory about change themes. These go in separate commits.
- **Constraints:**
  - Generated docs are never hand-edited. Change the JSON, then rebuild.
  - Docs URLs keep working: archive moves get a `DOCS_RENAMED` entry.
  - `npm test` runs before every commit for every session, so the registry check must never fail because a child is missing.
  - Heroku has no `.git`, so the page needs a fallback when it can't check for changes.
  - The copy hook blocks wording on `.njk` pages that is not in this brief's Content table.
  - v3 and v4 stay independent.
- **Data:**
  - The registry is `app/docs/_assessments.json`. It holds the features, each feature's narrow prototype paths, its children (type, doc, source JSON, and the assessed date and sha), and its evidence links.
  - Children are read from their existing JSON catalogues:
    - scenarios: high-severity gaps are open
    - registers: findings and flags to resolve
  - Hand-written children carry `<meta name="assessment-open">`, written by the skill run that assessed them.
- **Decisions already made (user, 18 Nov 2026):**
  1. The feature list is agreed. Allocation is one feature across all four sections, and v3 CSoC main is kept.
  2. Changes to the prototype since a child was assessed block "Ready for build".
  3. Accessibility is required for Ready.
  4. Only high-severity scenario gaps block.
  5. Claude provides interim wording.
- **Assumptions:**
  - **Assumption:** any open item in a findings register (gap, change, question, dropped) blocks the right-thing lens. Registers have no severity.
  - **Assumption:** the feature list below is complete for now. Explorations without a prototype (compliance checks, regulator index options) get no feature until they are going to build.

**Clarity:**
```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

### Features and their children (starting state)

| Feature | Right thing | Right way | Evidence |
|---|---|---|---|
| v4 allocation (registration, packaging, approved people, CSoC) | Allocation roles and requirements (CA-03, CA-14 open) | Scenarios: allocation lists (3 Nov), CSoC allocation (13 Nov). Accessibility: allocation lists (3 Nov, moved from the readiness doc) | Build guides ×2, refinement packs ×2, sitemaps, requirements log |
| v4 CSoC | CSoC needs and gaps register | None | Current service requirements, error states audit |
| v4 registration | Registration side by side | None | Live service gap analysis, error states audit |
| v4 packaging data | Packaging data side by side | None | Same |
| v4 approved people | Approved people side by side | None | Same |
| v4 organisation (organisation view, manage organisation, manage account) | None | None | Live service gap analysis, organisation view brief |
| v4 submission history | None | None | Previous submissions build guide |
| v3 CSoC main | None | CSoC scenarios (20 Oct), states model (15 Oct) | MVP sitemap, CSoC build guides |

## 2. Scenarios

Sources: the adversarial review in `wf-challenge.md` (section and item noted), plus decisions 1–5 above. The business-analyst agent was not re-run, because the review already covered what can change and what breaks.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A feature has no right-thing child | Right thing shows "Not assessed"; verdict Not ready | Decision 1 |
| S2 | A feature has scenarios but no accessibility child | Right way shows "Not assessed"; verdict Not ready | Decision 3 |
| S3 | Scenarios have only medium and low gaps | Those gaps don't block. Right way can be Clear | Decision 4; ready-for-build gate rule |
| S4 | Scenarios have a high-severity gap | Right way shows the count to resolve; Not ready | Decision 4 |
| S5 | A register has gap, change, question or dropped items | Right thing shows the count, using the generator's `TO_RESOLVE` list | wf-challenge A1; **Assumption** (registers block) |
| S6 | The prototype changed on a feature's paths since a child's assessed sha | That child and its lens show "Changed since [date]: re-check"; Not ready | Decision 2; wf-challenge C2 |
| S7 | A wording-only rebuild of a child doc | Does not clear Re-check, because only an assessment run updates `assessed` | wf-challenge B4 |
| S8 | A commit touches v4 outside a feature's paths (for example the regulator index) | No other feature goes stale | wf-challenge C2 |
| S9 | The page is opened on Heroku (no `.git`) | Statuses show; the changed-since column says it can't check here; no error | wf-challenge risk; `recentlyUpdatedDocs` fallback |
| S10 | A child listed in the registry is missing on disk | The page shows it as missing. `npm test` fails only on invalid JSON or a missing listed path, never on a missing *required* child | wf-challenge B3 |
| S11 | Everything Clear and nothing changed | Verdict Ready for build | Decisions 2–4 |
| S12 | The old readiness doc URL is opened after archiving | It still resolves (archive lookup and `DOCS_RENAMED`) | wf-challenge A8 |
| S13 | Someone asks Claude for an audit in a new session | The rule in CLAUDE.md and memory sends it to the feature's child, not a new doc | Outcome 2 |
| S14 | The docs index after archiving | The allocation scenarios doc keeps a sensible section and breadcrumb | wf-challenge B7 |

**Gotchas:**
- `artifact-date` is bumped by bulk wording commits, so it must not drive staleness.
- Side-by-side registers have no `findings` yet. Their open count comes from pair flags until refine-a-feature adds findings.
- Packaged skills: agent edits go in repo-only blocks, and `doc.slug` stays optional.
- `_csoc-scenarios.json` needs `doc.slug` set before any rebuild, or it overwrites `flows/csoc-scenarios`.

**Questions for the team:** None open. Decisions 1–5 answered them.

## 3. Approach

- **Existing component or pattern to reuse:** `/build-guides`, which reads docs on each request (`app/utils/find-build-guides.js`, `views/build-guides.njk`), and the git-reading fallback in `recentlyUpdatedDocs` in `app/routes.js`.
- **Reuse across journeys or keep isolated:** One registry and one pair of pages for the whole library.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One registry JSON, with pages built when someone opens them, like `/build-guides` | Yes. No generated files go stale, and it works on Heroku with a fallback | Yes (user, 18 Nov 2026) |
| B | A generator script writes a parent HTML file per feature and an index into `app/docs` | No. It churns the "Recently updated" list, and the counts go stale between runs | |

## 4. Content

The user asked Claude to provide interim wording on 18 Nov 2026 (decision 5). All rows below are **Claude, interim (user, 18 Nov 2026)** and can be replaced at any time.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| /assessments | Page title, H1, nav link | Assessments | Claude, interim (user, 18 Nov 2026) |
| /assessments | Intro | Where each feature is up to before it goes to build. | Claude, interim (user, 18 Nov 2026) |
| /assessments | Table caption | Features | Claude, interim (user, 18 Nov 2026) |
| /assessments | Column | Feature | Claude, interim (user, 18 Nov 2026) |
| /assessments, feature page | Column, H2 | Doing the right thing | Claude, interim (user, 18 Nov 2026) |
| /assessments, feature page | Column, H2 | Built the right way | Claude, interim (user, 18 Nov 2026) |
| /assessments | Column | Verdict | Claude, interim (user, 18 Nov 2026) |
| both | Status | Not assessed | Claude, interim (user, 18 Nov 2026) |
| both | Status | [N] to resolve | Claude, interim (user, 18 Nov 2026) |
| both | Status | Re-check | Claude, interim (user, 18 Nov 2026) |
| both | Status | Clear | Claude, interim (user, 18 Nov 2026) |
| both | Verdict | Ready for build | Claude, interim (user, 18 Nov 2026) |
| both | Verdict | Not ready | Claude, interim (user, 18 Nov 2026) |
| feature page | Caption | Assessment | Claude, interim (user, 18 Nov 2026) |
| feature page | Hint under Doing the right thing | Checked against requirements, user needs, pain points and the live service. | Claude, interim (user, 18 Nov 2026) |
| feature page | Hint under Built the right way | Checked for bugs, error and empty states, and accessibility. | Claude, interim (user, 18 Nov 2026) |
| feature page | Column | Assessment | Claude, interim (user, 18 Nov 2026) |
| feature page | Column | Status | Claude, interim (user, 18 Nov 2026) |
| feature page | Column | Assessed | Claude, interim (user, 18 Nov 2026) |
| feature page | Row note | Changed since [date] | Claude, interim (user, 18 Nov 2026) |
| feature page | Row note, no git | Can't check for changes here | Claude, interim (user, 18 Nov 2026) |
| feature page | H2 | Evidence | Claude, interim (user, 18 Nov 2026) |
| feature page | Empty | None yet | Claude, interim (user, 18 Nov 2026) |
| feature page | Missing child | File missing | Claude, interim (user, 18 Nov 2026) |
| feature page | Missing evidence, after the doc's name | – File missing | Claude, interim (user, 18 Nov 2026) |
| /assessments | Browser tab title, before the service name | Assessments – prototype | Claude, interim (user, 18 Nov 2026) |
| feature page | Browser tab title, after the feature name | – Assessments – prototype | Claude, interim (user, 18 Nov 2026) |
| feature page | H2 | To do | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Intro under To do | Each of these blocks Ready for build. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Item tag | Resolve | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Label before the decision | Decide: | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Line under a Resolve item, before the doc's name | From | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Re-check action, scenarios | Re-test its gaps and every scenario these changes touch, with ready-for-build. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Re-check action, accessibility | Run accessibility-review again on the changed pages. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Re-check action, register | Check each finding against the prototype again, with refine-a-feature. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Re-check action, states | Run model-data-states again. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Re-check action, requirements | Check each requirement's status against the prototype again. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Details summary | [N] change / [N] changes | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Item tag | Assess | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Assess, no register | Doing the right thing: no findings register. Run refine-a-feature to audit old against new. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Assess, no scenarios | Built the right way: no scenarios and gaps. Run ready-for-build to list and test the scenarios. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Assess, no accessibility | Built the right way: no accessibility check. Run accessibility-review. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Empty To do | Nothing to do | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | H2 | Not blocking | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Intro under Not blocking | Medium and low gaps: decisions to make before build, but they don't block it. | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Details summary | [N] item / [N] items | Claude, interim (user, 18 Nov 2026: To do list) |
| feature page | Severity tags | Medium / Low | Existing: `.claude/skills/ready-for-build/build-scenarios-doc.js:15` |
| feature page | H2 | What needs looking at | User, 19 Nov 2026 (chat: "what needs looking at") |
| feature page | Column | Section | Claude, interim (user, 18 Nov 2026) |
| feature page | Column | Item | Claude, interim (user, 18 Nov 2026) |
| feature page | Table caption per source page | To resolve | Existing: `scripts/build-side-by-side.js:187` |
| feature page | Details summary | Not blocking: [N] item / Not blocking: [N] items | Claude, interim (user, 18 Nov 2026) |
| feature page | Pass pill, scenarios | Works | Existing: `.claude/skills/ready-for-build/build-scenarios-doc.js:14` |
| feature page | Pass pill, registers | Meets | Existing: `scripts/build-side-by-side.js:32` |
| feature page | Item pills | Missing / Needs changing / Design exploration / Open question / Future release | Existing: `scripts/build-side-by-side.js:32-40` |
| feature page | Item pill, register Later | Later | Existing: `scripts/build-side-by-side.js:84` |
| feature page | Item pill, register | Left out on purpose: confirm | Existing: `scripts/build-side-by-side.js:83` |
| feature page | Requirements pills | Met / Partial / Not met | Existing: `app/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements.html` tags |
| feature page | Never-run checks in What needs looking at | Findings register / Scenarios and gaps / Accessibility check | Claude, interim (user, 18 Nov 2026) |
| feature page | Column | Priority | Claude, interim (user, 18 Nov 2026) |
| feature page | Priority value | Good to know | User, 19 Nov 2026 (chose the three sections To resolve / Not blocking / Good to know) |
| /assessments, feature page | Feature names | The eight names in the "Features and their children" table, without the brackets | Claude, interim (user, 18 Nov 2026) |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| feature page (19 Nov 2026: the To do list became per-source tables) | To do |
| feature page (19 Nov 2026: the To do list became per-source tables) | Each of these blocks Ready for build. |
| feature page (19 Nov 2026: the To do list became per-source tables) | Resolve |
| feature page (19 Nov 2026: the To do list became per-source tables) | From |
| feature page (19 Nov 2026: the To do list became per-source tables) | Assess |
| feature page (19 Nov 2026: the To do list became per-source tables) | Medium and low gaps: decisions to make before build, but they don't block it. |
| /docs/certificates-of-compliance/audits/allocation-prototype-gaps-csoc (summary, from `_v4-csoc-allocation-scenarios.json` `doc.summary`) | The verdict line beginning "Verdict, 13 November 2026: not ready yet". The verdict moves to the feature page. |

**Content designer check:** Not run. All wording is interim, by the user's choice.

## 5. Plan

- **Pages and files that change:**
  - New: `app/docs/_assessments.json` (registry), `app/utils/find-assessments.js` (reads the registry and children, works out statuses with git, with a fallback), `app/views/assessments.njk`, `app/views/assessment.njk`, and `tests/lib/find-assessments.test.js` (verdict logic for S1–S11, plus registry validity).
  - `app/routes.js`: `GET /assessments` and `GET /assessments/:feature`; `DOCS_SECTIONS` and `DOCS_RENAMED` for the archived readiness doc.
  - `app/lib/navigation.js`: an Assessments link beside Build guides.
  - New child doc `app/docs/cdp-across-journeys/audits/v4-allocation-accessibility.html`, with Gate 4 copied verbatim from `allocation-build-readiness-registration-packaging-approved-people.html`. Then move that file to `cdp-across-journeys/archive/`. In `DOCS_SECTIONS`, the new doc takes the archived doc's place in the Allocation card's `key` and `docs`, so it does not fall into the CDP card's unheaded last group (that card is grouped by workflow since 17 Nov 2026).
  - `_v4-csoc-allocation-scenarios.json`: remove the verdict line, then rebuild its doc. `_csoc-scenarios.json`: set `doc.slug`.
  - `allocation-roles-and-requirements.html`: add `<meta name="assessment-open" content="2">`.
  - `scripts/brief-status.js`: one line saying how many features need a re-check or are not ready, linking `/assessments`.
  - `CLAUDE.md`: an "Assessments → the feature's page" bullet, and in stage 7, "update the feature's assessment".
  - `CLAUDE-AGENTS.md`: rule 2 reworded, and a short "Feature assessments" section.
  - Skills:
    - ready-for-build: entry point, new section, and recording `assessed`
    - refine-a-feature: the register is the right-thing child
    - accessibility-review: write the meta and register the child
    - service-assessment-check: read `/assessments`
    - brief: the verify step
    - qa-reviewer, persona-journey-tracer and route-checker: a repo-only line offering to add real bugs as gap scenarios
  - Memory:
    - new: `project-feature-assessments.md`
    - updated: `feedback-readiness-docs-non-technical`, `project-scenarios-and-gaps-in-ready-for-build`, `project-build-guides`, `project-allocation-as-gate-decision`, `reference-claude-skills-repo`
    - MEMORY.md
- **Must not change:**
  - every v3 and v4 prototype page
  - the generators' output for other docs
  - the contents of other docs
  - the default `app/views/states/` path in model-data-states
- **How we check it:**
  - `npm test` passes, including the new test.
  - Snapshot compare: **no** v3 or v4 pages change.
  - Pages to open: `/assessments`, each `/assessments/<feature>`, the archived readiness URL, `/docs`, `/build-guides`.
  - Scenarios to walk: S1–S14, with S9 checked by running with git hidden (an env flag in the test).

## 6. Verification

- **Changed from the plan:** the allocation lists' accessibility evidence was **not** copied into a new doc. The archived readiness doc itself is the child, pointing at its `#gates` section, so no wording was copied and no new title was needed. The archived CSoC allocation readiness doc (2 Nov 2026, also a Gate 4 pass) was added the same way.
- `npm test`: passes. That includes `tests/lib/find-assessments.test.js` (13 tests: S1–S6, S9–S11, hand-written counts, and the registry's validity and files), `check:data` and `check:journeys`.
- Copy check: run on the staged commit (see Commit).
- Snapshot compare: 1155 pages compared, 0 changed, 0 status changed, 0 not reached, 0 new. As planned, no v3 or v4 page changed.
- Scenarios walked:
  - S1, S2: v4 organisation and submission history show Not assessed on both lenses. v4 registration, packaging, approved people and CSoC show Built the right way as Not assessed.
  - S3: CSoC allocation has 7 medium and 22 low gaps and 0 to resolve.
  - S4: covered by the unit test (no high gaps in real data).
  - S5: v4 CSoC shows 4 to resolve (CS-02, CS-11, CS-15 and CS-16, still open questions). The side-by-side flags count as 12, 3 and 1.
  - S6: v4 allocation shows "Changed since" on all five children.
  - S7: by design; `assessed` is in the registry and rebuilds don't touch it. The three scenario docs were rebuilt, with 0 diff beyond the removed verdict.
  - S8: v4 CSoC is stale only through 640859cb, which is in its own folder.
  - S9, S10: unit tests.
  - S11: unit test.
  - S12: the old audits URL and `/docs/v4-allocation-lists-build-readiness` both resolve, with a 200, to the archive copy.
  - S13: the rule is in CLAUDE.md, CLAUDE-AGENTS.md, five skills, three agents, the brief-status line and memory.
  - S14: the Allocation section keeps the allocation lists' scenarios doc as its key doc.
- Pages opened: `/assessments`, `/assessments/v4-allocation`, `/assessments/v4-organisation`, `/assessments/v3-csoc-main` (200); `/assessments/nope` (404); `/docs`, `/build-guides` (200).
- Commit: see `git log` (`Brief: briefs/2026-11-18-feature-assessments.md`).
