# Project Research Summary

**Project:** Regulator Responsibility Prototype — Certificate of Compliance (v2.0 milestone)
**Domain:** Regulatory compliance review workflow (GOV.UK Prototype Kit, internal caseworking tool)
**Researched:** 2026-03-16
**Confidence:** HIGH

## Executive Summary

This milestone adds a Certificate of Compliance (CoC) review workflow to the existing v3 prototype. After 31 January each year, regulators must process all incoming certificates as a cohort — triaging who submitted, who met obligations by material, and who needs enforcement action. The existing RPD service cannot support this: it has no single review view, no per-material obligation breakdown, and no portfolio-level triage. The prototype must demonstrate these capabilities to EA and SEPA regulators in research sessions.

The recommended approach is to build CoC as a standalone workflow within v3, using a portfolio dashboard as the entry point rather than the existing task queue model. The feature requires zero new npm dependencies — the existing GOV.UK Frontend v5.13.0, MoJ Frontend v8, and the established lib modules (`prn-obligations.js`, `companies-house.js`, `rbac.js`) cover everything needed. New code amounts to two new data files (`certificates.json`, `compliance-history.json`), one new lib module (`coc-portfolio.js`), four route modules, and approximately 12 views and includes.

The primary risk is structural: the two-status model (procedural submission status vs substantive obligation status) must never be collapsed into a single status field, and per-material obligation breakdowns must not be aggregated into a flat total. Both mistakes repeat the exact pain points regulators are experiencing in the current service and would undermine the purpose of the research. Getting the data model right in Phase 1 prevents costly rework across all subsequent phases.

---

## Key Findings

### Recommended Stack

No new dependencies are required. The existing stack handles every capability needed for CoC. MoJ Frontend v8 provides the critical caseworking UI patterns: `mojSortableTable` for triage-friendly portfolio sorting, `mojFilter` for status/type filtering, `mojTimeline` for the audit trail, and `mojIdentityBar` for persistent org context on the review page. GOV.UK Frontend v5.13.0 covers summary lists, tables, tags, warning text, and action pages.

**Core technologies (all unchanged):**
- GOV.UK Frontend v5.13.0 — standard government design system components (tables, tags, summary lists, warning text, notification banners)
- MoJ Frontend v8 — internal caseworking patterns not in GDS: sortable tables, filter panels, timeline, identity bar, page header actions
- GOV.UK Prototype Kit v13.18.1 — Express + Nunjucks + session management
- `app/lib/prn-obligations.js` — existing per-material obligation calculator, reused directly (no duplication)
- `app/lib/companies-house.js` and `app/lib/person-validator.js` — existing approved person validation, reused for signatory verification

**New utility modules to create:**
- `app/lib/coc-portfolio.js` — portfolio list building, stats calculation, filtering (pure functions)
- `app/utils/compliance-dates.js` — 3-year cycle date arithmetic (data year, compliance year, certification year, deadlines)

### Expected Features

**Must have (table stakes):**
- Portfolio dashboard with two-status model — procedural (submitted/not-submitted/late) and substantive (met/partial/not-met) as separate, independently filterable columns
- Per-material obligation breakdown on review page — one row per material (paper, glass, aluminium, steel, plastic, wood) with obligation tonnes, acquired tonnes, and met/not-met status
- PRN/PERN evidence vs obligation per material — what was required vs what was acquired, with accredited reprocessor (PRN) vs accredited exporter (PERN) distinction
- Single organisation review page — all data needed for a certificate decision on one page (obligation, evidence, approved person, compliance history, payment status, contact details)
- Accept, query, and reject actions — query must be material-specific; reject must record grounds; all update status with audit trail
- Approved person verification — signatory identity and Companies House directorship status (reuse v2 infrastructure)
- Non-submission identification — post-deadline filtered view of non-submitters with outreach recording
- Compliance year selector — each year has its own portfolio view

