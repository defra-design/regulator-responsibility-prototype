# Domain Pitfalls: Certificate of Compliance Feature

**Domain:** Regulatory compliance review workflow added to existing GOV.UK Prototype Kit case management prototype
**Researched:** 2026-03-16
**Confidence:** HIGH (based on domain documentation, existing codebase analysis, and GOV.UK Prototype Kit patterns)

---

## Critical Pitfalls

Mistakes that cause rewrites, block user research, or produce a prototype that misleads stakeholders.

### Pitfall 1: Collapsing the two-status model into one

**What goes wrong:** The prototype shows a single "status" column on the portfolio dashboard (e.g., "Compliant" / "Non-compliant" / "Pending") that merges procedural compliance (did they submit?) with substantive compliance (did they meet obligations?). This makes it impossible to triage the post-deadline cohort correctly.

**Why it happens:** Every other task type in the v2 case management dashboard uses a single status field (`status` / `statusColour`). The natural instinct is to follow this pattern. A single status is simpler to filter and sort.

**Consequences:** Regulators cannot distinguish between a producer who submitted on time but failed obligations (needs query/reject) and a producer who never submitted at all (needs outreach/enforcement). These are fundamentally different workflows. DAERA and NRW both confirmed this distinction matters. Collapsing it hides the most important triage signal.

**Prevention:**
- Model two independent status fields from the start: `submissionStatus` (not-submitted / submitted / late) and `obligationStatus` (met / partial / not-met / no-data)
- The portfolio dashboard must show both as separate columns or tag pairs
- Filter controls must allow filtering on each dimension independently
- Test with regulators: "Show me everyone who submitted but hasn't met obligations" must be answerable in one click

**Detection:** If the data model has a single `cocStatus` field, or the portfolio table has one "Status" column, this pitfall has occurred.

**Phase to address:** Phase 1 (data model design) -- get it wrong here and every view built on top inherits the confusion.

---

### Pitfall 2: Getting the three-year cycle wrong in mock data

**What goes wrong:** Mock data shows obligations calculated from the same year's packaging data, or shows a certificate deadline in the same year as the data submission. The prototype tells a story that doesn't match the actual regulatory timeline, and regulators spot it immediately in research.

**Why it happens:** The three-year relationship (Year Y-1 data feeds Year Y obligations, certified in Year Y+1) is genuinely confusing. Even the domain docs need diagrams to explain it. Developers naturally reach for "2025 packaging data = 2025 obligations" because it's simpler.

**Consequences:** Regulators lose trust in the prototype. If the mock data gets the years wrong, every label on every page ("Compliance year 2026", "Based on 2025 packaging data", "Certificate deadline: 31 January 2027") is wrong. This undermines research findings because regulators focus on correcting the dates instead of evaluating the workflow.

**Prevention:**
- Pick one concrete example and use it consistently: **2025 packaging data drives 2026 obligations, certified by 31 January 2027**
- Create a reference table in a code comment or data file header documenting the year relationships
- Label every date-related field explicitly: "Packaging data year: 2025", "Compliance year: 2026", "Certificate submitted: 15 January 2027"
- Never use a bare year without specifying which role it plays (data/compliance/certification)

**Detection:** If any mock data record has `obligationYear` equal to the packaging data year, or the certificate deadline is in the same year as the obligation year, this pitfall has occurred.

**Phase to address:** Phase 1 (data model), but verify again in Phase 2 (portfolio view) and Phase 3 (review page) when labels are rendered.

---

### Pitfall 3: Flat list UI that collapses under the review spike

**What goes wrong:** The portfolio dashboard is a simple paginated table with no summary stats, no grouping, and basic text filters. When all 30-200+ certificates arrive at once after 31 January, the regulator has no way to quickly assess the cohort -- who needs attention, how many are done, what's left.

**Why it happens:** The v2 dashboard works well for tasks that arrive throughout the year at varying rates. The CoC review spike is different: everything arrives at once and must be processed as a cohort. A task-at-a-time queue doesn't match the "manage the whole population" mental model.

