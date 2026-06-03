# Research questions

This document extracts every research question from the [caseworking tool roadmap](/docs/caseworking/overview/CW_ROADMAP), adds missing activities identified in review, and organises them into a structured plan that a user research lead can use to plan their work.

Research runs alongside delivery, not after it. Each milestone has questions that must be answered before, during, or immediately after that milestone's features are built. Some questions are critical blockers — without an answer, the team risks building the wrong thing. Others improve design quality but do not block progress. The priority column makes this distinction explicit.

Questions are grouped by milestone. Where a question spans multiple milestones, it appears in the milestone where it should start, with a note about when the answer is needed.

---

## Baselining activities (M0)

These activities are missing from the current roadmap. Without baselines, the team cannot measure whether the tool improves anything. Run these before or during early M0 delivery.

| # | Activity | Method | Participants | What it establishes | Priority |
|---|----------|--------|-------------|-------------------|----------|
| B-01 | Time a caseworker through their current allocation workflow — from opening the spreadsheet to starting their first task | Observation and timing | 5 caseworkers from the Enrolment team (mix of EA and NIEA) | Baseline for "time from sign-in to first task action" metric | Critical |
| B-02 | Count how many tools and systems caseworkers open per session | Observation and screen recording | Same 5 caseworkers | Baseline for "external tools used alongside" metric. Also reveals dependencies the new tool must account for | Critical |
| B-03 | Measure how long a manual person check takes (Companies House lookup, cross-referencing, recording the result) | Observation and timing | 3 Enrolment caseworkers who do person checks regularly | Baseline for M1 automation. If it takes 2 minutes, automation saves less than if it takes 20 | Critical |
| B-04 | Count daily task volume per caseworker — how many tasks arrive, how many are actioned, how many roll over | Observation and log review | 5 caseworkers over 5 working days | Baseline for "tasks processed per caseworker per day" metric. Also reveals whether current volume is manageable or overwhelming | Critical |
| B-05 | Document what spreadsheet capabilities caseworkers rely on — sorting, filtering, custom formulas, personal columns, conditional formatting, cross-sheet lookups | Structured interview with spreadsheet walkthrough | 5 caseworkers (mix of roles and teams, both EA and NIEA) | Shapes what the tool must replicate. Identifies capabilities that are hard to replace in a web interface | High |
| B-06 | Shadow 2-3 NIEA caseworkers through a full working session. Understand the personal producer ownership model — how they track "their" producers, what their personal spreadsheet looks like, how they decide what to work on next | Observation and contextual interview | 2-3 NIEA caseworkers | Tests whether EA's task queue patterns work for NIEA's workflow. If NIEA caseworkers do not use a queue model, the core M0 design may need a different mode | Critical |

---

## Milestone 0 — Replace the allocation spreadsheet

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M0-01 | Is the priority order useful, or do caseworkers need to sort differently? | Usability testing with prototype | 5 Enrolment caseworkers (EA and NIEA) | Task list design — whether to allow custom sorting or enforce priority order | High |
| M0-02 | What information is missing when making an approve or reject decision? | Contextual interview during task processing | 5 Enrolment caseworkers | What data needs to appear on the task detail page. Prevents caseworkers needing to leave the tool | High |
| M0-03 | What happens after approving something — does the tool need to support the next step? | Observation and follow-up interview | 5 Enrolment caseworkers | Whether the tool needs post-decision workflows or just records the outcome | Medium |
| M0-04 | How does NIEA's caseworker-ownership model work in practice, and can a team-based task queue support it? | Observation and co-design session | 2-3 NIEA caseworkers | Whether the M0 design needs a "my producers" persistent workspace alongside the task queue. Affects core architecture | Critical |
| M0-05 | How often do regulations change, and how does that affect the tool? | Interview | 2 policy leads, 1 senior caseworker | Flexibility requirements — hardcoded rules versus configurable parameters | Medium |
| M0-06 | What would make caseworkers keep using spreadsheets alongside the new tool? What spreadsheet capabilities are they reluctant to lose? | Structured interview | 5 caseworkers (mix of Enrolment, Direct Producers, Schemes) | Adoption barriers. If the answer is "I can't sort by my own criteria" or "I need my personal columns," those are design requirements, not resistance to change | High |
| M0-07 | Do enforcement teams want a tool, or do they prefer manual investigation with better data access? | Interview | 3-4 enforcement and civil sanctions staff | Whether M5b should build case management or focus on data surfacing. Currently tagged M3-M4 in the roadmap, but this question shapes the entire investigative stream and should be asked early | Critical |
| M0-08 | What are the key-person dependencies in grey IT maintenance? Which tools would break if specific people left? | Interview | 2-3 IT cross-team support staff, 2 team leads | Urgency and sequencing of replacing specific grey IT. Also identifies risk if the team disrupts workflows before the replacement is ready | High |
| M0-09 | What do producers experience when a caseworker raises a query? How long is the round-trip? What percentage of queries are caused by confusing guidance rather than genuine non-compliance? | Interview and process mapping | 3-4 caseworkers who raise queries, review of query logs if available | Whether query workflows need to account for guidance failures, not just producer errors. If most queries stem from unclear guidance, the tool should surface guidance alongside the query | Medium |
| M0-10 | What data sharing agreements are needed for external integrations with HMRC, SEPA, NRW, and NIEA? What is the likely timeline and are there legislative barriers? | Stakeholder interview and desk research | Data governance leads, legal team, 1-2 contacts at partner organisations | M5a and M5b capabilities depend on these agreements. They take months (sometimes years) to negotiate and may require legislation. Starting the scoping now gives lead time | Critical |

