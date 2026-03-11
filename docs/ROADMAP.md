# Caseworking tool roadmap

> A progressive delivery plan for the pEPR regulator case management service. Each milestone has a goal tied to a user outcome, research to validate, and clear criteria for moving to the next.

---

## Context

The service supports two fundamentally different kinds of regulatory work:

**Transactional work** — a submission arrives, a caseworker reviews it, approves or rejects. Queue-based, minutes per task.

**Investigative work** — a signal is detected, an analyst gathers context from multiple sources, cross-references data, builds a picture over time, and escalates. Non-linear, collaborative, days to months per case.

The roadmap delivers known value for transactional teams first, while running parallel research into investigative teams. Each milestone widens scope only when the previous one is validated.

| Milestone | Question |
|-----------|----------|
| 0 | Can caseworkers see what's allocated to them and action tasks without the allocation spreadsheet? |
| 1 | Can person checks be automated so caseworkers stop cross-referencing manually, and can team leads plan resources around submission periods? |
| 2 | Can the allocation and task management patterns scale to all three transactional teams? |
| 3 | Can caseworkers view and validate submission data in the service instead of downloading CSVs? |
| 4 | Can the tool support proactive compliance monitoring — not just processing what arrives? |
| 5 | Can the tool support investigative work — audits, risk profiling, enforcement? |
| 6 | Is this the single system for all regulator teams, replacing all grey IT? |

---

## Milestone 0: Replace the allocation spreadsheet for one team

**Teams impacted:** `Enrolment`

**Goal:** One team can see what's been allocated to them, pick up unallocated work, and action tasks — without the allocation spreadsheet.

**User outcome:** "I open one tool and know exactly what to work on next."

### Why start here

Regulator teams use several spreadsheets for different purposes — allocation tracking, compliance checking, data verification, reporting. The allocation spreadsheet is where we start because it is **foundational to everything else**.

The allocation spreadsheet tracks who is working on what. Every other activity — reviewing submissions, checking data, making decisions — depends on first knowing which tasks are yours. Without replacing allocation, any other feature we build still requires caseworkers to check the spreadsheet before they can start work. It's the front door.

It's also the highest-frequency touchpoint. Every caseworker checks allocation at the start of every session. Team leads update it constantly. It's the most-used spreadsheet across all teams, and the one most likely to cause problems (version conflicts, stale data, tasks falling through gaps).

Starting with one team keeps the scope small enough to validate quickly. Other spreadsheets (data checking, compliance verification) are tackled in later milestones once the core task management works.

**Start with:** The Enrolment team. They handle approved person applications and org detail changes — a clean, bounded scope with well-understood patterns.

### What's included

- Priority-sorted task list with SLA countdown
- Personal workqueue ("My tasks" vs "Unallocated")
- Team-filtered views
- Organisation view — all pending tasks for one org on a single page
- Task actions — approve (one click), reject/query (with reason)
- Self-assign and unassign
- Search by organisation name, ID, or reference
- Authentication with role-based access
- Audit logging — every action logged with user, timestamp, reason

### Platform foundations (day one, harder to retrofit)

- **Authentication and RBAC** — users see only data for their assigned team
- **Audit trail** — every action logged with who, when, why
- **Data sync** — how RPD submission data flows into this tool
- **Session security** — CSRF, timeout, secure data handling

### Not included yet

- Team lead management view (allocation is self-serve only in M0)
- Automated person checks against Companies House (M1)
- Viewing and validating submission data in-service (M3)
- Resource planning and forecasting (M1)
- Notifications

### Research to run alongside

**With transactional teams (validating known needs):**
1. Is the priority order useful, or do caseworkers need to sort differently?
2. What information is missing when making a decision?
3. What happens after approving something — does the tool need to support that?
4. How often do caseworkers currently cross-reference Companies House? How long does it take?

**With investigative teams (exploring unknown needs):**
1. Shadow 2-3 compliance monitoring officers for a day. What does their workflow actually look like?
2. Interview the Data & Risk Profiling team. What data do they use? What tools? What's painful?
3. Map the enforcement escalation path. What triggers it? Who's involved? What evidence is needed?
4. Understand the Drop-offs & Free Riders team. How do they identify non-registrants today?