**Consequences:** The prototype fails the "can regulators quickly identify who needs attention?" research question. NRW explicitly described working from a portfolio-level overview first, then drilling in. Without summary stats and status-based grouping, regulators will say "this doesn't help me see the big picture."

**Prevention:**
- Lead with summary statistics at the top: total organisations, submitted vs not submitted, obligations met vs not met, certificates reviewed vs outstanding
- Make stat cards clickable to pre-filter the table below
- Default sort should surface items needing action (not-submitted first, then not-met, then pending review)
- Support both DAERA's individual-producer-first approach and NRW's portfolio-report-first approach

**Detection:** If the portfolio view has no summary section above the table, or if there's no way to see aggregate counts without scrolling through records, this pitfall has occurred.

**Phase to address:** Phase 2 (portfolio dashboard).

---

### Pitfall 4: Mock data that only shows happy paths

**What goes wrong:** Every organisation in the mock data has submitted on time with all obligations fully met. There are no partial compliance cases, no late submissions, no resubmissions, no organisations with 5 materials met and 1 short, no non-submitters, no query histories. The prototype looks polished but tests nothing.

**Why it happens:** It is much easier to generate 20 records with `status: "met"` than to carefully craft a realistic distribution. The developer doesn't know what the interesting edge cases are without deep domain knowledge.

**Consequences:** User research is wasted because regulators can't evaluate the workflows that matter most: triage, query, rejection, enforcement escalation. The prototype shows the easy case (accept) but not the hard cases (partial compliance across materials, the producer who submitted "not met" but is actually close, the scheme that changed members in January).

**Prevention:** Design mock data with an explicit distribution:
- 60% fully met (accept is straightforward)
- 15% partial (some materials met, some short) -- this is the most interesting case
- 10% not met (clear shortfall across multiple materials)
- 10% not submitted (non-submitters for outreach flow)
- 5% resubmissions or queried (returning from a previous query)
- Include at least one organisation with a single material just barely short (e.g., 98% of obligation met)
- Include at least one compliance scheme with aggregate obligations
- Include at least one organisation that declared "not met" on their certificate but actually has met obligations (the certificate is a self-declaration and can be wrong)

**Detection:** If `grep -c '"met"' obligations.json` returns close to 100% of records, this pitfall has occurred.

**Phase to address:** Phase 1 (data model design) -- define the distribution before building any views.

---

### Pitfall 5: Per-material obligation treated as a flat total

**What goes wrong:** The review page shows a single "Total obligation: 500 tonnes, PRNs acquired: 480 tonnes" summary instead of the per-material breakdown. Or worse, it shows per-material data but allows mental cross-subsidisation -- presenting a single progress bar that averages across materials.

**Why it happens:** Aggregation is simpler than showing 6 independent material rows each with their own obligation, acquired, and status. The data model might store obligations as a single number rather than 6 material-keyed entries.

**Consequences:** This directly contradicts BR8 ("surplus PRNs for one material cannot substitute for a shortfall in another") and is the single biggest pain point in the current RPD service (the calculator cannot break down by material). Building a prototype that repeats this failure wastes the opportunity.

**Prevention:**
- The data model must key obligations by material: `{ paper: { obligationTonnes, acquiredTonnes, status }, glass: { ... }, ... }`
- The review page must show a table with one row per material, each with independent met/not-met status
- Never show a single aggregated progress bar or percentage
- The overall status derives from per-material statuses: "Met" only if ALL materials are met, "Partial" if some are met and some aren't, "Not met" if none are met
- Glass has sub-categories (remelt and aggregate) -- decide early whether to show these or treat glass as one row

**Detection:** If the data model has `totalObligation` and `totalAcquired` without material keys, or if the review page has a single progress indicator, this pitfall has occurred.

**Phase to address:** Phase 1 (data model), Phase 3 (single organisation review page).

---

## Moderate Pitfalls

### Pitfall 6: Session data bloat from nested obligation data

