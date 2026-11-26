---
title: Compliance checks
status: draft
started: 2026-11-16
area: v4 registration, v4 packaging data
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Compliance checks

## 1. Context and goal

- **Problem and trigger:** Compliance checks - Viewing checks on the current submission based on front-end validation and any manual checks required (user, 16 Nov 2026 — saved for later, not yet scoped)
  - Added, opportunity area 2 of 3 (user notes, 19 Nov 2026, verbatim — saved for later, not yet scoped):
    - Take the compliance checklist 27 and some example reg data
    - Run the raw data into in to show how it gets passed through
    - Create a design brief for how we present this in the system
  - Added (user, 24 Nov 2026, verbatim): "lets add to the brief conrtext about the cmpliacne checklist that is filled. it shows what information users look for and the data they get from the submission. THis is the information that we get and so thereforee can validate in the front-end. Ideally we can do this using a task list pattern showing which ones to do, which ones are vlaidated, which are flagged and which need doinng."
- **The filled checklist (how it works today):** the EA large direct registrant workbook `app/assets/spreadsheets/Compliance checklists/Large producer process and checklist/2026 (Registration Checklist (Direct Registrants) (3).xlsx`. The officer pastes the producer's organisation details CSV into its `RawData` tab. Formulas then fill the **Producer Input** column of the `Registration Details Checklist` tab, beside each question, and the officer records the result in **EA Check**. So the checklist shows two things: what the officer looks for (the question and its Notes & Guidance) and what the submission gave them (Producer Input). CSV copy without formulas: `app/assets/compliance-checklist/dp-large/[REG] registration-details-checklist-2026.csv`.
  - **Filled from the submission** (RawData column → checklist question):
    - Header: `organisation_id`, `organisation_name`, `trading_name`, `organisation_type_code`, `organisation_sub_type_code`, `subsidiary_id`, `registration_type_code`
    - Thresholds 1–3: `organisation_size` (small or large), `turnover` (over £2 million, 2 decimal places), `total_tonnage` (over 50 tonnes)
    - Org ID check: `organisation_id` (compared with enrolment in Power BI)
    - Approved/delegated person 1–2: approved and delegated person first name, last name, job title (compared with enrolment and Companies House)
    - General information 1–8: company and trading name, registered address (matches Companies House, English address), `companies_house_number`, `main_activity_sic`, `organisation_type_code`, service of notice address (UK), audit address (UK)
    - General information 13: `packaging_activity_om` (online marketplace)
    - Packaging functions 1 and 3: `packaging_activity_so/pf/im/se/hl/om/sl`, `liable_for_disposal_costs_flag`
  - **Not filled from the submission** (the officer looks elsewhere): background checks (audit tracking tool, web search), threshold 4, general information 9–12 (subsidiaries, holding company, group codes), packaging functions 2 and 4–7 (website, joiner/leaver codes, partnership CSV, brand owner CSV, last period's checklist and emails).
  - The POM (H1) and H2 packaging checklists have no formulas: nothing is filled from the submission.
  - **Inference:** the "filled from the submission" questions are the candidates for front-end validation. Some still need a second source (enrolment, Companies House), so they can be checked in the system only if that data is available (earlier decision from the user: run Companies House checks in the system, inline).
- **What the spreadsheet formulas check, and what happens on a variance** (user, 26 Nov 2026: use the formulas in the compliance scheme and direct producer spreadsheets as requirements for what needs checking and what action is required): see "Checks in the regulators' spreadsheets" at the end of this section.
- **Who:** Environment Agency officers checking large direct registrants (user, 24 Nov 2026). Other nations and teams later.
- **User needs:** [IDs from the user needs log (/docs/caseworking/research/regulator-user-needs), current IDs only, e.g. CWM-04]
- **Evidence:** [To add.] Related: `app/docs/caseworking/compliance-checks/regulator-checklist-direct-registrants.html`, `app/docs/caseworking/compliance-checks/checklist-cross-analysis.html`; example registration data in `app/assets/submission-files/organisation-details/`; earlier exploration in `app/views/v3/caseworking/compliance-checking/`.
- **Outcomes:** [what changes for the user that someone could observe, not the pages we build]
- **Done looks like:** [one or two sentences someone could check]
- **In scope:** v4 only. The registration details checklist and the POM checklist for H1 packaging data (user, 24 Nov 2026).
- **Out of scope:** the H2 packaging checklist, small direct registrants, compliance schemes and other nations: later, not at this point (user, 24 Nov 2026). v3: v4 only (user, 24 Nov 2026).
- **Constraints:** [regulations and deadlines, v3 or v4, frozen areas, the live service, what must keep working]
- **Data:** [records, fields and statuses; where they come from; which states the mock data must show; how many rows]
- **Decisions already made:** Future design (user, 26 Nov 2026): assignment is per case and task. "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo) breaks a case into required tasks, each with its own state, notes and assignee; the decision is blocked until required tasks are done. Checks here map onto those tasks. Attachments on a case or task are a separate brief: `2026-11-26-attachments.md`.
- **Assumptions:**

**Clarity:** [final scorecard from the brief skill's clarity gate: Goal and outcomes, Users and evidence, Scope, Data and rules, Done]

### Checks in the regulators' spreadsheets (requirements source)

Read from every formula, dropdown list and conditional format in the EA workbooks in `app/assets/spreadsheets/` (26 Nov 2026). Text in quotation marks is verbatim from the workbooks. Each row is a candidate requirement: what to check, the rule, and the action when the check finds a variance.

**How the two sets of workbooks differ**

- **Compliance schemes** (`Grey IT spreadsheets/EA/(Template) Registration Checker.xlsx`, `RESUBMISSION Checker`, `Member Added or Removed Checker`, `Packaging Data Accuracy Checks`, `RESUBMISSION Packaging Data Accuracy Checks`, `Packaging Data RESUBMISSIONS Calculator`): the formulas do the check. The officer pastes the registration data, the H1 and H2 packaging data, the enrolment report, the FAME report (Companies House data) and the brands file. One row per member. A formula writes a flag, and the officer writes the query in the next column.
- **Direct producers** (`Compliance checklists/Large producer process and checklist/2026 (Registration Checklist (Direct Registrants) (3).xlsx`): the formulas only show the submitted value beside the question. The officer makes the check and picks an outcome from a dropdown list. The POM, H2 and small producer checklists have no formulas.
- **Inference:** the scheme formulas are the same rules the direct producer officer applies by eye (thresholds, Companies House number, liability for disposal fees, RAM, primary activity). So they give the exact rule for the direct producer checks that are in scope.

**What happens on a variance (the same pattern in every workbook)**

1. A flag that says "Check" or "Check Required" means the officer looks at the source first (Companies House, enrolment, the website). Many are false alarms (spacing, punctuation, "Ltd" against "Limited").
2. A confirmed variance becomes a query to the scheme or producer. The wording comes from a standard response (`Schemes_Data Checks Cribsheet.xlsx` column "Example Query"; "Reg details Standard Responses" and "POM Standard Responses" tabs for direct producers).
3. The answer leads to one of three results. For direct producers the "Resubmission decisions" column gives the rule for each field:
   - **Must re-submit:** organisation ID, organisation name, Companies House number, audit address not in the UK, liable for disposal costs flag, home nation code, and subsidiary IDs and holding company code for a group.
   - **Depends on the case:** approved person (reject if no longer on Companies House), registered address (accept if first line, area and postcode are correct), organisation type code.
   - **Warning only:** "If rejecting for other reasons then ask them to correct this. Otherwise warning to correct for next submission". This applies to turnover, total tonnage, trading name, principal address, SIC code, service of notice address, registration type code, packaging activities, brand and partner files, sole trader and contact details, delegated person.
4. A rejected packaging submission gets a rejection code in the tracker comment (`26_02_18_2026 DR Tracker blank - Allocations.xlsx`, "Rejection codes"): which packaging is affected (HH, NH, AP, UN) and the size of the change (direct producer D1 to D5, where "significant" is 50% or more; scheme S1 to S3 by number of producers affected).

**Registration checks (scheme formulas: `Registration Checker`, tabs "Org Identity Checks" and "Company Details Checks")**

| # | Check | Rule in the formula | Flag | Action on variance |
|---|---|---|---|---|
| R1 | Organisation is enrolled | Companies House number is padded to 8 digits with leading zeros, then looked up in the enrolment report. Status Approved or Invited passes. Subsidiaries are not checked. | "Companies House No not enrolled"; "Enrolment applied for - check status" (status Pending) | Must be corrected before the data is accepted. Query: remove the member and register them when enrolled. |
| R2 | Name matches enrolment | Exact match, or a match after "Ltd" and "Limited" are removed. | "Name does not match"; "Companies House No does not match"; "Name and Companies House No do not match" | Officer checks by eye. Differences in spacing, punctuation or abbreviation are acceptable. Otherwise query: review and amend. |
| R3 | Approved or delegated person | Approved person's name is a director for that Companies House number in the FAME report. If not, the delegate must match the enrolment report for that organisation. | "AP does not match - Check AP manually" | Officer checks Companies House for an active director or company secretary. If not found, query the scheme. |
| R4 | Registered address | First 4 and last 4 characters of the postcode match Companies House. | "Check" | Officer compares the addresses. Accept if they are the same location. Otherwise query: review and amend. |
| R5 | Audit address is in the UK | Audit country starts with En, Sc or Wa, or is "Northern Ireland" or "NI". | "Check" | Officer reviews (the format can hide a match). Otherwise query for a UK audit address. |
| R6 | Brands | Brand owner activity is declared and the brands file has no rows for the member, or the reverse. | "Check" | Query: review and amend (either the activity or the brands file is wrong). |
| R7 | Size thresholds | Turnover: under £1 million not obligated, under £2 million small, otherwise large. Tonnage: under 25 not obligated, under 50 small, otherwise large. Assessed size is the lower of the two. Compared with `organisation_size`. Not checked for a group (`registration_type_code` GR). | "Producer is below at least one of the thresholds entirely - should they be registering?"; "Their registration does not match their turnover and/or total tonnage" | Query: should they register, or are they registered at the right size. A low figure can be correct for a group member that registers separately. |
| R8 | Group size | Every company with the same organisation ID has the same `organisation_size`. | "Not all companies in the group are reporting as the same size" | Query. |
| R9 | New member on a re-submission (`RESUBMISSION Checker`) | Member is not in the previous registration data. Joiner date is shown. | "Requires Assessment" = Yes; "Reported within 28 days?" (officer answers) | Assess only the new members. Officer checks the joiner was registered within 28 days. If late, query the reason. |
| R10 | Members added or removed (`Member Added or Removed Checker`) | Previous list compared with new list by reference (organisation ID, or "S" plus subsidiary ID). | "Removed", "Added", "Duplicate?", "Leaver?" | Query: "This member has been removed from the registration data. Why is this?" A leaver stays in the file with leaver details. Removal is correct only for a move between the large and small files. |

**Packaging data checks (scheme formulas: `Packaging Data Accuracy Checks` and the re-submission version)**

| # | Check | Rule in the formula | Flag | Action on variance |
|---|---|---|---|---|
| P1 | Liable for disposal fees | Household packaging = weight with packaging type HH or PB, or type HDC with material GL, in H1 and H2. Compared with `liable_for_disposal_costs_flag`. In a group only the holding company is liable. | "Need to report as liable"; "Reporting as liable with no HH data"; "Holding Company needs to report as liable for the group"; "Subsidiary reporting as liable"; "Small Producers cannot be liable for disposal fees" | Query: review and amend. Direct producers: must be correct before acceptance, because the public register uses it. |
| P2 | Data omitted | The member has no rows in H1, in H2, or in both. Not flagged for a seller-only member or (re-submission version) a small producer. A leaver with rows is flagged. | "No data reported H1"; "No data reported H2"; "Does not appear in the packaging data files"; "Leaver's data remains in the packaging files - needs to be removed" | Query: why, and when will it be submitted. For a leaver: remove the data and re-submit, or add it back, depending on why they left. |
| P3 | Reporting period | Every row has the `submission_period` for the data year (H1 or H2 for large, P0 for small). | "Errors in H1"; "Errors in H2"; "Errors in both periods" | Query. No wording in the cribsheet. |
| P4 | Online marketplace | `packaging_activity_om` compared with weight reported under activity OM. | "Activity not identified in Reg/Org Data"; "No weights reported" | Query: review and amend. Also ask if the methodology was sent to the Agency (it changes the registration fee). |
| P5 | Primary activity | The activity marked Primary is the activity with the highest weight. Not checked for small producers or sellers. | "Check" | Query: primary activity is X but most packaging is under Y. Review and amend. |
| P6 | Small producer packaging types | A small producer has weight under a packaging type other than SP or HDC. | "Check" | Query: review and amend. |
| P7 | Drinks container average weight | HDC weight × 1000 ÷ units, for plastic, aluminium, glass and steel. The formula gives the figure only. There is no threshold. | None: the officer judges if the weight is representative, using the producer's website. | Query: the average weight seems high or low. What containers do they supply? |
| P8 | RAM partly reported | Some eligible rows (HH, PB, HDC glass) have a RAM rating and some do not. | "Partial RAM reported - they must report RAM for all or none" | Query: report RAM for all the relevant lines or none (H1 2025, under the Regulatory Position Statement). From H2 2025 RAM is mandatory: query for the missing ratings. |
| P9 | RAM unlikely ratings | Flexible plastic rated green. Wood rated green or amber. Other material rated green or amber. The same for the medical ratings. | "Yes - request justification or amendment" | Query: is the classification correct? Amend or justify. |
| P10 | RAM all green | Every row for the member is rated green. | "All Green" | Query: is this correct? Give justification ("may indicate a dismissive or fraudulent assessment"). |
| P11 | Change on re-submission ("Data Resub Checks") | Previous against latest for total packaging, household packaging, and household plastic, glass, paper or card, fibre composite, aluminium, steel and wood: difference and % change. If the previous figure was 0 and the latest is above 0, the change is 100%. No threshold in the formula. | "Has the data changed?" Yes or No; "No notification by Scheme" | Officer judges the change and writes the query. Cribsheet: a change of 10% or more in the weight against a RAM score needs an explanation. |
| P12 | Disposal fee packaging reduced (`Packaging Data RESUBMISSIONS Calculator`) | Latest household packaging (as P1) is lower than the last accepted figure, and the member is not a leaver. | "Reduction in Disposal Fee packaging - have they provided justification?" | Query for "a detailed specific explanation". The cribsheet calls this high risk, because it changes disposal costs for all liable producers. |
| P13 | Chargeable re-submission | H1 or H2 total changed, where there was a last accepted figure and the latest is not 0. | "Chargeable Resubmission" Yes or No | A re-submission fee is due. No query. |

**Direct producer checks (dropdown outcomes: "Registration Details Checklist" tab)**

The formulas fill "Producer Input" (see "The filled checklist" above). The outcome lists show the variances the officer looks for:

| Question | Outcomes other than "Correct" |
|---|---|
| Organisation ID | "Org ID does not match validation", "Org ID contains space" |
| Turnover | "Turnover is below £2 million", "Figure is in words", "Figure is not to two decimal places", "Figure not submitted" |
| Total tonnage | "Tonnage is below 50 tonnes", "Omitted" |
| Size | "Producer may be a small producer", "Cannot assess as figure(s) omitted" |
| Approved or delegated person | "Approved/Delegated person does not match what is on power bi/enrolment checker" |
| Company name | "Companies Name does not match CH Name", "Trading Name matches Company Name" |
| Registered address | "Address does not match CH address", "Neither is an English address" |
| Companies House number | "CH missing zero", "CH does not match", "no CH - foreign company" |
| SIC code | "SIC code wrongly formatted", "SIC code does not match", "No SIC" |
| Organisation type | "Org type does match", "No org type" |
| Service of notice address | "Non-provided", "Not a UK address" |
| Audit address | "non-provided", "Address not in the UK" |

The "POM Standard Responses" tab has no formulas, but its issues match scheme checks P2, P4, P5, P8, P9 and P10 (data not submitted, activity mismatch, online marketplace, partial RAM, unlikely RAM rating, all green RAM). It adds checks that need a source outside the submission: the company website (brands, drinks containers, commonly binned items, materials), the audited accounts (number of subsidiaries) and the producer's method for weights.

**Timing rules in the direct producer tracker** (`26_02_18_2026 DR Tracker blank - Allocations.xlsx`, tabs "Reg", "H1 POM", "H2 POM"): due date = date of submission + 28 days. A second date = date of allocation + 28 days. The due date is highlighted when it has passed and when it is 10 days away or less. A repeated organisation ID is highlighted. Status is one of "Approved", "Query", "Rejected", with a RAG status and reason.

**Notes on the source**

- Three template formulas look wrong, so do not copy them as written: the liability check reads its own cell where it should read organisation size; the H2 reporting period check for large producers looks for "-H1"; the "Data Resub Checks" previous-submission lookups are broken (`#REF!`). **Inference** from reading the formulas, not confirmed with the EA.
- Fee formulas are not listed here (`Scheme Registration Fee Calculator`, `Scheme RESUBMISSION Fee Calculator`, "Fee Calculation" in `2026 Scheme Submission Ancillary Information`). They work out the fee and check nothing in the data. The two calculators hold different rates.
- Wider analysis of the same workbooks: `app/docs/caseworking/archive/spreadsheet-landscape-analysis.html`.

**Questions this raises (to carry into section 2)**

- Compliance schemes and small producers are out of scope (user, 24 Nov 2026), but the scheme workbooks are now a requirements source (user, 26 Nov 2026). Do the scheme rules apply only as the rule for the matching direct producer checks, or do scheme checks come into scope?
- P7 and P11 have no threshold in the formulas: the officer judges. What figure, if any, should the system flag at?

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

## 3. Approach

- **Existing component or pattern to reuse:** user's idea (24 Nov 2026): a task list showing which checks to do, which are validated, which are flagged and which need doing. GOV.UK task list (`govukTaskList`) is already used in `app/views/v3/compliance-checks/includes/tasklist-body.njk` and `app/views/v3/caseworking/compliance-checking/includes/submission-checklist.njk`. Related brief: `briefs/2026-11-19-registration-task-list.md`. Not yet chosen.
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| | [H1, label, hint, button, error, column…] | | [Existing: file:line · User, date · Placeholder] |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:** [consistency findings for the user to decide]

## 5. Plan

- **Pages and files that change:**
- **Must not change:**
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare:
  - Pages to open:
  - Scenarios to walk:

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
