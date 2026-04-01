# Certificate of compliance — product requirements

This document defines the product scope, objectives, and requirements for the feature or capability being delivered.

It provides a shared understanding across policy, product, design, delivery, and technical teams of:

- the problem being addressed
- the intended outcomes and success measures
- the scope of the solution
- key requirements and constraints
- dependencies, risks, and governance considerations

This document serves as a reference point for delivery teams throughout discovery, design, and implementation.

---

## Problem statement

A 'Certificate of Compliance' for producers — or 'Statement of Compliance' for compliance schemes — is a formal document submitted to the environment agency every year to serve as evidence of whether a producer/CS has met its recycling obligations for the relevant year. Producers and compliance schemes have to certify their compliance yearly and the certificate must be signed and verified by an approved person. A certificate/statement of compliance must be submitted, regardless of whether the obligation has been met/not met. Failure to do so could lead to enforcement action.

Regulators need to be able to monitor progress towards fulfilling recycling obligations (through the purchase of PRNs/PERNs), and also be able to receive, view and manage certificates/statements of compliance. Currently, some of these activities are handled through the legacy system, the National Packaging Waste Database (NPWD). There is currently no way for regulators to manage certificates of compliance on RPD, and new producer/CS and regulator journeys are required.

---

## Success outcomes

Regulators are able to:

- Monitor producers who are at risk of failing to comply to make sure they meet recycling obligations
- See the current submission status for each obligated organisation
- Determine whether a compliance declaration has been submitted
- Accept or cancel submitted compliance declarations where required
- Producer public register is updated to reflect the compliance status
- Compliance schemes public register TBC

---

## Timeline

Producers and compliance schemes must submit their Certificate or Statement of Compliance by **31 January 2027** for the 2026 compliance year, and regulators must be able to accept or cancel them.

Defra requires the functionality to be available to users by **31 October 2026**.

---

## Current state (as-is functionality)

TBC

---

## Legislative and regulatory context

- Certificate of Compliance (Producers)
- Statement of Compliance (Schemes)

---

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

---

## Business requirements

**Status: DRAFT**

### Increment 1 (MVP)

#### Pre-submission activities

| No. | Requirement | Channel |
| --- | --- | --- |
| 1 | As a regulator, I want an email/a series of emails to be sent automatically to a producer/CSO to advise them that the CSOC deadline is approaching if they are at risk of not meeting their obligation. Potentially more than 1 | Email |
| 2 | As a regulator, I can view a producer/CS's progress towards meeting their recycling obligations | RPD |
| 3 | As a regulator, I can view whether a producer/CS has submitted their certificate/statement at any time throughout the year | RPD |

#### Manage submissions list

| No. | Requirement | Channel |
| --- | --- | --- |
| 4 | As a regulator, I can see a list of all pending submissions organised by: organisation, type, obligation (met/not met and %), submitted (date), status (pending, not submitted, accepted, cancelled) | RPD |
| 6 | As a regulator, I can view each organisation's progress in % towards their certificate/statement | RPD |

#### Manage individual submissions

| No. | Requirement | Channel |
| --- | --- | --- |
| 14 | As a regulator, I can view a producer/CS's individual declaration of compliance, which states whether compliance has been met or not | RPD |
| 15 | As a regulator, I can view the required details of the producer/CS on the certificate or statement | RPD |
| 16 | As a regulator, I can accept a confirmation of compliance or non-compliance | RPD |
| 17 | As a regulator, I can accept a resubmitted confirmation of compliance or non-compliance | RPD |
| 18 | As a regulator, I can reject a confirmation of compliance or non-compliance | RPD |
| 19 | As a regulator, I can reject a resubmitted confirmation of compliance or non-compliance | RPD |
| 20 | As a regulator, I can notify a producer/CSO of the rejection of their submission and the notification should include the reason | RPD |
| 21 | As a regulator, I can cancel a confirmation of compliance or non-compliance before it has been accepted, and add a reason | RPD |
| 22 | As a regulator, I can cancel a resubmitted confirmation of compliance or non-compliance before it has been accepted, and add a reason | RPD |
| 23 | As a regulator, I can notify a producer/CSO of the cancellation of their submission and the notification should include the reason | Email |
| 24 | As a regulator, I can cancel a certificate/statement after it has previously been accepted, and add a reason | RPD |

#### Public register

| No. | Requirement | Channel |
| --- | --- | --- |
| 27 | As a regulator, I want the public register to include: for producers, a statement as to whether a satisfactory certificate of compliance has been provided; for CSOs, a statement as to whether the scheme operator has provided a statement of compliance | |

#### Auditing

| No. | Requirement | Channel |
| --- | --- | --- |
| 28 | As Defra, I want the regulator ID, date and timestamp to be recorded in the database for auditing purposes | |