---

## Milestone 1 — Automated person checks, submission history, resource planning

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M1-01 | How often do caseworkers currently cross-reference Companies House? How long does each check take? | Observation and timing (uses B-03 baseline) | 3 Enrolment caseworkers | Validates the value of automation. If checks are infrequent, automation may not be the highest priority | High |
| M1-02 | What does "chase" actually mean for compliance teams? What triggers it, what channels are used, and what is recorded? | Contextual interview and process mapping | 3-4 compliance caseworkers, 1 team lead | Whether the tool needs structured chase workflows or just contact logging. Prevents building the wrong interaction model | High |
| M1-03 | What submission data anomalies would trigger an investigation by the compliance or risk teams? | Workshop with examples | 3-4 compliance and risk profiling staff | Shapes what M3 flags as anomalies. Without this, automated flags may miss what matters and surface what does not | High |
| M1-04 | What proportion of compliance interactions happen by phone or letter, and how do caseworkers currently record those outcomes? | Interview and observation | 5 caseworkers across Enrolment and Direct Producers | Whether the tool needs call and correspondence logging, or can assume digital contact | High |
| M1-05 | Sit with a Schemes caseworker and observe them working across RPD and template-based data channels. What proportion of their work comes through each channel? Is the non-RPD channel critical or supplementary? | Ethnographic observation (half-day shadow) | 2-3 Schemes team caseworkers | Whether M2 scope for the Schemes team must include template-based data, or can defer it. The proportion question alone does not tell you whether the non-RPD channel is critical — you need to see how it fits into the workflow | High |
| M1-06 | What are the differences in submission types across Direct Producers and Compliance Schemes teams? | Structured interview with submission walkthrough | 2 caseworkers from each team | Configuration needed for M2 scaling — submission type filtering, SLA thresholds, team-specific views | High |
| M1-07 | Do the SLA thresholds need to vary by submission type? | Interview with team leads | 3 team leads (one per transactional team) | Whether M2 needs configurable SLAs or a flat threshold works | Medium |
| M1-08 | What team-specific configuration is needed beyond submission type filtering? | Interview | 3 team leads, 2-3 caseworkers per team | Scope of M2 configuration work | Medium |
| M1-09 | What fee calculation and scheme member tracking does the Schemes team currently manage in spreadsheets? What are the scheme-specific overrides that break the RPD calculator? | Spreadsheet walkthrough and interview | 2-3 Schemes caseworkers, 1 team lead | Scope and complexity of M2 payment and fee features. May reveal that fee calculation is a standalone problem, not just a display issue | High |
| M1-10 | How does NIEA's caseworker-ownership model affect adoption of team-based features? What design adjustments are needed for the personal workspace model? | Usability testing with M0-M1 prototype | 2-3 NIEA caseworkers | Whether M1 features (resource planning, allocation tools) work for NIEA or need a different approach | High |
| M1-11 | Do auditors need field access during site visits? What would they reference or record on a mobile device? | Interview | 3-4 auditors | Whether M5b needs a mobile-optimised view or whether auditors can prepare and record findings back at their desk | Medium |
| M1-12 | What specific checks do caseworkers perform when they download registration and packaging data CSVs? | Observation with think-aloud | 3-4 caseworkers (Direct Producers and Schemes) | Directly shapes M3 data views — what to show, what to highlight, what to hide | High |
| M1-13 | What anomalies do caseworkers look for in downloaded data? How long does it take per submission type? | Observation and timing | Same caseworkers as M1-12 | Shapes M3 anomaly detection rules. The time measurement gives a baseline for M3 improvement | High |
| M1-14 | What percentage of submissions have data quality issues? | Log analysis and caseworker interview | 3-4 caseworkers, query log review | Validates whether M3 is worth building. If fewer than 5% of submissions have issues, the effort may not justify the investment | High |