### Move to Milestone 1 when

- Pilot team using the tool for 80%+ of their daily work
- The allocation spreadsheet is no longer needed by the pilot team
- Platform foundations (auth, audit trail, data sync) are stable
- Investigative team research has produced initial journey maps and capability needs

---

## Milestone 1: Automated person checks and resource planning

**Teams impacted:** `Enrolment`

**Goal:** Automate the manual people checks that caseworkers do for every approved/delegated person review, and give team leads the tools to plan resources around busy submission periods.

**User outcome (caseworker):** "The system checks Companies House for me — I review the result instead of looking it up myself."

**User outcome (team lead):** "I can see workload, plan ahead for submission deadlines, and distribute tasks before people get overloaded."

### Automated person checks

Caseworkers currently cross-reference every approved and delegated person against the Companies House officer register manually. This is slow, repetitive, and the most common reason they leave the service during a review.

The service automates this by calling the Companies House API when a caseworker opens a person review. Results appear inline:

- **Verified** (green) — person is a current officer with matching role
- **Partial match** (amber) — name matches, role differs
- **No match** (red) — person not found, show officer list
- **Company status** — flag dissolved/inactive companies

This applies to approved and delegated person checks only — enrolment reviews and the person element of registration submissions. It does not cover the broader submission data verification for registration and packaging data (see M3). The regulator always decides — automation supports, never replaces.

### Case context

#### Case notes
Caseworkers record notes against an organisation. Notes persist, show author and timestamp, and are visible to other caseworkers who pick up work on the same org.

#### Submission history
Show previous submissions alongside current pending tasks. Surface patterns: "This org resubmitted 3 times after rejection" or "No submissions for 6 months, then 5 in a week."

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

### Platform additions

- **Notifications** — task assigned to you (in-app + optional email), SLA approaching (in-app), query response received (in-app + email)
- **Operational monitoring** — API response times, error rates, data sync lag

### What to measure

- Time spent on person checks (baseline TBD)
- Caseworker-reported confidence in person decisions
- Team lead time to distribute a day's incoming work
- Unallocated tasks remaining at end of day
- Resource planning accuracy — did the team have enough capacity during submission peaks?

### Research to run alongside

**Deepening investigative team understanding:**
- Test early concepts with compliance monitoring team: "What if you could see all of an org's PRN obligations in one place?"
- Map the audit preparation process: what data does an auditor assemble before a desktop review?
- Understand the enforcement decision framework: 9 public interest factors, evidence standards, escalation thresholds
- Identify which external data sources are essential vs. nice-to-have for each investigative team

**Preparing for Milestone 2 (scaling):**
- What are the differences in submission types across Direct Producers and Compliance Schemes teams?
- Do the SLA thresholds need to vary by submission type?
- What team-specific configuration is needed beyond submission type filtering?

**Preparing for Milestone 3 (compliance data checking):**
- What specific checks do caseworkers perform when they download registration and packaging data CSVs?
- What anomalies do they look for? How long does it take per submission type?
- What percentage of submissions have data quality issues?
- No API exists for submission data today — caseworkers download CSVs. Building an API (and the producer-facing submission process to populate it) is a significant piece of work. What's the appetite and timeline for this? What can we do with CSV parsing in the meantime?
- Ask investigative teams: "What submission data anomalies would trigger your investigation?" — this shapes what gets flagged in M3

### Move to Milestone 2 when

- Person checks are automated and caseworkers trust the results
- Team leads are using allocation and resource planning features
- Submission peak periods are handled without unplanned backlogs
- The patterns are proven for the Enrolment team and ready to roll out

---

## Milestone 2: Scale allocation and task management to all transactional teams

**Teams impacted:** `Enrolment` `Direct Producers` `Compliance Schemes`

**Goal:** The allocation and task management patterns proven with the Enrolment team now work for all three transactional teams — Enrolment, Direct Producers, and Compliance Schemes.

