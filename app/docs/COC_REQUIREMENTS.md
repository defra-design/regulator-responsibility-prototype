# CoC - Requirements

Requirements, scope, and detailed specifications for the CoC feature. Derived from the [product document](/docs/folder/certificates-of-compliance/atos_product_doc) ([Confluence source](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/5215617073/Certificates+and+Statements+of+Compliance+-+Regulator+Workflow)), kick-off sessions (September 2025), and the [process map](COC_PROCESS_MAP).

Related documents: [Research findings](COC_RESEARCH_FINDINGS), [Prototyping brief](COC_PROTOTYPING_BRIEF), [Regulatory reference](COC_OVERVIEW), [Minimum regulatory requirements](COC_MINIMUM_REGULATORY_REQUIREMENTS).

---

## Contents

- [Requirements](#requirements)
- [Scope](#scope)
- [Certificate actions](#certificate-actions)
- [Data requirements](#data-requirements)
- [Notifications and reporting](#notifications-and-reporting)
- [Late submissions](#late-submissions)
- [System constraints](#system-constraints)

---

## Requirements

Consolidated from the [product document](/docs/folder/certificates-of-compliance/atos_product_doc), kick-off sessions, and the [2024 Regulations](https://www.legislation.gov.uk/uksi/2024/1332/contents/made). Each requirement is stated once. See also [minimum regulatory requirements](COC_MINIMUM_REGULATORY_REQUIREMENTS) for the full regulatory analysis.

### Statutory — from the regulations

These are non-negotiable. They come directly from the [Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024](https://www.legislation.gov.uk/uksi/2024/1332/contents/made).

| # | Requirement | Regulation |
|---|---|---|
| R1 | **Receive certificates of compliance from individual producers.** [Reg 41(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A producer... must submit... a certificate of compliance to the appropriate agency"* | [Reg 41](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) |
| R2 | **Receive statements of compliance from compliance schemes, covering all members collectively.** [Reg 56(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made): *"The scheme operator must send a statement to the appropriate agency."* | [Reg 56](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made), [Reg 43(3)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/43/made) |
| R3 | **Certificates must be submitted by 31 January each year, for the preceding year's obligations.** [Reg 41(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must be submitted on or before 31st January in the year immediately following the relevant year."* | [Reg 41(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) |
| R4 | **Certificates must be signed by an approved person.** [Reg 41(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must... be signed by an approved person of the producer to verify that statement."* | [Reg 41(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) |
| R5 | **Accept certificates regardless of whether obligations have been met or not.** [Reg 41(3)(a)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must state whether the producer has complied with its recycling obligations for the relevant year."* | [Reg 41(3)(a)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) |
| R6 | **Display producer/scheme name, approved person name, contact details, and certificate date.** [Reg 41(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must also contain (a) the name of the producer... (b) the name of the approved person... (c) the date of the certificate"* | [Reg 41(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) |
| R7 | **Show obligation met/not met status per material.** [Reg 40(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer must comply with the recycling obligations set out in Schedule 5."* | [Reg 40(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made), [Schedule 5](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made) |
| R8 | **Show PRN/PERN evidence against obligation per material — only PRNs/PERNs count.** [Reg 40(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer may only demonstrate compliance... through the acquisition of PRNs or PERNs or both."* | [Reg 40(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made) |
| R9 | **PRNs/PERNs acquired in December can count towards the current or following compliance year's obligations.** [Reg 40(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A PRN... issued in respect of packaging waste received for recycling... in the December of a year may be relied on... either in that year or in the following year."* | [Reg 40(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made) |
| R10 | **Public register must show procedural compliance (submitted on time).** [Schedule 14, para 3d](https://www.legislation.gov.uk/uksi/2024/1332/schedule/14/made) | [Schedule 14](https://www.legislation.gov.uk/uksi/2024/1332/schedule/14/made) |
| R11 | **Public register must show substantive compliance (obligations met).** [Schedule 14, para 4b(ii)](https://www.legislation.gov.uk/uksi/2024/1332/schedule/14/made) | [Schedule 14](https://www.legislation.gov.uk/uksi/2024/1332/schedule/14/made) |

### Operational — from the product document, research, and kick-off sessions

These are needed to deliver a usable service. Not individually mandated by regulation but derived from user research, the [product document](https://eaflood.atlassian.net/wiki/spaces/EDIA/pages/6470632945/Product+Definition+Scope+Certificates+and+Statements+of+Compliance+Regulators), kick-off sessions, and the [process map](COC_PROCESS_MAP).

| # | Requirement | Source |
|---|---|---|
| R12 | Regulators can accept, cancel, or query a certificate (see [certificate actions](#certificate-actions)) | Product doc, process map |
| R13 | Cancellation must include a reason, communicated to the producer or scheme | Product doc |
| R14 | Verify approved person is a valid signatory (Companies House check) | UR, process map |
| R15 | View all organisations and their submission status for a compliance year | Product doc, UR |
| R16 | Filter and sort by submission status, obligation status, and registration type | Product doc |
| R17 | Identify non-submissions after the 31 January deadline | Product doc, process map |
| R18 | Monitor obligation progress throughout the year to chase producers before deadline | Product doc, UR |
| R19 | Extract CoC data for chasing, reporting, and audit | Product doc, kick-off sessions |
| R20 | Public register must include submission date and approval date | Kick-off sessions |
| R21 | Audit trail for all decisions | Product doc |
| R22 | Notify producers of acceptance, cancellation (with reason), or query | Product doc |
| R23 | Accept late submissions with a "Late" indicator (see [late submissions](#late-submissions)) | Process map, risk analysis |
| R24 | Allocate certificate submissions to caseworkers within RPD | UR, kick-off sessions |
| R25 | Send periodic reminders to producers/schemes to comply with obligations before the 31 January deadline | UR, kick-off sessions |

---

## Scope

How the requirements map to delivery priorities.

### Must have — statutory

Without these, regulators cannot fulfil their legal obligations under the [2024 Regulations](https://www.legislation.gov.uk/uksi/2024/1332/contents/made).

| Feature | Requirements |
|---|---|
| Receive certificates from producers and statements from schemes | R1, R2 |
| Enforce 31 January submission deadline and approved person requirement | R3, R4 |
| Display certificate content: producer name, approved person, contact details, date | R6 |
| Show obligation met/not met status with PRN/PERN evidence per material | R7, R8, R9 |
| Accept certificates regardless of met/not met status | R5 |
| Publish compliance status to public register | R10, R11, R20 |

### Should have — operational

Not individually mandated by regulation but necessary for regulators to do their jobs effectively.

| Feature | Requirements |
|---|---|
| Portfolio view of all organisations for a compliance year | R15 |
| Accept, cancel, and query actions on certificates (see [certificate actions](#certificate-actions)) | R12 |
| Cancel with reason and resubmission route | R13 |
| Filter and sort by submission status, obligation status, registration type | R16 |
| Non-submission identification after 31 January | R17 |
| Late submission acceptance with "Late" indicator (see [late submissions](#late-submissions)) | R23 |
| Approved person verification (Companies House check) | R14 |
| Obligation progress monitoring throughout the year (pre-submission) | R18 |
| Reporting and data extraction | R19 |
| Notifications to producers on acceptance, cancellation, or query | R22 |
| Allocate submissions to caseworkers within RPD | R24 |
| Periodic reminders to producers/schemes before deadline | R25 |
| Audit trail for all decisions | R21 |

### Nice to have — enhancements

| Feature | Rationale |
|---|---|
| Automatic acceptance when all material obligations are met | NRW recommended this. Reduces manual work during the review spike. Needs criteria for when to override auto-accept |
| Compliance history and year rollover | Access to previous years' certificate outcomes for risk context, with archived views per compliance year |
| Compliance scheme member-level obligation breakdown | Open question: can regulators drill into per-member data? Depends on whether member-level data is available |
| Re-submission history with version indicators | Shows when packaging data was re-submitted and how obligation figures changed. Addresses a pain point (RPD overwrites data without audit trail) |

### Out of scope

| Feature | Reason |
|---|---|
| Producer/CS submission journey | Separate workstream — this prototype covers the regulator side only |
| Enforcement workflow detail | Enforcement policy under the new civil sanctions model is still in development |
| PRN validity auditing | Controlled upstream by the reprocessor/exporter accreditation regime ([Reg 92–100](https://www.legislation.gov.uk/uksi/2024/1332/regulation/92/made)). Not a CoC review responsibility |
| Public register UI | Public-facing output — this prototype focuses on the regulator-facing tool |

---

## Certificate actions

The product document defined accept, reject, and cancel. Based on research findings (NRW preference for "cancel" over "reject") and design decisions, **reject has been replaced by cancel** and the cancel definition has been expanded. Query was added from the [process map](COC_PROCESS_MAP) — it was not formally listed in the product document but is a core decision path in practice.

### Accept

- Regulator accepts the certificate — whether obligations are met or not
- Acceptance confirms the certificate has been received and reviewed, not that the producer is compliant
- Record outcome against the organisation
- Update compliance status
- Close the review task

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
- Must include a reason, which is communicated to the producer or scheme (R13)
- Cancellation reopens the submission, allowing the producer or scheme to resubmit
- Trigger notification to producer/scheme with cancellation reason (R22)

**Terminology note:** Research found NRW preferred "cancel" over "reject" for being "less final." Cancel better describes the action — the submission is returned for correction, not permanently refused. A certificate can always be resubmitted after cancellation.

---

## Data requirements

### Single organisation review

What a caseworker needs to see when reviewing a certificate. Stage references are from the [process map](COC_PROCESS_MAP).

| Data | Why | Stage |
|---|---|---|
| Organisation name and type | Identity | 3.1 |
| Certificate/statement submission date | Procedural compliance check | 3.1 |
| Approved person name and role | Signatory verification | 3.4 |
| Companies House status of approved person | Directorship still active? | 3.4 |
| Obligation per material (tonnes) | Verification baseline | 3.3 |
| PRNs/PERNs acquired per material | Evidence check | 3.3 |
| Met/not met status per material | Core decision data | 3.3 |
| Overall met/not met | Summary status | 3.5 |
| Contact details (approved person) | Follow-up if query needed | 3.7 |

### Portfolio view

What regulators need to see across all organisations for a compliance year.

| Data | Why |
|---|---|
| All organisations for compliance year | Full cohort view |
| Submission status (submitted / not submitted / late) | Procedural compliance triage |
| Obligation status (met / not met) | Substantive compliance triage |
| Sort by status, date, organisation, registration type (direct producer / compliance scheme) | Flexible triage |
| Count of reviewed / outstanding | Progress tracking |

---

## Notifications and reporting

### Notifications

| Trigger | Recipient | Content |
|---|---|---|
| Certificate/statement accepted | Producer/scheme | Confirmation of acceptance |
| Certificate/statement cancelled | Producer/scheme | Cancellation with reason — producer can resubmit |
| Query raised | Producer/scheme | Query details — what information is needed |
| Certificate/statement pending (not yet submitted) | Regulator | Alert that deadline is approaching |
| Non-submission past deadline | Regulator | Organisation has not submitted by 31 January — requires outreach or enforcement action |
| Non-submission past deadline | Producer/scheme | Notification that the deadline has passed and a certificate is still required |

**Current state:** RPD has no push notifications. All contact is currently manual (email and phone). The kick-off sessions discussed adding persistent banners and "what happens next" messaging, but no notification infrastructure exists.

### Reporting

Regulators need to extract and review CoC data outside of individual certificate reviews. This could be delivered within the RPD system, via Power BI, or both — the solution is not decided at this stage.

Regulators must be able to view or extract:
- Contact details for each organisation (for chasing)
- Submission status (draft / submitted / not submitted)
- Obligation status (met / not met)
- Key dates (submission date, review date)
- Registration type (direct producer / compliance scheme)

This replaces the NPWD extract (Excel-style report) used for chasing. Fields must be aligned with the data team.

> "Show changes between CS data submissions (in-year and between the years). Also, a report to breakdown the fees." — DAERA, compliance scheme managers

---

## Late submissions

### The problem

[Regulation 41(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made) sets a hard deadline: *"A certificate of compliance must be submitted on or before 31st January in the year immediately following the relevant year."* The current Defra position is that the submission window closes at this point.

However, there are legitimate reasons a producer or scheme may not submit on time. The regulatory goal is compliance — getting producers to certify their obligations — not penalising administrative delays. A system that locks out late submissions forces every missed deadline into an enforcement case, even when the producer is willing and able to submit.

### Why late submissions should be accepted

1. **Compliance is the goal, not punishment.** Accepting a late submission means the regulator gets the certification data they need. Refusing it means the producer remains non-compliant indefinitely, with no route back except enforcement.

2. **Legitimate delays are common.** Approved persons may be unavailable (illness, travel, change of role). Packaging data resubmissions may be in progress. Compliance schemes accept new members until 28 January, leaving very little time to finalise.

3. **Enforcement is expensive and slow.** Civil sanctions under [Part 10](https://www.legislation.gov.uk/uksi/2024/1332/part/10/made) require evidence gathering, formal notices, and potential appeals. If the producer simply submits late, the compliance outcome is achieved without enforcement cost.

4. **Historical precedent.** Under the 2007 regulations, late submissions were routinely accepted in practice. No regulator reported a prosecution solely for late submission of a certificate.

5. **The certificate is a formality.** Research confirmed regulators view the certificate as a "tick-box exercise" — the substantive compliance work (PRN acquisition) is already complete or not. Blocking the certificate doesn't change the obligation status.

### Risks of closing the submission window

| Risk | Impact | Likelihood |
|---|---|---|
| Producers with met obligations cannot certify | Procedurally non-compliant despite substantive compliance. Enforcement action for a formality | High — approved person availability, system issues, and timing create routine delays |
| Every late case becomes an enforcement case | Enforcement teams overwhelmed with low-severity cases that could be resolved by accepting a late submission | High — even a small percentage of the producer population creates a significant caseload |
| Producers lose incentive to submit after deadline | If there is no route to submit late, producers have no reason to engage. The regulator loses the certification data entirely | Medium — particularly for smaller producers unfamiliar with the process |
| Public register shows false non-compliance | Producers who met obligations but submitted late appear non-compliant on the public register, which is visible to competitors and the public | Medium — reputational damage disproportionate to the offence |
| Compliance schemes penalised for member churn | Schemes accept new members until 28 January. Late member additions can delay the statement. Locking submissions punishes the scheme for fulfilling its membership obligations | Medium — affects schemes specifically |
| Inconsistent treatment across regulators | If some regulators accept late submissions informally (by phone/email) while the system blocks them, producers receive different treatment depending on their regulator | High — DAERA, NRW, EA, and SEPA may handle this differently without a consistent system approach |

### Recommendation

The system should accept late submissions with a clear "Late" indicator. The submission date is recorded, the late status is visible on the portfolio view and public register, and the regulator can apply proportionate enforcement (warning, late fee) without blocking the certification itself. This aligns with the civil sanctions model in Part 10, which emphasises proportionate response over blanket penalties.

---

## System constraints

From the kick-off sessions:

| Constraint | Detail |
|---|---|
| Availability date | System must be available by **1 December** — regulators begin chasing from December |
| Year rollover | Each compliance year needs its own view. Previous years must be archived or accessible |
| No push notifications | RPD currently has no push notification capability. Regulators rely on manual contact |
| Submission lock | System should prevent reopening submissions after 31 January 23:59 (agreed in principle) |
