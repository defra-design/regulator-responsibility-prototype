# Project Research Summary

**Project:** Regulator Responsibility Prototype — v3.0 CoC MVP
**Domain:** UK pEPR regulator certificate of compliance review workflow (MVP increment)
**Researched:** 2026-03-24
**Confidence:** HIGH

## Executive Summary

This milestone delivers an MVP certificate of compliance (CoC) review workflow for UK regulators, built as a parallel subsection within the existing v3 GOV.UK Prototype Kit version. The core user need is a regulator-facing tool for reviewing, accepting, and cancelling producer and compliance scheme CoC submissions after the annual 31 January deadline. Research across all four dimensions is grounded in direct codebase inspection, UR findings (DAERA and NRW), product requirements (COC_REQUIREMENTS.md Increment 1), and regulatory analysis — all sources are HIGH confidence. This is a subsequent milestone building on a working v3 exploration prototype, not a greenfield project.

The recommended approach is a clean MVP subsection at `/v3/mvp/coc/` with its own route module and view folder, reusing all existing shared libraries and the `certificates.json` data source without creating a parallel data file. No new npm dependencies are required. The full MVP consists of 10 routes, 5-6 new templates, minor extensions to `coc-utils.js` (one new function) and `certificates.json` (3 new fields on relevant records), and one new `formatDateTime` filter in `filters.js`. The existing session override pattern, `currentUser` middleware, and all four shared CoC libraries are reused directly.

The primary risk is session state pollution between the existing exploration code (which uses `coc-*` session keys) and the MVP during stakeholder demos. A secondary risk is URL or route registration collision with the 15+ existing exploration pages. Both risks are entirely preventable by establishing the `mvp-coc-` session key namespace and the `views/v3/mvp/coc/` folder structure at the start of Phase 1, before writing any templates or action handlers.

---

## Key Findings

### Recommended Stack

The existing stack requires no changes. GOV.UK Prototype Kit v13.18.1, GOV.UK Frontend v5.13.0, MoJ Frontend v8, Express, and Nunjucks cover every MVP feature. The existing shared libraries are reused as-is or with minimal extension.

**Core technologies:**
- GOV.UK Prototype Kit v13.18.1: auto-serves `.njk` files as GET routes; v3 router mounted at `/v3/` — no new config needed
- `coc-utils.js` (existing): `getObligationStatus()`, `getMaterialBreakdown()`, `isAutoAcceptCandidate()` — pure functions reused directly for obligation computation, plus one new `recordAuditEntry()` function
- Express session (`req.session.data`): all accept/cancel state stored via the established session override pattern; no database required
- `certificates.json`: single shared data source; 3 new fields added to relevant records only (`publicRegisterStatus`, `isResubmission`, `previousSubmissionDate`)
- `filters.js`: one new `formatDateTime` filter (~5 lines) for ISO timestamp display in the audit trail

**What is deliberately not added:** no new npm packages, no parallel data files, no new layout files, no date library, no real email sending.

### Expected Features

Research from product requirements, UR findings (DAERA and NRW), and regulatory analysis identifies 10 table-stakes features for Increment 1, plus 2 low-cost differentiators worth including.

**Must have (table stakes — Increment 1):**
- Certificate/statement list with submission and obligation status — portfolio triage entry point for the post-deadline spike
- Met/not-met sorting on list — regulators sort by substantive compliance to prioritise review
- Certificate detail with per-material obligation breakdown — how regulators verify compliance ("always check at material level", DAERA)
- Contact details on detail page — regulators chase by phone and email outside the system; these are operational, not metadata
- Signer (approved person) information — statutory requirement under Reg 41(3)(b)
- Accept action (met and not-met, including resubmissions) — "acceptance means received and reviewed, not obligations satisfied"
- Cancel action with reason (pre- and post-acceptance, including resubmissions) — returns certificate to producer for correction
- Cancellation notification trigger point — shows what would be sent; RPD has no real notification infrastructure
- Regulator ID, date, timestamp for audit trail — explicit Increment 1 requirement (Req 20)
- Public register compliance status column — statutory requirement under Schedule 14

