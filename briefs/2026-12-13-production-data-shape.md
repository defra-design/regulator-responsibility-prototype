---
title: Store the prototype's data in the production shape
status: done
started: 2026-12-13
area: data (app/data, app/lib/data); v4 first, v3 reads the same files
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Store the prototype's data in the production shape

## 1. Context and goal

- **Problem and trigger:** the prototype's data holds the same facts as production, but with different field names, shapes and values. In engineering conversations, the same word can mean two things (`orgId` is a 6-digit number here and a UUID in production), and a status has three spellings (`Pending` here, `SUBMITTED` in case management, `Submitted` in Waste Obligations). Trigger: the data model comparison in chat on 13 Dec 2026, against case management at `54bb02d` and the front end's mocks at `7618fed` (both 11 Dec 2026). Related: `app/docs/cdp-across-journeys/audits/v4-against-production-code.md`, which compares concepts, not data.
  - User, 13 Dec 2026, verbatim: "i think i want option3 - ensure we are using the same vlaues and shape as production. Goal is still make sure everything looks and behaves currenty, but the data is the same shape ton support engineering conversations"
- **Who:** the design team and engineers talking about the data. Regulators see no change.
- **User needs:** Not needed: no change a regulator can see. [To confirm]
- **Evidence:** case management code, `waste-regulator-case-management` at `54bb02d` (`WasteRegulatorCaseManagement/Cases/Case.cs`, `CaseResponse.cs`, `CaseModuleConfigs/CSoC.json`, `docs/cases.md`). Waste Obligations, Waste Organisations and the Account API, only as the front end mocks them: `waste-packaging-regulators-fe` at `7618fed`, `src/mocks/` (`waste-obligations/declaration.js`, `waste-obligations/obligation-data.js`, `waste-organisations/fixtures.js`, `account-api/fixtures.js`, `identities.js`). Cancel reasons: `src/server/routes/certificatesOfCompliance/cancel/canonical-reason-labels.js`. **Assumption:** the mocks match the real APIs.
- **Outcomes:** someone can open a data file and see two things apart: a) what now aligns with production, with production's field names and values, and b) what is new and not in production yet. Every page looks and behaves as it does today.
  - User, 13 Dec 2026, verbatim: "make sure that what we are doing doesnt remove any existing data and functiionality - it just separates out what aligns with producrtion and whats new. this data approach I like, we jut need to be clear on a) what now aligns b) bits that are new and not inproduction yet"
- **Done looks like:** every value in today's data is still there, either in a production-shaped field or in the marked block of new fields. The snapshot compare shows no page changed, and `npm test` passes.
- **In scope:** (user, 13 Dec 2026)
  - CSoC in full: the case management case record, the Waste Obligations declaration, the Waste Organisations organisation and the Account API persons, with production's field names and values.
  - Registration, packaging data and approved people: the case management wrapper only (`id`, `caseType`, `stateId`, `isTerminal`, `nation`, `orgId`, `producerType`, `sourceSystemId`, `submittedAt`, `assignedTo…`, `timeline`). Their content keeps its current shape, because production has not defined it.
  - `orgId`: records hold production's `organisation.id` (a new UUID) and `referenceNumber` (today's 6-digit number). URLs keep `?orgId=<6-digit>`. Nothing is renumbered.
  - Stored files only. The loaders in `app/lib/data/` turn the files into the rows pages read today, so pages, v3 and tests do not change.
  - Nothing is removed. Every existing value is kept: in a production field when production has one, otherwise in one marked block of fields that are new and not in production yet (user, 13 Dec 2026).
  - Case `stateId` for registration, packaging data and approved people: today's statuses written in production's style: `PENDING`, `QUERIED`, `GRANTED`, `REFUSED`, `CANCELLED`; re-submissions `ACCEPTED`, `REJECTED` (user, 13 Dec 2026). **Assumption** until production has those case types.
  - A CSoC that was never submitted has no case and no declaration id, as in the front end's mock. This applies to v4 only (user, 13 Dec 2026): v3 keeps showing what it shows today.
- **Out of scope:**
  - Session state: assignment, decisions and activity keep their current shape (user, 13 Dec 2026: stored files only).
  - Templates and macros: they keep reading today's row fields.
  - URLs: they keep `?orgId=`. Production's addresses are audit T02.
  - The content of registration, packaging data and approved people records: production has no shape for it yet (audit Q5).
