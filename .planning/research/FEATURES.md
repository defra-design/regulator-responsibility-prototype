# Feature Landscape

**Domain:** Regulator certificate of compliance review (pEPR) -- MVP Increment 1
**Researched:** 2026-03-24
**Milestone:** v3.0 CoC MVP (subsequent milestone, building within existing v3 folder)
**Confidence:** HIGH (grounded in product requirements doc, UR findings, regulatory analysis, and existing v3 exploration code)

---

## Table Stakes

Features regulators expect. Missing = prototype fails to demonstrate the MVP workflow for stakeholders.

Derived from Increment 1 requirements in COC_REQUIREMENTS.md (reqs marked "Yes"), cross-referenced with UR findings from DAERA and NRW, and regulatory analysis.

| # | Feature | Why Expected | Complexity | Depends On (existing) | Notes |
|---|---------|--------------|------------|----------------------|-------|
| 1 | **Certificate/statement list with submission and obligation status** | Regulators need portfolio view to triage the post-31-Jan spike. Both DAERA and NRW described needing an overall view first. Reqs 1, 2, 5, 15. Two-status model: procedural (submitted?) and substantive (met?). | Low | `certificates.json`, `coc-filtering.js`, `coc-utils.js` (all exist) | v3 exploration has 7 list variants. MVP picks one simplified approach. Single list, not tabs -- tabs were exploration artefacts. Met/not-met status already computed by `getObligationStatus()`. |
| 2 | **Met/not-met sorting on list** | Regulators sort by substantive compliance to prioritise review. NRW starts from report-level overview. Req 16 explicit. | Low | Feature 1 | Add sort control to list header. `getObligationStatus()` already returns 'met'/'not-met' per certificate. |
| 3 | **Certificate/statement detail with per-material obligation breakdown** | Per-material breakdown is how regulators verify compliance -- "always check at material level" (DAERA). Acquired vs obligation per material is the core verification. Reqs 1, 5. | Med | Feature 1, `certificates.json` materials object | v3 exploration has `detail-materials.njk`. MVP detail page needs: org name, type (producer/scheme), approved person, certificate date, per-material met/not-met, overall obligation status. |
| 4 | **Contact details on certificate/statement** | Regulators chase by phone and email outside the system. DAERA: "email and email and email and phone." Req 6 explicit. Implied by Reg 41(4). | Low | Feature 3 | Already in `certificates.json` contact object (name, role, email, phone). Display prominently on detail page -- this is operational, not metadata. |
| 5 | **Signer (approved person) information** | Statutory requirement -- Reg 41(3)(b) requires approved person name and signature verification. Regulators check signatory is validly appointed. Req relates to business rules 2, 4. | Low | Feature 3 | v3 exploration has `detail-signer.njk` with CH validation. MVP simplifies to name + role + signed date display. CH lookup deferred to later increment. |
| 6 | **Accept action (met and not-met, including resubmissions)** | Primary regulator action. "The CoC is just a final click" (NRW). Reqs 7, 8. Must accept both met AND not-met certificates -- acceptance means "received and reviewed", not "obligations satisfied." | Med | Feature 3, session override mechanism (exists) | v3 exploration has accept flow. MVP: confirmation page showing what will happen, session override to update status, success banner on return. Must handle first submissions and resubmissions identically. |
| 7 | **Cancel action with reason (pre- and post-acceptance, including resubmissions)** | Returns certificate to producer for correction. Must capture reason for producer notification. Reqs 9, 10, 12. Pre-acceptance: producer can resubmit. Post-acceptance: invalidates prior acceptance. | Med | Feature 3, session override mechanism (exists) | v3 exploration has cancel flow. MVP: textarea for reason (free text -- no agreed reason set exists per research), confirmation page, status update. Business rule 6: reason must be communicable to producer. |
| 8 | **Cancellation notification trigger point** | Req 11. Producer/CSO must be informed of cancellation with reason. RPD has no notification infrastructure -- prototype shows trigger point only. | Low | Feature 7 | Confirmation page displays "A notification will be sent to [org name] with your reason for cancellation." Not a real email -- documents the trigger point for the delivery team. |
| 9 | **Regulator ID, date, timestamp for audit trail** | Req 20. Defra requires audit recording. Enforcement depends on defensible records. Who accepted/cancelled, when, what reason. | Low | Features 6, 7; `currentUser` object (available globally) | Record action, user, timestamp in session on accept/cancel. Display on detail page in a minimal audit section. `currentUser` provides regulator identity automatically. |
| 10 | **Public register compliance status column** | Req 18. Schedule 14 para 3d and 4b(ii) -- statutory requirement to publish whether each producer/scheme provided satisfactory certificate. | Low | Features 6, 7 | Separate page showing a simplified register view: org name, type, compliance year, compliance status column. Derives from certificate data + accept/cancel outcomes. |

