# Phase 8: Validation Logic - Research

**Researched:** 2026-02-27
**Domain:** Name/role comparison logic, data normalisation, structured result generation
**Confidence:** HIGH

## Summary

Phase 8 builds a standalone validation module (`lib/person-validator.js`) that compares submitted person data against Companies House officer records. The core challenges are name format normalisation (submitted "Forename Surname" vs CH "SURNAME, Forename"), role mapping via a lookup table, and producing structured match results (green/amber/red/not-checked) with reason text.

This is entirely within-project logic -- no external libraries are needed. The Companies House API client (`lib/companies-house.js`) already returns mapped camelCase data via `getCompanyProfile` and `getCompanyOfficers`. The validator consumes those outputs and produces structured results that Phase 9 will display.

**Primary recommendation:** Build a single pure-function module (`lib/person-validator.js`) with no side effects, taking submission data + CH API responses as inputs and returning a structured validation result object. All normalisation helpers (name parsing, title stripping, role mapping) should be internal to the module but individually testable via exports.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Exact match only after normalisation and lowercasing -- no fuzzy matching
- Normalise CH format ("SURNAME, Forename") to "Forename Surname" before comparing
- Strip common titles (Mr, Mrs, Dr, etc.) and suffixes (OBE, MBE, etc.) before comparing
- Ignore middle names -- "Graham King" matches "KING, Graham James"
- Treat hyphens as part of the name -- "Lloyd-Jones" only matches "Lloyd-Jones", not "Jones" or "Lloyd"
- Four states: green (full match), amber (partial match), red (no match), not-checked (grey)
- Green: name AND role both match
- Amber: name matches but role differs
- Red: no matching name found among CH officers
- Not-checked: person skipped (Admin/Basic type) or API unavailable
- Each result includes reason text explaining WHY
- Each result stores the matched Companies House officer data (name, role) alongside
- Only 'active' company status is OK -- all other statuses produce a company-level warning
- Person-level validation still runs even when company status warning is raised
- Company status warning is a top-level flag on the overall validation result
- Include company name comparison: submitted orgName vs CH company_name (ALL CAPS), flag mismatch as warning
- Submitted roles mapped to CH equivalents via lookup table, handling case normalisation
- On demand via route -- caseworker triggers validation for a specific submission
- Results stored in session data keyed by submission ID
- Re-running validation overwrites previous results
- Validation only runs for persons with type "Approved person" or "Delegated person"
- Standalone validation module in lib/ (e.g. lib/person-validator.js)
- Module takes submission data + CH API response and returns structured results
- Clean separation from route handlers

### Claude's Discretion
- Exact list of titles/suffixes to strip
- Role mapping lookup table entries
- Session data key naming convention
- Internal data structure shapes for results

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| CHVAL-01 | System can match a submitted person name against CH officer names despite format differences | Name normalisation pipeline: parse CH "SURNAME, Forename" format, strip titles/suffixes, lowercase, compare forename+surname ignoring middle names |
| CHVAL-02 | System can map submitted person roles to CH officer roles via lookup table | Role mapping lookup table with submitted roles as keys and CH role strings as values |
| CHVAL-03 | System checks whether the company is active on Companies House | Company status check against `companyStatus` field from `getCompanyProfile` response -- only 'active' is OK |
| CHVAL-04 | System identifies partial matches (name match, role differs) as amber/warning | Three-tier result logic: check name first, then role. Name match + role match = green, name match + role mismatch = amber, no name match = red |
| CHVAL-05 | Validation only runs for Approved person and Delegated person types | Filter persons array by `type` field before validation loop -- skip "Admin user" and "Basic user" with not-checked result |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | (project version) | Runtime | Already in use |
| Jest | (project version) | Unit testing | Already configured in `jest.config.js`, existing test patterns in `tests/` |

### Supporting
No additional libraries needed. This phase is pure JavaScript string manipulation and object construction.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom name parsing | `string-similarity` fuzzy matching | User explicitly decided exact match only -- no fuzzy matching |
| Manual role lookup | Database/config file | Lookup table as a plain JS object is simpler and sufficient for prototype |

**Installation:**
```bash
# No new packages needed
```

## Architecture Patterns