**What goes wrong:** The prototype loads the full obligation dataset (packaging data, per-material breakdowns, PRN/PERN records, compliance history, query logs) into `req.session.data` for every page load. With 100+ organisations each having 6 materials with multi-field objects, the session cookie or in-memory session store exceeds practical limits. Pages slow down or crash.

**Why it happens:** The v2 prototype loads `submissions.json` into session, which works fine because submissions are flat records with a few fields each. CoC data is nested and much larger per record (6 materials x multiple fields + history + queries).

**Prevention:**
- Keep CoC data in a separate JSON file (`prn-obligations.json` already exists -- extend it rather than embedding obligation data in submissions)
- Load obligation data in route handlers as needed, not into session wholesale
- For the portfolio view, load only summary-level data (org name, two statuses, counts)
- For the single review page, load the full record for one organisation only
- Keep query/response tracking data per-organisation in a separate structure (like notes.json does for case notes)

**Detection:** If `req.session.data` contains the full obligation dataset for all organisations, or if page loads take more than 2 seconds, this pitfall has occurred.

**Phase to address:** Phase 1 (data model architecture) -- decide the data loading strategy before building views.

---

### Pitfall 7: Query/response tracking becomes unmanageable state

**What goes wrong:** The prototype tracks query status (sent, awaiting response, received, insufficient) in session flags that get lost on browser refresh, or stores them in a way that doesn't support the query lifecycle (send query -> await response -> re-review -> accept/reject/re-query).

**Why it happens:** The v2 prototype uses simple session flags for one-shot actions (approve, reject, show banner). Query tracking is a multi-step, stateful workflow that persists across sessions. The existing patterns don't support this.

**Prevention:**
- Store query state in the JSON data file, not in session -- it must persist across page loads
- Model the query lifecycle explicitly: `{ queryId, date, materials: ["plastic", "steel"], question, status: "awaiting-response" | "response-received" | "escalated", response: { date, content }, caseworker }`
- Keep a query log per organisation (array of queries), not a single query field
- The review page must show the current query status and allow the caseworker to act on a response
- Session flags are only for transient UI state (e.g., "show success banner after sending query")

**Detection:** If query state is stored only in `req.session.data` with no file-backed persistence, or if refreshing the browser loses the query history, this pitfall has occurred.

**Phase to address:** Phase 3 (query action flow).

---

### Pitfall 8: Treating compliance schemes identically to direct producers

**What goes wrong:** The portfolio dashboard and review page use the same layout and data for compliance schemes and direct producers. But schemes have aggregate obligations across all members, submit a statement (not a certificate), and have never been known to fail obligations. The prototype doesn't distinguish them.

**Why it happens:** It is simpler to build one view. The developer may not realise the workflow differences are significant. Research says schemes are a "small admin task" so they seem less important.

**Consequences:** If tested with regulators who handle schemes (the schemes team), the prototype will feel wrong. Schemes have different data shapes (aggregate vs individual), different risk profiles (near-zero rejection rate), and different regulatory powers. Regulators from the schemes team will spend research time explaining differences instead of testing the workflow.

**Prevention:**
- Add a `submissionType` field: "certificate" (direct producer) or "statement" (compliance scheme)
- On the portfolio dashboard, allow filtering by type
- On the review page, clearly label whether this is a certificate or statement
- For schemes, consider showing member count alongside aggregate obligation
- Don't build scheme-specific drill-down into member data (explicitly out of scope) but do label the data as "aggregate across N members"
- Mock data should include 3-5 compliance schemes alongside direct producers

**Detection:** If the data model has no field distinguishing certificates from statements, or if the portfolio view doesn't allow type-based filtering, this pitfall has occurred.

**Phase to address:** Phase 1 (data model), Phase 2 (portfolio view filtering).

---

### Pitfall 9: Building enforcement workflows too early

**What goes wrong:** The prototype includes detailed enforcement flows (compliance notices, penalty calculations, prosecution referrals) in the first iteration, taking time away from the core review workflow. The enforcement detail is speculative because enforcement policy under the new civil sanctions is still in development.