**Should have (differentiators):**
- Auto-accept indicator — show which certificates were auto-accepted (all materials met) vs triggered manual review; tests the automation hypothesis surfaced in regulator research
- Risk-based triage indicators — surface signals such as large obligations, compliance history issues, re-submitted packaging data
- Compliance history context — previous year outcomes (accepted/queried/rejected) for risk context on the review page
- Re-submission history with version indicators — shows when packaging data was re-submitted and the tonnage differences (addresses a confirmed current pain point)
- Payment status integration — outstanding fees alongside obligation compliance (partial reuse from v2)
- Progress tracking for team leads — certificates reviewed vs outstanding during the review spike
- Outreach recording detail — structured chasing cadence for non-submitters (date, method, response, next action)
- Deadline countdown banner — days to 31 January pre-deadline, or days overdue post-deadline

**Defer (later iteration):**
- Query response tracking and re-review — high complexity; test first whether the existing notes feature suffices
- Risk-based triage — build after EA/SEPA research confirms which signals regulators actually use
- Compliance history and re-submission history — require additional mock data; defer unless research confirms demand
- Detailed outreach recording — beyond simple date-contacted; defer if non-submission workflow is not a primary research focus

**Anti-features (do not build):**
- Cancel action — no confirmed use case from DAERA or NRW
- Enforcement workflow detail — enforcement policy under new civil sanctions is still in development; show escalation flag only
- Email notifications — no push notification infrastructure; show trigger points instead
- Scheme per-member drill-down — data availability is unknown and explicitly out of scope
- Producer or compliance scheme submission journey — regulator-facing prototype only; mock the submission

### Architecture Approach

CoC is not a task type in the v2 case management queue — it is a cohort review workflow with its own portfolio entry point. The architecture introduces a new `certificates.json` data file (separate from `submissions.json`) linked by orgId, four focused route modules under `routes/v3/`, and views in `views/v3/coc/`. Obligation calculation is delegated to the existing `prn-obligations.js` — no duplication. Certificate status mutations during a prototype session are stored in a session-based overlay (`v3-coc-updates` key) over the static JSON. All state changes must record an audit entry from the first action implementation.

**Major components:**
1. `certificates.json` — central data file: submission status, approved person, review status, query history, outreach history, self-declared compliance status; linked to `prn-obligations.json` by orgId
2. `lib/coc-portfolio.js` — pure functions: build portfolio list, calculate summary stats, apply filters and sorts
3. `routes/v3/coc-portfolio.js` — loads cohort for a compliance year, applies two-status model, renders portfolio dashboard
4. `routes/v3/coc-review.js` — enriches single org record with obligations, Companies House validation, compliance history, notes
5. `routes/v3/coc-actions.js` — POST handlers for accept/query/reject; session overlay pattern; session flags for success banners
6. `routes/v3/coc-non-submission.js` — filtered non-submitters list and outreach recording
7. `views/v3/coc/` — portfolio, review, accept, query, reject, non-submission, outreach pages
8. `views/v3/includes/` — obligation table, PRN evidence, compliance history, approved person, portfolio filters, stat cards

### Critical Pitfalls

1. **Collapsing the two-status model** — Using a single `cocStatus` field conflates procedural (did they submit?) with substantive (did they meet obligations?) compliance. These are different workflows: submitted-but-not-met needs query/reject; not-submitted needs outreach/enforcement. DAERA and NRW both confirmed this distinction is fundamental. Model two independent status fields from the start: `submissionStatus` and `obligationStatus`. Both must appear as separate columns on the portfolio with independent filter controls.

2. **Getting the three-year cycle wrong in mock data** — 2025 packaging data drives 2026 obligations, certified by 31 January 2027. Using the same year for data and obligations immediately undermines regulator trust in the prototype. Pick one concrete year triplet, document it in a code comment header, and label every date-related field explicitly (packaging data year, compliance year, certificate deadline).

3. **Per-material obligation treated as a flat total** — The regulations explicitly prohibit cross-material substitution (BR8). The current RPD service's inability to show per-material breakdowns is the single biggest pain point confirmed by both regulators. The data model must key obligations by material; the review page must show a row per material with independent met/not-met status. Never show a single aggregated progress indicator.