### Recommended Project Structure
```
app/
├── lib/
│   ├── companies-house.js        # Existing - API client
│   └── person-validator.js       # NEW - Validation logic module
tests/
├── lib/
│   ├── companies-house.test.js   # Existing
│   └── person-validator.test.js  # NEW - Validation tests
```

### Pattern 1: Pure Function Validator Module
**What:** A module that exports a single main function (`validateSubmission`) plus individual helper functions for unit testing. Takes plain data objects in, returns plain result objects out. No side effects, no session access, no API calls.
**When to use:** Always -- this is the only pattern for this phase.
**Example:**
```javascript
// lib/person-validator.js

/**
 * Main entry point -- validates all persons in a submission
 * against Companies House data.
 *
 * @param {object} submission - Submission object from session data
 * @param {object} profileResult - Result from getCompanyProfile()
 * @param {object} officersResult - Result from getCompanyOfficers()
 * @returns {object} Structured validation result
 */
function validateSubmission (submission, profileResult, officersResult) {
  const result = {
    submissionId: submission.orgId,
    companyNumber: submission.companyNumber,
    timestamp: new Date().toISOString(),
    companyStatus: buildCompanyStatus(submission, profileResult),
    personResults: [],
    summary: { green: 0, amber: 0, red: 0, notChecked: 0 }
  }

  const persons = submission.persons || []
  const officers = officersResult.success ? officersResult.data.officers : []

  for (const person of persons) {
    const personResult = validatePerson(person, officers)
    result.personResults.push(personResult)
    result.summary[personResult.status === 'not-checked' ? 'notChecked' : personResult.status]++
  }

  return result
}
```

### Pattern 2: Name Normalisation Pipeline
**What:** A chain of transformations to normalise both submitted names and CH officer names into a comparable format.
**When to use:** Every name comparison.
**Example:**
```javascript
// Titles to strip (case-insensitive)
const TITLES = ['mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'professor', 'sir', 'dame', 'lord', 'lady', 'rev', 'reverend']

// Suffixes to strip (case-insensitive)
const SUFFIXES = ['obe', 'mbe', 'cbe', 'dbe', 'kbe', 'gbe', 'qc', 'kc', 'jp', 'mp', 'phd', 'dphil', 'ma', 'msc', 'bsc', 'ba', 'fca', 'aca', 'esq', 'jr', 'sr', 'ii', 'iii']

/**
 * Parse CH officer name "SURNAME, Forename [Middle]" to { forename, surname }
 */
function parseChName (chName) {
  const parts = chName.split(',')
  if (parts.length < 2) return { forename: '', surname: chName.trim().toLowerCase() }
  const surname = parts[0].trim().toLowerCase()
  const forenameParts = parts[1].trim().toLowerCase().split(/\s+/)
  const forename = forenameParts[0] || '' // first token only, ignore middle names
  return { forename, surname }
}

/**
 * Parse submitted name "Forename [Middle] Surname" to { forename, surname }
 * Strips titles and suffixes.
 */
function parseSubmittedName (name) {
  let tokens = name.trim().toLowerCase().split(/\s+/)
  // Strip leading titles
  while (tokens.length > 0 && TITLES.includes(tokens[0])) {
    tokens.shift()
  }
  // Strip trailing suffixes
  while (tokens.length > 0 && SUFFIXES.includes(tokens[tokens.length - 1])) {
    tokens.pop()
  }
  if (tokens.length === 0) return { forename: '', surname: '' }
  if (tokens.length === 1) return { forename: '', surname: tokens[0] }
  // First token = forename, last token = surname, middle ignored
  return { forename: tokens[0], surname: tokens[tokens.length - 1] }
}

/**
 * Compare two parsed names for equality.
 */
function namesMatch (submitted, chOfficer) {
  const sub = parseSubmittedName(submitted)
  const ch = parseChName(chOfficer)
  return sub.forename === ch.forename && sub.surname === ch.surname
}
```

