---
title: One assessment doc for v4 CSoC
status: done
started: 2026-11-20
area: Notes and thinking library: the v4 CSoC assessment children (findings register, scenarios and gaps), and /assessments/v4-csoc
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# One assessment doc for v4 CSoC

## 1. Context and goal

- **Problem and trigger:** v4 CSoC has two generated assessment docs that overlap. Both list what the prototype already does: the findings register has 17 Met rows, and the scenarios and gaps doc has 56 passing scenarios, 14 of which cite register findings. The user read them as duplicates. Trigger: user, 20 Nov 2026: "can these docs not be combined? lets make sure for future we arent making duplicates of docs doing the same thing".
- **Who:** The interaction designer and the team reading the assessment (business analyst, developers, testers).
- **User needs:** Not applicable (this is about how the team works).
- **Evidence:**
  - User, chat, 20 Nov 2026 (quoted above), and their choice of "One doc for v4 CSoC".
  - User, chat, 20 Nov 2026, on the register's "Changed on purpose" rows: "they are just descriving things that have evolved and not a gap as such… its not supporting the current approach fo showing needs, gaps etc."
  - Measured 20 Nov 2026 from the two data files: register 14 Future release, 8 Resolved, 17 Met; scenarios 60 (56 pass, 4 gaps); 14 scenarios cite a `CS-` finding.
  - Earlier briefs: `briefs/2026-11-18-feature-assessments.md` (the two lenses) and `briefs/2026-11-19-assessment-child-pages.md` (three sections and one set of pills on every child page).
- **Outcomes:**
  - Someone reading the v4 CSoC assessment opens one page and finds each fact once.
  - `/assessments/v4-csoc` still answers both questions (doing the right thing, built the right way), each linking to its part of that page.
- **Done looks like:**
  - One generated page holds the v4 CSoC needs and gaps, the tested scenarios and the screens side by side. The other URL is archived and no live page links to it.
  - No Met row in the register repeats something a scenario proves: it is gone, and the scenario carries the requirement and need IDs it covered.
  - `/assessments/v4-csoc` shows the same verdict and counts as the data files give, and `npm test` passes.
- **In scope:**
  - The two v4 CSoC children and their data: `app/docs/cdp-across-journeys/archive/csoc-option-2-1-needs-and-gaps.html` (`_csoc-option-2-1-needs-and-gaps.json`) and `app/docs/certificates-of-compliance/audits/csoc-prototype-gaps-v4.html` (`_v4-csoc-scenarios.json`).
  - The builder that writes the combined page.
  - The v4 CSoC entry in `app/docs/_assessments.json`, and the parity test in `tests/lib/find-assessments.test.js` where it assumes one doc per child.
  - Every link to the URL that goes (`app/routes.js`, the requirements log, the scenarios catalogue, `refine-a-feature` skill text).
  - The rule for the future: one line in CLAUDE-AGENTS.md "Feature assessments", so a feature gets one assessment doc.
- **Out of scope:**
  - The other 7 features on `/assessments`. The user chose v4 CSoC first; the others follow one at a time.
  - The accessibility check and the BA requirements log. They are separate children with their own sources.
  - The prototype pages. This is docs only.
  - Re-testing scenarios or re-checking findings. Both children were assessed on 20 Nov 2026.
  - The default output of `build-scenarios-doc.js`. It ships in a shared plugin, so other teams' pages must not change.
- **Constraints:**
  - Generated docs are never hand-edited: the page comes from the data files.
  - Finding IDs (`CS-`) and scenario IDs (`V4C-S-`) do not change: other docs, commits and the assessments page cite them.
  - The three sections (To resolve, Not blocking, Good to know) and the one set of pills stay (user, 19 Nov 2026).
  - Blocking rules do not change: only a high scenario gap blocks; register gap, change, question and dropped block.
- **Data:** the two JSON files above and the registry. No prototype data.
- **Decisions already made (user, 20 Nov 2026):**
  1. One doc for v4 CSoC, in this order: counts, To resolve, Not blocking, Good to know, the tested scenarios, screens side by side.
  2. A register Met row that a scenario already proves is dropped, with a link to the scenario.
  3. `/assessments` keeps both lenses, each pointing at its part of the one page.
  4. The old needs and gaps page is deleted. Git keeps its history, and its data file stays because the one page is built from it.
  5. No future duplicates: one doc per job.
  6. The one doc keeps the audits URL, `/docs/certificates-of-compliance/audits/csoc-prototype-gaps-v4`. The needs and gaps URL is retired and its links repointed.
  7. Its title stays "CSoC prototype gaps: v4".
  8. Count tiles: two rows, one per part, so they equal the two blocks on `/assessments/v4-csoc`.
  9. Our own `scripts/build-side-by-side.js` owns the page. The shared plugin is not changed.
