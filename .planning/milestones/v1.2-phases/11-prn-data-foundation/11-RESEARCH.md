# Phase 11: PRN Data Foundation - Research

**Researched:** 2026-03-10
**Domain:** PRN obligation data modelling, RAG calculation engine, SLA config extension
**Confidence:** HIGH

## Summary

Phase 11 is a pure data and logic phase with no UI. It establishes the data contract for all downstream PRN features (Phases 12-14). The work involves three deliverables: (1) expanding the existing `prn-obligations.json` from 47 orgs to a curated subset of 20 with `prnAcquired` tonnage data and varied RAG states, (2) creating a new `app/lib/prn-obligations.js` calculator module following the established pattern in `case-management.js`, and (3) extending `sla-config.json` with a `prnBased` section.

The existing codebase provides strong conventions to follow. The `case-management.js` module demonstrates the exact pattern: pure functions, injectable dates, JSON config consumption via `require()`, and exported helpers for testability. The `prn-obligations.json` file already contains recycling targets, full packaging-placed-on-market data for 47 orgs, and `recyclingObligations` with pre-calculated obligation tonnages -- but lacks `prnAcquired` tonnage fields needed for RAG calculation.

**Primary recommendation:** Restructure the 47-org obligation file to a focused 20-org dataset with `prnAcquired` per-material tonnages, then build a calculator module that derives RAG from the time-weighted gap algorithm using configurable thresholds from `sla-config.json`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Time-weighted RAG algorithm: gap = (expected percentage) - (actual percentage met); Green <= 10%, Amber 10-25%, Red > 25%
- Per-material RAG only -- no rolled-up org-level status
- Post-deadline override: after 31 Jan, any material not at 100% becomes red
- Calculator uses `totalTonnes` per material x recycling target = obligation tonnage; packaging class breakdowns are contextual only
- 20 orgs, skewed: ~8 red, ~8 amber, ~4 green; 2-6 materials per org; mixed RAG within orgs
- Obligation year: 2025 (deadline 31 Jan 2026)
- Both direct producers AND compliance schemes have obligation records
- All obligation orgIds link to existing orgs in submissions.json
- `producerSize` field included (all "large" for obligated orgs)
- New `prnBased` top-level section in sla-config.json with: obligation year, deadline (01-31), amber gap threshold (0.10), red gap threshold (0.25)
- Recycling targets stay in prn-obligations.json (domain data, not SLA config)
- Reference date passed as function parameter (not in config)
- Multiple focused exports: `calculateMaterialRAG()`, `getOrgObligations()`, `getObligationSummary()`
- `calculateMaterialRAG(materialData, referenceDate)` returns `{ status, gap, obligationTonnes, acquiredTonnes }`

### Claude's Discretion
- Exact mock organisation names and tonnage values
- Internal helper function structure within the module
- Test approach and test data setup
- How to handle edge cases (e.g., org with 0 tonnes for a material)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PRN-DATA-01 | Mock obligation data file with per-material tonnages for 15-25 orgs linked by orgId | Existing `prn-obligations.json` has 47 orgs with full packaging data and recycling obligations already calculated. Needs pruning to 20 orgs and addition of `prnAcquired` tonnage fields per material. All 47 orgIds already exist in `submissions.json`. |
| PRN-DATA-02 | RAG calculation module using timeline-based algorithm | `case-management.js` provides the exact module pattern: pure functions, injectable `now`/reference date, config via `require()`, exported helpers. Algorithm is fully specified in CONTEXT.md decisions. |
| PRN-DATA-03 | SLA config extension adding PRN thresholds to `sla-config.json` | Existing `sla-config.json` has two top-level sections (`deadlineBased`, `ageBased`). New `prnBased` section follows identical conventions. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | (project default) | Calculator module runtime | Already used for all `app/lib/` modules |
| JSON | N/A | Data storage format | Established pattern for all `app/data/` files |

### Supporting
No additional libraries needed. This phase uses only built-in Node.js capabilities and the project's existing JSON data loading pattern.

