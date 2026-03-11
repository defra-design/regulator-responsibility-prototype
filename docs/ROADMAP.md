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
| 0 | Can caseworkers see and action their work without spreadsheets? |
| 1 | Can caseworkers make better decisions with contextual data, and can team leads coordinate work? |
| 2 | Can caseworkers check submission data for compliance without downloading spreadsheets? |
| 3 | Can the shared patterns work for all transactional teams? |
| 4 | Can the tool support proactive compliance monitoring — not just processing what arrives? |
| 5 | Can the tool support investigative work — audits, risk profiling, enforcement? |
| 6 | Is this the single system for all regulator teams, replacing all grey IT? |

---

## Milestone 0: Replace the spreadsheet for one team

**Goal:** One team can see everything they need to do, in priority order, and complete tasks without leaving the tool.

**User outcome:** "I open one tool and know exactly what to work on next."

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

- Team lead management view (allocation is self-serve only)
- External data validation (Companies House, PRN status)
- Compliance checking of submission data content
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
- Platform foundations (auth, audit trail, data sync) are stable
- Investigative team research has produced initial journey maps and capability needs

---

## Milestone 1: Decision support and team coordination

**Goal:** Caseworkers make faster, more confident decisions with contextual data. Team leads can see and balance workload.

**User outcome (caseworker):** "I have the information I need to decide — without switching to Companies House or asking my team lead."

**User outcome (team lead):** "I know who's doing what, and I can balance work before anyone gets stuck."

### Decision support features

#### Companies House validation
Cross-reference submitted persons against the Companies House officer register during review. The regulator always decides — validation supports, never replaces.

- **Verified** (green) — person is a current officer with matching role
- **Partial match** (amber) — name matches, role differs
- **No match** (red) — person not found, show officer list
- **Company status** — flag dissolved/inactive companies

#### Case notes
Caseworkers record notes against an organisation. Notes persist, show author and timestamp, and are visible to other caseworkers who pick up work on the same org.

#### Submission history
Show previous submissions alongside current pending tasks. Surface patterns: "This org resubmitted 3 times after rejection" or "No submissions for 6 months, then 5 in a week."

### Team lead features

#### Management overview
Workload across the team — tasks per person, unallocated count, SLA status breakdown.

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

- Time-per-decision compared to Milestone 0
- Caseworker-reported confidence in decisions
- Team lead time to distribute a day's incoming work
- Unallocated tasks remaining at end of day

### Research to run alongside

**Deepening investigative team understanding:**
- Test early concepts with compliance monitoring team: "What if you could see all of an org's PRN obligations in one place?"
- Map the audit preparation process: what data does an auditor assemble before a desktop review?
- Understand the enforcement decision framework: 9 public interest factors, evidence standards, escalation thresholds
- Identify which external data sources are essential vs. nice-to-have for each investigative team

**Preparing for Milestone 2:**
- What specific checks do caseworkers perform when they download packaging data spreadsheets?
- What anomalies do they look for? How long does it take?
- What percentage of submissions have data quality issues?
- Ask investigative teams: "What submission data anomalies would trigger your investigation?" — this shapes what gets flagged in M2

### Move to Milestone 2 when

- Caseworkers report they have sufficient context to decide without switching tools
- Team leads are actively using allocation features
- Companies House validation is demonstrably useful
- Investigative team research has produced validated design concepts for at least compliance monitoring
- **Caseworkers report they still download spreadsheets to check data quality** — this is the trigger for M2

---

## Milestone 2: Compliance checking of submission data

**Goal:** Caseworkers can review the data inside submissions — registration details, packaging tonnages, material breakdowns — without downloading spreadsheets. The system highlights anomalies so caseworkers know where to focus.

**User outcome:** "I can see whether this data looks right, spot what's wrong, and raise a query — all in the service."

Task management (M0) and compliance checking are connected but different. Task management is about knowing what to work on. Compliance checking is about whether the data in a submission is correct, complete, and plausible. Caseworkers currently do this in spreadsheets — it's the remaining reason they leave the service.

This is also the first step toward investigative work. Comparing data across periods, spotting anomalies, and cross-referencing sources are the same skills the Compliance, Audits, and Risk teams use at scale. The design patterns built here carry forward.

