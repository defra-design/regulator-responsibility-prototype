# Certificate of compliance — product document

## Problem statement

A 'Certificate of Compliance' — or 'Statement of Compliance' for compliance schemes — is a formal document submitted to the environment agency every year to serve as evidence of whether a producer/CS has met its recycling obligations for the relevant year. Producers and compliance schemes have to certify their compliance yearly and the certificate must be signed and verified by an approved person. A certificate/statement of compliance must be submitted, regardless of whether the obligation has been met/not met. Failure to do so could lead to enforcement action.

Regulators need to be able to receive, view and manage certificates/statements of compliance. Currently, this is handled through the legacy system, the National Packaging Waste Database (NPWD). There is currently no way for regulators to manage certificates of compliance on RPD, and new producer/CS and regulator journeys are required.

## Desired outcome

Regulators can:

- see the current submission status for each obligated organisation
- determine whether a compliance declaration has been submitted
- accept or cancel submitted compliance declarations where required
- view required reports

Producer public register fields are updated to reflect the compliance status.

## Scope

### In scope (Minimum Legal Service)

- Discovery activities required to understand how best to deliver this
- Regulator journey UI to be able to manage certificates/statements
- Regulator backend
- Email notifications to producers/CS
- Reporting and data extraction
- Public register — publish data to the producer/scheme register about whether each producer/compliance scheme has provided a satisfactory certificate/statement of compliance (Schedule 14 para 3d and 4b (ii))

### Out of scope

- Producer/CS journey
- Enforcement certificates

## Requirements

### User stories

1. As a regulator, I can view a producer/CS's progress towards meeting their recycling obligations
2. As a regulator, I can view whether a producer/CS has submitted their certificate/statement at any time throughout the year
3. As a regulator, I can view a producer/CS's submitted declaration of compliance, which states whether compliance has been met or not
4. As a regulator, I can view the contact details of the producer/CS on the certificate or statement
5. As a regulator, I am notified when a certificate or statement of compliance is pending
6. As a regulator, I can accept a confirmation of compliance or non-compliance
7. As a regulator, I can accept a resubmitted confirmation of compliance or non-compliance
8. As a regulator/system, I can notify the user of the acceptance of the statement/certificate
9. As a regulator, I can reject a confirmation of compliance or non-compliance, and add a comment
10. As a regulator, I can reject a resubmitted confirmation of compliance or non-compliance, and add a comment
11. As a regulator/system, I can notify the user of the rejection of the statement/certificate
12. As a regulator, I can cancel a confirmation of compliance or non-compliance, and add a reason
13. As a regulator, I can cancel a resubmitted confirmation of compliance or non-compliance, and add a reason
14. As a regulator, I can notify a producer/CSO of the cancellation of their submission and the notification should include the reason
15. Regulators can view the combined list and statuses of the submitted confirmations — is this on the FE or via a report or both? (NB: any such report must reflect the information required by the regulations for the statement, and clearly indicate the contact details of the responsible person, in case regulators need to follow-up directly)
16. As a regulator, I can sort the list of certificates/statements by met/not met status
17. As a regulator, what other sort/filter functionality is required?
18. Add auditing requirements
19. As a regulator, I want the public register to include data on whether a producer/CS has provided a satisfactory certificate/statement of compliance — new column needed: a statement as to whether the scheme operator has (i) complied with its obligations under regulation 43(3); and (ii) provided a statement of compliance in accordance with regulation 56

### Business rules

1. A certificate/statement must be submitted by 31 January every year, for the preceding year's obligation
2. A certificate/statement must be submitted by an approved person
3. The certificate displayed to the regulators must include the name of the producer/CS to which the certificate relates
4. The certificate displayed to the regulators must include the name of the approved person who verified the document
5. The certificate displayed to the regulators must include the date on which the certificate was issued
6. If a certificate/statement is cancelled, a reason should be added and that reason should be usable in the notification to the producer/CS (to be checked with regulators)

## Kick-off sessions (17–18 September 2025)

The two kick-off sessions were held to:

- Explore the requirements for Certificates and Statements of Compliance for producers and compliance schemes
- Understand how regulators will review, accept, reject, and chase submissions
- Compare existing NPWD processes with the new RPD approach
- Identify what must be delivered as Minimum Viable Product (MVP) to meet the legal deadlines
- Clarify the different roles (producers, schemes, regulators, approved persons) and their responsibilities
- Capture open questions, risks, and dependencies to feed into discovery and design