- **Constraints:**
  - Every page looks and behaves as now (user, 13 Dec 2026).
  - `app/data/certificates.json` and `app/data/submissions.json` are read by v3 as well as v4 (`app/lib/data/`). v3 is kept as a record: fix what breaks, don't extend (memory `project-v3-kept-as-record`).
  - Never renumber `orgId`: about 1,600 uses in routes, views, lib, change records and docs (memory `project-organisation-data-sources`).
  - Status labels on screen are copy and must not change.
  - Production has a shape only for CSoC. Registration, packaging data and approved people have no case type yet (audit Q5).
- **Data:** CSoC, `app/data/certificates.json` (454 records, plus `aliases`), read through `app/lib/data/certificates.js`. Organisations, `app/data/organisations.json`. Registration, packaging data and people, `app/data/submissions.json` (538 records). Assignment, decisions and activity in the session (`app/lib/v4/allocation-layer.js`, `app/lib/state/`).
- **Decisions already made:** (user, 13 Dec 2026) option 3, rewrite the stored data in the production shape, over a mapping table or a back-end view. CSoC in full, a case wrapper for the rest. A UUID added and URLs kept. Stored files only. Fields with no production home go in one marked block on the record.
- **Assumptions:**
  - The front end's mocks match the real Waste Obligations, Waste Organisations and Account API shapes.
  - The state IDs for registration, packaging data and approved people.
  - Which field feeds each wrapper's `stateId` (14 Dec 2026, during the build): the registration `case` from `status`, `packagingDataCase` from `packagingStatus`, and each person's `case` from `applicationStatus`. `registrationStatus` (27 records say "Not submitted") stays as today's field only.
  - A CSoC's earlier submissions (`submissionHistory`, `previousCancellation`, `activityLog`) stay word for word in `notInProduction`, not as `timeline` entries: production keeps each submission as its own case, and they have no case ids (14 Dec 2026, during the build).
  - Production values stay as they were at `54bb02d` and `7618fed` (11 Dec 2026).

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.9 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 13 Dec 2026. Nobody ran the prototype: every row is a check to run before and after the change.

