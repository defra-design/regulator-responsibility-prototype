---
title: Allocation by region
status: done
started: 2026-11-19
area: v4 allocation
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Allocation by region

## 1. Context and goal

- **Problem and trigger:** (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped)
  - Write a brief for allocation by region
  - For long list of people to allocate, can we do dropdown with search or just search?
  - H1 to be allocated along with Reg
  - Lets try and do this within registration. Can we just include a tasklist? (Registration, Fees, Packaging) — the task list itself is in `2026-11-19-registration-task-list.md`
  - (user note, 26 Nov 2026, verbatim) allocation by region - regional teams get submissions based on their area and they then allocate out to the team that works this. This would rquire roles being set in the service to udnerstand who is in which region. but need to explore how esle we can achieve this attribution
  - (user, 27 Nov 2026, verbatim) stakeholders wont use it just in the current form whihc is allocate from a list. The prmary need is to allocation by region. So submissions come in tagged with a region, they can assigned to a regional lead or team and they select them. so there is mapping between region eg north west, north east etc and a team tagged with that region. This means that regulators work on the assessment, then if an audit takes place they will also go on the audit as they have the context. This featurre requires further work taggiing submissions and users, or perhaps organising submissions by region if we dont want to do it by role.
  - (user, 27 Nov 2026, verbatim) I would like this to be a feature flag in v4 and only apply for packagaing and registration
  - (user, 27 Nov 2026) The person who does the submission assessment will usually do the audit later, but not always.
  - One-pager written 27 Nov 2026 and moved to Confluence (not in the repo).
- **Who:** the v4 admin user (the role who assigns and allocates all), EA, England. Basic users see no change.
- **User needs:** CWM-06 (assign submissions to an area team), CWM-18 (workload by geographical area), CWM-03 (who worked on a producer last), CWM-09 (allocate on location; devolved regulator). All four "No" for region (user, 27 Nov 2026: "we have no concept of region right now").
- **Evidence:** PP-23 (team leader adds new registrations to the allocations spreadsheet by hand). ALC-D04 in `app/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html` (area teams logged as future release, 18 Nov 2026). EA DR tracker (`app/assets/spreadsheets/Grey IT spreadsheets/EA/26_02_18_2026 DR Tracker blank - Allocations.xlsx`): Background!K1:K10 lists 10 areas (East Anglia, East Midlands, SE - Central East, SE - Central West, SE - South, South West, North, North West, West Midlands, Yorks & Humber), used only by the "Area" column on H2 POM; Reg and H1 POM have no area. EA small producer tracker (`26_02_05_New 2026 Small producer tracker - Allocations.xlsx`): no area. EA checklist (`app/docs/caseworking/compliance-checks/regulator-checklist-direct-registrants.html:205`): "speak to Cath/Kayleigh about potentially reallocating this to the auditing officer". Related briefs: `2026-11-17-v4-people-picker.md` (done: A-Z, 90 people and a search), `2026-11-19-registration-task-list.md`. Agreed requirements CA-01 to CA-14 (13 Nov 2026).
- **Outcomes:** with the flag on, the admin user can narrow the registration and packaging data lists to one region and assign that region's submissions, instead of scanning one national list.
- **Done looks like:** with the flag on, the admin user filters registration or packaging data to one region (for example North West), sees only that region's submissions on every tab, and each detail page shows the producer's region. With the flag off, every page is as it is today.
- **In scope:** design option 1 — a v4 feature flag; a Region column and a region filter on the admin user's registration and packaging data list tabs (all lanes); a Region row on registration and packaging data details; region worked out from each producer's registered postcode into one of the 10 EA areas.
- **Out of scope:** CSoC and approved people (user, 27 Nov 2026); basic user pages (user: "No change for them"); Team workload and the allocation panel (user: "without the team workload components"); the audit follow-on (audits not modelled in v4); design option 2, auto-allocation by matching producer and caseworker area (user, 27 Nov 2026: "Record it, build later" — its own brief when started); Wales, Scotland and Northern Ireland regions (both v4 personas are EA; no source for devolved areas).
- **Constraints:** v4 only, never v3. Flag off by default, held in the session like the other home-page flags. With the flag off, the snapshot compare shows no change. Allocation stays within the regulator's own nation. Sorting, paging and tabs stay server-side (`app/lib/v4/server-list.js`).
- **Data:** no new stored field. Region is derived from `registeredAddress` postcode in `app/data/organisations.json` (532 orgs), the way `app/lib/v4/regulator-nation.js` derives nation. Every one of the 10 areas should have submissions on Unassigned. Packaging data takes the producer's region, so H1 and H2 match registration.
- **Decisions already made:** Regulators allocate only within their own nation; v4 allocates by producer, packaging H1 follows registration and H2 is separate (earlier decisions in memory `project-v4-regulator-nation-pools`, `project-v4-producer-level-allocation`). To confirm: how "region" relates to nation.
  - (user, 27 Nov 2026) A feature flag in v4, for registration and packaging data only. CSoC and approved people are not affected.
  - (user, 27 Nov 2026, answers) Admin user: "All regions, filter by region" — same lists as today plus a Region column and a region filter; assignment stays person by person; organises submissions by region without tagging users. Basic user: "No change for them". Audit follow-on: "Out of scope" (audits are not modelled in v4).
  - (user, 27 Nov 2026, answers) Region data: "Work out from postcode". Where: admin user list tabs, and registration and packaging data details. Done (verbatim): "lets only apply this to the role who can assign and allocate all without the team workload components. The goal is having the ability to filter submissions by region. This is one option, a future option will be doing allocation in bulk by distributing to teams based on where there area is set to. We can do this by knoing producer and caseworker area, then we can do some auto allocation which them automacially matches them in a workflow. we can do this as a second design option"
  - Future design (user, 26 Nov 2026, verbatim): roles and teams "should be set in entra ID"; "correct assignment is per case and task"; "all seprate but h1 packagaing data should be linked to registration and assigned autimaclly to whoever was assigned to the reg case". This replaces producer-level allocation for future design; the built v4 pages still allocate by producer. Whether basic users assign themselves work is an "open quesiton about future option".
  - Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo). Its pools are agency + team + case type, with several teams in an agency and team membership held in Entra ID. It has no "region".
  - Teams (user selected "Teams only", 26 Nov 2026): design for several teams in a nation; no cross-nation view for senior roles. Open questions for the architect: `app/docs/cdp-across-journeys/requirements/case-management-alignment.md` (Q2, Q7).
