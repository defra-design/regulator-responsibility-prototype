# Certificate of compliance — product requirements

## Problem statement

A 'Certificate of Compliance' for producers — or 'Statement of Compliance' for compliance schemes — is a formal document submitted to the environment agency every year to serve as evidence of whether a producer/CS has met its recycling obligations for the relevant year. Producers and compliance schemes have to certify their compliance yearly and the certificate must be signed and verified by an approved person. A certificate/statement of compliance must be submitted, regardless of whether the obligation has been met/not met. Failure to do so could lead to enforcement action.

Regulators need to be able to monitor progress towards fulfilling recycling obligations (through the purchase of PRNs/PERNs), and also be able to receive, view and manage certificates/statements of compliance. Currently, some of these activities are handled through the legacy system, the National Packaging Waste Database (NPWD). There is currently no way for regulators to manage certificates of compliance on RPD, and new producer/CS and regulator journeys are required.

## Success outcomes

Regulators are able to:

- Monitor producers who are at risk of failing to comply to make sure they meet recycling obligations
- See the current submission status for each obligated organisation
- Determine whether a compliance declaration has been submitted
- Accept or cancel submitted compliance declarations where required
- Producer public register is updated to reflect the compliance status
- Compliance schemes public register TBC

## Scope definition

### Minimum viable product (MVP)

**Work in progress — assumptions only**

- Regulator can see producer's/CSO's progress towards meeting their obligations
- Regulator can see whether producer/CSO has submitted their certificate/statement
- Regulator can see a producer/CS's submitted declaration of compliance, populated with the correct information
- Regulator can accept a submission
- Regulator can reject a submission
- Regulator can add a reason to a rejected submission
- Regulator can cancel a submission
- Regulator can add a reason to a cancelled submission
- Regulator service will send a notification to a producer/CSO if their submission is cancelled
- Regulator can export the list of submissions
- Regulator can view an aggregated list/report of all submissions, with their status
- The public register will be updated with the required information regarding certificates/statements of compliance (Schedule 14 para 3d and 4b (ii))
- The regulator service will capture regulator ID information for auditing purposes

### Out of scope

- Producer/CS journey
- Enforcement certificates

## Business requirements

**Status: DRAFT**

<div class="docs-increment-1">

### Increment 1 (MVP)

#### Pre-submission activities

| No. | Requirement | Prototype |
| --- | --- | --- |
| 1 | As a regulator, I want an email/a series of emails to be sent automatically to a producer/CSO to advise them that the CSOC deadline is approaching if they are at risk of not meeting their obligation. Potentially more than 1 | N/A — email templates created as design artefacts, no trigger logic needed in prototype |
| 2 | As a regulator, I can view a producer/CS's progress towards meeting their recycling obligations | Yes |
| 3 | As a regulator, I can view whether a producer/CS has submitted their certificate/statement at any time throughout the year | Yes |

#### Manage submissions list

| No. | Requirement | Prototype |
| --- | --- | --- |
| 4 | As a regulator, I can see a list of all pending submissions organised by: organisation, type, obligation (met/not met and %), submitted (date), status (pending, not submitted, accepted, cancelled) | Yes |
| 6 | As a regulator, I can view each organisation's progress in % towards their certificate/statement | Yes |

#### Manage individual submissions

