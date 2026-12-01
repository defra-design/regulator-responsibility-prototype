---
title: Two lanes and a Producer size column
status: draft
started: 2026-11-30
area: v4 registration and packaging data lists
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Two lanes and a Producer size column

## 1. Context and goal

- **Problem and trigger:** (user, 30 Nov 2026, verbatim) "lets also update the sub nav to just be Direct producers and Compliance schemes. Then add another column for Producer size. Apply this for registration and packaaging". Trigger (user, 30 Nov 2026, verbatim): "Usability issue with splitting them out too mnuch when allocating. when doing observaitonal UR users currently just find the submisions by looking for compliance scheme or direct producer. it feels like things could get missed if switching between large and small in the navigation."
- **Who:** the v4 admin user and basic user, Environment Agency, England. Both see the lists.
- **User needs:** none named yet.
- **Evidence:**
  - Today registration has four lanes (Direct producers: Large, Direct producers: Small, Compliance schemes: Large, Compliance schemes: Small) and packaging data has three (Direct producers: Large, Direct producers: Small, Compliance schemes). `app/routes/v4/cdp-migration.js` `REGISTRATION_SUB_NAV`, `PD_LANES`; `app/views/v4/VERSION.md:129`.
  - The scheme size split was a change of 13 Nov 2026 (change record `compliance-scheme-size-split`): a scheme registers twice, once for its large producers and once for its small (memory `project-compliance-scheme-model`). This brief keeps the two rows per scheme and moves the size into a column.
  - Packaging data periods: large producers report H1 (January to June) and H2 (July to December); small producers report once a year, due 1 April (memory `project-pepr-submission-timeline`).
  - (user, 30 Nov 2026, verbatim) "Schemes post small producer in the h2 packagaing, so for compliance scheems its just about whether its h1 or h2 of the compliance year to determine if its small or large. the h2 includes both large and small producers so lets jjsut follow this approach - no need to size data".
  - "Producer size" is already a label in `app/views/v4/explorations/organisation-view/includes/header.njk:28`.
- **Outcomes:** a regulator sees all of one producer type in one list, and reads each submission's size from a column instead of switching lanes.
- **Done looks like:** registration and packaging data each have two sub navigation items, Direct producers and Compliance schemes, and every tab has a Producer size column. Old lane links still open the right list.
- **In scope:** v4 registration and packaging data lists (all tabs, search results, CSV download); the sub navigation; the Producer size column; old lane URLs; a scheme's Large and Small registrations assigned separately; a component on the registration assign confirmation pages saying which packaging submissions are assigned with them.
- **Out of scope:** v3 (v3 and v4 are independent); CSoC and approved people (not asked); details pages (not asked); the data itself (no new size field, user: "no need to size data").
- **Constraints:** v4 only. Allocation stays at producer level, except that a scheme's Large and Small registrations are now separate (user, 1 Dec 2026; replaces part of memory `project-v4-producer-level-allocation`). The area filter (brief `2026-11-19-allocation-by-region`) keeps working across lanes. Sorting, paging and tabs stay server-side (`app/lib/v4/server-list.js`).
- **Data:** no new stored field.
  - Registration, direct producers: size from `typeLabel` (Large producer, Small producer).
  - Registration, compliance schemes: size from the submission (`-L` or `-S`, the large and small submissions).
  - Packaging data, direct producers: size from `typeLabel`.
  - Packaging data, compliance schemes: from the half (user): January to June is large producers; July to December includes both.
  - Mock data today: registration 4 lanes; packaging data large 390, small 24, schemes 20 (10 H1, 10 H2).
