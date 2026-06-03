# [WIP] Caseworking roadmap

> **This is a document exploring how we could deliver caseworking capabilities - it is not an approved roadmap. NOT FOR OFFICIAL USE**

---

## Summary

This roadmap is based on [pain points reported by regulator teams](/docs/caseworking/reference/CW_REGULATOR_TEAMS) and the [grey IT feature gaps](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS) they have built to work around them.

This system replaces the spreadsheets and workarounds that Environment Agency (EA) and Northern Ireland Environment Agency (NIEA) staff use to manage extended producer responsibility (EPR) casework. Both regulators are equal users from the start — EA operates team-based task queues across 8+ specialist teams, NIEA is a smaller regulator where caseworkers own individual producers.

The service supports two fundamentally different kinds of regulatory work:

- **Transactional work** — a submission arrives, a caseworker reviews it, approves or rejects. Queue-based, minutes per task.
- **Investigative work** — a signal is detected, context is gathered from multiple sources, a picture is built over time, and a decision is escalated. Non-linear, collaborative, days to months per case.

The roadmap delivers known value for transactional teams first ([Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments), [Direct Producers](/docs/caseworking/reference/CW_REGULATOR_TEAMS#direct-registrants-team), [Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team)), while running parallel research into investigative teams. Each milestone widens scope only when the previous one is validated.


| Milestone | What it delivers | Teams affected | Grey IT replaced | Key pain points addressed |
|-----------|-----------------|----------------|------------------|--------------------------|
| M0 | Task list, self-assign, approve and reject | [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments), NIEA | [F1](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#1-workflow-and-case-management) (workflow and case management) | [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments) track caseload in spreadsheets; NIEA caseworkers maintain personal spreadsheets for "their own" producers |
| M1 | Automated Companies House checks, submission history, re-submission tracking, team lead resource planning | [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments), NIEA | [F5](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#5-re-submission-audit-trail) (re-submission audit trail), [F7](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#7-companies-house-and-fame-data-integration) (Companies House checks) | [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments) manually validate Companies House data; re-enrolment issues with emails and Org IDs |
| M2 — core scaling | SLAs, batch actions, search across all submission types | Enrolments, [Direct Producers](/docs/caseworking/reference/CW_REGULATOR_TEAMS#direct-registrants-team), [Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team), NIEA | [F1](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#1-workflow-and-case-management) (remaining teams' workflow spreadsheets) | [Direct Producers](/docs/caseworking/reference/CW_REGULATOR_TEAMS#direct-registrants-team) spend majority of time supporting producers with service issues; workflow spreadsheets duplicated across teams |
| M2 — Schemes-specific | Payment integration, scheme member management, dual-channel data | Schemes | [F6](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#6-payment-and-finance-integration) (payment and finance), [F13](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#13-scheme-member-management) (scheme member management) | [Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team) manage fee calculations in a separate offline process due to CSO-specific issues with the RPD calculator |
| M3 | View and check submission data in the service, organisation overview, anomaly flags, year-on-year comparison | Direct Producers, Schemes, [Data and Risk Profiling](/docs/caseworking/reference/CW_REGULATOR_TEAMS#data-and-risk-profiling) | [F3](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#3-organisation-overview-page) (organisation overview), [F4](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#4-historical-data-retention-and-comparison) (historical data retention) | [Data and Risk Profiling](/docs/caseworking/reference/CW_REGULATOR_TEAMS#data-and-risk-profiling) limited by 6-month data retention; RPD reports don't support cross-checks or complex analysis |
| M4 | Compliance monitoring dashboards, obligation calculator, structured data export, certificate of compliance reviews | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance), Direct Producers, Schemes, Data and Risk Profiling, [Civil Sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions), [IT cross-team support](/docs/caseworking/reference/CW_REGULATOR_TEAMS#it--cross-team-support) | [F2](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#2-dashboard-and-management-reporting) (dashboards and reporting), [F8](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#8-live-data-and-single-source-of-truth) (live data — dashboards layer), [F12](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#12-obligation-calculation-tool) (obligation calculator) | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance) use manual Excel trackers with stale downloaded snapshots; [Civil Sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions) obligations calculator can't break down data correctly; [IT cross-team support](/docs/caseworking/reference/CW_REGULATOR_TEAMS#it--cross-team-support) maintain multiple grey IT tools with key-person risk |
| M5a | Drop-off detection, free rider identification, outreach tracking | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance) (drop-offs and free riders function) | [F9](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#9-compliance-investigation-tooling) (compliance investigation tooling) | [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance) spend most time identifying data errors rather than investigating non-compliant producers; manually identifying anomalies |
| M5b | Risk profiling, audit management, enforcement case management, public register reporting — sequenced across three teams | Data and Risk Profiling, then [Audits](/docs/caseworking/reference/CW_REGULATOR_TEAMS#audit), then Civil Sanctions | [F9](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#9-compliance-investigation-tooling) (investigation tooling), [F10](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#10-audit-visit-management) (audit visits), [F11](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#11-public-register-and-enforcement-reporting) (public register reporting) | [Audit](/docs/caseworking/reference/CW_REGULATOR_TEAMS#audit) lost ability to upload reports per producer (was on NPWD); finding correct contact details across address types; Civil Sanctions can't run public register reports or get trend data over time |
| M6 | Full lifecycle visibility, cross-team collaboration, stakeholder reporting | All teams | All remaining grey IT | All teams work from stale snapshots and duplicated spreadsheets; IT cross-team support working with data that is never up to date; risk that key tools are maintained by a few people |

**Foundation running alongside all milestones:** [F8](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#8-live-data-and-single-source-of-truth) (live data and single source of truth). Every milestone reduces reliance on exported snapshots and spreadsheet copies. By M6, all teams work from live data.

---

## What each milestone delivers

### M0: Replace the allocation spreadsheet

Caseworkers in the [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments) team get a task list showing what is allocated to them, can pick up unallocated work, and approve or reject submissions. This replaces the most-used spreadsheet — the one every caseworker checks at the start of every session ([F1](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#1-workflow-and-case-management)). NIEA caseworkers get a personal workspace showing their assigned producers.

### M1: Automated person checks and resource planning

The system checks approved persons against Companies House automatically ([F7](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#7-companies-house-and-fame-data-integration)), so caseworkers review results instead of looking people up manually. Team leads get workload views and can distribute tasks before submission deadlines cause backlogs. Submission history and re-submission tracking ([F5](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#5-re-submission-audit-trail)) give caseworkers the context they currently piece together from multiple spreadsheets.

### M2: Scale to all submission-processing teams

The patterns proven with [Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS#enrolments) now work for [Direct Producers](/docs/caseworking/reference/CW_REGULATOR_TEAMS#direct-registrants-team) and [Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team). This has two parts. Core scaling gives all three teams configurable deadlines, batch actions, and cross-team search. Schemes-specific work tackles payment integration ([F6](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#6-payment-and-finance-integration)), fee calculations (currently managed offline due to problems with the existing calculator), scheme member tracking ([F13](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#13-scheme-member-management)), and data the Schemes team receives outside the system through separate templates.

### M3: Check submission data without downloading spreadsheets

Caseworkers see registration and packaging data directly in the service instead of downloading CSV files. Each organisation gets an overview page ([F3](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#3-organisation-overview-page)) bringing together submissions, compliance status, and key details in one place. The system flags anomalies — arithmetic errors, missing materials, significant year-on-year changes — so caseworkers know where to focus. This requires historical data retention ([F4](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#4-historical-data-retention-and-comparison)) as a pre-requisite, since year-on-year comparison needs access to previous years' submissions.

### M4: Spot problems early

The tool moves from processing what arrives to monitoring all organisations and surfacing risks. Building on the organisation overview from M3, caseworkers now see compliance trends, obligations, and payment status alongside submission data. Team leads see which organisations need attention. The obligation calculator ([F12](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#12-obligation-calculation-tool)) gives [Civil Sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions) enforcement-grade breakdowns by material. [Data and Risk Profiling](/docs/caseworking/reference/CW_REGULATOR_TEAMS#data-and-risk-profiling) get structured data export to replace their R scripts and raw data pipelines. [IT cross-team support](/docs/caseworking/reference/CW_REGULATOR_TEAMS#it--cross-team-support) stop maintaining bespoke reporting tools.

### M5a: Find producers who should be registered

The [Compliance](/docs/caseworking/reference/CW_REGULATOR_TEAMS#compliance) team's drop-offs and free riders function gets tools to compare this year's register against last year (drop-off detection) and cross-reference external data to find organisations that meet the threshold but have not registered (free rider identification — [F9](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#9-compliance-investigation-tooling)). Outreach is tracked from first contact to resolution.

### M5b: Risk, audit, and enforcement

Three teams are covered in sequence — not delivered all at once. Research during earlier milestones determines the order. [Data and Risk Profiling](/docs/caseworking/reference/CW_REGULATOR_TEAMS#data-and-risk-profiling) need risk scoring from multiple signals ([F9](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#9-compliance-investigation-tooling)). [Audits](/docs/caseworking/reference/CW_REGULATOR_TEAMS#audit) need visit planning, finding preparation, and follow-up tracking ([F10](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#10-audit-visit-management)) — capabilities lost in the move from the previous NPWD system. [Civil Sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions) need enforcement case management with evidence quality that holds up in legal proceedings, plus public register reporting ([F11](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#11-public-register-and-enforcement-reporting)) they previously relied on.

### M6: One system

All teams work in one tool. A registration approved in M0 flows through data checking, compliance monitoring, audit, and enforcement — all visible in one place. Stakeholder reports are generated from live data ([F8](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS#8-live-data-and-single-source-of-truth)), not manually compiled. The spreadsheets and grey IT that each milestone progressively replaced are formally retired.

---

## Top risks

1. **No submission data API exists.** Caseworkers currently download CSV files. Building an API requires changes to how producers submit data — a major programme-level decision outside this team's control. Mitigation: M3 starts with CSV parsing while the case for an API is made.

2. **External data sharing agreements take time.** Free rider identification (M5a) depends on data from HMRC and other agencies. These agreements can take months to negotiate and may require legislative changes. Mitigation: start negotiations during M1, not M5a.

3. **[Schemes](/docs/caseworking/reference/CW_REGULATOR_TEAMS#schemes-team) team data comes through two channels.** The Schemes team receives data both through the system and through separate templates shared directly with scheme operators. A tool that only covers one channel leaves a gap. Mitigation: M2 Schemes-specific scope addresses this explicitly, with a decision on whether to ingest both sources or defer template data.

4. **Key-person dependency in grey IT.** A small number of people in [IT cross-team support](/docs/caseworking/reference/CW_REGULATOR_TEAMS#it--cross-team-support) maintain the spreadsheets and scripts that multiple teams depend on. If they leave, critical tools break before replacements are ready. Mitigation: prioritise replacing the most fragile grey IT early and document dependencies.

5. **Enforcement teams may not want a tool.** Enforcement officers currently investigate manually and may prefer to keep doing so. Building enforcement case management without validating demand risks a solution looking for a problem. Mitigation: research with [Civil Sanctions](/docs/caseworking/reference/CW_REGULATOR_TEAMS#civil-sanctions) runs from M1 onwards, with a go/no-go decision before M5b build starts.

---

## What is not in this document

This is a summary for senior stakeholders. For full detail, see the [detailed roadmap](/docs/caseworking/overview/CW_ROADMAP), [research plan](/docs/caseworking/research/CW_RESEARCH_PLAN), [risk register](RISK_REGISTER), [grey IT feature gaps](/docs/caseworking/research/CW_GREY_IT_FEATURE_GAPS), and [regulator teams and pain points](/docs/caseworking/reference/CW_REGULATOR_TEAMS).