**Complexity:** a data rewrite with no new screens. The risk is in the readers, not the data: about 50 files read the three JSON files directly, and only `app/lib/data/certificates.js` builds rows. `registrations.js`, `packaging.js` and `applications.js` return the raw records.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Proof that nothing changed | What every reader gets is deep-equal before and after, for all 454 certificates, 538 submissions and every organisation: names, values and order. The snapshot alone is not enough: it crawls only v3 and v4 GET pages, samples 12 variants a path, skips downloads and exports, and masks times and today's date. | Brief "Done looks like"; `scripts/snapshot-v3.js:29-34,54,69` |
| S2 | A decision made in the session on a rewritten certificate | `app/lib/state/certificates.js` still merges by 6-digit `orgId`, and `latestDateFor` still parses the same dates, so a new decision gets the same date. | `app/lib/state/certificates.js:20,38-42` |
| S3 | A decision taken in v3 shows in v4, and the other way round | Session keys (`orgId`, `refNumber`, person `id`) stay as they are, never UUIDs. | `app/views/v4/VERSION.md` |
| S4 | An old `?orgId=` is redirected through `aliases` | v3 and v4 redirects still work. A UUID never goes in `aliases` or a URL. | `app/routes/v3/index.js:85`, `app/routes/v4/index.js:52-57` |
| S5 | Dates stored as ISO UTC | Every page shows the same date and time strings on Heroku (UTC) and on a London laptop. A BST time between 00:00 and 00:59 must not move to the day before. Three display formats exist. | `app/utils/date-utils.js`; `app/lib/data/certificates.js:296-302`; `app/routes/v4/cdp-migration.js:1662` |
| S6 | A value that is empty today | It stays empty, so the fallback still runs: hashed submission time, 40% awaiting tonnes, hashed cancel reason, `packagingStatus` falling back to `status`. Writing a made-up value into the file changes sorts. | `app/lib/data/certificates.js:283-294`; `app/lib/coc-utils.js:116,230-261`; `app/lib/data/packaging.js:21` |
| S7 | `orgId` seeds hashes, sorts and pins | Every reader still gets the same 6-digit string, leading zeros kept. The UUID has its own field name. | `app/lib/generated-submissions.js:30,72-91`; `app/lib/v4/submission-history.js`; `tests/lib/generated-submissions.test.js` |
| S8 | Cancelled after acceptance (`100167`: cancelled, accepted, cancelled, pending) | Still one certificate row with the same history. The data has no dates or ids for the earlier submissions, so none are made up. | `app/lib/coc-utils.js:358-455`; audit R01, R04 |
| S9 | A cancelled certificate leaves a "Not submitted" submission | Same output for the 3 cancelled certificates. v4 still hides the row in lists, and the export and previous years keep theirs. | `briefs/2026-11-20-v4-no-not-submitted.md` |
| S10 | The compliance year and review period close | `complianceYear` reaches readers as the same text. `closeReviewPeriod` still works with the stored date format. | `app/lib/data/certificates.js:357-381` |
| S11 | Obligation status | A stored status for each material always agrees with the derived one: Met overall means every material Met. The loader still derives it. `NoDataYet` has no prototype value. | `CLAUDE-REFERENCE.md` obligation rules; front end `obligation-data.js` |
| S12 | Tonnages | `obligated` and `accepted` carry today's figures. Surplus stays a surplus. A missing `awaitingTonnes` stays missing, not 0. Empty materials stay "not met". | `app/lib/coc-utils.js:50-64,105-129` |
| S13 | Materials | Pages show the same names. Production splits `Glass` and `GlassRemelt` and says `Paper`, where the prototype says "Paper / Card". No figure is summed or dropped. | front end `obligation-data.js`; `app/lib/coc-utils.js:27-34` |
| S14 | Cancel reasons not in production's list of six | The words on screen do not change. Each reason not in the list is kept word for word. | front end `canonical-reason-labels.js`; `app/data/certificates.json:735,742,1254,1333,1486` |
| S15 | Names split into first and last | Joining them again gives the same string for every name. "Approved person" on screen, not production's "Approved Person". | front end `account-api/fixtures.js` |
| S16 | Address and nation | The address rebuilds to the same text. A stored `nation` agrees with `regulator-nation.js` for every organisation. An organisation not in `organisations.json` still defaults to England. | `app/lib/v4/regulator-nation.js:15-43`; audit R13 |
| S17 | Another nation's record | It never shows in a v4 list, count, search or assignment. The pool sizes are the same before and after. | `app/lib/v4/regulator-nation.js:49-51`; `tests/lib/v4-regulator-area.test.js` |
| S18 | The 28 "Not submitted" certificates | They have no case and no declaration id (v4 decision). v3 still shows them as today. v4 lists still hide them, and the export and previous years still find them. | Brief section 1; `briefs/2026-11-20-v4-no-not-submitted.md` |
| S19 | Every status on every page | The loaders map back: `SUBMITTED` to Pending, `PENDING` to Pending, and so on. The labels on screen do not change. | `CLAUDE-REFERENCE.md` domain rules; `CSoC.json` |
| S20 | One submissions record is a registration, packaging data and people | The case wrapper adds no second row, no second `refNumber`, and no `stateId` that moves a tab. Scheme lanes, `-C` parents and `-R1` rows stay the same. | `app/lib/data/registrations.js:41-75,160-199`; `app/lib/v4/packaging-submissions.js:66-99` |
| S21 | People | Person ids and the first-seen order stay exactly. They key session decisions, removals and the Companies House checks file. A person's UUID goes in a new field. | `app/lib/data/applications.js:23-26,56-63` |
| S22 | Record order | Lists keep today's order, which follows the numeric orgId keys. The first 20 rows of every tab are the same before and after. | `app/lib/data/certificates.js:206`; `app/routes/v4/cdp-migration.js:1641-1652` |
| S23 | A bad or unknown id in the address | Same result as today. A UUID in `?orgId=` is not a lookup. | `app/routes/v4/cdp-migration.js:1605-1609` |
| S24 | Code that reads the files directly | It gets exactly what it gets today: v1, v2, v3, v4 routes, lib, `utils/org-types.js`, the Companies House mock. | The agent's search (about 50 files) |
| S25 | Scripts and tests that read or write the files | `npm test` (jest, `check:data`, `check:journeys`) passes unchanged. Generators (`generate-certificates.js`, `enrich-certificates-ch.js`, `update-ch-data.js`, `resubmissions-own-rows.js`) do not overwrite the new shape. | `package.json:21`; `scripts/` |
| S26 | The copy check on the commit | Moved data values under keys like `typeLabel` must not block the commit. | `scripts/check-copy.js:30-33` |
| S27 | Excel export, downloads and the activity timeline | Same cells, same rows and the same order. | `app/routes/v4/certificates-of-compliance.js:758-799` |
| S28 | Reg 43 | Still three states: compliant, not compliant, or nothing. Nothing is never `false`. | `app/lib/data/certificates.js:304-310`; memory `project-reg43-not-applicable-when-not-declared` |
| S29 | `assignedTo`, `reviewedBy`, review dates | `assignedTo` is empty in every record and stays so. No made-up assign event goes in the timeline. | `briefs/2026-12-11-record-assign-and-unassign.md` |
| S30 | The case management brief renames some of the same fields | Agree which goes first. | `briefs/2026-11-26-case-management-model.md:130-133` |

