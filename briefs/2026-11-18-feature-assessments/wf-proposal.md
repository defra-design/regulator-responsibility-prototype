# Proposal: one parent assessment per feature, rolled up into one status page

Read only. Nothing was edited. I checked the dates, verdicts and staleness below myself, using `artifact-date` metas, `git log` on `app/views/v4`, `app/routes/v4`, `app/lib/v4`, `app/lib/data`, `app/lib/state` and `app/views/v3/certificates-of-compliance/main`, plus the commit times of the docs.

## 1. The model

Each feature gets one **parent assessment**: `app/docs/<topic>/audits/<feature>-assessment.html`, served at `/docs/<topic>/audits/<feature>-assessment`. It is generated from `_<feature>-assessment.json` in the same folder. This uses the existing `audits/` type, so no new folder is needed.

The JSON lists:
- the feature's prototype `paths`
- its **child** docs, each tagged `right-thing` or `right-way`
- its **evidence** links (build guide, refinement pack, flows, sitemaps, briefs, change records)

**What each child carries.** Two head metas sit next to the `artifact-date` it already has:
- `assessment-open`: the number of open items, 0 when clear
- `assessment-summary`: one line

A shared child can carry one count per section, as `assessment-open-<section>`.

**What the generator does.** A new `build-assessment.js`, kept beside `build-scenarios-doc.js` in ready-for-build, reads the metas and dates. It then counts the commits to `paths` made after each child's date (`git log`). From that it writes one verdict:
- Each lens is **Not assessed** (a required child is missing), **Open: N**, **Re-check** (clear, but there are prototype commits since) or **Clear**.
- Overall is **Ready for build** only when both lenses are Clear and nothing is stale. Otherwise it is **Not ready**.

The same run writes the at-a-glance index, `app/docs/shared/overview/assessments.html` [working title "Assessment status"]. It shows one row per feature with: both lens states, the verdict, the date, commits since, and what is missing.

**How the rules stay sound:**
- Nobody types a verdict or count by hand into a parent.
- Children keep their own vocabularies. Open items are counted as follows:
  - findings registers: gap + change + question
  - scenarios: gap
  - states: failing rules
  - accessibility: open failures
- Above the parents, service-assessment-check reads parents, not children.

## 2. Child doc types (fixed list of 5; everything else is evidence or a source)

| # | Child | Lens | Data sets | Produced by | Existing equivalents |
|---|---|---|---|---|---|
| C1 | **Old against new findings register.** One per feature, and required. It holds one row for each relevant agreed requirement, user need ID, RPD pain point and live service requirement, plus the live screens and code and the earlier design | Right thing | requirements logs, `_user-needs.json`, rpd-regulators-pain-points, live-regulator-service-requirements, `~/capture-a-site` screens, live code, v3 main | refine-a-feature step 2 → `_<slug>.json` → `scripts/build-side-by-side.js` | #3, #4, #5 (side-by-sides that do not yet have `findings`), #6 (already this shape), #7 (to be folded in), #22 (CA status, shared child) |
| C2 | **States and rules.** Optional; only where status logic matters | Both: law against rules, data against rules | `shared/guidance` regs, decisions, mock data | model-data-states → `*-states.model.json` → `data-states.js` | #29 |
| C3 | **Scenarios and gaps**, required. **This is the bug register.** Broken flows, error and empty states, data states, persona views, and qa-reviewer, route-checker and persona-journey-tracer findings worth keeping all go in as `gap` scenarios | Right way | code, routes, the running prototype | ready-for-build → `_<feature>-scenarios.json` → `build-scenarios-doc.js` | #2, #18, #20 |
| C4 | **Accessibility (WCAG 2.2 AA)**, required | Right way | the running prototype, njk, Sass | accessibility-review → `audits/<feature>-accessibility.html` | none |
| C5 | **Content and front-end conformance**: error messages, design system, fit with the live front end. A shared child with a section per feature | Right way | prototype copy, `waste-packaging-regulators-fe`, GOV.UK DS | ready-for-build "Fit the front end" + content-designer | #8 error-states |

**Not children.** These are linked from the parent, have no verdict and stay where they are:
- **Sources:** #9 requirements log, #10, #11, #28, user needs, pain points, regs.
- **Evidence:** build guides #12, #13, #24–27; refinement packs #14, #23; flows and sitemaps #15, #19, #21, #30–32; rules reference #16; design analysis #17; briefs.

Refinement packs and build guides **drop their own verdict lines** and link to the parent instead. Today #13 says "not ready to build" and #23 says "Needs team decisions".

## 3. Current state (17 Nov 2026)

"Commits since" counts commits to v4 or v3 paths after the child's date, taken from git log.