**User outcome:** "My team uses the same tool as the other teams. It's configured for our submission types, but the patterns are familiar."

### Why scale before compliance checking

M0 and M1 prove the core patterns with one team. Before adding new capabilities (like in-service data checking), we roll out what works to the remaining teams. This means:
- All transactional caseworkers are off the allocation spreadsheet
- All team leads have resource planning and distribution tools
- The platform handles multiple teams, submission types, and SLA configurations
- We have a stable foundation before adding the complexity of compliance data views

### What changes per team

The core patterns (dashboard, org view, task actions, allocation, person checks, resource planning) are the same. What differs:

| Aspect | What varies |
|--------|------------|
| **Submission types** | Enrolment: approved persons, org details. Direct Producers and Schemes: registrations, packaging data |
| **SLA thresholds** | Different submission types may have different review deadlines — not a flat 28 days for everything |
| **Person checks** | Companies House validation applies to approved/delegated person reviews across all teams |
| **Data volume** | Compliance scheme submissions aggregate many producers — higher volume |
| **Team size and cap** | Auto-distribute caps may differ by team capacity |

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
- What percentage of submissions have data quality issues?
- What's the appetite and timeline for a submission data API? What can CSV parsing achieve in the meantime?

**Deepening investigative team understanding:**
- Validate compliance monitoring design with the Compliance team (show wireframes, test assumptions)
- Prototype a risk dashboard concept with the Data & Risk Profiling team
- Document the audit workflow: desktop audit vs. site visit vs. unannounced inspection
- Map the handoff from "compliance monitoring identifies a problem" to "enforcement team investigates"

### Move to Milestone 3 when

- All three transactional teams are live and off the allocation spreadsheet
- Shared patterns are proven to work across different submission types
- **Caseworkers still download CSVs to check registration and packaging data** — this is the trigger for M3

---

## Milestone 3: View and validate submission data in the service

**Teams impacted:** `Direct Producers` → `Compliance Schemes`

**Goal:** Caseworkers can review the data inside registration and packaging data submissions without downloading CSV files. The system surfaces the data directly and highlights anomalies so caseworkers know where to focus.

**User outcome:** "I can see whether this data looks right, spot what's wrong, and raise a query — all in the service."

**Start with:** The Direct Producers team. Their submissions are simpler than compliance scheme data (individual producer, not aggregated members) — a cleaner scope to validate the patterns before tackling scheme-level complexity.

Task management (M0-M2) handles what to work on and who does it. Person checks (M1) verify people. This milestone is about checking the **data** — the registration details, packaging tonnages, and material breakdowns that caseworkers currently verify by downloading spreadsheets. It's the remaining reason they leave the service.

This is also the first step toward investigative work. Comparing data across periods, spotting anomalies, and cross-referencing sources are the same skills the Compliance, Audits, and Risk teams use at scale. The design patterns built here carry forward.

### The problem: CSV downloads

Registration and packaging data submissions currently arrive as CSV files that caseworkers download and open in spreadsheets to check manually. This is slow, error-prone, and means the service can't help them spot problems.

No API exists for this data — building one would be a major programme-level change to how producers submit data. In the short term, the service should parse the CSV files server-side and display the data in structured views, removing the need for caseworkers to download and check spreadsheets themselves.

### What caseworkers currently check

#### Registration data
- Organisation details match Companies House records
- Turnover and tonnage figures determine correct producer size classification (large vs small)
- Packaging activities declared are consistent with producer type
- Compliance scheme membership is valid and consistent
- Approved person details are complete

#### Packaging data (CSV with 15 columns)
- **Completeness** — all required materials reported, packaging class subtotals equal the material total, household/non-household split adds up
- **Classification** — organisation size matches turnover/tonnage thresholds, packaging activity codes match the producer type, material-specific requirements are complete
- **Year-on-year anomalies** — tonnage changed significantly without explanation, materials previously reported are now absent, weight dropping below thresholds
- **Cross-references** — compliance scheme membership is consistent, nation data aligns with where the company operates

### Features

