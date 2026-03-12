# [DETAILED] Caseworking tool roadmap

> **This is a product roadmap, not a technical specification.** It describes what users need, in what order, and why — not how to build it. Technical architecture, platform choices, and delivery estimates are out of scope here — they follow once priorities are agreed and validated. The milestones are sequenced around user outcomes and validated assumptions, not delivery timelines.

For a scannable summary, see the [executive roadmap](ROADMAP_EXECUTIVE). Research questions and methods are in the [research plan](RESEARCH_PLAN). Risks and mitigations are in the [risk register](RISK_REGISTER).

---

## TL;DR

| Milestone | What it delivers | Teams affected | Grey IT features addressed |
|-----------|-----------------|----------------|----------------------------|
| 0 | Replace the allocation spreadsheet — task list, self-assign, approve and reject | Enrolment, IT cross-team support | F1, F8 (partial) |
| 1 | Automated Companies House person checks, re-submission audit trail, team lead resource planning | Enrolment | F1, F2 (operational), F5, F7 |
| 2 | Scale to all transactional teams; configurable SLAs, batch actions, payment visibility, scheme member management | Enrolment, Direct Producers, Compliance Schemes, IT cross-team support | F1, F6, F7, F13 |
| 3 | View and validate submission data in-service, anomaly detection, period-on-period comparison | Direct Producers, then Compliance Schemes | F3 (partial), F4 (dependency), F8 (dependency) |
| 4 | Full organisation view, proactive monitoring, obligation calculator, structured data export | Compliance, Direct Producers, Compliance Schemes, Data and Risk Profiling, IT cross-team support | F2, F3, F4, F8, F12 |
| 5a | Drop-off detection, free rider identification, outreach tracking | Drop-offs and Free Riders, Compliance | F7, F9 |
| 5b | Risk profiling, audit management, enforcement case management, public register reporting | Data and Risk Profiling, Audits, Civil Sanctions and Enforcement | F9, F10, F11 |
| 6 | Single system — full lifecycle visibility, cross-team collaboration, grey IT decommissioning | All teams | All remaining |

---

## Principles

1. **Deliver known value first, research unknowns in parallel.**
2. **Measure outcomes, not throughput.** Better decisions matter more than faster processing.
3. **Support decisions, don't automate them.** The regulator always decides.
4. **Two work modes need different design approaches.** Build the bridge patterns (M3) that connect them.
5. **Every action is auditable.** Enforcement decisions must hold up in court. Enforcement-grade evidence standards (audit trail design, chain of custody) should inform architecture from M0.
6. **Start with one team, widen with evidence.** Don't scale without validation.

---

## Context

The service supports two fundamentally different kinds of regulatory work:

**Transactional work** — a submission arrives, a caseworker reviews it, approves or rejects. Queue-based, minutes per task.

**Investigative work** — a signal is detected, context is gathered from multiple sources, a picture is built over time, and a decision is escalated. Non-linear, collaborative, days to months per case.

The roadmap delivers known value for transactional teams first, while running parallel research into investigative teams. Each milestone widens scope only when the previous one is validated.

### EA and NIEA differences

The Environment Agency (EA) and Northern Ireland Environment Agency (NIEA) both use the service but operate differently. **NIEA is a co-equal user group from M0, not a variant to accommodate later.** Both agencies' caseworkers are included in the M0 pilot. The design must serve both models from the start.

| Dimension | EA | NIEA |
|---|---|---|
| Scale | 8+ specialist teams, ~120+ staff across compliance, audit, schemes, civil sanctions | Small regulator, caseworkers manage "their own" producers individually |
| Scheme management | Dedicated team managing the vast majority of compliance schemes, with specific calculation and member tracking tools | 1 scheme based in Northern Ireland — minimal scheme work |
| Data sourcing | Raw data dump from RPD via R scripts, spread across multiple grey IT locations | Master spreadsheet on SharePoint — sufficient for simpler needs |
| Compliance depth | Multi-team investigations combining RAG scores, audit findings, packaging data cross-checks, and RAM | Producer-level profile checks — does not take on wider compliance investigations |
| Caseworker model | Team-level task queues across specialist teams | Individual caseworkers owning their producers, with personal spreadsheets and views |

