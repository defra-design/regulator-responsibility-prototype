# Feature Landscape

**Domain:** Certificate of compliance review workflow for pEPR regulator prototype
**Researched:** 2026-03-16
**Milestone:** v2.0 -- Certificate of Compliance

---

## Table Stakes

Features regulators expect from any CoC review tool. Missing these means the prototype fails to demonstrate the core workflow. Derived from COC_REQUIREMENTS.md user stories, COC_RESEARCH_FINDINGS.md behaviours, and COC_PROTOTYPING_BRIEF.md scope decisions.

| Feature | Why Expected | Complexity | Dependencies | Notes |
|---------|--------------|------------|--------------|-------|
| Portfolio dashboard with two-status model | Regulators need the full cohort at a glance after 31 January. DAERA described checking compliance "at a glance." NRW starts from a report-level overview. The two-status model (procedural: did they submit? substantive: did they meet obligations?) was explicitly identified in kick-off sessions and must never be collapsed into a single status. | Medium | New CoC data model with per-org submission and obligation status | Entry point for all CoC work. Filterable/sortable list of all orgs for a compliance year. Show summary stats at the top (counts of submitted/not submitted, met/not met, reviewed/outstanding). |
| Per-material obligation breakdown on review page | The biggest pain point in the current RPD service: the calculator cannot break down obligations by material. Schedule 5 mandates per-material compliance -- surplus PRNs for one material cannot substitute for another (BR8). Both DAERA and NRW described checking "tally of obligation, PRNs to buy, PRNs accepted, always at material level." | Medium | Mock obligation data keyed by orgId with per-material tonnes (obligation vs acquired) for 6 materials | 6 materials: paper/card, glass, aluminium, steel, plastic, wood. Show obligation tonnes, acquired tonnes, met/not met per material row. This is the core of the review page. |
| PRN/PERN evidence vs obligation per material | Caseworker must verify that PRNs/PERNs acquired match the calculated obligation per material (process map step 3.4). Only PRNs/PERNs count as evidence (BR9, Regulation 40(2)). | Medium | Obligation data + mock PRN evidence records | Show acquired vs required per material with clear met/not met indicator. Accredited reprocessor (PRN) vs accredited exporter (PERN) distinction. |
| Single organisation review page | Design principle 7: all data needed for a certificate decision must be on one page. Current pain point is switching between multiple systems. Requirements list 12 data items the caseworker needs (org identity, obligation per material, PRN evidence, approved person, compliance history, fees, re-submissions, contact details). | High | All data sources consolidated: obligations, PRN evidence, org details, persons, payments, history | This is the most complex page. Must bring together obligation data, PRN evidence, approved person verification, compliance history, payment status, and re-submission history. |
| Accept action | Confirmed by both regulators as straightforward -- obligation met, certificate confirmed. Record outcome, update status, close task (user story 6). Both DAERA and NRW supported automatic acceptance when all materials met, but manual accept must also exist. | Low | Review page complete, status update logic | Record who accepted, when, update org compliance status. |
| Query action with material-specific detail | The most common non-accept outcome in practice (research findings). Must specify which material(s) have shortfall or what information is missing. Task remains open awaiting response (user story implied, process map step 3.7). | Medium | Review page complete, query tracking data model | Must support material-specific queries (e.g., "plastic shortfall of 12 tonnes"). Record query, track response status (awaiting/received/insufficient). |
| Reject action with reason | Needed for pre-deadline (reopens submission) and post-deadline (final) scenarios. Must record grounds with evidence trail for enforcement (user stories 9-10). | Low | Review page complete, status update logic | Rejection reason is free text. Post-deadline rejection is final; pre-deadline allows resubmission. |
| Approved person verification | Certificate must be signed by a validly appointed approved person (Regulation 41(1)(a)). Caseworker checks signatory identity and Companies House directorship status (process map step 3.5). | Low | Existing Companies House validation from v2 (`lib/companies-house.js`, `lib/person-validator.js`) | Reuse existing CH validation infrastructure. Show person name, role, and validation status on review page. |
| Submission status filtering (submitted / not submitted / late) | Post-deadline, regulators need to quickly separate who has submitted from who hasn't. This is the procedural compliance dimension. Non-submitters need immediate outreach (stage 6 of process map). | Low | Portfolio dashboard data model with submission dates | Filter/sort on portfolio dashboard. "Not submitted" after 31 January = non-submission requiring action. |
| Non-submission identification post-deadline | After 31 January, regulators must identify organisations with no certificate submitted and begin outreach. Failure to submit is a criminal offence (Regulation 115(3)). This is a distinct workflow from certificate review. | Medium | Portfolio dashboard with submission status, outreach tracking data | Filtered view showing only non-submitters. Must support recording outreach attempts (date, method, response). Late submissions enter normal review flow. |
| Compliance year selector | Each compliance year needs its own view (system constraint from kick-off sessions). Regulators review one year at a time. | Low | Data model supports year parameter | Simple year dropdown or selector. Default to current compliance year. |