- **Assumptions:**
  - **Assumption:** the two JSON data files stay separate (findings in one, scenarios in the other); only the page is combined. This keeps `refine-a-feature` and `ready-for-build` writing to the file each already owns.
  - **Assumption:** a Met row with no scenario that proves it stays in Good to know.

**Clarity:** round 2, 20 Nov 2026

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.7 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 20 Nov 2026. This is a docs change, so nothing here is about a regulator holding a case: the cases are about the page, its two data files and what reads them. Complexity (agent): low risk, medium breadth; the parity test and the counts are the hard part, because two registry children will point at one doc.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | A Met register row has a scenario that proves it | The row is dropped. The scenario carries that row's `CS-` ID and its requirement and need IDs | User decision 2, 20 Nov 2026 |
| S2 | A Met row has no scenario that proves it | The row stays in Good to know | **Assumption** (section 1) |
| S3 | A scenario's source cites a `CS-` ID that was dropped (14 scenarios cite `CS-` IDs) | No dead reference: the build fails when a cited ID matches no finding and no scenario | Constraint: IDs never change. **Assumption** on the check |
| S4 | Met rows dropped from the register | The register lens's Met count falls by the rows dropped (17 today). The scenarios lens's count does not change | `app/utils/find-assessments.js:105-116` |
| S5 | Counts on `/assessments/v4-csoc` against the page | Each lens shows its own open items and Met count, equal to what the page shows for that part | User decision 3 |
| S6 | Anchors the assessments page builds | `#cs-NN`, `#V4C-S-nnn` and the side by side flag anchors exist as row IDs on the one page. `#resolve`, `#not-blocking` and `#good-to-know` resolve | `find-assessments.js:76-91`; `tests/lib/find-assessments.test.js:224` |
| S7 | Links to the retired URL | Repointed in the requirements log, the scenarios catalogue, the registry and `refine-a-feature/SKILL.md`. A grep for the old slug finds nothing live. Done briefs keep it, as history | User decision 6 |
| S8 | The old HTML file | Gone from the library, and the old URL is not served | User decision 4; question 1 below |
| S9 | One data file changes without the other | One command rebuilds the whole page from both files. A missing counterpart is an error, not a half page | **Assumption** (two files stay separate) |
| S10 | "Changed since" per child | Each child keeps its own `assessed` date and sha. Re-running one lens does not clear the other | `find-assessments.js:139-141` |
| S11 | The parity test | Adapted: for a doc shared by two children, the row IDs on the page equal both children's items together, and Met is checked per part, not by one page-wide match | `tests/lib/find-assessments.test.js:216-230` |
| S12 | The other 7 features | Their pages do not change. The shared scenarios builder's output stays the same | Constraint; `npm run snapshot` compare |
| S13 | Empty cases: no gaps, nothing to resolve, no screens | The section is left out, and the order of the rest does not change | User decision 1 |
| S14 | Blocking rules | No verdict changes: v4 CSoC is Ready for build before and after | Constraint |
| S15 | "Every listed doc exists" test | Both children's `doc` is the one file. The old path is gone from the registry | `tests/lib/find-assessments.test.js:234` |
| S16 | The same doc under both lenses | The Evidence table's "Used in" lists it once per lens, not twice for one | `find-assessments.js:221-262` |

**Gotchas:**
- Two builders write HTML today. One must own the page; a second writer overwrites it on the next run.
- The test's Met count match takes the first Met pill on the page. Two Met counts on one page give the wrong one, silently.
- The generated file's header comment names its builder. It must name the new command.
- `#allocation` (requirements log) and `hash: good-to-know` (accessibility check) belong to other pages: no blanket find and replace.

**Questions for the team:**
1. "Archived": is the old needs and gaps page deleted, or kept in the archive folder and still served? Answered (user, 20 Nov 2026): deleted.
2. Do the count tiles at the top show one set per part (needs and gaps, scenarios), or one total? Answered (user, 20 Nov 2026): two rows, one per part.
3. May the scenarios catalogue be edited to carry a dropped row's IDs? Answered: yes. The catalogue is the source, and each assessment run edits it (as on 20 Nov 2026 for V4C-S-060).

## 3. Approach

- **Existing component or pattern to reuse:** `scripts/build-side-by-side.js` already writes the three sections, the pills, the count tiles and the screens. The scenarios tables copy the columns of `build-scenarios-doc.js`'s assessment layout.
- **Reuse across journeys or keep isolated:** reusable. Any register model can opt in by naming its scenarios catalogue. Only v4 CSoC does in this brief.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Our script owns the page. The register model gains an optional `scenarios` path and an `out` path; the script reads the catalogue and writes the whole page. The shared plugin is untouched | Yes | Yes (user, 20 Nov 2026) |
| B | The shared plugin's `build-scenarios-doc.js` gains an opt-in to pull in a register | No: every plugin change needs its full review and reaches other teams | |
| C | A third script stitches the two builders' HTML | No: breaks when either builder's markup changes | |