**Why it happens:** The process map shows enforcement as a stage (Stage 5), and it's tempting to build it out. The developer sees "criminal prosecution, up to 50,000 pounds fine" and thinks this is important to show.

**Consequences:** Time spent on enforcement detail that can't be validated (no enforcement policy exists yet) instead of the core accept/query/reject flows that can be tested immediately. The research finding was clear: "enforcement focuses on the obligation, not the certificate."

**Prevention:**
- Phase 1 should handle enforcement as a simple status change: "Referred to enforcement" with a reason field
- Don't build separate enforcement screens, penalty calculators, or prosecution workflows
- The portfolio dashboard needs a filter for "referred to enforcement" to track these cases
- Park detailed enforcement for a later milestone after EA/SEPA research and after enforcement policy is defined
- Non-submission management (Stage 6) is more immediately useful than enforcement detail -- build outreach recording before penalty flows

**Detection:** If there are enforcement-specific route files or views with penalty details in Phase 1-3, this pitfall has occurred.

**Phase to address:** Scope decision before Phase 1 starts. Enforcement is Phase 4 at earliest, as a simple escalation flag.

---

### Pitfall 10: Ignoring the "no data" state before obligation calculation

**What goes wrong:** The prototype assumes obligation data always exists. It doesn't handle the period between registration and obligation calculation (~May of the compliance year) when the system should show "no data" or "awaiting packaging data."

**Why it happens:** Mock data is generated with obligations already calculated. The developer doesn't think about the pre-calculation state because they're focused on the review workflow that happens after 31 January.

**Consequences:** The portfolio dashboard doesn't work for the monitoring period (December-January) when regulators are checking progress. Some organisations may have "no data" because their H2 packaging submission hasn't been accepted yet. Without this state, the dashboard implies all obligations are known when they aren't.

**Prevention:**
- Include a "no-data" state in the obligation status model: `obligationStatus: "no-data" | "calculated" | "met" | "partial" | "not-met"`
- Mock data should include 2-3 organisations where obligations haven't been calculated yet (H2 not submitted or not accepted)
- The review page should show "Obligations not yet calculated -- awaiting H2 packaging data submission" rather than empty fields
- The portfolio dashboard should allow filtering to find these organisations

**Detection:** If there is no "no-data" or "awaiting" state in the obligation status enum, or if every mock record has calculated obligations, this pitfall has occurred.

**Phase to address:** Phase 1 (data model), visible in Phase 2 (portfolio view).

---

## Minor Pitfalls

### Pitfall 11: Forgetting glass sub-categories

**What goes wrong:** Glass is shown as a single material row, but the regulations split glass into remelt and aggregate sub-categories with different recycling target implications.

**Prevention:** Decide early whether glass needs sub-rows in the review table. For the prototype, treating glass as one row is acceptable if the sub-categories are flagged as a known simplification. Add a comment in the data model noting the simplification.

**Phase to address:** Phase 1 (data model) -- make the conscious decision and document it.

---

### Pitfall 12: Reusing v2 task allocation patterns without adaptation

**What goes wrong:** The CoC portfolio is modelled as individual tasks in the v2 allocation system (self-assign, auto-distribute, caps). But CoC review is a cohort-based activity, not a queue of independent tasks. Regulators work through a population, not pick from a queue.

**Prevention:** Don't force CoC into the v2 task/allocation model. The portfolio dashboard IS the work management interface. A caseworker might be assigned to review all direct producers, not individual certificates. Keep allocation simple: filter by team, show who reviewed each certificate (audit trail), but don't build task-level allocation.

**Phase to address:** Phase 2 (portfolio dashboard design).

---

### Pitfall 13: Missing the "submitted as not met" edge case

**What goes wrong:** The prototype assumes certificates either declare compliance or are late. But BR7 requires that certificates must be accepted for submission regardless of whether obligation has been met. A producer can submit a certificate saying "I have NOT met my obligations" -- and this is a valid, on-time submission. The prototype doesn't handle this.