## Differentiators

Features that go beyond basic review and would make the prototype more compelling for user research with EA and SEPA. Not expected by users, but valued if present.

| Feature | Value Proposition | Complexity | Dependencies | Notes |
|---------|-------------------|------------|--------------|-------|
| Auto-accept indicator for fully met certificates | Both DAERA and NRW explicitly supported automatic acceptance when all material obligations are met. NRW recommended it. Showing which certificates could be auto-accepted (and which triggered manual review) tests a key automation hypothesis. | Low | Obligation calculation logic, threshold criteria for manual review triggers | Show "Auto-accepted" tag on portfolio and review page. Define manual review triggers: history of issues, data anomalies, first-year producer. Test whether regulators trust it. |
| Risk-based triage indicators | The EA describes an "intelligence-led and risk-based approach" -- not every certificate gets the same scrutiny. Surfacing risk signals (larger obligations, history of issues, re-submitted packaging data, first-year producer) helps regulators prioritise during the post-deadline spike. | Medium | Compliance history data, re-submission flags, obligation size ranking | Could be a risk score, priority flag, or visual indicator. Test what signals regulators actually use for triage. Key research question for EA/SEPA. |
| Compliance history context | Repeat offenders need different regulatory treatment than first-time shortfalls. Showing previous year outcomes (accepted, rejected, queried) gives risk context for the current review. | Medium | Mock historical data (previous year certificate outcomes per org) | Summary on review page: "2024: Accepted. 2023: Queried (plastic shortfall)." DAERA described using historical knowledge of individual producer patterns. |
| Re-submission history with version indicators | Current pain point: re-submitted packaging data overwrites the original with no audit trail, meaning the obligation figure may not match what the certificate was based on. Showing version history makes this transparent. | Medium | Mock re-submission data (original vs re-submitted tonnages) | Show on review page: "Packaging data re-submitted 3 times. Original: 120t plastic. Current: 145t plastic." Directly addresses a critical pain point. |
| Payment status integration | Payment status currently lives in a separate system. Including it on the review page gives the full financial compliance picture alongside obligation compliance. | Low | Mock payment data (outstanding fees, payment status) | Already partially built in v2 (`includes/org-payments.njk`). Extend for CoC context: outstanding registration fees, waste disposal fees. |
| Progress tracking for team leads | Team leads need to see how many certificates have been reviewed vs outstanding. "Reviewed 47 of 120 certificates" with progress bar and summary stats. | Low | Review status tracking across all orgs | Extend portfolio dashboard stats section. Shows team throughput during the review spike. |
| Outreach recording for non-submitters | Beyond identifying non-submitters, record the chasing history: date contacted, method (email/phone), response received, next action. DAERA described "email and email and email and phone until they bought their PRNs." | Medium | Outreach data model (date, method, response, next action per org) | Builds the audit trail needed for enforcement escalation. Test whether regulators want structured recording or free-text notes. |
| Deadline countdown / banner | Portfolio view shows countdown to 31 January during the approach period, switching to "X days overdue" after deadline. Helps regulators contextualise urgency. | Low | Date calculation | Simple banner or stat card. System constraint: must be available by 1 December (regulators begin chasing from December). |
| Certificate vs statement distinction | Compliance schemes submit a "statement of compliance" (Regulation 56), not a "certificate." The review page should use correct terminology based on org type and show aggregate obligations across scheme members. | Low | Org type data (direct producer vs compliance scheme) | Terminology matters for regulatory accuracy. Schemes "never fail" to meet obligations (DAERA) so their review is lighter-touch. |
| Query response tracking and re-review | After a query, track whether the producer responded, what they provided, and route the case back to the caseworker for re-review. Manage the full query lifecycle. | High | Query data model with response status, re-review routing | Process map steps 3.9-3.9a. Most complex workflow after the review page itself. Test whether structured tracking is needed or if existing notes feature suffices. |

## Anti-Features