---

## Milestone 1-2 — Preparing for scale and investigative streams

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M1-2-01 | The Direct Registrants team is growing from 40 to 120 people. What digital skills do new recruits have? What onboarding support will they need for a new tool? | Interview and skills assessment | 5-8 new recruits (when available), 2 team leads, 1 training lead | Onboarding design, training materials, and whether the tool needs guided walkthroughs or can rely on peer learning | Medium |
| M1-2-02 | No API exists for submission data today — caseworkers download CSVs. What is the appetite and timeline for building one? What can the service achieve with CSV parsing in the meantime? | Stakeholder interview | Technical leads, RPD product team | Whether M3 should plan for API access or commit to CSV parsing. Affects architecture | High |
| M1-2-03 | How does the Compliance Schemes team handle data received through separate templates (outside RPD)? | Ethnographic observation (follows M1-05) | 2-3 Schemes caseworkers | Whether M2 needs to ingest both RPD and template data, or can explicitly defer template-based data | High |
| M1-2-04 | How does EA's work with the Regulator's Allocation Model (RAM) affect data checking? What cross-checks do caseworkers perform against it? | Observation and interview | 2-3 EA caseworkers who use RAM | Whether M3 anomaly detection needs RAM integration or just needs to flag discrepancies for manual RAM checks | High |

---

## Milestone 2 — Scale to all transactional teams

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M2-01 | Can a second and third team adopt the tool without significant rework? | Usability testing during rollout | 5 caseworkers per team (Direct Producers and Schemes) | Whether the patterns genuinely scale or need team-specific redesign | Critical |
| M2-02 | Do team-specific SLAs better reflect actual deadlines? | Interview and observation after rollout | 3 team leads | Whether configurable SLAs are working or need adjustment | Medium |
| M2-03 | Does batch processing reduce time-per-task for high-volume submission types? | Observation and timing | 3-4 caseworkers processing batch actions | Whether batch actions deliver the expected efficiency gain | Medium |
| M2-04 | Shadow Direct Producers caseworkers checking packaging data CSVs — what do they actually look at? | Observation with think-aloud | 3-4 Direct Producers caseworkers | Directly shapes M3 submission data views for this team | High |
| M2-05 | How long does a typical data check take per submission type? | Observation and timing | 3-4 caseworkers across teams | Baseline for M3 improvement measurement | High |
| M2-06 | What analytical data access do EA's risk and compliance teams need beyond dashboards? | Interview and workflow observation | 2-3 Data and Risk Profiling analysts, 1 IT cross-team support | Whether M4 needs structured export or API access alongside dashboards. Dashboard-only access will not replace R scripts and raw data dumps | High |

---

## Milestone 2-3 — Deepening investigative team understanding

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M2-3-01 | Validate compliance monitoring design concepts with the Compliance team — do these wireframes match how you work? | Co-design workshop with wireframes | 4-5 Compliance team members | Whether early investigative designs are on track or need rethinking before M5a | High |
| M2-3-02 | Test a risk dashboard concept with the Data and Risk Profiling team — is this useful? What is missing? | Prototype testing | 3-4 Data and Risk Profiling staff | Shapes M4 monitoring dashboard design | High |
| M2-3-03 | Document the audit workflow: desktop audit versus site visit versus unannounced inspection. What are the stages, who is involved, and what data is needed at each stage? | Process mapping workshop | 3-4 auditors, 1 audit team lead | Shapes M5b audit management features | High |
| M2-3-04 | Map the handoff from "compliance monitoring identifies a problem" to "enforcement team investigates." What triggers escalation? What evidence is passed? Who decides? | Cross-team process mapping | 2 compliance officers, 2 enforcement officers, 1 team lead from each | Shapes M4 escalation workflow and M5b enforcement case management | High |

---