Where features differ between EA and NIEA, each milestone states what EA gets, what NIEA gets, and whether the design approach is progressive disclosure (hide what NIEA does not need) or separate views.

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

**Teams affected:** Enrolment, IT cross-team support
**Goal:** One team can see what's been allocated to them, pick up unallocated work, and action tasks — without the allocation spreadsheet.
**User outcome:** "I open one tool and know exactly what to work on next."
**Grey IT features addressed:** F1 (workflow and case management — task allocation, status tracking, case notes, enrolment-specific workflow states), F8 (live data — partial, by establishing the service as the live source for task data)

### Why start here

Regulator teams use several spreadsheets for different purposes — allocation tracking, compliance checking, data verification, reporting. The allocation spreadsheet is where we start because it is **foundational to everything else**.

The allocation spreadsheet tracks who is working on what. Every other activity — reviewing submissions, checking data, making decisions — depends on first knowing which tasks are yours. Without replacing allocation, any other feature we build still requires caseworkers to check the spreadsheet before they can start work.

It is also the most frequently used spreadsheet. Every caseworker checks allocation at the start of every session. Team leads update it constantly. It causes the most problems — version conflicts, stale data, and tasks falling through gaps.

Starting with one team keeps the scope small enough to validate quickly. Other spreadsheets (data checking, compliance verification) are tackled in later milestones once the core task management works.

**Start with:** The Enrolment team. They handle approved person applications and organisation detail changes — a clean, bounded scope with well-understood patterns.

**The M0 pilot includes both EA and NIEA Enrolment caseworkers.** The personal workspace model for NIEA (caseworkers owning individual producers) will be tested alongside EA's team queue model. Both models must be validated before scaling in M2.

**Grey IT decommissioning:** M0 replaces the allocation spreadsheet. The IT cross-team support team should document which other grey IT tools are expected to retire at each subsequent milestone. This creates a decommissioning roadmap that runs alongside the feature roadmap.

**Baselines for all success metrics will be collected during M0 through observation of the Enrolment team (weeks 4 to 6 of the pilot).**

### What's included

- Priority-sorted task list with SLA countdown
- Personal workqueue ("My tasks" vs "Unallocated"). At NIEA, caseworkers own specific producers and need a persistent filtered workspace showing only their assigned producers — the personal workqueue must support this model as well as EA's team-based allocation
- Team-filtered views
- Organisation view — all pending tasks for one organisation on a single page
- Case notes — free text notes against an organisation, with author and timestamp, visible to any caseworker who picks up work on the same organisation
- Task actions — approve (one click), reject or query (with reason)
- Enrolment-specific workflow states — re-enrolment tracking (multiple enrolment attempts per organisation, identity linking across attempts, validation failure reasons, duplicate Org ID resolution)
- Self-assign and unassign
- Find an organisation by name, ID, or reference number
- Authentication with role-based access — users see only data for their assigned team
- Audit trail — every action logged with who, when, and why. The audit trail design must account for enforcement-grade evidence standards from day one, even though enforcement features arrive in M5b
- The service must be secure, auditable, and accessible from day one — these are foundations, not features to retrofit

### What's NOT included

- Team lead management view (allocation is self-serve only in M0)
- Automated person checks against Companies House (M1)
- Viewing and validating submission data in-service (M3)
- Resource planning and forecasting (M1)
- Notifications
- Organisation overview beyond pending tasks (M4)
- Any compliance data views or dashboards

### Dependencies

- Access to Enrolment team for pilot (both EA and NIEA caseworkers)
- RPD data feed for task data
- Authentication infrastructure

### Exit criteria

- 80%+ of pilot team using the tool for daily work (measured by login frequency and task completion in-service)
- The allocation spreadsheet is no longer updated by the pilot team
- Foundations (authentication, audit trail, data sync) are stable with no data consistency incidents for 2+ consecutive weeks
- Investigative team research has produced initial journey maps and capability needs
- NIEA personal workspace model validated with NIEA caseworkers (user satisfaction and task completion parity with EA model)

### What to measure

- Time from sign-in to first task action
- Tasks processed per caseworker per day
- Unallocated tasks at end of day
- External tools used alongside (target: allocation spreadsheet usage drops to zero)
- Caseworker confidence that they know what to work on (survey)

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 1 (M1): Automated person checks and resource planning

