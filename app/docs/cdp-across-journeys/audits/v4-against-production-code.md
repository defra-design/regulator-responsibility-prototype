# v4 against the production code

<!-- date: 2026-12-12 -->

<!-- description: Does v4 match how the regulator front end and the case management backend are built? What production can build as designed, where the concept clashes with the code, and how the v4 Nunjucks differs from the front end's. -->

| | |
|---|---|
| Question | Does the v4 prototype work the way the real service is built? It checks the concept, not the code. It also checks whether v4's Nunjucks follows the front end's Nunjucks. |
| Checked against | The front end, [waste-packaging-regulators-fe](https://github.com/DEFRA/waste-packaging-regulators-fe), at commit `7618fed` (11 December 2026). The backend, [waste-regulator-case-management](https://github.com/DEFRA/waste-regulator-case-management), at commit `54bb02d` (11 December 2026). The prototype at commit `fec6a5f0`. |
| Scope | v4 only, without `explorations/` and `current-service/`. The first release (everyone has the same rights) first. Future-release items are marked. |
| How | Agents read the code in all three repositories. A second agent checked each finding against the code: 81 findings, none refuted, 22 corrected. Nobody ran the front end or the backend. The backend's decision records (ADRs) are not in the repository, so nobody read them. Nothing here is signed off. |
| Basis | **Like for like:** CSoC, the cases list and details, assign and unassign. Production has these, so they are compared directly. **Framework only:** registration, packaging data and approved people. Production has no pages for these yet, so they are checked against what the case framework can do. |
| Key | <span class="app-doc-inline"><strong class="status status--good">Met</strong> same concept as production, or production can build it on what exists</span><span class="app-doc-inline"><strong class="status status--warn">Needs changing</strong> the prototype should move to match the code</span><span class="app-doc-inline"><strong class="status status--warn">Open question</strong> the team or the architect decides which side moves</span><span class="app-doc-inline"><strong class="status status--neutral">Future release</strong> after the first release</span><span class="app-doc-inline"><strong class="status status--neutral">Design exploration</strong> behind a feature flag</span> |

## Summary

<strong class="status status--warn">Open question</strong> 22 &nbsp; <strong class="status status--warn">Needs changing</strong> 10 &nbsp; <strong class="status status--neutral">Future release</strong> 3 &nbsp; <strong class="status status--neutral">Design exploration</strong> 1 &nbsp; <strong class="status status--good">Met</strong> 25

- **The basics match.** CSoC statuses, accept and cancel with a reason, the tabs, the columns, paging, nation scoping and the page layout are the same idea on both sides.
- **A decision is final in the backend.** An accepted or cancelled case cannot be assigned, unassigned or acted on again. v4 lets someone take a decided case and cancel it. That is the biggest clash (R01, R02).
- **One case is one submission.** The agreed model, one case that keeps its re-submissions, has no path in the backend yet (R04, R05).
- **The backend list can do less than v4's lists.** It cannot sort oldest first, sort by column, search by name, filter "assigned to others" or filter by year (R07 to R11).
- **The Nunjucks is close.** The list page, forms and chrome match. The main structural difference is that v4 picks rows by organisation, and production picks them by case (T01, T02).

The code answers some of the [questions for the architect](/docs/cdp-across-journeys/requirements/case-management-alignment). See [What the code answers](#what-the-code-answers).

## To resolve

| ID | Item | Status | Decide |
|---|---|---|---|
| <span id="R01"></span>R01 | **Cancelling an accepted CSoC.** v4 moves the same case from Accepted to Cancelled, and shows one row. In the backend, Accepted is final. A cancellation after acceptance is a second case of a new type, `CSoCCancelledAfterAcceptance`, which starts as Cancelled (added 8 December 2026). Nothing in either repository creates one yet. The front end lists CSoC cases only, so the cancellation would not show, and the original would still show as Accepted. Today the front end's older pages cancel in Waste Obligations directly, outside case management. A granted registration has the same problem. | <strong class="status status--warn">Open question</strong> | Architect: what creates the cancelled-after-acceptance case? Then v4 shows the cancellation as its own record beside the accepted one. |
| <span id="R02"></span>R02 | **Taking a decided case.** v4's Completed tab has Assign and Assign to me, so someone can take a decided case to cancel it. A decided case that someone holds moves to a work tab. The backend refuses to assign or unassign a decided case. The reopen brief (9 December 2026) depends on this. | <strong class="status status--warn">Open question</strong> | Settle with R01. If cancelling makes a new case, Completed needs no assign actions. Otherwise, ask the backend to allow assigning a decided case. |
| <span id="R03"></span>R03 | **Who holds a case after a decision, and "Actioned by".** v4 releases the case on a decision. Actioned by is whoever decided. The backend keeps the assignee and does not check that the assignee made the decision. The front end fills Actioned by from the assignee. | <strong class="status status--warn">Open question</strong> | One rule: the backend lets only the assignee decide, or the list item gets a "decided by" field. |
| <span id="R04"></span>R04 | **One case with re-submissions.** The model agreed on 26 November 2026 puts a re-submission in the same case as the original. In the backend, each submission is its own case. Intake can only create a case. No endpoint adds a submission to a case. Case data cannot change after intake. So a query answered by a re-submission stays open, and list rows cannot change tab or value when new data arrives. The pages as built (one row per submission) fit the backend. | <strong class="status status--warn">Open question</strong> | Architect: an intake path that attaches a submission to a case, plus a system action to close a superseded one. Or keep one case per submission. |
| <span id="R05"></span>R05 | **A producer's cases move together.** v4 moves a producer's other open cases when one is assigned, and new work goes to whoever holds the producer. The backend assigns each case on its own. There is no link between cases and no assignment at intake. | <strong class="status status--warn">Open question</strong> | Architect question Q2. Until it is answered, design for new work that arrives Unassigned. |
| <span id="R06"></span>R06 | **A bulk assign where some cases are taken.** v4 refuses the whole selection if any ticked case is held. The backend assigns each case on its own and reports which ones failed and why. The front end shows a success banner and a failure banner together. | <strong class="status status--warn">Needs changing</strong> | v4 moves to partial success with both banners. Wording: the content designer. |
| <span id="R07"></span>R07 | **The Assigned to others tab.** The backend list cannot ask for "held by anyone but me". The front end's Assigned to team tab is always empty. In v4 this tab also holds decided cases that someone holds (see R02). | <strong class="status status--warn">Open question</strong> | Backend: a filter for cases assigned to someone else. |
| <span id="R08"></span>R08 | **Oldest first.** v4 work tabs open oldest first (team decision, 3 November 2026). The backend sorts newest first, and its direction setting only reverses the status sort. | <strong class="status status--warn">Open question</strong> | Backend: a date-submitted sort that takes a direction. |
| <span id="R09"></span>R09 | **Sorting by column.** v4 sorts by name, ID, date, status, assignee and, in some areas, year or type. The backend sorts by status or newest first only. Values that only the intake data holds cannot be sorted. | <strong class="status status--warn">Open question</strong> | Agree which sorts the first release needs, and ask the backend for those. Other headers stay plain text. |
| <span id="R10"></span>R10 | **Searching by name or reference.** v4 searches by part of a name, part of an ID or the start of a reference. The backend only matches the start of its own case ID, and an exact organisation ID. Production's cases search box is not connected yet. | <strong class="status status--warn">Open question</strong> | Backend: one searchable-fields feature for every case type. An exact organisation ID search works today. |
| <span id="R11"></span>R11 | **Relevant year and the 12-month window.** v4 lists are for one relevant year. In registration, packaging data and approved people, Completed keeps 12 months. The backend has no year field and no date filter, so lists would mix years. The front end shows a year caption anyway. | <strong class="status status--warn">Open question</strong> | Backend: a relevant-year field at intake, and a date filter. |
| <span id="R12"></span>R12 | **The people you can assign to.** v4 uses a fixed list of 90 people. The backend leaves the list of caseworkers to the caller. The front end has no service that lists a regulator's colleagues. The Accounts service is being retired, and Entra ID is not set up yet. Assign to someone else cannot be built until this exists. | <strong class="status status--warn">Open question</strong> | Architect: which service lists the people in a nation? |
| <span id="R13"></span>R13 | **Another nation's case.** v4 works out the nation from the company number and postcode. Registration details open for any nation. In the backend, the nation is set on the case at intake. A case in another nation returns "not found", and a user with no nation is refused. | <strong class="status status--warn">Needs changing</strong> | v4 sends another nation's details pages to not found. Add a state for a user with no nation. |
| <span id="R14"></span>R14 | **The note length limit.** v4 notes have no limit. The backend takes up to 4,000 characters. Neither front end has a character count. Production has no notes form yet. | <strong class="status status--warn">Needs changing</strong> | v4 adds the 4,000 limit with a character count and an error. Wording: the content designer. |
| <span id="R15"></span>R15 | **Registration and packaging fields with no source.** Submission content, fees and payments come from no service in the production repositories. "Submitted on time", "Producer comments" and "Regulator comments" are fixed text with no data behind them. Regulator comments repeats case notes. | <strong class="status status--warn">Open question</strong> | Name the source API for submission and fee data. Decide whether Regulator comments becomes case notes. |
| <span id="R16"></span>R16 | **Approved people: auto accepted, removed, transferred.** v4 has auto acceptance with no decider, removal after acceptance and transfer to another regulator. The backend can start a case in a later state (documented as for bulk loading only). It cannot act on a decided case, and it cannot change a case's nation. It has no "notified" event. | <strong class="status status--warn">Open question</strong> | Architect: is removal a new case type, as CSoC cancellation is? Who decides an auto-approved case (Q3)? |
| <span id="R17"></span>R17 | **Queried CSoCs in production.** The front end still shows a Queried status and a query details section, from Waste Obligations data. The backend's CSoC has no Queried state. v4 has none either. | <strong class="status status--warn">Open question</strong> | Do Queried declarations exist? If none, production can remove them. If some do, v4 needs a view. |

## Not blocking

| ID | Item | Status | Decide |
|---|---|---|---|
| <span id="N01"></span>N01 | **Only the holder decides.** v4 shows Accept and Cancel only to the person who holds the case. The backend lets anyone in the nation act. Only the front end can enforce this rule. | <strong class="status status--warn">Open question</strong> | Team: is a front-end check enough? |
| <span id="N02"></span>N02 | **Two sources for the outcome.** The front end takes the status from case management. It takes Accepted by, Cancelled by and the reason from Waste Obligations. They can disagree, for example after R01. v4 has one source. | <strong class="status status--warn">Open question</strong> | Developers choose one source. v4 does not change. |
| <span id="N03"></span>N03 | **Regulation 43 in Previous years.** v4 shows it for schemes. Production does not, but Waste Obligations has the value. | <strong class="status status--warn">Open question</strong> | Keep the column? |
| <span id="N04"></span>N04 | **The timeline in production.** The front end maps the timeline but does not show it. Its mapper reads the wrong field for a cancellation reason. The backend has a "callback failed" event that v4 has no design for. | <strong class="status status--warn">Open question</strong> | Design the callback-failed row. Does the timeline replace the Current year table? |
| <span id="N05"></span>N05 | **The admin user and basic user split.** The backend does not check roles. The split would be a front-end rule only. | <strong class="status status--neutral">Future release</strong> | Is a front-end check enough for audit? |
| <span id="N06"></span>N06 | **Team workload.** There is no count-by-person endpoint. It costs one list call per person. | <strong class="status status--neutral">Future release</strong> | Ask whether a count endpoint is planned. |
| <span id="N07"></span>N07 | **Role and regulator on history rows.** History entries hold only the person's ID and name. | <strong class="status status--neutral">Future release</strong> | Backend request when needed. |
| <span id="N08"></span>N08 | **Filter by Environment Agency area.** Behind a flag, off by default. Cases have a nation but no area, and the list cannot filter on intake data. | <strong class="status status--neutral">Design exploration</strong> | If it goes ahead: an area field and a filter. |
| <span id="T01"></span>T01 | **Rows are picked by organisation, not by case.** v4's checkboxes send organisation IDs as `selected-orgs`. Production sends case IDs as `caseIds`. Tab IDs differ: v4 uses `mine` and `team`, production uses `assigned-to-me` and `assigned-to-team`. This reaches the routes and the allocation code, not only the markup. | <strong class="status status--warn">Needs changing</strong> | Structural. Change it together with R04. |
| <span id="T02"></span>T02 | **Details page addresses.** v4 uses `?orgId=`. Production uses `/{organisationId}/{certificate or statement}/{id}`, and `/cases/CSoC/{caseId}` for cases. | <strong class="status status--warn">Needs changing</strong> | Structural. Record it in the build guides now. Rebuild with R04. |
| <span id="T03"></span>T03 | **List address settings.** v4 uses `producer-type=direct-producer` and `mvp-coc-search`. Production uses `type=direct-producers` and `search`. | <strong class="status status--warn">Needs changing</strong> | Cheap route change. |
| <span id="T04"></span>T04 | **Status tags.** v4 lists call `govukTag` with a colour from the data. Production lists call `wrcSubmissionStatusTag` and `wrcStatusTag`, so the package sets the colour. | <strong class="status status--warn">Needs changing</strong> | Cheap. Use the package macros. |
| <span id="T05"></span>T05 | **The cancelled banner.** v4 uses its own `v4-notification-banner--grey`. Production uses the package's `wrc-notification-banner--cancelled`. | <strong class="status status--warn">Needs changing</strong> | Cheap. Use the package class and delete the custom rule. |
| <span id="T06"></span>T06 | **Back links.** Each v4 page draws its own back link, with a `history.back()` fallback. Production's layout draws it from the route's data. | <strong class="status status--warn">Needs changing</strong> | Cheap. The layout draws it, and the fallback goes. |
| <span id="T07"></span>T07 | **The CSRF macro in the build guides.** The allocation build guides show `appCsrfField`. Production now uses `wrcCsrfField` from the package. | <strong class="status status--warn">Needs changing</strong> | Cheap. Fix the examples in both build guides. |
| <span id="T08"></span>T08 | **Page titles.** v4 words files hold the whole title, with different dashes. Production's layout adds "\| service name". v4 list titles name the tab and page, and production's do not. | <strong class="status status--warn">Open question</strong> | Changing v4 titles changes wording, so it needs your agreement. Offer production the tab and page in the title. |
| <span id="T09"></span>T09 | **Caption and H1.** v4 calls `wrcHeading` (XL caption), by project rule. Production's CSoC and cases pages write the heading by hand, mostly with an L caption. | <strong class="status status--warn">Open question</strong> | v4 stays. Ask production whether to call `wrcHeading`. |
| <span id="T10"></span>T10 | **Accessible names on scrolling tables.** v4 has no `aria-label`, by project rule. Production uses `aria-label` on most tables and `aria-labelledby` on two. | <strong class="status status--warn">Open question</strong> | Agree one rule for both. |
| <span id="T11"></span>T11 | **Package versions.** v4 uses components 0.4.0 and GOV.UK Frontend 6.6.0. Production uses 0.3.3 and 6.3.0. 0.3.3's output could not be read, because it is not installed. | <strong class="status status--warn">Open question</strong> | Check a macro in 0.3.3 before a build guide quotes its markup. |

## Good to know

| ID | Item | Status |
|---|---|---|
| <span id="G01"></span>G01 | **CSoC statuses.** Pending, Accepted and Cancelled match the backend's states. Not submitted is not a case on either side. | <strong class="status status--good">Met</strong> |
| <span id="G02"></span>G02 | **Accept and cancel.** The same two actions, a required cancel reason and the same four reasons. | <strong class="status status--good">Met</strong> |
| <span id="G03"></span>G03 | **Deciding from the case page.** The backend has an action endpoint that tells the source system. Production's case page has no buttons yet. | <strong class="status status--good">Met</strong> |
| <span id="G04"></span>G04 | **Someone else decided first.** Both sides check again before a decision. v4's "save failed" state can be the design for the backend's conflict error. | <strong class="status status--good">Met</strong> |
| <span id="G05"></span>G05 | **Same rights for everyone in the first release.** The front end and the backend check nothing beyond nation. | <strong class="status status--good">Met</strong> |
| <span id="G06"></span>G06 | **Assign to me from Unassigned.** The same flow, with a count banner. Production caps a bulk action at 100 cases, and v4 at one page of 20. | <strong class="status status--good">Met</strong> |
| <span id="G07"></span>G07 | **Assign to someone else.** The backend accepts any assignee, one bulk call per person. Production's Assign button is not built yet. It depends on R12. | <strong class="status status--good">Met</strong> |
| <span id="G08"></span>G08 | **Assign and Unassign on the details page.** The backend has single-case endpoints. Production needs a route and the row actions. | <strong class="status status--good">Met</strong> |
| <span id="G09"></span>G09 | **Assign and unassign in the history.** The backend records both for every case type, with who it went to. The brief for registration, packaging data and approved people gets this for free. Neither front end shows it by default. | <strong class="status status--good">Met</strong> |
| <span id="G10"></span>G10 | **A queried case stays with its caseworker.** A Queried state that is not final keeps the assignee. | <strong class="status status--good">Met</strong> |
| <span id="G11"></span>G11 | **Tabs by who holds the work.** The same four tabs. The labels differ: "Assigned to others" and "Assigned to team". That is for the content designer. | <strong class="status status--good">Met</strong> |
| <span id="G12"></span>G12 | **List columns.** Every CSoC column has a backend source. | <strong class="status status--good">Met</strong> |
| <span id="G13"></span>G13 | **Direct producers and compliance schemes.** The same sub-navigation and the same backend filter. | <strong class="status status--good">Met</strong> |
| <span id="G14"></span>G14 | **Lanes by producer type and size.** Production can build them if intake puts the size into the producer type. | <strong class="status status--good">Met</strong> |
| <span id="G15"></span>G15 | **Paging and search length.** 20 rows a page. A page past the end goes to the last page. A search under 3 characters is an error. | <strong class="status status--good">Met</strong> |
| <span id="G16"></span>G16 | **Lists for your own nation.** The backend filters every list by nation first. | <strong class="status status--good">Met</strong> |
| <span id="G17"></span>G17 | **The regulator index.** Production has no index yet, and the front end's home route is not switched on. Links need no backend. Counts can come from one list call. | <strong class="status status--good">Met</strong> |
| <span id="G18"></span>G18 | **Certificate details.** Every row and section has a production source, in the same order. | <strong class="status status--good">Met</strong> |
| <span id="G19"></span>G19 | **The activity timeline.** v4's events match the backend's timeline one for one. | <strong class="status status--good">Met</strong> |
| <span id="G20"></span>G20 | **History across a producer's submissions.** It can be put together from the cases for one organisation ID. A new note goes on the case being viewed. Notes are allowed on decided cases. | <strong class="status status--good">Met</strong> |
| <span id="G21"></span>G21 | **Registration as a case type.** Pending, Queried, Granted and Refused, with reasons, need one configuration file and no code. | <strong class="status status--good">Met</strong> |
| <span id="G22"></span>G22 | **Decision fields.** Reasons, query reasons and "re-submission required" fit as configured fields. Show each reason from the timeline, because the case keeps only the latest one. | <strong class="status status--good">Met</strong> |
| <span id="G23"></span>G23 | **The details page pattern.** A case header from case management, plus the submission from its source system. Every new area fits this. | <strong class="status status--good">Met</strong> |
| <span id="G24"></span>G24 | **Chrome, list page and forms.** The same header, service navigation and footer macros. The same list skeleton: search, sub-navigation, link tabs, table, pagination. The accept and cancel forms have the same field names and values. | <strong class="status status--good">Met</strong> |
| <span id="G25"></span>G25 | **Wording outside templates.** Both keep wording out of templates: v4 in a words file for each page, production in English and Welsh JSON files. v4 has no Welsh. Production keeps two copies of the details markup. v4's section macros show how one copy could serve both. | <strong class="status status--good">Met</strong> |

## What the code answers

Answers to the [questions for the architect](/docs/cdp-across-journeys/requirements/case-management-alignment), from the code. The architect has not confirmed them.

| Question | What the code shows |
|---|---|
| Q1. Can a case be cancelled after it is accepted or granted? | Not on the same case. Every case type follows one rule: a final state allows no action, assign or unassign. CSoC has a second case type that starts as Cancelled. Only intake can create a case. Nothing creates one of these yet. See R01. |
| Q2. Can one case link to another, and take its assignee? | No. A case has no link field, and nothing assigns at intake. The only shared key is the organisation ID, which the list can filter on. |
| Q4. Where does a view of one organisation live? | Partly answered. The list can return one organisation's cases across case types, in your nation. Submission content still comes from each source system. |
| Q5. Are packaging data and approved people case types? | Not yet. The only case types are CSoC and CSoC cancelled after acceptance. |
| Q6. Can a list show data that changes after the case is created? | No. Intake data is fixed once the case exists, and it cannot be searched, filtered or sorted. |

## Evidence

"FE" is waste-packaging-regulators-fe: its paths start under `src/server/`, except `services/` and `mocks/`, which are under `src/`. "CM" is waste-regulator-case-management: its paths start under `WasteRegulatorCaseManagement/`, except `docs/`.

| ID | Prototype | Production |
|---|---|---|
| R01 | `app/views/v4/certificates-of-compliance/macros/details-accept-and-cancel-buttons/template.njk:48-55`, `app/routes/v4/certificates-of-compliance.js:216-218`, `app/lib/coc-utils.js:671-712` | CM `Cases/CaseModuleConfigs/CSoC.json:6-14`, `CSoCCancelledAfterAcceptance.json:1-10`, `Cases/CaseService.cs:419-423`; FE `routes/certificatesOfCompliance/actions/status.js:11-16`, `routes/cases/list/case-list-fetch.service.js:92`, `routes/cases/sources/index.js:3-17` |
| R02 | `app/lib/v4/allocation-layer.js:563-566`, `briefs/2026-12-09-reopen-closed-case.md` | CM `Cases/CaseService.cs:740-748, 931-934`; FE `routes/cases/list/index.njk:202-207` |
| R03 | `app/lib/v4/allocation-layer.js:473-490`, `app/routes/v4/certificates-of-compliance.js:1259-1266` | CM `Cases/CaseService.cs:472-490`; FE `routes/cases/list/case-list-fetch.service.js:69` |
| R04 | `briefs/2026-11-26-case-management-model.md`, `app/routes/v4/cdp-migration.js:782` | CM `Cases/CaseService.cs:166-173, 198`, `Cases/Case.cs:96-100, 125-129`, `Cases/CaseEndpoints.cs:57-190`, `docs/cases.md:40` |
| R05 | `app/lib/v4/allocation-layer.js:405-469` | CM `Cases/CaseService.cs:779-800`, `docs/cases.md:246-256` |
| R06 | `app/lib/v4/allocation-layer.js:754-817` | CM `Cases/CaseService.cs:750-758, 805-826`, `docs/cases.md:293-311`; FE `routes/cases/list/controller.js:107-156` |
| R07 | `app/routes/v4/certificates-of-compliance.js:1220-1250` | CM `Cases/CasePersistence.cs:263-283`; FE `routes/cases/list/case-list-fetch.service.js:15-46` |
| R08 | `app/routes/v4/cdp-migration.js:194-201` | CM `Cases/CasePersistence.cs:177-196`, `Cases/CaseSort.cs:70-82`; FE `routes/cases/list/case-list-fetch.service.js:90-98` |
| R09 | `app/lib/v4/server-list.js:13-65`, `app/routes/v4/cdp-migration.js:252-255, 2312-2325, 2880-2885` | CM `Cases/CaseSort.cs:70-82`; FE `routes/cases/list/index.njk:42-48` |
| R10 | `app/lib/coc-utils.js:204-211`, `app/routes/v4/cdp-migration.js:356-375, 504-512` | CM `Cases/CasePersistence.cs:256-261, 289-292`; FE `routes/cases/list/index.njk:130-134` |
| R11 | `app/routes/v4/cdp-migration.js:202-212` | CM `Cases/CaseQuery.cs:47-60`; FE `routes/cases/list/case-list-fetch.service.js:90-98`, `locales/en.json:492, 503` |
| R12 | `app/data/v4-basic-users.json`, `app/lib/v4/allocation-layer.js:83-96` | CM `docs/cases.md:214-217`; FE `routes/auth/controller.js:255-273` |
| R13 | `app/lib/v4/regulator-nation.js:33-52`, `app/routes/v4/cdp-migration.js:2458-2460` | CM `Cases/CaseNationScope.cs:14-24`, `docs/cases.md:128-134`; FE `routes/cases/list/controller.js:64-70` |
| R14 | `app/views/v4/includes/allocation/activity.njk:42-59` | CM `Cases/AddCaseNoteRequest.cs:10-16`, `docs/cases.md:313-333` |
| R15 | `app/views/v4/registration/registration-details.njk:155-210, 316-332`, `app/views/v4/packaging-data/submission-details.njk:160-225` | FE `mocks/waste-organisations/fixtures.js:17-60`, `services/account-api.service.js:14-108`; CM `docs/cases.md:64-65` |
| R16 | `app/routes/v4/cdp-migration.js:1337-1372, 1830-1862, 3100-3115` | CM `docs/cases.md:63`, `Cases/CaseEndpoints.cs:281-291`, `Cases/Case.cs:112`, `Cases/CaseResponse.cs:101` |
| R17 | — | FE `routes/certificatesOfCompliance/common/constants.js:126-131`, `routes/cases/detail/partials/csoc-submission-detail.njk:184-201`; CM `Cases/CaseModuleConfigs/CSoC.json:6-10` |
| N01 | `app/routes/v4/certificates-of-compliance.js:308-316` | CM `Cases/CaseService.cs:286-320`, `docs/cases.md:208-212` |
| N02 | `app/views/v4/certificates-of-compliance/macros/details-status-and-organisation/template.njk:136-169` | FE `routes/cases/detail/case-summary-mapping.js:62-63`, `routes/certificatesOfCompliance/detail/detail-mapping-history.js:15-67` |
| N03 | `app/views/v4/certificates-of-compliance/macros/details-previous-years/template.njk:83-89` | FE `routes/cases/detail/partials/csoc-submission-detail.njk:155-375` |
| N04 | `app/views/v4/includes/allocation/activity.njk:62-123` | FE `routes/cases/detail/case-summary-mapping.js:19-54`; CM `Cases/CaseResponse.cs:96-121`, `Cases/CaseService.cs:482-488` |
| N05 | `app/lib/v4/allocation-layer.js:174-176, 718-725` | CM `docs/cases.md:210-212`; FE `routes/cases/list/index.js:24-55` |
| N06 | `app/lib/v4/allocation-workload.js:1-30` | CM `Cases/CaseQuery.cs:47-60` |
| N07 | `briefs/2026-12-11-record-assign-and-unassign.md` | CM `docs/cases.md:219-229`, `Cases/CaseService.cs:1309-1350` |
| N08 | `app/routes/v4/cdp-migration.js:283-300` | CM `Cases/CaseQuery.cs:15-60` |
| T01 | `app/views/v4/certificates-of-compliance/includes/list-table-cells.njk:159`, `app/lib/v4/allocation-workflows.js:152-160` | FE `routes/cases/list/index.njk:57, 168-201`, `routes/cases/list/controller.js:32-38` |
| T02 | `app/views/v4/certificates-of-compliance/includes/list-table-cells.njk:37` | FE `routes/certificatesOfCompliance/detail/index.js:11, 19`, `routes/cases/detail/index.js:11` |
| T03 | `app/lib/v4/allocation-workflows.js:174-175, 302` | FE `routes/cases/list/index.njk:128-163` |
| T04 | `app/views/v4/certificates-of-compliance/includes/list-table-cells.njk:51, 63-64` | FE `routes/certificatesOfCompliance/partials/compliance-row.njk:14-22`, `routes/cases/list/index.njk:69` |
| T05 | `app/views/v4/certificates-of-compliance/certificate-details.njk:119`, `app/assets/sass/_v4.scss:1093` | FE `routes/certificatesOfCompliance/detail/index.njk:23` |
| T06 | `app/views/v4/includes/before-content.njk:4-11` | FE `common/templates/layouts/page.njk:81-99` |
| T07 | `app/docs/cdp-across-journeys/requirements/v4-allocation-lists-build-guide.html:324, 335`, `app/docs/certificates-of-compliance/requirements/csoc-allocation-build-guide.html:323, 331` | FE `routes/cases/list/index.njk:6, 171` |
| T08 | `app/views/v4/certificates-of-compliance/includes/list-page-title.njk:13-19` | FE `common/templates/layouts/page.njk:77-79` |
| T09 | `app/views/v4/certificates-of-compliance/certificate-details.njk:126` | FE `routes/certificatesOfCompliance/list/index.njk:12-13`, `routes/cases/detail/partials/csoc-submission-detail.njk:15-20` |
| T10 | `app/views/v4/certificates-of-compliance/macros/details-recycling-obligations/template.njk:75-76` | FE `routes/certificatesOfCompliance/partials/tab-panel.njk:8-10`, `routes/cases/detail/partials/csoc-submission-detail.njk:207, 249` |
| T11 | `package.json` at `fec6a5f0` | FE `package.json:49, 60, 69` |