#### Submission data view
When a caseworker opens a submission, they see the data inline — not a download link. For registration submissions: a structured summary of the declared details. For packaging data: an aggregated summary instead of raw CSV rows:
- Total tonnage by material (one row per material)
- Household vs. non-household split per material
- Packaging class breakdown per material
- Nation data distribution

#### Automated anomaly flags
The system runs checks on submission and presents results to the caseworker:

- **Red** — critical data inconsistency (e.g. arithmetic errors in totals, classification mismatch)
- **Amber** — significant year-on-year change or missing data that was previously reported
- **Blue** — informational (e.g. first submission, no comparison available)

Flags appear at the top of the submission detail page, before the data.

#### Period-on-period comparison
Side-by-side or delta view showing this period vs. last period:
- Absolute change and percentage change per material
- Highlighted cells where change exceeds a threshold
- Missing materials that were previously reported

#### Compliance status checks
Automated checks displayed as a summary:
- Organisation size confirmed (turnover and tonnage thresholds)
- Nation data submitted (for orgs supplying to end users)
- Approved person signed off
- Recyclability assessments present

#### Structured query reasons
When a caseworker queries based on a data anomaly, they select from predefined issue categories rather than just free text:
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

### Platform considerations

No API exists for submission data today. Building one would require changes to how producers submit data and is a significant piece of work in its own right. M3 should start with what's available now:

- **CSV parsing** — the service parses uploaded CSV files server-side and presents the data in structured views. This removes the need for caseworkers to download and open spreadsheets, even though the underlying data format hasn't changed
- **Data caching** — historical submission data cached for period-on-period comparison
- **API as a longer-term goal** — a submission data API would remove file handling entirely and enable real-time data access. This is the right direction but depends on wider programme decisions about producer-facing submission processes

### What to measure

**Productivity:**
- Time per submission review (baseline TBD)
- Submissions reviewed per caseworker per day (baseline TBD)
- External tool usage — target: zero spreadsheet downloads for data checking

**Compliance quality:**
- Anomaly detection rate — of submissions with issues that later cause compliance problems, what percentage were flagged during review?
- Query precision — do queries based on automated flags result in corrections more often than free-text queries?
- Time to catch data anomalies — from submission date to caseworker flagging

**User confidence:**
- Caseworker-reported confidence in data accuracy (baseline TBD)

### Move to Milestone 4 when

- Direct Producers caseworkers no longer download spreadsheets to check data
- Compliance scheme data checking is live or in progress
- Anomaly detection is finding real issues
- The data quality patterns (flags, comparison views, structured queries) are proven and ready to reuse
- Research with investigative teams confirms these patterns translate to their needs

---

## Milestone 4: Proactive compliance monitoring

**Teams impacted:** `Compliance` `Direct Producers` `Compliance Schemes`

**Goal:** Move from "process what arrives" to "identify what needs attention." The tool spots organisations falling behind on obligations and prompts action before deadlines pass.

**User outcome:** "I can see which organisations are at risk and take action early — I'm not waiting for problems to arrive in my queue."

This reuses the patterns from M3 (anomaly flags, comparison views, structured workflows) but applies them across reporting periods, not single submissions.

### Features

#### PRN obligation tracking
Each organisation's progress against packaging recycling targets, by material, with RAG status.

- **Green** — on track to meet obligations
- **Amber** — behind schedule, needs monitoring (3+ months before deadline, <50% acquired)
- **Red** — significantly behind, needs intervention

#### Obligation dashboard
Team leads see aggregate view: how many organisations are red/amber/green. Drill down by deadline, sector, material type.

#### Chase workflow
When an organisation enters amber or red, a "Chase PRN evidence" task appears in caseworker queues. The chase workflow supports whatever the real action is — phone call, email, letter — with tracking and automatic reminders before escalation.

#### Organisation timeline
All submissions, decisions, compliance status changes, and interactions over time — the first view that investigative teams will use directly.

#### Escalation to enforcement
Team leads can mark an org as "refer to enforcement" — creating a structured handoff record, not a full case management system.

### Platform additions

