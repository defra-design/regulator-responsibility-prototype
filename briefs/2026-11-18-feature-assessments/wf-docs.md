# Assessment docs inventory: app/docs (read only, 17 Nov 2026)

Abbreviations:
- **RT** means "right thing": checked against requirements, needs, pain points, the live service or legislation.
- **RW** means "right way": does the prototype work (bugs, flows, states, accessibility, conformance).
- **Gen** means generated from a file. **Hand** means hand-written.
- **ARCH** means archived.
- The "last changed" column is the last git commit. Many dates of 11-04, 11-13 and 11-17 come from bulk moves or renames, so the written date (`<meta name="artifact-date">`) is given in brackets where it differs.

## A. Assessment docs (paths relative to app/docs/)

| # | path | title | feature/area | version | lens | data sets compared | generated / hand | verdict / status stated | last changed (written) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | cdp-across-journeys/audits/allocation-build-readiness-registration-packaging-approved-people.html | Allocation build readiness: registration, packaging and approved people | v4 allocation (reg, pkg, AP lists) | v4 | both (4 gates incl. a11y, requirements trace, live FE fit) | requirements, user needs, prototype, live FE repo | Hand (ready-for-build) | **Ready for build** (checked 3 Nov) | 11-17 (11-03) |
| 2 | cdp-across-journeys/audits/allocation-prototype-gaps-registration-packaging-approved-people.html | Allocation prototype gaps: registration, packaging and approved people | v4 allocation (reg, pkg, AP) | v4 | RW (scenarios) | prototype, team decisions | Gen: `_v4-allocation-lists-scenarios.json` via `.claude/skills/ready-for-build/build-scenarios-doc.js` | all 62 scenarios work; 3 Nov gaps fixed or settled | 11-17 (11-03) |
| 3 | cdp-across-journeys/audits/cdp-option-2-1-registration-side-by-side.html | Manage registration submissions: CDP re-platform and the current service side by side | v4 registration | v4 vs live | RT | live service screens, CA reqs, user needs, pain points | Gen: `scripts/build-side-by-side.js` from `_…registration…json` | 13 screens; findings flagged met / missing / needs changing / open question; no verdict | 11-17 |
| 4 | cdp-across-journeys/audits/cdp-option-2-1-packaging-data-side-by-side.html | Manage packaging data submissions: … side by side | v4 packaging data | v4 vs live | RT | same as #3 | Gen (build-side-by-side.js) | 11 screens, flags only; no verdict | 11-17 |
| 5 | cdp-across-journeys/audits/cdp-option-2-1-approved-people-side-by-side.html | Approved and delegated people: … side by side | v4 approved people | v4 vs live | RT | same as #3 | Gen (build-side-by-side.js) | 6 screens, flags only; no verdict | 11-17 |
| 6 | cdp-across-journeys/audits/csoc-option-2-1-needs-and-gaps.html | CSoC in CDP re-platform: needs and gaps | v4 CSoC (whole) | v4 vs live and v3 main | RT | current-service reqs, live gap analysis, v3 main, user needs, pain points | Gen (build-side-by-side.js from `_csoc-option-2-1-needs-and-gaps.json`) | 17 findings to resolve (7 gaps, 2 needs changing, 5 open, 3 left out on purpose), **0 resolved**. Already a findings register / parent | 11-17 |
| 7 | cdp-across-journeys/audits/live-service-v4-gap-analysis.html | Live service against v4: gaps | v4 AP, registration, packaging, manage org | v4 | RT | live regulator service requirements (old codebase) | Hand | Met 97, Needs changing 57, Gap 40, Not carried over 14 (per workflow: AP 17/19/9/0, Reg 35/17/11/13, Pkg 23/8/12/1, ManOrg 22/13/8/0) | 11-17 |
| 8 | cdp-across-journeys/audits/error-states.html | Error states audit | all v4 journeys plus CDP production FE | v4 and CDP production | RW (content, error states) | prototype code, `waste-packaging-regulators-fe` | Hand | descriptive: 56 distinct v4 messages; no verdict | 11-17 |
| 9 | cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html | Proposed requirements for CDP replatform | all v4 areas (SUB-xx, allocation, …) | v4 | RT (status register) | requirements | Hand | Draft; per-row status approx. Done 17, Not started 10, Proposed 1 | 11-17 (10-16) |
| 10 | cdp-across-journeys/requirements/live-regulator-service-requirements.html | Live regulator service requirements | AP, reg, pkg, manage org baseline | live (old codebase) | RT baseline | `DEFRA/epr-regulator-service` @7edbd5b3 | Hand | 254 requirements; baseline, no verdict | 11-17 (11-16) |
| 11 | cdp-across-journeys/requirements/current-service-certificates-requirements.html | View certificates and statements of compliance: requirements | CSoC current service baseline | CDP production (live CSoC) | RT baseline | captured live screens | Hand (refine-a-feature) | COC-01..07, known issues; no verdict | 11-17 (11-16) |
| 12 | cdp-across-journeys/requirements/v4-allocation-lists-build-guide.html | Allocation lists: build guide | v4 allocation (reg, pkg, AP) | v4 | build guide | prototype, live FE | Hand (ready-for-build) | none | 11-13 |
| 13 | cdp-across-journeys/requirements/v4-previous-submissions-build-guide.html | Previous submissions: build guide | v4 previous submissions | v4 | build guide | prototype | Hand | **"not ready to build yet"**, hidden in prototype (4 Nov) | 11-11 (11-04) |
| 14 | cdp-across-journeys/requirements/v4-allocation-refinement.md | v4 allocation, first release: refinement pack | v4 allocation (reg, pkg, AP, CSoC) | v4 | both | requirements, log, prototype | Hand | "Prepared — 9 November 2026" | 11-11 (11-10) |
| 15 | cdp-across-journeys/flows/regulator-journeys.html | Regulator service user flows | all CDP journeys, current vs CDP design | v3 Option 2 | RT evidence | live screens, prototype | Gen (`regulator-journeys.flow.json`, userflow-diagram) | none | 11-04 (09-23) |
| 16 | cdp-across-journeys/flows/case-status-changes.md | Status changes by case type | status model: AP, reg, pkg, CSoC | v4 | RT (rules) | regulations, domain rules, decisions | Hand | "Nothing here is signed off" | 11-11 (11-10) |
| 17 | cdp-across-journeys/design-options/outcome-tabs-analysis.md | Splitting Completed by outcome: analysis | v4 list tabs, Cancelled tab | v4 | RT | prototype, decisions | Hand | recommendation: keep one tab pattern | 11-13 |
| 18 | certificates-of-compliance/audits/allocation-prototype-gaps-csoc.html | Allocation prototype gaps: CSoC | v4 CSoC allocation | v4 | both (scenarios plus requirements) | CA reqs, prototype | Gen (`_v4-csoc-allocation-scenarios.json`, build-scenarios-doc.js) | **"Verdict, 13 November 2026: not ready yet"** | 11-13 |
| 19 | certificates-of-compliance/audits/allocation-sitemap-csoc.html | Allocation sitemap: CSoC | v4 CSoC allocation | v4 | RW evidence | prototype | Gen (`allocation-sitemap-csoc.sitemap.json` and `allocation-sitemaps-extra.flow.json`, sitemap-diagram) | 16 pages and states; none | 11-13 |
| 20 | certificates-of-compliance/audits/csoc-scenarios-and-gaps.html | CSoC prototype gaps | v3 CSoC main (M1) | v3 | RW (scenarios) | state model, regs, reqs, prototype | Gen (`_csoc-scenarios.json`, build-scenarios-doc.js) | 114 scenarios, 108 working, **6 gaps waiting on decision or wording** (re-checked 20 Oct) | 11-13 (10-20) |
| 21 | certificates-of-compliance/audits/mvp-screen-sitemap.html | Accepting and cancelling certificates: every screen | v3 CSoC main MVP | v3 | RW (screens, empty and error states) | prototype screenshots | Gen-ish (`scripts/capture-mvp-sitemap.js` screenshots), hand page | none | 11-13 (07-08) |
| 22 | certificates-of-compliance/requirements/allocation-roles-and-requirements.html | Allocation: roles and requirements | allocation, all 4 sections (CSoC, reg, pkg, AP) | v4 | RT (status register) | BA reqs CA-01..14 (13 Nov), user needs, a11y | Hand | **12 of 14 met everywhere; CA-03 and CA-14 not met in every section** | 11-13 (11-11) |
| 23 | certificates-of-compliance/requirements/csoc-admin-list-refinement.md | v4 certificates admin user list: refinement pack | v4 CSoC allocation, admin list | v4 | both | CA reqs, prototype | Hand (refine-a-feature) | **Verdict "Needs team decisions"**; "Not yet refined" (13 Nov) | 11-14 (11-13) |
| 24 | certificates-of-compliance/requirements/csoc-allocation-build-guide.html | CSoC allocation: build guide | v4 CSoC allocation | v4 | build guide | prototype, live FE | Hand | none (written before the not-ready verdict) | 11-13 (11-02) |
| 25 | certificates-of-compliance/requirements/csoc-reporting-build-guide.html | CSoC reporting: build guide | v3 CSoC Cancelled tab and report | v3 | build guide | prototype | Hand | none | 11-13 (10-07) |
| 26 | certificates-of-compliance/requirements/current-year-build-guide.html | Current year component: build guide | v3 CSoC current year | v3 | build guide | prototype | Hand | none | 11-13 (10-07) |
| 27 | certificates-of-compliance/requirements/previous-years-build-guide.html | Previous years: build guide | v3 CSoC previous years | v3 | build guide | prototype | Hand | none | 11-13 (10-16) |
| 28 | certificates-of-compliance/requirements/ITERATION_1_REQUIREMENTS.html | CSoC product scope: requirements | v3 CSoC scope, rules, sorting | v3 | RT source | requirements | Hand | source, no status | 11-13 (11-04) |
| 29 | certificates-of-compliance/reference/csoc-states.html | CSoC state model | v3 CSoC data and rules | v3 | both (rules vs data) | regs, reqs, decisions, certificates.json | Gen (`csoc-states.model.json` plus `scripts/data-states/csoc.js`, model-data-states) | 19/19 rules pass; 31 of 34 scenarios have an example (15 Oct) | 11-13 (10-15) |
| 30 | certificates-of-compliance/flows/allocation-user-flows-csoc.html | Allocation user flows: CSoC | v4 CSoC allocation | v4 | RW evidence | prototype | Gen (.flow.json) | none | 11-13 |
| 31 | certificates-of-compliance/flows/csoc-scenarios.html | CSoC user flows | v3 CSoC main | v3 | RW evidence | prototype | Gen (.flow.json) | none | 11-09 (10-20) |
| 32 | certificates-of-compliance/flows/current-year-history.html | Current year history: user flow | v3 CSoC current year | v3 | RW evidence | prototype | Gen (.flow.json) | none | 11-04 (10-05) |
| 33 | certificates-of-compliance/reference/COC_TRACKER_TEMPLATE.html | CSoC tracker spreadsheet: analysis | CSoC research input | n/a | RT input | regulator tracker xlsx | Hand | none | 11-13 (10-21) |
| 34 | caseworking/compliance-checks/regulator-checklist-direct-registrants.html | Compliance checks: large direct registrants, check by check | compliance checks | n/a (research) | RT input | EA checklists, real submission | Hand | none | 11-04 |
| 35 | caseworking/compliance-checks/checklist-cross-analysis.html | Compliance checks: small and large direct registrants compared | compliance checks | n/a | RT input | EA checklists | Hand | none | 10-21 (08-04) |
| 36 | design-patterns/requirements/defra-internal-components-build-guide.html | Defra internal branding components | header, nav, footer, typeface | shared | build guide | reex prototype | Hand | none | 11-02 (08-14) |
| 37 | certificates-of-compliance/archive/allocation-build-readiness-csoc.html | Allocation build readiness: CSoC | v4 CSoC allocation | v4 | both | reqs, prototype, live FE | Hand | ARCH 13 Nov; was "Ready for build" (2 Nov); superseded by #18, #22, #23 | 11-13 (11-02) |
| 38 | certificates-of-compliance/archive/previous-years-build-readiness.html | Previous years: build readiness | v3 CSoC previous years | v3 | both | reqs, prototype | Hand | ARCH; "Ready. All four gates pass" (15 Oct) | 10-19 (10-15) |
| 39 | certificates-of-compliance/archive/cancelled-submission-logic.html | Cancelled submission logic: audit | v3 CSoC main and allocation | v3 | RW (rule conformance) | model, prototype | Hand | ARCH; 13 nonconformances (20 Jul) | 11-04 (07-20) |
| 40 | certificates-of-compliance/archive/csoc-components-option-2-and-2-1.html | CSoC components in options 2 and 2.1 | CSoC components | v3 Option 2 and 2.1 | RW (code) | templates | Hand | ARCH | 11-13 (10-16) |
| 41 | certificates-of-compliance/archive/cancelled-submissions.html | Cancelling a submission: user flow | v3 CSoC cancel | v3 | RW evidence | prototype | Gen (.flow.json) | ARCH | 11-04 (07-21) |
| 42 | cdp-across-journeys/archive/cdp-option-2-every-screen-side-by-side.html | CDP design: every screen side by side | all 7 CDP workflows | v3 Option 2 | RT | live screens | Hand | ARCH; 49 screens | 11-04 (09-22) |
| 43 | cdp-across-journeys/archive/cdp-option-2-sitemap.html | Regulator service sitemap | all 7 CDP workflows | v3 Option 2 | RW evidence | prototype, live screens | Gen (.sitemap.json) | ARCH | 11-04 (09-23) |
| 44 | registration/archive/cdp-option-2-registration-gaps.html | Registration list: gaps in the CDP design | registration list | v3 Option 2 | RT | live service | Hand | ARCH (18 Sep); 2 questions for users | 11-04 (09-17) |
| 45 | registration/archive/cdp-option-2-registration-details-gaps.html | Registration details: gaps … | registration details | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-18) |
| 46 | packaging-data/archive/cdp-option-2-packaging-data-gaps.html | Packaging data list: gaps … | packaging list | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 47 | packaging-data/archive/cdp-option-2-packaging-data-details-gaps.html | Packaging data details: gaps … | packaging details | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 48 | approved-persons/archive/cdp-option-2-approved-persons-gaps.html | Approved and delegated people list: gaps … | AP list | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-18) |
| 49 | approved-persons/archive/cdp-option-2-approved-persons-details-gaps.html | Approved and delegated people details: gaps … | AP details | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-18) |
| 50 | manage-account/archive/cdp-option-2-manage-account-gaps.html | Manage your account: gaps … | manage account | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 51 | manage-organisation/archive/cdp-option-2-manage-organisation-gaps.html | Manage organisation and approved person: gaps … | manage org | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 52 | organisation-details/archive/cdp-option-2-organisation-details-gaps.html | Organisation details list: gaps … | org details list | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 53 | organisation-details/archive/cdp-option-2-organisation-details-submission-gaps.html | Organisation details submission: gaps … | org details submission | v3 Option 2 | RT | live | Hand | ARCH | 11-04 (09-22) |
| 54 | caseworking/archive/allocation-across-processes.html | Allocation across processes: consistency audit | v3 allocation, 4 processes | v3 | RW (consistency) | prototype | Hand | ARCH; 4 decisions applied 13 Oct | 11-02 (10-13) |
| 55 | shared/archive/status-tags-registration-vs-csoc.html | Status tags audit | status tags, reg vs CSoC | v3 and live | RW (design system) | live screenshots, prototype, GOV.UK DS | Hand | ARCH | 11-04 (10-14) |
| 56 | shared/archive/architecture-review-2026-10.html | Prototype architecture review: October 2026 | code architecture | all | RW (code) | code, GDS FE, live FE | Hand (4 agents) | ARCH; "core shape is sound", 4 issues | 11-04 (10-16) |
| 57 | shared/archive/folder-and-feature-structure.html | Folder and feature structure review | folder structure | all | RW (code) | guidance | Hand | ARCH (16 Jul) | 08-23 (07-16) |
| 58 | caseworking/archive/CW_GREY_IT_FEATURE_GAPS.md | Grey IT feature gaps: research | caseworking gaps | n/a | RT | research, pain points | Hand | ARCH | 11-04 |
| 59 | caseworking/archive/spreadsheet-landscape-analysis.html | Regulator spreadsheet landscape | compliance checks | n/a | RT input | 28 regulator spreadsheets | Hand | ARCH (02 Jul) | 08-20 |
| 60 | caseworking/archive/compliance-checks-by-subject.html | What the compliance checks are for | compliance checks | n/a | RT input | EA checklists | Hand | ARCH | 08-20 (08-19) |
| 61 | caseworking/archive/checks-mapped-to-shifting-left.html | Which checks can be validated on submission | compliance checks | n/a | RT input | EA checklists, submit-data team | Gen (has generated marker) | ARCH; 41 of 70 shift left | 10-12 (08-27) |
| 62 | caseworking/archive/pom-h1-h2-comparison.html | Large direct registrants: POM checklist, H1 vs H2 | compliance checks | n/a | RT input | EA checklists | Gen (`scripts/generate-pom-h1-h2-comparison.py`) | ARCH | 08-20 (08-03) |