### What caseworkers currently check in spreadsheets

Packaging data submissions are CSV files with 15 columns. Caseworkers download these and manually check for:

- **Completeness** — all required materials reported, packaging class subtotals equal the material total, household/non-household split adds up
- **Classification** — organisation size matches turnover/tonnage thresholds, packaging activity codes match the producer type, material-specific requirements are complete
- **Year-on-year anomalies** — tonnage changed significantly without explanation, materials previously reported are now absent, weight dropping below thresholds
- **Cross-references** — Companies House details match, compliance scheme membership is consistent, nation data aligns with where the company operates

### Features

#### Data summary view
When a caseworker opens a packaging data submission, they see an aggregated summary instead of raw CSV data:
- Total tonnage by material (one row per material)
- Household vs. non-household split per material
- Packaging class breakdown per material
- Nation data distribution

#### Automated anomaly flags
The system runs checks on submission and presents results to the caseworker:

- **Red** — critical data inconsistency (e.g. arithmetic errors in totals)
- **Amber** — significant year-on-year change or missing data that was previously reported
- **Blue** — informational (e.g. first submission, no comparison available)

Flags appear at the top of the submission detail page, before the data tables.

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

#### Compliance scheme member drill-down
For compliance scheme submissions (which aggregate many producers):
- See aggregate totals
- Drill into individual member producer data
- Spot outlier producers within the scheme
- Compare individual producer data against the scheme's declared member list

### What to measure

**Productivity:**
- Time per submission review — baseline (spreadsheet): ~8 min, target (in-service): <4 min
- Submissions reviewed per caseworker per day — baseline: ~12, target: ~18
- External tool usage — target: zero spreadsheet downloads for data checking

**Compliance quality:**
- Anomaly detection rate — of submissions with issues that later cause compliance problems, what percentage were flagged during review?
- Query precision — do queries based on automated flags result in corrections more often than free-text queries?
- Time to catch data anomalies — from submission date to caseworker flagging

**User confidence:**
- Caseworker-reported confidence in data accuracy: baseline ~60% (eyeballing spreadsheets), target >85%
- Adoption: >95% of caseworkers using in-service review within 4 weeks

### Move to Milestone 3 when

- Caseworkers no longer download spreadsheets to check data (100% in-service review)
- Anomaly detection is finding real issues (>70% of flagged orgs have actual problems)
- The data quality patterns (flags, comparison views, structured queries) are proven and ready to reuse
- Research with investigative teams confirms these patterns translate to their needs

---

## Milestone 3: Scale to all transactional teams

**Goal:** The shared patterns that work for one team now work for all three transactional teams — Enrolment, Direct Producers, and Compliance Schemes.

**User outcome:** "My team uses the same tool as the other teams. It's configured for our submission types, but the patterns are familiar."

### What changes

The core patterns (dashboard, org view, task actions, allocation, compliance checking) are the same. What differs per team:

| Aspect | What varies |
|--------|------------|
| **Submission types** | Enrolment: approved persons, org details. Direct Producers and Schemes: registrations, packaging data |
| **SLA thresholds** | Different submission types may have different review deadlines — not a flat 28 days for everything |
| **Validation rules** | Different data checks per submission type |
| **Data volume** | Compliance scheme submissions aggregate many producers — larger datasets, more complex checking |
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
- Are all three transactional teams off spreadsheets entirely?

### Research to run alongside

**Preparing for investigative work:**
- Validate compliance monitoring design with the Compliance team (show wireframes, test assumptions)
- Prototype a risk dashboard concept with the Data & Risk Profiling team
- Document the audit workflow: desktop audit vs. site visit vs. unannounced inspection
- Map the handoff from "compliance monitoring identifies a problem" to "enforcement team investigates"

### Move to Milestone 4 when

- All three transactional teams are live and off spreadsheets
- Shared patterns are proven to work across different submission types
- Compliance monitoring design is validated and ready to build

---

## Milestone 4: Proactive compliance monitoring

**Goal:** Move from "process what arrives" to "identify what needs attention." The tool spots organisations falling behind on obligations and prompts action before deadlines pass.

**User outcome:** "I can see which organisations are at risk and take action early — I'm not waiting for problems to arrive in my queue."

