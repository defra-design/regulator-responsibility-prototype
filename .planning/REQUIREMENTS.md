# Requirements: pEPR Case Management Dashboard

**Defined:** 2026-02-23
**Core Value:** Regulators can see everything they need to do, in priority order, and complete tasks with fewer clicks -- whether working through their personal queue or focusing on a single organisation.

## v1 Requirements

Requirements for the v2 prototype. Each maps to roadmap phases.

### Dashboard

- [x] **DASH-01**: User can see a personal dashboard showing their allocated tasks grouped by type (registrations, packaging data, approved persons, org details) as cards with counts
- [x] **DASH-02**: Tasks within each group are ordered by priority (oldest/most urgent first based on submission age and SLA proximity)
- [x] **DASH-03**: Each task shows an SLA/age indicator with colour-coded tag (red=overdue, yellow=approaching SLA, blue=on track) and text label showing days waiting
- [x] **DASH-04**: Dashboard header shows total pending task counts per type as a workload summary

### Organisation View

- [x] **ORG-01**: User can view a single page showing all pending tasks for one organisation across all task types
- [x] **ORG-02**: User can view organisation context with all pending tasks grouped by type in tabs
- [x] **ORG-03**: User can search across all task types by organisation name, ID, or reference number
- [x] **ORG-04**: User can navigate using breadcrumbs showing context (Dashboard > Organisation)

### Task Actions

- [x] **TASK-01**: User can click through from dashboard or org view to a detail page for any task type
- [x] **TASK-02**: User sees a success notification banner after completing a grant/refuse/accept/reject action
- [x] **TASK-03**: Detail pages are simplified compared to v1, with fewer fields and action buttons above the fold

### Allocation

- [x] **ALLOC-01**: User sees only their allocated tasks on their dashboard (personal workqueue, not shared)
- [x] **ALLOC-02**: User can re-allocate a task from their queue to another team member
- [x] **ALLOC-03**: Admin user can view all unallocated and allocated tasks across the team
- [x] **ALLOC-04**: Admin user can allocate tasks to specific team members

### Foundation

- [x] **FOUND-01**: v2 version scaffold exists with its own routes, views, layout, and SCSS (separate from v1)
- [x] **FOUND-02**: Priority/SLA calculation utility computes task age and urgency tier from submission dates
- [x] **FOUND-03**: Submission data is transformed into a flat task model with normalised fields across all task types

### RBAC

- [x] **RBAC-01**: User can select a team and role on a landing page before accessing the dashboard
- [x] **RBAC-02**: Caseworker dashboard shows only task groups relevant to their team's domain
- [x] **RBAC-03**: Team Lead sees all tasks across all three workstreams
- [x] **RBAC-04**: User's team and role displayed next to their name in the UI header
- [x] **RBAC-05**: Caseworker search defaults to own domain only
- [x] **RBAC-06**: Cross-team search toggle allows caseworkers to search across all teams
- [x] **RBAC-07**: Team Lead has a separate management view with task allocation and team workload distribution
- [x] **RBAC-08**: Users without a role selection are redirected to the role selector landing page

### Companies House API

- [x] **CHAPI-01**: System can look up a company profile from Companies House using the company registration number
- [x] **CHAPI-02**: System can fetch the list of current officers for a company from Companies House
- [x] **CHAPI-03**: API key is managed via environment variable and never committed to the repository
- [x] **CHAPI-04**: System handles API errors gracefully (timeout, unavailable, invalid company number) without breaking the workflow

### Validation Logic

- [x] **CHVAL-01**: System can match a submitted person name against Companies House officer names despite format differences ("Forename Surname" vs "SURNAME, Forename")
- [x] **CHVAL-02**: System can map submitted person roles to Companies House officer roles via a lookup table
- [x] **CHVAL-03**: System checks whether the company is active (not dissolved/liquidated) on Companies House
- [x] **CHVAL-04**: System identifies partial matches where name matches but role differs and flags them as amber/warning state
- [x] **CHVAL-05**: Validation only runs for Approved person and Delegated person types (not Admin or Basic users)