### Follow-on requirements

#### Pre-submission activities

| No. | Requirement | Channel |
| --- | --- | --- |
| — | As a regulator, I can bulk email those at risk of non-compliance | |

#### Manage submissions list

| No. | Requirement | Channel |
| --- | --- | --- |
| 5 | As a regulator, I can see all submissions by submitted, not submitted, accepted and cancelled status | RPD |
| 7 | As a regulator, I can search submissions by organisation name or ID | RPD |
| 8 | As a regulator, I can sort the organisation column by XXX | RPD |
| 9 | As a regulator, I can sort the 'Type' column by direct producer or compliance scheme | RPD |
| 10 | As a regulator, I can sort the list of certificates by obligation status 'Met' or 'Not met', and the order should be: XXX | RPD |
| 11 | As a regulator, I can sort the 'Submitted' column by date, oldest first | RPD |
| 12 | As a regulator, I can sort the 'Status' column by XXX, in this order: XXX | RPD |
| 13 | As a regulator, I can export a list of all submissions to a CSV, including: organisation name, organisation ID, type, obligation, submission date | RPD |

#### Reporting and analytics

| No. | Requirement | Channel |
| --- | --- | --- |
| 25 | Regulators can view the combined list and statuses of the submitted confirmations. Sub-questions: what info is needed? Where to access it (Power BI? In-service?)? What data is required (org name/CS name, has/hasn't submitted, submission date, status)? | |
| 26 | Analytics requirements | |

---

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

---

## Technical documentation

TBC

---

## Assumptions

| Assumption | Raised by and date | Notes |
| --- | --- | --- |
| | | |

---

## Risks

| Risk | Raised by and date | Notes |
| --- | --- | --- |
| | | |

---

## Dependencies

| Dependency | Raised by | Notes |
| --- | --- | --- |
| Meet Obligations Team — to provide producer/CSO with the ability to submit and manage CSOC submissions | | |

---

## Supporting documents

| Area | Link |
| --- | --- |
| | |

---

## Decisions log

| Id | Decision | Decision made by (name, role) and date | Comments |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | | |

---

## Outstanding actions and questions

| Id | Question | Raised by | Answer | Answered by and date |
| --- | --- | --- | --- | --- |
| 1 | Public register (requirement 27). Do we add one column entitled 'Satisfactory certificate of compliance'? This will work for large producers but what do we do about producers in compliance schemes as these are technically 'Statements'. Change heading? If so, what to? Can satisfactory mean both met and unmet, or is it only met? | Kate | | |
| 2 | What do regulators need to see for previous years? | | | |
| 3 | Do we need to show non-submissions after deadline? | | | |
| 4 | Do we need to show which submissions are late? | Kate | There is no concept of a late submission | |
| 5 | If a certificate/statement of compliance is cancelled, and the deadline then passes, can a user resubmit? | | | |
| 6 | How would it work if there was a large list of certs to review — would regulators want to self-assign themselves to a certificate review? Or would a senior regulator ever need to assign a review to a compliance officer? | | | |
| 7 | Emails after acceptance for met and unmet — check | | | |
| 8 | What enforcement actions take place after an accepted unmet certificate? | | | |
| 9 | Would it be useful to have the contact details of all of the producer's employees from the RPD account? Provides more information on who could be contacted? | Alex | | |
| 10 | How do regulators currently find the contact information to get in touch with producers? Is this the reg file? | Alex | | |
| 11 | | | | |

---

## Sessions

Sessions are listed in reverse chronological order (most recent first).

### Session with Yulia — 19 March 2026

**Purpose:** Prepare for regulator workshops and validate current understanding

**Attendees:** Yulia Karabanovych, Gareth Tyler, Alex Colbeck, Stuart Burrows, Kate Larkin, Fia Virtala, Jason Smith

#### Outcomes

- Validated existing research and prepared for regulator session the following week

#### Actions

- Agenda to be provided to regulators ahead of regulator workshop

---

### Kick-off sessions — 17–18 September 2025

**Purpose:** The two kick-off sessions were held to:

- Explore the requirements for certificates and statements of compliance for producers and compliance schemes
- Understand how regulators will review, accept, reject, and chase submissions
- Compare existing NPWD processes with the new RPD approach
- Identify what must be delivered as MVP to meet the legal deadlines
- Clarify the different roles (producers, schemes, regulators, approved persons) and their responsibilities
- Capture open questions, risks, and dependencies to feed into discovery and design

**Attendees:** Gareth Tyler, Yulia Karabanovych, Simon Westcott, Malcolm Leyland, Kate Charles, Sam Clarke, Nagarajan Meyyappan, Freddie Serhan, Lola Adekunle

#### Discussion and outcomes

##### 1. Deadlines and importance of timing

- Yulia confirmed that while the legal deadline for submission is 31 January 2026, the system must be available by 1 December 2025
- From December, regulators begin weekly chasing to ensure producers/schemes are on track
- Missing PRNs in December/January can cause disruption in the PRN market, so early functionality is critical

##### 2. What counts as compliance

Two kinds of compliance were distinguished:

- **Procedural compliance:** submitting a certificate/statement by the 31 January deadline, regardless of status
- **Substantive compliance:** actually meeting recycling obligations by acquiring enough PRNs

A producer can submit a "Not met" certificate on time and still be compliant with the submission requirement, but will be pursued separately for failing to meet obligations.

##### 3. Approved person requirement

- Only an approved person can submit, by entering their PIN/digital signature
- Others in the organisation can see the obligation checker but cannot submit
- This mirrors the NPWD design

##### 4. Producer vs. compliance scheme

- Producers submit a certificate of compliance for their own company
- Compliance schemes submit a single statement of compliance covering all their members
- Schemes must demonstrate:
  - They are registered on behalf of members
  - They submitted POM (packaging data) for each member
  - They met recycling obligations for large producers collectively
- Schemes also purchase PRNs on behalf of members

##### 5. NPWD vs. RPD

In NPWD, regulators had:

- A regulator view (showing all submitted items, met/not met)
- A separate extract/report used for chasing (Excel-style, showing draft/submitted, dates, and contact info)

RPD will not replicate NPWD wholesale. The agreement was to deliver an MVP that:

- Lets regulators view submissions in RPD
- Provides a Power BI report similar to the NPWD extract, containing contact details and statuses to allow chasing

##### 6. Obligation calculator

- Obligations are set once POM data is submitted and accepted
- Calculator shows status per material (met/not met)
- From that point a draft certificate exists automatically, in "Not met" until enough PRNs are accepted
- Producers can sometimes meet obligations early (e.g. April/May)
- Compliance schemes are less likely to do so because they accept new members until 28 January
- If POM data is resubmitted, the obligation checker updates dynamically and can push a previously met status back to not met

##### 7. Submitting, rejecting, resubmitting

- Submission is an explicit action by the approved person
- Post-submit, NPWD showed "Submitted" and removed the submit button
- In RPD MVP:
  - Submission counts as complete unless regulators reject/cancel it
  - Rejection is used if submitted too early in "Not met" status and there's still time to correct
  - In that case, the submission is reopened and the button reappears
  - Regulators contact the producer/scheme manually by phone/email to explain rejection
- By 31 January 23:59, system should be locked. Yulia will confirm regulator practice but prefers not to allow reopening after the deadline

##### 8. Notifications and messaging

- RPD currently has no push notifications
- Regulators rely on manual contact
- Suggestions raised:
  - Persistent banner reminding users they must submit by 31 January
  - Clear message after submission explaining "what happens next" (e.g. you may be contacted if not met)
  - If reopened, system should explain why (to avoid confusion when users see the submit button again)

##### 9. Public register

- There are fields on the public register (submission date, approval date) currently missing that will be populated via this feature
- Register will show both:
  - Whether certificate/statement was submitted on time
  - Whether obligations were met
- This makes the difference between procedural compliance and substantive compliance visible

##### 10. Year rollover and historical access

- Each compliance year needs its own checker
- At year change, the previous year's checker must be archived, and the new year starts with zeros
- In NPWD, users could select a year
- Options discussed:
  - Provide archived views in RPD
  - Generate a downloadable PDF certificate as evidence (though not legally required)

##### 11. Research

- User research in discovery will be with regulators through workshops
- External users (producers/schemes) were excluded by senior delivery direction, but Yulia suggested revisiting at least for schemes
- Compliance schemes could add valuable perspective on messaging and usability
- Timing: ~10 days recruitment, so including schemes may extend discovery unless run in parallel
- Kate will circulate the user research plan for Gareth and Mark to review

#### Actions agreed

**Yulia:**

- Confirm with regulators whether late (31 January) rejections require reopening
- Double-check whether any email confirmations exist in RPD
- Speak with policy/regulator colleagues on acceptance/rejection rules

**Kate (UR):**

- Deliver research workshops with regulators
- Explore possibility of including compliance schemes
- Share research plan/questions for Gareth and Mark's input

**Malcolm (SD):**

- Refine blueprint with insights from both sessions
- Map full journey including submission, rejection, resubmission

**Simon (ID):**

- Note gaps around system feedback and design messaging
- Consider UI options for year rollover and archived views

**Lola (BA):**

- Prepare summary email to Yulia for validation of requirements
- Document agreed requirements and open questions on Confluence

**Team overall:**

- Align with Data Team on Power BI reporting fields
- Engage Technical Architect and Lead Developer for workflow confirmation