**Teams affected:** Enrolment
**Goal:** Automate the checks caseworkers currently do against Companies House for every approved and delegated person review, and give team leads the tools to plan resources around busy submission periods.
**User outcome (caseworker):** "The system checks Companies House for me — I review the result instead of looking it up myself."
**User outcome (team lead):** "I can see workload, plan ahead for submission deadlines, and distribute tasks before people get overloaded."
**Grey IT features addressed:** F1 (workflow — team lead management, allocation tools), F2 (dashboards — operational team lead views), F5 (re-submission audit trail — version history within a submission cycle), F7 (Companies House integration — automated person checks)

### What's included

**Automated person checks:**
- Companies House API call when a caseworker opens a person review. Results appear inline: verified (green), partial match (amber), no match (red), company status flags
- Applies to approved and delegated person checks only — not broader submission data verification (M3)
- The regulator always decides — automation supports, never replaces

**Case context:**
- Submission history alongside current pending tasks, extending the M0 organisation view
- Re-submission audit trail — every version within a single submission cycle, showing what changed between versions. For EA, this includes calculating how resubmitted figures affect obligation totals and whether the delta is within expected bounds

**Team lead features:**
- Management overview — workload across the team, tasks per person, unallocated count, SLA status
- Resource planning — forecast view showing expected submission volumes by period, current workload per person against upcoming deadlines, capacity gaps highlighted
- Auto-distribute — distribute unallocated tasks evenly with preview before confirming, per-person cap
- Manual allocation and reassignment — assign specific tasks, reassign when someone goes on leave with context transfer
- Cross-team routing — route work to another team without it getting lost

**Notifications:**
- Task assigned to you (in-app and optional email)
- SLA approaching (in-app)
- Query response received (in-app and email)

### What's NOT included

- Viewing and validating submission data in-service (M3)
- Organisation overview beyond tasks and submission history (M4)
- Scaling to other teams (M2)
- Compliance monitoring or dashboards beyond team workload (M4)

### Dependencies

- M0 foundations (authentication, audit trail, data sync) must be stable
- Companies House API access

### Exit criteria

- Person checks are automated and 80%+ of caseworkers report trusting the results (survey)
- Team leads are using allocation and resource planning features weekly
- Submission peak periods are handled without unplanned backlogs (zero instances of unallocated tasks exceeding 48 hours during peaks)
- Patterns are proven for the Enrolment team and documented for rollout

### What to measure

- Time spent on person checks (baseline established in M0)
- Caseworker-reported confidence in person decisions
- Team lead time to distribute a day's incoming work
- Unallocated tasks remaining at end of day
- Resource planning accuracy — did the team have enough capacity during submission peaks?

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 2 (M2): Scale allocation and task management to all transactional teams

**Teams affected:** Enrolment, Direct Producers, Compliance Schemes, IT cross-team support
**Goal:** The allocation and task management patterns proven with the Enrolment team now work for all three transactional teams.
**User outcome:** "My team uses the same tool as the other teams. It works for our submission types, but the way it works is familiar."
**Grey IT features addressed:** F1 (workflow — all transactional teams on one system), F6 (payment and finance integration — FSS connection, scheme fee visibility), F7 (Companies House — person checks extended to all teams), F13 (scheme member management — member tracking, join and leave consequences)

### Why scale before compliance checking

M0 and M1 prove the core patterns with one team. Before adding new capabilities (like in-service data checking), we roll out what works to the remaining teams. This means all transactional caseworkers are off the allocation spreadsheet, all team leads have resource planning tools, and we have a stable foundation before adding the complexity of compliance data views.

### What changes per team

The core patterns (dashboard, organisation view, task actions, allocation, person checks, resource planning) are the same. What differs:

| Aspect | What varies |
|--------|------------|
| Submission types | Enrolment: approved persons, organisation details. Direct Producers and Schemes: registrations, packaging data |
| SLA thresholds | Different submission types may have different review deadlines |
| Person checks | Companies House validation applies to approved and delegated person reviews across all teams |
| Data volume | Compliance scheme submissions aggregate many producers — higher volume |
| Team size and cap | Auto-distribute caps may differ by team capacity |

### Scope — core scaling (all three teams)