**Recommended to include (low-cost differentiators):**
- Prior years' certificate history on detail page — already built in v3 exploration, high contextual value, near-zero effort
- Filter by type (producer vs scheme) — type data already in `certificates.json`, minimal implementation cost

**Defer to Increment 2:**
- Auto-accept for fully-met certificates — needs UR validation with EA/SEPA; `isAutoAcceptCandidate()` already exists and is ready
- Obligation progress monitoring — different data shape, high complexity, already explored in v2
- Batch/bulk accept — depends on UR-validated list interaction patterns
- Assignment/allocation — already explored in v3; carry forward when team workflow is in scope
- Resubmission tracking — needs data model decisions
- Risk-based triage indicators — unknown what signals EA/SEPA actually use

**Anti-features (explicitly excluded):**
- Query action — removed from v3 exploration on 23 Mar 2026; regulators contact outside the system
- Email composition/sending — RPD has no notification infrastructure; show trigger points only
- Obligation calculator / PRN purchasing — producer-side functionality
- 7 filter variants — exploration is complete; MVP picks one simplified approach
- Full activity log — lightweight audit trail (Req 20) meets the need; full log deferred
- Real-time Companies House validation — async CH lookup deferred; show signer data from certificate record

### Architecture Approach

The MVP is a parallel subsection within v3, not a new version. This keeps the exploration prototype and the MVP independently navigable without duplicating layout files, data files, or shared libraries. The governing constraint is namespace isolation: the MVP gets its own route module, view subfolder, and `mvp-coc-` session key prefix, while sharing `coc-utils.js`, `coc-filtering.js`, `certificates.json`, and the v3 layout.

**Major components:**
1. `app/routes/v3/mvp-coc.js` — all 10 MVP route handlers; registered in `index.js` with one `require()` line
2. `app/views/v3/mvp/coc/` — 5-6 new templates (list, detail, accept, cancel, cancel-notification, public-register) plus MVP-specific includes
3. `app/lib/coc-utils.js` (extended) — one new `recordAuditEntry()` function; all existing functions reused directly; `getAllCertificates()` and `getAllRegulators()` extracted from the exploration route file into here as shared functions
4. Session override layer (`mvp-coc-status-overrides`) — stores accept/cancel outcomes keyed by `orgId`; merged onto base data before rendering
5. `app/data/certificates.json` (minor extension) — 3 new fields on relevant records for public register and resubmission scenarios

**Key integration decision:** The MVP wraps `getCocFilterValues()` with a small `getMvpFilterValues()` function using `mvp-coc-` prefixed keys, rather than modifying the shared library. This is zero-risk to the exploration prototype.

**Data flow:** `certificates.json` → MVP route handler → `coc-utils` enrichment → `mvp-coc-status-overrides` merge → Nunjucks template rendering

### Critical Pitfalls

1. **Session state pollution between exploration and MVP** — The exploration uses `coc-*` session keys. If the MVP copies these, accepting a certificate in the MVP changes its status in the exploration view. This is the most likely demo-breaking bug. Prevention: define all MVP session keys with the `mvp-coc-` prefix as a constants block at the top of the route file before writing any action handler.

2. **URL and route collisions** — Prototype Kit v13 auto-serves every `.njk` file as a GET route. The exploration folder already has 15 files. A name clash silently overwrites exploration pages. Prevention: place all MVP pages in `views/v3/mvp/coc/` subfolder to create a hard namespace boundary. Check for collisions before creating any template.

3. **Express route registration conflicts** — Adding MVP routes to the 1,435-line exploration route file, or omitting the `/mvp/coc/` path prefix, causes silent route shadowing. Prevention: separate `mvp-coc.js` route module; all paths must contain `/mvp/coc/`.

4. **Missing audit trail fields in action handlers** — The exploration records name strings; the MVP requirement (Req 20) is regulator ID and ISO timestamp. Prevention: define the audit record shape (`{ action, regulatorId, regulatorName, timestamp, reason }`) before writing any POST handler; write the activity log push first in each handler before the redirect.

5. **Public register built as a data silo** — If the public register page does not apply `mvp-coc-status-overrides`, accepting a certificate does not update the register during demos. Prevention: derive the public register from the same enriched data pipeline as the list page, built last after accept/cancel flows are proven.

---

## Implications for Roadmap

Research clearly supports a 4-phase build order determined by feature dependencies and risk sequencing. This is a tightly scoped MVP with well-defined patterns — no phase requires speculative research.

### Phase 1: Scaffold and foundation

**Rationale:** The three most dangerous pitfalls (session pollution, URL collision, route conflict) all manifest at setup time. Namespace conventions, folder structure, and data strategy must be locked in before writing any templates or logic. Fixing these after templates exist requires rework across multiple files.

**Delivers:** Route module skeleton registered in `index.js`; `views/v3/mvp/coc/` folder created; `mvp-coc-` session key constants defined; 8-12 org whitelist selected from `certificates.json` (curated distribution: 4 submitted+met, 2 submitted+not-met, 2 not-submitted, 1 late, 1 compliance scheme); `getAllCertificates()` and `getAllRegulators()` extracted to `coc-utils.js`; MVP link added to `regulator-index.njk`.

**Addresses:** Foundation for Features 1 and 2 (list and sorting)

**Avoids:** Pitfalls 1 (session pollution), 2 (URL collision), 3 (route conflicts), 4 (data model divergence), 9 (missing navigation), 12 (data overload)

### Phase 2: List and detail pages

**Rationale:** The list and detail pages are the entry point for every subsequent action. You cannot demonstrate accept or cancel without a working detail page, and you cannot reach a detail page without a working list. All read-only features (Features 1-5 plus low-cost differentiators D2 and D4) live here and can be shown to stakeholders before actions are built.

**Delivers:** Certificate/statement list with met/not-met sorting and type filter; detail page with per-material obligation breakdown, contact details, signer info, and prior year history; MVP-specific includes (`mvp-materials-table.njk`, `mvp-nav.njk`); `_v3-mvp.scss` with `.mvp-coc` scoped styles.

**Addresses:** Features 1, 2, 3, 4, 5; Differentiators D2 (prior history) and D4 (type filter)

**Avoids:** Pitfall 5 (write fresh MVP-specific includes, not shared with exploration); Pitfall 10 (SCSS scoped to `.mvp-coc` wrapper)

### Phase 3: Accept and cancel action flows

**Rationale:** Actions depend on the detail page (entry point) and the session override pattern (established in Phase 1). The audit record shape must be defined before coding any handler. Accept is built first (simpler, validates the pattern), then cancel (more state complexity: reason capture, form cleanup, resubmission flag). The full resubmission cycle (accept → cancel → re-enter review queue) must be tested explicitly.

**Delivers:** Accept confirmation and POST handler with full audit trail; cancel with reason form and POST handler; cancellation notification confirmation page; `recordAuditEntry()` function in `coc-utils.js`; `formatDateTime` filter in `filters.js`; full resubmission cycle working end to end.

**Addresses:** Features 6, 7, 8, 9

**Avoids:** Pitfall 1 (session keys namespaced); Pitfall 6 (audit trail fields defined upfront, log written first in every handler); Pitfall 8 (form field cleanup after POST — delete all form keys, use `mvp-cancel-reason` naming); Pitfall 11 (cancel clears existing accept override; full accept → cancel → resubmission cycle tested)

### Phase 4: Public register and polish

**Rationale:** The public register is a view of the certificate data with session overrides applied. It must be built after the accept/cancel flows are proven so the data pipeline is validated end to end. The 3 new fields in `certificates.json` and the `formatDateTime` filter are also finalised here. Styling polish closes out the MVP.

**Delivers:** Public register page with compliance status column derived from live session state; 3 new fields added to `certificates.json` for relevant records; end-to-end walkthrough validated across all 10 routes.

**Addresses:** Feature 10; `certificates.json` data extensions; responsive and spacing polish

**Avoids:** Pitfall 7 (public register reads from the same enriched data pipeline with `mvp-coc-status-overrides` applied, not a separate static snapshot)

### Phase ordering rationale

