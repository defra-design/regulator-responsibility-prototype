# Caseworking tool roadmap

> **This is a product roadmap, not a technical specification.** It describes what users need, in what order, and why — not how to build it. Technical architecture, platform choices, and delivery estimates are out of scope here — they follow once priorities are agreed and validated. The milestones are sequenced around user outcomes and validated assumptions, not delivery timelines.

## TL;DR

| Milestone | What it delivers | Teams affected |
|-----------|-----------------|----------------|
| 0 | Replace the allocation spreadsheet — task list, self-assign, approve and reject | Enrolment |
| 1 | Automated Companies House person checks, submission history, team lead resource planning | Enrolment |
| 2 | Scale proven patterns to remaining transactional teams, configurable SLAs, batch actions | Enrolment, Direct Producers, Compliance Schemes |
| 3 | View and validate submission data in-service instead of downloading CSVs, anomaly detection | Direct Producers, then Compliance Schemes |
| 4 | Proactive monitoring and reporting — spot issues early, understand organisation health, support team-level decisions | Compliance, Direct Producers, Compliance Schemes |
| 5a | Drop-off detection, free rider identification, outreach tracking | Drop-offs and Free Riders |
| 5b | Risk profiling, audit management, enforcement case management | Data and Risk Profiling, Audits, Civil Sanctions and Enforcement |
| 6 | Single system — full lifecycle visibility, cross-team collaboration, stakeholder reporting | All teams |

---

## Context

The service supports two fundamentally different kinds of regulatory work:

**Transactional work** — a submission arrives, a caseworker reviews it, approves or rejects. Queue-based, minutes per task.

**Investigative work** — a signal is detected, context is gathered from multiple sources, a picture is built over time, and a decision is escalated. Non-linear, collaborative, days to months per case.

The roadmap delivers known value for transactional teams first, while running parallel research into investigative teams. Each milestone widens scope only when the previous one is validated.

| Milestone | Question |
|-----------|----------|
| 0 | Can caseworkers see what's allocated to them and action tasks without the allocation spreadsheet? |
| 1 | Can person checks be automated so caseworkers stop cross-referencing manually, and can team leads plan resources around submission periods? |
| 2 | Can the allocation and task management patterns scale to all three transactional teams? |
| 3 | Can caseworkers view and validate submission data in the service instead of downloading CSVs? |
| 4 | Can the tool give regulators a complete view of each organisation and help teams identify issues before they escalate? |
| 5a | Can the tool support detection and outreach for non-compliant producers? |
| 5b | Can the tool support audits, risk profiling, and enforcement case management? |
| 6 | Is this the single system for all regulator teams, replacing all grey IT? |

---

## Milestone 0 (M0): Replace the allocation spreadsheet for one team

**Teams affected:** `Enrolment`

**Goal:** One team can see what's been allocated to them, pick up unallocated work, and action tasks — without the allocation spreadsheet.

**User outcome:** "I open one tool and know exactly what to work on next."

**Evidence basis:** Based on initial observation and interviews with the Enrolment team. Specific assumptions about frequency of use, pain points, and workflow patterns need validating during the pilot.

### Why start here

Regulator teams use several spreadsheets for different purposes — allocation tracking, compliance checking, data verification, reporting. The allocation spreadsheet is where we start because it is **foundational to everything else**.

The allocation spreadsheet tracks who is working on what. Every other activity — reviewing submissions, checking data, making decisions — depend on first knowing which tasks are yours. Without replacing allocation, any other feature we build still requires caseworkers to check the spreadsheet before they can start work.

It is also the most frequently used spreadsheet. Every caseworker checks allocation at the start of every session. Team leads update it constantly. It causes the most problems — version conflicts, stale data, and tasks falling through gaps.

Starting with one team keeps the scope small enough to validate quickly. Other spreadsheets (data checking, compliance verification) are tackled in later milestones once the core task management works.

**Start with:** The Enrolment team. They handle approved person applications and organisation detail changes — a clean, bounded scope with well-understood patterns.

### What's included