- **Configurable SLAs** — thresholds set per submission type
- **Batch actions** — select multiple tasks, approve or reject in one action
- **Advanced search and filtering** — filter by submission type, date range, SLA status, organisation type; search across teams (with permission) or within own team
- **Person checks extended** — Companies House validation for all teams

### Scope — Compliance Schemes team specific (primarily EA)

- **Payment and fee visibility** — show fee status, amounts paid versus outstanding, and payment deadlines on the organisation view. Connect to FSS so payment data appears alongside submission and compliance data. The Schemes team's fee calculation problem is a data integrity problem, not just a display problem — tonnage-weighted allocation, scheme-specific overrides, and offline calculation processes need to work correctly in the service. NIEA has only one compliance scheme, so this is primarily an EA need
- **Scheme member management** — track which producers are members of each scheme, when members join or leave, and the regulatory consequences. Member changes affect fee allocation, obligation calculations, and the scheme's overall compliance picture
- **Scheme-specific correspondence** — a distinct correspondence type for compliance scheme operator interactions, separate from generic case notes
- **Dual-channel data** — the Schemes team receives data through RPD and through separate templates shared directly with compliance scheme operators. M2 must either ingest both sources or explicitly defer template-based data with a named timeline

These two scopes may be delivered sequentially (core scaling first, Schemes-specific second) to reduce the risk of Schemes complexity delaying scaling for Direct Producers.

### What's NOT included

- Viewing and validating submission data in-service (M3)
- Compliance monitoring or dashboards beyond workload (M4)
- Organisation overview beyond tasks and submission history (M4)
- Enforcement-grade obligation calculations (M4)

### Dependencies

- M1 patterns validated and documented for rollout
- FSS access for payment integration (Schemes scope)
- Direct Producers and Schemes teams available for onboarding

### Exit criteria

- All three transactional teams are live and off the allocation spreadsheet (measured: zero allocation spreadsheet updates for 4+ consecutive weeks per team)
- A second and third team adopted the tool without requiring pattern changes that break the first team
- Team-specific SLAs are configured and reflect actual deadlines
- Batch processing reduces time-per-task for high-volume submission types by a measurable amount (target established during rollout)

### What to measure

- Adoption rate per team (login frequency, task completion in-service)
- Time-per-task for batch versus individual processing
- SLA compliance rates by submission type
- Teams still using allocation spreadsheets (target: zero)

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 3 (M3): View and validate submission data in the service

**Teams affected:** Direct Producers, then Compliance Schemes
**Goal:** Caseworkers can review the data inside registration and packaging data submissions without downloading CSV files. The system surfaces the data directly and highlights anomalies so caseworkers know where to focus.
**User outcome:** "I can see whether this data looks right, spot what's wrong, and raise a query — all in the service."
**Grey IT features addressed:** F3 (organisation overview — partial, submission data views per organisation), F4 (historical data retention — dependency, period-on-period comparison requires retention), F8 (live data — dependency, in-service data views reduce reliance on CSV exports)

**Start with:** The Direct Producers team. Their submissions are simpler than compliance scheme data (individual producer, not aggregated members) — a cleaner scope to validate patterns before tackling scheme-level complexity.

### The problem: CSV downloads

Registration and packaging data submissions currently arrive as CSV files that caseworkers download and open in spreadsheets. No API exists for this data — building one would be a major programme-level change. The service should parse CSV files and display the data in structured views, removing the need for spreadsheet downloads. A submission data API is the right long-term direction but depends on wider programme decisions.

### What's included

- **Submission data view** — data displayed inline when a caseworker opens a submission: structured summary for registrations, aggregated summary for packaging data (total tonnage by material, household vs non-household split, packaging class breakdown, nation data)
- **Automated anomaly flags** — red (critical inconsistency), amber (significant year-on-year change or missing data), blue (informational, e.g. first submission)
- **Period-on-period comparison** — side-by-side or delta view showing this period versus last period, with highlighted cells where change exceeds a threshold
- **Compliance status checks** — automated summary: organisation size confirmed, nation data submitted, approved person signed off, recyclability assessments present
- **Structured query reasons** — predefined issue categories when querying based on data anomalies
- **RAM cross-checks** — EA cross-checks resubmitted packaging data against the Regulator's Allocation Model to verify accuracy
- **Compliance scheme member drill-down** (later in M3) — aggregate totals with drill into individual member producer data, outlier detection within schemes

