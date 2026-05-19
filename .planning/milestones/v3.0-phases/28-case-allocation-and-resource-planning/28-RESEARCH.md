# Phase 28: Case allocation and resource planning - Research

**Researched:** 2026-04-01
**Domain:** GOV.UK Prototype Kit -- session-based allocation model, MoJ multi-select, team lead management views
**Confidence:** HIGH

## Summary

This phase adds case allocation and workload management for CoC reviews. The existing codebase already contains a complete allocation library (`app/lib/allocation.js`) and a full set of v2 management views (overview, single allocation, auto-distribute settings, distribute review) that serve as proven blueprints. The certificates.json data already includes an `assignedTo` field (currently null for all 1,665 records), confirming the data schema anticipated allocation.

The implementation approach is straightforward: create a new `app/routes/v3/m3-allocation.js` route file and views under `app/views/v3/m3/allocation/`, following the m2 milestone folder pattern established in Phase 27. The allocation model maps orgId to caseworker ID in a new session key (`m3-allocations`), paralleling the `mvp-coc-status-overrides` pattern. Since each org has one active cert (D-01/D-03), orgId is the natural allocation key.

**Primary recommendation:** Reuse `app/lib/allocation.js` with a simplified API (the orgId-based CoC model is simpler than v2's composite task keys). Create a thin wrapper or use the library functions directly with orgId as the key.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Allocation is per-organisation -- each org has 1 active cert at a time, so org-level and cert-level are effectively the same
- **D-02:** When new certs arrive for an already-allocated org (e.g. resubmission after cancel), they auto-route to the same caseworker
- **D-03:** No cert grouping needed -- orgs submit 1 cert per year; resubmissions replace the previous cert, they don't create multiple active certs
- **D-04:** Two assignment modes: (1) Bulk auto-allocate -- team lead selects caseworkers and sets a number of cases per person, system distributes automatically; (2) Ad-hoc MoJ multi-select -- team lead manually picks specific certs from a table with checkboxes and assigns to a caseworker
- **D-05:** Team lead assigns from a dedicated management page (not inline on the cert list)
- **D-06:** For bulk mode, team lead sets number per person (e.g. "Sarah: 20, Tom: 15") -- not even split. Accounts for part-time, experience, availability
- **D-07:** Primary allocation pool: "Awaiting review" certs -- the main workqueue for caseworkers
- **D-08:** Secondary allocation pool: "Not submitted" orgs -- ad-hoc allocation near deadline for chasing non-submitters. This is a separate, later workflow
- **D-09:** Obligation status (met/not met) does not affect allocation -- distribution is purely by volume
- **D-10:** Team lead overview shows per-caseworker workload with status breakdown (total allocated, awaiting review, accepted, cancelled)
- **D-11:** Caseworkers see a filtered "My certs" view showing only certs allocated to them
- **D-12:** No deadline/SLA pressure indicators on workload view -- keep it to counts only
- **D-13:** "Assigned to" caseworker name visible on both the certificates list table column and the cert detail page
- **D-14:** All new files in `app/views/v3/m3/` and `app/routes/v3/m3/` -- new milestone 3 folder

### Claude's Discretion
- Route structure and session key naming for m3
- How allocation is stored (likely extending the session override pattern from Phase 24)
- Layout of the management/overview page
- How the "My certs" filter integrates with existing tab structure
- Whether to reuse v2 `app/lib/allocation.js` directly or create a CoC-specific allocation lib

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Project standard |
| GOV.UK Frontend | v5.13.0 | Component macros | Project standard |
| MoJ Frontend | v8 | Multi-select, sortable table, sub-nav | Internal tool patterns |
| Express.js | (bundled) | Route handlers | Prototype Kit built-in |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `app/lib/allocation.js` | (project) | autoDistribute, getMemberWorkload, setAllocation | Reuse for bulk allocation logic |
| `app/data/team-config.json` | (project) | Team member definitions | Caseworker list and IDs |
| `app/lib/coc-utils.js` | (project) | enrichCertificates, filterBySearch | Cert data enrichment |

No new npm packages needed. Everything required is already installed.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── views/v3/m3/
│   └── allocation/
│       ├── overview.njk            # Team lead workload overview
│       ├── distribute-settings.njk # Bulk allocation: set per-person counts
│       ├── distribute-review.njk   # Review proposed bulk allocation
│       ├── assign.njk              # Ad-hoc: assign selected certs to caseworker
│       └── includes/
│           └── cert-table-selectable.njk  # Shared table with checkboxes
├── routes/v3/
│   └── m3-allocation.js            # All m3 allocation route handlers
└── assets/sass/
    └── _v3.scss                    # Add m3 allocation styles inside .v3 {} block
```

### Pattern 1: Session-based Allocation Map
**What:** Store allocation as a flat orgId-to-memberId map in session, separate from status overrides.
**When to use:** For all allocation reads/writes.
**Example:**
```javascript
// Session key: 'm3-allocations'
// Shape: { "orgId123": "cs-cw-01", "orgId456": "cs-cw-02" }

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success'
}