4. **Happy-path-only mock data** — If every organisation is fully compliant, the prototype cannot test triage, query, rejection, or enforcement escalation. Design the distribution explicitly: 60% met, 15% partial (some materials short), 10% not met, 10% not submitted, 5% resubmissions or queried. Include at least one near-miss (98% of obligation met) and one organisation whose self-declared status contradicts the calculated data.

5. **Session-only query state and missing audit trail** — The v2 session flag pattern handles one-shot actions but not the multi-step query lifecycle (send query, await response, re-review, accept/reject/re-query). Query state must be stored in the JSON data layer, not in session. Audit entries (who, when, what action, previous status) must be written from the very first action implementation — retrofitting them later requires touching every action endpoint.

---

## Implications for Roadmap

Based on combined research, the build follows a strict outside-in dependency chain: data model first, portfolio dashboard second, review page third, actions fourth, non-submission management fifth. Each phase is independently testable before the next begins.

### Phase 1: Data foundation and v3 setup

**Rationale:** Everything depends on the data model. Getting the two-status model, three-year cycle, per-material structure, and organisation distribution right now prevents rework across all subsequent phases. This is also where the v3 version boundary must be established correctly (separate layouts, routes, styles, new data files — sharing only stable lib/ modules).

**Delivers:** `certificates.json` (~25 orgs with realistic status distribution), `compliance-history.json`, v3 project setup (layout file, SCSS, route registration), `coc-portfolio.js` lib module, `compliance-dates.js` utility.

**Addresses:** Prerequisites for portfolio dashboard, review page, and non-submission management.

**Avoids:** Pitfall 1 (two-status collapse), Pitfall 2 (year cycle errors), Pitfall 4 (happy-path data only), Pitfall 5 (flat obligation totals), scheme vs producer conflation, missing "no data" state, version boundary leaks.

### Phase 2: Portfolio dashboard

**Rationale:** The portfolio is the primary entry point for all CoC work and validates the two-status model before any review or action work begins. Regulators need the cohort-level view first — NRW explicitly described starting from a portfolio report and drilling in. This phase is independently testable with research sessions even before the review page exists.

**Delivers:** `portfolio.njk`, MoJ sortable table with two-status columns, summary stat cards (submitted/outstanding/reviewed counts), MoJ filter panel (submission status, obligation status, org type), compliance year selector, `coc-stat-cards.njk` and `coc-portfolio-filters.njk` includes.

**Addresses:** Portfolio dashboard with two-status model (table stakes), submission status filtering (table stakes), non-submission identification prerequisite, progress tracking for team leads (differentiator), deadline countdown banner (differentiator).

**Avoids:** Flat list UI with no summary stats, no scheme/producer distinction in filters, missing "no data" state in portfolio display.

### Phase 3: Single organisation review page

**Rationale:** The core caseworker screen. Must be complete before actions can be built because all three actions are initiated from this page. The "all data on one page" design principle means this is the most complex single template — it must work correctly before it becomes the trigger for the action flows.

**Delivers:** `review.njk`, `coc-obligation-table.njk` (per-material breakdown table), `coc-prn-evidence.njk` (PRN/PERN evidence per material), `coc-approved-person.njk` (Companies House validation, reusing v2 infrastructure), `coc-compliance-history.njk`, MoJ identity bar, MoJ page header actions, action buttons (without POST handlers yet).

**Addresses:** Per-material obligation breakdown (table stakes), PRN/PERN evidence vs obligation (table stakes), approved person verification (table stakes), compliance history context (differentiator), payment status integration (differentiator).

**Avoids:** Aggregated obligations, session data bloat (load per-org only, not the full dataset), missing self-declared vs calculated status discrepancy display.

### Phase 4: Certificate actions (accept, query, reject)

**Rationale:** Actions complete the minimum viable review flow. Portfolio dashboard plus review page plus actions equals a testable prototype for user research sessions. The query action is the most common non-accept outcome in practice and requires the most careful design (material-specific, with an audit trail from day one to avoid a costly retrofit).