- Priority-sorted task list with SLA countdown
- Personal workqueue ("My tasks" vs "Unallocated")
- Team-filtered views
- Organisation view — all pending tasks for one organisation on a single page
- Case notes — free text notes against an organisation, with author and timestamp, visible to any caseworker who picks up work on the same organisation
- Task actions — approve (one click), reject or query (with reason)
- Self-assign and unassign
- Find an organisation by name, ID, or reference number
- Authentication with role-based access — users see only data for their assigned team
- Audit trail — every action logged with who, when, and why
- The service must be secure, auditable, and accessible from day one — these are foundations, not features to retrofit

### Not included yet

- Team lead management view (allocation is self-serve only in M0)
- Automated person checks against Companies House (Milestone 1)
- Viewing and validating submission data in-service (Milestone 3)
- Resource planning and forecasting (Milestone 1)
- Notifications

### Research to run alongside

**With transactional teams (validating known needs):**
- Is the priority order useful, or do caseworkers need to sort differently?
- What information is missing when making a decision?
- What happens after approving something — does the tool need to support that?
- How often do caseworkers currently cross-reference Companies House? How long does it take?

**With investigative teams (exploring unknown needs):**
- Shadow 2 to 3 compliance monitoring officers for a day. What does their workflow actually look like?
- Interview the Data and Risk Profiling team. What data do they use? What tools? What's painful?
- Map the enforcement escalation path. What triggers it? Who's involved? What evidence is needed?
- Understand the Drop-offs and Free Riders team. How do they identify non-registrants today?
- What proportion of compliance monitoring interactions happen by phone or letter, and how do caseworkers currently record those outcomes?

### Move to Milestone 1 when

- Pilot team using the tool for 80%+ of their daily work
- The allocation spreadsheet is no longer needed by the pilot team
- Foundations (authentication, audit trail, data sync) are stable
- Investigative team research has produced initial journey maps and capability needs

---

## Milestone 1 (M1): Automated person checks and resource planning

**Teams affected:** `Enrolment`

**Goal:** Automate the checks caseworkers currently do against Companies House for every approved person and delegated person review, and give team leads the tools to plan resources around busy submission periods.

**User outcome (caseworker):** "The system checks Companies House for me — I review the result instead of looking it up myself."

**User outcome (team lead):** "I can see workload, plan ahead for submission deadlines, and distribute tasks before people get overloaded."

**Evidence basis:** The frequency and pain of manual Companies House checks is reported consistently in interviews. The specific time cost and error rate need baselining.

**Delivery sequence:** Start with automated person checks, submission history, and notifications — the caseworker-facing changes. Add team lead features (management overview, resource planning, allocation tools) once the caseworker experience is validated. Both are needed before scaling to other teams in M2.

### Automated person checks

Caseworkers currently cross-reference every approved and delegated person against the Companies House officer register manually. This is slow, repetitive, and the main reason caseworkers have to switch to another system during a review.

The service automates this by calling the Companies House API when a caseworker opens a person review. Results appear inline:

- **Verified** (green) — person is a current officer with matching role
- **Partial match** (amber) — name matches, role differs
- **No match** (red) — person not found, show officer list
- **Company status** — flag dissolved or inactive companies

This applies to approved and delegated person checks only — enrolment reviews and the person element of registration submissions. It does not cover the broader submission data verification for registration and packaging data (see Milestone 3). The regulator always decides — automation supports, never replaces.

### Case context

#### Submission history
Show previous submissions alongside current pending tasks, extending the M0 organisation view. Surface patterns: "This organisation resubmitted 3 times after rejection" or "No submissions for 6 months, then 5 in a week."

### Team lead features

#### Management overview
Workload across the team — tasks per person, unallocated count, SLA status breakdown.

#### Resource planning
Submission periods create predictable spikes — registration deadlines, packaging data reporting windows (6-monthly for large producers, annual for small), and year-end compliance deadlines. Team leads need to see what's coming and plan capacity:
- Forecast view showing expected submission volumes by period
- Current workload per person against upcoming deadlines
- Capacity gaps highlighted before they become backlogs

