# Phase 15: CoC Data Foundation - Research

**Researched:** 2026-03-16
**Domain:** Mock data design, utility function patterns, EPR certificate of compliance domain
**Confidence:** HIGH

## Summary

Phase 15 is a pure data phase -- no UI, routes, or templates. It creates `app/data/certificates.json` with 20-30 organisations representing certificate of compliance records for the 2024 compliance year, plus a utility module (`app/lib/coc-utils.js`) that derives obligation status from per-material data. The data must support all downstream CoC phases (16-20): list/filter, detail page, actions, non-submission, and allocation.

The existing codebase provides strong patterns to follow. `prn-obligations.json` demonstrates per-material obligation data structures with material keys (`paper`, `glass`, `aluminium`, `steel`, `plastic`, `wood`). `prn-obligations.js` demonstrates how utility functions consume JSON data and export pure functions. The certificate data is conceptually simpler than PRN data because it captures a point-in-time snapshot (obligations already determined) rather than a live tracking view.

**Primary recommendation:** Create `certificates.json` as a flat object keyed by orgId (matching `prn-obligations.json` pattern), with each record containing submission metadata, per-material obligation snapshot, signer info, review status, and a lightweight history array. Create `coc-utils.js` with a `getObligationStatus()` function that derives met/not-met/partial from per-material data.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- New `app/data/certificates.json` file -- separate from submissions.json and prn-obligations.json
- Links to submissions.json via orgId for orgs that appear in both
- Each certificate record is self-contained: includes its own per-material obligation snapshot (obligation tonnes and acquired tonnes at time of certification)
- Does NOT reference prn-obligations.json at runtime -- certificate captures a point-in-time view
- Includes approved person/signer info embedded in each record (signerName, signerRole, companyNumber)
- Primary certificate data represents 2024 compliance year (first year under EPR)
- Obligations based on 2024 packaging data, certified by 31 January 2025
- Submission statuses: Submitted / Not submitted / Late
- Review statuses: Pending / Approved / Queried / Cancelled
- Obligation status calculated from per-material data, not stored as a field
- A utility function determines: all met = "met", all not met = "not met", mixed = "partial"
- Auto-approve flag is also derived: obligation status = "met" AND review status = "Pending"
- 1 previous year of history (2023 -- pre-EPR, simulated)
- History stored as a `history` array nested within each org's certificate record
- History records are lightweight: year, outcome, date reviewed, reviewer name
- ~25 organisations with even spread across statuses
- Both compliance schemes and direct producers included
- Partial overlap with submissions.json -- some orgs appear in both
- Material coverage varies by org (2-6 materials per org)

### Claude's Discretion
- Exact organisation names and tonnage values
- Exact number of materials per org
- How to handle orgs with very small tonnages (e.g., < 10 tonnes for a material)
- Internal structure of any helper/utility functions for obligation status calculation
- Specific dates and reviewer names in historical records

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-DATA-01 | Mock certificate data with per-material obligation breakdown across 6 material types, linked by orgId | Data structure pattern from prn-obligations.json; material keys and display names established; orgId linkage pattern from submissions.json |
| COC-DATA-02 | Each organisation has submission status and obligation status stored independently as two separate fields | Submission status is a stored field; obligation status is derived via utility function following PRN RAG calculator pattern |
| COC-DATA-03 | Realistic edge cases: fully met, partially met, not met, late, non-submission, near-miss | Data distribution plan below with specific status buckets and tonnage patterns |
| COC-DATA-04 | Historical certificate data for previous compliance years per organisation | Lightweight history array nested in each record; 2023 simulated pre-EPR year |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | Project default | Runtime for utility module | Already in use |
| JSON | N/A | Data storage format | Established pattern (submissions.json, prn-obligations.json) |

### Supporting
No additional libraries needed. This phase uses only native Node.js `require()` for JSON loading and pure JavaScript functions.

## Architecture Patterns

### Recommended File Structure
```
app/
├── data/
│   └── certificates.json       # New: Certificate of compliance mock data
├── lib/
│   └── coc-utils.js            # New: Obligation status calculator + helpers
```

### Pattern 1: JSON Data File Keyed by orgId
**What:** Object with orgId as keys, matching prn-obligations.json structure
**When to use:** Always -- downstream routes will `require()` and look up by orgId
**Example:**
```javascript
// Source: Established pattern from app/data/prn-obligations.json
{
  "certificates": {
    "123456": {
      "orgId": "123456",
      "orgName": "Aluminium Packaging Recycling Organisation",
      "type": "compliance-scheme",
      // ... per-material data, signer, history
    }
  }
}
```

