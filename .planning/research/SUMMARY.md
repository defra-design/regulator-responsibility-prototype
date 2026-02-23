# Project Research Summary

**Project:** pEPR Regulator Case Management Dashboard (v2)
**Domain:** Government regulator case management / workqueue dashboard
**Researched:** 2026-02-23
**Confidence:** MEDIUM-HIGH

## Executive Summary

This project builds a v2 prototype of a case management dashboard for UK regulators managing producer and compliance scheme registrations under the pEPR (Extended Producer Responsibility for Packaging) programme. The core hypothesis is that age/SLA-based task prioritisation, combined with an organisation-centric view, will help regulators work more efficiently than the current v1 approach of separate list pages per task type. Experts building government caseworker tools (HMCTS, DWP, EA) consistently use a unified workqueue pattern: a single landing page showing all pending work grouped by type and sorted by urgency, with click-through to detail pages for action.

The recommended approach is to extend the existing GOV.UK Prototype Kit v13 stack with zero new dependencies. The v2 architecture layers a new `case-management.js` business logic module on top of the existing data loader, transforming the flat submissions data into a priority-sorted task model. Dashboard views use standard GOV.UK summary cards and tags -- no custom components needed. The organisation view aggregates all tasks for a single org on one scrollable page using task type as a label rather than a grouping mechanism, avoiding the v1 problem of siloed workflows.

The key risks are: (1) the existing date format ("15 Nov 2025") cannot be sorted or used for age calculations without a parsing utility -- this blocks all priority features and must be solved first; (2) session state collisions between v1 and v2 will cause ghost banners and filter leaks unless all v2 session keys are namespaced from day one; and (3) the dashboard must actually sort and group by priority, not just add coloured tags to an otherwise flat list -- without this, the prototype fails to test its core hypothesis.

## Key Findings

### Recommended Stack

No new packages or technologies. The existing GOV.UK Prototype Kit v13.18.1, Nunjucks, Express, and GOV.UK Frontend v5.13.0 cover everything. The work is about using the right components from the existing toolkit and building a thin business logic layer.

**Core components for v2:**
- `govukSummaryList` with `card` option: Primary dashboard layout -- task type cards with counts and action links
- `govukTag` with colour variants: Priority/status indicators (red=overdue, yellow=approaching SLA, blue=pending, green=complete)
- `govukTable`: List views within each task type for drill-down pages
- `govukWarningText` / `govukInsetText`: SLA deadline and overdue alerts on detail pages
- `govukNotificationBanner`: Success feedback after grant/refuse/accept/reject actions (existing v1 pattern)
- Native JavaScript `Date`: All date parsing and age calculations -- no date libraries needed

**Explicitly not needed:** `govukTaskList` (wrong pattern for a workqueue), `govukAccordion` (hides content on a page that needs scanning), any npm date libraries, any client-side JS frameworks.

### Expected Features

**Must have (table stakes):**
- Unified task list with counts across all task types on a single dashboard page
- Priority ordering -- oldest/most urgent items first, not alphabetical
- SLA/age visual indicators with colour-coded tags AND text labels
- Click-through to task detail pages for action (grant/refuse/accept/reject)
- Organisation-centric view showing all pending tasks for one org
- Search across all task types by org name, org ID, or reference number
- Success feedback after completing actions

**Should have (differentiators):**
- Task count summary header with workload overview numbers
- Submission age badges showing explicit "X days" alongside tags
- Simplified detail pages with fewer clicks to complete actions
- Breadcrumb navigation (Dashboard > Type > Org)

**Defer entirely:**
- My work / All work toggle (requires assignee data, not in hypothesis)
- Inline quick actions from dashboard (risky for decision quality)
- Auto-suggest search (client-side JS complexity)
- Batch actions, audit trails, real-time notifications, reporting dashboards
- Dashboard customisation / saved views

### Architecture Approach

The v2 architecture follows the established versioned pattern: new `app/routes/v2/` and `app/views/v2/` directories, a new layout file, and a new SCSS file scoped under `.v2`. The critical new component is `app/lib/case-management.js`, which transforms raw submission data into a flat task array with normalised fields, computed priority, and grouping functions. All data transformation happens in this library -- route handlers call library functions and pass clean objects to templates. Templates never do data manipulation.