**Installation:**
```bash
# No new dependencies required
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── data/
│   ├── prn-obligations.json    # MODIFY: Prune to 20 orgs, add prnAcquired tonnages
│   └── sla-config.json         # MODIFY: Add prnBased section
├── lib/
│   ├── case-management.js      # EXISTING: Reference pattern
│   └── prn-obligations.js      # NEW: RAG calculator module
```

### Pattern 1: Injectable Date for Testability
**What:** All date-dependent functions accept a reference date parameter rather than using `new Date()` internally.
**When to use:** Any function whose output depends on the current date.
**Example (from case-management.js):**
```javascript
// Established pattern in this codebase
function buildTaskList (submissions, now) {
  if (!now) now = new Date()
  // ... uses now throughout
}

// New module follows same pattern
function calculateMaterialRAG (materialData, referenceDate) {
  if (!referenceDate) referenceDate = new Date()
  // ... uses referenceDate throughout
}
```

### Pattern 2: Config-Driven Thresholds
**What:** Threshold values live in JSON config files, not hardcoded in logic.
**When to use:** Any values that regulators or designers might want to adjust.
**Example (from sla-config.json):**
```javascript
// Existing pattern
const slaConfig = require('../data/sla-config.json')
const { slaDays, yellowPercent } = slaConfig.ageBased['approved-person']

// New pattern follows same structure
const { amberGapThreshold, redGapThreshold } = slaConfig.prnBased
```

### Pattern 3: Pure Function Exports
**What:** Modules export pure functions with no side effects. Data flows in via parameters, results flow out via return values.
**When to use:** All utility modules in `app/lib/`.
**Example:**
```javascript
// case-management.js exports
module.exports = {
  buildTaskList,
  groupTasksByOrg,
  parseSubmissionDate,
  daysBetween,
  // ...
}

// prn-obligations.js should follow same pattern
module.exports = {
  calculateMaterialRAG,
  getOrgObligations,
  getObligationSummary,
  // Internal helpers exported for testing
}
```

### Anti-Patterns to Avoid
- **Hardcoded thresholds:** Never put 0.10 or 0.25 gap thresholds in the JS module. They belong in sla-config.json.
- **Date mutation:** Never call `new Date()` without allowing injection. This makes demos with mock data impossible.
- **Org-level RAG rollup:** CONTEXT.md explicitly forbids this. Each material has its own independent RAG status.
- **Derived data in JSON:** Don't pre-calculate RAG status in prn-obligations.json. The calculator module derives it at runtime from raw tonnage data + reference date.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date parsing | Custom date parser | `parseSubmissionDate()` from case-management.js | Already handles the "15 Nov 2025" format used in this project |
| Day counting | Manual ms math | `daysBetween()` from case-management.js | Already tested, handles floor correctly |
| Obligation tonnage | Manual calculation | `totalTonnes * recyclingTarget` | Single formula, but centralise it in the calculator so downstream features don't reimplement |

**Key insight:** The existing `case-management.js` already exports date helpers (`parseSubmissionDate`, `daysBetween`) that the new module can import directly. No need to duplicate.

## Common Pitfalls

### Pitfall 1: Pre-calculated vs Runtime RAG
**What goes wrong:** Storing RAG status in the JSON file makes it stale -- it depends on the reference date.
**Why it happens:** The existing `recyclingObligations` section has static `status` and `statusColour` fields, which might tempt reuse.
**How to avoid:** The JSON file stores only raw tonnage data (`totalTonnes`, `prnAcquired` tonnages). RAG is always calculated at runtime by the module.
**Warning signs:** If you see `status: "red"` in the data file being read by downstream features instead of calling the calculator.

### Pitfall 2: Forgetting the Post-Deadline Override
**What goes wrong:** After 31 Jan 2026, orgs with 95% met still show as green instead of red.
**Why it happens:** The time-weighted algorithm handles in-progress years well but needs a separate check for past-deadline scenarios.
**How to avoid:** Check `if (referenceDate > deadline && percentageMet < 100) return 'red'` before running the gap algorithm.
**Warning signs:** Any org showing amber or green after the deadline date with less than 100% met.