### Pattern 3: Role Mapping Lookup
**What:** A plain object mapping submitted role strings to their CH equivalents.
**When to use:** Every role comparison.
**Example:**
```javascript
/**
 * Maps submitted person roles to Companies House officer_role values.
 * CH roles from the API (after mapOfficersResponse): 'director', 'secretary'
 * These are the two primary officer roles on Companies House.
 */
const ROLE_MAP = {
  'director': 'director',
  'managing director': 'director',
  'operations director': 'director',
  'compliance director': 'director',
  'environmental director': 'director',
  'innovation director': 'director',
  'partnership director': 'director',
  'consulting director': 'director',
  'recovery director': 'director',
  'enterprise director': 'director',
  'solutions director': 'director',
  'specialist director': 'director',
  'alliance director': 'director',
  'group director': 'director',
  'advisory director': 'director',
  'chief executive': 'director',
  'company secretary': 'secretary',
  'head of operations': 'director',
  'head of compliance': 'director',
  'senior manager': 'director',
  'owner': 'director',
  'proprietor': 'director'
}

/**
 * Look up the CH equivalent role for a submitted role.
 * Returns null if no mapping exists (role is not a CH-registrable role).
 */
function mapRole (submittedRole) {
  if (!submittedRole) return null
  return ROLE_MAP[submittedRole.toLowerCase()] || null
}
```

### Pattern 4: Structured Validation Result Shape
**What:** The output data structure consumed by Phase 9 UI and stored in session.
**When to use:** Return value of `validateSubmission`.
**Example:**
```javascript
// Overall validation result
{
  submissionId: '123456',           // orgId from submission
  companyNumber: '10234567',
  timestamp: '2026-02-27T14:30:00.000Z',
  companyStatus: {
    status: 'warning',              // 'ok' | 'warning'
    companyName: 'ACME RECYCLING LTD',
    submittedName: 'Acme Recycling Ltd',
    nameMatch: true,                // submitted orgName vs CH company_name
    chStatus: 'active',             // raw status from CH
    reason: 'Company is active on Companies House'
  },
  personResults: [
    {
      personId: 'app-1000',
      personName: 'Graham King',
      personType: 'Approved person',
      submittedRole: 'Director',
      status: 'green',              // 'green' | 'amber' | 'red' | 'not-checked'
      reason: 'Name and role match Companies House records',
      matchedOfficer: {             // null for red/not-checked
        name: 'KING, Graham',
        role: 'director'
      }
    },
    {
      personId: 'app-8001',
      personName: 'Rachel Edwards',
      personType: 'Approved person',
      submittedRole: 'Company Secretary',
      status: 'green',
      reason: 'Name and role match Companies House records',
      matchedOfficer: {
        name: 'EDWARDS, Rachel',
        role: 'secretary'
      }
    },
    {
      personId: 'del-5001',
      personName: 'Olivia Foster',
      personType: 'Delegated person',
      submittedRole: 'Environmental Officer',
      status: 'red',
      reason: 'No matching name found among Companies House officers',
      matchedOfficer: null
    },
    {
      personId: 'adm-5002',
      personName: 'Faisal Lewis',
      personType: 'Admin user',
      submittedRole: 'Office Manager',
      status: 'not-checked',
      reason: 'Admin user — not checked against Companies House',
      matchedOfficer: null
    }
  ],
  summary: {
    green: 2,
    amber: 0,
    red: 1,
    notChecked: 2
  }
}
```

### Pattern 5: Session Storage Convention
**What:** How validation results are stored in `req.session.data` for route/template access.
**When to use:** Route handler that triggers validation.
**Example:**
```javascript
// In route handler (Phase 9 will build this, but session key matters now)
const validationResults = req.session.data['validation-results'] || {}
validationResults[submission.orgId] = validateSubmission(submission, profileResult, officersResult)
req.session.data['validation-results'] = validationResults
```

### Anti-Patterns to Avoid
- **Putting API calls inside the validator:** The validator must be a pure function. Route handlers call the API and pass results in.
- **Building HTML in the validator:** Return plain data objects. Templates handle all display.
- **Fuzzy matching:** The user explicitly decided exact-match-only. Do not add Levenshtein distance, soundex, or any similarity scoring.
- **Modifying submission data:** The validator reads submission data but never mutates it. Results go in a separate session key.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Name parsing edge cases | Complex regex for all name formats | Simple split on comma (CH) and space (submitted), with title/suffix strip lists | Covers the actual data formats present in submissions.json and CH API. Over-engineering name parsing for a prototype adds no value. |

**Key insight:** This is a prototype with controlled data. The submitted names and CH names follow predictable formats. The normalisation only needs to handle the formats actually present in the data, not every possible name format globally.