**Gotchas:**
- Three of the four loaders return raw records, and `organisations.json` has no loader.
- `orgId` is a hash seed and a session key. One character different changes generated history.
- Two orgId spaces: `submissions.json` and `certificates.json`. A producer needs one UUID across all its records.
- `npm test` runs the data checks, which read the files directly, so they fail first.
- The snapshot masks times and today's date, so a sort-by-time change can pass unseen.
- `_tmp_extract.js` at the repo root reads `submissions.json`.
- Production's `nation` is stored; the prototype's is worked out. They can disagree (audit R13).

**Questions for the team:** all answered (user, 14 Dec 2026, from options):
- **Readers:** one compatibility view. One function rebuilds today's records exactly from the new files, and every direct reader points at it in place of the JSON file. A test proves the rebuilt records equal today's, value for value.
- **Case count:** one case per producer for the current submission, with earlier events in its history. No made-up ids or dates. One case per submission is listed as not aligned yet.
- **Nation:** stored in production's values, filled from today's rule. `regulator-nation.js` reads the stored value, and a test proves it matches the old rule for every organisation.
- **Order:** this brief goes before `2026-11-26-case-management-model`, which then builds on production field names.

Taken as decided under the user's rule that nothing is removed (13 Dec 2026), and stated to the user, who did not object:
- A value production has no place for, such as a cancel reason outside the six, "Paper / Card", or glass without a remelt split, goes word for word in the marked block. No value is mapped or dropped.
- Dates are stored as ISO. Where one cannot rebuild today's text exactly, today's text goes in the marked block. Values empty today stay empty.
- The proof is the deep-equal check (S1), on top of `npm test` and the snapshot compare.
- Only `certificates.json`, `organisations.json` and `submissions.json` change. Generator scripts get a guard so they cannot overwrite the new shape.

## 3. Approach

- **Existing component or pattern to reuse:** the loaders in `app/lib/data/`. They stay the only place pages get rows from. One new compatibility view sits under them.
- **Reuse across journeys or keep isolated:** shared. v1 to v4 all read through the compatibility view.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | Compatibility view: the files hold the production shape, and one function rebuilds today's records exactly for every reader | Yes | Yes (user, 14 Dec 2026) |
| B | Keep the old files beside the new ones | | |
| C | Rewrite every reader to read the new shape | | |

**Record layout** (user, 14 Dec 2026): same files and same order. Each record has parts named after the production system:

| Part | Production source | Holds |
|---|---|---|
| `case` | case management, `Case.cs` at `54bb02d` | `id`, `caseType`, `stateId`, `isTerminal`, `submittedAt`, `lastModifiedAt`, `sourceSystemId`, `nation`, `orgId` (UUID), `producerType`, `displayData`, `decision`, `assignedToId`, `assignedToName`, `assignedAt`, `assignedBy`, `timeline` |
| `declaration` (CSoC only) | Waste Obligations, front end mock `declaration.js` at `7618fed` | `id`, `created`, `updated`, `status`, `obligationYear`, `obligations[]`, `obligationStatus`, `obligationCoveragePercentage`, `submitterName`, `isRegulation43Compliant`, `audit[]` |
| `organisation` | Waste Organisations, front end mock `waste-organisations/fixtures.js` | `id` (UUID), `referenceNumber` (today's 6-digit `orgId`), `name`, `companiesHouseNumber`, `businessCountry`, `address`, `registrations[]` |
| `persons` (CSoC only) | Account API, front end mock `account-api/fixtures.js` | `firstName`, `lastName`, `jobTitle`, `email`, `telephoneNumber`, `serviceRole` |
| `notInProduction` | none | every value with no production field, word for word |

- A never-submitted CSoC has `organisation` and `notInProduction` only: no `case` and no `declaration` (v4 rule; the compatibility view still gives v3 today's row).
- Registration, packaging data and approved people records get `case` beside their current fields. Their current fields stay where they are, because production has no shape for them yet.
- UUIDs and case ids are made from a hash of the 6-digit `orgId` and `refNumber`, so a re-run gives the same ids. Never random.
- The list of what aligns and what is new lives in the data files only (user, 14 Dec 2026): the part names and the `notInProduction` block are the list. Each file's `_comment` names the production sources and their commits.

## 4. Content

Not needed: no wording on any page changes. Status labels and every other on-screen word come out of the compatibility view exactly as today.

The copy check (`scripts/check-copy.js`) reads JSON values under keys such as `typeLabel`. Values moved word for word into `notInProduction` cancel out in its count (`netChanges`, "moves cancelled out"). If it flags any value, stop and list it here before committing.

Flagged by the copy check on 14 Dec 2026: these are not new wording. They are today's `role` values on certificate contacts and approved people in `app/data/certificates.json`, moved word for word into the Account API field `jobTitle`. The check reads any key ending in "title" as copy. Pages show them exactly as before.

| Value | From | To |
|---|---|---|
| "Environmental Manager" | `role` | `persons.*.jobTitle` |
| "Head of Environment" | `role` | `persons.*.jobTitle` |
| "Head of Compliance" | `role` | `persons.*.jobTitle` |
| "Finance Manager" | `role` | `persons.*.jobTitle` |
| "Sustainability Manager" | `role` | `persons.*.jobTitle` |
| "Operations Director" | `role` | `persons.*.jobTitle` |
| "Packaging Technologist" | `role` | `persons.*.jobTitle` |
| "Director" | `role` | `persons.*.jobTitle` |
| "Compliance Officer" | `role` | `persons.*.jobTitle` |
| "Chief Executive" | `role` | `persons.*.jobTitle` |
| "Compliance Manager" | `role` | `persons.*.jobTitle` |
| "Managing Director" | `role` | `persons.*.jobTitle` |
| "Company Secretary" | `role` | `persons.*.jobTitle` |
| "Environmental Officer" | `role` | `persons.*.jobTitle` |
| "Head of Sustainability" | `role` | `persons.*.jobTitle` |
| "Finance Director" | `role` | `persons.*.jobTitle` |

**Content designer check:** Not needed: no wording changes.

## 5. Plan

- **Pages and files that change:**
  - `app/data/certificates.json`, `app/data/organisations.json`, `app/data/submissions.json`: rewritten in the layout above by a one-off script, `scripts/production-shape/convert.js`. The script refuses to write unless the compatibility view rebuilds the old files exactly (deep-equal).
  - New: `app/lib/data/current-shape.js`, the compatibility view. It returns today's `certificates.json`, `submissions.json` and `organisations.json` content exactly.
  - Every direct reader of the three files changes one line to read the compatibility view: about 50 files across `app/routes/` (v1 to v4), `app/lib/`, `app/utils/org-types.js`, `app/data/data-loader.js`, `app/data/mock/companies-house-mock.js`, `scripts/` and `tests/`. Found with `rg "certificates\.json|submissions\.json|organisations\.json" app scripts tests _tmp_extract.js`; the exact list goes in Verification.
  - `app/lib/v4/regulator-nation.js`: reads the stored nation (production values, turned back into "England" and so on). The old rule moves into a test. Changed during the build (14 Dec 2026): it reads each organisation's `businessCountry` in `organisations.json`, not `case.nation`, because an organisation with no case (a never-submitted CSoC, an enrolment-only organisation) has no `case.nation`. Every case's `nation` is filled from the same value, and a test checks they agree.
  - Generators that write the files (`generate-certificates.js`, `enrich-certificates-ch.js`, `update-ch-data.js`, `resubmissions-own-rows.js`, `join-organisation-data.js`): a guard at the top stops them writing over the new shape.
  - New tests: the round trip (production shape → today's shape → production shape gives the same files), and nation (stored equals the old rule for every organisation).
- **Must not change:** every page and its behaviour, in v1, v2, v3 and v4. URLs and `?orgId=`. Every `orgId`, `refNumber` and person `id`. Record order. Session state. Templates. The Excel export and downloads. `aliases` and the redirects.
- **How we check it:**
  - `npm test` passes, including `check:data` and `check:journeys`, with no test changed except the readers' one-line `require`.
  - The deep-equal check (S1): the compatibility view equals the files at the commit before the change, for every record.
  - Pages expected to change in the snapshot compare: none.
  - Pages to open: the v4 CSoC list and a certificate (`100167`), a cancelled certificate, a v4 registration and packaging data record, approved people, the v3 CSoC list with a "Not submitted" row, the Excel export.
  - Scenarios to walk: S1 to S30. Most are proved by the deep-equal check. S16 and S17 by the nation test and pool sizes. S22 by the first 20 rows of each tab. S25 by running each generator to see its guard stop it.

## 6. Verification

14 Dec 2026.

- `npm test`: pass. Jest 33 suites, 777 tests, including the new `tests/lib/production-shape.test.js` (11 tests); `check:data` 17 of 17; `check:journeys` all pass. No existing test changed except its `require` line.
- Deep-equal (S1): the compatibility view equals `certificates.json`, `organisations.json` and `submissions.json` at `e97b747a`, value for value, with the same record order, alias order and materials order. Submissions match as text, key order included. A certificate's own fields can come back in a different key order. A search of `app/lib`, `app/routes`, `app/utils` and `app/views` found a loop only over `materials`, whose order holds; the evidence that nothing else depends on it is the snapshot (0 of 1,537 pages changed) and the identical exports.
- Loaders before and after (scratchpad dump): CSoC rows, previous years, current year tables, registration rows, packaging rows, approved people, applicants, and nation, area and pool for all 543 organisations plus an unknown id: all the same.
- Outside the snapshot (it crawls only v3 and v4): `currentShape.fresh('submissions')`, which the v1 routes and `org-single-view.js` now read, is the same text as `submissions.json` at `e97b747a`, and `data-loader.js` (v1 manage organisation, v2 management) gets the shared copy, also the same text. Pages load: v1 packaging data list (539 rows) and details, v1 approved person submissions (1,265 rows), v1 change organisation search, v1 manage organisation, v3 producer view search. v2 management redirects to role select first, as before.
- Time zones (S5): the loader dump and the new tests give the same result under `TZ=UTC` and `TZ=America/Los_Angeles` as under London.
- Scripts not in `npm test`: `generate-data-comparison-poc.js` runs and leaves `data-comparison-poc.json` unchanged; `data-states/csoc.js` and `discover-routes.js` run.
- Excel export: v4 `/v4/certificates-of-compliance/export-all` and v3 `/v3/certificates-of-compliance/main/export-all`, 432 rows each, cell for cell the same.
- Copy check: pass, on a temporary index holding only this change's files. It first flagged the 16 job titles listed in section 4 (moved data, not wording).
- Snapshot compare (pages changed vs expected): 1,537 pages compared, 0 changed, 0 status changed, 0 not reached, 0 new. Expected: none. The 404s on `/v3/certificates-of-compliance/certificate-details` are in both snapshots.
- Scenarios walked:
  - S1 to S15, S18 to S24, S26 to S29: proved by the deep-equal, the loader dump and the export, because every reader gets the records it got before. S5: summer times are stored in UTC (14:32 London → 13:32Z) and the view turns them back in London time, whatever the host's time zone. S6, S12 and S29: empty values stay empty (`submissionTime` null in 194 records, `assignedTo` null in all). S13 and S14: "Paper / Card" (400 records) and every cancel reason are kept word for word. S18: the 28 never-submitted CSoCs have no `case` and no `declaration` (test).
  - S16 and S17: the stored nation equals the old rule for every organisation, an unknown organisation is England, and each case's nation is its organisation's (tests). Pool sizes are the same (loader dump).
  - S22: the record order checks, plus the snapshot of every list.
  - S25: each of the five generators run, and each stopped before writing (exit 1).
  - S30: this brief goes first; `2026-11-26-case-management-model` follows.
- Pages opened: v4 CSoC list, certificate `100167`, cancelled certificate `100245`, v4 registration `R26EP4033701777`, v4 packaging data `R26EP1224436521`, v4 approved people, v3 CSoC list and never-submitted `100049`.
- Commit: this commit (see the `Brief:` trailer).