### What's NOT included

- Full organisation overview with compliance history (M4)
- Monitoring dashboards (M4)
- Risk scoring (M5b)
- Enforcement-grade obligation calculations (M4)
- Audit visit management (M5b)

### Dependencies

- **F4 (historical data retention) is a critical dependency.** M3 requires that submission data is retained beyond 6 months. If the retention policy has not been resolved, period-on-period comparison has no historical baseline. This dependency must be resolved before or alongside M3 delivery.
- **F8 (live data)** — in-service data views are only trustworthy if the underlying data is current. CSV parsing is a stopgap; the long-term direction requires reliable data feeds.
- Research during M1-M2 must have confirmed the specific checks caseworkers perform on CSV downloads

### Exit criteria

- Direct Producers caseworkers no longer download spreadsheets to check data (measured: zero CSV downloads for data checking over 4+ consecutive weeks)
- Compliance scheme data checking is live or in progress
- Anomaly detection is finding real issues (precision rate above 50% — more than half of flagged anomalies result in caseworker action)
- Data quality patterns (flags, comparison views, structured queries) are proven and documented for reuse

### What to measure

- Time per submission review (baseline established in M0-M1)
- Submissions reviewed per caseworker per day
- External tool usage (target: zero spreadsheet downloads for data checking)
- Anomaly detection rate — of submissions with issues, what percentage were flagged?
- Query precision — do queries based on automated flags result in corrections more often than free-text queries?

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 4 (M4): Proactive monitoring, organisation overview, and reporting

**Teams affected:** Compliance, Direct Producers, Compliance Schemes, Data and Risk Profiling, IT cross-team support
**Goal:** Move from "process what arrives" to "understand each organisation's status and identify issues early." The tool gives regulators a complete picture of compliance, submissions, obligations, and interactions.
**User outcome (caseworker):** "I can see an organisation's full regulatory picture — submissions, compliance status, obligations, interactions — and decide what needs attention before it escalates."
**User outcome (team lead):** "I can decide where to focus my team's effort based on which organisations are at risk and which deadlines are approaching."
**Grey IT features addressed:** F2 (dashboards — operational and analytical), F3 (organisation overview — complete single view of all data per organisation), F4 (historical data retention — multi-year views), F8 (live data — all monitoring based on current data, not snapshots), F12 (obligation calculation tool — enforcement-grade PRN/PERN calculator)

### Why this is a significant shift

Milestones 0 to 3 are reactive — a submission arrives and someone reviews it. Milestone 4 is the first time the service proactively identifies work and surfaces organisational health. Instead of processing what's in the queue, the service monitors all data points and surfaces patterns: organisations falling behind on obligations, late submissions, inconsistent approved person details, or anomalies that suggest intervention is needed.

The patterns from M3 (anomaly flags, comparison views, structured workflows) carry forward, applied across time, submission types, and data points. The monitoring data becomes the foundation for reporting. This also creates the first views that investigative teams will use directly in later milestones.

### What's included