## Common Pitfalls

### Pitfall 1: Case Sensitivity in Comparisons
**What goes wrong:** Comparing "Director" to "director" and getting a mismatch.
**Why it happens:** CH roles are lowercase, submitted roles are title case.
**How to avoid:** Always lowercase both sides before comparison. The role mapping table uses lowercase keys.
**Warning signs:** Tests pass with mock data but fail with real API data that has unexpected casing.

### Pitfall 2: Middle Name Handling
**What goes wrong:** "Graham King" doesn't match "KING, Graham James" because the CH name has a middle name.
**Why it happens:** Comparing the full forename portion of the CH name instead of just the first token.
**How to avoid:** After splitting on comma, split the forename portion on whitespace and take only the first token.
**Warning signs:** Test for "KING, Graham James" fails.

### Pitfall 3: Company Name Comparison False Positives
**What goes wrong:** "Acme Recycling Ltd" vs "ACME RECYCLING LTD" flagged as mismatch.
**Why it happens:** Case difference between submitted name and CH ALL-CAPS name.
**How to avoid:** Lowercase both before comparing. Also consider stripping common suffixes like "Ltd", "Limited", "PLC" and punctuation like "&" vs "and" for a more tolerant comparison.
**Warning signs:** Every company name triggers a warning.

### Pitfall 4: Persons Array Location
**What goes wrong:** Validator only finds persons at `submission.persons` but some submissions nest persons inside `submission.submissions[].persons`.
**Why it happens:** The submissions.json data has two structures -- top-level orgs with `persons` directly, and orgs with nested `submissions[]` containing `persons`.
**How to avoid:** The route handler should pass the specific persons array (already resolved to the correct level) rather than the whole submission. Or the validator should check both locations.
**Warning signs:** Validation returns 0 person results for some organisations.

### Pitfall 5: Missing Company Number
**What goes wrong:** Validation fails silently when `companyNumber` is undefined.
**Why it happens:** Not all submissions may have a `companyNumber` field.
**How to avoid:** Check for `companyNumber` existence before calling the API. Return an appropriate error/not-checked result if missing.
**Warning signs:** API client returns `invalid_number` error.

## Code Examples

### Complete Name Matching Function
```javascript
/**
 * Find a matching CH officer for a submitted person.
 * Returns the matched officer object or null.
 */
function findMatchingOfficer (personName, officers) {
  const submitted = parseSubmittedName(personName)
  if (!submitted.forename && !submitted.surname) return null

  for (const officer of officers) {
    const ch = parseChName(officer.name)
    if (submitted.forename === ch.forename && submitted.surname === ch.surname) {
      return officer
    }
  }
  return null
}
```

### Complete Person Validation Function
```javascript
/**
 * Validate a single person against CH officers.
 */
function validatePerson (person, officers) {
  // Skip non-validated person types
  if (person.type !== 'Approved person' && person.type !== 'Delegated person') {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'not-checked',
      reason: person.type + ' — not checked against Companies House',
      matchedOfficer: null
    }
  }

  // Find name match
  const matchedOfficer = findMatchingOfficer(person.name, officers)

  if (!matchedOfficer) {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'red',
      reason: 'No matching name found among Companies House officers',
      matchedOfficer: null
    }
  }

  // Name matched -- check role
  const mappedRole = mapRole(person.role)
  if (mappedRole && mappedRole === matchedOfficer.role) {
    return {
      personId: person.id,
      personName: person.name,
      personType: person.type,
      submittedRole: person.role,
      status: 'green',
      reason: 'Name and role match Companies House records',
      matchedOfficer: { name: matchedOfficer.name, role: matchedOfficer.role }
    }
  }

  // Name matched but role differs
  return {
    personId: person.id,
    personName: person.name,
    personType: person.type,
    submittedRole: person.role,
    status: 'amber',
    reason: 'Name matched but role differs: submitted \'' + person.role + '\' vs Companies House \'' + matchedOfficer.role + '\'',
    matchedOfficer: { name: matchedOfficer.name, role: matchedOfficer.role }
  }
}
```