#### Auto-distribute
Distribute unallocated tasks evenly with preview before confirming. Set a per-person cap to prevent overload.

#### Manual allocation and reassignment
Assign specific tasks to specific people. Reassign when someone goes on leave — context (notes, validation results) transfers with the task.

#### Cross-team routing
When work arrives that belongs to another team, route it without it getting lost.

### Notifications

- Task assigned to you (in-app and optional email)
- SLA approaching (in-app)
- Query response received (in-app and email)

### What to measure

- Time spent on person checks (baseline to be established)
- Caseworker-reported confidence in person decisions
- Team lead time to distribute a day's incoming work
- Unallocated tasks remaining at end of day
- Resource planning accuracy — did the team have enough capacity during submission peaks?

### Research to run alongside

**Deepening investigative team understanding:**
- Test early concepts with compliance monitoring team: "What if you could see all of an organisation's PRN obligations in one place?"
- Map the audit preparation process: what data does an auditor assemble before a desktop review?
- Understand the enforcement decision framework: public interest factors, evidence standards, escalation thresholds
- Identify which external data sources are essential versus nice-to-have for each investigative team

**Preparing for Milestone 2 (scaling):**
- What are the differences in submission types across Direct Producers and Compliance Schemes teams?
- Do the SLA thresholds need to vary by submission type?
- What team-specific configuration is needed beyond submission type filtering?

**Preparing for Milestone 3 (compliance data checking):**
- What specific checks do caseworkers perform when they download registration and packaging data CSVs?
- What anomalies do they look for? How long does it take per submission type?
- What percentage of submissions have data quality issues?
- No API exists for submission data today — caseworkers download CSVs. What's the appetite and timeline for building one? What can the service achieve with CSV parsing in the meantime?
- Ask investigative teams: "What submission data anomalies would trigger your investigation?" — this shapes what gets flagged in Milestone 3

### Move to Milestone 2 when

- Person checks are automated and caseworkers trust the results
- Team leads are using allocation and resource planning features
- Submission peak periods are handled without unplanned backlogs
- The patterns are proven for the Enrolment team and ready to roll out

---

## Milestone 2 (M2): Scale allocation and task management to all transactional teams

**Teams affected:** `Enrolment` `Direct Producers` `Compliance Schemes`

**Goal:** The allocation and task management patterns proven with the Enrolment team now work for all three transactional teams — Enrolment, Direct Producers, and Compliance Schemes.

**User outcome:** "My team uses the same tool as the other teams. It works for our submission types, but the way it works is familiar."

### Why scale before compliance checking

M0 and M1 prove the core patterns with one team. Before adding new capabilities (like in-service data checking), we roll out what works to the remaining teams. This means:
- All transactional caseworkers are off the allocation spreadsheet
- All team leads have resource planning and distribution tools
- The service handles multiple teams, submission types, and SLA configurations
- We have a stable foundation before adding the complexity of compliance data views

### What changes per team

The core patterns (dashboard, organisation view, task actions, allocation, person checks, resource planning) are the same. What differs:

| Aspect | What varies |
|--------|------------|
| Submission types | Enrolment: approved persons, organisation details. Direct Producers and Schemes: registrations, packaging data |
| SLA thresholds | Different submission types may have different review deadlines — not a flat 28 days for everything |
| Person checks | Companies House validation applies to approved and delegated person reviews across all teams |
| Data volume | Compliance scheme submissions aggregate many producers — higher volume |
| Team size and cap | Auto-distribute caps may differ by team capacity |

### New features

#### Configurable SLAs
SLA thresholds set per submission type. Registration reviews might have a 28-day window; packaging data might align to reporting deadlines.

#### Batch actions
Select multiple tasks, approve or reject in one action. Particularly useful for packaging data reviews where a caseworker processes many similar submissions.

#### Advanced search and filtering
Filter by submission type, date range, SLA status, organisation type. Search across all teams (with permission) or within own team.

### What to measure