**Delivers:** `coc-actions.js` route module, `accept.njk` (confirmation panel), `query.njk` (material-specific query form with character count), `reject.njk` (rejection with reason), session overlay pattern for status mutations, audit trail entry structure written from the first action, success banner pattern using `v3-coc-` prefixed session flags to avoid collision with v2.

**Addresses:** Accept action (table stakes), query with material-specific detail (table stakes), reject with reason (table stakes), auto-accept indicator (differentiator — low effort once obligation data is confirmed working).

**Avoids:** Session-only query state (file-backed query persistence from day one), audit trail as an afterthought (every action writes an audit entry immediately).

### Phase 5: Non-submission management

**Rationale:** Post-deadline functionality that is important but independent of the core review flow. Can be developed and tested after the main workflow is stable. Enforcement must be kept as a simple escalation flag — enforcement policy under the new civil sanctions is still in development and building detail screens would be speculative.

**Delivers:** `coc-non-submission.js` route, `non-submission.njk` (filtered list of non-submitters with MoJ sortable table), `outreach.njk` (outreach recording form: date, method, response), enforcement escalation as a simple status change with reason field (no separate enforcement screens).

**Addresses:** Non-submission identification post-deadline (table stakes), outreach recording for non-submitters (differentiator), enforcement escalation trigger point without over-building the detail.

**Avoids:** Enforcement workflow over-built before enforcement policy is defined, task allocation patterns forced onto a cohort-based workflow.

### Phase Ordering Rationale

- **Data first:** `certificates.json` is the foundation everything reads. Rework in the data model propagates to every view. Define the status distribution before building any UI.
- **Outside-in:** Portfolio (list) before review (detail) before actions (mutations). Matches the user journey and allows independent testing at each layer.
- **Core before edge cases:** The submitted certificate review flow (phases 1-4) before non-submission management (phase 5). The review spike — all certificates arriving at once after 31 January — is the primary research scenario.
- **Reuse before build:** `prn-obligations.js`, `companies-house.js`, `person-validator.js`, `rbac.js`, and the notes/audit pattern all exist. The architecture leverages these rather than reimplementing.
- **Differentiators after table stakes:** Auto-accept indicator, compliance history, and payment status integration are low-effort additions once the core data and review page exist. They can be layered in during phases 3-4 without changing the phase order.

### Research Flags

Phases with well-documented patterns (skip research-phase for these):
- **Phase 1 (Data foundation):** Data model is fully specified. Two-status model, three-year cycle, per-material structure, and file organisation are all defined in ARCHITECTURE.md with concrete JSON schemas. No additional research needed.
- **Phase 2 (Portfolio dashboard):** MoJ sortable table, filter panel, and stat card patterns are well-established in v2. Design decisions are documented.
- **Phase 3 (Review page):** Companies House validation infrastructure exists and is documented. MoJ identity bar and page header actions are used in v2.
- **Phase 4 (Actions):** Session overlay pattern and session flag banner pattern are established in v2. Query model is specified in ARCHITECTURE.md.

Phases that may benefit from additional design thinking before build:
- **Phase 5 (Non-submission management):** The outreach recording structure (structured form vs free-text notes) and escalation trigger criteria are not fully resolved. FEATURES.md explicitly flags this as a research question: "do regulators want structured recording or free-text notes?" Consider a short design exploration before committing to the form structure.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Zero new dependencies. All technology decisions grounded in existing codebase analysis. MoJ Frontend v8 component inventory verified against project documentation. |
| Features | HIGH | Table stakes directly derived from two regulator research sessions (DAERA, NRW), COC_REQUIREMENTS.md user stories, and statutory basis (Regulations 40, 41, 56, Schedule 5). Differentiators are well-evidenced design decisions, not regulatory requirements. |
| Architecture | HIGH | Data model schemas fully specified. Route module pattern matches existing v2/v3 conventions exactly. Session overlay pattern is established. Reuse points (prn-obligations.js, companies-house.js) verified against existing code. |
| Pitfalls | HIGH | Critical pitfalls derived from cross-referencing domain research (confirmed pain points in current RPD service), regulatory requirements (BR8 cross-material prohibition), and existing codebase patterns (what the v2 task model does and does not support for cohort workflows). |

