---
title: Companies House data consistency
status: done
started: 2026-12-16
area: central data (app/data/), read by v3 and v4
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Companies House data consistency

**Agreed 16 Dec 2026 with option A.** The user added: "just make sure the data we have is stored in a central place for consistnecty like the rest of our data".

## 1. Context and goal

- **Problem and trigger:** Approved people in the mock data do not match the officers at Companies House (user, 16 Dec 2026). Measured on 16 Dec 2026:
  - 576 approved people. 453 belong to companies the Companies House mock has no officers for, so they cannot be checked at all.
  - Of the 110 that can be checked, `person-validator.validatePerson` gives 91 green, 8 amber, 11 red.
  - v4 marks 104 new applications `verified` (auto-approved) in `app/data/v4-companies-house-checks.json`. 103 have no officer data behind them; 1 matches. None is at a company that is not active.
  - 12 of the 104 verified rows have a job title outside the 3 Dec rule (Compliance Manager 4, Head of Compliance 6, Environmental Manager 2). `role` is a job title in the data, not the Companies House officer role, so this needs a decision, not a fix.
  - Companies House numbers: 530 of 543 organisations have one. 3 real organisations are typed "Companies House company" with no number: Canon Europa NV (105300), Under Armour Europe B.V. (106635), Conglom International Ltd (116470). The other 10 without a number are made-up enrolment-only organisations that are not companies (sole traders, partnerships, joint ventures, a mutual society, overseas). That is correct.
- **Example (user, 16 Dec 2026):** `/v4/manage-organisation/organisation-details?id=900143&view=new`. HAPPY PLANTS LIMITED, 08757301. Its auto-approved approved person app-9218 "Marcus Yates", Director, is made up. Live Companies House, 16 Dec 2026: company active; name and number correct; current directors BOYNTON, Natalie Louise; PORTER, Alan John; PORTER, Katherine Anne; PORTER, Nicholas David.
- **Who:** Regulators looking at auto-approved approved people in v4 (organisation details, approved people lists).
- **User needs:** ACC-01 ("to check company profile information has been provided and is accurate").
- **Evidence:**
  - User, 16 Dec 2026: the trigger.
  - User, 3 Dec 2026 (memory, brief `2026-12-03-approved-people-companies-house-verification`): verified = company active and the person is a Director, Company secretary, Partner or Member at Companies House. Example data lives in the central files, never a v4 overlay. organisations.json names and numbers are real.
  - `organisations.json` `_comment`: names, numbers and addresses are real (pEPR public register or Companies House).
