# Grey IT feature gaps

Regulators at Defra have built spreadsheets and tools themselves — "grey IT" — to do their case and compliance work. They created these workarounds because RPD does not do what they need.

This document pulls together findings from research with regulators. Each feature below is based on what regulators told us they do today, what the system should do instead, and why building it matters. Features are cross-referenced against [regulator team pain points](https://defra.sharepoint.com/:p:/r/teams/Team1478/_layouts/15/Doc.aspx?sourcedoc=%7BAAF9D9BE-7F62-484C-BE44-1176DD58AC6F%7D&file=RPD-EPR-Regulators-Research%20Round%201_Nov25.pptx&action=edit&mobileredirect=true) and [Grey IT UR sessions with regulators](https://defra.sharepoint.com/:p:/r/teams/Team1478/_layouts/15/Doc.aspx?sourcedoc=%7BE699BF65-C772-42E0-9B95-6B9FD68D8C8E%7D&file=RPD-EPR-Regulators-Grey%20IT%20mapping%20R1%20Feb26.pptx&action=edit&mobileredirect=true).

### Differences between EA and NIEA

The Environment Agency (EA) and Northern Ireland Environment Agency (NIEA) both use RPD but have different scales, team structures, and data needs. Where these differences affect a feature, they are noted inline.

| Dimension | EA | NIEA |
|---|---|---|
| Scale | 8 specialist teams, ~120+ staff across compliance, audit, schemes, civil sanctions | Small regulator, caseworkers manage "their own" producers individually |
| Scheme management | Dedicated team managing the vast majority of compliance schemes, with specific calculation and member tracking tools | 1 scheme based in Northern Ireland — minimal scheme work |
| Data sourcing | Raw data dump from RPD via R scripts, spread across multiple grey IT locations | Master spreadsheet on SharePoint — sufficient for simpler needs |
| Compliance depth | Multi-team investigations combining RAG scores, audit findings, packaging data cross-checks, and RAM | Producer-level profile checks — does not take on wider compliance investigations |
| Caseworker model | Team-level task queues across specialist teams | Individual caseworkers owning their producers, with personal spreadsheets and views |


## 1. Workflow and case management

**Teams affected:** Direct registrants, Enrolments, Compliance, Audit

**Feature:** A work allocation process built into RPD where regulators can assign tasks, track status, add comments, flag cases, and record outcomes.

**Problem:** Regulators track their caseload in spreadsheets. They record who works on each case, log progress in comment fields, mark task statuses, flag cases needing action, and document decisions to close cases. Different teams keep separate spreadsheets, repeating the same work. RPD does not manage workflows or cases at all.

The Enrolments team has a specific variant of this problem: re-enrolment issues with emails and Org IDs require tracking multiple enrolment attempts per organisation, linking identities across attempts, and recording validation failure reasons. This is a case management function that generic task tracking does not cover without enrolment-specific workflow states.

The Schemes team receives data both through RPD and through separate templates shared directly with compliance scheme operators. A case management feature that only tracks RPD submissions will leave a gap for that team. EA's Schemes team also maintains separate query logs for compliance scheme operator interactions — a scheme-specific correspondence record that sits outside the main case management flow.

At NIEA, the pattern is different. Caseworkers have "their own" producers and maintain personal spreadsheets alongside shared team sheets. Each caseworker manages their individual workflow and "their view" of the data. This means case management needs to support caseworker-level personal views — a persistent filtered workspace showing only their assigned producers — not just team-level task queues. For NIEA, this personal view is the primary interface need.

**Impact:** Adding workflow to RPD removes the need for spreadsheet case management. Regulators get one place to manage their work. Team leads see progress and workload without opening someone else's spreadsheet. Data stays consistent between the live system and the records regulators keep.

**Data groups used:** Tasks, Case activity and decisions, Audit trail


## 2. Dashboard and management reporting

**Teams affected:** All teams (operational); Data and risk profiling, IT cross-team support (analytical)

**Feature:** Dashboards that team leads can configure to see progress, task allocation, outcomes, and statuses across their team's cases.

**Problem:** Some spreadsheets include dashboard tabs that summarise data from other tabs. Team leads use these to plan workload, decide where to focus resources, and track progress. Without them, managers have no way to see the bigger picture without looking at individual cases or asking team members.

The Data and risk profiling team creates their own PowerBI reports to compare and interrogate data because RPD reports do not support their needs. The IT cross-team support builds and maintains these PowerBI reports and other grey IT tools for multiple teams. This creates a key-person dependency — if a few people leave, critical tools break with no successor.

There are two distinct dashboard needs: operational dashboards (workload, SLA, task queues — for team leads in Direct registrants and Schemes) and analytical dashboards (cross-scheme risk profiles, trend analysis — for Data and risk profiling and Compliance). These are different problems for different users.

**Impact:** Built-in dashboards give team leads real-time visibility without the need to maintain spreadsheets. Workload planning is based on data, not guesswork. Managers spot bottlenecks, shift resources, and report on performance without waiting for someone to update a spreadsheet. Combined with workflow features, this creates an operational layer that currently exists only in spreadsheets. Analytical dashboards reduce the dependency on IT cross-team support building bespoke PowerBI reports.

**Data groups used:** Compliance status across all organisations, Submission monitoring, Workload and capacity, Data quality flag trends, Compliance scheme performance, PRN/PERN obligation progress (aggregate), Trend and forecast


## 3. Organisation overview page

**Teams affected:** Direct registrants, Schemes, Audit, Civil sanctions

**Feature:** One page per organisation showing company details, compliance status, current and past data submissions, PRN obligations, fees paid, and actions needed.

**Problem:** Regulators gather this information from different parts of RPD and put it together in a spreadsheet. There is no single view of an organisation. Regulators say they need this spreadsheet every time they work with a company.

The Audit team needs to find correct producer contact details across several different address types (registered, trading, correspondence, site addresses for visits). The Civil sanctions team needs obligation breakdowns by material and trend data per organisation, not snapshots. Both need this information in one place to do their work.

**Impact:** Regulators see everything about an organisation in one place. This cuts out the most time-consuming spreadsheet workaround. Decisions are made on complete information. It becomes clear when action is needed.

**Data groups used:** Organisation details, People, Tasks, Registration data submitted, Packaging data submitted, PRN/PERN obligations, Payments and fees, Data quality flags, Submission history, Case activity and decisions, Audit visit records, Audit trail


## 4. Historical data retention and comparison

**Teams affected:** Data and risk profiling, Compliance, Civil sanctions

**Feature:** Keep submission data from all years in RPD. Let regulators compare old submissions with new ones side by side.

**Problem:** RPD deletes submission data after 6 months. This blocks compliance work — regulators need to compare submissions year on year to spot inconsistencies. They work around this by keeping spreadsheets of past years' data and extracting raw data to keep records. Comparing past submissions is not optional — it is core to the work.

The Data and risk profiling team explicitly reports that the 6-month retention limit complicates comparison of data over time. The Compliance team works from downloaded snapshots that are out of date by the time they use them. The Civil sanctions team can only get snapshot data, not trends over time — a capability they had on the previous NPWD system.

**Impact:** Keeping historical data in RPD removes a major barrier to using the system. Regulators do not need separate spreadsheets to store old figures. Built-in comparison tools make year-on-year checks faster and more reliable than flipping between spreadsheet tabs. Everyone uses the same data.

**Data groups used:** Submission history, Packaging data submitted, Trend and forecast


## 5. Re-submission audit trail

**Teams affected:** Direct registrants, Compliance, Civil sanctions

**Feature:** Show the version history of each submission — what was submitted before, what changed, and when re-submissions happened.

**Problem:** When a company re-submits data in RPD, the old submission disappears. There is no record of what was there before, no sign of what changed, and no log of the re-submission. Regulators keep spreadsheets to track the old and new data so they can see the difference. For a system focused on compliance, this is a serious gap.

This is distinct from Feature 4 (historical data retention). Feature 4 is about keeping data from previous reporting periods so regulators can compare year on year. This feature is about keeping every version within a single submission cycle — when a producer submits, gets asked to correct something, and re-submits.

For EA, viewing the version difference is not sufficient on its own. Regulators need to calculate what the change means — how resubmitted packaging figures affect obligation totals, and whether the delta between versions is within expected bounds. EA also cross-checks resubmitted packaging data against organisation-level data and the Regulator's Allocation Model (RAM) to verify accuracy. This is an active analytical step, not just a visual comparison.

**Impact:** A proper record of all submissions removes a compliance risk. Regulators can trust that the system keeps the full history. Re-submission checks become faster and more reliable. Enforcement action is supported because there is evidence of behaviour patterns over time.

**Data groups used:** Submission history, Audit trail


## 6. Payment and finance integration

**Teams affected:** Schemes, Civil sanctions

**Feature:** Connect RPD to FSS to show payment status, fees owed, and outstanding balances in each company's record. Ensure BACS payments are pulled through into the system to ensure there is a record of any payment made for the producer.

**Problem:** Payment information lives in separate finance spreadsheets. Regulators check those spreadsheets by hand and then update their tracking spreadsheets. RPD has no link to FSS. The compliance and finance sides are completely separate.

The Schemes team has a specific variant: fee calculations have to be managed in a separate offline process because of compliance scheme operator specific issues with the RPD calculator. This is not just a display problem (showing payment status) — it is a calculation and data integrity problem where the fee breakdown inputs, tonnage-weighted allocation, and scheme-specific overrides need to work correctly in the system.

EA's dedicated Schemes team uses spreadsheets for at least four distinct finance functions: collecting scheme submission calculation data, calculating both registration and re-submission fees, tracking members added and removed from schemes (which affects fee allocation), and maintaining query logs. These are not ad hoc workarounds — they are structured processes that the Schemes team runs as part of their core regulatory work.

NIEA has only one compliance scheme based in Northern Ireland, so finance integration for schemes is not a primary concern for them.

**Impact:** Putting payment data into RPD closes a major gap. Fee status appears with submission and compliance data in the same place. Regulators do not need separate finance spreadsheets. Data stays consistent. Fee-related compliance checks are conducted in a single system.

**Data groups used:** Payments and fees, Payments and fees (aggregate)


## 7. Companies House and FAME data integration

**Teams affected:** Enrolments, Compliance, Audit

**Feature:** Automatically check organisation details and approved persons against Companies House records.

**Problem:** Regulators manually check company information against Companies House data during registration and when checking resubmissions. They need to verify that approved persons and company details are current and real. RPD does not fully integrate with the Companies House API, so these checks are done manually using spreadsheets. This checking is ongoing — not a one-time task.

The Enrolments team reports this as their primary pain point: enrolment issues with validation of Companies House data. They also flag a lack of service guidance around approved persons — automated validation alone will not fully solve the problem if producers are submitting incorrect details because the guidance is unclear.

For the Compliance team, Companies House integration also supports free rider identification — cross-referencing Companies House data against the registered producer population to identify organisations that meet the liability threshold but have not registered.

**Impact:** Automation cuts out repetitive manual checks and improves compliance verification. The system can flag differences automatically instead of regulators copying data between FAME and spreadsheets. This matters because submissions must be legally valid, and manual checking creates delays and risks mistakes.

**Data groups used:** Organisation details, People, External intelligence and leads


## 8. Live data and single source of truth

**Teams affected:** All teams, especially Compliance, Data and risk profiling, Civil sanctions, IT cross-team support

**Feature:** All tools in RPD should show live data — no data exports, snapshots, or "master spreadsheets."

**Problem:** Both EA and NIEA pull data from RPD into spreadsheets, but for different reasons and in different ways.

EA initially used a "master spreadsheet" but found it too curated — it did not give them the flexibility they needed for advanced compliance checks and cross-referencing. EA now works with a raw data dump from RPD, managed by R scripts and pulled into various grey IT locations. This gives analysts direct access to unprocessed records but creates a dependency on the people who maintain those scripts and pipelines.

NIEA mainly uses the master spreadsheet on SharePoint for sourcing RPD data. This is sufficient for their needs — they do not take on the wider compliance investigations that EA does, so a curated view of producer data works for them. The core problem for NIEA is consistency and currency, not analytical depth.

RPD reports are copied into these spreadsheets too. Different teams work from different snapshots, and none of it is current. Teams use PowerBI reports to spot-check data they do not trust in the master spreadsheet, which shows there is a problem.

The IT cross-team support maintains multiple grey IT tools and works with snapshots of raw data that are never up to date. They flag the risk that key tools are maintained by a few people — a business continuity problem. The Compliance team uses manual Excel trackers and manually identifies anomalies from stale downloads. The Civil sanctions team can only get snapshot data, not trends.

This feature is a dependency for Feature 2 (dashboards) and Feature 4 (historical retention). Management reports built on stale snapshots are unreliable regardless of how well the dashboards are designed.

**Impact:** If the features above are built in, regulators will not need to export and copy data. Everyone works from the same live data, so decisions are based on current information. This is foundational — many workarounds exist because regulators cannot trust or access what they need from the live system.

The solution needs to serve different levels of analytical depth. NIEA needs a reliable, consistent data view — replacing the master spreadsheet with something current. EA needs that plus raw data access or structured export capability for analysts who currently depend on R scripts and bespoke data pipelines. A single dashboard-only approach would not meet EA's needs.

**Data groups used:** All data groups — this is an infrastructure concern that affects every feature


## 9. Compliance investigation tooling

**Teams affected:** Compliance, Civil sanctions

**Feature:** Tools to identify and investigate producers who are non-compliant — either "drop-offs" (registered one year but not the next) or "free riders" (liable but never registered).

**Problem:** The Compliance team carries out investigative work analysing and comparing data from inside and outside RPD. They spend most of their time identifying errors in data rather than investigating genuinely non-compliant producers. They use manual Excel trackers and manually identify anomalies. RPD data is out of date, based on downloaded snapshots.

There is no tool to compare the registered producer population year on year and surface organisations that have dropped off. There is no tool to cross-reference external data sources against the register to identify free riders. Both of these are core compliance activities that are currently done entirely in spreadsheets.

EA's compliance investigations go beyond drop-off and free-rider detection. EA combines multiple data signals into a single investigation picture per producer: organisation data, packaging data (including H1/H2 splits), RAG scores from the Data and risk profiling team, audit visit findings, and cross-checks against the Regulator's Allocation Model (RAM). This multi-signal investigation capability is what EA's audit and risk reports are built on — it is not a simple dashboard view but an active analytical workflow. NIEA does not take on this level of investigative work.

**Impact:** Dedicated investigation tools shift compliance work from manual data wrangling to targeted investigation. Regulators spend less time finding problems and more time acting on them. Drop-offs are surfaced automatically rather than discovered by hand. Free rider leads are generated systematically rather than through ad hoc research. For EA, combining RAG scores, audit findings, and packaging cross-checks in one place replaces the current process of pulling data from multiple grey IT sources into a single investigation.

**Data groups used:** Registration continuity, External intelligence and leads, Submission monitoring, Data quality flags, Audit visit records, Packaging data submitted


## 10. Audit visit management

**Teams affected:** Audit

**Feature:** Schedule site visits, record inspection findings, upload audit reports, and track follow-up actions against a producer's record.

**Problem:** The Audit team books visits with producers and conducts inspections. On the previous NPWD system, they could upload audit reports against each producer's record. RPD has no equivalent. Audit reports, visit records, and inspection findings are stored separately from the producer record they relate to.

The Audit team also reports that RPD reports are not sufficient for their data analysis needs and that finding the correct producer contact details across multiple address types is difficult.

**Impact:** Audit visit records stored against the producer record create a complete compliance picture. Inspection findings are visible to other teams working with the same organisation. Follow-up actions feed into case management. The paper trail for enforcement is complete.

**Data groups used:** Audit visit records, Organisation details, Case activity and decisions


## 11. Public register and enforcement reporting

**Teams affected:** Civil sanctions

**Feature:** An internal view of the public register with report generation capability. Show which producers are on the register, when they were added or removed, and why.

**Problem:** The Civil sanctions team can no longer run a report from the public register — a tool they previously relied on. The public register is a statutory output: a published list of registered producers and compliance schemes that the regulator must maintain. Regulators need to query it, generate reports from it, and use it as evidence in enforcement proceedings.

**Impact:** Restoring reporting from the public register gives the Civil sanctions team back a tool they lost in the transition from the previous system. Register data supports enforcement cases and provides a cross-check for compliance status.

**Data groups used:** Public register, Enforcement escalations


## 12. Obligation calculation tool

**Teams affected:** Civil sanctions, Schemes

**Feature:** A calculator that computes a producer's full PRN/PERN obligation from their submitted packaging data, broken down by material and activity, with the statutory calculation shown step by step.

**Problem:** The Civil sanctions team says the RPD obligations calculator should be their key tool, but it is insufficient — it cannot break down data correctly. They need enforcement-grade obligation breakdowns: by material, by activity, by nation. The calculation must be transparent and auditable because it forms the basis of enforcement action, fines, and "pay what you owe" decisions.

The Schemes team has a related problem: fee calculations managed in a separate offline process because of compliance scheme operator specific issues with the RPD calculator.

**Impact:** A correct, detailed obligation calculator removes the need for offline workarounds. Civil sanctions can use system-generated calculations as evidence. The statutory formula is applied consistently rather than interpreted differently by different teams.

**Data groups used:** PRN/PERN obligations, Packaging data submitted, Payments and fees


## 13. Scheme member management

**Teams affected:** Schemes (primarily EA)

**Feature:** Track which producers are members of each compliance scheme, when members join or leave, and what the regulatory consequences are.

**Problem:** EA's dedicated Schemes team manages the vast majority of compliance schemes and tracks member changes in spreadsheets. When a producer joins or leaves a scheme, it affects fee allocation, obligation calculations, and the scheme's overall compliance picture. The Schemes team maintains spreadsheets to record member additions and removals, but this data is not connected to the fee calculation or obligation tracking in RPD.

Scheme membership changes also affect other teams. When a producer leaves a scheme, it may trigger a registration requirement as a direct registrant. When a producer joins a scheme, the scheme takes on obligation and reporting responsibilities. These transitions are currently tracked manually with no system support.

NIEA has only one compliance scheme, so this is primarily an EA need.

**Impact:** Tracking scheme membership in RPD connects member changes to fee recalculation and obligation redistribution automatically. The Schemes team no longer maintains separate spreadsheets for member tracking. Other teams see current scheme membership status on the organisation overview page. Transitions between scheme membership and direct registration are visible and auditable.

**Data groups used:** Compliance scheme performance, Payments and fees, Organisation details


## Feature coverage by team

| Team | Features that address their pain points |
|---|---|
| **Direct registrants** | F1, F2, F3 |
| **Schemes** | F1, F2, F3, F6, F12, F13 |
| **Enrolments** | F1, F7 |
| **Data and risk profiling** | F2, F4, F8 |
| **Compliance** | F1, F2, F4, F8, F9 |
| **Audit** | F1, F3, F7, F10 |
| **Civil sanctions** | F3, F4, F5, F8, F9, F11, F12 |
| **IT cross-team support** | F2, F8 |



## Feature coverage by data group

| Data group | Level | Features |
|---|---|---|
| Organisation details | Org | F3, F7 |
| People | Org | F3, F7 |
| Tasks | Org | F1, F3 |
| Registration data submitted | Org | F3 |
| Packaging data submitted | Org | F3, F4, F9, F12 |
| PRN/PERN obligations | Org | F3, F12 |
| Payments and fees | Org | F3, F6, F12 |
| Data quality flags | Org | F1, F3, F9 |
| Submission history | Org | F3, F4, F5 |
| Case activity and decisions | Org | F1, F3, F10 |
| Audit visit records | Org | F3, F9, F10 |
| Audit trail | Org | F1, F3, F5 |
| Compliance status (aggregate) | Scheme | F2 |
| Submission monitoring | Scheme | F2, F9 |
| Registration continuity | Scheme | F9 |
| PRN/PERN obligation progress (aggregate) | Scheme | F2 |
| Payments and fees (aggregate) | Scheme | F2, F6 |
| Approved person status (aggregate) | Scheme | F2 |
| Compliance scheme performance | Scheme | F2, F13 |
| Data quality flag trends | Scheme | F2 |
| Workload and capacity | Scheme | F1, F2 |
| External intelligence and leads | Scheme | F7, F9 |
| Enforcement escalations | Scheme | F9, F11 |
| Public register | Scheme | F11 |
| Trend and forecast | Scheme | F2, F4 |
| Scheme member history | Scheme | F13 |