This reuses the patterns from M2 (anomaly flags, comparison views, structured workflows) but applies them across reporting periods, not single submissions.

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

**Goal:** Support the teams whose work is about analysing organisations, assessing risk, conducting audits, and building enforcement cases.

**User outcome:** "I can pull together everything I know about an organisation — submissions, history, external data, audit findings, risk factors — in one place."

Investigative work is fundamentally different — teams analyse organisations across multiple data sources and time periods, not individual submissions. But the design patterns from M2 and M4 (anomaly flags, comparison views, escalation workflows) carry forward.

### The teams and what they need

#### Data & Risk Profiling
Risk scoring based on multiple signals: data anomalies from submission checking (M2), compliance history, external indicators (Companies House, SIC codes, turnover), and behavioural patterns (scheme-switching, last-minute PRN purchases).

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

**Goal:** The tool is the single source of truth for all regulator teams. No grey IT, no spreadsheets, no switching between systems.

**User outcome:** "Everything about an organisation — from initial registration through to compliance monitoring, audit, and enforcement — is in one place."

### What this looks like

- **Full lifecycle visibility** — a registration approved in M0 flows into compliance checking in M2, triggers monitoring in M4, feeds audit selection in M5, and supports enforcement if needed. The full story is visible.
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
4. **Two work modes need different design approaches.** Build the bridge patterns (M2) that connect them.
5. **Every action is auditable.** Enforcement decisions must hold up in court.
6. **Start with one team, widen with evidence.** Don't scale without validation.

---

## Success metrics

### Transactional work (Milestones 0-3)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| Time from sign-in to first task action | ~10 min (spreadsheet + RPD) | < 2 min |
| Time per submission review (with data checking) | ~8 min | < 4 min |
| Tasks processed per caseworker per day | ~12 | ~18 |
| Unallocated tasks at end of day | ~15% of daily volume | < 5% |
| Work allocation time (team lead) | ~60 min | < 15 min |
| External tools used alongside | 3-4 (spreadsheet, CH, email, RPD) | 0 |
| Anomaly detection rate | Unknown (no formal tracking) | > 70% of real issues caught |
| Caseworker confidence in data accuracy | ~60% | > 85% |

### Compliance outcomes (Milestones 4-6)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| At-risk orgs identified before breach | ~30% | > 70% |
| Time to escalate monitoring to enforcement | ~10 days | < 2 days |
| Compliance rate by deadline | ~85% | > 92% |
| Audit preparation time | Manual pack assembly | Auto-generated |
| False-positive risk alerts | Unknown | < 20% |

### Platform health

| Metric | Target |
|--------|--------|
| System uptime (business hours) | 99.5% |
| Page load time (p95) | < 2 seconds |
| Action latency (approve/reject) | < 500ms |
| Audit log completeness | 100% |
| Data sync lag (RPD to tool) | < 5 minutes |

---

## Key risks and research questions

| Question | Why it matters | When |
|----------|---------------|------|
| What checks do caseworkers do on downloaded spreadsheets? | Shapes M2 anomaly detection | M0-M1 |
| What percentage of submissions have data quality issues? | Validates whether M2 is worth building | M0-M1 |
| What does "chase" actually mean for compliance teams? | Don't build the wrong workflow | M1 |
| Do enforcement teams want a tool, or prefer manual investigation? | Could be a solution looking for a problem | M2-M3 |
| Will risk scoring be trusted by regulators? | If not, it won't be used | M3 |
| How often do regulations change? | Affects flexibility and maintenance | M0 |
| Can we integrate with compliance scheme APIs? | Affects data accuracy for obligation tracking | M2 |
| What evidence standard is needed for enforcement? | Affects case management design | M4 |
| What submission anomalies would trigger an investigation? | Shapes what M2 flags for investigative teams | M1 |

---

## Non-negotiables

These apply at every milestone. Violating them means the service fails.

1. **Humans decide.** No automated approvals, rejections, or enforcement actions. Ever.
2. **Full audit trail.** Every action logged to a standard that holds up in court.
3. **Data consistency.** If RPD says one thing and this tool says another, regulators lose trust.
4. **Accessibility.** WCAG 2.2 AA minimum. Internal tools are not exempt.
5. **Transactional work stays fast.** Adding investigative features must not slow down submission processing.