These were left out as non-assessment: design-options docs, patterns, problem statements, vision and product docs, guidance, journey and process maps (including archive/COC_PROCESS_MAP.html), and registration/archive/registration-list-structure.html (design options). These source data sets are not assessments but are what the audits compare against:
- caseworking/research/regulator-user-needs.html, generated from `_user-needs.json` by `scripts/generate-user-needs.js`
- cdp-across-journeys/research/rpd-regulators-pain-points.html
- caseworking/reference/CW_REGULATOR_TEAMS.md
- shared/guidance/epr-regs.md and PEPR_*.md
- certificates-of-compliance/research/atos_ur_doc.html

## B. Overlap and duplication clusters

1. **v4 allocation (reg, pkg, AP): status is held in 5 places.**
   - #1 is the build readiness check: "Ready for build", checked 3 Nov.
   - #2 lists the scenarios.
   - #22 tracks CA requirement status across all 4 sections.
   - #9 is the requirements log, with an Allocation section.
   - #14 is the refinement pack, plus #12 (build guide) and the allocation flags in #3 to #5.
   - **They conflict.** #1 says Ready, but the requirements were replaced on 13 Nov and #22 now says CA-03 and CA-14 are not met everywhere. #1 has not been re-checked.
2. **v4 CSoC allocation: 4 verdict-bearing docs, and they disagree.**
   - #18 says "not ready yet" (13 Nov).
   - #23 says "Needs team decisions" (13 Nov).
   - #37 (archived) said "Ready" (2 Nov).
   - #22 tracks requirement status.
   - Supporting docs: #24 (build guide, 2 Nov, written before the not-ready verdict), #19 (sitemap), #30 (user flows), #14 (also covers CSoC) and #6 (its screens include bulk assign and search).
   - #18 and #23 have different item lists for the same open rules.