### Company Status Check
```javascript
/**
 * Build company-level status result.
 */
function buildCompanyStatus (submission, profileResult) {
  if (!profileResult.success) {
    return {
      status: 'warning',
      companyName: null,
      submittedName: submission.orgName,
      nameMatch: false,
      chStatus: null,
      reason: 'Could not retrieve company data from Companies House: ' + (profileResult.error ? profileResult.error.message : 'Unknown error')
    }
  }

  const profile = profileResult.data
  const isActive = profile.companyStatus === 'active'
  const nameMatch = submission.orgName.toLowerCase().replace(/\s+/g, ' ').trim() ===
    profile.companyName.toLowerCase().replace(/\s+/g, ' ').trim()

  const warnings = []
  if (!isActive) warnings.push('Company status is \'' + profile.companyStatus + '\' (not active)')
  if (!nameMatch) warnings.push('Company name mismatch: submitted \'' + submission.orgName + '\' vs Companies House \'' + profile.companyName + '\'')

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    companyName: profile.companyName,
    submittedName: submission.orgName,
    nameMatch: nameMatch,
    chStatus: profile.companyStatus,
    reason: warnings.length > 0 ? warnings.join('; ') : 'Company is active on Companies House'
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| N/A (new module) | Pure function module with structured results | Phase 8 | Clean interface for Phase 9 UI consumption |

**Deprecated/outdated:**
- None -- this is new code with no predecessor.

## Open Questions

1. **Unmapped roles produce amber vs red**
   - What we know: If a submitted role has no entry in `ROLE_MAP` (e.g. "Environmental Officer"), `mapRole()` returns null. Should this count as "role differs" (amber) or "no role to compare" (amber with different reason text)?
   - What's unclear: Whether null mapping should be treated identically to a known mismatch.
   - Recommendation: Treat unmapped roles as amber with reason "Submitted role 'X' has no Companies House equivalent — cannot verify". This is more informative than red (which implies the person doesn't exist on CH at all) and more honest than green (which would imply verification).

2. **Persons nested in submissions vs top-level**
   - What we know: Some submissions have `persons` at the top level, others nest them inside `submissions[].persons`.
   - What's unclear: Whether the route handler (Phase 9) will always resolve to the correct persons array before calling the validator.
   - Recommendation: The validator should accept a flat persons array as input. The route handler is responsible for extracting the right array. Document this contract clearly.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest (already configured) |
| Config file | `jest.config.js` |
| Quick run command | `npx jest tests/lib/person-validator.test.js --verbose` |
| Full suite command | `npx jest --verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CHVAL-01 | Name matching across formats | unit | `npx jest tests/lib/person-validator.test.js -t "name matching" -x` | No -- Wave 0 |
| CHVAL-02 | Role mapping via lookup table | unit | `npx jest tests/lib/person-validator.test.js -t "role mapping" -x` | No -- Wave 0 |
| CHVAL-03 | Company active status check | unit | `npx jest tests/lib/person-validator.test.js -t "company status" -x` | No -- Wave 0 |
| CHVAL-04 | Partial match (amber) when name matches but role differs | unit | `npx jest tests/lib/person-validator.test.js -t "partial match" -x` | No -- Wave 0 |
| CHVAL-05 | Skips Admin/Basic users | unit | `npx jest tests/lib/person-validator.test.js -t "skips" -x` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `npx jest tests/lib/person-validator.test.js --verbose`
- **Per wave merge:** `npx jest --verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/lib/person-validator.test.js` -- covers CHVAL-01 through CHVAL-05
- No new framework install needed -- Jest is already configured and working

## Sources

### Primary (HIGH confidence)
- `app/lib/companies-house.js` -- existing API client, response shapes, mapOfficersResponse/mapProfileResponse
- `app/data/mock/companies-house-mock.js` -- mock officer data formats ("SURNAME, Forename", officer_role values)
- `app/data/submissions.json` -- submitted person data formats, all person types and roles
- `tests/lib/companies-house.test.js` -- existing test patterns, Jest configuration
- `jest.config.js` -- test framework configuration

### Secondary (MEDIUM confidence)
- Companies House API documentation (officer_role values) -- verified via mock data alignment

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all existing infrastructure
- Architecture: HIGH -- follows established lib/ module pattern from companies-house.js
- Pitfalls: HIGH -- data formats are directly observable in codebase, all edge cases enumerable from real data

**Research date:** 2026-02-27
**Valid until:** 2026-03-27 (stable -- pure logic, no external dependencies)
