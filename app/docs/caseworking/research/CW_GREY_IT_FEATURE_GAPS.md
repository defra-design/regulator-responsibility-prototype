# [Research] Grey IT feature gaps

<!-- description: What regulators built for themselves in spreadsheets and side tools, and the RPD feature gaps those workarounds expose. -->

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

**Problem:** Regulators track their caseload in spreadsheets. They record who works on each case, log progress, and mark task statuses. Different teams keep separate spreadsheets, repeating the same work. RPD does not manage workflows or cases.

The Enrolments team needs to track multiple enrolment attempts per organisation, link identities across attempts, and record validation failure reasons.

At NIEA, caseworkers manage individual producers and maintain personal spreadsheets. They need a persistent filtered workspace showing only their assigned producers — a personal interface, not just team-level task queues.

**Impact:** Regulators get one place to manage their work instead of spreadsheets. Team leads see progress and workload without opening someone else's spreadsheet.

**Data groups used:** Tasks, Case activity and decisions, Audit trail


## 2. Dashboard and management reporting

**Teams affected:** All teams (operational); Data and risk profiling, IT cross-team support (analytical)

**Feature:** Dashboards that team leads can configure to see progress, task allocation, outcomes, and statuses across their team's cases.

**Problem:** Team leads use spreadsheet dashboard tabs to plan workload and track progress. Data and risk profiling creates their own PowerBI reports because RPD reports do not support their needs. IT cross-team support builds and maintains multiple PowerBI reports and grey IT tools for different teams.

There are two dashboard needs: operational dashboards for team leads (workload, SLA, task queues) and analytical dashboards for data teams (cross-scheme risk profiles, trend analysis).

**Impact:** Built-in dashboards give team leads real-time visibility without maintaining spreadsheets. Analytical dashboards reduce the need for bespoke PowerBI reports.

**Data groups used:** Compliance status across all organisations, Submission monitoring, Workload and capacity, Data quality flag trends, Compliance scheme performance, PRN/PERN obligation progress (aggregate), Trend and forecast


## 3. Organisation overview page

**Teams affected:** Direct registrants, Schemes, Audit, Civil sanctions

**Feature:** One page per organisation showing company details, compliance status, current and past data submissions, PRN obligations, fees paid, and actions needed.

**Problem:** Regulators gather information from different parts of RPD and put it together in a spreadsheet. There is no single view of an organisation.

The Audit team needs producer contact details across several address types (registered, trading, correspondence, site addresses). The Civil sanctions team needs obligation breakdowns by material and trend data per organisation.

**Impact:** Regulators see everything about an organisation in one place instead of building a spreadsheet for each company they work with.

**Data groups used:** Organisation details, People, Tasks, Registration data submitted, Packaging data submitted, PRN/PERN obligations, Payments and fees, Data quality flags, Submission history, Case activity and decisions, Audit visit records, Audit trail


## 4. Historical data retention and comparison

**Teams affected:** Data and risk profiling, Compliance, Civil sanctions

**Feature:** Keep submission data from all years in RPD. Let regulators compare old submissions with new ones side by side.

**Problem:** RPD deletes submission data after 6 months. Regulators need to compare submissions year on year to spot inconsistencies. They work around this by keeping spreadsheets of past years' data. Data and risk profiling says the 6-month retention limit complicates comparison over time. The Civil sanctions team can only get snapshot data, not trends.

**Impact:** Regulators stop keeping their own copies of past years. Year-on-year comparisons happen in the system rather than across spreadsheet tabs.

**Data groups used:** Submission history, Packaging data submitted, Trend and forecast


## 5. Re-submission audit trail

**Teams affected:** Direct registrants, Compliance, Civil sanctions

**Feature:** Show the version history of each submission — what was submitted before, what changed, and when re-submissions happened.

**Problem:** When a company re-submits data in RPD, the old submission disappears. There is no record of what was there before, no sign of what changed, and no log of the re-submission. Regulators keep spreadsheets to track the old and new data.

**Impact:** Regulators can see what changed between versions in the system rather than tracking it in a spreadsheet.

**Data groups used:** Submission history, Audit trail


## 6. Payment and finance integration

**Teams affected:** Schemes, Civil sanctions

**Feature:** Connect RPD to FSS to show payment status, fees owed, and outstanding balances in each company's record.

**Problem:** Payment information lives in separate finance spreadsheets. Regulators check those spreadsheets by hand and update their tracking spreadsheets. RPD has no link to FSS.

The Schemes team has a specific issue: fee calculations are managed offline because of compliance scheme operator specific problems with the RPD calculator. EA's Schemes team uses spreadsheets for collecting submission calculation data, calculating fees, and tracking member changes which affects fee allocation.

**Impact:** Fee status appears with submission data in the same place. Regulators no longer maintain separate finance spreadsheets.

**Data groups used:** Payments and fees, Payments and fees (aggregate)


## 7. Companies House and FAME data integration

**Teams affected:** Enrolments, Compliance, Audit