### Pattern 2: Pure Utility Functions with Injectable Parameters
**What:** Functions exported from lib/ that take data as parameters rather than importing it internally
**When to use:** For the obligation status calculator -- follows prn-obligations.js pattern
**Example:**
```javascript
// Source: Established pattern from app/lib/prn-obligations.js
function getObligationStatus(materials) {
  const allMet = materials.every(m => m.acquiredTonnes >= m.obligationTonnes)
  const noneMet = materials.every(m => m.acquiredTonnes < m.obligationTonnes)
  if (allMet) return 'met'
  if (noneMet) return 'not-met'
  return 'partial'
}
```

### Pattern 3: Derived Status (Not Stored)
**What:** Obligation status and auto-approve flag computed at read time, never stored in JSON
**When to use:** Locked decision -- follows Phase 11 RAG calculator pattern
**Why:** Keeps data source-of-truth simple; avoids stale/inconsistent stored status

### Anti-Patterns to Avoid
- **Storing derived status in JSON:** Obligation status must be calculated from per-material data, not stored as a field. Storing it creates a sync risk.
- **Referencing prn-obligations.json:** Certificates are point-in-time snapshots. Never read live PRN data for certificate views.
- **Deep nesting for history:** Keep history records flat and lightweight. No per-material breakdown in history.
- **Inconsistent material keys:** Always use lowercase: `paper`, `glass`, `aluminium`, `steel`, `plastic`, `wood`. Display names: "Paper / Card", "Glass", "Aluminium", "Steel", "Plastic", "Wood".

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Material key/label mapping | Custom lookup per file | Shared constant or reuse from prn-obligations.json convention | 6 materials are fixed across the prototype |
| Number formatting | Custom toLocaleString calls | Reuse `formatNumber()` pattern from prn-obligations.js | Consistency with existing formatted output |

## Common Pitfalls

### Pitfall 1: Tonnage Values That Don't Add Up
**What goes wrong:** Per-material obligation tonnes and acquired tonnes that are mathematically impossible (e.g., 120% obligation met but listed as "not met")
**Why it happens:** Hand-crafting 25 records with 2-6 materials each is error-prone
**How to avoid:** For each org, calculate obligationTonnes = totalTonnes * recyclingTarget (using 2024 targets from COC_OVERVIEW.md), then set acquiredTonnes relative to that. Verify met/not-met/partial is correct for each record.
**Warning signs:** Utility function returns unexpected status for a record

### Pitfall 2: OrgId Collisions with submissions.json
**What goes wrong:** Certificate orgIds that accidentally clash with unrelated submissions.json orgs, or intended overlaps that use wrong orgIds
**Why it happens:** submissions.json has ~40+ orgs with 6-digit IDs
**How to avoid:** Deliberately pick 5-8 orgIds from submissions.json for overlap. Use new 6-digit IDs (in a different range, e.g., 600000-699999) for certificate-only orgs.
**Warning signs:** Route handler finds wrong org when looking up by orgId

### Pitfall 3: Missing Edge Cases in Data Distribution
**What goes wrong:** All orgs end up with similar profiles, making downstream filtering and list views boring/unrealistic
**Why it happens:** Defaulting to "happy path" data
**How to avoid:** Follow the explicit distribution plan below. Tag each record during creation with its intended edge case role.

### Pitfall 4: History Array Structure Mismatch
**What goes wrong:** History records with fields that downstream Phase 17 detail page can't use
**Why it happens:** No clear schema defined upfront
**How to avoid:** Define history record schema now: `{ year, outcome, dateReviewed, reviewerName }`

### Pitfall 5: 2024 Recycling Targets Not Matching Real Regulations
**What goes wrong:** Using 2025 targets (which exist in prn-obligations.json) instead of 2024 targets for the certificate data
**Why it happens:** prn-obligations.json starts at 2025; 2024 targets aren't in the prototype yet
**How to avoid:** The 2024 targets are not in the current `recyclingTargets` object. Since this is simulated pre-EPR first-year data, either: (a) add 2024 targets to the data, or (b) use the 2025 targets as a reasonable approximation (the difference is 1-2 percentage points). Recommendation: embed the obligation tonnes directly in certificate records as pre-calculated values, avoiding any target lookup. The certificate is a snapshot -- it stores the obligation that existed at the time.

## Code Examples