### Pitfall 3: Missing Materials Treated as Failure
**What goes wrong:** An org with only 3 materials shows "not met" for the other 3.
**Why it happens:** Iterating over all 6 material types rather than only materials present in the org's data.
**How to avoid:** `getOrgObligations()` should only return RAG for materials that exist in the org's `packagingPlacedOnMarket` object.
**Warning signs:** Orgs showing 6 material rows when they only handle 3 materials.

### Pitfall 4: Division by Zero in Gap Calculation
**What goes wrong:** Org has 0 totalTonnes for a material, leading to 0 obligation tonnes and division by zero.
**Why it happens:** Edge case in data -- a material entry exists but with 0 tonnes.
**How to avoid:** If obligation tonnes is 0, treat as 100% met (no obligation to fulfil). Return green with gap 0.
**Warning signs:** NaN or Infinity appearing in gap calculations.

### Pitfall 5: Obligation Tonnage Rounding
**What goes wrong:** Obligation tonnes calculated as e.g. 323.25 but displayed as-is.
**Why it happens:** `totalTonnes * recyclingTarget` produces decimals.
**How to avoid:** Round to nearest tonne using `Math.round()` as per the regulations ("rounded to the nearest tonne" per Schedule 5).
**Warning signs:** Decimal tonnage values appearing in downstream displays.

## Code Examples

### RAG Calculator Core Logic
```javascript
// Source: Derived from CONTEXT.md decisions + case-management.js patterns
const slaConfig = require('../data/sla-config.json')
const obligationData = require('../data/prn-obligations.json')

/**
 * Calculate RAG status for a single material.
 *
 * @param {object} materialData - { totalTonnes, prnAcquiredTonnes }
 * @param {number} recyclingTarget - e.g. 0.55 for plastic 2025
 * @param {Date} referenceDate - Current/demo date
 * @param {object} config - { deadline, amberGapThreshold, redGapThreshold, obligationYear }
 * @returns {object} { status, gap, obligationTonnes, acquiredTonnes, percentageMet }
 */
function calculateMaterialRAG (materialData, recyclingTarget, referenceDate, config) {
  const obligationTonnes = Math.round(materialData.totalTonnes * recyclingTarget)

  // Edge case: no obligation
  if (obligationTonnes === 0) {
    return { status: 'green', gap: 0, obligationTonnes: 0, acquiredTonnes: 0, percentageMet: 100 }
  }

  const acquiredTonnes = materialData.prnAcquiredTonnes || 0
  const percentageMet = (acquiredTonnes / obligationTonnes) * 100

  // Parse deadline from config
  const [deadlineMonth, deadlineDay] = config.deadline.split('-').map(Number)
  const deadlineDate = new Date(parseInt(config.obligationYear) + 1, deadlineMonth - 1, deadlineDay)

  // Post-deadline override
  if (referenceDate > deadlineDate && percentageMet < 100) {
    return { status: 'red', gap: 100 - percentageMet, obligationTonnes, acquiredTonnes, percentageMet }
  }

  // Time-weighted gap calculation
  const yearStart = new Date(parseInt(config.obligationYear), 0, 1)
  const totalDays = daysBetween(yearStart, deadlineDate)
  const elapsedDays = daysBetween(yearStart, referenceDate)
  const expectedPercent = Math.min((elapsedDays / totalDays) * 100, 100)
  const gap = expectedPercent - percentageMet

  if (gap > config.redGapThreshold * 100) {
    return { status: 'red', gap, obligationTonnes, acquiredTonnes, percentageMet }
  } else if (gap > config.amberGapThreshold * 100) {
    return { status: 'amber', gap, obligationTonnes, acquiredTonnes, percentageMet }
  } else {
    return { status: 'green', gap, obligationTonnes, acquiredTonnes, percentageMet }
  }
}
```

### SLA Config Extension Shape
```json
{
  "deadlineBased": { ... },
  "ageBased": { ... },
  "prnBased": {
    "obligationYear": "2025",
    "deadline": "01-31",
    "amberGapThreshold": 0.10,
    "redGapThreshold": 0.25
  }
}
```