**Major components:**
1. `app/lib/case-management.js` -- Task extraction, priority calculation, org grouping, sort logic (the brain of v2)
2. `app/routes/v2/dashboard.js` -- Dashboard route loading grouped tasks and rendering summary cards
3. `app/routes/v2/organisation-view.js` -- Org-centric route aggregating all tasks for one orgId
4. `app/routes/v2/task-actions.js` -- POST handlers for grant/refuse/accept/reject with session flag feedback
5. `app/views/v2/includes/task-card.njk` -- Single reusable card include that accepts a flat task object (key for iteration speed)

### Critical Pitfalls

1. **Date format blocks priority features** -- The "15 Nov 2025" format cannot be sorted or calculated against. Build a `parseSubmissionDate()` utility and add ISO date fields before any dashboard views. This is the foundational blocker.

2. **Dashboard without real prioritisation** -- Adding coloured tags to a flat list does not test the hypothesis. Tasks must be sorted by urgency and grouped by priority band (Overdue / Due soon / On track) with clear visual separation.

3. **Organisation view that duplicates instead of aggregates** -- Show a single unified task list per org with task type as a label, not separate sections per type. Keep it to one screen height for the common case.

4. **Session state collisions** -- Namespace all v2 session keys with `v2-` prefix. Use `returnTo` query parameters instead of `window.history.back()` for navigation. Test the full dashboard -> detail -> action -> dashboard loop.

5. **Low data volume hides dashboard value** -- Populate at least 40-60 submissions with realistic priority distribution (70% on track, 20% due soon, 10% overdue) before user research sessions.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Foundation and Data Layer
**Rationale:** Everything depends on the case-management business logic and the v2 version scaffold. Priority calculation is the foundational dependency -- without it, neither the dashboard nor the org view can function. This phase has zero UI and should be built and tested in isolation.
**Delivers:** v2 version scaffold (layout, routes, SCSS), `case-management.js` with task extraction + priority calculation + grouping, ISO date handling, v2 session key conventions.
**Addresses:** SLA/age calculation utility, data model transformation from nested submissions to flat tasks.
**Avoids:** Pitfall 1 (flat data pretending to be relational), Pitfall 4 (session collisions), Pitfall 5 (unsortable dates).

### Phase 2: Dashboard Views
**Rationale:** With the data layer in place, the dashboard is the primary entry point and the thing users will see first in research. It must demonstrate the prioritisation hypothesis clearly.
**Delivers:** Dashboard page with task type summary cards, priority-sorted task lists, SLA indicators, click-through to detail pages, search across all types.
**Addresses:** Unified task list with counts, priority ordering, SLA visual indicators, search, filtering.
**Avoids:** Pitfall 2 (flat list with no hierarchy), Pitfall 9 (custom CSS fighting GOV.UK), Pitfall 12 (accessibility gaps in priority indicators).

### Phase 3: Organisation View and Navigation
**Rationale:** The org view is the second core hypothesis -- that seeing all tasks for one org together improves decision-making. It depends on the dashboard existing (as a navigation source) and the data layer providing org-level aggregation.
**Delivers:** Organisation overview page, breadcrumb navigation, explicit returnTo navigation pattern.
**Addresses:** Organisation-centric view, breadcrumb trail, navigation architecture.
**Avoids:** Pitfall 3 (duplicated sections instead of unified view), Pitfall 8 (navigation loops after actions).

### Phase 4: Task Actions and Simplified Review
**Rationale:** Detail pages and action flows can be adapted from v1 but must work within the new navigation context (return to dashboard or org view, not v1 list pages). This phase also simplifies the review experience per PROJECT.md goals.
**Delivers:** Simplified registration/packaging/approved-person review pages, grant/refuse/accept/reject POST handlers with success feedback, notification banners on return to dashboard.
**Addresses:** Success feedback after actions, simplified detail pages, fewer clicks to complete tasks.
**Avoids:** Pitfall 4 (session flag collisions during action flows), Pitfall 10 (counts not updating after actions).