**Overall confidence:** HIGH

### Gaps to Address

- **Auto-accept criteria:** Both DAERA and NRW support automatic acceptance when all materials are met, but the thresholds for triggering manual review instead (history of issues, data anomalies, first-year producer) are not defined. Implement auto-accept indicator as a prototype hypothesis and surface the criteria question in research sessions with EA and SEPA.
- **Risk-based triage signals:** EA describes an "intelligence-led and risk-based approach" but specific risk signals are not documented. Build triage indicator feature only after EA/SEPA research confirms which signals regulators actually use.
- **Query response tracking depth:** Query is the most common non-accept outcome but how regulators want to track responses (structured workflow vs notes vs email) is unresolved. Start with a structured query model per ARCHITECTURE.md and test whether regulators want more or less structure.
- **Non-submission outreach structure:** Whether regulators want structured outreach recording (date, method, response, next action) or free-text notes is an open research question. Build structured recording but use research sessions to validate.
- **Glass sub-categories:** Schedule 5 splits glass into remelt and aggregate sub-targets with different regulatory implications. Treat as one material row in the prototype with a documented simplification note. Revisit if research reveals this matters to regulators.

---

## Sources

### Primary (HIGH confidence)

- `app/docs/COC_REQUIREMENTS.md` — functional requirements, user stories, business rules (BR7, BR8), data requirements, certificate actions, system constraints
- `app/docs/COC_RESEARCH_FINDINGS.md` — DAERA and NRW regulator behaviours, mental models, cross-regulator differences, compliance scheme specifics
- `app/docs/COC_PROCESS_MAP.md` — end-to-end user journeys, regulator work areas, data needs per task, known pain points
- `app/docs/COC_PROTOTYPING_BRIEF.md` — design principles, pain points mapped to prototype responses, scope decisions, themed feature areas
- `app/docs/COC_OVERVIEW.md` — regulatory reference: Regulations 40, 41, 56, Schedule 5, recycling targets, enforcement consequences
- `app/docs/MOJ_FRONTEND.md` — MoJ Frontend v8 component inventory and usage guidance
- `app/lib/prn-obligations.js` — existing obligation calculation patterns and reuse points
- `app/data/prn-obligations.json` — existing data structure for per-material obligations (18 orgs)
- `app/routes/v2/` — established route module pattern, session flag pattern, action handler conventions
- `CLAUDE.md` — architecture principles, versioned structure, coding conventions, separation of concerns rule
- `.planning/PROJECT.md` — milestone scope, out-of-scope decisions, constraints

### Secondary (MEDIUM confidence)

- `app/docs/PEPR_GUIDANCE.md` — pEPR submission rules and annual cycle timing (used to verify three-year cycle dates)
- `app/docs/PRN_OBLIGATIONS.md` — PRN/PERN recycling targets by material 2025-2027
- [EA packaging producer responsibility monitoring plan 2024](https://www.gov.uk/government/publications/packaging-producer-responsibility-monitoring-2024/packaging-producer-responsibility-monitoring-plan-2024) — risk-based approach to regulation
- [Schedule 5 — Recycling obligation targets (2024 Regulations)](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made) — per-material targets statutory basis

### Tertiary (LOW confidence / design hypotheses)

- Auto-accept threshold criteria — inferred from regulator research that auto-accept is desirable but criteria for manual review triggers are not specified; needs validation with EA and SEPA
- Risk-based triage signal list — EA describes the approach in monitoring plan but specific signals are unknown; key research question for upcoming sessions
- Non-submission outreach recording structure — open research question on structured vs free-text preference; build structured first, validate in research

---

*Research completed: 2026-03-16*
*Ready for roadmap: yes*