**Feature:** Automatically check organisation details and approved persons against Companies House records.

**Problem:** Regulators manually check company information against Companies House data during registration and when checking resubmissions. RPD does not fully integrate with the Companies House API.

The Enrolments team reports this as a primary pain point. Compliance also uses this for free rider identification — cross-referencing Companies House data against the registered producer population.

**Impact:** The system flags differences automatically instead of regulators copying data between FAME and spreadsheets.

**Data groups used:** Organisation details, People, External intelligence and leads


## 8. Live data and single source of truth

**Teams affected:** All teams, especially Compliance, Data and risk profiling, Civil sanctions, IT cross-team support

**Feature:** All tools in RPD should show live data — no data exports, snapshots, or "master spreadsheets."

**Problem:** Both EA and NIEA pull data from RPD into spreadsheets for different reasons. EA works with a raw data dump managed by R scripts pulled into various locations. NIEA mainly uses a master spreadsheet on SharePoint. Different teams work from different snapshots, and none of it is current.

**Impact:** Regulators stop exporting and copying data — everyone works from the same live data. NIEA gets a reliable view replacing the master spreadsheet. EA gets raw data access for analysts who currently depend on R scripts.

**Data groups used:** All data groups — this is an infrastructure concern that affects every feature


## 9. Compliance investigation tooling

**Teams affected:** Compliance, Civil sanctions

**Feature:** Tools to identify and investigate producers who are non-compliant — either "drop-offs" (registered one year but not the next) or "free riders" (liable but never registered).

**Problem:** The Compliance team manually identifies errors in data rather than investigating genuinely non-compliant producers. They use manual Excel trackers and identify anomalies from downloaded snapshots. There is no tool to compare the registered producer population year on year to surface drop-offs, or to cross-reference external data sources against the register to identify free riders. EA also combines multiple data signals (organisation data, packaging data, RAG scores, audit findings) into investigation pictures; NIEA does not.

**Impact:** Compliance work shifts from manual data wrangling to targeted investigation. Drop-offs and free rider leads are surfaced by the system rather than found by hand.

**Data groups used:** Registration continuity, External intelligence and leads, Submission monitoring, Data quality flags, Audit visit records, Packaging data submitted


## 10. Audit visit management

**Teams affected:** Audit

**Feature:** Schedule site visits, record inspection findings, upload audit reports, and track follow-up actions against a producer's record.

**Problem:** The Audit team conducts inspections but has no place in RPD to upload audit reports or store visit records. On the previous NPWD system, they could upload audit reports against each producer's record. Audit reports, visit records, and inspection findings are stored separately from the producer record they relate to.

The Audit team also reports that finding the correct producer contact details across multiple address types is difficult.

**Impact:** Audit visit records sit on the producer record. Inspection findings are visible to other teams working with the same organisation, and follow-up actions feed into case management.

**Data groups used:** Audit visit records, Organisation details, Case activity and decisions


## 11. Public register and enforcement reporting

**Teams affected:** Civil sanctions

**Feature:** An internal view of the public register with report generation capability. Show which producers are on the register, when they were added or removed, and why.

**Problem:** The Civil sanctions team can no longer run a report from the public register — a tool they previously relied on. The public register is a statutory output: a published list of registered producers and compliance schemes. Regulators need to query it, generate reports from it, and use it as evidence in enforcement proceedings.

**Impact:** Civil sanctions get back a register reporting tool they lost in the move from NPWD to RPD.

**Data groups used:** Public register, Enforcement escalations


## 12. Obligation calculation tool

**Teams affected:** Civil sanctions, Schemes

**Feature:** A calculator that computes a producer's full PRN/PERN obligation from their submitted packaging data, broken down by material and activity, with the statutory calculation shown step by step.

**Problem:** The Civil sanctions team says the RPD obligations calculator is insufficient — it cannot break down data correctly. They need enforcement-grade obligation breakdowns: by material, by activity, by nation. The calculation must be transparent and auditable because it forms the basis of enforcement action and fines.

The Schemes team has a related issue: fee calculations are managed offline because of compliance scheme operator specific problems with the RPD calculator.

**Impact:** Civil sanctions use system-generated calculations as evidence rather than working offline. The statutory formula is applied consistently across teams.

**Data groups used:** PRN/PERN obligations, Packaging data submitted, Payments and fees


## 13. Scheme member management

**Teams affected:** Schemes (primarily EA)

**Feature:** Track which producers are members of each compliance scheme, when members join or leave, and what the regulatory consequences are.

**Problem:** EA's Schemes team manages the vast majority of compliance schemes and tracks member changes in spreadsheets. When a producer joins or leaves a scheme, it affects fee allocation, obligation calculations, and the scheme's compliance picture. These transitions are currently tracked manually with no system support.

**Impact:** Member changes flow through to fee recalculation and obligation redistribution automatically. The Schemes team no longer keeps a separate spreadsheet for member tracking, and other teams see current scheme membership on the organisation overview page.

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