3. **"What do we lose from the live service" for v4 reg, pkg and AP: the same question answered two ways.**
   - #7 works requirement by requirement, from #10.
   - #3 to #5 work screen by screen, with flags.
   - Findings overlap (filters, completed outcomes, CA-03). Neither cross-references the other's IDs, and neither has a verdict.
   - The same question was asked earlier for v3 Option 2 in #42 to #53 (archived).
4. **v4 CSoC right thing:** #6 already consolidates #11, #7, v3 main, user needs and pain points into one register. It is the model "parent" in the library. #8 (the CSoC CDP-production section) and #40 still sit outside it.
5. **v3 CSoC main right way:**
   - Scenarios exist twice: #29 has 34 scenarios and #20 has 114. #20 cites #29.
   - #21 duplicates screens and states shown in #31 and #32.
   - Three build guides (#25 to #27). Only previous years has a readiness verdict, and that doc is archived (#38). The rest have no verdict.
6. **Status and rule models:** #16 (v4, all case types), #29 (v3 CSoC), #55 (archived tags) and CLAUDE-REFERENCE domain rules each restate status rules.
7. **Requirement registers: 5 registers with different ID schemes.**
   - #9 (SUB-xx and others, with status)
   - #22 (CA-01..14, with status)
   - #28 (v3 CSoC business requirements)
   - #10 (254 live requirements, MOR-xx and others)
   - #11 (COC-01..07)
   - No single trace links them to user need IDs or pain points. Each doc links its own.
8. **Compliance checks:** the same EA checklists are analysed in 6 docs: #34, #35, and #59 to #62. All are inputs; none assesses a prototype.
9. **Code and structure reviews:** #40, #56 and #57 are all archived. There is no current right-way code review.
10. **Gaps in the right-way lens:**
    - **No accessibility audit exists anywhere.** The accessibility-review skill would write `audits/<feature>-accessibility.html`, but there are none. Accessibility appears only as gate 4 inside the readiness docs (#1, #37, #38).
    - No service-standard readiness docs exist (that skill writes `audits/<section>-service-standard-readiness.html`).
    - /bugs is empty: app/data/bugs has only a README.
    - #8 is the only cross-feature content or error-state audit.

## C. Feature by feature: where the latest verdict is

| Feature | Docs | Latest verdict |
|---|---|---|
| v4 allocation (reg, pkg, AP) | #1, #2, #12, #14, #22, #9, #3–5 | #1 "Ready for build" (3 Nov). Stale against the 13 Nov requirements (#22: CA-03 and CA-14 open) |
| v4 CSoC allocation | #18, #23, #22, #24, #19, #30, #14, #37 (ARCH) | #18 "not ready yet" and #23 "Needs team decisions" (13 Nov) |
| v4 CSoC (re-platform, whole) | #6, #11, #8, #9 | #6: 17 open, 0 resolved (17 Nov). No ready / not-ready verdict |
| v4 registration | #3, #7, #9, #15; ARCH #44, #45 | No verdict. #7: 35 met / 17 needs changing / 11 gap / 13 not carried over |
| v4 packaging data | #4, #7, #9; ARCH #46, #47 | No verdict. #7: 23 / 8 / 12 / 1 |
| v4 approved people | #5, #7, #9; ARCH #48, #49 | No verdict. #7: 17 / 19 / 9 / 0 |
| Manage organisation | #7; ARCH #51 | No verdict. #7: 22 / 13 / 8 / 0 |
| Manage account, organisation details | ARCH #50, #52, #53 only (Sep, Option 2) | None current |
| Previous submissions (v4) | #13; brief `2026-11-16-compare-previous-submissions` (draft) | #13: "not ready to build", hidden |
| Submission history and re-submissions | #9 (SUB-xx); design-options resubmissions-display | No assessment |
| v3 CSoC main (M1) | #20, #29, #21, #31, #32, #25–28, ARCH #38, #39 | #20: 6 gaps open (20 Oct); #29: 19/19 rules pass (15 Oct); previous years "Ready" (#38, archived) |
| Error states and content (v4 and CDP production) | #8 | Descriptive, no verdict |
| Accessibility | none | None |
| Compliance checks (direct registrants) | #34, #35, ARCH #59–62; brief `2026-11-16-compliance-checks` (draft) | No prototype assessment |
| Organisation view | brief `2026-11-12-organisation-view` (building) | No assessment docs |
| v3 allocation consistency | ARCH #54 | 13 Oct, decisions applied |

## D. How the docs are served and indexed today

**The library at `/docs`**
- `GET /docs` renders `app/views/docs-index.njk` from `buildDocsIndex()` in `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/routes.js` (about lines 763–1100).
- **Folders:** `DOCS_FOLDERS` maps each topic folder to one of 6 sections. A folder not named there is not listed.
- **Sections:** `DOCS_SECTIONS` hard-codes each section's key docs, the docs it claims from other folders, and the CSoC milestone groups (M1 / M2 / M3 with title prefixes). The sections are:
  - Users, rules and how teams work
  - CDP move & improve
  - Allocation (key docs #2 and #1)
  - Certificates of compliance
  - Caseworking
  - Design system and prototype how-to
- **Ordering and cards:** within a section, docs are ordered newest first by the `artifact-date` meta. The card summary comes from the meta description or an HTML comment.
- **Archive and renames:** archived docs appear at `/docs#archive`. `DOCS_RENAMED` holds about 20 old-to-new filename redirects; `/docs/:filename` does legacy 301s.
- **Briefs:** a Briefs card on the index groups `briefs/*.md` by frontmatter status (Not started / In progress / Complete). Each brief is served at `/docs/briefs/:file`.
- **Serving a doc:** `GET /docs/:topic/:type/:file` sends HTML raw, with chrome added by `app/lib/docs-chrome`, and renders `.md` through `app/lib/docs-markdown`.
- **Editing:** `POST /docs-editor/save` saves in-page edits.
- **Navigation:** `app/lib/navigation.js` has four items: Notes and thinking, Change log, Build guides and Patterns.

**Other index pages**
- **`/build-guides`:** `app/utils/find-build-guides.js` scans `app/docs/*/requirements/*-build-guide.html`, which are excluded from the docs index. There are 7 guides (#12, #13, #24–27, #36).
- **`/changes`:** curated records in `app/data/changes/*.json` (112 files including the README) plus `app/data/changelog.json`, with `/changes/theme/:slug`. `milestones.json` holds no doc links.
- **`/bugs`:** `app/utils/find-bugs.js` reads `app/data/bugs/*.json`, which is empty.

**Generators**
- `.claude/skills/ready-for-build/build-scenarios-doc.js` builds the scenarios and gaps docs (#2, #18, #20) from `_*-scenarios.json`.
- `scripts/build-side-by-side.js` builds #3–6.
- The sitemap-diagram skill builds sitemaps from `.sitemap.json`.
- The userflow-diagram skill builds flows from `.flow.json`. The flow-recorder route in `routes.js` writes `flows/<slug>.flow.json`.
- The model-data-states skill and `scripts/data-states/csoc.js` build #29.
- `scripts/generate-user-needs.js` and `scripts/generate-journey-maps.js` build the user needs and journey map pages; Python scripts build #62 and the process maps.

**Where each skill writes, and why it sprawls**
- ready-for-build writes `audits/` scenarios and gaps plus a readiness doc, and `requirements/<feature>-build-guide.html`. Its verdict goes at the top of the scenarios and gaps doc.
- refine-a-feature writes `requirements/<feature>-refinement.md`, `current-service-<feature>-requirements.html` and `audits/_<slug>.json` (a findings register).
- accessibility-review writes `audits/<feature>-accessibility.html` (none exist).
- service-assessment-check writes `audits/<section>-service-standard-readiness.html` (none exist).
- model-data-states writes to `reference/` and points at `app/views/states/`, which does not exist.
- **No skill writes a parent or summary doc per feature.** Verdicts land in different doc types: the readiness doc, the gaps doc and the refinement pack.

**Agents with no stored output:** `.claude/agents/` qa-reviewer, data-auditor, doc-reviewer and design-reviewer report in chat only. `.tmp/component-audit/` (findings, inventory and overrides CSVs) is a loose audit outside the library.

I did not check: whole doc bodies (only the head and verdict lines), whether `.tmp/component-audit` is tracked, and the exact count of statuses in the requirements log, which is approximate (regex). Risk: the "Ready" verdicts in #1, #37 and #38 predate the 13 Nov requirements change, so they should not be relied on without a re-check.