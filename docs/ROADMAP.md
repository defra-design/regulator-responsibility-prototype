# Caseworking tool roadmap

> A progressive delivery plan for the pEPR regulator case management service. Each milestone has a goal tied to a user outcome, research to validate, and clear criteria for moving to the next.

---

## How to read this

The service supports two fundamentally different kinds of regulatory work:

**Transactional work** — submission arrives, caseworker reviews it, approves or rejects. Queue-based, individual, minutes per task. This is what the Enrolment, Direct Producers, and Compliance Schemes teams do.

**Investigative work** — a signal is detected, an analyst gathers context from multiple sources, cross-references data, builds a picture over time, and escalates. Non-linear, collaborative, days to months per case. This is what the Compliance, Data & Risk Profiling, Audits, Civil Sanctions, and Drop-offs & Free Riders teams do.

The roadmap delivers known value for transactional teams first (shared patterns, high confidence), while running parallel research into investigative teams (less understood, higher risk). Each milestone widens scope only when research confirms the previous milestone works.

**Each milestone answers one question:**

| Milestone | Question |
|-----------|----------|
| 0 | Can caseworkers see and action their work without spreadsheets? |
| 1 | Can caseworkers make better decisions with contextual data, and can team leads coordinate work? |
| 2 | Can the tool support all transactional teams using shared patterns? |
| 3 | Can the tool support proactive compliance monitoring — not just processing what arrives? |
| 4 | Can the tool support investigative work — audits, risk profiling, enforcement? |
| 5 | Is this the single system for all regulator teams, replacing all grey IT? |

---

## Milestone 0: Replace the spreadsheet for one team

**Goal:** One team can see everything they need to do, in priority order, and complete tasks without leaving the tool.

**User outcome:** "I open one tool and know exactly what to work on next."

**Start with:** The Enrolment team. They handle approved person applications and org detail changes — a clean, bounded scope with well-understood patterns.

### What's included

| Feature | What it does | Who it's for |
|---------|-------------|-------------|
| Priority-sorted task list | Tasks ordered oldest-first with SLA countdown | Caseworker |
| Personal workqueue | "My tasks" vs "Unallocated" split | Caseworker |
| Team-filtered views | Only see work relevant to your team | Caseworker |
| Organisation view | All pending tasks for one org on a single page | Caseworker |
| Task actions | Approve (one click), reject/query (with reason) | Caseworker |
| Self-assign and unassign | Pick up or release tasks | Caseworker |
| Search | Find an organisation by name, ID, or reference | Caseworker |
| Authentication | Real sign-in with role-based access | All |
| Audit logging | Every action logged with user, timestamp, reason | Platform |

### Platform foundations

These need to be in place from day one — they're harder to retrofit:

- **Authentication and RBAC** — users see only data for their assigned team
- **Audit trail** — every approve, reject, assign, reassign logged with who, when, why
- **Data sync** — how RPD submission data flows into this tool (event-driven or polling)
- **Session security** — CSRF, timeout, secure data handling

### What's deliberately not included yet

- Team lead management view (allocation is self-serve only at this stage)
- External data validation (Companies House, PRN status)
- Notifications
- Any features for investigative teams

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
Automatically cross-reference submitted persons against the Companies House officer register during review.

- **Verified** (green) — person is a current officer with matching role
- **Partial match** (amber) — name matches, role differs — show comparison
- **No match** (red) — person not found — show full officer list
- **Company status** — flag dissolved/inactive companies in the org summary

The regulator always makes the final decision. Validation supports, never replaces.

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

### Move to Milestone 2 when

- Caseworkers report they have sufficient context to decide without switching tools
- Team leads are actively using allocation features
- Companies House validation is demonstrably useful (not just confirming what caseworkers already knew)
- Investigative team research has produced validated design concepts for at least compliance monitoring

---

## Milestone 2: Scale to all transactional teams

**Goal:** The shared patterns that work for one team now work for all three transactional teams — Enrolment, Direct Producers, and Compliance Schemes.

**User outcome:** "My team uses the same tool as the other teams. It's configured for our submission types, but the patterns are familiar."

### What changes

The core patterns (dashboard, org view, task actions, allocation) are the same. What differs per team:

| Aspect | What varies |
|--------|------------|
| **Submission types** | Enrolment: approved persons, org details. Direct Producers & Schemes: registrations, packaging data |
| **SLA thresholds** | Different submission types may have different review deadlines — not a flat 28 days for everything |
| **Validation rules** | Different data checks per submission type (e.g. packaging data has tonnage validation, registrations have Companies House checks) |
| **Team size and cap** | Auto-distribute caps may differ by team capacity |

### New features

#### Configurable SLAs
SLA thresholds set per submission type. Registration reviews might have a 28-day window; packaging data might align to reporting deadlines.

#### Batch actions
Select multiple tasks, approve or reject in one action. Particularly useful for packaging data reviews where a caseworker processes 20+ similar submissions.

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
- Document the audit workflow: desktop audit vs. site visit vs. unannounced inspection — what are the steps?
- Map the handoff from "compliance monitoring identifies a problem" to "enforcement team investigates"

### Move to Milestone 3 when

- All three transactional teams are live and off spreadsheets
- Shared patterns are proven to work across different submission types
- Compliance monitoring design is validated and ready to build

---

## Milestone 3: Proactive compliance monitoring

**Goal:** Move from "process what arrives" to "identify what needs attention." The tool spots organisations falling behind on obligations and prompts caseworkers to act before deadlines pass.

**User outcome:** "I can see which organisations are at risk and take action early — I'm not waiting for problems to arrive in my queue."

This is the first step from transactional work toward investigative work. Compliance monitoring is the bridge — it uses data the transactional teams already process (packaging data, registrations) but adds a **longitudinal view** (tracking organisations over time, not just individual submissions).

### Features

#### PRN obligation tracking
Each organisation's progress against packaging recycling targets, by material, with RAG status.

- **Green** — on track to meet obligations
- **Amber** — behind schedule, needs monitoring (3+ months before deadline, <50% acquired)
- **Red** — significantly behind, needs intervention

#### Obligation dashboard
Team leads see aggregate view: how many organisations are red/amber/green. Drill down by deadline, sector, material type.

#### Chase workflow
When an organisation enters amber or red, a "Chase PRN evidence" task appears in caseworker queues.

The chase workflow needs to support whatever the real action is — phone call, email, letter. Track: message sent, date acknowledged, follow-up flag if no response within a set period. Support automatic reminders before escalation.

#### Organisation timeline
A longitudinal view of the organisation: all submissions, decisions, compliance status changes, and interactions over time. This is the first step toward the "build a picture" view that investigative teams need.

#### Escalation to enforcement
When compliance monitoring identifies a serious problem, the team lead can mark an org as "refer to enforcement." This creates a handoff record visible to the enforcement team — not a full case management system, just a structured way to pass the problem along.

### Platform additions

- **Scheduled jobs** — system checks obligations daily, generates chase tasks automatically, auto-escalates after failed reminders
- **Messaging** — caseworker-to-organisation communication, logged and tracked
- **Reporting** — daily/weekly/monthly compliance status summaries, exportable

### What to measure

- Are at-risk organisations identified earlier than without the tool? (Target: 4+ weeks earlier)
- Does early chasing improve compliance rates by deadline?
- What percentage of amber organisations respond to chase within 2 weeks?
- Is the RAG model accurate — do thresholds match real-world risk?
- How many referrals to enforcement originate from monitoring? (new signal vs. existing)

### Open questions to resolve

- Are PRN obligations tracked per-organisation or per-compliance-scheme (where schemes report on behalf of members)?
- What does the Compliance team's quarterly desktop monitoring of compliance schemes look like? Can this tool support it?
- How does waste disposal fee tracking interact with PRN obligation monitoring?

### Move to Milestone 4 when

- Compliance monitoring team is using the tool and catching at-risk orgs earlier
- The escalation handoff to enforcement is working (even if enforcement's own tools aren't built yet)
- The organisation timeline view has been tested with investigative teams and they confirm it's useful for their work

---

## Milestone 4: Investigative capabilities

**Goal:** Support the teams whose work isn't about processing submissions — it's about analysing organisations, assessing risk, conducting audits, and building enforcement cases.

**User outcome:** "I can pull together everything I know about an organisation — submissions, history, external data, audit findings, risk factors — in one place."

