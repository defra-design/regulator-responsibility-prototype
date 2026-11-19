---
title: Assessment child pages, one presentation
status: done
started: 2026-11-19
area: Notes and thinking library: assessment child pages (registers, side by sides, scenarios and gaps, requirements), and /assessments
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Assessment child pages, one presentation

## 1. Context and goal

- **Problem and trigger:** The user said, on 19 Nov 2026: the child pages "are all a little different… the goal again is to identify which things are good to know, which things need actioning. The pill showing whether it's met etc works well." The workflow `assessment-child-consistency` (19 Nov 2026) found three problems. The reports are beside this brief, in `briefs/2026-11-19-assessment-child-pages/`.
  - **One status, several words:** Meets, Works and Met mean the same thing, and so do Missing, Gap and Not met.
  - **One colour, several meanings:** orange is both Needs changing and Medium; grey is Future release, Low and Removed.
  - **Action and good to know are mixed.** The registration, packaging and approved people side by sides each put them in one table. Each of those pages also disagrees with itself: the summary table and the screen flags give different counts.
- **Who:** The interaction designer and the team reading the assessments.
- **User needs:** Not applicable (this is about how the team works).
- **Evidence:** The workflow reports in `briefs/2026-11-19-assessment-child-pages/`, and the user's answers on 19 Nov 2026 (Decisions).
- **Outcomes:**
  - Every assessment page shows what needs actioning first and what is good to know last, with the same words and the same pills.
  - The parent `/assessments/<feature>` and its children never disagree on a count.
- **Done looks like:**
  - Every live child page has To resolve, Not blocking and Good to know, in that order.
  - Every status uses one pill from the shared set.
  - The three side by sides are findings registers with IDs, and the parent's counts equal each child's.
- **In scope:**
  - `scripts/build-side-by-side.js` and its four models: registration, packaging data, approved people, and the archived CSoC needs and gaps (a live child)
  - the three scenarios catalogues and their pages, through config only
  - the hand-written requirements doc `allocation-roles-and-requirements.html`
  - `/assessments/<feature>`
  - a parity test
- **Out of scope:**
  - the states page and the accessibility report template, until those checks next run (none of their statuses show on a live page today)
  - the archived readiness docs used as accessibility children
  - the packaged skills' shared defaults: this repo's labels go in project config
  - the `.status` pill rule for refinement packs
  - re-running the scenarios
- **Constraints:**
  - Generated docs are never hand-edited.
  - `build-scenarios-doc.js` and `data-states.js` ship in shared plugins, so their default output must not change for other teams.
  - Wording changes need the user's approval: they are listed in section 4, old → new.
  - Blocking rules don't change: only high scenario gaps block; register gap, change, question and dropped block; Design exploration, Future release and Later don't block.
- **Data:**
  - side-by-side models `_cdp-option-2-1-{registration,packaging-data,approved-people}-side-by-side.json` and `archive/_csoc-option-2-1-needs-and-gaps.json`
  - scenarios catalogues `_v4-allocation-lists-scenarios.json`, `_v4-csoc-allocation-scenarios.json` and `_csoc-scenarios.json`
  - the registry `app/docs/_assessments.json`
- **Decisions already made (user, 19 Nov 2026):**
  1. **Three sections on every page.** To resolve (blocks build), Not blocking (needs a decision, not before build), Good to know (met, changed on purpose, resolved). The parent shows Good to know as counts.
  2. **One set of pills everywhere:**
     - Met (green)
     - Not met (red)
     - Needs changing (orange)
     - Open question (purple)
     - Design exploration and Future release (grey)
     - Changed on purpose and Resolved (blue)

     Severity (High, Medium, Low) becomes a plain text column. Every relabel is listed old → new below for approval.
  3. **The side by sides become findings registers,** re-run with refine-a-feature with IDs, like the CSoC needs and gaps page. The user confirms each count that disagrees. This counts as a fresh Doing the right thing assessment.
  4. **The parent is one table** sorted To resolve, Not blocking, Good to know. Done in commit 4588c3c5.
  5. **Pill style and a style guide (user, 19 Nov 2026):** "can we use the pill style for status and ensure we have a simple styleguide for docs so that we know when to use pills, what colour and what label… lets do it here also. can we also have sort on the table".
     - Statuses use the docs' rounded `.status` pills (good, bad, warn, neutral, info), not GOV.UK tag colours, so the colours in decision 2 become the five docs colours.
     - The style guide is `app/docs/shared/guidance/docs-style-guide.md`, and a test keeps `find-assessments.js` equal to it.
     - The parent and index tables are sortable.
  6. **Agreed (user, 19 Nov 2026):** the pill for missing example data is "No example data". The packaged defaults stay unchanged, and the states page, accessibility template and archived readiness docs are left alone ("fine").
  8. **Reusable child template (user, 19 Nov 2026):** "lets re-work them into a re-usable template ideally using tables to make it easier to parse information and see the status".
     - The template is one table pattern: `app/docs/_assessment-template.html`, plus a "Child pages" section in the style guide.
     - Hand-written docs copy it, and the generators output the same markup.
     - On the requirements doc, "In the prototype but not in the requirements" items are Open question, Not blocking, and "Changes from earlier decisions" are Changed on purpose, Good to know.
  7. **/docs index:** each assessment child says so ("Assessment for <feature>"). The user said: "make it clear what child … pages. assuming it might not matter because the assessment page is different".