### Mock Data Shape (per org in prn-obligations.json)
```json
{
  "orgName": "Example Producer Ltd",
  "orgId": "123456",
  "producerSize": "large",
  "obligationYear": "2025",
  "obligationDeadline": "31 January 2026",
  "packagingPlacedOnMarket": {
    "plastic": {
      "material": "Plastic",
      "totalTonnes": 420,
      "householdTonnes": 269,
      "nonHouseholdTonnes": 151,
      "packagingClasses": { "primary": 197, "secondary": 71, "tertiary": 142, "shipment": 10 }
    }
  },
  "prnAcquired": {
    "plastic": {
      "material": "Plastic",
      "acquiredTonnes": 85,
      "lastUpdated": "15 Nov 2025"
    }
  }
}
```

### getOrgObligations() Pattern
```javascript
/**
 * Get all material obligations for an org with RAG status.
 *
 * @param {string} orgId - Organisation ID
 * @param {Date} referenceDate - Current/demo date
 * @returns {object|null} { orgId, orgName, materials: [{ material, status, gap, obligationTonnes, acquiredTonnes, percentageMet }] }
 */
function getOrgObligations (orgId, referenceDate) {
  const org = obligationData.obligations[orgId]
  if (!org) return null

  const config = slaConfig.prnBased
  const targets = obligationData.recyclingTargets[config.obligationYear]
  const materials = []

  for (const [key, packaging] of Object.entries(org.packagingPlacedOnMarket)) {
    const acquired = org.prnAcquired && org.prnAcquired[key]
    const materialData = {
      totalTonnes: packaging.totalTonnes,
      prnAcquiredTonnes: acquired ? acquired.acquiredTonnes : 0
    }
    const rag = calculateMaterialRAG(materialData, targets[key], referenceDate, config)
    materials.push({ materialKey: key, materialLabel: packaging.material, ...rag })
  }

  return { orgId: org.orgId, orgName: org.orgName, producerSize: org.producerSize, materials }
}
```

### getObligationSummary() Pattern
```javascript
/**
 * Get counts of orgs by RAG status across all obligations.
 *
 * @param {Date} referenceDate - Current/demo date
 * @returns {object} { red: number, amber: number, green: number, total: number }
 */
function getObligationSummary (referenceDate) {
  const orgIds = Object.keys(obligationData.obligations)
  let red = 0, amber = 0, green = 0

  for (const orgId of orgIds) {
    const result = getOrgObligations(orgId, referenceDate)
    if (!result) continue
    // Org counts towards worst material status
    const hasRed = result.materials.some(m => m.status === 'red')
    const hasAmber = result.materials.some(m => m.status === 'amber')
    if (hasRed) red++
    else if (hasAmber) amber++
    else green++
  }

  return { red, amber, green, total: orgIds.length }
}
```

Note: `getObligationSummary` uses worst-material for org counting (for dashboard stat cards in Phase 12), but individual materials retain independent RAG per the locked decision of no org-level rollup. This is a counting function, not an org status.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Static status in JSON | Runtime RAG calculation from raw tonnages | This phase | Enables demo date injection for realistic walkthroughs |
| 47 orgs with incomplete data | 20 curated orgs with full prnAcquired fields | This phase | Focused, realistic dataset with deliberate RAG distribution |
| No PRN config in SLA | `prnBased` section in sla-config.json | This phase | Configurable thresholds without code changes |

## Existing Data Analysis

### Current prn-obligations.json State
- **47 organisations** with full `packagingPlacedOnMarket` data (all 6 materials per org)
- `recyclingObligations` section has pre-calculated obligation tonnages and static statuses
- `prnsObtained` section exists with individual PRN/PERN note records (detailed but heavyweight)
- **Missing:** Simple `prnAcquired` tonnage-per-material field needed for RAG calculation
- **Issue:** All 47 orgs have all 6 materials. CONTEXT.md requires 2-6 materials per org for variety.