This is a fundamentally different kind of work from Milestones 0-3. Transactional work is: item arrives > review > decide > next item. Investigative work is: signal detected > gather context > cross-reference > analyse > discuss > recommend > escalate or close > follow up.

The UI patterns are different too. Transactional work suits task lists, detail pages, and approve/reject buttons. Investigative work needs comparison views, timeline views, linked entity maps, and case workspaces where multiple data sources sit side-by-side.

### The teams and what they need

#### Data & Risk Profiling
Risk scoring for organisations based on multiple signals:

- Data anomalies (tonnage shifts year-on-year without explanation)
- Compliance history (previous breaches, audit findings, enforcement actions)
- External indicators (Companies House status, SIC codes, turnover near thresholds)
- Behavioural patterns (frequent scheme-switching, PRN purchases concentrated in December)

The EA already uses a compliance banding system (A-F) based on cumulative points from breach severity. The tool should support a similar model, adapted for pEPR.

Risk scores should flow back to transactional teams: when a caseworker opens a task for a high-risk org, they see a flag saying "this organisation is flagged — review carefully."

#### Audits
Support the audit lifecycle — the EA conducted 430 audits in 2024, up 25% from the previous year:

- **Audit planning** — select organisations for audit based on risk profile, compliance band, last audit date, or intelligence
- **Preparation** — auto-assemble an audit pack: registration history, submission data, previous findings, Companies House status, PRN obligations, comparison data for similar-sized organisations
- **Findings capture** — record findings against compliance criteria (the EA uses 28 sub-criteria across 8 areas), assign severity (Category 1-4)
- **Scoring** — auto-calculate compliance score and band from findings
- **Follow-up** — track required corrective actions with deadlines

#### Civil Sanctions and Enforcement
The escalation path from lightest to heaviest enforcement action:

1. Advice and guidance
2. Warning letter (stays on record)
3. Fixed monetary penalty (currently £1,000 per violation)
4. Variable monetary penalty (up to £3 million or 5% of turnover)
5. Compliance notice (requires corrective action)
6. Restoration notice (mandates environmental repair)
7. Stop notice (immediate cessation)
8. Enforcement undertaking (voluntary remediation offer)
9. Criminal prosecution (last resort, requires CPS test)

The tool needs to support:
- **Case assembly** — gather evidence from across the system (audit findings, monitoring history, submission anomalies, correspondence)
- **Penalty calculation** — three-step methodology: breach category, organisation size, aggravating/mitigating factors
- **Procedural tracking** — notice of intent, representation period, final decision, appeal
- **Defensible audit trail** — every decision documented to a standard that holds up in court

#### Drop-offs and Free Riders
Identifying organisations that should be registered but aren't (free riders) or were registered but stopped (drop-offs):

- **Drop-off detection** — compare current registration list against previous year. After the April 2024 deadline, 977 businesses initially failed to re-register
- **Free rider identification** — cross-reference Companies House SIC codes and HMRC turnover data against the registration list
- **Outreach tracking** — record contact attempts, responses, and outcomes
- **Look-back calculations** — regulators can look back up to 10 years to recover missed obligations

### Platform additions

- **External data integrations** — HMRC turnover data, trade/import records, waste operator register, intelligence from partner regulators (SEPA, NRW, NIEA)
- **Case management** — cases that live longer than a single submission cycle, with multiple evidence items, multiple contributors, and status workflows (Open > Investigating > Evidence Gathering > Recommendation > Decision > Closed)
- **Document management** — evidence cataloguing with chain of custody for enforcement-grade records
- **Cross-team visibility** — when the Enrolment team approves a new approved person for Org A, the Compliance team sees "this org has a new approved person as of [date]"

### What to measure

- Are risk scores accurate? What percentage of flagged organisations actually have compliance issues? (Target: <20% false positives)
- Does audit preparation time decrease? (auditors currently assemble packs manually)
- Are enforcement cases assembled faster? Is the evidence more complete?
- How many free riders are identified through data matching vs. tips?

### Move to Milestone 5 when

- At least one investigative team is live and finding the tool useful
- Cross-team handoffs work (monitoring > enforcement, risk flagging > transactional review)
- Evidence and audit trail quality is confirmed defensible

---

## Milestone 5: Single system, full integration

