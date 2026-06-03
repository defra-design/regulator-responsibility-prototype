# CoC - Prototyping brief

What we're going to build and test in the prototype. This document translates research findings and requirements into actionable design direction — principles, scope decisions, and themed feature areas.

Related documents: [Research findings](/docs/certificates-of-compliance/research/COC_RESEARCH_FINDINGS), [Requirements](/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS), [Process map](/docs/certificates-of-compliance/reference/COC_PROCESS_MAP), [Regulatory reference](/docs/certificates-of-compliance/overview/COC_OVERVIEW).

---

## Contents

- [Design principles](#design-principles)
- [Pain points to design around](#pain-points-to-design-around)
- [Automation opportunities](#automation-opportunities)
- [Scope decisions for prototyping](#scope-decisions-for-prototyping)
- [Prototype themes](#prototype-themes)
- [Questions to test in research](#questions-to-test-in-research)

---

## Design principles

Derived from the [research findings](/docs/certificates-of-compliance/research/COC_RESEARCH_FINDINGS). These should guide all CoC prototype design decisions.

1. **Obligation first, certificate second** — The review screen should lead with obligation data (per-material PRN/PERN status), not the certificate document. The certificate is a formality; the obligation is the substance.

2. **Portfolio view is the entry point** — Regulators need to see the whole cohort at a glance. The primary view is a filterable list of all organisations for a compliance year, showing submission status and obligation status side by side.

3. **Two compliance dimensions, always visible** — Procedural compliance (did they submit?) and substantive compliance (did they meet obligations?) must be shown separately and clearly. Never collapse them into a single status.

4. **Support both hands-on and hands-off regulators** — DAERA chases actively from September; NRW monitors passively until December. The interface must work for both approaches without forcing either workflow.

5. **Don't automate away judgement** — Automated reminders and auto-accept are useful, but the interface should preserve the regulator's ability to exercise discretion and apply their knowledge of individual producers.

6. **Design for the spike** — All certificates arrive at once after 31 January. The interface must support rapid triage — quick scanning, bulk status views, clear visual hierarchy.

7. **Single review page** — All data needed for a certificate decision (obligation, PRN evidence, approved person, compliance history, payments) must be on one page. No switching between systems or screens.

8. **Audit trail by default** — Every decision, query, and status change must be recorded with who, when, and why. Enforcement depends on defensible records.

---

## Pain points to design around

Problems in the current live service (RPD) that directly affect CoC review. Each pain point has a corresponding design response the prototype should demonstrate. From the process map's [pain points analysis](/docs/certificates-of-compliance/reference/COC_PROCESS_MAP#known-pain-points-in-the-current-service).

| Current problem | Impact on CoC review | Prototype response |
|---|---|---|
| RPD calculator cannot break down obligations by material | Caseworker can't verify certificate against per-material obligation | Show per-material obligation breakdown on the review page |
| RPD deletes data after 6 months — H1 data may be gone by review time | Caseworker can't verify obligation calculation | Show historical packaging data alongside current obligation |
| Re-submitted packaging data overwrites original — no audit trail | Obligation figure may not match what certificate was based on | Show re-submission history with version indicators |
| No single view combining all review data | Caseworker must switch between multiple screens and systems | Single review page with all data (principle 7) |
| Payment status in separate system | Can't check financial compliance alongside obligation compliance | Include payment status on the review page |
| Working from stale data snapshots | Decisions based on outdated information | Present data as live, not extracted |

---

## Automation opportunities

Ranked by confidence and risk, from the [research findings](/docs/certificates-of-compliance/research/COC_RESEARCH_FINDINGS).

| Opportunity | Confidence | Risk | Prototype approach |
|---|---|---|---|
| Automatically accept when all material obligations met | High | Low | Prototype both: auto-accepted state and manual review state. Test whether regulators trust auto-accept |
| Lock submissions after 31 January 23:59 | High | Low | Show locked state in prototype. Test edge case messaging for near-deadline submissions |
| Certificate/statement deadline prompt in UI | High | Low | Include deadline countdown or banner in portfolio view |
| Automated email reminders for obligation progress | Medium | Medium | Out of scope for prototype — but surface obligation progress data that would inform manual chasing |
| Predictive dashboard based on historical PRN patterns | Low | High | Out of scope for prototype — future-state |

---

## Scope decisions for prototyping

### Include in prototype

| Feature | Rationale |
|---|---|
| Portfolio dashboard (all organisations for a compliance year) | Primary entry point — principle 2. Needed for triage during the review spike |
| Single organisation review page | Core caseworker task — principle 7. Must bring together all data from [requirements](/docs/certificates-of-compliance/requirements/COC_REQUIREMENTS#data-requirements--single-organisation-review) |
| Accept action | Confirmed by both regulators. Simplest action to prototype |
| Query action with material-specific detail | Most common non-accept outcome in practice. Needs tracking |
| Cancel action with reason | Returns certificate to producer for resubmission (e.g., packaging data changed, time to purchase PRNs) |
| Per-material obligation breakdown | Directly addresses the biggest pain point (RPD calculator limitation) |
| Two-status display (procedural + substantive) | Research finding 4 — both dimensions must be visible |
| Non-submission identification | Post-deadline triage — who hasn't submitted? |
| Compliance history context | Risk-based review needs previous year data |

### Park for now

| Feature | Rationale |
|---|---|
| Reject action | Replaced by cancel — "cancel" is less final and better describes returning a certificate for correction |
| Public register fields | Important but out of scope for regulator prototype — this is a public-facing output |
| Power BI report | Separate deliverable aligned with data team — prototype focuses on RPD interface |
| Email notifications | RPD has no notification infrastructure. Prototype the trigger points but not the notification itself |
| Year rollover and archived views | Important but secondary to core review workflow. Add if time allows |
| Scheme per-member drill-down | Open question — don't know if member-level data is available |

---

## Prototype themes

### Theme 1: Portfolio dashboard

The entry point for all CoC work. A filterable, sortable list of all organisations for a compliance year.

**What to show:**
- Organisation name and type
- Submission status (submitted / not submitted / late)
- Obligation status (met / not met)
- Review status (not started / in progress / accepted / cancelled / queried)
- Counts and summary stats at the top

**What to test:**
- Can regulators quickly identify who needs attention?
- Does the two-status model (procedural + substantive) make sense?
- What filters and sort options do they reach for first?

### Theme 2: Single organisation review

All the data a caseworker needs to make a decision on one certificate, on one page.

**What to show:**
- Organisation identity and approved person
- Obligation per material (tonnes) with met/not met per material
- PRNs/PERNs acquired per material vs obligation
- Overall status
- Compliance history (previous years)
- Outstanding fees or payments
- Re-submission history for packaging data
- Contact details for follow-up
- Decision actions: accept, query, cancel

**What to test:**
- Is the information hierarchy right? What do they look at first?
- Is per-material breakdown the right level of detail, or do they want to drill deeper?
- How do they record a query — free text, structured, or both?

### Theme 3: Query and response tracking

Managing the back-and-forth when a certificate can't be immediately accepted.

**What to show:**
- Query record with specific materials and questions
- Response status (awaiting / received / insufficient)
- Return to review after response
- Escalation path if no response within a timeframe

**What to test:**
- How do regulators currently track queries? (email, spreadsheet, memory?)
- What information do they need to include in a query to the producer?
- When do they escalate — fixed timeframe or judgement call?

### Theme 4: Non-submission management

Identifying and acting on organisations that miss the 31 January deadline.

**What to show:**
- Filtered view of organisations with no submission after deadline
- Outreach recording (date contacted, method, response)
- Late submission acceptance into the review flow
- Escalation to enforcement

**What to test:**
- How quickly after 31 January do regulators start chasing non-submitters?
- Is there a standard chasing cadence or is it ad hoc?
- At what point does non-submission become an enforcement case?

---

## Questions to test in research

These are the key questions the prototype should help answer through usability testing with regulators (including EA and SEPA, who have not yet been researched).

### Portfolio view
1. Does the two-status model (procedural + substantive compliance) make sense to regulators?
2. What is the first thing a regulator looks for when they open the portfolio view?
3. What filters and sort options are most useful during the post-deadline review spike?

### Single review
4. Is the information hierarchy on the review page correct? What data do they check first?
5. Is per-material breakdown sufficient, or do they need to see individual PRN/PERN records?
6. Do regulators trust an auto-accepted certificate, or do they want to verify it themselves?

### Actions
7. How do regulators want to record a query — free text, pick from a list of reasons, or both?
8. When cancelling, what level of detail is needed in the reason returned to the producer?
9. What are the most common reasons for cancelling a certificate? (packaging data changed, time to purchase PRNs, other?)

### Process
10. How do EA and SEPA manage the review spike — same patterns as DAERA/NRW or different?
11. What does risk-based triage look like in practice? How do regulators decide which certificates to scrutinise?
12. How do regulators currently track their progress through the cohort?