- **Organisation overview** — a complete view of one organisation's regulatory picture: company details, compliance status, current and past submissions, PRN obligations, fees paid, approved persons, interactions, audit trail. All organisation-level data groups from [data sets](DATA_SETS) are present, including address types (registered, trading, correspondence, site addresses for audit visits). **EA gets:** full analytical depth. **NIEA gets:** the same view, with progressive disclosure hiding scheme-level complexity NIEA does not need
- **Team-level monitoring dashboard** — aggregate view of organisations by risk status, with drill-down by obligation type, sector, and team member
- **Risk flagging across all obligation types** — red/amber/green status covering PRN obligations, submission currency, approved person status, and certificate of compliance reviews
- **Certificate of compliance reviews** — when organisations submit their annual certificate (deadline: 31 January), it enters the task queue for caseworkers to review PRN/PERN evidence against calculated obligations per material
- **Follow-up and chase workflows** — structured tasks when organisations show risk signals, with contact logging and automatic escalation
- **Escalation to enforcement** — structured handoff record with supporting evidence
- **Obligation calculation tool** — computes a producer's full PRN/PERN obligation from their submitted packaging data, broken down by material, activity, and nation. The statutory calculation must be shown step by step so it is transparent and auditable. This tool forms the basis of enforcement action, fines, and "pay what you owe" decisions in M5b, so it must be built to enforcement-grade accuracy here. The connection to scheme-specific fee calculations from M2 is explicit: M2 establishes fee data integrity for schemes, M4 builds the enforcement-grade calculator that uses that data
- **Compliance reporting and dashboards** — pre-built views for team leads, compliance officers, and leadership, with daily/weekly/monthly summaries and export. Distinguishes operational dashboards (workload, SLA, task queues) from analytical dashboards (cross-scheme risk profiles, trend analysis)
- **Structured data export** — EA's Data and Risk Profiling team currently uses R scripts and raw data dumps for advanced compliance analysis. The service must provide structured data export or API access alongside dashboards, so analysts can run cross-checks and build risk profiles without maintaining separate data pipelines. This is a named feature, not a parenthetical note. **EA gets:** structured export or API access for advanced analysis. **NIEA gets:** a reliable, current data view replacing the master spreadsheet. IT cross-team support benefits directly — structured export reduces their burden of maintaining bespoke data pipelines

### What's NOT included

- Drop-off detection and free rider identification (M5a)
- Risk scoring and compliance banding (M5b)
- Audit visit management (M5b)
- Enforcement case management (M5b)
- Public register reporting (M5b)

### Dependencies

- F4 (historical data retention) must be resolved — monitoring and comparison features require multi-year data
- F8 (live data) — monitoring dashboards built on stale snapshots are unreliable regardless of design quality
- M2 scheme fee calculation data integrity must be established before M4 builds the enforcement-grade obligation calculator on top of it

### Exit criteria

- At-risk organisations identified 4+ weeks before breach in 80%+ of cases
- All organisation-level data groups from [data sets](DATA_SETS) are present in the organisation view
- Team leads using monitoring dashboards weekly to inform resource allocation (measured by dashboard access logs)
- Time to generate compliance reports is under 10 minutes (previously hours of manual compilation)
- Structured data export is available and EA's Data and Risk Profiling team confirms it meets their analytical needs
- Escalation handoff to enforcement is working and documented

### What to measure

- Are at-risk organisations identified earlier? (Target: 4+ weeks before breach)
- Does early intervention improve compliance rates by deadline?
- Is the risk flagging accurate — what percentage of flagged organisations actually breach?
- Are team leads using monitoring dashboards to inform resource planning?
- Time to generate compliance reports (target: minutes, not hours)
- Structured data export adoption by analytical teams

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 5a (M5a): Detection and outreach — drop-offs and free riders

**Teams affected:** Drop-offs and Free Riders, Compliance
**Goal:** Support the team that identifies producers who should be registered but are not — either because they stopped registering (drop-offs) or never registered at all (free riders).
**User outcome:** "I can see which producers have dropped off the register, identify likely free riders from external data, and track my outreach to bring them into compliance."
**Grey IT features addressed:** F7 (Companies House integration — free rider identification use case), F9 (compliance investigation tooling — drop-off detection, free rider ID, outreach tracking)

### Why start here

The Drop-offs and Free Riders team has a clearly bounded scope: detection, outreach, and tracking. Their workflows are well-defined and less complex than audit or enforcement case management. Starting here validates the investigative patterns before tackling the teams with higher complexity and stricter evidence requirements.

### What's included

- **Drop-off detection** — compare current registration list against previous year to find producers who stopped registering
- **Free rider identification** — cross-reference external data sources (Companies House SIC codes, HMRC turnover data) against the registration list to find organisations that meet the threshold but are not registered
- **Outreach tracking** — record contact attempts, responses, and outcomes; track the full outreach journey from identification to resolution
- **Look-back calculations** — regulators can look back up to 10 years to recover missed obligations; the service supports calculating what a producer would have owed
- **Reporting** — how many drop-offs and free riders identified, which sectors have the highest non-registration rates, outreach success rates, progress toward bringing producers into compliance

### What's NOT included

- Risk scoring and compliance banding (M5b)
- Audit visit management (M5b)
- Enforcement case management (M5b)
- Multi-signal investigation workflows combining RAG scores, audit findings, and packaging cross-checks (M5b — this is EA-specific investigative depth)