- **Assumptions:**
  - **Assumption:** the postcode-area-to-EA-area mapping is ours; the EA's own rules for setting a producer's area are not known (no tracker tab records area for registration).
  - **Assumption:** a compliance scheme takes its operator's registered address.

**Next design option (recorded, not built):** option 2 — bulk allocation by distributing to regional teams. Needs each producer's area and each caseworker's area; the system then matches them in a workflow and allocates automatically (user, 27 Nov 2026). Its own brief when started.

**Clarity (27 Nov 2026):** Goal and outcomes 0.9 · Users and evidence 0.8 · Scope 0.8 · Data and rules 0.7 · Done 0.8 — all at minimum.

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Flag turned on or off mid-session, with a region filter already in the URL | Flag off hides the column, filter and detail row, and the stored region is ignored, never half-applied. Flag on again starts with no filter | `app/routes/v4/cdp-migration.js:1739-1746`; Q5 (filter held in the session) |
| S2 | Flags form saved with only the region box ticked | The POST rewrites every flag from the ticked boxes; the new flag follows the same rule and the home page box shows its state | `cdp-migration.js:1741-1744` |
| S3 | Region filter, then switch tab | The filter carries across all four tabs; each tab's count is that region only | `cdp-migration.js:233, 1926` (tab links carry only `producer-type` and `reg-search` today — gap) |
| S4 | Region filter, then sort or page | Sort and page links keep the filter; filtering runs before `serverList`, so page count and clamping use filtered rows | `app/lib/v4/server-list.js:52-65`, `cdp-migration.js:240` |
| S5 | Region filter plus search | Search stays national: it finds any England submission and each result shows its region (user, Q1) | `cdp-migration.js:1932-1944` |
| S6 | Tick rows on a filtered Unassigned tab, then Assign, Assign to me or Unassign | Only the ticked rows change | `app/lib/v4/allocation-layer.js:570-575` |
| S7 | Bulk assign by count, nothing ticked, from a filtered list | The pool is the filtered region only: assign 5 hands out 5 North West submissions (user, Q2) | `allocation-layer.js:419-427` (pool falls back to the whole lane — gap) |
| S8 | Assigning removes a row from filtered Unassigned | Row moves to Assigned to team or Assigned to me, same region; Unassigned count drops; an emptied region shows the empty state | `allocation-layer.js:437-459` |
| S9 | A re-submission arrives for a producer | Takes the producer's region, so original and re-submission sit in the same filter | `cdp-migration.js:277-280`. **Assumption:** region is per producer (orgId) |
| S10 | Producer's registered postcode changes | Region is worked out on each load, so it moves with the postcode; a move out of England leaves the pool | `app/lib/v4/regulator-nation.js:33-38`. **Assumption:** nothing stored |
| S11 | Address on the details page differs from `organisations.json` | List and details both use the organisation's address, as nation does, so they always match (user, Q6) | `organisation-summary.njk:34` vs `regulator-nation.js:15-20` (two sources — gap) |
| S12 | Packaging data H1 and H2 for one producer | Both show the producer's region, the same as registration | Brief section 1 Data; memory `project-v4-producer-level-allocation` |
| S13 | Compliance scheme lane | Region from the operator's registered address; members ignored | Brief section 1 **Assumption** |
| S14 | Postcode with no area (missing, malformed, unknown outcode) | Fixed in mock data: every England producer maps to a region, so this never shows (user, Q4); Welsh, Scottish and NI postcodes are already outside the pool | `regulator-nation.js:33-38`; memory `reference-empty-state-styling` |
| S15 | A region with zero rows on a tab | The tab's empty state, filter and tabs still shown, a way to clear the filter | **Assumption** |
| S17 | Export (Excel and CSV) with a region filtered | Still the whole lane, with a new Region column (user, Q3) | `cdp-migration.js:1928, 1966` |
| S18 | Filter to North West on Large, then switch lane, or move between registration and packaging data | North West stays selected on every lane and both lists until cleared (user, Q5) | User, 27 Nov 2026 |
| S16 | Flag off; basic user; details reached from search or a direct URL | Flag off: snapshot compare shows no change. Basic user: no Region anywhere. Details show the Region row whatever route led there | Brief section 1; `allocation-layer.js:557-563` |

