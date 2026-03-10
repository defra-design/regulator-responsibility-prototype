# Project Research Summary

**Project:** pEPR Regulator Prototype v1.2 -- PRN Obligation Tracking
**Domain:** Case management extension for UK packaging recycling compliance monitoring
**Researched:** 2026-03-10
**Confidence:** HIGH

## Executive Summary

PRN obligation tracking integrates into the existing v2 case management prototype as a new data layer and task type, not a separate feature. The existing stack (GOV.UK Prototype Kit, Express, Nunjucks, GOV.UK/MoJ Frontend) already provides everything needed -- no new dependencies required. The core work is: a new JSON data file for mock obligation data, a pure-function calculator module for RAG status, and integration into the existing task pipeline and organisation view. Every pattern needed (SLA thresholds, task builders, session flags, team routing, allocation) already exists in the codebase and can be extended rather than reinvented.

The recommended approach treats PRN obligations as a fundamentally different data domain from submissions. Submissions are event-driven (someone submits something); obligations are state-driven (an organisation either has or has not met its recycling evidence target). This distinction must be maintained in the data model (separate JSON file), the calculation logic (separate lib module), and the UI (distinct status vocabulary and visual treatment). The two domains connect through the task pipeline: when an organisation's RAG status hits amber or red, a "Chase PRN evidence" task is generated and flows through the existing dashboard, allocation, and team filtering infrastructure.

The primary risks are: (1) confusing PRN obligation status with existing submission priority indicators if they share the same visual vocabulary, (2) date simulation -- mock data with hardcoded dates will show unrealistic RAG states unless the prototype uses an injectable simulated date, and (3) the allocation system silently failing for PRN chase tasks if they lack the synthetic reference numbers the allocation key format expects. All three are preventable with upfront data model decisions before any UI work begins.

## Key Findings

### Recommended Stack

No new dependencies. The existing stack handles all PRN requirements. Date arithmetic uses helpers already in `case-management.js`. RAG thresholds follow the existing `sla-config.json` pattern. Dashboard rendering uses `govukTag` colour classes already in use.

**Core technologies (unchanged):**
- GOV.UK Prototype Kit 13.18.1: application framework -- no changes
- GOV.UK Frontend 5.13.0: UI components (tags for RAG, tables, summary lists) -- no changes
- MoJ Frontend 8.0.1: internal staff patterns (sortable tables, sub-navigation) -- no changes
- Native JavaScript Date + existing helpers: date arithmetic for deadline calculations -- no library needed

**New files to create:**
- `app/lib/prn-calculator.js`: RAG calculation engine (pure functions, no dependencies)
- `app/data/prn-obligations.json`: mock obligation data keyed by orgId
- `app/routes/v2/obligations.js`: chase action POST handler
- `app/views/v2/includes/org-obligations.njk`: material breakdown template

### Expected Features

**Must have (table stakes):**
- Per-material obligation summary on organisation page (6 materials: plastic, paper/board, glass, aluminium, steel, wood)
- RAG status per organisation combining evidence progress AND time remaining
- Obligation progress display (tonnes acquired vs tonnes required per material)
- Annual deadline awareness (31 January following obligation year)
- "Chase PRN evidence" task type in caseworker task lists
- Dashboard PRN stats section (counts of red/amber/green organisations)

**Should have (differentiators):**
- Material-level RAG breakdown on org page (low effort once data exists)
- Timeline/progress visualisation (horizontal bar showing position in obligation year)
- Compliance scheme roll-up view (scheme-level aggregate obligations)
- Bulk chase action (reuse existing multi-select pattern)
- PRN evidence detail view (drill into individual PRN/PERN records)

**Defer (v2+):**
- Compliance scheme roll-up: high complexity, test whether regulators ask for it
- Obligation history/trend: requires additional mock historical data
- December carry-over indicator: edge case detail
- PRN price/market data: irrelevant to regulator compliance monitoring

### Architecture Approach

PRN features follow the established separation pattern: data in JSON, calculation in lib/, actions in routes/, presentation in views/includes/. The key architectural insight is that PRN chase tasks are threshold-driven (system detects unmet obligations) rather than submission-driven (user submits something). A separate `buildPrnChaseTasks()` function generates task objects from obligation data, which the route handler concatenates with `buildTaskList()` output. This avoids modifying the existing task builder signature.

**Major components:**
1. `prn-obligations.json` -- static mock data: per-org, per-material tonnage targets and evidence acquired
2. `prn-calculator.js` -- pure function module: RAG calculation per material and overall, days-to-deadline, percentage met
3. `obligations.js` (routes) -- chase action handler: POST endpoint with session flag pattern for success banner
4. `org-obligations.njk` (include) -- material breakdown table with RAG tags, chase buttons
5. Modified `case-management.js` -- new `buildPrnTask()` function creating task objects for amber/red organisations
6. Modified `team-config.json` -- `'prn-chase'` added to compliance-schemes and direct-producers taskTypes

### Critical Pitfalls

1. **RAG status collision with existing priority tiers** -- PRN obligation status (met/at-risk/not-met) must use distinct labels and vocabulary from submission priority (overdue/approaching/on-track). Never render both in the same column with the same visual treatment.

2. **Forcing PRN obligations into submissions.json** -- obligations have a different lifecycle (per-org-per-year vs per-event). Separate data file is essential. Never add PRN fields to submission records.

3. **Date simulation for demos** -- PRN RAG calculations must use an injectable simulated date, not `new Date()`. Mock data should be designed around a specific reference date so all RAG states are visible during user research.

4. **Allocation system key format** -- PRN chase tasks need synthetic reference numbers (e.g. `PRN-2025-123456`) so the allocation key system works without modification. Without this, self-assign and auto-distribute silently fail.

5. **Dashboard count inflation** -- adding PRN tasks to `buildTaskList()` inflates total counts. PRN tasks need their own `TYPE_LABELS` entry, `typeOrder` position, and ideally a visually distinct dashboard section.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Data foundation and RAG calculator
**Rationale:** Everything depends on the mock data and calculation logic. Zero dependencies on existing UI code. Lowest risk starting point.
**Delivers:** `prn-obligations.json` with 10-15 orgs across all RAG states, `prn-calculator.js` with per-material and overall RAG calculation, `sla-config.json` update with PRN threshold config.
**Addresses:** Mock PRN data (table stake), RAG status calculation (table stake), annual deadline awareness (table stake)
**Avoids:** Pitfall 2 (separate data file from day one), Pitfall 3 (injectable date parameter from day one), Pitfall 8 (coherent mock data cross-referenced with existing submissions)

### Phase 2: Task pipeline integration
**Rationale:** This is the riskiest integration point -- touching shared code in `case-management.js`. Do it early to surface issues before investing in UI. Depends on Phase 1 data and calculator.
**Delivers:** PRN chase tasks appearing on dashboard, sorted by priority, filtered by team. `buildPrnTask()` function, `team-config.json` update, `TYPE_LABELS` additions.
**Addresses:** "Chase PRN evidence" task type (table stake), dashboard PRN stats (table stake)
**Avoids:** Pitfall 5 (dashboard count inflation -- add TYPE_LABELS and typeOrder entries), Pitfall 6 (allocation system -- synthetic refNumber on task objects)

### Phase 3: Organisation page obligations section
**Rationale:** Depends on Phase 1 calculator. Benefits from Phase 2 tasks existing for navigation context. Pure UI work, no shared code changes.
**Delivers:** Material breakdown table on organisation page with per-material RAG tags, obligation progress display, deadline indicator.
**Addresses:** Per-material obligation summary (table stake), obligation progress display (table stake), material-level RAG breakdown (differentiator)
**Avoids:** Pitfall 7 (material detail overload -- use progressive disclosure, summary first)

### Phase 4: Chase action flow
**Rationale:** Depends on Phase 3 (chase button lives on org page obligations section). Follows established session flag pattern.
**Delivers:** POST `/chase-prn` endpoint, success banner on org page, full end-to-end flow from dashboard to chase action.
**Addresses:** Actionable chase workflow connecting dashboard tasks to organisation-level actions

### Phase 5: Dashboard polish and stats
**Rationale:** Cosmetic refinement after core functionality works. Can partially overlap with Phase 4.
**Delivers:** PRN chase count in dashboard stat cards, styled task cards with RAG indicators, any SCSS adjustments.
**Addresses:** Dashboard PRN stats section (table stake -- polish pass)

