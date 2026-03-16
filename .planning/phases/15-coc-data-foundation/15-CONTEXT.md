# Phase 15: CoC Data Foundation - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Mock certificate of compliance data (`certificates.json`) for 20-30 organisations, supporting all downstream CoC features (list, detail, actions, non-submission, allocation). This phase is purely data — no UI, no routes, no templates. The data establishes the two-status model, per-material obligation snapshots, and historical certificate records.

</domain>

<decisions>
## Implementation Decisions

### Data file structure
- New `app/data/certificates.json` file — separate from submissions.json and prn-obligations.json
- Links to submissions.json via orgId for orgs that appear in both
- Each certificate record is self-contained: includes its own per-material obligation snapshot (obligation tonnes and acquired tonnes at time of certification)
- Does NOT reference prn-obligations.json at runtime — certificate captures a point-in-time view; prn-obligations.json stays as the "live" during-year view
- Includes approved person/signer info embedded in each record (signerName, signerRole, companyNumber) — the signer may differ from the registration approved person

### Compliance year
- Primary certificate data represents **2024 compliance year** (first year under EPR)
- Obligations based on 2024 packaging data, certified by 31 January 2025
- Regulators would be reviewing these now in 2026

### Submission statuses
- Three values: **Submitted** / **Not submitted** / **Late**
- "Late" = submitted after 31 Jan deadline
- "Not submitted" = deadline passed with no certificate

### Review statuses
- Four values: **Pending** / **Approved** / **Queried** / **Cancelled**
- Maps to the three Phase 18 actions (approve, query, cancel) plus initial state
- No separate "Auto-approved" status — auto-approve candidates are derived (obligation = met AND review = Pending)

### Obligation status
- **Calculated from per-material data**, not stored as a field
- A utility function determines: all met = "met", all not met = "not met", mixed = "partial"
- Follows the Phase 11 RAG calculator pattern of deriving status from data
- Auto-approve flag is also derived: obligation status = "met" AND review status = "Pending"

### Historical certificates
- 1 previous year of history (2023 — pre-EPR, simulated)
- Stored as a `history` array nested within each org's certificate record in the same file
- History records are lightweight: year, outcome (approved/cancelled/queried), date reviewed, reviewer name
- No full material breakdown in history — summary only
- Include mixed histories: some orgs clean (approved both years), some queried-then-resolved, some cancelled

### Data distribution
- ~25 organisations with **even spread** across statuses
- Roughly equal numbers in each submission status bucket and obligation status bucket
- Both **compliance schemes and direct producers** included
- Partial overlap with submissions.json — some orgs appear in both (enables CH validation), others are certificate-only
- Material coverage varies by org (2-6 materials per org, not all 6 for every org)
- Mixed obligation states within a single org (e.g., met on paper but not met on plastic)

### Edge cases
- **Near miss**: 1-2 orgs with 4-5 materials met but 1-2 materials within 5% of target — query candidate, not cancel
- **Fully met auto-approve**: several orgs where all materials have obligations met — auto-approve candidates
- **Not met across the board**: orgs where most/all materials are significantly short
- **Late submission**: orgs that submitted after the 31 Jan deadline
- **Non-submission**: orgs with no certificate at all
- **Already reviewed**: 2-3 orgs with Approved/Queried/Cancelled status to populate the list in a realistic state

### Claude's Discretion
- Exact organisation names and tonnage values
- Exact number of materials per org
- How to handle orgs with very small tonnages (e.g., < 10 tonnes for a material)
- Internal structure of any helper/utility functions for obligation status calculation
- Specific dates and reviewer names in historical records

</decisions>

<specifics>
## Specific Ideas

- The certificate is a point-in-time snapshot — this is how it works in reality. The certificate captures obligations and evidence as of the certification date, while prn-obligations.json represents the live during-year view.
- The signer/approved person is embedded in the certificate record because the person who certifies compliance may not be the same approved person on the registration.
- History records are deliberately lightweight (outcome summary only) — the detail page just needs to show "2023: Approved on 15 Mar 2024 by Jane Smith" style entries.
- Near-miss orgs are the most interesting review decision — close enough to query rather than cancel outright.

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/data/prn-obligations.json`: Existing per-material obligation structure with `awaitingTonnes`/`acceptedTonnes` split — certificates.json should use a similar material shape for consistency
- `app/lib/prn-obligations.js`: `calculateMaterialRAG()` and `getOrgObligations()` — patterns for how utility functions consume obligation data. Certificate obligation status calculator should follow the same pattern
- `app/data/submissions.json`: Existing org records with orgId, companyNumber, persons array — certificate orgs that overlap should use matching orgIds

### Established Patterns
- JSON data files in `app/data/` are `require()`-ed directly by route modules
- Utility modules in `app/lib/` export pure functions with injectable parameters
- Material keys are lowercase: `paper`, `glass`, `aluminium`, `steel`, `plastic`, `wood`
- Material display names: "Paper / Card", "Glass", "Aluminium", "Steel", "Plastic", "Wood"

### Integration Points
- `certificates.json` keyed by orgId — downstream routes will `require()` it directly
- Obligation status utility function will live in a new module (e.g., `lib/coc-utils.js`) or extend existing `lib/prn-obligations.js`
- Partial orgId overlap with submissions.json enables CH validation in Phase 17

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 15-coc-data-foundation*
*Context gathered: 2026-03-16*