### Phase 5: Research Readiness and Polish
**Rationale:** Before user research sessions, the prototype needs realistic data volume, tested navigation loops, and visual polish. This is not feature work -- it is preparation work.
**Delivers:** 40-60 realistic submissions with varied dates and priorities, tested end-to-end flows, SCSS refinements, data generation script or manual data population.
**Addresses:** Pitfall 7 (low data volume), Pitfall 6 (tightly coupled templates -- verify iteration ease).

### Phase Ordering Rationale

- **Phase 1 before everything** because every other phase depends on the case-management.js library and priority calculation. The date parsing pitfall is a hard blocker.
- **Phase 2 before Phase 3** because the dashboard is both the user entry point and the navigation source for the org view. Building org view first creates orphaned pages.
- **Phase 3 before Phase 4** because task actions need the navigation context (returnTo patterns) that the org view and dashboard establish.
- **Phase 5 last** because it is preparation for research, not feature development. It validates everything built in Phases 1-4.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Dashboard Views):** The dashboard layout pattern (summary cards vs count-based cards vs hybrid) should be validated against specific GOV.UK Design System community examples. The STACK research noted MEDIUM confidence on internal government service patterns. Consider reviewing the cross-government Slack #design channel for real dashboard examples before building.
- **Phase 3 (Organisation View):** The "unified task list vs grouped sections" design decision for the org page is an open question. Research recommends unified, but PROJECT.md mentions "single org page (not tabbed)" which could mean either approach. Clarify with the design intent before building.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation):** Entirely standard GOV.UK Prototype Kit versioning patterns. The data transformation is straightforward JavaScript.
- **Phase 4 (Task Actions):** Adapts existing v1 patterns with minor changes (returnTo parameter, v2 session keys). Well-understood.
- **Phase 5 (Research Readiness):** Data population and testing. No research needed.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | No new technologies. All components are existing GOV.UK Frontend macros already used in v1. |
| Features | HIGH | Feature list derived directly from PROJECT.md requirements and existing v1 codebase analysis. Anti-features clearly scoped. |
| Architecture | HIGH | Architecture follows established v1 patterns. Data flow is well-understood from codebase analysis. |
| Pitfalls | MEDIUM-HIGH | Pitfalls identified from codebase analysis and GOV.UK design knowledge. Web search was unavailable for external validation of case management anti-patterns. |

**Overall confidence:** MEDIUM-HIGH

The high confidence comes from the fact that this is an iteration on an existing codebase with an established stack. The prototype is not greenfield -- v1 provides proven patterns to follow. The MEDIUM qualifier is because web search was unavailable during research, so internal government service examples and community patterns could not be externally verified.

### Gaps to Address

- **SLA thresholds per task type:** Research assumes uniform 30-day overdue / 15-day urgent thresholds. The actual SLA targets for registrations vs packaging data vs approved persons may differ. Confirm with the policy team or make thresholds configurable from the start.
- **Data volume and distribution:** The current `submissions.json` may not have enough entries or date variation. Assess the existing data early in Phase 1 and decide whether to expand the JSON or build a generation script.
- **Org view design intent:** PROJECT.md says "single org page (not tabbed)" but the desired information architecture (unified list vs grouped sections) needs confirmation from the interaction designer before Phase 3.
- **Existing v1 detail page reuse vs rebuild:** Phase 4 assumes simplified detail pages, but the scope of simplification (minor tweaks vs complete rebuild) is unclear. Audit v1 detail pages early to estimate effort.

## Sources

### Primary (HIGH confidence)
- Existing v1 codebase: routes, views, data-loader, submissions.json, registration-filtering.js
- PROJECT.md requirements and out-of-scope definitions
- GOV.UK Prototype Kit v13 documentation and patterns (observed in codebase)

### Secondary (MEDIUM confidence)
- GOV.UK Design System component documentation (training data, May 2025 -- verify component APIs)
- GOV.UK Service Manual case management guidance
- HMCTS, DWP, EA internal tool patterns (training data references, not directly verified)

### Tertiary (LOW confidence)
- Cross-government Slack community patterns (referenced but not accessed)
- NHS England eReferral patterns (tangential reference)

---
*Research completed: 2026-02-23*
*Ready for roadmap: yes*