How A works:
- `_csoc-option-2-1-needs-and-gaps.json` gains `"scenarios": "<path to _v4-csoc-scenarios.json>"` and `"out": "<path to csoc-prototype-gaps-v4.html>"`. Without `scenarios`, the script's output is unchanged, so the other three side by side docs do not move.
- The page takes its title, caption, summary and method from the catalogue's `doc`, and its intro and sources from the register model.
- Scenario gaps join To resolve (high) and Not blocking (medium, low) under the findings, in the catalogue's own columns. Passing scenarios go in their own section by journey.
- A scenario may carry `raisedBy` (the same field a finding has) and `proves` (the `CS-` IDs it took over). The page shows `raisedBy` in an Affects column and puts an anchor for each ID in `proves`, so `#cs-37` still lands on a row.
- The build fails if a scenario's `source` or `proves` names a `CS-` ID that is neither a finding nor in a `proves` list.
- Changed during the build: the catalogue's `doc.slug` stays as it is. A different slug would leave the real page silently out of date after a scenarios run. Instead the parity test fails if the plugin's builder overwrites the page, and its comment and CLAUDE-AGENTS.md name the command that rebuilds it.

**Met rows: which go and which stay**

| Finding | Goes to | Why |
|---|---|---|
| CS-24 Own nation only | V4C-S-006 | The scenario tests it |
| CS-25 One Excel report | V4C-S-053 | The scenario tests it |
| CS-27 Search checks what is entered | V4C-S-004 (and V4C-S-002) | The scenarios test it |
| CS-33 Review a certificate or statement | V4C-S-007 | The scenario tests it |
| CS-34 See this year’s history | V4C-S-052 | The scenario tests it |
| CS-35 See previous years | V4C-S-017 | The scenario tests it |
| CS-37 Accept | V4C-S-022 | The scenario tests it |
| CS-38 Cancel | V4C-S-031 | The scenario tests it |
| CS-39 Download the outcomes | V4C-S-053 | The scenario tests it |
| CS-22, CS-23, CS-26, CS-28, CS-29, CS-30, CS-31, CS-32 | Stay in Good to know | No scenario in this catalogue proves them. They are about the list and allocation, which the v4 allocation feature's catalogue tests |

The register goes from 17 Met to 8. The scenarios stay at 56 Met.

## 4. Content

Every heading on the one page is reused. No new wording.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Combined doc | Title and H1 | CSoC prototype gaps: v4 | `_v4-csoc-scenarios.json` `doc.title`, `doc.heading` (user, 20 Nov 2026) |
| Combined doc | Caption | CSoC | `_v4-csoc-scenarios.json` `doc.caption` |
| Combined doc | Label of the first tile row (a new slot: neither builder labels its tiles today) | Findings register | `app/views/assessment.njk:27`, where it names this child on the assessments page |
| Combined doc | Label of the second tile row (a new slot) | Scenarios and gaps | `app/views/assessment.njk:27`, as above |
| Combined doc | Section headings | Summary, To resolve, Not blocking, Good to know, Screens side by side | `scripts/build-side-by-side.js:105-108, 135, 287` |
| Combined doc | Heading of the passing scenarios section | Scenarios | `.claude/skills/ready-for-build/build-scenarios-doc.js:355` (its heading for the full list in the plain layout; in the assessment layout the same rows sit under "Good to know") |
| Combined doc | Line under that heading | Grouped by journey. Example links open a record that shows the scenario. | `build-scenarios-doc.js:334` |
| Combined doc | Sub-headings in Summary | How the list was made, Sources | `build-scenarios-doc.js:324`; `build-side-by-side.js:290` |
| Combined doc | Findings table headers | ID, Item, Affects, Status, Decide, Decision | `build-side-by-side.js:118` (ID to Status); `:106-108` (Decide, Decision) |
| Combined doc | Scenario gap table headers | ID, Item, Status, Severity, Decide | `build-scenarios-doc.js:182` |
| Combined doc | Scenario table headers | ID, Situation, What should happen, Affects, Status, Example | `build-scenarios-doc.js:219` (five headers); Affects is a new column here, its header from `build-side-by-side.js:118` |
| Combined doc | Summary and method paragraphs, intro, sources, every finding and scenario | As in the two data files today, unchanged, except the method link in "Wording to remove" below | The two JSON files |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Old needs and gaps page | The whole page, with its title "CSoC in CDP re-platform: needs and gaps" and caption "CDP re-platform against the current service, v3 main, user needs and pain points" |
| Scenarios catalogue, method | The link text "CSoC needs and gaps register" pointing at the old URL becomes a link to `#good-to-know` on the same page. **Placeholder:** the link text stays as it is unless the user gives new wording |
| Register findings | The 9 Met rows listed in section 3 (their IDs and Affects move to the scenario) |

