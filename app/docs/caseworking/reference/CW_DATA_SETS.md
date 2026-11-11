# Regulator information needs: organisation and scheme reference

<!-- date: 2026-10-21 -->

<!-- description: What data regulators need to see, split between organisation-level data for checking one organisation and scheme-level data for spotting patterns. -->

> What data do regulators need to see, grouped by how it's used? Organisation-level data helps caseworkers check individual organisations for compliance. Scheme-level data helps team leads and officers report on patterns and decide where to focus effort.

## Organisation level — caseworker compliance checks

What a caseworker sees when they open a single organisation to review and action tasks.

### Organisation profile and current tasks

The organisation's identity, people, and tasks that need action.

| Data group | What it includes |
|---|---|
| **Organisation details** | Name, ID, type, Companies House details, registered address, trading address, correspondence address, site addresses for audit visits |
| **People** | Currently active approved and delegated persons, roles, contact details for each person (not just approved persons), applications in progress, Companies House validation |
| **Tasks** | Current tasks to action — registration, packaging data, approved person applications, organisation detail changes, certificate of compliance reviews. Includes enrolment history: previous enrolment attempts, identity linking across attempts, validation failure reasons, duplicate Org ID resolution |

### Submitted data and obligations

What the organisation has reported and what they owe — the data caseworkers review and assess.

| Data group | What it includes |
|---|---|
| **Registration data submitted** | Organisation name, registered address, contact details, business functions (producer class), annual turnover, large/small producer status, brand owner details, compliance scheme membership |
| **Packaging data submitted** | Tonnage by material, household vs non-household split, packaging class breakdown, nation data, activity codes, recyclability assessments |
| **PRN/PERN obligations** | Recycling targets per material, PRNs/PERNs acquired vs obligation, progress percentage, deadline countdown, certificate of compliance status |
| **Payments and fees** | Registration fees, late fees, waste disposal fee notices, amounts paid vs outstanding, payment deadlines, late interest, compliance scheme administration charges. Includes fee calculation breakdowns: calculation inputs, tonnage-weighted allocation, scheme-specific settings |
| **Data quality flags** | Inconsistencies identified by automated validation and manual review — missing materials, arithmetic errors, classification mismatches, cross-reference issues, year-on-year anomalies |

### History and paper trail

What happened in the past — submissions, decisions, and the full chronological record for compliance review.

| Data group | What it includes |
|---|---|
| **Submission history** | All previous and current submissions with their status, dates, who submitted them, re-submission flags, and producer comments. Retention should support multi-year comparison — not limited to 6 months |
| **Case activity and decisions** | Case notes, outreach attempts, producer correspondence, commitments made, and decision records |
| **Audit visit records** | Scheduled and completed site visits, visit attendees, inspection findings, follow-up actions, uploaded audit reports per producer |
| **Audit trail** | Chronological record of all events combined — submissions, case activity, status changes, decisions, approvals. Single unified feed for compliance review |

## Scheme level — reporting, compliance oversight, and strategic decisions

Data that team leads, compliance officers, and leadership use to identify patterns, assess compliance across organisations, and prioritise where to focus effort.

| Data group | What it includes |
|---|---|
| **Compliance status across all organisations** | Number of organisations by risk band (red, amber, green) across all obligation types. Breakdown by submission type, sector, producer size, compliance scheme membership. Includes risk scoring inputs, methodology, and which team produced the score |
| **Submission monitoring** | Organisations with overdue or missing submissions by type and period. Patterns of lateness. Submission volumes by period vs expected volumes |
| **Registration continuity** | Expected vs actual registrations by year. Identifies "drop-offs" — producers who registered in a previous year but not the current one. Tracks lapsed registrations and re-registration rates across the population |
| **PRN/PERN obligation progress (aggregate)** | How many organisations are on track, behind, or in breach — by material. Which materials have the highest shortfall. Certificate of compliance review progress |
| **Payments and fees (aggregate)** | Total fees outstanding across all organisations. Payment compliance rate. Overdue payments by sector or producer size |
| **Approved person status (aggregate)** | Organisations with lapsed or expiring approved persons. Validation failure rates across the cohort |
| **Compliance scheme performance** | Scheme-to-scheme comparison on compliance rates, submission timeliness, obligation progress. Outlier producers within a scheme. Scheme-level aggregate obligations |
| **Data quality flag trends** | Most common data quality issues by sector and producer type. Trends in flagged issues (detection rate vs resolution rate) over time |
| **Workload and capacity** | Tasks per caseworker, unallocated count, SLA performance. Upcoming deadline pressure. Chase and follow-up backlog |
| **External intelligence and leads** | Intelligence on producers who may be liable but are not registered — tip-offs, cross-regulator referrals, Companies House matches against non-registered entities, sector analysis of likely unregistered producers |
| **Enforcement case tracking** | Organisations referred for enforcement, risk band distribution, escalation rate from monitoring to enforcement action, case progression, case outcomes |
| **Enforcement sanctions** | Sanction types (fixed monetary penalty, variable monetary penalty, enforcement undertaking, stop notice), penalty amounts levied vs collected |
| **Public register** | Published register of registered producers and compliance schemes. What triggers inclusion or removal, disclosed information, register update schedule, reporting outputs from register data |
| **Trends and longitudinal views** | Compliance rates by deadline over time. Seasonal patterns in submissions and breaches. Sector-level trends. Multi-year longitudinal views — not limited to recent snapshots |

## Coverage in the prototype

| Data group | Organisation level | Scheme level |
|---|---|---|
| **Organisation details** | Built | — |
| **People** | Built | Not built |
| **Tasks** | Built | Not built |
| **Registration data submitted** | Not built | Not built |
| **Packaging data submitted** | Not built (M3) | Not built (M3) |
| **PRN/PERN obligations** | Built | Not built (M4) |
| **Payments and fees** | Partially built | Not built (M4) |
| **Data quality flags** | Not built (M3) | Not built (M4) |
| **Submission history** | Built | Not built |
| **Case activity and decisions** | Built | Not built |
| **Audit visit records** | Not built | — |
| **Audit trail** | Built | Not built |
| **Compliance status (aggregate)** | — | Not built (M4) |
| **Submission monitoring** | — | Not built (M4) |
| **Registration continuity** | — | Not built |
| **Scheme performance** | — | Not built (M4) |
| **Workload and capacity** | Partially built (M1) | Not built (M4) |
| **External intelligence and leads** | — | Not built |
| **Enforcement case tracking** | — | Not built (M5b) |
| **Enforcement sanctions** | — | Not built (M5b) |
| **Public register** | — | Not built |
| **Trends and longitudinal views** | — | Not built (M4/M6) |

**Key:** Built = fully implemented. Partially built = partial implementation. Not built (Mx) = planned for milestone. — = not applicable at this level.

*M1–M6 refer to project milestones defined in the roadmap.*