**Gotchas:**
- Filter before `allocationListLocals` changes tab counts and the Completed 12-month cutoff; after leaves counts national (`cdp-migration.js:189-224`). Filter before.
- Team workload and the allocation panel stay national (out of scope), so under `?view=future` the admin user may see a national "to allocate" above a filtered list.
- The postcode mapping is ours; the EA's name for a producer's area may not match.
- Registration and packaging data use different search params; add the filter param to both.
- Sorting by Region needs a new entry in `REG_SORT_COLUMNS` and the packaging equivalent; `parseSort` drops unknown columns silently.
- The v4 allocation scenarios catalogue (`_v4-allocation-lists-scenarios.json`) has no region rows.

**Complexity (business analyst):** Medium. One derived value touches 2 lists × 4 tabs × 3 lanes, plus details, search, bulk assign and export. The risk is the filter being dropped on tab, sort, page, search and bulk links, not the mapping.

**Questions for the team:**
All answered by the user, 27 Nov 2026:
- Q1. Does search obey the region filter? — "Search stays national".
- Q2. Does bulk assign by count draw only from the filtered region? — "Only the filtered region".
- Q3. Does the export follow the filter? — "Whole lane, add Region".
- Q4. Where do producers with an unmapped postcode go? — "Fix in mock data".
- Q5. Does the filter stay when the admin user changes lane? — "Stays across lanes" (and across registration and packaging data, until cleared).
- Q6. Which address decides the region? — "Organisation's address".

## 3. Approach