## Milestone 3 — View and validate submission data

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M3-01 | Can caseworkers review submission data in the service without downloading CSVs? Does the in-service view show everything they need? | Usability testing with prototype | 5 Direct Producers caseworkers | Whether M3 data views are complete or missing critical information | Critical |
| M3-02 | Do queries based on automated anomaly flags result in corrections more often than free-text queries? | Analysis of query outcomes (after M3 is live) | Review of query logs, 3-4 caseworkers | Whether structured query reasons improve compliance outcomes | High |
| M3-03 | What is the anomaly detection rate — of submissions with issues that later cause compliance problems, what percentage were flagged during review? | Log analysis (after M3 is live) | Data analysis, caseworker interviews | Whether anomaly detection is catching real problems or missing them | High |
| M3-04 | What is the appetite and timeline for building APIs with compliance schemes for better data exchange? | Stakeholder interview | RPD product team, 2-3 compliance scheme operators | Whether obligation tracking can improve through better data exchange, or must work with current CSV-based submissions | Medium |
| M3-05 | Which investigative team should go first in M5b — Data and Risk Profiling, Audits, or Civil Sanctions? | Synthesis of M0-M3 research findings | Research team synthesis (no new participants) | M5b sequencing. Research during M1-M4 should produce a clear prioritisation recommendation | High |

---

## Milestone 3-4 — Testing investigative patterns

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M3-4-01 | Test prototype investigative workflows with compliance monitoring officers — can they complete their core tasks? | Usability testing with prototype | 3-4 compliance monitoring officers | Whether the investigative design patterns work before committing to M5 delivery | High |
| M3-4-02 | What evidence standard is needed for enforcement cases? What documentation quality will hold up in court? | Interview with legal and enforcement leads | 2 enforcement officers, 1 legal adviser | Shapes M5b case management and audit trail requirements. Affects what must be recorded and how | Critical |

---

## Milestone 4 — Proactive monitoring and reporting

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M4-01 | Are at-risk organisations identified earlier with the monitoring features? Is the target of 4+ weeks before breach being met? | Log analysis and caseworker interview | 5 caseworkers, 3 team leads | Whether proactive monitoring is working or just adding noise | Critical |
| M4-02 | Is the risk flagging accurate — what percentage of flagged organisations actually breach? | Log analysis (after M4 is live) | Data analysis | False positive rate. If too high, caseworkers will ignore flags | Critical |
| M4-03 | Will risk scoring be trusted by regulators? | Usability testing and interview | 5-6 caseworkers and team leads across teams | Whether regulators will act on risk scores or dismiss them. If not trusted, it will not be used | Critical |
| M4-04 | Are team leads using monitoring dashboards to inform resource planning? | Observation and interview | 3 team leads | Whether dashboards are changing behaviour or being ignored | High |
| M4-05 | Has the organisation timeline view been tested with investigative teams and confirmed useful? | Usability testing | 3-4 investigative team members (compliance, audit, enforcement) | Whether timeline views carry forward to M5 or need redesign for investigative use | High |

---

## Milestone 5a — Detection and outreach (drop-offs and free riders)

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M5a-01 | How do the Drop-offs and Free Riders team identify non-registrants today? What data sources do they use? | Observation and interview | 3-4 team members | Shapes detection algorithm design and external data source priorities | Critical |
| M5a-02 | How many free riders are identified through data matching versus tip-offs? | Log analysis and interview | Team lead, 2-3 caseworkers | Whether automated data matching is the primary identification method or supplementary to intelligence-led work | High |
| M5a-03 | Which external data sources are essential versus nice-to-have for identifying non-registrants? (Companies House, HMRC turnover, trade records) | Card sorting and prioritisation exercise | 4-5 team members | Which external integrations to build first and which can wait | High |

---

## Milestone 5b — Audits, risk profiling, and enforcement

| # | Question | Method | Participants | What decision it informs | Priority |
|---|----------|--------|-------------|------------------------|----------|
| M5b-01 | Are risk scores accurate — is the false positive rate below 20%? | Log analysis (after risk scoring is live) | Data analysis, risk profiling team | Whether risk scoring is reliable enough for audit selection and enforcement prioritisation | Critical |
| M5b-02 | Does audit preparation time decrease with auto-generated audit packs? | Observation and timing | 3-4 auditors | Whether automation is delivering value or auditors still assemble packs manually | High |
| M5b-03 | Are enforcement cases assembled faster with complete evidence from the system? | Observation and timing | 3-4 enforcement officers | Whether case management features reduce evidence-gathering time | High |
| M5b-04 | Is the evidence quality from the system sufficient for legal proceedings? | Review with legal team | 2 enforcement officers, 1 legal adviser | Whether the audit trail and documentation meet the evidentiary standard. If not, enforcement work cannot use the tool | Critical |
| M5b-05 | Are reporting views being used to inform team priorities and resource allocation? | Observation and interview | 3 team leads across risk, audit, and enforcement | Whether reporting features are changing decisions or being ignored | Medium |