- Can a second and third team adopt the tool without significant rework?
- Do team-specific SLAs better reflect actual deadlines?
- Does batch processing reduce time-per-task for high-volume submission types?
- Are all three transactional teams off the allocation spreadsheet?

### Research to run alongside

**Preparing for Milestone 3 (compliance data checking):**
- Shadow Direct Producers caseworkers checking packaging data CSVs — what do they actually look at?
- How long does a typical data check take per submission type?

**Deepening investigative team understanding:**
- Validate compliance monitoring design with the Compliance team (show wireframes, test assumptions)
- Prototype a risk dashboard concept with the Data and Risk Profiling team
- Document the audit workflow: desktop audit versus site visit versus unannounced inspection
- Map the handoff from "compliance monitoring identifies a problem" to "enforcement team investigates"

### Move to Milestone 3 when

- All three transactional teams are live and off the allocation spreadsheet
- Shared patterns are proven to work across different submission types
- Research during M2 has confirmed the specific checks caseworkers perform on CSV downloads, and the volume and frequency justify building in-service data views

---

## Milestone 3 (M3): View and validate submission data in the service

**Teams affected:** `Direct Producers` then `Compliance Schemes`

**Goal:** Caseworkers can review the data inside registration and packaging data submissions without downloading CSV files. The system surfaces the data directly and highlights anomalies so caseworkers know where to focus.

**User outcome:** "I can see whether this data looks right, spot what's wrong, and raise a query — all in the service."

**Start with:** The Direct Producers team. Their submissions are simpler than compliance scheme data (individual producer, not aggregated members) — a cleaner scope to validate the patterns before tackling scheme-level complexity.

Task management (M0 to M2) handles what to work on and who does it. Person checks (M1) verify people. This milestone is about checking the **data** — the registration details, packaging tonnages, and material breakdowns that caseworkers currently verify by downloading spreadsheets. It is the remaining reason caseworkers have to switch to another system.

This is also the first step toward investigative work. Comparing data across periods, spotting anomalies, and cross-referencing sources are the same skills the Compliance, Audits, and Risk teams use at scale. The design patterns built here carry forward.

### The problem: CSV downloads

Registration and packaging data submissions currently arrive as CSV files that caseworkers download and open in spreadsheets to check manually. This is slow, error-prone, and means the service cannot help them spot problems.

No API exists for this data — building one would be a major programme-level change to how producers submit data. The service should parse the CSV files and display the data in structured views, removing the need for caseworkers to download and check spreadsheets themselves. A submission data API is the right long-term direction but depends on wider programme decisions about producer-facing submission processes.

### What caseworkers currently check

#### Registration data
- Organisation details match Companies House records
- Turnover and tonnage figures determine correct producer size classification (large versus small)
- Packaging activities declared are consistent with producer type
- Compliance scheme membership is valid and consistent
- Approved person details are complete

#### Packaging data
- **Completeness** — all required materials reported, packaging class subtotals equal the material total, household and non-household split adds up
- **Classification** — organisation size matches turnover and tonnage thresholds, packaging activity codes match the producer type, material-specific requirements are complete
- **Year-on-year anomalies** — tonnage changed significantly without explanation, materials previously reported are now absent, weight dropping below thresholds
- **Cross-references** — compliance scheme membership is consistent, nation data aligns with where the company operates

### Features

#### Submission data view
When a caseworker opens a submission, they see the data inline — not a download link. For registration submissions: a structured summary of the declared details. For packaging data: an aggregated summary instead of raw CSV rows:
- Total tonnage by material (one row per material)
- Household versus non-household split per material
- Packaging class breakdown per material
- Nation data distribution

#### Automated anomaly flags
The system runs checks on submission data and presents results to the caseworker:

- **Red** — critical data inconsistency (for example, arithmetic errors in totals, classification mismatch)
- **Amber** — significant year-on-year change or missing data that was previously reported
- **Blue** — informational (for example, first submission, no comparison available)

Flags appear at the top of the submission detail page, before the data.

#### Period-on-period comparison
Side-by-side or delta view showing this period versus last period:
- Absolute change and percentage change per material
- Highlighted cells where change exceeds a threshold
- Missing materials that were previously reported