- **Rule (user, 16 Dec 2026, verbatim):** "all auto approved applications on companies house have to correspond with companies house name and companies house number".
- **Outcomes:** A regulator who checks an auto-approved approved person against Companies House finds the person is a current officer of that company, and that the organisation's name and number are the ones on Companies House.
- **Done looks like:** For every accepted approved person at a Companies House company (auto-approved or accepted by a person), the organisation's name and number match Companies House, and the approved person's name is a current officer of that company, in a role the 3 Dec rule allows. Every organisation typed "Companies House company" has a number. A test in `npm test` fails if either breaks.
- **In scope:**
  - Every **accepted** approved person at a Companies House company: the 104 `verified` (auto-approved) and the 363 accepted by a person, about 467 people at 438 companies (user, 16 Dec 2026: "Accepted ones too"). Measured 16 Dec 2026; 360 distinct names, so some names repeat across companies.
  - Each gets the name of a real current officer of its company, from live Companies House. Email rebuilt from the new name on the same domain; the made-up phone number stays (user, 16 Dec 2026: "Real name, made-up contact").
  - Companies that are dissolved, or have no current officer the 3 Dec rule allows: listed and decided one at a time with the user (user, 16 Dec 2026: "Ask me per case").
  - The 3 organisations typed "Companies House company" with no number (user's first message, 16 Dec 2026).
  - A test that keeps it true.
- **Out of scope:**
  - Pending, rejected and removed approved people, and delegated people: reviewed by a person, so a mismatch is realistic (user, 16 Dec 2026, chose "Accepted ones too", not all).
  - The 10 enrolment-only organisations without a number: not companies, correct as they are.
  - The two Sole Traders 000098 and 000099 with numbers: known inconsistency, kept (user, 3 Dec 2026).
  - Renumbering `orgId`: never (memory "organisation data sources").
- **Constraints:**
  - Local runs use the live Companies House API (`.env` holds a key). v3 compliance checking and the registration details task list look up officers live, so a made-up name can never match there. The mock (`app/data/mock/companies-house-mock.js`) is used only without a key. Whether Heroku has a key is not known.
  - v4 approved people does not call the API. Its check result is static, from `v4-companies-house-checks.json`.
  - v3 is a record: fix breaks minimally.
- **Data:**
  - `app/data/organisations.json` (`organisation.companiesHouseNumber`), `app/data/submissions.json` (`companiesHouseNumber`, `companyNumber`, `persons[]`), `app/data/enrolments.json`, `app/data/v4-companies-house-checks.json`, `app/data/mock/companies-house-mock.js` (61 companies).
  - A name change reaches beyond `submissions.json`: `certificates.json` (both sample names found there), `notes.json`, `org-single-view-poc.json`, and possibly `submittedBy`, `account-users.json`, tests, docs and change records. `submissions.json` is shared, so v3 pages change too.
- **Decisions already made:** See Evidence (3 Dec 2026 rules), the Rule above, and the 16 Dec 2026 answers in scope.
- **Privacy note:** real officers' names will sit beside made-up emails and phone numbers and made-up history on the public Heroku app. Companies House officer names are public. The user chose this on 16 Dec 2026.
- **Assumptions:**

**Clarity:** (16 Dec 2026) Goal and outcomes 0.8 / 0.8 · Users and evidence 0.7 / 0.7 · Scope 0.8 / 0.7 · Data and rules 0.8 / 0.7 · Done 0.8 / 0.7

## 2. Scenarios

From the `business-analyst` agent, 16 Dec 2026, checked against the data.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Auto-approved person at an active company (e.g. app-9218, HAPPY PLANTS LIMITED 08757301) | Name is a current officer of 08757301 on Companies House; organisation name and number match Companies House | User, 16 Dec 2026; live Companies House, 16 Dec 2026 |
| S2 | Person accepted by a regulator at a Companies House company | Same as S1 | User, 16 Dec 2026 ("Accepted ones too") |
| S3 | Only officers who have not resigned are used | No resigned officer is chosen | `scripts/update-ch-data.js:727` does this; live API gives `resigned_on` |
| S4 | Company dissolved, or no current Director, Company secretary, Partner or Member | Not changed; listed for the user to decide one at a time | User, 16 Dec 2026 ("Ask me per case") |
| S5 | Same made-up name at several companies (467 people, 360 names) | Each person gets an officer of their own company; a real officer may sit at several companies only if Companies House says so | Measured 16 Dec 2026 |
| S6 | The person also signs CSoCs or is the account's `submittedBy` | `certificates.json` `signer.name`, `contact.name`/`email` and `submissions.json` `submittedBy` change with the person | `certificates.json` (app-9218 signer and contact); `app/lib/data/certificates.js:51` puts the signer name into cancel text |
| S7 | Name also in `notes.json`, `org-single-view-poc.json`, `account-users.json`, docs, change records, tests | Each place is found by grep for each old name, and changed or left on purpose | Grep 16 Dec 2026: "Peter Charles" in notes.json and org-single-view-poc.json |
| S8 | Email | Rebuilt from the new name on the same domain; phone number unchanged | User, 16 Dec 2026 |
| S9 | Role is a job title (Compliance Manager, Head of Compliance) | Role becomes the officer's Companies House role (Director, Company secretary…) | 3 Dec 2026 rule; `person-validator.js:142` maps job titles to officer roles |
| S10 | Name format | Companies House "SURNAME, Forenames" becomes "Forename Surname"; middle names follow `namesMatch` (`person-validator.js:125`) | `scripts/update-ch-data.js:745` |
| S11 | Not-on-Companies-House people (app-9509 to 9511 accepted; others pending or rejected) | Not changed: sole trader, partnership, joint venture | `v4-companies-house-checks.json` |
| S12 | Scottish (SC) and Northern Irish (NI) companies, and FC/BR overseas companies | In scope, same rule | Memory: FC and BR count as Companies House companies (3 Dec 2026). **Assumption** for SC/NI |
| S13 | Canon Europa NV (105300), Under Armour Europe B.V. (106635), Conglom International Ltd (116470): typed Companies House company, no number | A real FC or BR number if Companies House has one; never a made-up number. Otherwise `organisationType` becomes `Overseas company` and they are out of the person rule | Public register CSV: no number for any of them, addresses in the Netherlands and Ireland |
| S14 | Accepted approved person replaced in v4 by a later pending one (`REPLACED_AP_IDS`), or removed | Renamed like any accepted person | `app/routes/v4/cdp-migration.js:1300-1311` |
| S15 | Admin and basic users at the organisation | Not changed | Out of scope |
| S16 | v3 pages read the same `submissions.json` | v3 shows the new names; v3 Companies House checks now match on live lookups | Memory: v3 is a record |
| S17 | Data drifts again later | A test in `npm test` fails | Done looks like |
| S18 | Mock companies whose officers were made up "for prototype coverage" (`companies-house-mock.js` header) | Real officers from the live fetch replace them, so mock and live agree | `companies-house-mock.js:1-17` |
| S19 | An organisation has several accepted approved people over time | Each gets a different current officer where the company has enough; otherwise the same officer | **Assumption** |

**Gotchas:**
- `scripts/update-ch-data.js` already did something like this for 125 submissions. It uses `Math.random` and title-cases `orgName` (`:715`), so do not run it again as it is. Reuse its officer filter and name format.
- A test cannot call the live API, and Heroku may have no key. The test needs a stored list of officers per company. That is an approach choice (step 3).
- Many v3 and v4 pages change in the snapshot compare. The expected list is "pages that show an accepted approved person's name or email".
- Live Companies House changes over time: the stored list is right on the day it is fetched.
- Generated submission files (`app/lib/generated-submissions.js`) may include the contact name. To check at build.

**Questions for the team (all answered by the user, 16 Dec 2026):**
1. Accepted approved people that v4 hides (replaced by a later application) or that were removed: rename them too? **Yes, all accepted.**
2. Role: set it to the officer's Companies House role, or keep the job title? **The officer's Companies House role** (Director, Company secretary, and so on).
3. The 3 overseas organisations: if Companies House has no FC or BR number? **Change their type** to what they are. The data already has `Overseas company` (`enrolments.json`, 900183 and 900187).

**Complexity:** High on volume (about 467 people at 438 companies, live API), low on logic. The risk is keeping a name in step across files, and the test.

## 3. Approach

- **Existing component or pattern to reuse:** `app/lib/companies-house.js` (live client, rate limit), `app/lib/person-validator.js` (`namesMatch`, `mapRole`), the officer filter and name format in `scripts/update-ch-data.js:727-756`, the mock's `getMockCompanyProfile` / `getMockCompanyOfficers`.
- **Reuse across journeys or keep isolated:** Central data, read by v3 and v4. No v4 overlay (user, 3 Dec 2026).

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | One script fetches each company's profile and current officers from live Companies House **once** and stores them in a committed file. The mock reads that file, so pages without a key match too. The same script then rewrites each accepted approved person (name, role, email) in every file that holds them, picking officers the same way every run. A test checks the data against the stored file. | Yes: works with and without a key, and `npm test` can check it with no network | Chosen (user, 16 Dec 2026) |
| B | The same script, but nothing is stored. The test checks only the shape, and matching is proved by a one-off live run. | No: Heroku without a key keeps the old mock officers, and drift is not caught | |

## 4. Content

Not needed: data only. No template wording is added, changed or removed. Names, roles, emails and `organisationType` are data values, and `scripts/check-copy.js` does not read those keys.

**Wording to remove:** none.

**Content designer check:** not needed (no wording).

## 5. Plan

- **Pages and files that change:**
  - New `scripts/sync-companies-house.js`: fetch (needs the `.env` key, about 880 live calls within the client's rate limit), then rewrite. The fetch and the rewrite are separate steps, so the rewrite can be run again without the network.
  - New central file `app/data/companies-house.json`, beside `organisations.json` and `submissions.json` and in the same style (`_comment`, `_source`, then the records): each company's profile and current officers, keyed by company number, with the date fetched (user, 16 Dec 2026: stored centrally like the rest of the data). `app/data/mock/companies-house-mock.js` reads it first, and keeps its own entries only for numbers the file does not hold. The test reads the same file. No second copy anywhere.
  - `app/data/submissions.json`, `app/data/enrolments.json` (accepted only), `app/data/certificates.json` (`signer`, `contact`), `app/data/notes.json`, `app/data/org-single-view-poc.json`, `app/data/account-users.json` and any other file the per-name grep finds.
  - `app/data/organisations.json` and `submissions.json` `organisationType` for 105300, 106635 and 116470, if Companies House has no FC or BR number for them.
  - New test, e.g. `tests/companies-house-consistency.test.js`, that checks every accepted approved person at a Companies House company is a current officer, in an allowed role, of a company whose stored name and number match the organisation, and that every Companies House company has a number. Cases the user keeps as exceptions (S4) are listed in the test by person ID.
- **Must not change:** `orgId`; organisation names, numbers and addresses, unless Companies House says otherwise (then they are listed for the user first); pending, rejected and delegated people; admin and basic users; phone numbers; v4 check results in `v4-companies-house-checks.json`, unless the user decides a case (S4); any template.
- **Stop points with the user during the build:** after the fetch, the list of dissolved companies or companies with no allowed officer (S4), the 3 overseas searches (S13), and any organisation name that differs from Companies House.
- **How we check it:**
  - `npm test` passes, with the new test.
  - Pages expected to change in the snapshot compare: pages that show an accepted approved person's name, role or email, in v3 and v4 (approved people, organisation details, CSoC signatory, registration details, compliance checking); pages that show the type of the 3 overseas organisations. Nothing else.
  - Pages to open: `/v4/manage-organisation/organisation-details?id=900143&view=new`, the v4 approved people list (Completed tab), one CSoC whose signer changed, one v3 compliance-checking page with a live lookup, and Canon Europa NV.
  - Scenarios to walk: S1, S2, S4, S6, S9, S13, S14, S16.

## 6. Verification

**Build, 16 Dec 2026:**
- Fetched 505 companies from live Companies House into `app/data/companies-house.json` (490 active; 13 dissolved, in administration or liquidation; 1 not found). The Companies House mock reads it first.
- 447 accepted approved people now match a current officer (name and role). Names, emails and roles changed with them in `submissions.json`, `certificates.json` (signer, contact, approved person) and `notes.json`.
- Decisions taken during the build (user, 16 Dec 2026):
  - 14 people at companies that are not active: kept as exceptions, listed in the test.
  - The validator did not match surnames of two words or with extra spaces. Fixed in `app/lib/person-validator.js` `namesMatch` (outside the plan; the user chose "Fix the validator"), with 3 new tests. 4 organisations with no person officers (2 LLPs, 1 UK establishment, 1 registered society) are exceptions.
  - Canon Europa NV (105300) now has FC012104. Conglom International Ltd (116470) and Under Armour Europe B.V. (106635, FC026485 closed) are now `Overseas company`.
  - Organisation names: "some companies are compliance schemes remember if that chanfes anything then use CH name for all". The 38 names that differ from Companies House beyond case, punctuation and Ltd/Limited now take the Companies House name, in every record of the organisation and in `data-comparison-poc.json`. Scheme names are only held in their own records, so no member link breaks. About 400 more names differ only in capitals or Ltd/Limited and were left.
- New test `tests/lib/companies-house-data.test.js` (4 checks) passes.

**Verification:**
- `npm test`: 835 pass, 2 fail in `tests/lib/companies-house.test.js`. Both pinned the old made-up mock officers of 02837918 (5 officers; every name "SURNAME, Forename"). The real record has 10 current officers, one a company. Waiting for the user.
- Snapshot compare: 1592 pages, 634 changed, 3 went from 500 to 200, 93 not reached and 89 new (lists sorted by name now lead the crawl to other records). A word-level check of every changed page: all changed words come from the data change, except on 55 list, allocation and detail pages, where the rows shown or the seeded allocation moved. The v3 and v4 seeds sort by organisation name, so the 38 renames move a few seeded assignments (for example v4 registration Unassigned 30 → 31).
- The user agreed to update the 2 old mock tests: 02837918 now expects 10 officers, and the name format check skips company officers and allows hyphenated surnames.

**After the first commit (802f3289), 16 Dec 2026:**
- 27 delegated people (32 records) shared a name with their organisation's approved person and had been renamed. That was out of scope, so their names are back as they were, and the script now skips delegated people.
- A person with two Companies House roles now takes the role from their first entry in Companies House order, as the validator does. 20 people changed role only.
- LLP members: the validator now maps the role "Member" to an LLP member, and a designated member matches it (user chose "Map Member"). 3 new tests.
- 3 auto-approved people had no current officer match: app-9196, app-20108 and app-9182 (user: "Not auto-approved"). They are out of `v4-companies-house-checks.json`, so v4 now shows them as change of approved person applications. A new test checks no auto-approved person is an exception.
- Northpak (app-20333) keeps the name TLJC TM LTD (user: "Keep TLJC TM LTD").
- The data test now runs the real validator: every accepted approved person outside the 18 exceptions is green against active companies.
- `npm test`: 841 pass across 40 suites. `node scripts/check-copy.js`: no output.
- Pages:
  - v3 live lookup, `/v3/compliance-checks/registration-details--task-list?orgId=900143`: Alan Porter, HAPPY PLANTS LIMITED, green tag.
  - v4 CSoC: the 22 renamed signers are all on "Not submitted" CSoCs, so no case page shows them. Renamed organisations do show, for example PAPERPAK LIMITED on `/v4/certificates-of-compliance/all-users/certificate-details?caseId=133VVMBMX03016DK508B21S00W`.
- Not done: a search of docs and change records for each old name. `org-single-view-poc.json` and `account-users.json` were left as they are. The fetch keeps only the first 100 officers of each company.