- **Assumptions:**
  - **Assumption:** the requirements doc's 18 "First release" pills and its "Exploration" h3 tags are scope labels, not item statuses, so they stay.
  - **Assumption:** the IDs for the new registers use the area's existing requirements-log prefixes (REG-, PKG-, APP-), to be confirmed in section 4.

**Clarity:**
```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

Source: `challenge.md` (the adversarial review), section and item noted.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A medium scenario gap of type rule-unclear | Not blocking. Pill Open question, Severity Medium | challenge B1, E8 |
| S2 | A high scenario gap | To resolve. Pill Not met, Severity High | Decision 1, rule |
| S3 | A scenario fixed and now passing | Good to know, Met, with its "Fixed on" line kept | challenge B3 |
| S4 | A `no-example-data` gap | Not blocking. Pill No example data | challenge D1; user, 19 Nov 2026 |
| S5 | Register Needs changing (CA-14 Partial, registration change) | Still To resolve. Pill Needs changing. Partial stays on the requirements doc | challenge B1 |
| S6 | Register Later finding (explore or future) | Not blocking, with its subtype kept so it shows Design exploration or Future release | challenge A8, E7 |
| S7 | A side by side's summary and pairs disagree | Before the build, the user picks the right count for each case listed in section 4 | challenge A7 |
| S8 | The parent and a child count the same items | They are equal; a jest parity test checks it | challenge C1 |
| S9 | The packaged builders run in another project | Output unchanged: the labels come from project config | challenge B6, E4 |
| S10 | An empty group on a register (0 gaps) | No heading and no "None."; the count line skips it | proposal 2 |
| S11 | A screen-pair flag on a register | Links to its finding by ID | proposal 4 |
| S12 | The parent rows for the side by sides after the rebuild | Same totals as before the build, unless the user changed a count in S7 | Decision 3 |

**Gotchas:**
- `scripts/snapshot-v3.js` doesn't load `/docs` or `/assessments`. Verify by diffing the rebuilt HTML and by screenshots instead.
- `tests/lib/find-assessments.test.js` asserts today's labels (Meets, Works, High…). Updating it is part of this agreed change.
- `check-copy.js` doesn't check `app/docs/*`, so every relabel there is listed by hand in section 4.

**Questions for the team:**
1. ~~S4 pill label~~: "No example data" (user, 19 Nov 2026).
2. S7: the counts that disagree. Registration: change 1 vs 2, question 4 vs 3, explore 6 vs 7. Packaging: meets 17 vs 19, future 5 vs 6. Approved people: question 3 vs 1, meets 9 vs 7. These are settled one by one during the refine-a-feature re-run (Decision 3).
   **Settled (user, 19 Nov 2026), with the picker.** Most of the gaps were duplicates: the same flag on two screens, or the same item worded differently. Met items found only on a screen join Good to know. The decisions:
   - Registration: "The link to historical submissions…" (screen flag only) → Needs changing, RG-02.
   - "Should the details page say who … is assigned to?" (summary only, on all three) → Not met, add an Assigned to row as on CSoC (CS-10): RG-03, PK-01, AP-01.
   - Packaging: "a caseworker works only their own queue…" merges into the Future release item about the caseworker's own lists.
   - Approved people: "How do regulators see completed actions…" stays Open question (AP-02). "Search finds only organisations in the regulator's nation…" stays Met.
   - IDs: RG-, PK-, AP-, because REG- and PKG- already name live service requirements (this replaces the Assumption in section 1).

## 3. Approach

- **Existing component or pattern to reuse:**
  - the register layout of `build-side-by-side.js` (CSoC needs and gaps)
  - `doc.chrome`-style project config on scenarios catalogues
  - the pill maps already in `find-assessments.js`
- **Reuse across journeys or keep isolated:** One vocabulary for every assessment page in this repo.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Project config. Labels go in each catalogue's `doc` block and the side-by-side generator (a repo script); the packaged defaults stay; a parity test keeps parent and child equal | Yes. No change for other teams, and no packaging work | |
| B | A shared `status-pills.json` read by every generator | No. Packaging rejects `_shared` paths in packaged skills, so it needs the full claude-skills routine | |

## 4. Content

Wording that moves from one label to another. Every new label already exists on a page (source given), except the [Placeholder].

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| side by sides, registers | Pill | Met | Existing: `allocation-roles-and-requirements.html` tags; Decision 2 |
| scenarios pages | Pill (result pass) | Met | Same |
| side by sides | Pill (flag missing) | Not met | Existing: `allocation-roles-and-requirements.html`; Decision 2 |
| scenarios pages | Pill (result gap) | Not met / Open question (rule-unclear) | Same, and `build-side-by-side.js:38` |
| registers | Finding pills | Not met / Needs changing / Open question / Left out on purpose: confirm / Design exploration / Future release / Changed on purpose / Resolved | Existing: `build-side-by-side.js:32-40, 79-87, 126` |
| all child pages, parent | H2 | To resolve | Existing: `build-side-by-side.js:120` |
| all child pages, parent | H2 | Not blocking | Existing: `app/views/assessment.njk` (brief 2026-11-18) |
| all child pages, parent | H2 | Good to know | User, 19 Nov 2026 |
| scenarios pages | Column | Severity | Existing: `build-scenarios-doc.js:131` |
| all tables | Columns | ID / Item / Status / Severity / Decide | Existing: brief 2026-11-18 Content |
| scenarios pages, parent | Pill, no example data | No example data | User, 19 Nov 2026 |
| parent | Column | Severity | Existing: `build-scenarios-doc.js:131` |
| registers | Decide, RG-03 / PK-01 / AP-01 | Add an Assigned to row to the admin user’s registration details, as on CSoC certificate details (CS-10). / … packaging data details … / Add an Assigned to row for each pending application on the organisation page, as on CSoC certificate details (CS-10). | Claude, interim (user, 19 Nov 2026: "Not met: add it like CSoC") |
| registers | Finding titles and details | The first sentence of each summary item or flag, verbatim, as its title, and the rest as its detail | Existing: the side-by-side models' `summary` and flags |
| /docs index | After an assessment child's title | Assessment for [feature] | Claude, interim (user, 18 Nov 2026) |
| /assessments | H2, table caption, link on feature page | Skills that update an assessment | Claude, interim (user, 19 Nov 2026: "is it worth noting the skills that support the workflow as a reminder?") |
| /assessments | Columns | To / Ask Claude / Updates | Claude, interim (user, 19 Nov 2026: "is it worth noting the skills that support the workflow as a reminder?") |
| /assessments | Row | Check it against requirements, user needs, pain points and the live service / Doing the right thing: findings register | Claude, interim (user, 19 Nov 2026: "is it worth noting the skills that support the workflow as a reminder?") |
| /assessments | Row | Check accessibility (WCAG 2.2 AA) / Built the right way: accessibility check | Claude, interim (user, 19 Nov 2026: "is it worth noting the skills that support the workflow as a reminder?") |
| /assessments | Row | Check the data against the status rules / Built the right way: states | Claude, interim (user, 19 Nov 2026: "is it worth noting the skills that support the workflow as a reminder?") |
| /assessments | Row | See where a feature is up to, run what is missing, and list and test every scenario / Built the right way: scenarios and gaps, and every other child it runs | Claude, interim (user, 19 Nov 2026: "ready for build is also listed twice") |
| docs style guide | The whole page | `app/docs/shared/guidance/docs-style-guide.md` | User asked for it, 19 Nov 2026; labels reuse the set in this table |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| /assessments (user, 19 Nov 2026: "ready for build is also listed twice") | See where a feature is up to, and run what is missing / Every child it runs / List and test every scenario, and log bugs / Built the right way: scenarios and gaps |
| /assessments (user, 19 Nov 2026: "this is manual work… not a skill") | Work through what needs looking at, one item at a time / Go through [feature] / Each item's own doc |
| scenarios pages | Pills "Works" and "Gap", replaced by Met and Not met |
| scenarios pages | H2 "Decisions needed" and "These need a decision before they can be built." (its content moves to the Decide column) |
| side by sides | Pill "Meets" and "Missing", replaced by Met and Not met; H2 "What we found" and its table, replaced by the register sections |
| registers | Empty-group "None." lines; the count line "N findings to resolve: … N resolved." becomes a count of pills |
| scenarios pages | Totals table (Scenarios / Working in the prototype / Gaps / High / Medium / Low), replaced by the count strip; "Of the N gaps, …" and "Highest severity first."; H2 "Gaps", replaced by To resolve and Not blocking; H2 "Scenarios", replaced by Good to know; column "Result", replaced by Status |
| registers | Group headings and notes (Gaps, Needs changing, Open questions, Left out on purpose: confirm, Later, Changed on purpose, What CDP re-platform does, Resolved, and their notes), replaced by the three sections and a Status pill per row; column "Finding", replaced by Item |
| side by sides | Column "Flag", replaced by Status |
| side by sides | "N screens side by side, N of them with no equivalent in the current service."; button "Copy the whole page to Mural", replaced by the register's "Copy the screens to Mural"; the intros' first and third paragraphs (never shown on the page) |
| requirements doc | H3 "Gaps in the first release", which becomes "To resolve" with the same three bullets in a table |
| parent | Severity pills High / Medium / Low become a text column |

**Content designer check:** to run on this table before the brief is agreed.

## 5. Plan

- **Pages and files that change:**
  1. `app/utils/find-assessments.js` and `app/views/assessment.njk`: the shared pills, a Severity column, and the Good to know counts.
  2. `scripts/build-side-by-side.js`:
     - pills on findings and three sections
     - empty groups dropped, Resolved moved to Good to know
     - pair flags link to their findings
     - the "What we found" layout removed once the three side by sides are registers
  3. The three side-by-side models become `findings` registers, through a refine-a-feature re-run; the user confirms each S7 count.
  4. Scenarios: labels and sections through the catalogue `doc` config, with packaged defaults unchanged. A repo-only override if the builder needs a hook.
  5. `allocation-roles-and-requirements.html`: a To resolve table, verbatim, with row ids.
  6. A parity test.
  7. Updates to CLAUDE-AGENTS.md "Feature assessments", the refine-a-feature and ready-for-build repo-only notes, and memory.
- **Must not change:**
  - every v3 and v4 prototype page
  - the blocking rules
  - the packaged builders' default output
  - the archived readiness docs
  - the states page
- **How we check it:**
  - `npm test`, including the parity test
  - a diff of every rebuilt HTML (only the planned changes)
  - screenshots of each child page and `/assessments/<feature>`
  - parent counts equal the child counts
  - `npm run snapshot` compare shows 0 prototype pages changed

## 6. Verification

19 Nov 2026.

- `npm test`: 15 suites, 229 tests passed, and all journey checks passed. That includes the parity test (S8), which checks that the parent and all 7 generated children (3 scenarios pages, 4 registers) list the same items and the same Met count, and the S6 test for Design exploration and Future release on later findings.
- Packaged default unchanged (S9): rendering the three catalogues without `layout` gives output identical to the committed pages from before the change, and the builder's own test passes.
- Rebuilt HTML compared: the side-by-side screen pairs and every other model key are identical before and after, apart from each flag's new `finding`. Removing the old layout changed the CSoC register by one blank line only.
- Screenshots: both scenarios pages (Not blocking, Good to know), the CSoC register (To resolve, Good to know), the three side by sides, and `/assessments/v4-registration`.
- Parent counts after the change: registration 6 to resolve (5 before: the user's two decisions add RG-02 and turn RG-03 into Not met); packaging data 3; approved people 3.
- Snapshot: not run. `scripts/snapshot-v3.js` doesn't cover `/docs` or `/assessments`, and none of this brief's commits touched `app/views/v3`, `app/views/v4`, `app/lib` or `app/routes` (checked with `git show --name-only`).
- Not done: S11 for the CSoC register (it has no screen flags). The three registers have not yet been re-checked against the prototype, so their `assessed` date is unchanged and `/assessments` still shows "Changed since".