- Namespace before code — session key and folder namespace mistakes after templates exist require touching every file; establish them before writing anything
- Read before write — list and detail pages before action flows; matches the user journey and allows independent stakeholder review at each layer
- Actions before outputs — accept/cancel flows before public register; the register must reflect live session state so the state-writing flows must be proven first
- Polish last — the MVP is a stakeholder demo, not a production product; visual polish has no functional dependencies and should not block earlier phases

### Research flags

No phase requires a `/gsd:research-phase` call. All patterns are grounded directly in the existing codebase.

**Standard patterns (skip deeper research):**
- **Phase 1 (Scaffold):** Route module registration pattern is identical to existing v3 modules; folder structure convention is established
- **Phase 2 (List and detail):** `getMaterialBreakdown()` and `getObligationStatus()` are stable, tested functions; list and detail patterns follow the exploration prototype directly
- **Phase 3 (Actions):** Session override and banner flag patterns are proven working code in the exploration route file; audit trail shape is fully specified in STACK.md
- **Phase 4 (Public register):** Derivation logic is straightforward from existing `submissionStatus` + `reviewStatus` + `obligationStatus` fields

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Based on direct codebase inspection of `package.json`, `coc-utils.js`, `certificates.json`, and all v3 route files. No new dependencies; all patterns are live working code. |
| Features | HIGH | Grounded in product requirements doc (COC_REQUIREMENTS.md Increment 1 markers), synthesised UR findings (DAERA and NRW), regulatory analysis (Schedule 14), and PROJECT.md scope constraints. |
| Architecture | HIGH | Based on line-by-line analysis of the 1,435-line exploration route file, `routes/v3/index.js` registration patterns, `coc-filtering.js` session key conventions, and Prototype Kit v13 auto-routing behaviour. All integration points are verified against working code. |
| Pitfalls | HIGH | Derived from actual code patterns in the codebase (session key conventions, file structure, route registration order). Not theoretical — these are the exact failure modes latent in the current exploration code. |

**Overall confidence:** HIGH

### Gaps to address

- **Optimal MVP org whitelist:** Research recommends 8-12 organisations curated from the 25 in `certificates.json`. The specific selection should be confirmed with the product team at the start of Phase 1. The recommended distribution is: 4 submitted+met, 2 submitted+not-met, 2 not-submitted, 1 late, 1 compliance scheme.
- **Cancel reason free text vs structured list:** UR found no agreed standard set of cancellation reasons. The MVP uses a free-text textarea. If a structured reason list is needed for future UR, this is a low-effort form change.
- **Auto-accept validation:** `isAutoAcceptCandidate()` already exists in `coc-utils.js`. The feature is architecturally ready but deferred pending UR with EA/SEPA. No work needed now; flag for Increment 2 planning.

---

## Sources

### Primary (HIGH confidence)

- `app/routes/v3/certificates-of-compliance.js` (1,435 lines) — session override pattern, filter key conventions, action handler logic; direct codebase analysis
- `app/lib/coc-utils.js` — pure utility functions, data shape expectations
- `app/lib/coc-filtering.js` — filter library with `coc-` session key prefix convention
- `app/data/certificates.json` — data model with 25 organisations, per-material objects, history arrays
- `app/routes/v3/index.js` — route module registration pattern
- `app/views/v3/VERSION.md` — v3 exploration documentation
- `.planning/PROJECT.md` — milestone scope, out-of-scope decisions, key decisions
- `app/docs/coc_context/atos_product_doc.md` — Increment 1 product requirements
- `CLAUDE.md` — architecture principles, coding conventions, session patterns

### Secondary (HIGH confidence — synthesised from domain sources)

- `app/docs/COC_REQUIREMENTS.md` — product requirements with Increment 1 scope markers
- `app/docs/COC_OVERVIEW.md` — regulatory analysis with legislation references (Reg 41, Schedule 14)
- `app/docs/COC_RESEARCH_FINDINGS.md` — synthesised UR findings from DAERA and NRW sessions
- `app/docs/coc_context/atos_ur_doc.md` — raw UR findings from DAERA and NRW
- `app/docs/COC_MINIMUM_REGULATORY_REQUIREMENTS.md` — minimum regulatory requirements analysis

---

*Research completed: 2026-03-24*
*Ready for roadmap: yes*