### Discussion and outcomes

#### 1. Deadlines and importance of timing

- While the legal deadline for submission is 31 January 2026, the system must be available by 1 December 2025
- From December, regulators begin weekly chasing to ensure producers/schemes are on track
- Missing PRNs in December/January can cause disruption in the PRN market, so early functionality is critical

#### 2. What counts as compliance

Two kinds of compliance were distinguished:

- **Procedural compliance:** submitting a certificate/statement by the 31 January deadline, regardless of status
- **Substantive compliance:** actually meeting recycling obligations by acquiring enough PRNs

A producer can submit a "Not met" certificate on time and still be compliant with the submission requirement, but will be pursued separately for failing to meet obligations.

#### 3. Approved person requirement

- Only an Approved Person can submit, by entering their PIN/digital signature
- Others in the organisation can see the obligation checker but cannot submit
- This mirrors the NPWD design

#### 4. Producer vs compliance scheme

- Producers submit a Certificate of Compliance for their own company
- Compliance schemes submit a single Statement of Compliance covering all their members

Schemes must demonstrate:

- They are registered on behalf of members
- They submitted POM (packaging data) for each member
- They met recycling obligations for large producers collectively
- Schemes also purchase PRNs on behalf of members

#### 5. NPWD vs RPD

In NPWD, regulators had:

- A regulator view (showing all submitted items, met/not met)
- A separate extract/report used for chasing (Excel-style, showing draft/submitted, dates, and contact info)

RPD will not replicate NPWD wholesale. The agreement was to deliver an MVP that:

- Lets regulators view submissions in RPD
- Provides a Power BI report similar to the NPWD extract, containing contact details and statuses to allow chasing

#### 6. Obligation calculator

- Obligations are set once POM data is submitted and accepted
- Calculator shows status per material (met/not met)
- From that point a draft certificate exists automatically, in "Not met" until enough PRNs are accepted
- Producers can sometimes meet obligations early (e.g., April/May)
- Compliance schemes are less likely to do so because they accept new members until 28 January
- If POM data is resubmitted, the obligation checker updates dynamically and can push a previously met status back to "Not met"

#### 7. Submitting, rejecting, resubmitting

- Submission is an explicit action by the Approved Person
- Post-submit, NPWD showed "Submitted" and removed the submit button

In RPD MVP:

- Submission counts as complete unless regulators reject/cancel it
- Rejection is used if submitted too early in "Not met" status and there's still time to correct
- In that case, the submission is reopened and the button reappears
- Regulators contact the producer/scheme manually by phone/email to explain rejection
- By 31 January 23:59, system should be locked — preference is not to allow reopening after the deadline

#### 8. Notifications and messaging

- RPD currently has no push notifications
- Regulators rely on manual contact

Suggestions raised:

- Persistent banner reminding users they must submit by 31 January
- Clear message after submission explaining "what happens next" (e.g., you may be contacted if not met)
- If reopened, system should explain why (to avoid confusion when users see the submit button again)

#### 9. Public register

- There are fields on the public register (submission date, approval date) currently missing that will be populated via this feature
- Register will show both whether certificate/statement was submitted on time and whether obligations were met
- This makes the difference between procedural compliance and substantive compliance visible

#### 10. Year rollover and historical access

- Each compliance year needs its own checker
- At year change, the previous year's checker must be archived, and the new year starts with zeros
- In NPWD, users could select a year

Options discussed:

- Provide archived views in RPD
- Generate a downloadable PDF certificate as evidence (though not legally required)

#### 11. Research

- User research in discovery will be with regulators through workshops
- External users (producers/schemes) were excluded by senior delivery direction, but including compliance schemes was suggested as they could add valuable perspective on messaging and usability

### Actions agreed

- Confirm with regulators whether late (31 January) rejections require reopening
- Double-check whether any email confirmations exist in RPD
- Speak with policy/regulator colleagues on acceptance/rejection rules
- Deliver research workshops with regulators
- Explore possibility of including compliance schemes in research
- Refine service blueprint with insights from both sessions
- Map full journey including submission, rejection, resubmission
- Note gaps around system feedback and design messaging
- Consider UI options for year rollover and archived views
- Document agreed requirements and open questions
- Align with Data Team on Power BI reporting fields
- Engage Technical Architect and Lead Developer for workflow confirmation