#### Compliance status checks
Automated checks displayed as a summary:
- Organisation size confirmed (turnover and tonnage thresholds)
- Nation data submitted (for organisations supplying to end users)
- Approved person signed off
- Recyclability assessments present

#### Structured query reasons
When a caseworker queries based on a data anomaly, they select from predefined issue categories rather than free text alone:
- Arithmetic error in tonnage figures
- Missing material category
- Classification inconsistency
- Year-on-year change requires explanation
- Nation data incomplete

#### Compliance scheme member drill-down (later in M3)
Once proven with Direct Producers, extend to compliance scheme submissions which aggregate many producers:
- See aggregate totals
- Drill into individual member producer data
- Spot outlier producers within the scheme
- Compare individual producer data against the scheme's declared member list

### What to measure

**Productivity:**
- Time per submission review (baseline to be established)
- Submissions reviewed per caseworker per day (baseline to be established)
- External tool usage — target: zero spreadsheet downloads for data checking

**Compliance quality:**
- Anomaly detection rate — of submissions with issues that later cause compliance problems, what percentage were flagged during review?
- Query precision — do queries based on automated flags result in corrections more often than free-text queries?
- Time to catch data anomalies — from submission date to caseworker flagging

**User confidence:**
- Caseworker-reported confidence in data accuracy (baseline to be established)

### Move to Milestone 4 when

- Direct Producers caseworkers no longer download spreadsheets to check data
- Compliance scheme data checking is live or in progress
- Anomaly detection is finding real issues
- The data quality patterns (flags, comparison views, structured queries) are proven and ready to reuse
- Research with investigative teams confirms these patterns translate to their needs

---

## Milestone 4 (M4): Proactive monitoring and reporting

**Teams affected:** `Compliance` `Direct Producers` `Compliance Schemes`

**Goal:** Move from "process what arrives" to "understand each organisation's status and identify issues early." The tool gives regulators a complete picture of compliance, submissions, obligations, and interactions — supporting both day-to-day decisions and strategic resource planning.

**User outcome (caseworker):** "I can see all the data about an organisation in one place — submissions, compliance status, PRN progress, approved persons, interactions — and spot what needs attention."

**User outcome (team lead):** "I understand which organisations are at risk, what types of issues are most common, and where my team should focus effort."

### Why this is a significant shift

Milestones 0 to 3 are reactive — a submission arrives and someone reviews it. Milestone 4 is the first time the service proactively identifies work and surfaces organisational health. Instead of processing what's in the queue, the service monitors all data points and surfaces patterns: organisations falling behind on obligations, late submissions, inconsistent approved person details, or other anomalies that suggest intervention is needed.

This is a structural shift in how teams work. It moves from case-by-case (one organisation's submission at a time) to cohort-level (all organisations' registration status, PRN progress, submission patterns). Caseworkers stay focused on their queue, but team leads and compliance officers can now see systemic patterns and make strategic decisions about where to allocate resources.

The patterns from M3 (anomaly flags, comparison views, structured workflows) carry forward, but applied across time, submission types, and data points — not just single submissions. The monitoring data becomes the foundation for reporting: not just alerts, but dashboards that show leadership where compliance gaps are, which sectors need support, and where effort is paying off. This also creates the first views that investigative teams will use directly in later milestones.

### What's included

- **Organisation timeline and health summary** — a complete view of one organisation's regulatory history, current status across all obligations, interactions, and issues
- **Team-level monitoring dashboard** — aggregate view of organisations by risk status, with drill-down by obligation type, sector, and team member
- **Risk flagging across all obligation types** — red/amber/green status covering PRN obligations, submission currency, approved person status, and certificate of compliance reviews
- **Certificate of compliance reviews** — when organisations submit their annual certificate of compliance (deadline: 31 January), it enters the task queue for caseworkers to review PRN/PERN evidence against calculated obligations per material
- **Follow-up and chase workflows** — structured tasks when organisations show risk signals, with contact logging and automatic escalation
- **Escalation to enforcement** — structured handoff record with supporting evidence
- **Compliance reporting and dashboards** — pre-built views for team leads, compliance officers, and leadership, with daily/weekly/monthly summaries and export