- **Existing component or pattern to reuse:** no filter component in `defra-internal-frontend` (its components: search, tabs, sorting header, pagination, sub navigation and others). `app/docs/cdp-across-journeys/design-options/list-filters.html` already explores five list filter layouts; A is new, B is its Option 2 (quick links). The flag joins the home page feature flags (`POST /v4/feature-flags`).
- **Reuse across journeys or keep isolated:** one include shared by the registration and packaging data lists only.
- **One region at a time** (user, 27 Nov 2026).
- **Next step (user, 27 Nov 2026):** "do a design options doc first, then once agreed build one". A and B go into the list filters design options doc as the "Region filter" round (`app/docs/cdp-across-journeys/design-options/list-filters.html#region`), also listed under Allocation (user, 30 Nov 2026: all filter options in one doc); the user picks one; only that one is built.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One Region dropdown with all regions and the 10 areas, and an Apply button, beside the search | | **Yes** (user, 30 Nov 2026) |
| B | A row of quick links, all regions then each area with its count, the current one marked (list filters Option 2) | | No |
| Not taken | Filter panel above the tabs (list filters Option 1) with one Region radio group, Apply and Clear, and a removable tag | Was recommended | No |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Home page (`app/views/index.njk`) feature flags | Checkbox label | Filtering submissions by area | User, 27 Nov 2026; capital first word and "area" (user, 30 Nov 2026) |
| Home page feature flags | Checkbox hint | Admin user only. Adds an Area filter and column to registration and packaging data lists. | Content designer option 1, chosen by the user (30 Nov 2026) |
| Registration and packaging data lists (A) | Dropdown label | Filter by area | User, 30 Nov 2026 |
| Registration and packaging data lists (A) | First choice | All areas | Content designer, "area" (user, 30 Nov 2026) |
| Registration and packaging data lists (A) | Button | Apply filters | Proposed by content designer, from `app/docs/cdp-across-journeys/design-options/list-filters.html:147` (MoJ filter pattern); no change asked (user, 30 Nov 2026) |
| Registration and packaging data lists, every tab | Column header | Area | User, 30 Nov 2026 |
| Registration and packaging data details | Summary row label | Area | User, 30 Nov 2026 |
| Lists (choices and cells), details (row value) | Area name | East Anglia | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | East Midlands | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | SE - Central East | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | SE - Central West | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | SE - South | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | South West | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | North | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | North West | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | West Midlands | EA DR tracker, Background tab K1:K10 (verbatim) |
| Lists (choices and cells), details (row value) | Area name | Yorks and Humber | EA DR tracker, Background tab K1:K10, with "and" (user, 30 Nov 2026) |

