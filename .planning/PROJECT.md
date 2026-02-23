# pEPR Regulator Case Management Prototype

## What This Is

A GOV.UK Prototype Kit application exploring a case management approach to regulator workflows for the pEPR (Extended Producer Responsibility) service. Instead of separate task-based entry points (manage registrations, manage packaging data, manage approved persons), users get a unified dashboard showing all their work prioritised by age/SLA, plus an organisation-centric view that surfaces all tasks related to a single organisation in one place. This is a v2 prototype built alongside the existing v1 to test whether a case management model improves regulator efficiency and decision-making.

## Core Value

Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks — whether working through a queue or focusing on a single organisation.

## Requirements

### Validated

<!-- Existing v1 capabilities that work and are carried forward conceptually -->

- ✓ Registration submission review, grant and refuse — v1
- ✓ Packaging data submission review, accept and reject — v1
- ✓ Approved person application review, accept and reject — v1
- ✓ Organisation details submission review, accept and reject — v1
- ✓ Filtering and searching submissions — v1
- ✓ Organisation and approved person management (search, remove, invite) — v1

### Active

<!-- New capabilities for v2 case management prototype -->

- [ ] Task-based dashboard showing grouped cards by type with counts and priority indicators
- [ ] Priority ordering based on submission age / SLA proximity
- [ ] Organisation-centric view showing all pending tasks for a single org on one page
- [ ] Simplified review workflows with fewer clicks to grant/refuse/accept/reject
- [ ] Full end-to-end journey: arrive at dashboard, pick task, complete it, see update

### Out of Scope

- Manual priority assignment by managers — priority is derived from age/SLA
- Real authentication or login — prototype uses session data only
- Notifications or alerts — focus is on the dashboard and task flow
- Reporting or analytics dashboards — this is about task completion, not oversight
- Changes to the data model beyond what's needed for priority/SLA — use existing submissions.json structure

## Context

- **Existing codebase:** GOV.UK Prototype Kit v13 with baseline and v1 versions. v1 has working workflows for registration, packaging data, approved persons, organisation details, and org/person management.
- **Architecture:** Versioned routes and views. Each version has its own folder under `app/views/{version}/` and `app/routes/{version}/`. Shared data in `app/data/submissions.json`. Shared logic in `app/lib/` and `app/utils/`.
- **Problem being solved:** Current v1 regulator index page is a flat list of links to separate workflows. Users can't see what needs doing first, can't see the full picture for one organisation, and have to navigate too many pages to complete simple tasks.
- **User groups:** Information management staff, data analysts, compliance officers at UK regulator agencies.
- **This work lives in v2:** New version folder (`app/views/v2/`, `app/routes/v2/`) to keep it separate from v1. Experimental prototype — doesn't need production patterns.

## Constraints

- **Tech stack**: GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5 — no changes to the stack
- **Data**: Use existing `submissions.json` structure. Add fields for priority/SLA if needed, but don't restructure
- **Versioning**: All new work in `v2/` folder. Do not modify v1 files
- **Scope**: Prototype for user research, not production code. Keep it simple and testable

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Case management over task lists | Current flat link list prevents prioritisation and cross-task visibility | — Pending |
| Age/SLA-based priority | Simpler than manual assignment, testable hypothesis about what regulators need | — Pending |
| Single org page (not tabbed) | Users want to see everything for an org at once without switching tabs | — Pending |
| Simplify detail pages | Too many clicks in v1 to complete a task — reduce steps | — Pending |
| New v2 version folder | Keep experimental work separate from validated v1 prototype | — Pending |

---
*Last updated: 2026-02-23 after initialization*