### Certificate Record Structure
```json
{
  "orgId": "123456",
  "orgName": "Aluminium Packaging Recycling Organisation",
  "type": "compliance-scheme",
  "typeLabel": "Compliance scheme",
  "companyNumber": "02837918",
  "complianceYear": "2024",
  "submissionStatus": "Submitted",
  "submissionDate": "28 Jan 2025",
  "reviewStatus": "Pending",
  "reviewDate": null,
  "reviewedBy": null,
  "assignedTo": null,
  "signer": {
    "name": "Peter Charles",
    "role": "Director",
    "signedDate": "28 Jan 2025"
  },
  "materials": {
    "paper": {
      "material": "Paper / Card",
      "obligationTonnes": 2385,
      "acquiredTonnes": 2450
    },
    "glass": {
      "material": "Glass",
      "obligationTonnes": 2745,
      "acquiredTonnes": 2800
    },
    "aluminium": {
      "material": "Aluminium",
      "obligationTonnes": 550,
      "acquiredTonnes": 560
    },
    "plastic": {
      "material": "Plastic",
      "obligationTonnes": 1370,
      "acquiredTonnes": 1400
    }
  },
  "history": [
    {
      "year": "2023",
      "outcome": "Approved",
      "dateReviewed": "15 Mar 2024",
      "reviewerName": "Jane Smith"
    }
  ]
}
```

### Non-Submission Record Structure
```json
{
  "orgId": "650001",
  "orgName": "North Coast Packaging Ltd",
  "type": "direct-producer",
  "typeLabel": "Direct producer",
  "companyNumber": "08192837",
  "complianceYear": "2024",
  "submissionStatus": "Not submitted",
  "submissionDate": null,
  "reviewStatus": "Pending",
  "reviewDate": null,
  "reviewedBy": null,
  "assignedTo": null,
  "signer": null,
  "materials": {
    "paper": {
      "material": "Paper / Card",
      "obligationTonnes": 112,
      "acquiredTonnes": 0
    },
    "plastic": {
      "material": "Plastic",
      "obligationTonnes": 45,
      "acquiredTonnes": 0
    }
  },
  "history": []
}
```

### Obligation Status Utility Function
```javascript
// app/lib/coc-utils.js
/**
 * Derive obligation status from per-material data.
 * Returns 'met', 'not-met', or 'partial'.
 */
function getObligationStatus(materials) {
  const materialKeys = Object.keys(materials)
  if (materialKeys.length === 0) return 'not-met'

  const statuses = materialKeys.map(key => {
    const m = materials[key]
    return m.acquiredTonnes >= m.obligationTonnes ? 'met' : 'not-met'
  })

  const allMet = statuses.every(s => s === 'met')
  const noneMet = statuses.every(s => s === 'not-met')

  if (allMet) return 'met'
  if (noneMet) return 'not-met'
  return 'partial'
}

/**
 * Check if a certificate is an auto-approve candidate.
 * All obligations met AND review status is Pending.
 */
function isAutoApproveCandidate(cert) {
  return getObligationStatus(cert.materials) === 'met'
    && cert.reviewStatus === 'Pending'
    && cert.submissionStatus === 'Submitted'
}

/**
 * Get per-material status breakdown for display.
 * Returns array of material objects with met/not-met status.
 */
function getMaterialBreakdown(materials) {
  return Object.keys(materials).map(key => {
    const m = materials[key]
    const met = m.acquiredTonnes >= m.obligationTonnes
    const shortfall = met ? 0 : m.obligationTonnes - m.acquiredTonnes
    const surplus = met ? m.acquiredTonnes - m.obligationTonnes : 0
    return {
      materialKey: key,
      materialLabel: m.material,
      obligationTonnes: m.obligationTonnes,
      acquiredTonnes: m.acquiredTonnes,
      status: met ? 'met' : 'not-met',
      shortfall: shortfall,
      surplus: surplus
    }
  }).sort((a, b) => a.materialLabel.localeCompare(b.materialLabel))
}

module.exports = {
  getObligationStatus,
  isAutoApproveCandidate,
  getMaterialBreakdown
}
```

## Data Distribution Plan

Target: ~25 organisations across these buckets:

| Bucket | Count | submissionStatus | Obligation | reviewStatus | Notes |
|--------|-------|-----------------|------------|-------------|-------|
| Auto-approve candidates | 5-6 | Submitted | Met (all materials) | Pending | All acquiredTonnes >= obligationTonnes |
| Needs review -- partial | 4-5 | Submitted | Partial (mixed) | Pending | Some materials met, some not |
| Needs review -- not met | 3-4 | Submitted | Not met (most/all short) | Pending | Significant shortfalls |
| Near-miss | 1-2 | Submitted | Partial | Pending | 4-5 materials met, 1-2 within 5% of target |
| Late submission | 2-3 | Late | Mixed | Pending | Submitted after 31 Jan 2025 |
| Non-submission | 3-4 | Not submitted | N/A (no data) | Pending | No certificate filed; acquiredTonnes = 0 |
| Already reviewed | 2-3 | Submitted | Mixed | Approved/Queried/Cancelled | Show realistic reviewed state |

### Type Distribution
- ~10 compliance schemes (larger tonnages, more materials)
- ~15 direct producers (smaller tonnages, fewer materials)