### Required Data Transformation
1. **Prune** from 47 to 20 orgs (select subset that links to submissions.json)
2. **Add** `prnAcquired` object per org with `acquiredTonnes` per material
3. **Remove** some materials from some orgs (currently all have 6, need 2-6 variety)
4. **Calibrate** `acquiredTonnes` values to produce target RAG distribution (~8 red, ~8 amber, ~4 green)
5. **Keep** `recyclingTargets` section as-is (already correct per regulations)
6. **Keep or simplify** `recyclingObligations` (pre-calculated values may be useful for cross-checking but calculator derives them at runtime)
7. **Simplify** `prnsObtained` -- the detailed PRN note records are Phase 13+ detail view data (PRN-DET-01, future requirement). For this phase, only the aggregate `acquiredTonnes` per material matters.

### Submissions Linkage
All 47 existing obligation orgIds are present in submissions.json. Selecting any 20 will satisfy the linkage requirement.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Node.js built-in assert / manual verification |
| Config file | none -- prototype project, no test runner configured |
| Quick run command | `node -e "const m = require('./app/lib/prn-obligations.js'); ..."` |
| Full suite command | Manual verification via node REPL |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PRN-DATA-01 | 20 orgs with per-material tonnages linked to submissions.json | smoke | `node -e "const d = require('./app/data/prn-obligations.json'); console.log(Object.keys(d.obligations).length)"` | N/A (data file) |
| PRN-DATA-02 | Calculator returns correct RAG for known inputs | unit | `node -e "const m = require('./app/lib/prn-obligations.js'); const r = m.calculateMaterialRAG({totalTonnes:100, prnAcquiredTonnes:20}, 0.55, new Date('2025-10-01')); console.log(r)"` | Wave 0 |
| PRN-DATA-03 | sla-config.json has prnBased section with correct keys | smoke | `node -e "const c = require('./app/data/sla-config.json'); console.log(JSON.stringify(c.prnBased))"` | N/A (config file) |

### Sampling Rate
- **Per task commit:** Quick node -e verification of module exports
- **Per wave merge:** Full manual test with multiple reference dates
- **Phase gate:** All three requirements verified with node REPL commands

### Wave 0 Gaps
- [ ] `app/lib/prn-obligations.js` -- the module being created (is the deliverable itself)
- No test framework to install -- prototype project uses manual verification

## Open Questions

1. **Should `recyclingObligations` and `prnsObtained` sections remain in the pruned data?**
   - What we know: These sections have pre-calculated static data. The calculator derives obligation tonnages at runtime. The detailed `prnsObtained` notes are for PRN-DET-01 (future, deferred).
   - What's unclear: Whether keeping them alongside `prnAcquired` creates confusion or useful cross-reference.
   - Recommendation: Keep `recyclingObligations` for reference but remove the detailed `prnsObtained` notes array. Add the simple `prnAcquired` summary object. This keeps the file manageable while preserving useful contextual data.

2. **Can helper functions from case-management.js be shared?**
   - What we know: `parseSubmissionDate` and `daysBetween` are exported from case-management.js.
   - What's unclear: Whether to import from case-management.js or duplicate in prn-obligations.js.
   - Recommendation: Import from case-management.js. The functions are already exported and tested. Cross-module dependency within `app/lib/` is acceptable for utility functions.

## Sources

### Primary (HIGH confidence)
- `app/lib/case-management.js` -- established module pattern, date helpers, config loading
- `app/data/prn-obligations.json` -- existing data structure (47 orgs, recycling targets)
- `app/data/sla-config.json` -- existing config structure (deadlineBased, ageBased)
- `app/data/submissions.json` -- 125 submissions with orgId linkage
- `docs/PRN_OBLIGATIONS.md` -- domain reference for recycling targets, obligation calculation, deadlines
- `.planning/phases/11-prn-data-foundation/11-CONTEXT.md` -- locked decisions and API design

### Secondary (MEDIUM confidence)
- None needed -- all decisions are locked and codebase patterns are clear

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, follows existing patterns exactly
- Architecture: HIGH -- module pattern is established, API shape is locked in CONTEXT.md
- Pitfalls: HIGH -- derived from direct analysis of existing data structure and algorithm requirements

**Research date:** 2026-03-10
**Valid until:** 2026-04-10 (stable -- no external dependencies)
