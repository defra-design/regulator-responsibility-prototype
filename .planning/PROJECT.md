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

<!-- v1.2 — PRN Obligation Tracking -->

- [ ] PRN obligation status surfaced on regulator/team lead dashboard
- [ ] Timeline-based RAG thresholds flagging organisations needing contact about PRN evidence
- [ ] Mock PRN data based on marketplace guidance (material types, tonnages, recycling evidence)
- [ ] New "Chase PRN evidence" task category driven by RAG status

### Out of Scope

- Manual priority assignment by managers — priority is derived from age/SLA
- Real authentication or login — prototype uses session data only
- Notifications or alerts — focus is on the dashboard and task flow
- Reporting or analytics dashboards — this is about task completion, not oversight
- Companies House validation for person removal requests — removal doesn't need external verification
- Auto-reject on mismatch — regulator always makes the final decision
- Real PRN marketplace integration — prototype uses mock data to simulate obligations
- PRN purchasing/trading functionality — prototype shows obligation status only, not transactions

## Current Milestone: v1.2 PRN Obligation Tracking

**Goal:** Surface PRN (Packaging Recovery Note) obligation status across the case management prototype so regulators can identify and chase organisations that haven't met their recycling evidence requirements.

**Target features:**
- PRN obligation status on regulator/team lead dashboard with RAG indicators
- Timeline-based thresholds that flag organisations needing contact about PRN evidence
- Mock PRN data based on gov.uk marketplace guidance (material types, tonnages, recycling evidence)
- New "Chase PRN evidence" task category that appears in caseworker task lists based on RAG status

## Context

- **Existing codebase:** GOV.UK Prototype Kit v13 with baseline, v1, and v2 versions. v2 has a fully working case management dashboard with priority ordering, org views, task actions, allocation, and RBAC.
- **Architecture:** Versioned routes and views. Each version has its own folder under `app/views/{version}/` and `app/routes/{version}/`. Shared data in `app/data/submissions.json`. Shared logic in `app/lib/` and `app/utils/`.
- **Problem being solved:** Regulators currently validate approved/delegated person data manually by cross-referencing Companies House. This is slow, error-prone, and doesn't scale.
- **User groups:** Information management staff, data analysts, compliance officers at UK regulator agencies.
- **This work lives in v2:** Continues in the existing v2 version folder. Extends the approved person detail pages and adds a new Companies House integration layer.

## Constraints

- **Tech stack**: GOV.UK Prototype Kit v13, Nunjucks, Express, GOV.UK Frontend v5 — no changes to the stack
- **Data**: Use existing `submissions.json` structure. Add company registration number field for Companies House lookup
- **Versioning**: All new work in `v2/` folder. Do not modify v1 files
- **Scope**: Prototype for user research, not production code. Keep it simple and testable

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

---
*Last updated: 2026-03-10 — v1.2 milestone started (PRN Obligation Tracking)*
