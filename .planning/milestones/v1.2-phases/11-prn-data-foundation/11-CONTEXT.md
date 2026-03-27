# Phase 11: PRN Data Foundation - Context

**Gathered:** 2026-03-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Mock PRN obligation data, a RAG calculation engine, and SLA config extension — establishing the data contract that all downstream PRN features (dashboard stats, org obligation tables, chase tasks) depend on. No UI in this phase.

</domain>

<decisions>
## Implementation Decisions

### RAG calculation logic
- Time-weighted algorithm: compare actual progress against expected pace based on days elapsed in obligation year
- Gap = (expected percentage) - (actual percentage met)
- Green: gap <= 10% (on track or ahead)
- Amber: gap 10-25% (falling behind)
- Red: gap > 25% (significantly behind)
- Per-material RAG only — no rolled-up org-level status. Downstream features reference specific materials
- Post-deadline override: after 31 Jan, any material where obligation is not 100% met automatically becomes red
- Calculator uses `totalTonnes` per material × recycling target = obligation tonnage. Packaging class breakdowns (primary, secondary, etc.) are contextual info only, not used in RAG calculation

### Mock data distribution
- 20 orgs, skewed towards problem cases: ~8 red, ~8 amber, ~4 green
- Material coverage varies by org (2-6 materials per org, not all 6 for every org)
- Mixed RAG states within a single org (e.g., green on paper but red on plastic)
- Obligation year: 2025 (first year of EPR obligations, deadline 31 Jan 2026)

### Obligation-to-org linkage
- Both direct producers AND compliance schemes have obligation records
- All obligation orgIds link to existing orgs in submissions.json — no standalone obligation-only orgs
- `producerSize` field included on each record (all "large" for obligated orgs) to support regulatory rule validation

### SLA config shape
- New `prnBased` top-level section in sla-config.json (alongside `deadlineBased` and `ageBased`)
- Contains: obligation year, deadline (01-31), amber gap threshold (0.10), red gap threshold (0.25)
- Recycling targets stay in prn-obligations.json (domain data, not SLA config)
- Reference date passed as function parameter to calculator (not in config) — clean for testing and demos

### Module API design
- Multiple focused exports: `calculateMaterialRAG()`, `getOrgObligations()`, `getObligationSummary()`
- `calculateMaterialRAG(materialData, referenceDate)` returns `{ status, gap, obligationTonnes, acquiredTonnes }`
- Injectable reference date enables realistic demos with mock data

### Claude's Discretion
- Exact mock organisation names and tonnage values
- Internal helper function structure within the module
- Test approach and test data setup
- How to handle edge cases (e.g., org with 0 tonnes for a material)

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches. User chose recommended options throughout, prioritising realistic data variety and clean architecture.

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/lib/case-management.js`: Established pattern for utility modules — exports functions, uses `sla-config.json`, has date helpers (`parseSubmissionDate`, `daysBetween`) that could be reused or referenced
- `app/data/prn-obligations.json`: Already has recycling targets (2025-2027) and a started obligation structure with per-material tonnages, packaging classes, and `prnAcquired` fields — needs expanding to 20 orgs
- `app/data/sla-config.json`: Two existing patterns (`deadlineBased`, `ageBased`) — new `prnBased` section follows the same JSON structure conventions

### Established Patterns
- Utility modules in `app/lib/` export pure functions that take data + config as parameters
- JSON config files in `app/data/` are `require()`-ed directly by modules
- `buildTaskList(submissions, now)` in case-management.js shows the established pattern of injectable date for testability

### Integration Points
- `prn-obligations.json` obligations keyed by `orgId` matching `submissions.json` org records
- `sla-config.json` extended with `prnBased` section — consumed by new `lib/prn-obligations.js`
- `team-config.json` will add `prn-evidence` task type in Phase 12 (not this phase)

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 11-prn-data-foundation*
*Context gathered: 2026-03-10*