### Validation UI

- [x] **CHUI-01**: Regulator sees a success confirmation ("Details match Companies House") with expandable details when person data matches
- [x] **CHUI-02**: Regulator sees a warning banner with side-by-side comparison of submitted vs Companies House data when a mismatch is found
- [x] **CHUI-03**: Regulator sees the full list of current Companies House officers for the company when a mismatch is found
- [x] **CHUI-04**: Regulator sees a warning when the company is shown as dissolved or inactive on Companies House
- [x] **CHUI-05**: Validation results appear on the approved person detail page within the existing review workflow
- [x] **CHUI-06**: Validation results appear when reviewing add-person requests within the existing workflow

### PRN Data Foundation

- [x] **PRN-DATA-01**: Mock obligation data file (`obligations.json`) with per-material tonnages for 15-25 orgs linked by orgId
- [x] **PRN-DATA-02**: RAG calculation module (`lib/prn-obligations.js`) using timeline-based algorithm (progress vs expected pace, factoring in days to 31 Jan deadline)
- [x] **PRN-DATA-03**: SLA config extension adding `prn-evidence` deadline and RAG threshold config to `sla-config.json`

### PRN Dashboard

- [x] **PRN-DASH-01**: Team lead dashboard shows PRN stat cards with red/amber/green org counts alongside existing submission stats
- [x] **PRN-DASH-02**: Both team lead and caseworker dashboards show a PRN obligations table listing amber/red orgs with worst RAG tag and aggregated percentage, filtered by team for caseworkers

### PRN Organisation View

- [x] **PRN-ORG-01**: Organisation page shows per-material obligation table (obligation tonnes vs acquired tonnes per material)
- [x] **PRN-ORG-02**: Per-material RAG tags show which specific materials are behind for each org
- [x] **PRN-ORG-03**: Timeline/progress indicator showing evidence gathered vs time remaining in the obligation year

### PRN Task Actions

- [x] **PRN-TASK-01**: Chase action flow — POST endpoint marks an org as chased with session flag and undo banner pattern
- [x] **PRN-TASK-02**: Bulk chase action — multi-select amber/red orgs and trigger batch chase using existing multi-select pattern

### PRN Integration

- [x] **PRN-INT-01**: `team-config.json` updated with `prn-evidence` task type for compliance-schemes and direct-producers teams (not enrolment)
- [x] **PRN-INT-02**: Helper functions build structured PRN org list for dashboard display — `getOrgObligationsList()` returns red/amber orgs with aggregated percentages, worst RAG status, typeLabel, and synthetic refNumbers; `filterPrnOrgsForTeam()` filters by team
- [x] **PRN-INT-03**: Team lead can manually assign a PRN chase org to a specific caseworker using synthetic task keys and per-org assignment pattern
- [x] **PRN-INT-04**: Team lead can auto-distribute all red RAG PRN orgs across caseworkers in bulk using existing autoDistribute pattern

### CoC Data Foundation

- [x] **COC-DATA-01**: Mock certificate data (`certificates.json`) exists for 20-30 organisations with per-material obligation breakdown across 6 material types (paper/card, glass, aluminium, steel, plastic, wood), linked by orgId
- [x] **COC-DATA-02**: Each organisation has a submission status (submitted / not submitted / late) and an obligation status (met / not met / partial) stored independently as two separate fields
- [x] **COC-DATA-03**: Mock data includes realistic edge cases: fully met (all obligations met), partially met (some materials short), not met, late submission, non-submission, and near-miss organisations
- [x] **COC-DATA-04**: Historical certificate data exists for previous compliance years per organisation, enabling compliance history display on the detail page

### CoC Certificate List and Filtering