Features to explicitly NOT build. Based on PROJECT.md out-of-scope decisions, research findings, and prototyping brief scope decisions.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Cancel action | Neither DAERA nor NRW identified a real-world scenario. Both described it as "seems redundant." The only edge case (obligation changes after acceptance due to data resubmission) is rare and unresolved. | Park entirely. Revisit only if EA/SEPA research reveals a confirmed use case. |
| Public register fields | Important but out of scope for regulator prototype. Public register is a public-facing output, not part of the caseworker workflow. | Note that the review page data feeds the public register, but don't build register-facing views. |
| Power BI report | Separate deliverable aligned with data team. The prototype focuses on the RPD interface, not reporting tools. | The portfolio dashboard partially addresses the same need. Document what fields a report would need. |
| Email notifications | RPD has no push notification infrastructure. Building notification UI adds complexity without testing the core review workflow. | Show notification trigger points (e.g., "Acceptance notification would be sent here") but don't build notification content or delivery. |
| Scheme per-member drill-down | Unknown whether member-level data will be available. Compliance schemes submit aggregate obligations, not per-member breakdowns. | Show scheme-level aggregate only. Flag as research question: "Can caseworkers drill into per-member breakdowns?" |
| Producer/CS submission journey | Separate workstream. The prototype is regulator-facing only. | Assume certificates arrive as data in the system. Mock the submission, don't build the submission form. |
| Enforcement workflow detail | Enforcement policy under new civil sanctions is still in development. Building detailed enforcement UI would be speculative. | Show escalation trigger points and record the decision to escalate, but don't build the enforcement case management flow. |
| Automated enforcement actions | PROJECT.md established "flag mismatches, don't auto-reject." Same principle applies: the prototype flags non-compliance, the regulator decides on enforcement. | Surface status and provide escalation paths. Regulator retains all decision authority. |
| Year rollover and archived views | Important for production but secondary to core review workflow in a prototype. | Support a compliance year selector but don't build year-to-year rollover logic or archiving. |
| Submission lock after 31 January | Kick-off sessions agreed in principle, but edge cases (submissions arriving minutes after deadline) are unresolved. This is a system constraint, not a caseworker workflow concern. | Display whether a submission was on time or late. Don't implement lock logic in the prototype. |
| Glass re-melt sub-target tracking | Schedule 5 includes separate glass re-melt and aggregate sub-targets. Too granular for initial prototype. | Treat glass as a single material category. Add sub-targets later if research shows demand. |

## Feature Dependencies

```
New CoC data model (mock JSON files)
  |
  +---> Portfolio dashboard
  |       |
  |       +---> Two-status model (procedural + substantive)
  |       |       |
  |       |       +---> Submission status filtering
  |       |       |
  |       |       +---> Non-submission identification (post-deadline)
  |       |               |
  |       |               +---> Outreach recording (differentiator)
  |       |
  |       +---> Summary stats (counts of submitted/met/reviewed)
  |       |       |
  |       |       +---> Progress tracking for team leads (differentiator)
  |       |
  |       +---> Risk-based triage indicators (differentiator)
  |       |
  |       +---> Compliance year selector
  |
  +---> Single organisation review page
  |       |
  |       +---> Per-material obligation breakdown (table stakes)
  |       |       |
  |       |       +---> PRN/PERN evidence vs obligation (table stakes)
  |       |
  |       +---> Approved person verification
  |       |       |
  |       |       +---> Reuse v2 Companies House validation
  |       |
  |       +---> Compliance history context (differentiator)
  |       |
  |       +---> Re-submission history (differentiator)
  |       |
  |       +---> Payment status (differentiator, partial reuse from v2)
  |       |
  |       +---> Certificate actions
  |               |
  |               +---> Accept (table stakes)
  |               |       |
  |               |       +---> Auto-accept indicator (differentiator)
  |               |
  |               +---> Query with material detail (table stakes)
  |               |       |
  |               |       +---> Query response tracking (differentiator)
  |               |
  |               +---> Reject with reason (table stakes)

Existing v2 infrastructure (reusable)
  |
  +---> Companies House validation (lib/companies-house.js, lib/person-validator.js)
  +---> Payment details include (views/v2/includes/org-payments.njk)
  +---> Notes feature (routes/v2/notes.js) -- may inform query/audit trail pattern
  +---> Stat cards pattern (v2-dashboard-summary CSS)
  +---> Tag styling and status patterns
```

Key dependency chain: CoC data model --> portfolio dashboard --> review page --> actions. Everything flows from the data model.

## MVP Recommendation

Prioritise these for the v2.0 milestone. Ordered by dependency chain and impact on user research:

1. **CoC data model** (mock JSON files) -- everything depends on this. Per-org obligation data with per-material breakdown, submission status, review status. 15-25 organisations with realistic spread across statuses.