// Read allocation for a cert
function getAllocationForOrg(sessionData, orgId) {
  var allocations = sessionData[SESSION_KEYS.ALLOCATIONS] || {}
  return allocations[orgId] || null
}

// Set allocation
function setAllocationForOrg(sessionData, orgId, memberId) {
  if (!sessionData[SESSION_KEYS.ALLOCATIONS]) {
    sessionData[SESSION_KEYS.ALLOCATIONS] = {}
  }
  sessionData[SESSION_KEYS.ALLOCATIONS][orgId] = memberId
}
```

### Pattern 2: Enrich Certificates with Allocation Data
**What:** Extend the existing `enrichCertificates()` output to include allocation info before passing to templates.
**When to use:** In the m3 route handler, after calling enrichCertificates.
**Example:**
```javascript
// After enriching certs with obligation data, add allocation info
function addAllocationData(certs, allocations, teamMembers) {
  var memberLookup = {}
  teamMembers.forEach(function(m) { memberLookup[m.id] = m.name })

  return certs.map(function(cert) {
    var memberId = allocations[cert.orgId] || null
    return Object.assign({}, cert, {
      allocatedTo: memberId,
      allocatedToName: memberId ? (memberLookup[memberId] || memberId) : null
    })
  })
}
```

### Pattern 3: Bulk Auto-distribute (Adapted from v2)
**What:** Team lead sets per-person counts, system distributes from unallocated pool.
**When to use:** For bulk allocation flow.
**Example:**
```javascript
// Simplified from v2's autoDistribute -- no composite keys needed
// Just distribute orgIds to members based on custom counts
function distributeByCustomCounts(unallocatedOrgIds, teamMembers, customCounts) {
  var result = {}
  var index = 0
  teamMembers.forEach(function(member) {
    var count = customCounts[member.id] || 0
    var assigned = 0
    while (assigned < count && index < unallocatedOrgIds.length) {
      result[unallocatedOrgIds[index]] = member.id
      index++
      assigned++
    }
  })
  return result
}
```

### Pattern 4: MoJ Multi-select for Ad-hoc Assignment
**What:** Table with checkboxes for selecting specific certs, then assign to a chosen caseworker.
**When to use:** For the ad-hoc manual assignment flow (D-04 mechanism 2).
**Example:**
```nunjucks
{# Table with moj-multi-select for batch selection #}
<table class="govuk-table" data-module="moj-multi-select moj-sortable-table"
       data-moj-multi-select-id-prefix="m3-select-">
  <thead class="govuk-table__head">
    <tr class="govuk-table__row">
      <th class="govuk-table__header" scope="col" id="m3-select-select-all"></th>
      <th class="govuk-table__header" scope="col">Organisation</th>
      {# ... other columns #}
    </tr>
  </thead>
  <tbody class="govuk-table__body">
    {% for cert in unallocatedCerts %}
      <tr class="govuk-table__row">
        <td class="govuk-table__cell">
          <div class="govuk-checkboxes govuk-checkboxes--small" data-module="govuk-checkboxes">
            <div class="govuk-checkboxes__item">
              <input class="govuk-checkboxes__input" type="checkbox"
                     name="m3-selected-orgs" value="{{ cert.orgId }}"
                     id="select-{{ cert.orgId }}">
              <label class="govuk-label govuk-checkboxes__label" for="select-{{ cert.orgId }}">
                <span class="govuk-visually-hidden">Select {{ cert.orgName }}</span>
              </label>
            </div>
          </div>
        </td>
        <td class="govuk-table__cell">{{ cert.orgName }}</td>
      </tr>
    {% endfor %}
  </tbody>
</table>
```

### Pattern 5: "My Certs" Filtered View
**What:** Caseworkers see only certs allocated to them, integrated as a tab or filter on the existing list.
**When to use:** For caseworker personal workqueue.
**Recommendation:** Add as an additional tab in the existing tab structure, or as a sub-navigation link on the m3 certificates page. The simplest approach: add a `my-certs` query parameter that the route handler uses to filter.

### Anti-Patterns to Avoid
- **Mutating certificates.json data:** Never write to the JSON file. Always use session overrides.
- **Building HTML in route files:** The v2 management overview has some inline HTML in banners (established pattern) but all new views should pass data objects and let templates render.
- **Nunjucks array methods that don't exist:** No `| filter()`, `| merge()`, `| concat()`. Use the `(items.push(x), items)` pattern.
- **Forgetting version prefix in redirects:** Always use `'/' + version + '/m3/allocation/...'` in `res.redirect()`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Workload calculation | Custom counter logic | `getMemberWorkload()` from allocation.js (adapt for orgId keys) | Handles edge cases, proven in v2 |
| Select-all checkbox | Custom JS toggle | `data-module="moj-multi-select"` | MoJ component handles select/deselect, accessibility |
| Sortable table columns | Custom sort JS | `data-module="moj-sortable-table"` | Already used in cert list, handles data types |
| Member name lookup | Inline conditionals | `team-config.json` member arrays | Single source of truth for team members |
| Success banners | Custom notification code | `govukNotificationBanner` + session flag pattern | Established project pattern from Phases 24, 27 |

**Key insight:** The v2 management system is a complete reference implementation. The CoC version is simpler (orgId-based keys vs composite task keys) but the UX flows are nearly identical.

## Common Pitfalls

### Pitfall 1: Composite Keys vs Simple OrgId Keys
**What goes wrong:** Reusing v2's `allocationKey()` function which builds `refNumber:taskType:personId` keys, when CoC allocation only needs `orgId`.
**Why it happens:** v2 has multiple task types per org; CoC has one cert per org.
**How to avoid:** Use orgId directly as the allocation key. Do not import `allocationKey()` for CoC allocation.
**Warning signs:** Session data has keys like `REF123:coc:undefined` instead of just `orgId`.

### Pitfall 2: Resubmission Auto-routing (D-02)
**What goes wrong:** Resubmitted certs (after cancel) lose their allocation because the cancel action clears session data.
**Why it happens:** The cancel flow in Phase 24 sets a new status override but doesn't preserve allocation.
**How to avoid:** Allocation is stored in a separate session key (`m3-allocations`) keyed by orgId, not by status. Since the orgId doesn't change on resubmission, the allocation persists automatically.
**Warning signs:** After cancel + resubmit, "Assigned to" shows blank.

### Pitfall 3: Session Key Collisions
**What goes wrong:** Using session keys that conflict with existing mvp-coc or m2 keys.
**Why it happens:** Multiple milestone features share the same session namespace.
**How to avoid:** Prefix all keys with `m3-` (e.g., `m3-allocations`, `m3-proposed-allocations`, `m3-allocation-success`).
**Warning signs:** Unexpected data in session, allocation data disappearing after notification sends.

### Pitfall 4: Team Lead vs Caseworker Role Context
**What goes wrong:** Management pages visible to caseworkers, or "My certs" showing wrong data because currentUser isn't set correctly.
**Why it happens:** The v3 router middleware sets a default `currentUser` as caseworker Sarah Sheridan (cs-cw-01).
**How to avoid:** For demo purposes, allow switching between team lead and caseworker views. Consider a simple role-switch mechanism or separate URL paths.
**Warning signs:** Team lead overview shows "0 allocated" because the user context is caseworker.

### Pitfall 5: Enrichment Pipeline Order
**What goes wrong:** Allocation data not appearing in templates because it's added before status overrides wipe it.
**Why it happens:** `enrichCertificates()` applies session overrides but doesn't know about allocations.
**How to avoid:** Add allocation data AFTER calling `enrichCertificates()`, as a separate enrichment step. Don't modify `enrichCertificates()` itself.
**Warning signs:** Allocated-to name shows on some certs but not on certs that have been accepted/cancelled.

## Code Examples

### Route Registration Pattern (following m2)
```javascript
// app/routes/v3/m3-allocation.js
var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var teamConfig = require('../../data/team-config.json')
var version = 'v3'

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides'
}

function registerM3AllocationRoutes(router) {
  // Team lead overview
  router.get('/m3/allocation/overview', function(req, res) {
    // ... build workload data
    res.render(version + '/m3/allocation/overview', data)
  })

  // Bulk distribute settings
  router.get('/m3/allocation/distribute-settings', function(req, res) {
    // ... show caseworker list with count inputs
  })

  // ... more routes
}

module.exports = { registerM3AllocationRoutes }
```

### Adding to v3 index.js
```javascript
// In app/routes/v3/index.js, add:
const { registerM3AllocationRoutes } = require('./m3-allocation');
// ... then call:
registerM3AllocationRoutes(router);
```

### "Assigned to" Column in Existing Cert Table
```nunjucks
{# In submissions-tabs.njk or a m3 variant, add column after Status #}
<th class="govuk-table__header" scope="col" aria-sort="none">Assigned to</th>

{# In row loop #}
<td class="govuk-table__cell">
  {% if cert.allocatedToName %}
    {{ cert.allocatedToName }}
  {% else %}
    <span class="govuk-hint govuk-!-font-size-16 govuk-!-margin-bottom-0">Unassigned</span>
  {% endif %}
</td>
```

### Workload Overview Table
```nunjucks
{# Per-caseworker workload with status breakdown (D-10) #}
{% set memberRows = [] %}
{% for member in caseworkers %}
  {% set memberRows = (memberRows.push([
    { text: member.name },
    { text: member.totalAllocated | string, format: "numeric" },
    { text: member.awaitingReview | string, format: "numeric" },
    { text: member.accepted | string, format: "numeric" },
    { text: member.cancelled | string, format: "numeric" }
  ]), memberRows) %}
{% endfor %}

{{ govukTable({
  caption: "Team member workload",
  captionClasses: "govuk-table__caption--m",
  head: [
    { text: "Team member" },
    { text: "Total allocated", format: "numeric" },
    { text: "Awaiting review", format: "numeric" },
    { text: "Accepted", format: "numeric" },
    { text: "Cancelled", format: "numeric" }
  ],
  rows: memberRows
}) }}
```

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (prototype) |
| Config file | None -- prototype kit has no test framework |
| Quick run command | `npm run dev` then navigate to pages |
| Full suite command | Manual walkthrough of all flows |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| D-04.1 | Bulk auto-allocate distributes certs to caseworkers | manual | Navigate to distribute-settings, set counts, confirm | N/A |
| D-04.2 | Ad-hoc multi-select assigns checked certs to chosen caseworker | manual | Navigate to overview, select certs, assign | N/A |
| D-10 | Team lead overview shows per-caseworker workload breakdown | manual | Navigate to overview page | N/A |
| D-11 | Caseworker "My certs" shows only their allocated certs | manual | Switch to caseworker view, check filtered list | N/A |
| D-13 | "Assigned to" visible on cert list and detail page | manual | Check table column and detail page after allocation | N/A |

### Sampling Rate
- **Per task:** Visual check in browser after implementation
- **Per wave:** Full flow walkthrough: overview -> distribute -> confirm -> check list -> check detail
- **Phase gate:** End-to-end: both allocation modes work, workload updates, "My certs" filters correctly

### Wave 0 Gaps
None -- no test infrastructure needed for prototype kit manual testing.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| v2: composite key allocation (ref:type:personId) | v3/m3: simple orgId allocation | This phase | Simpler model because CoC is 1 cert per org |
| v2: separate management section under /v2/management/ | v3/m3: management pages under /v3/m3/allocation/ | This phase | Follows milestone folder convention |
| v2: even distribution as primary mode | v3/m3: per-person custom counts as primary (D-06) | This phase | Accounts for part-time, experience, availability |

## Open Questions

1. **Role switching for demo**
   - What we know: Default currentUser is caseworker (cs-cw-01 Sarah Sheridan). Team lead views need team lead context.
   - What's unclear: Best UX for switching roles during a demo -- URL parameter, separate page, or hardcode team lead for m3 routes?
   - Recommendation: Set a different default currentUser in the m3 route middleware (team lead), and provide a simple link to switch to caseworker view for "My certs" demo.

2. **Seed allocations on first visit**
   - What we know: v2 has `initSeedAllocations()` for pre-populating some allocations on first dashboard load.
   - What's unclear: Should m3 start with some certs pre-allocated, or start with all unallocated?
   - Recommendation: Start with all unallocated so the demo flow shows the full journey: overview (all unallocated) -> distribute -> confirm -> overview (allocated). Seed allocation adds complexity without demo value.

3. **Integration with existing cert list page**
   - What we know: D-13 requires "Assigned to" on the cert list table. The existing page is at `/v3/mvp/coc/certificates`.
   - What's unclear: Should the m3 allocation modify the existing page or create a variant?
   - Recommendation: Create a variant under m3 that extends the existing table include. This avoids modifying the MVP baseline while showing the allocation column.

## Sources

### Primary (HIGH confidence)
- `app/lib/allocation.js` -- Full allocation utility with autoDistribute, getMemberWorkload, org-grouping. Read in full.
- `app/routes/v2/management.js` -- Complete management route handlers. Read in full.
- `app/views/v2/management/overview.njk` -- Team lead workload overview template. Read in full.
- `app/views/v2/management/distribute-settings.njk` -- Distribute settings with custom count inputs. Read in full.
- `app/views/v2/management/distribute-review.njk` -- Review proposed allocation before confirm. Read in full.
- `app/views/v2/management/allocation.njk` -- Single task allocation page. Read in full.
- `app/routes/v3/mvp-coc.js` -- Current CoC routes with enrichCertificates, session override pattern. Read in full.
- `app/routes/v3/m2-notifications.js` -- M2 route pattern for milestone folders. Read header.
- `app/routes/v3/index.js` -- Route registration pattern. Read in full.
- `app/data/team-config.json` -- Team member config. Read in full.
- `app/data/certificates.json` -- Verified `assignedTo` field exists (null for all 1665 records).
- `app/views/v3/mvp/coc/includes/submissions-tabs.njk` -- Current table columns. Read in full.
- `app/docs/MOJ_FRONTEND.md` -- MoJ component reference. Read in full.
- MoJ multi-select JS source -- Verified checkbox select-all behaviour.

### Secondary (MEDIUM confidence)
- None needed -- all research drawn from project source code.

### Tertiary (LOW confidence)
- None.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in use in the project
- Architecture: HIGH -- adapting proven v2 patterns to simpler CoC model
- Pitfalls: HIGH -- identified from direct code analysis of v2 implementation and v3 session patterns

**Research date:** 2026-04-01
**Valid until:** 2026-05-01 (stable -- prototype project with no external dependency changes expected)