- [x] **COC-LIST-01**: "Manage certificates of compliance" link on `regulator-index.njk` following the existing v3 link pattern with description text
- [x] **COC-LIST-02**: New feature folder `views/v3/certificates-of-compliance/` and route module `routes/v3/certificates-of-compliance.js` using `registerCocRoutes(router)` modular pattern
- [x] **COC-LIST-03**: Filter panel (v3 `regulator-filter` pattern) with checkboxes for obligation status (met/not met/partial), submission status (submitted/not submitted/late), and text search for organisation name/ID
- [x] **COC-LIST-04**: MOJ sortable table with columns sortable by organisation name, obligation status, and submission date
- [x] **COC-LIST-05**: Tabs categorise certificates: certificates to review (submitted, pending), completed reviews, and in-year obligation tracking — certificates with all obligations met are easy to identify and approve quickly
- [x] **COC-LIST-06**: Shared filtering library `lib/coc-filtering.js` mirroring `registration-filtering.js` patterns (AND between filter groups, OR within groups, session persistence, clear route)
- [x] **COC-LIST-07**: During-year PRN obligation progress view integrated as a tab/filter state, showing which organisations need support with PRN acquisition

### CoC Certificate Detail Page

- [x] **COC-DET-01**: Per-material obligation table showing obligation tonnes vs acquired PRN/PERN tonnes for each of 6 materials, with met/not met indicator per row
- [x] **COC-DET-02**: Approved person who signed the certificate displayed with Companies House validation status (reusing shared `lib/person-validator.js` and `lib/companies-house.js`)
- [x] **COC-DET-03**: Compliance history section showing previous year certificate outcomes (approved, cancelled, queried) for risk context
- [x] **COC-DET-04**: Historical certificates for previous compliance years accessible from the detail page
- [x] **COC-DET-05**: Organisation identity, certificate submission date, and overall met/not met status shown in header section
- [x] **COC-DET-06**: Obligation status (met/not met) clearly shown in header — certificates with all obligations met are straightforward to approve, letting regulators focus review time on partial/not met cases

### CoC Certificate Actions

- [x] **COC-ACT-01**: Approve action — session flag set (`justApprovedRef`), redirect to detail page with success banner following v3 `justGrantedRef` pattern
- [x] **COC-ACT-02**: Query action — notes form specifying which material(s) have a shortfall and free-text reason, session flag, redirect to detail page
- [x] **COC-ACT-03**: Cancel action — notes form with free-text reason and option to request re-submission, session flag, redirect to detail page
- [x] **COC-ACT-04**: Certificates with all obligations met are sorted first on the review tab, making them easy to process quickly as a batch before moving to cases needing deeper review
- [x] **COC-ACT-05**: After any action, regulator sees status change on detail page then returns to list to continue working
- [x] **COC-ACT-06**: Approved, queried, and cancelled certificates show their updated status on the list page
- [x] **COC-ACT-07**: Queried certificates show query reason on detail page; cancelled certificates show cancellation reason and re-submission status

### CoC Non-submission and Outreach

- [x] **COC-NSUB-01**: "Not submitted" tab or filter state on the certificate list page showing organisations that have not submitted a certificate
- [x] **COC-NSUB-02**: Regulator can record an outreach attempt against a non-submitting organisation (date, method, response received)
- [x] **COC-NSUB-03**: Non-submitters with recorded outreach show their outreach history on the list page and detail page
- [x] **COC-NSUB-04**: Late submissions from non-submitters enter the normal certificate review flow with a "Late" indicator

### CoC In-year Tracking

- [x] **COC-TRACK-01**: During-year PRN obligation progress view showing which organisations are behind on acquiring PRNs relative to their obligation timeline
- [x] **COC-TRACK-02**: Organisations needing reminding or support flagged based on obligation progress, enabling regulators to act before the certification deadline
- [x] **COC-SCEN-01**: Toggleable "late submissions" scenario mode that switches the prototype to show late submissions appearing in the review flow after the deadline, activatable via session and clearable by clearing session data

### CoC Allocation