**Prevention:**
- The data model needs a `selfDeclaredStatus` field: "met" or "not-met" (what the producer claimed on the certificate)
- This is separate from `obligationStatus` (what the data actually shows)
- The review page should surface any discrepancy between self-declared and calculated status
- A "not met" self-declaration that matches the data is straightforward to accept (the producer is honest about non-compliance)

**Phase to address:** Phase 1 (data model), Phase 3 (review page).

---

### Pitfall 14: Not designing the v3 folder boundary correctly

**What goes wrong:** The v3 CoC prototype starts importing v2 route handlers, layouts, and includes, creating tight coupling. Changes to v2 (ongoing iteration) break v3, or v3 work accidentally modifies v2 files.

**Prevention:**
- v3 gets its own layout file: `views/layouts/v3.njk`
- v3 gets its own routes folder: `routes/v3/`
- v3 gets its own SCSS: `_v3.scss` wrapped in `.v3 { ... }`
- Shared logic (like Companies House validation in `app/lib/`) can be imported -- it is stable
- Data files can be shared or new (`prn-obligations.json` already exists and belongs to v3)
- Do NOT import v2 Nunjucks includes into v3 views -- the layout patterns will differ
- CoC-specific data (obligations, certificate status, queries) goes in new JSON files, not appended to `submissions.json`

**Detection:** If v3 templates use `{% include "v2/includes/..." %}` or v3 routes import from `routes/v2/`, the boundary is leaking.

**Phase to address:** Phase 1 (project setup).

---

### Pitfall 15: Audit trail as an afterthought

**What goes wrong:** The accept/query/reject actions update status fields but don't record who took the action, when, or why. The audit trail is a separate feature added later, requiring a retrofit across all action endpoints.

**Prevention:** From the first action implementation, every state change must record: `{ action, caseworker, date, reason, materials (if query), previousStatus }`. Use an array of activity records per organisation (similar to the notes feature pattern in `app/data/notes.json`). Build the activity log rendering once and include it on every review page from the start.

**Phase to address:** Phase 3 (first action implementation).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|---|---|---|
| Data model design | Single status field (Pitfall 1), wrong year relationships (Pitfall 2), flat totals (Pitfall 5) | Define two-status model, pick concrete year example, key everything by material |
| Portfolio dashboard | Flat list (Pitfall 3), no scheme distinction (Pitfall 8), no "no data" state (Pitfall 10) | Lead with stats, support filtering by type and both status dimensions, include empty states |
| Single review page | Happy path data (Pitfall 4), session bloat (Pitfall 6), missing self-declared status (Pitfall 13) | Craft realistic edge case data, load per-organisation only, model self-declaration separately |
| Query/action flows | Session-only query state (Pitfall 7), missing audit trail (Pitfall 15) | File-backed query persistence, activity log from day one |
| Non-submission management | Enforcement over-build (Pitfall 9) | Keep enforcement as a simple flag, focus on outreach recording |
| v3 project setup | Version boundary leaks (Pitfall 14) | Separate layouts, routes, styles, data; share only stable lib/ code |

---

## Sources

- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/COC_OVERVIEW.md` -- regulatory reference for certificate structure, timeline, and obligations
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/COC_RESEARCH_FINDINGS.md` -- DAERA and NRW research findings on two-status model, review spike, workflow differences
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/COC_PROTOTYPING_BRIEF.md` -- design principles, pain points, scope decisions
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/COC_REQUIREMENTS.md` -- business rules (BR7, BR8), data requirements, certificate actions
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/docs/COC_PROCESS_MAP.md` -- end-to-end user journeys and known pain points
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/.planning/PROJECT.md` -- milestone scope and constraints
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/data/prn-obligations.json` -- existing obligation data structure
- `/Users/alexcolbeck/Github/regulator-responsibility-prototype/app/data/submissions.json` -- existing submission data model (single-status pattern to avoid repeating)