### OrgId Overlap with submissions.json
Pick 5-8 orgIds from existing submissions.json (e.g., `123456`, `131415`, `141516`, `171819`, `272829`) for orgs that appear in both files. These enable Companies House validation in Phase 17. Remaining certificate orgs get new IDs (600000+ range).

### Material Coverage
- Compliance schemes: 4-6 materials (larger operations)
- Direct producers: 2-4 materials (specialised)
- At least 2 orgs with all 6 materials
- At least 3 orgs with only 2 materials

### Tonnage Ranges
- Compliance schemes: 500-8000 tonnes per material obligation
- Large direct producers: 50-500 tonnes per material obligation
- Small direct producers: 10-100 tonnes per material obligation

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Flat obligation total | Per-material breakdown | Phase 11 (prn-obligations.json) | Certificate data MUST follow per-material pattern |
| Single status field | Two-status model (submission + obligation) | v2.0 decision | Never collapse into single status |
| Stored derived status | Calculated at read time | v2.0 decision | Utility function pattern, not JSON field |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual verification (prototype project) |
| Config file | None |
| Quick run command | `node -e "require('./app/lib/coc-utils.js')"` |
| Full suite command | `npm run dev` (visual check) |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-DATA-01 | certificates.json has 20-30 orgs with per-material data | manual | `node -e "const d=require('./app/data/certificates.json'); console.log(Object.keys(d.certificates).length)"` | Wave 0 |
| COC-DATA-02 | Each org has submissionStatus and derived obligation status | manual | `node -e "const d=require('./app/data/certificates.json'); const u=require('./app/lib/coc-utils.js'); const k=Object.keys(d.certificates)[0]; const c=d.certificates[k]; console.log(c.submissionStatus, u.getObligationStatus(c.materials))"` | Wave 0 |
| COC-DATA-03 | Edge cases present in data | manual | Verify by counting records per status bucket | Wave 0 |
| COC-DATA-04 | History array present on orgs | manual | `node -e "const d=require('./app/data/certificates.json'); const k=Object.keys(d.certificates); console.log(k.filter(id => d.certificates[id].history.length > 0).length, 'orgs with history')"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `node -e "require('./app/lib/coc-utils.js')"` (syntax check)
- **Per wave merge:** Verify data loads without error + spot-check 3-4 records
- **Phase gate:** All 4 verification commands above pass

### Wave 0 Gaps
- [ ] `app/data/certificates.json` -- covers COC-DATA-01, COC-DATA-03, COC-DATA-04
- [ ] `app/lib/coc-utils.js` -- covers COC-DATA-02

## Open Questions

1. **2024 recycling targets**
   - What we know: prn-obligations.json has 2025-2027 targets. 2024 was a transitional year.
   - What's unclear: Exact 2024 statutory targets (regulations specify 2025+)
   - Recommendation: Embed pre-calculated obligation tonnes directly in each certificate record. Since 2024 is simulated as the "first EPR year," use values 1-2% below the 2025 targets as a reasonable approximation. This avoids needing a target lookup table for a year that may not have had formal targets.

2. **Non-submission records: should materials be populated?**
   - What we know: Non-submitters have not filed a certificate, so no self-declared data.
   - What's unclear: Whether regulators would see the org's packaging data obligations even without a certificate.
   - Recommendation: Include materials with obligationTonnes (from packaging data submissions) but acquiredTonnes = 0. This lets the detail page show "what they owed" even for non-submitters.

## Sources

### Primary (HIGH confidence)
- `app/data/prn-obligations.json` -- Existing per-material obligation data structure (reviewed in full)
- `app/lib/prn-obligations.js` -- Utility function patterns: calculateMaterialRAG, getOrgObligations, exports (reviewed in full)
- `app/data/submissions.json` -- Org record structure with orgId, companyNumber, persons, type (reviewed first 80 lines)
- `app/routes/v3/index.js` -- v3 route registration pattern using `registerXxxRoutes(router)` (reviewed in full)
- `app/docs/COC_OVERVIEW.md` -- Certificate of compliance domain: who needs one, what it certifies, recycling targets by material (reviewed first 80 lines)

### Secondary (MEDIUM confidence)
- `15-CONTEXT.md` -- All locked decisions and discretion areas for this phase
- `REQUIREMENTS.md` -- COC-DATA-01 through COC-DATA-04 requirement definitions

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, follows established JSON + utility module pattern
- Architecture: HIGH -- directly mirrors prn-obligations.json / prn-obligations.js patterns
- Pitfalls: HIGH -- identified from codebase analysis (orgId collisions, tonnage math, target year)
- Data distribution: HIGH -- derived from locked decisions in CONTEXT.md

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable -- pure data phase with locked decisions)