- **Scheduled jobs** — system checks obligations daily, generates chase tasks automatically, auto-escalates after failed reminders
- **Messaging** — caseworker-to-organisation communication, logged and tracked
- **Reporting** — daily/weekly/monthly compliance status summaries, exportable

### What to measure

- Are at-risk organisations identified earlier than without the tool? (Target: 4+ weeks earlier)
- Does early chasing improve compliance rates by deadline?
- What percentage of amber organisations respond to chase within 2 weeks?
- Is the RAG model accurate — do thresholds match real-world risk?
- How many referrals to enforcement originate from monitoring?

### Move to Milestone 5 when

- Compliance monitoring team is using the tool and catching at-risk orgs earlier
- The escalation handoff to enforcement is working
- The organisation timeline view has been tested with investigative teams and confirmed useful
- Research with investigative teams has produced validated designs for their specific workflows

---

## Milestone 5: Investigative capabilities

**Teams impacted:** `Data & Risk Profiling` `Audits` `Civil Sanctions & Enforcement` `Drop-offs & Free Riders`

**Goal:** Support the teams whose work is about analysing organisations, assessing risk, conducting audits, and building enforcement cases.

**User outcome:** "I can pull together everything I know about an organisation — submissions, history, external data, audit findings, risk factors — in one place."

Investigative work is fundamentally different — teams analyse organisations across multiple data sources and time periods, not individual submissions. But the design patterns from M3 and M4 (anomaly flags, comparison views, escalation workflows) carry forward.

### The teams and what they need

#### Data & Risk Profiling
Risk scoring based on multiple signals: data anomalies from submission checking (M3), compliance history, external indicators (Companies House, SIC codes, turnover), and behavioural patterns (scheme-switching, last-minute PRN purchases).

The EA uses a compliance banding system (A-F) based on cumulative breach severity. Risk scores should flow back to transactional teams — when a caseworker opens a task for a high-risk org, they see a flag.

#### Audits
- **Planning** — select organisations based on risk profile, compliance band, last audit date
- **Preparation** — auto-assemble an audit pack from existing data (registration history, submissions, previous findings, Companies House, PRN obligations)
- **Findings** — record against compliance criteria, assign severity
- **Scoring** — auto-calculate compliance score and band
- **Follow-up** — track corrective actions with deadlines

#### Civil Sanctions and Enforcement
Enforcement follows a graduated path: advice and guidance, warning letters, fixed and variable monetary penalties (up to £3M or 5% of turnover), compliance notices, stop notices, enforcement undertakings, and criminal prosecution as a last resort.

The tool needs to support:
- **Case assembly** — gather evidence from across the system
- **Penalty calculation** — breach category, organisation size, aggravating/mitigating factors
- **Procedural tracking** — notice of intent, representation period, final decision, appeal
- **Defensible audit trail** — every decision documented to court standard

#### Drop-offs and Free Riders
- **Drop-off detection** — compare current registration list against previous year to find producers who stopped registering
- **Free rider identification** — cross-reference Companies House SIC codes and HMRC turnover data against the registration list
- **Outreach tracking** — record contact attempts, responses, outcomes
- **Look-back calculations** — regulators can look back up to 10 years to recover missed obligations

### Platform additions

- **External data integrations** — HMRC turnover data, trade/import records, waste operator register, intelligence from partner regulators (SEPA, NRW, NIEA)
- **Case management** — cases that live longer than a single submission cycle, with multiple evidence items, multiple contributors, and status workflows
- **Document management** — evidence cataloguing with chain of custody for enforcement-grade records
- **Cross-team visibility** — when one team takes action on an org, other teams see it

### What to measure

- Are risk scores accurate? (<20% false positives)
- Does audit preparation time decrease with auto-generated packs?
- Are enforcement cases assembled faster with complete evidence?
- How many free riders are identified through data matching vs. tip-offs?

### Move to Milestone 6 when

- At least one investigative team is live and finding the tool useful
- Cross-team handoffs work (monitoring to enforcement, risk flagging to transactional review)
- Evidence and audit trail quality is confirmed defensible

---

## Milestone 6: Single system, full integration

**Teams impacted:** `All teams`

**Goal:** The tool is the single source of truth for all regulator teams. No grey IT, no spreadsheets, no switching between systems.

**User outcome:** "Everything about an organisation — from initial registration through to compliance monitoring, audit, and enforcement — is in one place."

### What this looks like

- **Full lifecycle visibility** — a registration approved in M0 flows into compliance checking in M3, triggers monitoring in M4, feeds audit selection in M5, and supports enforcement if needed. The full story is visible.
- **Cross-team collaboration** — an enrolment caseworker, compliance officer, auditor, and enforcement officer can all see the same organisation with role-appropriate views
- **Stakeholder reporting** — monthly compliance dashboards, annual report data, workload metrics — generated automatically, not manually compiled
- **Performance at scale** — all teams, thousands of organisations, real-time data sync, sub-second response times

### Capabilities that become possible with operational data

- **Compliance scheme performance** — "Scheme A's members comply on time; Scheme B's members repeatedly breach"
- **Sector patterns** — "This category of producer always struggles with aluminium obligations"
- **Seasonal forecasting** — "Q4 always has more breaches — adjust resource"
- **Workload modelling** — "If packaging volumes grow 10%, how many staff do we need?"

These require 12+ months of operational data. Don't build them before you have the data.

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

We have no current baselines. These will be established through research and observation during early milestones.

### Transactional work (Milestones 0-3)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| Time from sign-in to first task action | TBD | TBD |
| Time per submission review (with data checking) | TBD | TBD |
| Tasks processed per caseworker per day | TBD | TBD |
| Unallocated tasks at end of day | TBD | TBD |
| Work allocation time (team lead) | TBD | TBD |
| External tools used alongside | TBD | TBD |
| Anomaly detection rate | TBD | TBD |
| Caseworker confidence in data accuracy | TBD | TBD |

### Compliance outcomes (Milestones 4-6)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| At-risk orgs identified before breach | TBD | TBD |
| Time to escalate monitoring to enforcement | TBD | TBD |
| Compliance rate by deadline | TBD | TBD |
| Audit preparation time | TBD | TBD |
| False-positive risk alerts | TBD | TBD |

### Platform health

| Metric | Target |
|--------|--------|
| System uptime (business hours) | TBD |
| Page load time (p95) | TBD |
| Action latency (approve/reject) | TBD |
| Audit log completeness | TBD |
| Data sync lag (RPD to tool) | TBD |

---

## Key risks and research questions

| Question | Why it matters | When |
|----------|---------------|------|
| What checks do caseworkers do on downloaded registration and packaging data CSVs? | Shapes M3 data views and anomaly detection | M0-M2 |
| What's the appetite and timeline for a submission data API? | No API exists today. Building one (plus producer-facing submission changes) is a major piece of work. M3 needs to start with CSV parsing, but the long-term goal is API-driven data | M0-M2 |
| What percentage of submissions have data quality issues? | Validates whether M3 is worth building | M0-M2 |
| What does "chase" actually mean for compliance teams? | Don't build the wrong workflow | M1 |
| Do enforcement teams want a tool, or prefer manual investigation? | Could be a solution looking for a problem | M3-M4 |
| Will risk scoring be trusted by regulators? | If not, it won't be used | M4 |
| How often do regulations change? | Affects flexibility and maintenance | M0 |
| What's the appetite for building APIs with compliance schemes? | No APIs exist today. Better data exchange would improve obligation tracking accuracy, but requires building on both sides | M3-M4 |
| What evidence standard is needed for enforcement? | Affects case management design | M4 |
| What submission anomalies would trigger an investigation? | Shapes what M3 flags for investigative teams | M1-M2 |

---

## Non-negotiables

These apply at every milestone. Violating them means the service fails.

1. **Humans decide.** No automated approvals, rejections, or enforcement actions. Ever.
2. **Full audit trail.** Every action logged to a standard that holds up in court.
3. **Data consistency.** If RPD says one thing and this tool says another, regulators lose trust.
4. **Accessibility.** WCAG 2.2 AA minimum. Internal tools are not exempt.
5. **Transactional work stays fast.** Adding investigative features must not slow down submission processing.