No clear filter link: "All areas" clears it (content designer, from `list-filters.html:206`).

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check (27 Nov 2026), decided by the user (30 Nov 2026):**
- Flag label lower case → capital first word.
- "Region" or "Area" → "Area" everywhere (the EA tracker's word).
- "Yorks & Humber" → "Yorks and Humber".
- Option A is a dropdown, where the project rules prefer radios → a dropdown is fine: the users are regulators who use the service every day, not citizens.

## 5. Plan

Option A (user, 30 Nov 2026). Two session keys, both off or empty by default: `a21-area-filter` (`on` / `off`, the flag) and `a21-area` (the chosen area, empty for All areas).

- **Pages and files that change:**
  - `app/lib/v4/regulator-nation.js` — add `areaOf(orgId)`: the registered postcode's area (the same match `nationOf` uses) to one of the 10 EA areas; `null` outside England. One mapping table, no new file.
  - `app/data/organisations.json` — only if a test finds an England producer whose postcode maps to no area (S14, Q4: fix in mock data). orgIds never change.
  - `app/routes/v4/cdp-migration.js`:
    - `POST /v4/feature-flags` — writes `a21-area-filter`; turning it off clears `a21-area` (S1, S2).
    - One helper that stamps `area` on rows and, when the flag is on and an area is chosen, keeps only that area. Used in the registration and packaging data list routes **before** `allocationListLocals`, so tab counts, the Completed cutoff and paging use filtered rows (S3, S4, gotcha 1).
    - The registration and packaging data allocation configs' `rowsFor` (lines 647 and 691) use the same helper, so bulk assign by count draws only from the chosen area (S7). CSoC and approved people configs are not touched.
    - Search results get the `area` stamp but are not filtered (S5).
    - `area` added to `REG_SORT_COLUMNS` and `PD_SORT_COLUMNS` (gotcha 5).
    - Both `export-all` routes add a Area column when the flag is on; rows stay the whole lane (S17).
    - Both details routes pass the producer's area (S11, S12, S13).
  - `app/views/v4/includes/area-filter.njk` (new) — the Filter by area select and Apply filters button, a GET form named `a21-area` so the kit stores the choice in the session. The session, not the URL, keeps the filter across tabs, sort, paging, lanes and both lists (S3, S4, S18).
  - `app/views/v4/registration/index.njk` and `app/views/v4/packaging-data/index.njk` — the include beside the search (admin user and flag on only); Area column in the search results table.
  - `app/views/v4/registration/includes/submissions-tabs.njk` and `app/views/v4/packaging-data/includes/submissions-tabs.njk` — Area column on every tab (admin user and flag on only).
  - `app/views/v4/registration/includes/organisation-summary.njk` and `app/views/v4/packaging-data/includes/organisation-summary.njk` — Area row after Registered address (flag on only).
  - `app/views/index.njk` — the new feature flag checkbox.
  - `tests/lib/` — a Jest test: every England organisation maps to one of the 10 areas; Welsh, Scottish and NI organisations map to none.
  - `app/docs/cdp-across-journeys/design-options/list-filters.html` — mark Region A as chosen in the Region filter round, and show the agreed wording in its example (Filter by area, All areas, Area column, Yorks and Humber).
- **Must not change:**
  - Anything with the flag off: every v4 page renders as today.
  - v3; CSoC and approved people lists; basic user pages; Team workload and the allocation panel; the nation pool (`inRegulatorPool`); search scope.
  - Existing tab, sort and pagination behaviour in `app/lib/v4/server-list.js`.
- **How we check it:**
  - `npm test` passes, including the new area test.
  - Pages expected to change in the snapshot compare: `/` only (the new checkbox). Snapshots run with the flag off.
  - Pages to open, as the admin user with the flag on: `/v4/registration` (Large producer, Small producer, Compliance scheme), `/v4/packaging-data` (both lanes), one registration details page, one packaging data details page, and the home page flags. Then the same lists as the basic user, and with the flag off.
  - Scenarios to walk: S1 to S18.

Wording says "area" everywhere (user, 30 Nov 2026); the code uses the same word. The brief keeps its title and file name. The design options doc keeps its round and option names; its example shows the agreed wording.

## 6. Verification

Filled in during the Verify step.

- `npm test`: 19 suites, 274 tests pass, including the new `tests/lib/v4-regulator-area.test.js`; all journey checks pass (30 Nov 2026).
- Copy check: runs on the commit.
- Snapshot compare (pages changed vs expected): 1 of 1142 changed, `/` only, as expected. `/v4/historical-submissions` returns 500 before and after (not this change).
- Mock data: three England producers had overseas addresses and no area (105300 Canon Europa NV, 106635 Under Armour Europe B.V., 116470 Conglom International Ltd). Given England addresses in `organisations.json` and `submissions.json` (Q4).
- Scenarios walked, admin user, flag on, large producers unless said:
  - S1: flag off hides the filter and column and the lists are national (Unassigned 30); on again starts at All areas.
  - S2: the form writes the flag from the ticked boxes.
  - S3, S4: North West held across tabs and sort by Area; counts North West only (Unassigned 6, Completed 49).
  - S5: search for "Ltd" returns 133 results from all 10 areas.
  - S7: bulk assign offers 6 (North West) of 30.
  - S15: an empty lane shows its empty state with the filter still there.
  - S16: basic user sees no filter, column or Area row, and the chosen area does not narrow their list.
  - S17: export has every row and an Area column after Relevant year.
  - S18: North West stays on the small producer lane and on packaging data (Unassigned 4).
  - S11, S12: registration and packaging details show Area: North West.
  - Tree view (`?resubmissions=tree`): every row of every table has the same width with the Area column.
  - S6, S8, S9, S10, S13, S14: follow from the same filter and `areaOf`; not clicked through.
- Built differently from the plan: the Area column sits after Relevant year (registration) and Submission period (packaging data), not after Submission type, so the shared allocation cells stay as they are. The Area row is the last organisation row: after Companies House number on registration, after Organisation ID on packaging data (it has no Registered address row).
- Commit:
