# pEPR Regulator Case Management Prototype

## What This Is

A GOV.UK Prototype Kit application exploring a case management approach to regulator workflows for the pEPR (Extended Producer Responsibility) service. Instead of separate task-based entry points (manage registrations, manage packaging data, manage approved persons), users get a unified dashboard showing all their work prioritised by age/SLA, plus an organisation-centric view that surfaces all tasks related to a single organisation in one place. This is a v2 prototype built alongside the existing v1 to test whether a case management model improves regulator efficiency and decision-making.

## Core Value

Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks — whether working through a queue or focusing on a single organisation.

## Requirements

### Validated

<!-- Shipped and confirmed valuable -->

- ✓ Registration submission review, grant and refuse — v1
- ✓ Packaging data submission review, accept and reject — v1
- ✓ Approved person application review, accept and reject — v1
- ✓ Organisation details submission review, accept and reject — v1
- ✓ Filtering and searching submissions — v1
- ✓ Organisation and approved person management (search, remove, invite) — v1
- ✓ Task-based dashboard with priority ordering and SLA indicators — v1.0
- ✓ Organisation-centric view with tabs and cross-type search — v1.0
- ✓ Simplified review workflows with fewer clicks — v1.0
- ✓ Full end-to-end journey: dashboard → task → action → update — v1.0
- ✓ Personal workqueues, task allocation, and auto-distribute — v1.0
- ✓ RBAC: team/role-based filtering, team lead management view — v1.0
- ✓ Automated Companies House validation for approved/delegated person reviews — v1.1
- ✓ Automated Companies House validation for add person requests — v1.1
- ✓ Match/mismatch UI for Companies House validation — v1.1

### Active

<!-- v2.0 — Certificate of Compliance -->

- [ ] Portfolio dashboard showing all organisations for a compliance year with submission and obligation status
- [ ] Single organisation review page with per-material obligation breakdown and PRN/PERN evidence
- [ ] Certificate actions: accept, query (material-specific), reject with reason
- [ ] Non-submission identification and outreach management post-deadline

### Out of Scope

- Manual priority assignment by managers — priority is derived from age/SLA
- Real authentication or login — prototype uses session data only
- Notifications or alerts — focus is on the dashboard and task flow
- Reporting or analytics dashboards — this is about task completion, not oversight
- Companies House validation for person removal requests — removal doesn't need external verification
- Auto-reject on mismatch — regulator always makes the final decision
- Real PRN marketplace integration — prototype uses mock data to simulate obligations
- PRN purchasing/trading functionality — prototype shows obligation status only, not transactions
- Cancel certificate action — no confirmed use case from research (revisit after EA/SEPA research)
- Public register fields — public-facing output, not part of regulator prototype
- Power BI report — separate deliverable aligned with data team
- Email notifications — RPD has no notification infrastructure; prototype trigger points only
- Scheme per-member drill-down — unknown if member-level data will be available
- Producer/CS submission journey — separate workstream

## Current Milestone: v2.0 Certificate of Compliance

**Goal:** Build a regulator-facing prototype for reviewing certificates and statements of compliance, enabling caseworkers to triage a cohort of organisations, review per-material obligation evidence, and take accept/query/reject actions — all from within a single interface.

**Target features:**
- Portfolio dashboard: filterable list of all organisations for a compliance year with two-status model (procedural + substantive compliance)
- Single organisation review page: per-material obligation breakdown, PRN/PERN evidence, approved person, compliance history, payments — all on one page
- Certificate actions: accept, query with material-specific detail, reject with reason, resubmission handling
- Non-submission management: identify non-submitters post-deadline, record outreach, escalate to enforcement

## Context

- **Existing codebase:** GOV.UK Prototype Kit v13 with baseline, v1, v2, and v3 versions. v2 has a fully working case management dashboard with priority ordering, org views, task actions, allocation, RBAC, and Companies House validation.
- **Architecture:** Versioned routes and views. Each version has its own folder under `app/views/{version}/` and `app/routes/{version}/`. Shared data in `app/data/`. Shared logic in `app/lib/` and `app/utils/`.
- **Problem being solved:** Regulators have no single interface for reviewing certificates of compliance. They currently cross-reference multiple systems (RPD, NPWD, spreadsheets) to verify per-material obligations, check PRN evidence, and make accept/reject decisions. The RPD calculator can't break down obligations by material, and data gets deleted after 6 months.
- **User groups:** Information management staff, data analysts, compliance officers at UK regulator agencies (DAERA, NRW, EA, SEPA).
- **This work lives in v3:** New version folder for CoC prototype. May reuse shared lib/ utilities from v2 (e.g., Companies House validation) but has its own routes, views, and data.
- **Domain context:** Extensive documentation in `docs/COC_*.md` covering overview, requirements, process maps, research findings, and prototyping brief. See also `docs/guidance/PRN_OBLIGATIONS.md` for recycling targets and obligation calculations.

## Constraints

- **Tech stack**: GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5, MoJ Frontend v8 — no changes to the stack
- **Data**: New CoC-specific JSON data files. Mock obligation data with per-material breakdown across 6 material types. Reuse organisation identity data where possible
- **Versioning**: All new work in `v3/` folder. Do not modify v1 or v2 files
- **Scope**: Prototype for user research with EA and SEPA regulators (not yet researched), not production code. Keep it simple and testable
- **Design principles**: Obligation first, certificate second. Two-status model (procedural + substantive). Single review page. Audit trail by default. See `docs/COC_PROTOTYPING_BRIEF.md` for full principles

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Case management over task lists | Current flat link list prevents prioritisation and cross-task visibility | ✓ Good |
| Age/SLA-based priority | Simpler than manual assignment, testable hypothesis about what regulators need | ✓ Good |
| Single org page (not tabbed) | Users want to see everything for an org at once without switching tabs | ✓ Good |
| Simplify detail pages | Too many clicks in v1 to complete a task — reduce steps | ✓ Good |
| New v2 version folder | Keep experimental work separate from validated v1 prototype | ✓ Good |
| Real Companies House API | Free public API, more realistic than stubbed data for user research | ✓ Good |
| Company number for lookup | More reliable than name search — exact match on company number | ✓ Good |
| Flag mismatches, don't auto-reject | Regulator retains decision authority — automation supports, doesn't replace | ✓ Good |
| Mock mode when no API key | Prototype works without CH API setup — auto-activates when key absent | ✓ Good |
| Design exploration variants | Test different org page layouts (tabs, sidenav, accordion) side by side | — In progress |
| Notes feature | Case notes for audit trail during review workflow | ✓ Good |
| New v3 folder for CoC | CoC is a distinct prototype with its own data model, not an extension of v2 case management | — Pending |
| Obligation first, certificate second | Research shows certificate is a formality; the real work is obligation verification | — Pending |
| Two-status model | Procedural (submitted?) and substantive (obligations met?) shown separately | — Pending |

---
*Last updated: 2026-03-16 — v2.0 milestone started (Certificate of Compliance)*