| No. | Requirement | Prototype |
| --- | --- | --- |
| 14 | As a regulator, I can view a producer/CS's individual declaration of compliance, which states whether compliance has been met or not | Yes |
| 15 | As a regulator, I can view the required details of the producer/CS on the certificate or statement | Yes |
| 16 | As a regulator, I can accept a confirmation of compliance or non-compliance | Yes |
| 17 | As a regulator, I can accept a resubmitted confirmation of compliance or non-compliance | Yes |
| 18 | As a regulator, I can reject a confirmation of compliance or non-compliance | Yes — covered by cancel flow |
| 19 | As a regulator, I can reject a resubmitted confirmation of compliance or non-compliance | Yes — covered by cancel flow |
| 20 | As a regulator, I can notify a producer/CSO of the rejection of their submission and the notification should include the reason | Yes — covered by cancellation email |
| 21 | As a regulator, I can cancel a confirmation of compliance or non-compliance before it has been accepted, and add a reason | Yes |
| 22 | As a regulator, I can cancel a resubmitted confirmation of compliance or non-compliance before it has been accepted, and add a reason | Yes |
| 23 | As a regulator, I can notify a producer/CSO of the cancellation of their submission and the notification should include the reason | Yes |
| 24 | As a regulator, I can cancel a certificate/statement after it has previously been accepted, and add a reason | Yes |

#### Public register

| No. | Requirement | Prototype |
| --- | --- | --- |
| 27 | As a regulator, I want the public register to include: for producers, a statement as to whether a satisfactory certificate of compliance has been provided; for CSOs, a statement as to whether the scheme operator has provided a statement of compliance | N/A — not in scope for prototype |

#### Auditing

| No. | Requirement | Prototype |
| --- | --- | --- |
| 28 | As Defra, I want the regulator ID, date and timestamp to be recorded in the database for auditing purposes | Yes |

</div>

<div class="docs-follow-on">

### Follow-on requirements

#### Pre-submission activities

| No. | Requirement | Prototype |
| --- | --- | --- |
| — | As a regulator, I can bulk email those at risk of non-compliance | No |

#### Manage submissions list

| No. | Requirement | Prototype |
| --- | --- | --- |
| 5 | As a regulator, I can see all submissions by submitted, not submitted, accepted and cancelled status | Yes — tab-based filtering |
| 7 | As a regulator, I can search submissions by organisation name or ID | Yes |
| 8 | As a regulator, I can sort the organisation column by XXX | Yes — sortable table headers |
| 9 | As a regulator, I can sort the 'Type' column by direct producer or compliance scheme | Yes — sortable table headers |
| 10 | As a regulator, I can sort the list of certificates by obligation status 'Met' or 'Not met', and the order should be: XXX | Yes — sortable table headers |
| 11 | As a regulator, I can sort the 'Submitted' column by date, oldest first | Yes — sortable table headers |
| 12 | As a regulator, I can sort the 'Status' column by XXX, in this order: XXX | Yes — sortable table headers |
| 13 | As a regulator, I can export a list of all submissions to a CSV, including: organisation name, organisation ID, type, obligation, submission date | Yes |

#### Reporting and analytics

| No. | Requirement | Prototype |
| --- | --- | --- |
| 25 | Regulators can view the combined list and statuses of the submitted confirmations. Sub-questions: what info is needed? Where to access it (Power BI? In-service?)? What data is required (org name/CS name, has/hasn't submitted, submission date, status)? | No |
| 26 | Analytics requirements | No |

</div>

## Business rules

| No. | Business rule | Approved by and date |
| --- | --- | --- |
| 1 | A certificate/statement must be submitted by 31 January every year, for the preceding year's obligation | |
| 2 | A certificate/statement must be submitted by an approved person | |
| 3 | The certificate/statement displayed to the regulators must include the name of the producer/CS to which the certificate relates | |
| 4 | The certificate displayed to the regulators must include the name of the approved person who verified the document | |
| 5 | The certificate displayed to the regulators must include the date on which the certificate was issued | |
| 6 | If a certificate/statement is cancelled a reason should be added | |
| 7 | If a certificate/statement of compliance is cancelled, it can be resubmitted before the deadline | |
| 8 | If a certificate/statement of compliance is cancelled, and the deadline then passes... | |
| 9 | The status of a submitted certificate/statement of compliance can be met or unmet | |
| 10 | Can a certificate or statement of compliance be cancelled after 31 January? Should it be possible/not possible (regulators said this doesn't happen). If it is possible, cancel button should be visible after 31 January; if not possible, no cancel button should be shown | |