---

## Research with investigative teams — continuous stream

The roadmap delivers transactional team features first (M0-M3) while running parallel research into investigative teams. This research is not ad hoc — it follows a structured progression from understanding to validated design. Without this progression, the team arrives at M5 with assumptions instead of evidence.

| Milestone | Activity | Method | What it produces |
|-----------|----------|--------|-----------------|
| M0 | Shadow 2-3 compliance monitoring officers for a day. What does their workflow actually look like? | Observation | Workflow maps, pain point inventory, initial design hypotheses |
| M0 | Interview the Data and Risk Profiling team. What data do they use? What tools? What is painful? | Semi-structured interview | Data source inventory, tool dependency map, analytical workflow documentation |
| M0 | Map the enforcement escalation path. What triggers it? Who is involved? What evidence is needed? | Process mapping interview | Escalation flowchart, evidence requirements, stakeholder map |
| M0 | Understand the Drop-offs and Free Riders team. How do they identify non-registrants today? | Observation and interview | Current-state process map, data source list |
| M1 | Test early concepts with compliance monitoring team: "What if you could see all of an organisation's PRN obligations in one place?" | Concept testing with mockups | Validated (or invalidated) design direction for obligation views |
| M1 | Map the audit preparation process: what data does an auditor assemble before a desktop review? | Process mapping with artefact review | Audit pack specification, data requirements for auto-assembly |
| M1 | Understand the enforcement decision framework: public interest factors, evidence standards, escalation thresholds | Interview with enforcement leads | Decision framework documentation, evidence standard requirements |
| M1 | Identify which external data sources are essential versus nice-to-have for each investigative team | Prioritisation workshop | Ranked data source list per team, integration priority |
| M1-M2 | Journey mapping and capability needs for each investigative team | Journey mapping workshops | As-is and to-be journey maps, capability gap analysis |
| M2 | Co-design workshops — test design concepts for compliance monitoring, risk dashboards, audit preparation | Co-design workshop with prototypes | Wireframes and concepts validated by users, design direction confirmed |
| M2 | Prototype a risk dashboard concept with the Data and Risk Profiling team | Prototype testing | Validated dashboard layout, confirmed data requirements |
| M2 | Document the audit workflow: desktop audit versus site visit versus unannounced inspection | Process mapping workshop | Detailed audit workflow documentation |
| M3 | Prototype testing with investigators — can they complete core tasks using the proposed designs? | Usability testing with interactive prototype | Task completion rates, usability issues, design iteration priorities |
| M3 | Map the handoff from monitoring to enforcement. Test the proposed escalation workflow | Cross-team usability testing | Validated escalation design, identified handoff gaps |
| M3-M4 | Iterated designs based on prototype testing feedback | Design iteration and re-testing | Second-round usability results, refined designs |
| M4 | Validated designs ready for M5 delivery — final round of testing before build | Usability testing with high-fidelity prototype | Go or no-go recommendation for M5 scope per team |

---

## Summary of additions not in the current roadmap

The following research activities were identified as gaps in the current roadmap and have been added to the relevant milestone sections above.

| # | Gap | Added to | Why it matters |
|---|-----|---------|---------------|
| 1 | Baselining activities — no current-state measurements exist | M0 (new section) | Cannot measure improvement without baselines |
| 2 | NIEA research in M0 — no M0 activity involving NIEA users | M0 (B-06, M0-04) | NIEA's ownership model may not fit the task queue design |
| 3 | Spreadsheet adoption barriers | M0 (M0-06) | Identifies what would prevent caseworkers switching away from spreadsheets |
| 4 | Producer-side query experience | M0 (M0-09) | May reveal that queries are caused by guidance problems, not producer non-compliance |
| 5 | Schemes team ethnographic research | M1 (M1-05) | The proportion question does not reveal whether non-RPD data is critical to the workflow |
| 6 | Enforcement appetite question moved earlier | M0 (M0-07) | Currently M3-M4 but shapes the entire investigative stream |
| 7 | Investigative team intermediate research steps | M1-M4 (continuous stream section) | The current plan jumps from "shadow in M0" to "validated designs by M4" with no intermediate steps |
| 8 | Data sharing agreement scoping | M0 (M0-10) | These take months to negotiate and may require legislation. Long lead time means starting early |
| 9 | Digital literacy and onboarding for growing teams | M1-M2 (M1-2-01) | Direct Registrants growing from 40 to 120. New recruits may need different onboarding support |
| 10 | Mobile access for auditors | M1 (M1-11) | Determines whether M5b needs mobile-optimised views for field use |