### What to measure

- Are at-risk organisations identified earlier? (Target: 4 or more weeks before breach)
- Does early intervention improve compliance rates by deadline?
- Is the risk flagging accurate — what percentage of flagged organisations actually breach?
- Are team leads using monitoring dashboards to inform resource planning?
- Time to generate compliance reports (target: minutes, not hours)

### Move to Milestone 5a when

- The three transactional teams are using monitoring and reporting features regularly
- At-risk organisations are being identified consistently and interventions are improving compliance rates
- The escalation handoff to enforcement is working and documented
- Team leads are using monitoring dashboards to inform resource planning
- The organisation timeline view has been tested with investigative teams and confirmed useful
- Research with investigative teams has produced validated designs for their specific workflows

---

## Milestone 5a (M5a): Detection and outreach — Drop-offs and Free Riders

**Teams affected:** `Drop-offs & Free Riders`

**Goal:** Support the team that identifies producers who should be registered but are not — either because they stopped registering (drop-offs) or never registered at all (free riders).

**User outcome:** "I can see which producers have dropped off the register, identify likely free riders from external data, and track my outreach to bring them into compliance."

### Why start here

The Drop-offs and Free Riders team has a clearly bounded scope: detection, outreach, and tracking. Their workflows are well-defined and less complex than audit or enforcement case management. Starting here validates the investigative patterns before tackling the teams with higher complexity and stricter evidence requirements.

Investigative work is fundamentally different from transactional work — teams analyse organisations across multiple data sources and time periods, not individual submissions. But the design patterns from M3 and M4 (anomaly flags, comparison views, escalation workflows) carry forward.

### Features

#### Drop-off detection
Compare current registration list against previous year to find producers who stopped registering.

#### Free rider identification
Cross-reference external data sources (Companies House SIC codes, HMRC turnover data) against the registration list to find organisations that meet the registration threshold but are not registered.

#### Outreach tracking
Record contact attempts, responses, and outcomes. Track the full outreach journey from identification to resolution.

#### Look-back calculations
Regulators can look back up to 10 years to recover missed obligations. The service should support calculating what a producer would have owed.

#### Reporting
The team needs reporting that surfaces where to focus: how many drop-offs and free riders have been identified, which sectors have the highest non-registration rates, outreach success rates, and progress toward bringing producers into compliance. Reporting provides the insights for team leads to prioritise effort and for leadership to understand the scale of non-compliance.

### External data sources

The Drop-offs and Free Riders team relies on external data to identify non-registrants. Which sources are essential and which are useful needs confirming through research (started in M1). Key candidates:
- Companies House (company status, SIC codes)
- HMRC turnover data
- Trade and import records

These integrations involve cross-organisational data sharing agreements that may take significant time to negotiate. This is a risk — see the key risks table.

### What to measure

- How many free riders are identified through data matching versus tip-offs?
- What percentage of identified drop-offs and free riders are brought into compliance?
- Time from identification to first contact
- Time from first contact to resolution

### Move to Milestone 5b when

- The Drop-offs and Free Riders team is live and identifying non-compliant producers
- External data integrations are working (or workarounds are in place)
- The investigative patterns (detection, outreach tracking, cross-referencing) are proven

---

## Milestone 5b (M5b): Audits, risk profiling, and enforcement

**Teams affected:** `Data & Risk Profiling` `Audits` `Civil Sanctions & Enforcement`

**Goal:** Support the teams whose work is about assessing risk, conducting audits, and building enforcement cases.

**User outcome:** "I can pull together everything I know about an organisation — submissions, history, external data, audit findings, risk factors — in one place."

### Why this is a separate milestone

Enforcement case management has substantially different complexity and evidence requirements from the rest of the service. Decisions must be documented to a standard that holds up in court. Penalty calculations involve multiple factors. Procedural tracking must follow statutory timelines. This warrants its own milestone rather than being bundled with simpler investigative work.

