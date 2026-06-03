# CoC Research findings

What we learned from user research with DAERA and NRW regulators, product kick-off sessions (September 2025), and regulatory analysis. This document captures observed behaviours, mental models, and cross-regulator differences — without interpreting them into design or requirements.

Sources: [User research findings](/docs/certificates-of-compliance/research/atos_ur_doc) ([Confluence source](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/6001098753/UR+COC+Certificates+Statement+of+Compliance+User+Research+Discovery)), [product document](/docs/certificates-of-compliance/research/atos_product_doc) ([Confluence source](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/5215617073/Certificates+and+Statements+of+Compliance+-+Regulator+Workflow)), [process map](/docs/certificates-of-compliance/reference/COC_PROCESS_MAP), [regulatory reference](/docs/certificates-of-compliance/overview/COC_OVERVIEW).

Related documents: [Requirements](/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS), [Prototyping brief](/docs/certificates-of-compliance/research/COC_PROTOTYPING_BRIEF).

---

## Contents

- [Key findings](#key-findings)
- [Regulator mental models](#regulator-mental-models)
- [How regulators use certificate actions today](#how-regulators-use-certificate-actions-today)
- [Cross-regulator differences](#cross-regulator-differences)
- [Compliance scheme specifics](#compliance-scheme-specifics)
- [Enforcement context](#enforcement-context)
- [Research gaps and open questions](#research-gaps-and-open-questions)

---

## Key findings

### 1. The certificate is a formality — obligations are the real work

Both DAERA and NRW regulators describe the CoC as a "tick-box exercise", a "small admin task", and "just a final click." The substantive compliance work — monitoring PRN/PERN acquisition and chasing producers — happens throughout the year, well before the certificate is submitted.

> "The focus is on have all the PRNs been purchased. Once that step's done, the COC is just a final click, it's a statutory milestone but it's not — there's no financial element — it's just a technicality." — NRW

### 2. Regulators work from relationships, not just data

DAERA assigns officers by geographical area specifically to build familiarity with producers. Their chasing behaviour is shaped by historical knowledge of individual producer patterns — who responds quickly, who needs persistent follow-up, who always leaves it late.

> "Really bug the producers into buying their obligation because it avoids enforcement... email and email and email and phone until they bought their PRNs until the 31st Jan." — DAERA

NRW takes a more hands-off approach (~30 producers, mostly experienced), but still makes exceptions for producers with a track record of missed obligations.

A concern was raised in UR that automating reminders could erode the familiarity with producer patterns that is crucial to regulators' effectiveness.

### 3. The review spike is predictable but intense

All certificates arrive around the same time (31 January deadline), creating a concentrated burst of review work. Regulators need to process the full cohort quickly, triaging by risk.

### 4. Two kinds of compliance exist

The kick-off sessions distinguished:
- **Procedural compliance:** Did they submit a certificate by 31 January?
- **Substantive compliance:** Did they actually meet their recycling obligations?

A producer can submit a "Not met" certificate on time and be procedurally compliant but substantively non-compliant. Both dimensions matter for enforcement and the public register.

### 5. Both portfolio and individual views are needed

DAERA described checking individual producers in NPWD: tally of obligation, PRNs to buy, PRNs accepted, always at material level, and whether a certificate has been submitted. But they also want portfolio-level reports to see the whole picture.

> "It will be very valuable, as we can check compliance at a glance." — DAERA, on a proposed overall view

NRW described starting from a report-level overview and then focusing in on individual producers as numbers lessen.

---

## Regulator mental models

### Obligation monitoring is the primary workflow

Regulators don't think in terms of "certificate management." Their mental model is obligation monitoring — tracking whether producers are acquiring PRNs throughout the year — with the certificate as the final milestone that closes out a compliance year.

The workflow runs roughly:
1. **May–November:** Obligations calculated, monitor progress at portfolio level
2. **December–January:** Intensive chasing of at-risk producers
3. **Post-31 January:** Review submitted certificates against known obligation data
4. **February onwards:** Enforcement for non-submission or non-compliance

### Chasing behaviour varies by regulator

**DAERA (active approach):**
- Monitoring begins in September
- Contact is monthly or fortnightly September–December
- Every few days in January as the deadline approaches
- Officers are assigned by geographical area to build familiarity
- Aim is to avoid enforcement through persistent engagement

**NRW (passive approach):**
- Reminders are not routinely sent; producers are expected to manage obligations independently
- Checks begin in December
- Final reminder sent in January, mainly to producers with a history of missed obligations
- Around 30 producers, generally experienced and reliable

> "We wouldn't routinely send reminders to say remember to purchase PRNs. If we do other comms, it might be a light — also remember you still have obligations to fulfil this compliance year." — NRW

### Experience levels across teams

Both DAERA and NRW noted that most of their team members are recent joiners. DAERA described less reliance on historical knowledge as a result. NRW has 3 of 4 compliance officers currently onboarding.

---

## How regulators use certificate actions today

### Accept

Straightforward — obligation met, certificate confirmed. Both regulators agree this should happen.

NRW recommended that acceptance should be automatic when all material obligations are met. DAERA also preferred the removal of the manual acceptance affordance when it was taken away in NPWD.

> "The focus is on have all the PRNs been purchased. Once that step's done, the COC is just a final click." — NRW

### Reject

Research found limited real-world use. The only historical case was under the 2007 regulations: a submission that should have shown zero obligation but didn't, due to error.

Under the new regulations, the kick-off sessions identified two scenarios where rejection is needed:
- Certificate submitted too early in "Not met" status — rejection reopens the submission so the producer can try again before the deadline
- Post-deadline, if evidence is insufficient after query

The kick-off sessions agreed: rejection should be possible but the system should lock submissions after 31 January 23:59 to prevent reopening after the deadline.

**Terminology finding:** NRW preferred "cancel" over "reject" for being "less final." This has implications for producer-facing notifications.

### Cancel

Neither regulator identified a real-world scenario for cancellation. Both described it as "seems redundant."

One edge case was discussed: if obligation changes after acceptance (e.g., packaging data resubmission), the accepted certificate may become invalid. NRW framed this as a cancel scenario.

### Query

Not formally listed as a certificate action in the product document, but the process map shows it as a core decision path in practice. Caseworker requests more information, producer responds, caseworker re-reviews. This is the most common non-accept outcome.

---

## Cross-regulator differences

| Aspect | DAERA (Northern Ireland) | NRW (Wales) |
|---|---|---|
| Team size | 5 (covering all NI) | 6 (4 officers + 2 managers) |
| Producer count | Not stated | ~30 direct producers |
| Monitoring approach | Active, persistent chasing from September | Hands-off; reminders only for producers with history of issues |
| Contact frequency | Monthly/fortnightly Sep–Dec, every few days in Jan | December check, January reminder for at-risk only |
| Certificate view | "Tick-box exercise" | "Just a technicality" |
| Obligation focus | Individual producer deep dives | Portfolio reports first, then individual focus |
| Team experience | Mostly new staff, learning on the job | 3 of 4 officers are recent joiners |
| Enforcement experience | Has handled prosecution under 2007 regs | Cannot recall any prosecution solely for missing certificate |

---

## Compliance scheme specifics

### Key differences from direct producers

- Schemes submit a **statement of compliance** (Regulation 56), not a certificate
- Statement covers **all members collectively**, not a single organisation
- Obligation is calculated as **aggregate across members**, not per-member
- Scheme purchases PRNs **on behalf of members**
- Schemes accept new members until **28 January** — so obligation can change very late
- A scheme has **never been known to fail** to meet its obligation (per DAERA)

### Scheme non-compliance pattern

When a member causes problems, the scheme typically removes them. The removed producer then becomes a direct (and likely non-compliant) producer. This is the only known non-compliance route for schemes.

> "Schemes do not submit CoC if they haven't bought PRNs — so we always accept." — DAERA

Compliance scheme managers also call the statement a "small admin task."

### Compliance scheme data checks

- Compliance scheme obligation is across all producers and not at material level
- Regulators cross-check scheme indirect producer details with registration contact details
- Packaging data from schemes is checked manually; queries are sent via email
- If responses are satisfactory, data is accepted; if changes are needed, data is rejected, amended by the scheme, and reuploaded

---

## Enforcement context

### Shift from criminal to civil sanctions

The new regulations introduce civil sanctions (compliance notices, fixed/variable monetary penalties, enforcement undertakings) as a softer step before criminal prosecution. Enforcement policy is still in development.

### The certificate is rarely the enforcement trigger

Both regulators confirmed: enforcement focuses on the **obligation** (not buying PRNs), not the certificate. No cases were recalled of prosecution solely for failing to submit a certificate, even though non-submission is a criminal offence under [Regulation 115(3)](https://www.legislation.gov.uk/ukdsi/2024/9780348264654/regulation/115).

> "Not submitting the certificate/statement is legally non-compliance. However, often overlooked as a tick-box exercise without direct financial implication, unlike the financial impact of an unmet obligation." — DAERA UR findings

### Enforcement under 2007 regulations (DAERA experience)

- 1 February was the formal offence date for not purchasing obligation
- Enforcement began with evidence collection and an "enforcement template" — documenting obligation not bought and regulator chasing history
- Process included interview under caution and potential public prosecution via CPS
- PPS could drop charges if savings were evident from non-purchase (e.g., £800,000)

### Penalty ranges under new regulations

| Sanction | Amount |
|---|---|
| Fixed monetary penalty | £1,000–£15,000 per violation |
| Variable monetary penalty | Up to £50,000 |
| Criminal prosecution | Up to £50,000 fine or imprisonment |

Estimated fines for less severe cases range from £2,000 to £5,000 (DAERA conjecture).

---

## Research gaps and open questions

### Research gaps

1. **EA and SEPA have not been researched.** EA manages the largest producer population. Their scale, team structure, and workflows are unknown. SEPA covers Scotland. Both may reveal requirements not captured here
2. **No research with producers or compliance schemes** (external users). Senior leadership excluded external users from this phase, but including compliance schemes was recommended by the team
3. **No usability testing** of any proposed designs has been conducted

### Unresolved questions from research

| # | Question | Raised by |
|---|---|---|
| 1 | Should submission be disallowed when obligation is not met? | Product doc — legal investigation found submission must be allowed regardless |
| 2 | Should certificates automatically accept when all obligations are met? If so, what triggers manual review? | NRW UR, product doc |
| 3 | What rejection reasons should be available? | Product doc BR6 — no agreed set exists |
| 4 | Is "cancel" a real action or redundant? | Both regulators — neither identified a scenario |
| 5 | Should the system lock after 31 January 23:59? What about late submissions that arrive minutes after? | Kick-off sessions |
| 6 | Can caseworkers drill into per-member breakdowns for scheme statements? | Process map |
| 7 | Should "reject" or "cancel" be the action label? | NRW UR — NRW prefers "cancel" for being less final |
| 8 | What email notifications are needed? RPD has no push notifications | Product doc |

### Business process gaps

- Enforcement policy under new civil sanctions is still in development
- No agreed process for handling late submissions (after 31 January)
- No agreed criteria for risk-based review (which certificates get deeper scrutiny)
- Scheme member removal process (when member causes non-compliance) is informal and undocumented