### Phase Ordering Rationale

- Phase 1 creates all new files with zero risk to existing functionality. Establishes the data contract that all subsequent phases depend on.
- Phase 2 is the highest-risk integration (modifying `case-management.js`). Doing it second means problems surface early, before UI investment.
- Phases 3-5 are progressively lower risk: template work, a simple POST handler, and styling. Each produces a testable increment.
- The dependency chain is strict: 1 -> 2 -> 3 -> 4 -> 5, though Phase 5 can overlap with Phase 4.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1:** RAG threshold values (what percentage-below and days-within trigger amber/red) are design decisions, not regulatory requirements. The specific numbers should be validated with domain experts or treated as configurable parameters for user research.
- **Phase 2:** Task pipeline integration touches `case-management.js` which is shared infrastructure. Research-phase recommended to map all call sites and verify backwards compatibility.

Phases with standard patterns (skip research-phase):
- **Phase 3:** Organisation page section follows exact pattern of existing includes (notes, validation, submissions). Well-documented in CLAUDE.md.
- **Phase 4:** Session flag pattern for POST actions is used throughout the codebase (grant, refuse, accept, reject, self-assign). No research needed.
- **Phase 5:** Stat cards pattern already exists (`v2-dashboard-summary`). Template-only changes.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | No new dependencies. All patterns verified against existing codebase. |
| Features | HIGH | Table stakes derived from legislation (Schedule 5, Reg 40-41) and GOV.UK guidance. Feature dependencies clearly mapped. |
| Architecture | HIGH | Based on direct analysis of every relevant file in the existing codebase. Integration points identified at function-call level. |
| Pitfalls | HIGH | All pitfalls derived from actual code patterns (allocation keys, TYPE_LABELS, team config). Recovery strategies are low-to-medium cost. |

**Overall confidence:** HIGH

### Gaps to Address

- **RAG threshold calibration:** The specific numbers (50% evidence below + 60 days = red, 80% below + 90 days = amber) are reasonable starting points but are design decisions, not regulatory requirements. Plan for these to be adjustable during user research.
- **PRN evidence deadline (31 January):** Confirmed on GOV.UK guidance but sourced partly from training data knowledge of NPWD/EA guidance. Verify with domain expert before user research.
- **Compliance scheme vs direct producer RAG thresholds:** Research identifies that schemes have fundamentally different tonnage scales. Whether the same threshold percentages work for both types needs validation during implementation or user research.
- **Date simulation strategy:** The research recommends an injectable simulated date but does not prescribe the mechanism (session data, config constant, query parameter). Decide during Phase 1 implementation.

## Sources

### Primary (HIGH confidence)
- Existing codebase: `app/lib/case-management.js`, `app/data/sla-config.json`, `app/data/team-config.json`, `app/routes/v2/dashboard.js`, `app/routes/v2/management.js`, `app/lib/rbac.js`, `app/lib/allocation.js`
- `docs/PEPR_REGULATIONS.md` -- Reg 40-41 (recycling obligations), Part 4 (compliance schemes), Schedule 5 (material targets)
- `docs/PEPR_GUIDANCE.md` -- PRN/PERN obligations, key dates, compliance scheme vs direct producer
- [GOV.UK: Extended producer responsibility for packaging](https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees) -- material types, targets, 31 January deadline
- [Schedule 5 -- Recycling obligation targets (2024 Regulations)](https://www.legislation.gov.uk/uksi/2024/1332/schedule/5/made) -- statutory targets by material and year

### Secondary (MEDIUM confidence)
- [House of Commons Library: Packaging extended producer responsibility](https://commonslibrary.parliament.uk/research-briefings/cbp-10352/) -- 2025 recycling targets confirmation
- [NPWD (National Packaging Waste Database)](https://npwd.environment-agency.gov.uk/) -- existing EA system context
- PRN evidence deadline of 31 January -- partly from training data knowledge of NPWD/EA guidance

### Tertiary (LOW confidence)
- RAG threshold specific values (50%/60 days for red, 80%/90 days for amber) -- reasonable but are prototype design decisions, not verified against EA internal practices

---
*Research completed: 2026-03-10*
*Ready for roadmap: yes*
