# Certificate of compliance — user journeys

End-to-end service design view of the certificate of compliance (CoC) process, covering both the producer journey and the regulator journey side by side.

**These journeys document the existing process** as it operates today, based on the current regulations, the live RPD service, and research with regulator teams. They are not proposed or aspirational workflows. Where current tooling falls short, this is captured in [known pain points](#known-pain-points-in-the-current-service) rather than embedded as assumed improvements in the journey steps.

This document covers two parallel tracks: **large direct producers** submitting certificates under [Regulation 41](https://www.legislation.gov.uk/ukdsi/2024/9780348264654/regulation/41), and **compliance scheme operators** submitting statements of compliance under [Regulation 56](https://www.legislation.gov.uk/ukdsi/2024/9780348264654/regulation/56).

For full regulatory detail, see the [certificates of compliance reference](/docs/certificates-of-compliance/overview/COC_OVERVIEW).

## Contents

- [Annual timeline](#annual-timeline)
- [Regulator work areas](#regulator-work-areas)
- [User journeys](#user-journeys)
  - [Stage 1: Report packaging data and acquire PRNs](#stage-1-report-packaging-data-and-acquire-prns)
  - [Stage 2: Prepare and submit certificate by 31 January](#stage-2-prepare-and-submit-certificate-by-31-january-y1)
  - [Stage 3: Review certificate and verify compliance](#stage-3-review-certificate-and-verify-compliance-post-31-january-y1)
  - [Stage 4: Receive a resubmission after cancellation](#stage-4-receive-a-resubmission-after-cancellation)
  - [Stage 5: Determine enforcement action](#stage-5-determine-enforcement-action)
  - [Stage 6: Respond to non-submission](#stage-6-respond-to-non-submission)
- [Scheme-specific differences](#scheme-specific-differences)
- [What the regulator sees at each stage](#what-the-regulator-sees-at-each-stage)
- [Known pain points in the current service](#known-pain-points-in-the-current-service)

## Annual timeline

Recycling obligations for a given year are based on packaging data from the **preceding** year. The CoC then certifies those obligations in the **following** year. This creates a three-year cycle ([Regulation 41(2)](https://www.legislation.gov.uk/ukdsi/2024/9780348264654/regulation/41)).

**Example: 2026 recycling obligations (based on 2025 packaging data)**
- **2025 (data year):** Producer collects and reports packaging data (H1 and H2)
- **~May 2026:** Obligations calculated and published once both H1 and H2 data have been submitted and accepted. Until then, the system shows "no data"
- **2026 (compliance year):** Producer acquires PRNs/PERNs to meet obligations calculated from full-year 2025 data
- **31 January 2027:** Producer submits CoC certifying whether 2026 obligations were met

```mermaid
gantt
    title Certificate of compliance — annual cycle (example: 2026 obligations, based on 2025 data)
    dateFormat YYYY-MM-DD
    axisFormat %b %Y

    section Data year (2025)
    H1 packaging period (Jan–Jun)          :h1, 2025-01-01, 2025-06-30
    H2 packaging period (Jul–Dec)          :h2, 2025-07-01, 2025-12-31
    H1 data submission (1 Oct 2025)        :milestone, 2025-10-01, 0d
    H2 data submission (~1 Apr 2026)       :milestone, 2026-04-01, 0d

    section Obligation calculation
    No data — awaiting full year submission :done, nodata, 2025-10-01, 2026-04-30
    Obligations calculated (full year 2025) :milestone, 2026-05-01, 0d

    section Compliance year (2026)
    Acquire PRNs/PERNs (full year 2025 obligation) :prn, 2026-05-01, 2026-12-31

    section Certification (2027)
    CoC deadline (31 Jan 2027)             :milestone, crit, 2027-01-31, 0d

    section Regulator activity
    Review packaging data and calculate obligations :active, review, 2026-04-01, 2026-05-01
    Monitor PRN progress and outreach      :active, monitor, 2026-05-01, 2027-01-31
    Review certificates                    :review-coc, 2027-02-01, 2027-04-30
```

**December PRN/PERN flexibility:** [Regulation 40(4)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A PRN that is issued in respect of packaging waste received for recycling at a reprocessing site... in the December of a year may be relied on by a large producer to demonstrate compliance with its recycling obligations either in that year or in the following year."*

## Regulator work areas

High-level summary of the backstage work regulators must do to comply with pEPR regulations across the certificate of compliance cycle. These follow the annual timeline: monitoring throughout the year, a review spike after 31 January, then enforcement as needed.

| # | Work area | What it involves |
|---|-----------|------------------|
| 1 | Monitor obligation progress | Track PRN/PERN progress across all producers, identify those at risk of non-compliance using dashboards and risk data |
| 2 | Engage with at-risk producers | Contact producers at risk before 31 January, manage correspondence, and record commitments |
| 3 | Review and verify certificates | Receive certificates/statements, verify obligation calculations, check PRN/PERN evidence per material, confirm approved person status, and review compliance history |
| 4 | Manage resubmissions | Receive resubmitted certificates with additional evidence or corrected data, re-check against requirements, and escalate if a resubmission is insufficient or not received |
| 5 | Respond to missing submissions | Identify producers with no submission by 31 January, contact them, process late submissions or escalate to enforcement |
| 6 | Choose and apply enforcement action | Select enforcement route (compliance notice, monetary penalty, enforcement undertaking, or prosecution) and record the decision with a full audit trail |
| 7 | Record and report *(cross-cutting)* | Keep an audit trail linking each decision to supporting data, update organisation compliance status, and share review progress with the team |

## User journeys

### Stage summary

| # | Stage | When it starts | What happens |
|---|-------|----------------|--------------|
| 1 | [Report packaging data and acquire PRNs](#stage-1-report-packaging-data-and-acquire-prns) | Data year (Y-1) into compliance year (Y) | Producers report Y-1 packaging data. Obligations for year Y are calculated from that data. Producers acquire PRNs/PERNs during Y to meet obligations. Regulators review submissions and monitor PRN progress. |
| 2 | [Prepare and submit certificate by 31 January](#stage-2-prepare-and-submit-certificate-by-31-january-y1) | January (Y+1), ahead of 31 January deadline | Producers compile Y-1 packaging data, calculate obligations per material, verify PRN/PERN evidence acquired during Y, and have approved person sign certificate. Certificate submitted to regulator. |
| 3 | [Review certificate and verify compliance](#stage-3-review-certificate-and-verify-compliance-post-31-january-y1) | Certificate or statement received in RPD | Caseworker checks PRNs match obligation per material and verifies the approved person. Decision: accept, or cancel and return to producer. |
| 4 | [Receive a resubmission after cancellation](#stage-4-receive-a-resubmission-after-cancellation) | Certificate cancelled and returned to producer | Producer resubmits with additional evidence or corrected data, re-entering review. If no resubmission before the deadline, case escalates to enforcement. |
| 5 | [Determine enforcement action](#stage-5-determine-enforcement-action) | Obligation not met after review | Regulator determines enforcement route: compliance notice, fixed or variable penalty, enforcement undertaking, or criminal prosecution. |
| 6 | [Respond to non-submission](#stage-6-respond-to-non-submission) | 31 January deadline passes with no submission | Regulator identifies non-submission and contacts producer. If late submission received, it enters review (stage 3). If no submission, case escalates to enforcement. |

### Stage 1: Report packaging data and acquire PRNs

Stage 1 spans two calendar years. Packaging data is collected and submitted in the **data year** (Year Y-1). Recycling obligations are then calculated from that data and met during the **compliance year** (Year Y) by acquiring PRNs/PERNs.

#### What producers and schemes do

```
Data year (Y-1):
1.1  Collect packaging data throughout the year
     ↓
1.2  Submit H1 packaging data (Jan–Jun)
     by 1 October of the data year
     ↓
1.3  Submit H2 packaging data (Jul–Dec)
     by ~1 April of the following year

Obligation calculation (~May, Year Y):
1.4  Both H1 and H2 data submitted and accepted
     → System calculates obligations from full-year Y-1 data
     (tonnage × Schedule 5 recycling target per material)
     → Until this point, obligation status shows "no data"

Compliance year (Y):
1.5  Acquire PRNs/PERNs to meet calculated obligations
     against material-specific recycling targets
     ↓
1.6  Monitor own obligation progress per material
     (paper, glass, aluminium, steel, plastic, wood)
```

**References:**
- 1.2–1.3: Large producers report half-yearly — [Regulation 35(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/35/made): *"Reports of data for which Table 2 specifies a 6 monthly reporting period must be submitted... (a) on or before 1st October each year, for the period from 1st January to 30th June... (b) on or before 1st April each year, for the period from 1st July to 31st December in the previous year."*
- 1.5: Obligation met only through PRNs/PERNs — [Regulation 40(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer may only demonstrate compliance with its recycling obligations through the acquisition of PRNs or PERNs or both."*
- 1.6: Target percentages per material — [Schedule 5](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made)

#### What the regulator does

```
Data year (Y-1):
1.7  Review H1 packaging data submissions
     → Accept / cancel
     ↓
1.8  Review H2 packaging data submissions
     → Accept / cancel

Compliance year (Y):
1.9  Monitor PRN/PERN acquisition across all producers
     → Identify producers at risk of non-compliance
     ↓
1.10 Proactive outreach to at-risk producers
     → Contact before 31 January (Y+1) deadline
     → Record outreach
```

**References:**
- 1.7–1.10: The EA describes an "intelligence-led and risk-based approach" to monitoring, including compliance checks on submitted data and proactive contact with at-risk producers — [EA monitoring plan (2024)](https://www.gov.uk/government/publications/packaging-producer-responsibility-monitoring-2024/packaging-producer-responsibility-monitoring-plan-2024)

> **Key decision point:** Is this producer on track to meet their obligations? If not, the regulator intervenes before the 31 January (Y+1) deadline.

### Stage 2: Prepare and submit certificate by 31 January (Y+1)

#### Large direct producer path

```
2.1  Compile full-year packaging data from Y-1 (H1 + H2)
     ↓
2.2  Calculate obligation per material
     (Y-1 tonnage × Schedule 5 recycling target)
     ↓
2.3  Confirm PRNs/PERNs acquired during Y meet obligation
     per material (no cross-material substitution)
     ↓
2.4  Approved person signs certificate
     ↓
2.5  Submit certificate of compliance to regulator
     by 31 January (Y+1)
```

**References:**
- 2.2: Recycling targets per material — [Schedule 5](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made)
- 2.4: [Regulation 41(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must... be signed by an approved person of the producer to verify that statement."*
- 2.5: [Regulation 41(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must be submitted on or before 31st January in the year immediately following the relevant year."*

#### Compliance scheme path

```
2.1s  Aggregate Y-1 packaging data across all members
      ↓
2.2s  Calculate collective obligation per material
      (Y-1 tonnage × Schedule 5 recycling target)
      ↓
2.3s  Confirm PRNs/PERNs acquired during Y cover
      aggregate obligation per material
      ↓
2.4s  Approved person of scheme signs statement
      ↓
2.5s  Submit statement of compliance to regulator
      by 31 January (Y+1)
```

**References:**
- 2.4s: [Regulation 56(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made): *"The statement must... be signed by an approved person of the scheme operator to verify that statement."*
- 2.5s: [Regulation 56(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made): *"The statement required by paragraph (1) must be sent to the appropriate agency by 31st January in each year following the year to which the statement relates."*

### Stage 3: Review certificate and verify compliance (post-31 January, Y+1)

```
3.1  Certificate/statement arrives in RPD
     → Enters the single shared submission list for the team
     → Split by producer type (direct producers / compliance schemes)
       and filtered by review status using tabs
     ↓
3.2  Case is allocated to a caseworker
     │
     ├── Managed team — the team lead distributes the unallocated
     │   pool across caseworkers, and can unassign to rebalance
     │
     └── Self-organising team — a caseworker self-assigns from the
         pending pool, and can self-unassign it back
     ↓
3.3  Check PRNs/PERNs acquired match the obligation per material
     ↓
3.4  Verify approved person
     │
     ├── Is the signatory the approved person for this organisation?
     └── Companies House check — person holds active directorship?
     ↓
3.5  Decision (team lead or caseworker)
     │
     ├─→ Accept
     │   Certificate accepted (whether obligations met or not).
     │   → Update organisation compliance status
     │   → Close task
     │
     └─→ Cancel
         Return certificate to producer with reason
         (e.g., packaging data changed, time to purchase remaining PRNs,
         or further information needed).
         → Record reason for cancellation
         → Reopens submission for producer to resubmit
         → [Go to 3.7 if resubmitted, or 3.8 if no resubmission received]
```

The team lead and caseworkers work from the same shared list and allocation state in real time. Both roles can accept or cancel a submission and add case notes to a case so context is not lost on handover. Only the team lead can bulk-distribute work and unassign another caseworker's cases; a caseworker can self-assign and unassign their own cases.

Note: PRN validity (whether individual notes are genuine and correctly issued) is not checked at the CoC stage. That is controlled upstream by the reprocessor and exporter accreditation regime ([Regulations 92–100](https://www.legislation.gov.uk/uksi/2024/1332/regulation/92/made)). The regulator's job here is a numerical comparison — do the PRNs acquired match the obligation per material?

**References:**
- 3.2: Cases are allocated through a single shared team list — an admin user distributes the unallocated pool across basic users, or a small team self-organises using the admin user role. See [Allocation requirements](/docs/certificates-of-compliance/requirements/allocation-roles-and-requirements). In the current service this is tracked via team spreadsheets — [Grey IT feature gaps](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS) F1: Workflow and case management
- 3.3: [Regulation 40(2)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/40/made): *"A large producer may only demonstrate compliance with its recycling obligations through the acquisition of PRNs or PERNs or both."* Recycling targets per material — [Schedule 5](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made)
- 3.4: [Regulation 41(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/41/made): *"A certificate of compliance must... be signed by an approved person of the producer to verify that statement."* / [Regulation 56(3)(b)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/56/made): *"The statement must... be signed by an approved person of the scheme operator to verify that statement."* In the current service, Companies House is checked manually via the website
- 3.5: Review approach is "intelligence-led and risk-based" — [EA monitoring plan (2024)](https://www.gov.uk/government/publications/packaging-producer-responsibility-monitoring-2024/packaging-producer-responsibility-monitoring-plan-2024)

### Stage 4: Receive a resubmission after cancellation

Steps continue from stage 3's review numbering, as resubmission follows from step 3.5's "Cancel" decision.

```
3.7   Certificate cancelled and returned to producer/scheme with reason
      ↓
3.7a  Producer/scheme responds
      │
      ├─→ Resubmits with additional PRN/PERN evidence
      │   → Return to step 3.1 (re-review)
      │
      ├─→ Resubmits with corrected packaging data
      │   → Return to step 3.1 (re-review)
      │
      └─→ No resubmission before the deadline
          → [Go to 3.8]
```

### Stage 5: Determine enforcement action

```
3.8   Non-compliance confirmed
      ↓
3.9   Determine enforcement route
      │
      ├─→ Compliance notice
      │   Require remediation (acquire missing PRNs/PERNs)
      │   → Set deadline for compliance
      │   → Monitor response
      │
      ├─→ Fixed monetary penalty
      │   £1,000–£15,000 per violation
      │
      ├─→ Variable monetary penalty
      │   Up to £50,000
      │
      ├─→ Enforcement undertaking
      │   Producer agrees to remediate
      │   → Alternative to prosecution
      │
      └─→ Criminal prosecution
          Up to £50,000 fine or imprisonment
          → Referral to civil sanctions team
      ↓
3.10  Record enforcement decision and outcome
      → Full audit trail linking to original certificate
      → Update organisation compliance status
```

**References:**
- Civil sanctions (fixed monetary penalty, variable monetary penalty, compliance notice, enforcement undertaking) — [Regulation 121(1)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/121/made): *"Where an enforcement agency... is satisfied on the balance of probabilities that a person has contravened a requirement or prohibition... the enforcement agency may... impose on that person (i) a fixed monetary penalty... (ii) a variable monetary penalty... (iii) a compliance notice... or (b) accept an enforcement undertaking."*
- Criminal prosecution — [Regulation 115(3)(c)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/115/made): *"It is an offence for a producer... to fail to furnish a certificate of compliance as required."* Penalties — [Regulation 119](https://www.legislation.gov.uk/uksi/2024/1332/regulation/119/made): *"An offence under any of regulations 115 to 118 is punishable (a) on conviction on indictment, by a fine; or (b) on summary conviction... by a fine."*

### Stage 6: Respond to non-submission

```
4.1  31 January deadline passes
     → Regulator identifies organisations with no certificate submitted
     ↓
4.2  Caseworker contacts producer/scheme
     → Record outreach attempt
     ↓
4.3  Decision
     │
     ├─→ Late submission received
     │   → Enter review at step 3.1
     │   → Late fee may apply
     │
     └─→ No submission forthcoming
         → Criminal offence — failure to submit certificate
         → [Go to 3.8 enforcement]
```

**References:**
- [Regulation 115(3)(c)](https://www.legislation.gov.uk/uksi/2024/1332/regulation/115/made): *"It is an offence for a producer... to fail to furnish a certificate of compliance as required."*

## Scheme-specific differences

| Area | Direct producer | Compliance scheme |
|---|---|---|
| Data scope | Own packaging data only | Aggregated across all members |
| Obligation calculation | Own tonnage × target | Collective tonnage × target |
| Document type | Certificate of compliance (Reg 41) | Statement of compliance (Reg 56) |
| Signatory | Producer's approved person | Scheme's approved person |
| Regulator team | Direct registrants team | Schemes team |
| Member visibility | N/A | Open question: can caseworker drill into per-member breakdown? |

## What the regulator sees at each stage

| Task | Data needed | Source ([data sets reference](/docs/caseworking/reference/CW_DATA_SETS)) |
|---|---|---|
| 1.7 Monitor PRN acquisition | PRN/PERN progress per material, all orgs | PRN/PERN obligation progress (aggregate) |
| 1.8 Proactive outreach | Contact details, case history | Organisation details, Case activity |
| 3.1 Task queue entry | Submission metadata, org identity | Tasks |
| 3.3 PRN/PERN evidence check | PRNs/PERNs per material vs obligation | PRN/PERN obligations |
| 3.4 Approved person check | Person details, Companies House status | People |
| 3.5 Decision recording | Decision (accept/cancel), grounds, correspondence | Case activity and decisions |
| 3.10 Enforcement | Sanction type, penalty, outcome | Enforcement escalations |

## Known pain points in the current service

These are pain points in the live RPD service, identified through research with regulators. For full detail, see the [Grey IT feature gaps](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS) and [regulator teams research](/docs/caseworking/reference/CW_REGULATOR_TEAMS).

| Task | Pain point | Feature gap | Reported by |
|---|---|---|---|
| 3.3 Obligation calculation | RPD calculator insufficient — cannot break down by material correctly | [F12: Obligation calculation tool](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#12-obligation-calculation-tool) | [Civil sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions) |
| 3.3 Locate packaging data | RPD deletes data after 6 months — H1 data may be gone | [F4: Historical data retention](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#4-historical-data-retention-and-comparison) | [Data and risk profiling](/docs/caseworking/reference/CW_REGULATOR_TEAMS#data-and-risk-profiling) |
| 3.4 PRN evidence vs packaging data | Re-submitted packaging data overwrites original — obligation figure may not match | [F5: Re-submission audit trail](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#5-re-submission-audit-trail) | — |
| 3.3–3.6 Full review | No single view combining all data needed for review | [F3: Organisation overview page](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#3-organisation-overview-page) | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance), [Audit](/docs/caseworking/reference/CW_REGULATOR_TEAMS#audit) |
| 3.6 Check payments | Payment status in separate system | [F6: Payment and finance integration](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#6-payment-and-finance-integration) | [Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team) |
| All steps | Working from stale data snapshots, not live system | [F8: Live data and single source of truth](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#8-live-data-and-single-source-of-truth) | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance), [Civil sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions), [IT](/docs/caseworking/reference/CW_REGULATOR_TEAMS#it--cross-team-support) |
