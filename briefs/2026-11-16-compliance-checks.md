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