- **Decisions already made:** (user, 30 Nov 2026) sub navigation wording "Direct producers" and "Compliance schemes"; column header "Producer size"; cell values "Large producer" and "Small producer"; a short brief.
  - (user, 30 Nov 2026) One pool per producer type: the Unassigned count, bulk assign, team workload and CSV download each cover both sizes of a type together. Allocation stays by producer.
  - (user, 30 Nov 2026) A July to December scheme packaging row shows both labels, Large producer and Small producer, on two lines.
  - (user, 1 Dec 2026, verbatim, on a cancelled scheme registration) "Compliance scheme registration comes in 2 files. one for large and one for small - we need to split these based on the registration deadline for large and small producers".
  - (user, 1 Dec 2026, verbatim, on a scheme's large and small registrations moving together) "dont do this. only assign if been selected. we dont need to auto allocate a small and large reg. We want to connect any packagaing file to a registraiton if applicable and alos need to show this on the check your answers page someone. with an extra component and content that says which ones will get packagaing submissions allocated".
  - (user, 1 Dec 2026) CSV title row and file name use the new labels: "Direct producers" or "Compliance schemes"; file `registration-direct-producers-all-<date>.csv` and so on.
  - (user, 1 Dec 2026, verbatim) "cancelled scheme registration is just 1 row. so if you cancel a large, only the large is cancelled. if tyou cancel a small just that one is cancelled. these operate as independent submissions. yes only applies to H1 large producers. small producer yearly submission for direct producers apply to small producer direct registration. but for small producer compliance scheme paxckagaing non applicable as its in the h2 of large. check your answers page applies to basic and admin. we are currently focussing on the admin user that everyone is using currently, so when it goes to check your answerrs we need to clearly show if a packagaing data file has been submited and if so is it applicable to also assign to the person who has the registration".
  - (user, 1 Dec 2026, on the component) "this wont be clear because when selecting multuple people we dont know who is getting what. I think this needs to be done on the check your answers page once we know who has been answered which  producer.  When assigning to one person or assigning to yourself its easier to understand who is getting what and therefore display what other pacsgaing submisions have been allocated". Inset text chosen; its sentence is [Body] for now.
  - Packaging data linked to a registration (user, 1 Dec 2026): a large direct producer's January to June packaging data goes with its registration; a scheme's January to June packaging data goes with its Large producer registration; a small direct producer's yearly packaging data goes with its registration; a scheme's Small producer registration has none ("non applicable"). July to December for large producers and schemes stays assigned on its own.
- **Assumptions:**
  - (user, 1 Dec 2026, verbatim) "a large and a small registration can be cancelled independently. it cancels the compliance schemes reg not the individual produercs, but lif large is cancelled and small is fine we dont cancel small." Requirement REG-07.
  - (user, 1 Dec 2026, verbatim) "small producer packagaing data ia yearly, but goes into the h2 submission that compliance scheems submit for large producers. so its just classed as yearly we dont need to distinguish more than its for small". Requirements REG-09, PKG-02.
  - The logic is written as requirements REG-06 to REG-10, PKG-02 and PKG-03 in the requirements log (`app/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html`) for the team to review (user, 1 Dec 2026).
  - **Assumption:** the confirm step for bulk assign is Review what you are assigning: it shows, for each person, the registrations with packaging data submitted that go to them too. For Assign to one person and Assign to me there is no confirm step, so the success message on the list says which packaging data was assigned too.
  - **Assumption:** the mock data holds the cancellation at scheme level (one -C record). To cancel per size, it must say which size was cancelled; the mock data changes to give each cancelled scheme record one size.
  - **Assumption:** the mock data gives small direct producers half-year packaging rows, not one yearly row. All of them follow the registration and count as the yearly submission; the data is not changed.
  - **Assumption:** the 13 Nov change record `compliance-scheme-size-split` stays as history; the new change record says what replaced it.

**Clarity (1 Dec 2026):** Goal and outcomes 0.8 · Users and evidence 0.7 · Scope 0.8 · Data and rules 0.8 · Done 0.8 — all at minimum.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Old registration link: `large-producer`, `small-producer`, `compliance-scheme-large`, `compliance-scheme-small` or `compliance-scheme` | Direct producer values open Direct producers; scheme values open Compliance schemes, never the direct default. Tab, sort, page and search carry over | Brief s1; `cdp-migration.js:82-87, :673, :1943, :2006` (only `compliance-scheme` mapped today) |
| S2 | Old packaging link: `large-producer`, `small-producer`, `compliance-scheme`, `direct-producer` | Each opens the right one of the two lists | `VERSION.md:129`; `pdLane` `cdp-migration.js:446-449` |
| S3 | The lane mapping is in three registration copies and one packaging function | One normaliser per list, so list, export and allocation routes agree | **Assumption** (follows S1, S2) |
| S4 | A page open before the change posts assign, unassign, assign to me, assign by count or bulk settings with an old `producer-type` | The old value is mapped on every POST; the redirect lands on the new list and the banner shows | `allocation-layer.js:562-772` (all through `normaliseSubNav`) |
| S5 | Bulk assign in flight with an old lane in the session | The old value is mapped on read; the selected rows still apply; back goes to the new list | `allocation-layer.js:738, :772, :816, :836` |
| S6 | Bulk assign: one scheme with -L and -S both Pending in one pool | Each is assigned only if it is chosen; the review page's counts match what each person ends up holding | User, 1 Dec 2026; `cdp-migration.js:681` (family rule today) |
| S7 | Admin ticks only a scheme's -L row and assigns | Only the -L row moves; the -S row stays Unassigned; the scheme's January to June packaging data goes with -L | User, 1 Dec 2026 |
| S8 | Assign by count (Team workload) with both sizes in the pool | Pool = every unassigned row of the type; the "only n" error matches the tab count | User, 30 Nov 2026; `allocation-layer.js:694-719` |
| S9 | Team workload on the two lists | Each person's caseload covers both sizes; totals equal the two old lanes added | User, 30 Nov 2026; `allocation-layer.js:415-471` |
| S10 | Area filter on, switching lists or lanes | The chosen area carries across; counts, pool and workload are filtered together | Brief `2026-11-19-allocation-by-region` S7, S18 |
| S11 | A producer's size changes, or it registered at the wrong size | It stays in Direct producers; only its Producer size cell changes | **Assumption**; EA tracker rejection codes RE-AL / RE-AS; PP-29 |
| S12 | Scheme registration rows | -L shows Large producer, -S shows Small producer, side by side, each with its own status | Brief s1 Data; `registrations.js:47-61` (`size`) |
| S13 | Cancelled scheme registration | One row, for the size that was cancelled; the other size is unaffected | User, 1 Dec 2026 (REG-07); `registrations.js:51-54` |
| S14 | Scheme packaging data, January to June | Large producer | User, 30 Nov 2026 |
| S15 | Scheme packaging data, July to December | Large producer and Small producer, one per line | User, 30 Nov 2026 |
| S16 | Scheme packaging row whose period is neither half (for example January to December) | No guess: both labels, as for a period that covers the whole year | **Assumption**; 22 rows with other periods in `submissions.json` |
| S17 | Direct producer packaging data | Large producer or Small producer from the producer type | `pdLaneOf` `cdp-migration.js:438-442` |
| S18 | Producer re-submits (answers a query) | The re-submission is in the same list with its own size | `VERSION.md:151, :204-205` |
| S19 | Decision on a details page, then back to the list | Back link and redirect land on the right new list and tab; the details link keeps `?size=` so it finds the right scheme submission | `regListUrlFor` `:2298-2303`; `pdListUrlFor` `:2817-2820`; `registrations.js:164-178` |
| S20 | Search results | Producer type reads Direct producers or Compliance schemes; Producer size is a column too | `registration/index.njk:92, :114`; `packaging-data/index.njk:99, :116` |
| S21 | Sub navigation | Two items, the current one marked; links keep tab, search and area | `registration/index.njk:178-202`; `packaging-data/index.njk:176-189` |
| S22 | Sort and page by Producer size | Sortable like the other columns; the two-label row sorts as one value | **Assumption**; `server-list.js:17-21` |
| S23 | Download report (CSV) | One file per producer type with both sizes and a Producer size column; area and sort still apply | User, 30 Nov 2026; `cdp-migration.js:2004-2056, :2746-2798` — see Q3, Q4 |
| S24 | Basic user's queue on the home page and the regulator index counts | Unchanged counts | `cdp-migration.js:1681, :1686, :1803-1804` |
| S25 | Basic user opens a list | Own cases only in both lists, no Unassigned | `cdp-migration.js:255-259` |
| S26 | Tree view on (`?resubmissions=tree`) | Previous-submission rows still line up with the extra column | `registration/index.njk:149`; both `submissions-tabs.njk` |
| S27 | Empty tab | Empty state as today | `registration/includes/submissions-tabs.njk:141-142` |
| S29 | Assign to one person, or Assign to me, with registrations whose packaging data is submitted | The success message says which packaging submissions were assigned too | User, 1 Dec 2026; placement **Assumption** |
| S30 | Bulk assign review | For each person, which of their registrations have packaging data submitted that goes to them too | User, 1 Dec 2026 |
| S31 | Registrations with no packaging data submitted, or a scheme's Small producer registration | Nothing is listed for them; the component does not show if nothing is linked | User, 1 Dec 2026 ("non applicable"); **Assumption** for not showing |
| S32 | A direct producer's re-submission | Still goes to whoever holds the producer, as today | Memory `project-v4-producer-level-allocation` |
| S28 | Work tabs mix sizes at the deadline peaks (large 1 Oct, small 1 Apr) | Oldest first by date submitted, sizes interleaved | Memory `project-v4-oldest-first` |

**Gotchas:**
- `app/lib/data/registrations.js` has its own four-lane list, shared with v3. Do not edit it: keep the two-lane mapping in the v4 route.
- `REGISTRATION_SUB_NAV` is also the producer type lookup (`cdp-migration.js:624`), the CSV title (`:2041`) and the dashboard (`:1681`).
- A scheme's -L and -S share an organisation ID, so they already move together on assign (S6, S7). Today that happens out of sight; now both are in one list.
- H2 packaging rows keep their own allocation family; only the list merges.
- No test checks lane values, so the snapshot compare is the check.
- `_v4-allocation-lists-scenarios.json` has about 69 example URLs with old lane values and counts that go stale; they still open if S1 and S2 work.

**Complexity (business analyst):** Medium. The lane value is read in about 20 places. The risk is every old lane value mapping to one of the two lists, and a scheme's -L and -S sharing one pool for the first time.

**Questions for the team:** all answered by the user, 1 Dec 2026.
- Q1. Cancelled scheme row size — two rows, one per file (see S13).
- Q2. Bulk assign counting — do not move a scheme's other size; assign only what is chosen; show linked packaging data on the confirm pages.
- Q3, Q4. CSV — the new nav labels for the title row and file name.

## 3. Approach

- **Existing component or pattern to reuse:** `wrcSubnavigation` (two items); the lists' existing sortable columns; GOV.UK inset text or summary list on the two confirm pages.
- **Reuse across journeys or keep isolated:** the confirm-page component is one include, shown only when the registration list passes linked packaging data. CSoC and approved people use the same pages and see no change.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Inset text: [Body] then a bulleted list of organisation and packaging period. On the bulk review, one list per person | Yes | **Yes** (user, 1 Dec 2026) |
| B | A second summary table: Organisation name, Packaging data submission | | No |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Registration and packaging data lists | Sub navigation item | Direct producers | User, 30 Nov 2026 |
| Registration and packaging data lists | Sub navigation item | Compliance schemes | User, 30 Nov 2026 |
| Registration and packaging data lists, every tab, search results, CSV | Column header | Producer size | User, 30 Nov 2026; existing label `app/views/v4/explorations/organisation-view/includes/header.njk:28` |
| Same | Cell value | Large producer | User choice, 30 Nov 2026; existing `REGISTRATION_SUB_NAV` in `app/routes/v4/cdp-migration.js:76` |
| Same | Cell value | Small producer | User choice, 30 Nov 2026; existing `app/routes/v4/cdp-migration.js:77` |
| Packaging data, compliance schemes, July to December | Cell value | Large producer and Small producer, one per line | User choice, 30 Nov 2026 (reuses the two labels above) |

| Review what you are assigning; success message after Assign and Assign to me | Linked packaging data inset, text | [Body] | Placeholder (user, 1 Dec 2026) |
| Same | Each item | the organisation name, then the submission period, for example January to June 2025 | Existing data |
| Registration and packaging data search results | Producer type cell | Direct producers / Compliance schemes | The nav labels above (replaces the old lane labels) |
| CSV download, title row | Title | Direct producers / Compliance schemes | User, 1 Dec 2026 (the nav labels) |
| CSV download, two-size cell | Cell value | Large producer; Small producer | **Assumption** (screen uses two lines; a CSV cell needs one) |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Registration lists | Direct producers: Large |
| Registration lists | Direct producers: Small |
| Registration lists | Compliance schemes: Large |
| Registration lists | Compliance schemes: Small |
| Packaging data lists | Direct producers: Large, Direct producers: Small (via `SUB_NAV_LABELS`) |

**Content designer check (1 Dec 2026), for the user to decide:**
- The organisation view exploration also says "Producer size" but shows "Not applicable" for schemes (`organisation-view/includes/header.njk:28`). It is out of scope here, so the two will differ.
- The packaging data CSV keeps its "Organisation type" column (Large producer, Small producer, Compliance scheme) beside the new Producer size.
- `VERSION.md:129` is updated in the build.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/cdp-migration.js`:
    - Two lane values per list, `direct-producers` and `compliance-schemes`, with one normaliser per list that maps every old value (S1 to S5). The three registration copies use it.
    - Registration rows for a lane: direct producers are large and small together; schemes are the Large and Small submissions together. A cancelled scheme stays one row, with the size from the deadline rule (S13).
    - Each row carries `producerSize`: from the producer type, the scheme submission's size, or for scheme packaging data the half (S12 to S17). Sortable as `producerSize` (S22).
    - Registration families: a scheme's Large and Small registrations are separate (S6, S7). Packaging data follows the registration as section 1 says: large direct and scheme January to June, small direct all (S7).
    - The bulk review route passes, per person, the linked packaging data submitted; Assign and Assign to me put it in the success message (S29 to S31).
    - Exports: title row and file name from the new labels; a Producer size column (S23). Search results' Producer type label (S20). Back links and redirects (S19). Home page queue and regulator index counts unchanged (S24).
  - `app/views/v4/registration/index.njk`, `app/views/v4/packaging-data/index.njk`: two sub navigation items; Producer size in search results.
  - Both `includes/submissions-tabs.njk`: Producer size column; tree view spans (S26).
  - `app/views/v4/includes/allocation/distribute-review.njk` and the list success message (`allocation-messages.njk`): the linked packaging data inset, only when passed.
  - `app/views/v4/VERSION.md`: the lane and family rules.
  - Not touched: `app/lib/data/registrations.js` (shared with v3).
- **Must not change:** v3; CSoC and approved people lists and their assign pages; details pages; the area filter; basic user's queue counts; what each tab holds, apart from lanes merging.
- **How we check it:**
  - `npm test` passes.
  - Pages expected to change in the snapshot compare: every v4 registration and packaging data list page and both export files. The confirm and success content only shows after a POST, so it is walked, not snapshotted. Nothing in v3, CSoC or approved people.
  - Pages to open: `/v4/registration` (both lanes), `/v4/packaging-data` (both lanes), an old lane link for each list, the list after Assign with a scheme's Large registration chosen, Review what you are assigning.
  - Scenarios to walk: S1 to S32.

After the build, update memory `project-v4-producer-level-allocation` with the scheme Large and Small split.

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