---

## Differentiators

Features that would elevate the prototype beyond Increment 1 minimum. Valuable for user research and stakeholder engagement, but not required for the MVP.

| # | Feature | Value Proposition | Complexity | Notes |
|---|---------|-------------------|------------|-------|
| D1 | **Auto-accept for fully-met certificates** | NRW explicitly recommended automatic acceptance when all obligations met. Reduces bulk review burden during the post-deadline spike. `isAutoAcceptCandidate()` already exists in `coc-utils.js`. | Med | Needs UR validation -- regulators haven't tested the concept. Could show as "suggested action" banner rather than automatic. Deferred to Increment 2. |
| D2 | **Prior years' certificate history** | Pattern recognition -- DAERA uses "historical knowledge of producer patterns." Shows track record of late/not-met across years. | Low | v3 exploration has `detail-history.njk` and `certificates.json` has `history` array. **Recommend including in MVP** -- very low effort, high contextual value on detail page. |
| D3 | **Obligation progress monitoring (pre-submission)** | Regulators monitor throughout the year, not just post-deadline. DAERA starts in September. Shows PRN acquisition trajectory before certificate submission. | High | Different data shape from certificate review. Already explored in v2 PRN obligation tracking. Out of Increment 1 scope. |
| D4 | **Filter by type (producer vs scheme)** | Regulators handle producers and schemes differently. Schemes "never fail" (DAERA). Filtering helps triage. | Low | Type data already in `certificates.json`. Could include in MVP with minimal effort. |
| D5 | **Batch/bulk accept** | Post-deadline spike means processing many certificates quickly. Batch accept for all-met saves time. | Med | MoJ multi-select pattern already used in v3 for allocation. |
| D6 | **Assignment/allocation to regulators** | Team leads assign certificates to compliance officers. Already built in v3 exploration. | Med | Full allocation flow exists in v3. Carry forward when team workflow is in scope. |
| D7 | **Resubmission tracking** | After cancellation, track whether producer has resubmitted. Show resubmission in context of cancelled original. | Med | Needs data model extension -- link new submission to cancelled original. Important for cancel-resubmit-accept cycle. |
| D8 | **Risk-based triage indicators** | EA describes "intelligence-led, risk-based approach." Surface risk signals: obligation size, history of issues, first-year producer. | Med | Unknown what signals EA/SEPA actually use. Key research question for future UR. |

---

## Anti-Features