**Content designer check:** run 20 Nov 2026 by the `content-designer` agent. Every reused wording matches its source character for character. The citations it corrected are fixed above. Its consistency findings, for the user to decide (none blocks the build):
1. "Good to know" holds kept Met findings here; in the scenarios layout it held passing scenarios, which now sit under "Scenarios".
2. "Scenarios" (section), "Scenarios and gaps" (tile label) and "Scenarios." (bold lead-in in the summary) all name the scenarios part, and scenario gaps sit under "To resolve" and "Not blocking", not under "Scenarios and gaps".
3. The same thing is "Item" in the gap and findings tables but "Situation" in the scenario table.
4. "Decide" (To resolve, Not blocking) and "Decision" (Good to know) differ by little on one page.
5. The register has three names: "Findings register", "CSoC needs and gaps register" (method link text) and "needs and gaps" in the retired title.
6. One Summary holds two counts: the register sentence and the scenarios summary.

## 5. Plan

- **Pages and files that change:**
  - `scripts/build-side-by-side.js`: optional `scenarios` and `out`; scenario gaps in the gap sections; a Scenarios section; two tile rows; the ID check.
  - `app/docs/cdp-across-journeys/archive/_csoc-option-2-1-needs-and-gaps.json`: `scenarios`, `out`; 9 Met findings removed.
  - `app/docs/certificates-of-compliance/audits/_v4-csoc-scenarios.json`: `raisedBy` and `proves` on 8 scenarios; `doc.slug`; the method link.
  - `app/docs/certificates-of-compliance/audits/csoc-prototype-gaps-v4.html`: rebuilt as the one page.
  - `app/docs/cdp-across-journeys/archive/csoc-option-2-1-needs-and-gaps.html`: deleted.
  - `app/docs/_assessments.json`: the register child's `doc` is the one page.
  - `app/utils/find-assessments.js`: only if S5, S6 or S16 fail without it.
  - `tests/lib/find-assessments.test.js`: the parity test handles a doc shared by two children (S11).
  - Links to the old URL: `app/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html`, `.claude/skills/refine-a-feature/SKILL.md`, `app/routes.js` if it lists the slug.
  - `CLAUDE-AGENTS.md` "Feature assessments": one line, a feature has one assessment page for its findings and scenarios; a model opts in with `scenarios`.
- **Must not change:**
  - The other three side by side docs and the other scenarios docs (byte for byte).
  - `build-scenarios-doc.js`.
  - Every `CS-` and `V4C-S-` ID, every finding's and scenario's wording.
  - The v4 CSoC verdict: Ready for build.
  - Any prototype page.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: none (docs are not in the snapshot; it proves no prototype page moved)
  - Rebuild the other three side by side models and `git diff` shows nothing for them
  - Pages to open: `/docs/certificates-of-compliance/audits/csoc-prototype-gaps-v4`, `/assessments/v4-csoc`, `/docs` (the old page is gone from the list), the old URL (404)
  - Scenarios to walk: S1 to S16

## 6. Verification

- `npm test`: 247 passed, and all journey checks pass (20 Nov 2026).
- Copy check: ran with the commit hook.
- Snapshot compare (pages changed vs expected): 1,155 pages compared, 0 changed, as expected (docs are not in the snapshot).
- Other side by side docs: the registration, packaging data and approved people models build to the same bytes with the old and the new builder, apart from one CSS line added afterwards so IDs do not wrap. They were not rebuilt in this commit.
- Scenarios walked:
  - S1, S4: 9 Met findings removed; the register shows 8 Met, 14 Future release, 8 Resolved. Each scenario that took one over shows its ID and references under Affects.
  - S2: CS-22, CS-23, CS-26, CS-28 to CS-32 are in Good to know.
  - S3, S6: no dead in-page links on the page; `#cs-37`, `#cs-24`, `#cs-11`, `#V4C-S-054`, `#good-to-know`, `#not-blocking`, `#scenarios` and `#screens` all resolve. The build fails on a cited ID that is neither a finding nor proved.
  - S5, S14: `/assessments/v4-csoc` is Ready for build; register 8 Met, scenarios 56 Met, 3 Open question, 1 No example data, the same as the page's two tile rows.
  - S7, S8: 13 links in the requirements log repointed; the old URL returns 404; a grep for the old slug finds only the model's own slug and image paths.
  - S9: one command builds the page from both files.
  - S10: each child keeps its own `assessed`.
  - S11, S15: parity test adapted for a shared page; passes.
  - S12: see above.
  - S13: To resolve is empty and is left out.
  - S16: the Evidence table's counts are unchanged.
- Not done: the scenario table has no "Fixed on" long date format (it shows the ISO date); no scenario in this catalogue has a fix recorded.
- Commit: this one.