2. **Portfolio dashboard with two-status model** -- primary entry point. Filterable list showing submission status (procedural) and obligation status (substantive) side by side. Summary stats at top. Tests the core triage hypothesis with EA/SEPA.

3. **Single organisation review page** -- the core caseworker screen. Per-material obligation breakdown, PRN/PERN evidence, approved person, overall status. All data on one page. Directly addresses the biggest pain point (no single view in current RPD).

4. **Accept, query, and reject actions** -- minimum viable certificate actions. Accept records outcome. Query specifies material shortfall. Reject records grounds. All update status on portfolio dashboard.

5. **Non-submission identification** -- filtered portfolio view showing non-submitters post-deadline. Minimum outreach recording (date contacted). Tests the non-submission workflow with regulators.

6. **Auto-accept indicator** -- low effort once obligation data exists. Tests the most promising automation opportunity identified in research. Show which certificates were auto-accepted vs manually reviewed.

Defer:
- **Query response tracking and re-review**: High complexity. Test whether structured tracking is needed or if the existing notes pattern suffices. Add in a follow-up iteration if research confirms demand.
- **Risk-based triage indicators**: Medium complexity. Research question for EA/SEPA -- we don't yet know what signals they use for triage. Build after learning from research.
- **Compliance history**: Requires additional mock data for previous years. Add if research shows regulators need trend context for decisions.
- **Re-submission history**: Addresses a real pain point but adds data model complexity. Defer unless packaging data re-submission is common enough to surface in research sessions.
- **Outreach recording detail**: Beyond simple "date contacted" -- structured recording of chasing cadence, method, response. Build if non-submission management proves to be a significant workflow in EA/SEPA.
- **Progress tracking for team leads**: Low complexity but secondary to the caseworker review flow. Add once core features are stable.

## Confidence Assessment

| Area | Confidence | Reason |
|------|------------|--------|
| Table stakes features | HIGH | Directly derived from COC_REQUIREMENTS.md user stories, COC_RESEARCH_FINDINGS.md observed behaviours, and COC_PROTOTYPING_BRIEF.md confirmed scope decisions. Two regulators (DAERA, NRW) validated the core workflow. |
| Two-status model | HIGH | Explicitly identified in kick-off sessions and required for public register (COC_REQUIREMENTS.md). Clear regulatory basis: procedural compliance (Reg 41(2) deadline) vs substantive compliance (Reg 40 obligations met). |
| Per-material breakdown | HIGH | Statutory requirement (Schedule 5, BR8). Biggest pain point confirmed by both regulators. Cross-material substitution explicitly prohibited. |
| Anti-features (cancel, public register, enforcement detail) | HIGH | Cancel: both regulators said "seems redundant." Public register and enforcement: explicitly out of scope in PROJECT.md and prototyping brief. |
| Auto-accept opportunity | MEDIUM | Both DAERA and NRW support it, but criteria for triggering manual review instead are undefined. EA/SEPA views unknown. Design decision, not regulatory requirement. |
| Risk-based triage | MEDIUM | EA describes risk-based approach in published monitoring plan, but specific criteria and signals are not documented. Key research question for EA/SEPA sessions. |
| Non-submission workflow | MEDIUM | Process map documents it (stage 6), but real-world frequency and regulator response cadence varies. DAERA chases actively; NRW is hands-off. EA/SEPA patterns unknown. |
| Query response tracking | LOW | Query is the most common non-accept outcome (research finding), but how regulators want to track responses (structured vs notes vs email) is unresolved. No current tooling exists for comparison. |

## Sources

- COC_OVERVIEW.md -- Regulatory reference covering Regulations 40, 41, 56, Schedule 5
- COC_REQUIREMENTS.md -- Functional requirements, user stories, business rules, data requirements
- COC_PROCESS_MAP.md -- End-to-end user journeys with regulator work areas and pain points
- COC_RESEARCH_FINDINGS.md -- DAERA and NRW regulator behaviours, mental models, cross-regulator differences
- COC_PROTOTYPING_BRIEF.md -- Design principles, scope decisions, prototype themes, research questions
- PRN_OBLIGATIONS.md -- Material categories, recycling targets, obligation calculation
- [Schedule 5 -- Recycling obligation targets (2024 Regulations)](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made)
- [EA packaging producer responsibility monitoring plan 2024](https://www.gov.uk/government/publications/packaging-producer-responsibility-monitoring-2024/packaging-producer-responsibility-monitoring-plan-2024)
- Existing v2 codebase analysis: Companies House validation, payment details, notes feature, dashboard patterns
