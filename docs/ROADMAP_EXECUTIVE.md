# [WIP][HIGH LEVEL] Caseworking tool roadmap

This tool replaces the spreadsheets and workarounds that Environment Agency (EA) and Northern Ireland Environment Agency (NIEA) staff use to manage extended producer responsibility (EPR) casework. It gives caseworkers, team leads, and compliance officers one place to allocate work, review submissions, track compliance, and build enforcement cases. The roadmap starts with the teams that process submissions day to day (Enrolments, Direct Producers, Schemes), runs research with investigative teams in parallel, and widens scope as each milestone proves its value.

Both EA and NIEA are equal users of this tool from the start. EA operates team-based task queues across 8+ specialist teams. NIEA is a smaller regulator where caseworkers own individual producers. The design supports both models.

---

## Summary

| Milestone | What it delivers | Teams affected | Grey IT replaced | Key question answered |
|-----------|-----------------|----------------|------------------|----------------------|
| M0 | Task list, self-assign, approve and reject | Enrolments, NIEA | F1 (workflow and case management) | Can caseworkers manage their work without the allocation spreadsheet? |
| M1 | Automated Companies House checks, submission history, re-submission tracking, team lead resource planning | Enrolments, NIEA | F5 (re-submission audit trail), F7 (Companies House checks) | Can person checks be automated and team leads plan around submission peaks? |
| M2 — core scaling | SLAs, batch actions, search across all submission types | Enrolments, Direct Producers, Schemes, NIEA | F1 (remaining teams' workflow spreadsheets) | Can the task management patterns work for all three submission-processing teams? |
| M2 — Schemes-specific | Payment integration, scheme member management, dual-channel data | Schemes | F6 (payment and finance), F13 (scheme member management) | Can we handle the Schemes team's fee calculations and data from outside the system? |
| M3 | View and check submission data in the service, anomaly flags, year-on-year comparison | Direct Producers, Schemes, Data and Risk Profiling | F3 (organisation overview), F4 (historical data retention) | Can caseworkers stop downloading spreadsheets to check data? |
| M4 | Compliance monitoring dashboards, obligation calculator, structured data export, certificate of compliance reviews | Compliance, Direct Producers, Schemes, Data and Risk Profiling, IT cross-team support | F2 (dashboards and reporting), F8 (live data — dashboards layer), F12 (obligation calculator) | Can we spot at-risk organisations before they breach? |
| M5a | Drop-off detection, free rider identification, outreach tracking | Drop-offs and Free Riders, Compliance | F9 (compliance investigation tooling) | Can we systematically find producers who should be registered but are not? |
| M5b | Risk profiling, audit management, enforcement case management, public register reporting — sequenced across three teams | Data and Risk Profiling, then Audits, then Civil Sanctions | F9 (investigation tooling), F10 (audit visits), F11 (public register reporting) | Can investigative teams build cases in one system instead of assembling evidence from multiple sources? |
| M6 | Full lifecycle visibility, cross-team collaboration, stakeholder reporting | All teams | All remaining grey IT | Is the tool the single source of truth for all regulator teams? |

**Foundation running alongside all milestones:** F8 (live data and single source of truth). Every milestone reduces reliance on exported snapshots and spreadsheet copies. By M6, all teams work from live data.

---

## What each milestone delivers

### M0: Replace the allocation spreadsheet

Caseworkers in the Enrolments team get a task list showing what is allocated to them, can pick up unallocated work, and approve or reject submissions. This replaces the most-used spreadsheet — the one every caseworker checks at the start of every session. NIEA caseworkers get a personal workspace showing their assigned producers.

### M1: Automated person checks and resource planning

The system checks approved persons against Companies House automatically, so caseworkers review results instead of looking people up manually. Team leads get workload views and can distribute tasks before submission deadlines cause backlogs. Submission history and re-submission tracking give caseworkers the context they currently piece together from multiple spreadsheets.

### M2: Scale to all submission-processing teams

The patterns proven with Enrolments now work for Direct Producers and Schemes. This has two parts. Core scaling gives all three teams configurable deadlines, batch actions, and cross-team search. Schemes-specific work tackles payment integration, fee calculations (currently managed offline due to problems with the existing calculator), scheme member tracking, and data the Schemes team receives outside the system through separate templates.

### M3: Check submission data without downloading spreadsheets

Caseworkers see registration and packaging data directly in the service instead of downloading CSV files. The system flags anomalies — arithmetic errors, missing materials, significant year-on-year changes — so caseworkers know where to focus. This requires historical data retention (F4) as a pre-requisite, since year-on-year comparison needs access to previous years' submissions. Starts with Direct Producers, then extends to the more complex Schemes data.

### M4: Spot problems early

The tool moves from processing what arrives to monitoring all organisations and surfacing risks. Caseworkers see a complete picture of each organisation — submissions, obligations, payments, interactions. Team leads see which organisations need attention. The obligation calculator gives Civil Sanctions enforcement-grade breakdowns by material. Data and Risk Profiling get structured data export to replace their R scripts and raw data pipelines. IT cross-team support stop maintaining bespoke reporting tools.

### M5a: Find producers who should be registered

The Drop-offs and Free Riders team gets tools to compare this year's register against last year (drop-off detection) and cross-reference external data to find organisations that meet the threshold but have not registered (free rider identification). Outreach is tracked from first contact to resolution.

### M5b: Risk, audit, and enforcement

Three teams are covered in sequence — not delivered all at once. Research during earlier milestones determines the order. Data and Risk Profiling need risk scoring from multiple signals. Audits need visit planning, finding preparation, and follow-up tracking (capabilities lost in the move from the previous NPWD system). Civil Sanctions need enforcement case management with evidence quality that holds up in legal proceedings, plus public register reporting they previously relied on.

### M6: One system

All teams work in one tool. A registration approved in M0 flows through data checking, compliance monitoring, audit, and enforcement — all visible in one place. Stakeholder reports are generated from live data, not manually compiled. The spreadsheets and grey IT that each milestone progressively replaced are formally retired.

---

## Top risks

1. **No submission data API exists.** Caseworkers currently download CSV files. Building an API requires changes to how producers submit data — a major programme-level decision outside this team's control. Mitigation: M3 starts with CSV parsing while the case for an API is made.

2. **External data sharing agreements take time.** Free rider identification (M5a) depends on data from HMRC and other agencies. These agreements can take months to negotiate and may require legislative changes. Mitigation: start negotiations during M1, not M5a.

3. **Schemes team data comes through two channels.** The Schemes team receives data both through the system and through separate templates shared directly with scheme operators. A tool that only covers one channel leaves a gap. Mitigation: M2 Schemes-specific scope addresses this explicitly, with a decision on whether to ingest both sources or defer template data.

4. **Key-person dependency in grey IT.** A small number of people in IT cross-team support maintain the spreadsheets and scripts that multiple teams depend on. If they leave, critical tools break before replacements are ready. Mitigation: prioritise replacing the most fragile grey IT early and document dependencies.

5. **Enforcement teams may not want a tool.** Enforcement officers currently investigate manually and may prefer to keep doing so. Building enforcement case management without validating demand risks a solution looking for a problem. Mitigation: research with Civil Sanctions runs from M1 onwards, with a go/no-go decision before M5b build starts.

---

## What is not in this document

This is a summary for senior stakeholders. For full detail, see the [detailed roadmap](ROADMAP), [research plan](RESEARCH_PLAN), [risk register](RISK_REGISTER), [grey IT feature gaps](GREY_IT_FEATURE_GAPS), and [regulator teams and pain points](REGULATOR_TEAMS).