**Goal:** The tool is the single source of truth for all regulator teams. No grey IT, no spreadsheets, no switching between systems.

**User outcome:** "Everything about an organisation — from initial registration through to compliance monitoring, audit, and enforcement — is in one place."

### What this looks like

- **Full lifecycle visibility** — a registration approved in Milestone 0 flows into compliance monitoring in Milestone 3, triggers an audit in Milestone 4, and escalates to enforcement if needed. The full story is visible.
- **Cross-team collaboration** — an enrolment caseworker, a compliance officer, an auditor, and an enforcement officer can all see the same organisation, with role-appropriate views of the data
- **Stakeholder reporting** — monthly compliance dashboards, annual report data, workload metrics — generated automatically, not manually compiled
- **Performance at scale** — all regulator teams, thousands of organisations, real-time data sync, sub-second response times

### Capabilities that become possible

- **Compliance scheme performance comparison** — "Scheme A's members comply on time; Scheme B's members repeatedly breach"
- **Sector-level patterns** — "This category of producer always struggles with aluminium obligations"
- **Seasonal forecasting** — "Q4 always has more breaches — do we need more resource?"
- **Workload modelling** — "If packaging volumes grow 10%, how many staff do we need?"

These require 12+ months of operational data before they're meaningful. Don't build them before you have the data.

---

## Principles

1. **Deliver known value first, explore unknowns in parallel.** Transactional teams have clear, reusable patterns — build for them first. Investigative teams have complex, less understood needs — research them thoroughly before committing to build.

2. **Measure outcomes, not throughput.** "Tasks processed per hour" is not success. Success is: do caseworkers make better decisions? Do organisations comply? Are enforcement cases stronger?

3. **Support decisions, don't make them.** The tool provides context — Companies House data, PRN status, risk scores, submission history. The regulator decides. No automated approvals, no automated enforcement.

4. **Two work modes need two design approaches.** Transactional work suits task lists and approve/reject buttons. Investigative work needs comparison views, timelines, and case workspaces. Don't force investigative work into a transactional UI.

5. **Every action is auditable.** If you can't explain who made a decision, when, and why, you can't defend it in court. This isn't optional — it's a legal requirement for enforcement actions.

6. **Start with one team, widen with evidence.** Each milestone adds teams only when research confirms the tool meets their needs. Scaling without validation creates complexity without value.

---

## Success metrics

### Transactional work (Milestones 0-2)

| Metric | Current baseline | Target |
|--------|-----------------|--------|
| Time from sign-in to first task action | ~10 min (spreadsheet + RPD) | < 2 min |
| Time per submission review | ~8 min | < 4 min |
| Tasks processed per caseworker per day | ~12 | ~18 |
| Unallocated tasks at end of day | ~15% of daily volume | < 5% |
| Work allocation time (team lead) | ~60 min | < 15 min |
| External tools used alongside | 3-4 (spreadsheet, CH, email, RPD) | 0 |

### Compliance outcomes (Milestones 3-5)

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

| Question | Why it matters | When to answer |
|----------|---------------|----------------|
| What does "chase" actually mean for compliance teams? | Don't build the wrong workflow | M0 research |
| Do enforcement teams want a tool, or prefer manual investigation? | Could be a solution looking for a problem | M1 research |
| Will risk scoring be trusted by regulators? | If not, it's dead in production | M2 research |
| How often do regulations change? | Affects flexibility and maintenance cost | M0 research |
| Can we integrate with compliance scheme APIs for PRN data? | Affects data accuracy for obligation tracking | M1 research |
| What evidence standard is needed for enforcement? | Balance of probabilities vs. beyond reasonable doubt — affects case management design | M3 research |
| How do free rider identification processes work across devolved regulators? | SEPA, NRW, NIEA may have different approaches | M3 research |

---

## Non-negotiables

These apply at every milestone. Violating them means the service fails.

1. **Humans decide.** No automated approvals, rejections, or enforcement actions. Ever.
2. **Full audit trail.** Every action logged to a standard that holds up in court.
3. **Data consistency.** If RPD says one thing and this tool says another, regulators lose trust.
4. **Accessibility.** WCAG 2.2 AA minimum. Internal tools are not exempt.
5. **Category A stays fast.** Adding investigative features must not slow down submission processing.