Features to explicitly NOT build in the MVP prototype.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Query action on certificates** | Removed from v3 exploration (23 Mar 2026). Research found query is informal -- regulators phone or email outside the system. Adding a query action creates false expectation the system manages correspondence. | Show contact details prominently. Regulators chase outside the system. If query tracking is needed later, explore as separate communication feature. |
| **Email composition/sending** | RPD has no notification infrastructure. v3 exploration built a 3-step email flow but this sets false expectations about delivery capability. MVP scope is trigger points only. | Show "A notification will be sent" on confirmation pages. Don't build email template selection, editing, or preview. |
| **Obligation calculator / PRN purchasing** | Producer-side functionality. Regulators view obligation status, they don't calculate or purchase. Out of scope per PROJECT.md. | Display pre-calculated obligation data from `certificates.json`. Per-material met/not-met is read-only. |
| **Power BI report** | Separate deliverable aligned with data team. Not part of the in-service regulator prototype. | List view with sorting/filtering is the in-service equivalent. Power BI is a different workstream. |
| **Scheme per-member drill-down** | Unknown if member-level data will be available. Scheme obligation is aggregate. DAERA: "compliance scheme obligation is across all producers and not at material level." | Show scheme statement at aggregate level only. |
| **Multiple compliance years / year rollover** | Adds significant complexity. MVP covers single compliance year (2026). Year rollover is a system constraint, not a caseworker workflow. | Hardcode to 2026 compliance year. Show prior year history as read-only context from `history` array. |
| **Real-time Companies House validation** | v3 exploration has async CH lookup but adds complexity and external API dependency for MVP demo. | Show signer details from certificate data. CH validation deferred to later increment. |
| **7 filter variants** | Exploration complete -- served their purpose for design decisions. MVP needs one approach. | Pick the simplest variant supporting met/not-met sorting and basic filtering. Minimal filters or simplified single-list approach. |
| **Full activity log / notes** | Valuable but not in Increment 1 requirements. v3 exploration has activity log with seed data -- carry forward to later increment. | Audit trail (req 20) covers the essential need -- who did what, when. Lightweight audit section on detail page replaces full activity log. |
| **Auto-reject on mismatch** | "Regulator always makes the final decision" (PROJECT.md out of scope). Auto-actions remove professional judgement. | Present data clearly; let regulator decide. |
| **Glass remelt sub-target tracking** | Schedule 5 includes glass remelt and aggregate sub-targets. Too granular for prototype. | Treat glass as single material category. |
| **Non-submission outreach management** | v3 exploration has outreach tracking but req 3 (individual contact) and req 4 (bulk email) are NOT in Increment 1 scope. | Non-submitters visible as "Not submitted" status in list. Active outreach management deferred. |

---

## Feature Dependencies

```
Feature 1 (List) ──────────────┬──> Feature 2 (Met/not-met sort)
                               ├──> D4 (Type filter) [low-cost differentiator]
                               └──> Feature 10 (Public register column)

Feature 3 (Detail page) ──────┬──> Feature 4 (Contact details)
                               ├──> Feature 5 (Signer info)
                               ├──> Feature 6 (Accept action)
                               ├──> Feature 7 (Cancel action)
                               ├──> Feature 9 (Audit trail)
                               └──> D2 (Prior years history) [low-cost differentiator]

Feature 6 (Accept) ───────────┬──> Feature 9 (Audit trail)
                               └──> Feature 10 (Public register update)

Feature 7 (Cancel) ───────────┬──> Feature 8 (Notification trigger)
                               ├──> Feature 9 (Audit trail)
                               └──> D7 (Resubmission tracking) [differentiator, deferred]
```

**Key dependency chain:** List --> Detail --> Actions --> Audit/Register

Natural build sequence -- you cannot demonstrate accept/cancel without a detail page, and you cannot reach a detail page without a list.

---

## MVP Recommendation

### Build order (phased within the milestone)

**Phase 1 -- Foundation (list + detail):**
1. Certificate/statement list with submission and obligation status (Feature 1)
2. Met/not-met sorting on list (Feature 2)
3. Certificate detail with obligation breakdown, contact, signer (Features 3, 4, 5)
4. Prior years history on detail page (D2 -- low cost, already built, high contextual value)

**Phase 2 -- Actions:**
5. Accept action with session override and audit recording (Features 6, 9)
6. Cancel action with reason, notification trigger, and audit recording (Features 7, 8, 9)

**Phase 3 -- Compliance outputs:**
7. Public register compliance status column (Feature 10)

### What to defer