### Dependencies

- External data sources: Companies House (company status, SIC codes), HMRC turnover data, trade and import records. These involve cross-organisational data sharing agreements that may take significant time to negotiate
- M4 monitoring data and organisation overview as foundation

### Contingency

If external data integrations (HMRC, Companies House beyond current scope) are delayed, M5a delivers drop-off detection only — comparing registration lists year-on-year — without free rider identification from external sources. Drop-off detection requires no external data beyond what the service already holds.

### Exit criteria

- Drop-off detection is identifying producers who stopped registering (measured: detection list reviewed and actioned weekly)
- At least one external data source is integrated for free rider identification, or the contingency (drop-off only) is live
- Outreach tracking is recording contact attempts and outcomes in-service (not in spreadsheets)
- 80%+ of identified drop-offs and free riders have a recorded first contact within 4 weeks of identification

### What to measure

- How many free riders are identified through data matching versus tip-offs?
- What percentage of identified drop-offs and free riders are brought into compliance?
- Time from identification to first contact
- Time from first contact to resolution

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 5b (M5b): Audits, risk profiling, and enforcement

**Teams affected:** Data and Risk Profiling, Audits, Civil Sanctions and Enforcement
**Goal:** Support the teams whose work is about assessing risk, conducting audits, and building enforcement cases.
**User outcome:** "I can build an enforcement case with evidence assembled from across the system, documented to a standard that holds up in court."
**Grey IT features addressed:** F9 (compliance investigation — multi-signal investigation, risk profiling), F10 (audit visit management — scheduling, findings, reports, follow-up), F11 (public register — internal query and report generation)

**M5b covers three teams with fundamentally different workflows.** Research during M1-M4 will determine which team goes first. Each team's features have separate exit criteria below. The teams may be sequenced across multiple releases within M5b.

### The teams and what they need

**Data and Risk Profiling:**
- Risk scoring based on multiple signals: data anomalies from M3, compliance history, external indicators, behavioural patterns (scheme-switching, last-minute PRN purchases)
- EA uses a compliance banding system (A to F) based on cumulative breach severity. Risk scores flow back to transactional teams — when a caseworker opens a task for a high-risk organisation, they see a flag
- **EA gets:** full risk scoring with multi-signal analysis. **NIEA gets:** producer-level risk flags based on compliance history (NIEA does not take on wider compliance investigations)

**Audits:**
- Planning — select organisations based on risk profile, compliance band, last audit date
- Preparation — auto-assemble an audit pack from existing data (registration history, submissions, previous findings, Companies House, PRN obligations)
- Findings — record against compliance criteria, assign severity
- Scoring — auto-calculate compliance score and band
- Follow-up — track corrective actions with deadlines
- Contact details — organisation overview (M4) must include all address types (registered, trading, correspondence, site addresses for visits) as a prerequisite for audit planning

**Civil Sanctions and Enforcement:**
- Case assembly — gather evidence from across the system
- Penalty calculation — informed by breach category, organisation size, aggravating and mitigating factors
- Procedural tracking — statutory timelines from notice of intent through to final decision and appeal
- Defensible audit trail — every decision documented to the standard required for legal proceedings
- Civil Sanctions evidence standards are an architectural constraint considered from M0 (audit trail design), realised fully here

### Additional capabilities

- Case management — cases that live longer than a single submission cycle, with multiple evidence items, contributors, and status workflows
- Document management — evidence cataloguing with chain of custody for enforcement-grade records
- Cross-team visibility — when one team takes action on an organisation, other teams see it
- Public register reporting — internal view of the public register with report generation, restoring capability lost in the transition from NPWD
- External data integrations — additional sources beyond M5a (waste operator register, intelligence from partner regulators such as SEPA, NRW, NIEA)

### What's NOT included

- Full lifecycle cross-team collaboration (M6)
- Scheme performance comparison (M6 — requires 12+ months of data)
- Stakeholder reporting (M6)
- Grey IT decommissioning plan (M6)

### Dependencies

- M4 organisation overview must include all address types (Audit team prerequisite)
- M4 obligation calculator must be enforcement-grade accurate (Civil Sanctions prerequisite)
- M4 structured data export must be available (Data and Risk Profiling prerequisite)
- Research during M1-M4 must have determined team sequencing