- [x] **COC-ALLOC-01**: MOJ multi-select pattern for selecting and assigning one or more certificates to a regulator from the list page
- [x] **COC-ALLOC-02**: Assigned certificates show their assignee on the list page and detail page

### CoC Organisation Notes and Email

- [x] **COC-NOTE-01**: Regulator can add a note to an organisation from the certificate detail page, with subject, body, and note type (conversation, query, decision, reminder sent)
- [x] **COC-NOTE-02**: Notes display as a timeline on the organisation/certificate detail page, showing date, author, type, and content in reverse chronological order
- [x] **COC-NOTE-03**: Seed notes data exists in `notes.json` or `certificates.json` to make the prototype look realistic without needing to add notes manually
- [x] **COC-EMAIL-01**: Regulator can initiate an "email organisation" flow from the certificate detail page, selecting from email templates (guidance, reminder, query, warning)
- [x] **COC-EMAIL-02**: Email composition page shows pre-populated recipient, template content with free-text editing, and a check/confirm step before "sending"
- [x] **COC-EMAIL-03**: Sent emails are recorded as activity entries on the organisation timeline alongside notes, showing date, template type, and content summary
- [x] **COC-EMAIL-04**: Success banner shown on return to detail page after sending an email

## Future Requirements

Deferred to future release. Tracked but not in current roadmap.

### CoC Query Response Tracking

- **QRT-01**: Track whether a producer responded to a query
- **QRT-02**: Route re-review back to the caseworker after response

### CoC Risk-Based Triage

- **RISK-01**: Surface risk signals on portfolio dashboard (obligation size, history, re-submissions)
- **RISK-02**: Risk-based sorting to prioritise which certificates get deeper scrutiny

### CoC Re-submission History

- **RESUB-01**: Show version history when packaging data has been re-submitted
- **RESUB-02**: Show original vs current tonnage figures for transparency

### CoC Payment Status

- **PAY-01**: Show outstanding fees alongside obligation compliance on review page

### CoC Progress Tracking

- **PROG-01**: Team lead can see how many certificates have been reviewed vs outstanding

### Dashboard Enhancements

- **DASH-05**: User can filter dashboard by task type, status, and urgency level
- **DASH-06**: User can see recently actioned items (last 5-10 completed tasks)

### Search Enhancements

- **SRCH-01**: Search provides auto-suggest as user types organisation name

### Reporting

- **RPT-01**: Admin can see team workload distribution across members

### Validation Enhancements

- **CHUI-07**: Dashboard task cards show validation status indicator (green tick/amber warning) for approved person tasks
- **CHUI-08**: Validation timestamp shows when Companies House data was last fetched
- **CHVAL-06**: Match confidence indicator shows whether match is exact or fuzzy

### PRN Detail Views

- **PRN-DET-01**: PRN evidence detail view — drill into individual PRN/PERN records per org (issuer, material, tonnage, date)
- **PRN-DET-02**: Obligation history/trend — show whether an org met obligations in previous years

### Compliance Scheme Roll-up

- **PRN-SCH-01**: Compliance scheme aggregate view — show scheme-level obligations across all member producers
- **PRN-SCH-02**: Per-member obligation breakdown within a compliance scheme

### Advanced PRN Features