| Feature | Reason | When |
|---------|--------|------|
| D1: Auto-accept | Needs UR validation -- regulators haven't tested the concept | Increment 2, after UR with EA/SEPA |
| D3: Obligation progress monitoring | Different data shape, high complexity, already explored in v2 | Increment 2 |
| D5: Batch accept | Depends on list interaction patterns validated in UR | Increment 2 |
| D6: Assignment/allocation | Already explored in v3; carry forward when team workflow in scope | Increment 2 |
| D7: Resubmission tracking | Edge case needing data model decisions | Increment 2 |
| D8: Risk-based triage | Unknown what signals EA/SEPA use | Post-EA/SEPA research |

### Reuse from v3 exploration

The existing v3 codebase provides a significant head start. This is a subsequent milestone building within the same folder.

| Existing Asset | MVP Reuse | Adaptation Needed |
|----------------|-----------|-------------------|
| `certificates.json` | Data source for all features | May need `cancelReason`, `cancelledBy`, `cancelledDate` fields for cancel action |
| `coc-utils.js` (`getObligationStatus`, `isAutoAcceptCandidate`, `getMaterialBreakdown`) | Obligation status computation | None -- works as-is |
| `coc-filtering.js` | List filtering engine | Simplify to MVP filter set (remove unused dimensions) |
| `detail-materials.njk` | Material breakdown display | Simplify layout for MVP |
| `detail-signer.njk` | Signer info display | Remove CH validation, keep data display |
| `detail-history.njk` | Prior years context | Use as-is or simplify |
| Session override mechanism | Accept/cancel without modifying JSON | Proven pattern from exploration -- no changes needed |
| `currentUser` template context | Audit trail -- who performed action | None -- available globally |
| `team-config.json` | Regulator roster for audit identity | None -- works as-is |

### Key design decisions for MVP

1. **Single filterable list, not tabs.** The 3-tab exploration (Review/Completed/Tracking) was valuable for design exploration but tabs add navigational overhead. MVP presents a single sortable/filterable list. Requirements don't specify tabs.

2. **"Cancel" not "Reject".** NRW preferred "cancel" for being "less final." Already adopted in v3 exploration. Recent rename from "Approve" to "Accept" (commit 90d98d4) confirms this terminology direction. Use "Cancel" consistently.

3. **"Accept" means "received and reviewed", not "obligations met".** Critical distinction. A not-met certificate can and must be accepted. Acceptance confirms the regulator has processed the submission. The detail page shows obligation status separately.

4. **Contact details prominent on detail page.** Regulators chase by phone and email outside the system. Contact details are operational -- not buried in a tab or accordion.

5. **Lightweight audit trail.** Record who, what, when in session. Display as a simple summary on the detail page (e.g., "Accepted by Sarah Sheridan on 12 Feb 2027"). Don't build a full chronological activity log -- that's exploration territory.

6. **Producer vs scheme terminology.** Use "certificate" for direct producers, "statement" for compliance schemes. The detail page heading and content should reflect org type. Data already has `type` and `typeLabel`.

7. **MVP section within v3 folder.** Keep exploration and MVP coexisting per the key decision in PROJECT.md. MVP pages go in a subfolder (e.g., `views/v3/mvp/` or `views/v3/coc-mvp/`), with their own route file, sharing the v3 layout.

---

## Sources

- COC_REQUIREMENTS.md -- Product requirements document with Increment 1 scope (HIGH confidence)
- COC_OVERVIEW.md -- Regulatory analysis with legislation references (HIGH confidence)
- COC_RESEARCH_FINDINGS.md -- Synthesised UR findings from DAERA and NRW (HIGH confidence)
- atos_product_doc.md -- Product document from delivery team (HIGH confidence)
- atos_ur_doc.md -- Raw UR findings from DAERA and NRW sessions (HIGH confidence)
- COC_MINIMUM_REGULATORY_REQUIREMENTS.md -- Minimum regulatory requirements analysis (HIGH confidence)
- v3 VERSION.md -- Existing exploration documentation (HIGH confidence)
- certificates.json -- Existing data model (HIGH confidence)
- coc-utils.js -- Existing utility functions (HIGH confidence)
- PROJECT.md -- Project context, out-of-scope decisions, key decisions (HIGH confidence)