### Exit criteria

**Data and Risk Profiling:**
- Risk scores are generated and fewer than 20% are false positives
- Risk scores are visible to transactional caseworkers on task views

**Audits:**
- Audit preparation time decreased with auto-generated packs (measured: hours saved per audit)
- Audit findings, scores, and follow-up actions are recorded in-service (not in spreadsheets)

**Civil Sanctions and Enforcement:**
- Enforcement cases are assembled with evidence from across the system
- Evidence quality confirmed sufficient for legal proceedings (legal review)
- Public register reports can be generated in-service

**Cross-cutting:**
- Cross-team handoffs work (monitoring to enforcement, risk flagging to transactional review)
- At least one of these three teams is live and finding the tool useful

### What to measure

- Are risk scores accurate? (Target: fewer than 20% false positives)
- Does audit preparation time decrease with auto-generated packs?
- Are enforcement cases assembled faster with complete evidence?
- Is the evidence quality sufficient for legal proceedings?
- Are reporting views being used to inform team priorities and resource allocation?

See [research plan](RESEARCH_PLAN) for research activities running alongside this milestone.

---

## Milestone 6 (M6): Single system, full integration

**Teams affected:** All teams
**Goal:** Core compliance work happens in one system. Structured data access exists for analysts. Any remaining workarounds are documented.
**User outcome:** "When I open an organisation referred for enforcement, I can see who else has worked on it, what they found, and what actions are pending — without asking another team."
**Grey IT features addressed:** All remaining — M6 closes gaps and completes coverage.

### What's included

- **Full lifecycle visibility** — a registration approved in M0 flows through data checking in M3, is continuously monitored in M4, feeds audit selection in M5b, and supports enforcement if needed. The full story is visible in one place
- **Cross-team collaboration** — an enrolment caseworker, compliance officer, auditor, and enforcement officer can all see the same organisation with role-appropriate views
- **Stakeholder reporting** — monthly compliance dashboards, annual report data, workload metrics — generated automatically, not manually compiled
- **Grey IT decommissioning** — formal plan to retire the spreadsheets, shared drives, and grey IT tools that each milestone has progressively replaced. The plan names which tools retire, who owns each transition, and confirmation that replacement features are adopted

### What's NOT included

- This is the final milestone. Any features not delivered are documented as future enhancements with rationale.

### Capabilities that become possible with operational data

These patterns require 12+ months of operational data — they should not be built before the data exists:

- Compliance scheme performance comparison — "Scheme A's members comply on time; Scheme B's members repeatedly breach"
- Sector patterns — "This category of producer always struggles with aluminium obligations"
- Seasonal forecasting — "Q4 always has more breaches — adjust resource"
- Workload modelling — "If packaging volumes grow 10%, how many staff do we need?"

### Dependencies

- All previous milestones delivered and adopted
- 12+ months of operational data for longitudinal features
- Grey IT decommissioning plan agreed with IT cross-team support

### Exit criteria

- All regulator teams using the service as their primary tool (measured: fewer than 10% of task actions happening outside the service)
- Grey IT tools identified for decommissioning are retired, with transitions completed
- Structured data export confirmed as meeting analytical team needs (Data and Risk Profiling, IT cross-team support)
- Stakeholder reports generated from the service, not compiled manually

### What to measure

- Percentage of regulatory work completed in-service versus external tools
- Time to generate stakeholder reports
- Number of active grey IT tools (target: zero for functions the service covers)
- User satisfaction across all teams

See [risk register](RISK_REGISTER) for risks and mitigations.

---

## Non-negotiables

These apply at every milestone. Violating them means the service fails.

1. **Humans decide.** No automated approvals, rejections, or enforcement actions. Ever.
2. **Full audit trail.** Every action logged to a standard that holds up in court. Enforcement-grade evidence standards should inform audit trail design from M0, not retrofitted in M5b.
3. **Data consistency.** If RPD says one thing and this tool says another, regulators lose trust.
4. **Accessibility.** WCAG 2.2 AA minimum. Internal tools are not exempt.
5. **Transactional work stays fast.** Adding investigative features must not slow down submission processing.