- **PRN-ADV-01**: December carry-over indicator — flag orgs that may benefit from December PRN flexibility
- **PRN-ADV-02**: Obligation year selector — toggle between obligation years (2025, 2026, 2027)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Real-time notifications or alerts | Adds complexity (polling/WebSockets) with no prototype value. Dashboard IS the "what needs doing" view. |
| Reporting or analytics dashboard | Different user need (oversight vs task completion). Link to Power BI placeholder. |
| Drag-and-drop task reordering | Not a GDS pattern. Accessibility issues. Fixed sort order by priority is the hypothesis. |
| Dashboard customisation / saved views | Production feature, not prototype hypothesis. |
| Real authentication or login | Prototype uses session data. Simulated user switching for allocation. |
| Inline quick actions from dashboard | Risky for decision quality -- users may need full detail context. |
| Auto-reject on Companies House mismatch | Regulator retains final decision authority -- automation supports, doesn't replace |
| Companies House validation for person removal | Removal reduces access, doesn't grant it -- no external verification needed |
| Validation for Admin/Basic user types | Operational roles not on CH register -- would produce 100% false negatives |
| Date of birth matching | CH only has month/year, submissions don't include DOB at all |
| Historical/resigned officer search | Production concern, not prototype hypothesis |
| Real PRN marketplace integration | Prototype uses mock data — real NPWD is a separate EA system |
| PRN purchasing/trading functionality | Shows obligation status only, not transactions — regulator perspective |
| Automated enforcement actions | Regulators retain decision authority — flag risk, don't auto-enforce |
| Waste disposal fee calculation | Separate EPR mechanism (Part 5 regulations) — dilutes prototype focus |
| Reprocessor/exporter accreditation | Different user group and workflow (Part 6 regulations) |
| Nation-specific obligation splits | PRN obligations apply UK-wide — nation data is separate reporting |
| Glass re-melt sub-target tracking | Too granular for prototype — treat glass as single material |
| PRN price/market data | Commercially sensitive, irrelevant to regulator compliance monitoring |
| RBAC / role-based views for CoC | v3 has no role system — single regulator perspective, allocation is flat |
| Public register fields | Public-facing output, not part of regulator prototype |
| Power BI report | Separate deliverable aligned with data team |
| Email notifications for CoC | RPD has no notification infrastructure — prototype trigger points only |
| Scheme per-member drill-down | Unknown if member-level data will be available |
| Producer/CS submission journey | Separate workstream — certificates arrive as data |
| Enforcement workflow detail | Enforcement policy still in development — show escalation points only |
| Submission lock after 31 January | System constraint, not caseworker workflow — show late indicator instead |
| Compliance year selector | Historical certificates accessible from detail page directly |
| v3 scaffold creation | v3 already exists with established patterns — CoC extends it, not creates it |
| Stat cards on CoC list | v3 uses filter panels + tables, not dashboard stat cards — use tabs/filters instead |
| MoJ sub-navigation for CoC | v3 doesn't use MoJ sub-nav — use tabs or page sections instead |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Complete |
| FOUND-03 | Phase 1 | Complete |
| DASH-01 | Phase 2 | Complete |
| DASH-02 | Phase 2 | Complete |
| DASH-03 | Phase 2 | Complete |
| DASH-04 | Phase 2 | Complete |
| TASK-01 | Phase 2 | Complete |
| ORG-01 | Phase 3 | Complete |
| ORG-02 | Phase 3 | Complete |
| ORG-03 | Phase 3 | Complete |
| ORG-04 | Phase 3 | Complete |
| TASK-02 | Phase 4 | Complete |
| TASK-03 | Phase 4 | Complete |
| ALLOC-01 | Phase 5 | Complete |
| ALLOC-02 | Phase 5 | Complete |
| ALLOC-03 | Phase 5 | Complete |
| ALLOC-04 | Phase 5 | Complete |
| RBAC-01 | Phase 6 | Complete |
| RBAC-02 | Phase 6 | Complete |
| RBAC-03 | Phase 6 | Complete |
| RBAC-04 | Phase 6 | Complete |
| RBAC-05 | Phase 6 | Complete |
| RBAC-06 | Phase 6 | Complete |
| RBAC-07 | Phase 6 | Complete |
| RBAC-08 | Phase 6 | Complete |
| CHAPI-01 | Phase 7 | Complete |
| CHAPI-02 | Phase 7 | Complete |
| CHAPI-03 | Phase 7 | Complete |
| CHAPI-04 | Phase 7 | Complete |
| CHVAL-01 | Phase 8 | Complete |
| CHVAL-02 | Phase 8 | Complete |
| CHVAL-03 | Phase 8 | Complete |
| CHVAL-04 | Phase 8 | Complete |
| CHVAL-05 | Phase 8 | Complete |
| CHUI-01 | Phase 9 | Complete |
| CHUI-02 | Phase 9 | Complete |
| CHUI-03 | Phase 9 | Complete |
| CHUI-04 | Phase 9 | Complete |
| CHUI-05 | Phase 9 | Complete |
| CHUI-06 | Phase 9 | Complete |
| PRN-DATA-01 | Phase 11 | Complete |
| PRN-DATA-02 | Phase 11 | Complete |
| PRN-DATA-03 | Phase 11 | Complete |
| PRN-INT-01 | Phase 12 | Complete |
| PRN-INT-02 | Phase 12 | Complete |
| PRN-INT-03 | Phase 12 | Complete |
| PRN-INT-04 | Phase 12 | Complete |
| PRN-DASH-01 | Phase 12 | Complete |
| PRN-DASH-02 | Phase 12 | Complete |
| PRN-ORG-01 | Phase 13 | Complete |
| PRN-ORG-02 | Phase 13 | Complete |
| PRN-ORG-03 | Phase 13 | Complete |
| PRN-TASK-01 | Phase 14 | Complete |
| PRN-TASK-02 | Phase 14 | Complete |
| COC-DATA-01 | Phase 15 | Complete |
| COC-DATA-02 | Phase 15 | Complete |
| COC-DATA-03 | Phase 15 | Complete |
| COC-DATA-04 | Phase 15 | Complete |
| COC-LIST-01 | Phase 16 | Complete |
| COC-LIST-02 | Phase 16 | Complete |
| COC-LIST-03 | Phase 16 | Complete |
| COC-LIST-04 | Phase 16 | Complete |
| COC-LIST-05 | Phase 16 | Complete |
| COC-LIST-06 | Phase 16 | Complete |
| COC-LIST-07 | Phase 16 | Complete |
| COC-DET-01 | Phase 17 | Complete |
| COC-DET-02 | Phase 17 | Complete |
| COC-DET-03 | Phase 17 | Complete |
| COC-DET-04 | Phase 17 | Complete |
| COC-DET-05 | Phase 17 | Complete |
| COC-DET-06 | Phase 17 | Complete |
| COC-ACT-01 | Phase 18 | Complete |
| COC-ACT-02 | Phase 18 | Complete |
| COC-ACT-03 | Phase 18 | Complete |
| COC-ACT-04 | Phase 18 | Complete |
| COC-ACT-05 | Phase 18 | Complete |
| COC-ACT-06 | Phase 18 | Complete |
| COC-ACT-07 | Phase 18 | Complete |
| COC-NSUB-01 | Phase 19 | Complete |
| COC-NSUB-02 | Phase 19 | Complete |
| COC-NSUB-03 | Phase 19 | Complete |
| COC-NSUB-04 | Phase 19 | Complete |
| COC-TRACK-01 | Phase 19 | Complete |
| COC-TRACK-02 | Phase 19 | Complete |
| COC-SCEN-01 | Phase 19 | Complete |
| COC-ALLOC-01 | Phase 20 | Complete |
| COC-ALLOC-02 | Phase 20 | Complete |
| COC-NOTE-01 | Phase 21 | Complete |
| COC-NOTE-02 | Phase 21 | Complete |
| COC-NOTE-03 | Phase 21 | Complete |
| COC-EMAIL-01 | Phase 21 | Complete |
| COC-EMAIL-02 | Phase 21 | Complete |
| COC-EMAIL-03 | Phase 21 | Complete |
| COC-EMAIL-04 | Phase 21 | Complete |

**Coverage:**
- v1.0 requirements: 26 total (all complete)
- v1.1 requirements: 15 total (all complete)
- v1.2 requirements: 14 total (all complete)
- v2.0 requirements: 39 total
- Mapped to phases: 39/39
- Unmapped: 0

---
*Requirements defined: 2026-02-23*
*Last updated: 2026-03-16 after v2.0 roadmap and requirements revision (v3 architecture alignment)*