Research during M1 to M4 should produce a prioritisation recommendation for which of these three teams goes first.

### The teams and what they need

#### Data and Risk Profiling
Risk scoring based on multiple signals: data anomalies from submission checking (M3), compliance history, external indicators (Companies House, SIC codes, turnover), and behavioural patterns (scheme-switching, last-minute PRN purchases).

The Environment Agency (EA) uses a compliance banding system (A to F) based on cumulative breach severity. Risk scores should flow back to transactional teams — when a caseworker opens a task for a high-risk organisation, they see a flag.

#### Audits
- **Planning** — select organisations based on risk profile, compliance band, last audit date
- **Preparation** — auto-assemble an audit pack from existing data (registration history, submissions, previous findings, Companies House, PRN obligations)
- **Findings** — record against compliance criteria, assign severity
- **Scoring** — auto-calculate compliance score and band
- **Follow-up** — track corrective actions with deadlines

#### Civil Sanctions and Enforcement
Enforcement follows a graduated path from advice and guidance through to criminal prosecution as a last resort. The tool needs to support building and tracking enforcement cases from initial referral through to resolution, with documentation quality that meets legal evidence standards.

Key capabilities:
- **Case assembly** — gather evidence from across the system
- **Penalty calculation** — informed by breach category, organisation size, aggravating and mitigating factors
- **Procedural tracking** — statutory timelines from notice of intent through to final decision and appeal
- **Defensible audit trail** — every decision documented to the standard required for legal proceedings

### Additional capabilities

- **Case management** — cases that live longer than a single submission cycle, with multiple evidence items, multiple contributors, and status workflows
- **Document management** — evidence cataloguing with chain of custody for enforcement-grade records
- **Cross-team visibility** — when one team takes action on an organisation, other teams see it
- **External data integrations** — additional sources beyond those established in M5a (waste operator register, intelligence from partner regulators such as SEPA, NRW, NIEA)

### Reporting

Each team needs reporting that analyses system data and flags what needs attention:

- **Risk profiling** — which organisations pose the highest risk, which sectors have the most compliance issues, where risk is increasing or decreasing over time
- **Audit** — audit completion rates, most common findings by severity, corrective action compliance rates, organisations overdue for audit
- **Enforcement** — cases by stage, average time to resolution, penalty outcomes, escalation rates from monitoring

Reporting gives teams the insights to guide decision-making and focus effort where it has the most impact on compliance across the scheme.

### What to measure

- Are risk scores accurate? (Less than 20% false positives)
- Does audit preparation time decrease with auto-generated packs?
- Are enforcement cases assembled faster with complete evidence?
- Is the evidence quality sufficient for legal proceedings?
- Are reporting views being used to inform team priorities and resource allocation?

### Move to Milestone 6 when

- At least one of these teams is live and finding the tool useful
- Cross-team handoffs work (monitoring to enforcement, risk flagging to transactional review)
- Evidence and audit trail quality is confirmed defensible

---

## Milestone 6 (M6): Single system, full integration

**Teams affected:** `All teams`

**Goal:** The tool is the single source of truth for all regulator teams. No grey IT, no spreadsheets, no switching between systems.

**User outcome:** "Everything about an organisation — from initial registration through to compliance monitoring, audit, and enforcement — is in one place."

### What remains after M5b

By M5b, individual team capabilities are built. M6 closes the remaining gaps:

- **Full lifecycle visibility** — a registration approved in M0 flows through data checking in M3, is continuously monitored in M4 (across compliance, submissions, obligations, and interactions), feeds audit selection in M5b, and supports enforcement if needed. The full story is visible in one place
- **Cross-team collaboration** — an enrolment caseworker, compliance officer, auditor, and enforcement officer can all see the same organisation with role-appropriate views
- **Stakeholder reporting** — monthly compliance dashboards, annual report data, workload metrics — generated automatically, not manually compiled
- **Decommissioning replaced tools** — formal plan to retire the spreadsheets, shared drives, and grey IT that each milestone has progressively replaced

### Capabilities that become possible with operational data