| Feature | Parent (proposed) | Children that exist | Latest verdict | Stale | Missing |
|---|---|---|---|---|---|
| v4 allocation: registration, packaging, approved people | `cdp-across-journeys/audits/v4-allocation-lists-assessment` | C3 #2 (3 Nov, 62 scenarios); C1 #22 (CA, 11 Nov) | #1 "Ready for build" (3 Nov), **not valid**. The requirements were replaced on 13 Nov, and CA-03 and CA-14 are open | **Yes.** About 40 v4 commits since 3 Nov, including: Assigned tab became two tables (12 Nov); approved people admin list dropped its status column and Completed tab (16 Nov); people pickers and bulk assign oldest first (17 Nov) | C4, C5 section |
| v4 CSoC allocation | `certificates-of-compliance/audits/v4-csoc-allocation-assessment` | C3 #18 (13 Nov, 157 scenarios); C1 #22 | **Not ready** (#18, 13 Nov). #23 disagrees on the item list | **Yes.** 7a13f16f and 1b0dafbe (17 Nov) change pickers and bulk assign | C4 |
| v4 CSoC, whole re-platform | `cdp-across-journeys/audits/v4-csoc-assessment` | C1 #6 (17 Nov 15:42: 17 open, 0 resolved); C5 #8 | Open: 17 | No. d3cd3614 and ea6ec481 come before #6's commit | C3 for lists and details (only allocation has one), C4 |
| v4 registration | `cdp-across-journeys/audits/v4-registration-assessment` | C1 #3 (17 Nov, flags but no `findings` yet); #7 section (17 Nov: 17 needs changing + 11 gap; 13 not carried over still need a decision); C5 #8 | None | Mostly fresh. 730bb113 (16 Nov) comes before #3's last edits | C1 register (fold #7), C3, C4 |
| v4 packaging data | `…/v4-packaging-data-assessment` | C1 #4 (16–17 Nov); #7 (8 needs changing + 12 gap, 1 not carried over); C5 #8 | None | Check 7cd14e59 (16 Nov) against #4's 16 Nov edits | C1 register, C3, C4 |
| v4 approved people | `…/v4-approved-people-assessment` | C1 #5 (16 Nov); #7 (19 needs changing + 9 gap); C5 #8 | None | **Likely.** 9efc88e8, e0872b1b, fe7da67c and 24257acd (16 Nov) changed the lists | C1 register, C3, C4 |
| v4 organisation view, manage organisation and manage account | `…/v4-organisation-assessment` | #7 manage org section (13 needs changing + 8 gap); brief `2026-11-12-organisation-view` (building) | None | n/a | C1 register, C3, C4. Manage account has nothing |
| v4 submission history and previous submissions | `…/v4-submission-history-assessment` | none. #13 is evidence | #13: "not ready to build" (4 Nov), hidden | **Yes.** It moved behind one flag and got its own page (13–16 Nov) | C1, C3, C4 |
| v3 CSoC main (M1) | `certificates-of-compliance/audits/csoc-main-assessment`, **only if it is still going to implementation (Q1)** | C3 #20 (20 Oct: 6 gaps); C2 #29 (15 Oct: 19/19 rules pass) | Open: 6. #38 "Ready" is archived | **Yes.** On 9 Nov: Cancelled tab behind a toggle, 20 rows a page, sort by time | C1, C4 |
| Compliance checks | no parent until a prototype exists | research inputs only (#34, #35) | n/a | n/a | n/a |

Accessibility is **Not assessed for every feature**, so no feature can honestly be "Ready" today.

## 4. Mapping of every existing assessment doc

**Keep as a child.** These stay put, so no URL changes:
- #2 → C3 of allocation lists
- #3 / #4 / #5 → C1 of registration / packaging / approved people. refine-a-feature adds `findings` to the existing `_cdp-option-2-1-*-side-by-side.json` rather than writing a new register.
- #6 → C1 of v4 CSoC
- #8 → C5 for every v4 parent; add `assessment-open-<section>` per journey
- #18 → C3 of CSoC allocation
- #20 → C3 of v3 main. **Before any rebuild, set `doc.slug: "csoc-scenarios-and-gaps"` in `_csoc-scenarios.json`.** Otherwise the rebuild writes `csoc-scenarios.html`, which collides with `flows/csoc-scenarios`.
- #22 → C1 of both allocation parents, with hand metas for CA rows not met
- #29 → C2 of v3 main

**Merge, then archive:**
- #7 → fold each section's gap, needs-changing and not-carried-over rows (with MOR-style IDs) into the four C1 registers. Then archive it to `cdp-across-journeys/archive/`; the archive 301 covers old links. Until the fold is done, it stays a shared child with per-section metas.

**Archive now:**
- #1 → `cdp-across-journeys/archive/`, superseded by the v4-allocation-lists parent. Remove it from `DOCS_SECTIONS.allocation` and grep for links to it. The skill already bans these docs.

**Evidence.** These stay put and lose any verdict line: #12, #13, #14, #15, #16, #17, #19, #21, #23, #24–27, #30–32.

**Sources.** No change: #9, #10, #11, #28, #33–35, #36. #36 is design-patterns, not a feature.

**Already archived.** #37–62: no change.

**Index.** Replace the **Allocation** section in `DOCS_SECTIONS`, which holds only #1 and #2, with an **Assessments** section [working title]:
- `key`: the index plus the 8 parents
- add `allocation: 'assessments'` to `DOCS_TOPIC_ALIASES`
- add the CSoC allocation parent to the M2 group, and the v3 main parent (if Q1 says yes) to the M1 group

Folders and URLs do not change.

## 5. Skill and agent changes

The number of skills stays at 15. No skill is added.

**ready-for-build owns the parent** and is the entry point.
- Description: add the triggers "assess this feature", "where are we up to", "is the prototype doing the right thing / the right way".
- New section after "Input", **"The feature's assessment"**. It does four things:
  1. Find or create `_<feature>-assessment.json` (schema: `feature`, `paths`, `children[{lens,type,doc,section?,required}]`, `evidence[]`, `note`).
  2. Run the missing or stale children in this order: C1 via refine-a-feature step 2 only, C2 via model-data-states where status logic applies, C3 here, C4 via accessibility-review, C5 here plus content-designer.
  3. Run `npm run assessments`.
  4. Report the parent's verdict.
- Gate 3 reads C1 and Gate 4 reads C4, instead of re-checking.
- Output: the verdict lives in the parent. `doc.summary` becomes the child's `assessment-summary`. Delete every mention of a separate readiness doc.
- Re-check: change `result: "removed"` to "delete the scenario". This matches memory `feedback-removed-scenarios-delete`.
- File table: use the `<area>-prototype-gaps` naming and make `doc.slug` required.
- Build guide: link the parent, and carry no verdict.
- `build-scenarios-doc.js`: emit the two metas, and fail when `doc.slug` is missing.
- Add `build-assessment.js`, with a `--check` flag that only verifies children exist and the JSON is valid.

**refine-a-feature** produces C1.
- Step 1: start from the parent.
- Step 2: C1 must hold a row for every relevant requirement ID, user need ID, RPD pain point and live-service requirement. This enforces the pain-points memory. Write into the feature's existing `_…json`.
- Step 8: register the child in the parent and rebuild.
- The pack stays in `requirements/` as evidence, with no verdict.
- `build-side-by-side.js` emits metas: open = gap + change + question findings, or the missing/change/question flags when there is no register.

**accessibility-review** produces C4. Report step: add the metas and register the report in the parent.

**model-data-states** produces C2.
- `data-states.js` emits open = the number of failing rules.
- Fix the stale `app/views/states/` path.

**service-assessment-check**:
- In "Gather the evidence", read `*-assessment.html` parents instead of the `*build-readiness*` glob.
- Drop the archived CSoC readiness reference.

**brief**, Verify and Close: if the feature has a parent, run `npm run assessments` and report what went stale.

**Agents:**
- qa-reviewer, persona-journey-tracer and route-checker: when a finding is a real bug, offer to add it as a `gap` scenario to the feature's C3. Otherwise keep it in chat.
- data-auditor: retarget from `submissions.json`, `team-config.json` and `sla-config.json` to `app/lib/data/` and `app/lib/state/`. This is housekeeping.
- design-reviewer and content-designer: no change.

**Publishing:** bump prototype-checks and refine and run `scripts/package-skills.js` with the full review and new-kit test routine. The script is repo-neutral: it reads metas and git, and the index path comes from the skill's first-time setup.

## 6. CLAUDE.md, CLAUDE-AGENTS.md and memory

**CLAUDE.md**, under "Workflow and agents", add one bullet:
> **Assessments → the feature's parent.** Every audit, gap analysis, scenarios catalogue, accessibility report or requirement check is a child of one feature's parent assessment (`app/docs/<topic>/audits/<feature>-assessment`), listed in its `_<feature>-assessment.json`. Update the child; never start a parallel doc. A finding that fits no child stays in chat. Verdicts live only in the parent, generated by `npm run assessments`.

In stage 7 (Verify), add: "rebuild the feature's assessment".

**CLAUDE-AGENTS.md:**
- Rewrite rule 2 so ready-for-build, accessibility-review, refine registers and model-data-states output count as children of a parent, not as "evidence for the build guide". Build-readiness docs stay banned.
- Add a short section "Feature assessments" with the C1–C5 table and the roll-up rule.
- In the pre-stakeholder panel, add "results that are bugs go to C3".

**Memory, add:**
- `project-feature-assessments.md`: the model, the 5 child types, the metas, the rule that verdicts are only generated, and the index path. Add it to MEMORY.md under Architecture.

**Memory, update:**
- `feedback-readiness-docs-non-technical`: in "one home per fact", add "parent: the verdict", and say that packs and guides carry no verdict.
- `project-scenarios-and-gaps-in-ready-for-build`: `<area>-prototype-gaps` naming, `doc.slug` required, and the csoc trap.
- `feedback-pain-points-primary-research-only`: add rpd-regulators-pain-points, and fix the CW_GREY_IT path to `caseworking/archive/`.
- `reference-rpd-regulators-pain-points`: enforced through the C1 rows.
- `project-allocation-agreed-requirements`: #22 is C1 for both allocation parents.
- `project-build-guides`: no verdict; links the parent.
- `reference-claude-skills-repo`: the new versions.

**Housekeeping found in passing:**
- Delete or rewrite `project-change-themes`; the folder and theme are gone.
- Fix the "Recording changes" location in `project-change-log-system`; it now lives in CLAUDE-AGENTS.md.
- Fix the map count in `project-regulator-journey-maps`.
- Index the two unindexed memory files.

## 7. Migration steps, smallest and safest first

1. **Rules only:** the CLAUDE.md bullet, the CLAUDE-AGENTS.md rule 2 and the memory files. This stops new sprawl immediately. Verify with `npm test` and by grepping for the rule text.
2. **Child metas from the generators:**
   - Edit `build-scenarios-doc.js`, `build-side-by-side.js` and `data-states.js`.
   - Set `doc.slug` in `_csoc-scenarios.json`.
   - Rebuild #2, #3–6, #18, #20 and #29.

   Verify: `git diff` shows only `<meta>` lines in the heads, `build-scenarios-doc.js --check` passes, and `npm run data-states` passes.
3. **Hand metas** on #7, #8 and #22, including per-section ones. Verify by grepping `assessment-open` across `app/docs`.
4. **Add `build-assessment.js`, the npm script `assessments`, 8 parent JSONs and the index.**

   Verify:
   - each `/docs/<topic>/audits/<feature>-assessment` and `/docs/shared/overview/assessments` returns 200
   - for allocation lists, commits-since matches `git log --since=2026-11-03 -- app/views/v4 app/lib/v4 app/routes/v4`
   - add `assessments --check` to `npm test`; it checks for missing child files only, never staleness
5. **Index and archive, in one commit:**
   - Assessments section in `DOCS_SECTIONS` and the `allocation` alias
   - move #1 to the archive
   - grep the `allocation-build-readiness-registration` slug and fix every link to it, including the skill text

   Verify: `npm test`, `/docs` renders, `/docs#assessments` works, and the old #1 URL 301s to its archive copy.
6. **Skill and agent edits from section 5.** Then package, bump versions and run the new-kit test. Verify a dry run of "assess v4 approved people" creates no new doc besides the C3 and C4 children.
7. **Re-check the stale features.** These are real assessment runs:
   - allocation lists: C3 re-check, then C4
   - CSoC allocation: C3 re-check
   - then C3 and C4 for registration, packaging, approved people and v4 CSoC
8. **Fold #7 into the four C1 registers,** then archive #7 and remove its metas. Verify that each parent's C1 count equals that section of #7 before archiving.
9. **Optional:** retire the empty `/bugs` route and `app/data/bugs/` (Q3).

## 8. Open questions for the user

1. **Feature list.**
   - Are the 8 v4 parents right? This includes combining organisation view, manage organisation and manage account into one.
   - Is v3 CSoC main still going to implementation and so needs a parent? Or is it now the built reference, which only feeds v4 CSoC's C1?
2. **Does staleness block "Ready for build"?** That is, Ready needs no prototype commits to the feature's paths since each child's date. I recommend yes.
3. **Is accessibility (C4) required for Ready?** I recommend yes. Every feature then shows "Not assessed" until a report exists.
4. **Retire `/bugs`?** Prototype bugs would live only as C3 gap scenarios, and differences between production and the prototype as C1 findings.
5. **Index placement.** Should "Assessments" replace the Allocation tab and be the first tab on `/docs`?

**Not checked:**
- I read only the head and verdict lines of the docs.
- I did not run `--check` or `refresh-flow --check`.
- For packaging and approved people, the exact order of commits within 16 Nov is unconfirmed.

**Risks:**
- The parent's commits-since count reads `git log`, so it must be generated locally; Heroku has no `.git`.
- Hand metas on #7, #8 and #22 can drift until #7 is folded in.