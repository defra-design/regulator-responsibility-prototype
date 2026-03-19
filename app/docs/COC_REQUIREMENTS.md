# CoC - Requirements

Functional requirements, data needs, system constraints, and business rules for the CoC feature. Derived from the [product document](/docs/folder/certificates-of-compliance/atos_product_doc) ([Confluence source](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/5215617073/Certificates+and+Statements+of+Compliance+-+Regulator+Workflow)), kick-off sessions (September 2025), and the [process map](COC_PROCESS_MAP).

Related documents: [Research findings](COC_RESEARCH_FINDINGS), [Prototyping brief](COC_PROTOTYPING_BRIEF), [Regulatory reference](COC_OVERVIEW).

---

## Contents

- [User stories](#user-stories)
- [Business rules](#business-rules)
- [Certificate actions](#certificate-actions)
- [Data requirements — single organisation review](#data-requirements--single-organisation-review)
- [Data requirements — portfolio view](#data-requirements--portfolio-view)
- [System constraints](#system-constraints)
- [Public register requirements](#public-register-requirements)
- [Reporting requirements](#reporting-requirements)
- [Notification requirements](#notification-requirements)
- [Scope](#scope)

---

## User stories

From the updated [product document](/docs/folder/certificates-of-compliance/atos_product_doc). Reject actions were removed and replaced with cancel. Stories marked **Added** are additional requirements identified through research, kick-off sessions, or prototyping.

| # | User story |
|---|---|
| 1 | As a regulator, I can view a producer/CS's progress towards meeting their recycling obligations |
| 2 | As a regulator, I can view whether a producer/CS has submitted their certificate/statement at any time throughout the year |
| 3 | As a regulator, I can view a producer/CS's submitted declaration of compliance, which states whether compliance has been met or not |
| 4 | As a regulator, I can view the contact details of the producer/CS on the certificate or statement |
| 5 | As a regulator, I am notified when a certificate or statement of compliance is pending |
| 6 | As a regulator, I can accept a confirmation of compliance or non-compliance |
| 7 | As a regulator, I can accept a resubmitted confirmation of compliance or non-compliance |
| 8 | As a regulator, I can cancel a confirmation of compliance or non-compliance, and add a reason |
| 9 | As a regulator, I can cancel a resubmitted confirmation of compliance or non-compliance, and add a reason |
| 10 | As a regulator, I can notify a producer/CSO of the cancellation of their submission and the notification should include the reason |
| 11 | Regulators can view the combined list and statuses of the submitted confirmations — is this on the FE or via a report or both? (NB: any such report must reflect the information required by the regulations for the statement, and clearly indicate the contact details of the responsible person, in case regulators need to follow-up directly) |
| 12 | As a regulator, I can sort the list of certificates/statements by met/not met status |
| 13 | As a regulator, what other sort/filter functionality is required? |
| 14 | Add auditing requirements |
| 15 | As a regulator, I want the public register to include data on whether a producer/CS has provided a satisfactory certificate/statement of compliance — new column needed: a statement as to whether the scheme operator has (i) complied with its obligations under regulation 43(3); and (ii) provided a statement of compliance in accordance with regulation 56 |

---

## Business rules

BR1–BR6 are from the original product document. BR7–BR11 were added from kick-off sessions, regulations, and research.

| # | Rule | Source |
|---|---|---|
| BR1 | A certificate/statement must be submitted by 31 January every year, for the preceding year's obligation. [Reg 41(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must be submitted on or before 31st January in the year immediately following the relevant year."* | Product doc |
| BR2 | A certificate/statement must be submitted by an approved person. [Reg 41(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must... be signed by an approved person of the producer to verify that statement."* | Product doc |
| BR3 | The certificate displayed to regulators must include the name of the producer/CS. [Reg 41(4)(a)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must also contain... the name of the producer to which the certificate relates."* | Product doc |
| BR4 | The certificate displayed to regulators must include the name of the approved person. [Reg 41(4)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"the name of the approved person verifying the certificate."* | Product doc |
| BR5 | The certificate displayed to regulators must include the date on which the certificate was issued. [Reg 41(4)(c)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"the date of the certificate."* | Product doc |
| BR6 | If a certificate/statement is cancelled, a reason should be added and that reason should be usable in the notification to the producer/CS | Product doc |
| BR7 | A certificate/statement must be accepted for submission regardless of whether obligation has been met or not. [Reg 41(3)(a)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must state whether the producer has complied with its recycling obligations for the relevant year."* (Legal requirement confirmed during kick-off sessions) | **Added** — kick-off sessions |
| BR8 | Obligations are per-material — recycling targets are set per material in [Schedule 5](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made). [Reg 40(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer must comply with the recycling obligations set out in Schedule 5."* | **Added** — regulations |
| BR9 | Only PRNs/PERNs count as evidence of meeting recycling obligations. [Reg 40(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer may only demonstrate compliance with its recycling obligations through the acquisition of PRNs or PERNs or both."* | **Added** — regulations |
| BR10 | PRNs/PERNs for packaging waste received in December can be assigned to either the current or following compliance year. [Reg 40(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A PRN... issued in respect of packaging waste received for recycling... in the December of a year may be relied on... either in that year or in the following year."* | **Added** — regulations |
| BR11 | Compliance schemes submit a statement of compliance covering all members collectively. [Reg 56(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made): *"In relation to each year that a compliance scheme is registered, the scheme operator must send a statement to the appropriate agency."* [Reg 43(3)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/43/made): *"The scheme operator must... carry out such of the following obligations that every producer who is a member of the compliance scheme would have had but for membership."* | **Added** — regulations |

---

## Certificate actions

The product document defined accept, reject, and cancel. Based on research findings (NRW preference for "cancel" over "reject") and design decisions, **reject has been replaced by cancel** and the cancel definition has been expanded. Query was added from the [process map](COC_PROCESS_MAP) — it was not formally listed in the product document but is a core decision path in practice.

### Accept

- Regulator accepts the certificate — whether obligations are met or not
- Acceptance confirms the certificate has been received and reviewed, not that the producer is compliant
- Record outcome against the organisation
- Update compliance status
- Close the review task
- Record outcome and update compliance status

**Automation opportunity:** Both DAERA and NRW support automatic acceptance when all material obligations are met. NRW explicitly recommended this. If implemented, criteria for triggering manual review instead of auto-accept need to be defined.

### Query

- Regulator requests additional information from the producer/scheme without cancelling the submission
- Must specify which material(s) have a shortfall or what information is missing
- Record the query
- Task remains open, awaiting response
- On response: return to verification (re-check obligation calculation or PRN evidence)
- On no response or insufficient response: escalate to enforcement or cancel

### Cancel

- Regulator returns the certificate to the producer with a reason
- Common reasons: packaging data has changed and needs correcting, or the producer has time to purchase remaining PRNs before the deadline
- Must include a reason, which is communicated to the producer or scheme
- Cancellation reopens the submission, allowing the producer or scheme to resubmit
- Trigger notification to producer/scheme with cancellation reason (user stories 8–10)

**Terminology note:** Research found NRW preferred "cancel" over "reject" for being "less final." Cancel better describes the action — the submission is returned for correction, not permanently refused. A certificate can always be resubmitted after cancellation.

---

## Data requirements — single organisation review

What a caseworker needs to see when reviewing a certificate. Stage references are from the [process map](COC_PROCESS_MAP).

| Data | Why | Stage |
|---|---|---|
| Organisation name and type | Identity | 3.1 |
| Certificate/statement submission date | Procedural compliance check | 3.1 |
| Approved person name and role | Signatory verification | 3.5 |
| Companies House status of approved person | Directorship still active? | 3.5 |
| Obligation per material (tonnes) | Verification baseline | 3.3 |
| PRNs/PERNs acquired per material | Evidence check | 3.4 |
| Met/not met status per material | Core decision data | 3.4 |
| Overall met/not met | Summary status | 3.7 |
| Compliance history (previous years) | Risk context | 3.6 |
| Outstanding fees or payments | Financial compliance picture | 3.6 |
| Re-submissions of packaging data this year | Data integrity check — obligation figure may have changed | 3.6 |
| Contact details (approved person) | Follow-up if query needed | 3.9 |

---

## Data requirements — portfolio view

What regulators need to see across all organisations for a compliance year.

| Data | Why |
|---|---|
| All organisations for compliance year | Full cohort view |
| Submission status (submitted / not submitted / late) | Procedural compliance triage |
| Obligation status (met / not met) | Substantive compliance triage |
| Filter by regulator team (schemes / direct producers / enrolment) | Team workload management |
| Sort by status, date, organisation | Flexible triage |
| Count of reviewed / outstanding | Progress tracking |

---

## System constraints

From the kick-off sessions:

| Constraint | Detail |
|---|---|
| Availability date | System must be available by **1 December** — regulators begin chasing from December |
| Year rollover | Each compliance year needs its own view. Previous years must be archived or accessible |
| No push notifications | RPD currently has no push notification capability. Regulators rely on manual contact |
| Submission lock | System should prevent reopening submissions after 31 January 23:59 (agreed in principle) |

---

## Public register requirements

From user story 15 and kick-off session discussion.

The public register must show two dimensions of compliance for each producer/scheme:

| Field | What it shows |
|---|---|
| Procedural compliance | Whether the producer/scheme submitted a certificate/statement on time |
| Substantive compliance | Whether the producer/scheme met their recycling obligations |

Specific fields needed (from the product document and [Schedule 14](https://www.legislation.gov.uk/uksi/2024/1332/schedule/14/made)):
- Whether the scheme operator has complied with its obligations under [Regulation 43(3)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/43/made): *"The scheme operator must... carry out such of the following obligations that every producer who is a member of the compliance scheme would have had but for membership."*
- Whether the scheme operator has provided a statement of compliance in accordance with [Regulation 56](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made)
- Submission date and approval date (currently missing from the register)

---

## Reporting requirements

A **Power BI report** is needed alongside the RPD system view. This was agreed at the kick-off sessions as part of the MVP.

The report must contain:
- Contact details for each organisation (for chasing)
- Submission status (draft / submitted / not submitted)
- Obligation status (met / not met)
- Dates

This replaces the NPWD extract (Excel-style report) used for chasing. Fields must be aligned with the data team.

### Additional reporting needs (from UR)

> "Show changes between CS data submissions (in-year and between the years). Also, a report to breakdown the fees." — DAERA, compliance scheme managers

---

## Notification requirements

| Trigger | Recipient | Content |
|---|---|---|
| Certificate/statement accepted | Producer/scheme | Confirmation of acceptance |
| Certificate/statement cancelled | Producer/scheme | Cancellation with reason — producer can resubmit |
| Query raised | Producer/scheme | Query details — what information is needed |
| Certificate/statement pending (not yet submitted) | Regulator | Alert that deadline is approaching |

**Current state:** RPD has no push notifications. All contact is currently manual (email and phone). The kick-off sessions discussed adding persistent banners and "what happens next" messaging, but no notification infrastructure exists.

---

## Scope

### In scope (minimum legal service)

From the product document:

- Discovery activities to understand delivery approach
- Regulator journey UI for managing certificates/statements
- Regulator backend
- Email notifications to producers/CS
- Reporting and data extraction
- Public register updates (Schedule 14 para 3d and 4b(ii))

### Out of scope

- Producer/CS submission journey (separate workstream)
- Enforcement certificates