These patterns require 12 or more months of operational data to be meaningful — they should not be built before the data exists.

- **Compliance scheme performance** — "Scheme A's members comply on time; Scheme B's members repeatedly breach"
- **Sector patterns** — "This category of producer always struggles with aluminium obligations"
- **Seasonal forecasting** — "Q4 always has more breaches — adjust resource"
- **Workload modelling** — "If packaging volumes grow 10%, how many staff do we need?"

---

## Principles

1. **Deliver known value first, research unknowns in parallel.**
2. **Measure outcomes, not throughput.** Better decisions matter more than faster processing.
3. **Support decisions, don't automate them.** The regulator always decides.
4. **Two work modes need different design approaches.** Build the bridge patterns (M3) that connect them.
5. **Every action is auditable.** Enforcement decisions must hold up in court.
6. **Start with one team, widen with evidence.** Don't scale without validation.

---

## Success metrics

Baselines do not yet exist. They will be established through research and observation during early milestones.

### Transactional work (Milestones 0 to 3)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| Time from sign-in to first task action | To be established | To be established |
| Time per submission review (with data checking) | To be established | To be established |
| Tasks processed per caseworker per day | To be established | To be established |
| Unallocated tasks at end of day | To be established | To be established |
| Work allocation time (team lead) | To be established | To be established |
| External tools used alongside | To be established | To be established |
| Anomaly detection rate | To be established | To be established |
| Caseworker confidence in data accuracy | To be established | To be established |

### Compliance outcomes (Milestones 4 to 6)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| At-risk organisations identified before breach | To be established | To be established |
| Time to escalate monitoring to enforcement | To be established | To be established |
| Compliance rate by deadline | To be established | To be established |
| Audit preparation time | To be established | To be established |
| False-positive risk alerts | To be established | To be established |

---

## Key risks and research questions

| Question | Why it matters | When |
|----------|---------------|------|
| What checks do caseworkers do on downloaded registration and packaging data CSVs? | Shapes M3 data views and anomaly detection | M0 to M2 |
| What's the appetite and timeline for a submission data API? | No API exists today. Building one (plus producer-facing submission changes) is a major piece of work. M3 needs to start with CSV parsing, but the long-term goal is API-driven data | M0 to M2 |
| What percentage of submissions have data quality issues? | Validates whether M3 is worth building | M0 to M2 |
| What does "chase" actually mean for compliance teams? | Don't build the wrong workflow | M1 |
| What submission anomalies would trigger an investigation? | Shapes what M3 flags for investigative teams | M1 to M2 |
| Do enforcement teams want a tool, or prefer manual investigation? | Could be a solution looking for a problem | M3 to M4 |
| What evidence standard is needed for enforcement? | Affects case management design | M4 |
| Will risk scoring be trusted by regulators? | If not, it won't be used | M4 |
| How often do regulations change? | Affects flexibility and maintenance | M0 |
| What's the appetite for building APIs with compliance schemes? | No APIs exist today. Better data exchange would improve obligation tracking accuracy, but requires building on both sides | M3 to M4 |
| What data sharing agreements are needed for external integrations (HMRC, SEPA, NRW, NIEA)? | These are cross-organisational agreements that take months to negotiate and may require legislative changes. M5 capabilities depend on them | M1 to M3 |
| What proportion of compliance interactions happen by phone or letter? | Shapes whether the tool needs call and correspondence logging, or can assume digital contact | M1 |
| Which investigative team should go first in M5b? | Research during M1 to M4 should produce a prioritisation recommendation | M3 to M4 |

---

## Non-negotiables

These apply at every milestone. Violating them means the service fails.

1. **Humans decide.** No automated approvals, rejections, or enforcement actions. Ever.
2. **Full audit trail.** Every action logged to a standard that holds up in court.
3. **Data consistency.** If RPD says one thing and this tool says another, regulators lose trust.
4. **Accessibility.** WCAG 2.2 AA minimum. Internal tools are not exempt.
5. **Transactional work stays fast.** Adding investigative features must not slow down submission processing.
