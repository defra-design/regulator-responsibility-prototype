# Phase 12: Pipeline Integration and Dashboard - Research

**Researched:** 2026-03-16
**Domain:** PRN obligation data integration into existing task pipeline and dashboard UI
**Confidence:** HIGH

## Summary

Phase 12 integrates PRN obligation data (built in Phase 11) into the existing team lead and caseworker dashboards. The PRN obligations module (`app/lib/prn-obligations.js`) already provides `getObligationSummary()` for red/amber/green org counts and `getOrgObligations()` for per-org material data. The dashboard route (`app/routes/v2/dashboard.js`) and management route (`app/routes/v2/management.js`) already have well-established patterns for stat cards, team filtering, task grouping, and allocation.

The key integration points are: (1) adding `prn-evidence` to `team-config.json` for compliance-schemes and direct-producers teams, (2) computing per-org PRN data with aggregated percentages in the dashboard route handler, (3) rendering a new PRN obligations section in `dashboard.njk` below existing submission tables, and (4) adding stat cards for team leads in both dashboard and management views. The PRN section is a view-only status overview, not a traditional task queue -- team leads can assign and auto-distribute, but caseworkers don't self-assign from it.

**Primary recommendation:** Build PRN dashboard integration by extending existing route handlers and templates with new data from the PRN obligations module. No new pages needed -- everything goes into existing dashboard and management views.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Only generate PRN entries for red and amber orgs -- green orgs don't need chasing and don't appear in the dashboard PRN section
- Red maps to overdue (red tag), amber maps to approaching (yellow tag) -- same visual language as submission tasks
- PRN obligations appear in their own separate section on the dashboard, not mixed into submission task groups
- No sorting within the PRN section -- the RAG status is sufficient for users to understand what to action; the list stays static (no priority-based sort order)
- Stat cards appear in a separate row below existing submission stat cards, with a distinct section heading
- Three cards: red org count, amber org count, green org count -- maps directly to `getObligationSummary()` output
- Cards are clickable, linking to a `#prn-obligations` anchor on the same page (matching existing stat card pattern)
- Stat cards visible to team leads only -- caseworkers don't see stat cards (consistent with existing submission stat card visibility)
- One row per organisation (not per material)
- Each row shows: org name (linked to existing org page), org type label (compliance scheme / direct producer), worst RAG tag, aggregated overall PRN percentage
- Aggregated percentage = sum of all acquired tonnes / sum of all obligation tonnes across materials -- a weighted average that accounts for material volume differences
- Visible to both team leads and caseworkers -- caseworkers see only orgs filtered to their team
- PRN section is primarily a view-only obligations overview -- caseworkers can see status but don't self-assign from it
- Team leads can manually assign a PRN chase org to a specific caseworker (per-org assignment, similar to existing task re-allocation pattern)
- Team leads can also auto-distribute all red RAG orgs across caseworkers in bulk -- provides flexibility for urgent chasing
- Requires synthetic task keys (PRN-YYYY-orgId format, per STATE.md decision) for allocation compatibility
- `team-config.json` gets `prn-evidence` task type for compliance-schemes and direct-producers (not enrolment)

### Claude's Discretion
- Exact section heading text for the PRN obligations area
- Table column widths and responsive behaviour
- Empty state messaging when no red/amber orgs exist
- How the aggregated percentage is displayed (e.g., "67% met" vs "67%")
- Implementation of the team lead assign dropdown UI

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PRN-INT-01 | `team-config.json` updated with `prn-evidence` task type for compliance-schemes and direct-producers teams (not enrolment) | Direct config edit. Existing `taskTypes` array pattern. `orgTypeFilter` already handles CS vs DP filtering. |
| PRN-INT-02 | `buildTaskList()` generates chase tasks from obligation data with RAG-based priority tiers | PRN obligations module provides `getOrgObligations()` per org. Synthetic keys use `PRN-YYYY-orgId` format. Priority maps: red -> overdue, amber -> approaching. Tasks need `refNumber`, `taskType`, `orgId`, `orgName`, `typeLabel`, `priority` fields matching existing task shape. |
| PRN-DASH-01 | Team lead dashboard shows PRN stat cards with red/amber/green org counts alongside existing submission stats | `getObligationSummary()` returns `{ red, amber, green, total }`. Stat cards use `.v2-dashboard-summary` CSS class. Cards link to `#prn-obligations` anchor. |
| PRN-DASH-02 | Caseworker task queue includes "Chase PRN evidence" tasks generated from amber/red RAG orgs, with correct priority ordering | Per CONTEXT.md, caseworkers see a PRN obligations table (not a self-assign queue). Team filtering uses `producerSize` from PRN data to determine CS vs DP. Caseworkers see filtered view only. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Project standard |
| Nunjucks | (bundled) | Templating | GOV.UK Prototype Kit standard |
| Express.js | (bundled) | Route handling | GOV.UK Prototype Kit standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `app/lib/prn-obligations.js` | Phase 11 | RAG calculation, org obligations, summary counts | All PRN data access |
| `app/lib/case-management.js` | Phase 1 | Task shape, `daysBetween()` | Task compatibility reference |
| `app/lib/allocation.js` | Phase 5 | `allocationKey()`, `setAllocation()`, `autoDistribute()` | PRN org allocation |
| `app/lib/rbac.js` | Phase 6 | `filterTasksForTeam()` | Team-based PRN org filtering |

No new libraries needed. All integration uses existing project modules.

## Architecture Patterns

### Integration Points (files that need modification)

```
app/
├── data/
│   └── team-config.json          # Add prn-evidence to taskTypes
├── lib/
│   └── prn-obligations.js        # May need new helper for aggregated % and per-org list
├── routes/v2/
│   ├── dashboard.js              # Add PRN data fetching and template vars
│   └── management.js             # Add PRN stats to management overview
└── views/v2/
    ├── dashboard.njk             # Add PRN stat cards and obligations table
    └── management/
        └── overview.njk          # Add PRN stat cards to management view
```

### Pattern 1: PRN Org List with Aggregated Percentage

**What:** New function to build the per-org PRN obligations list for dashboard display.
**When to use:** Dashboard route handler needs to compute aggregated data per org.

```javascript
// In prn-obligations.js or dashboard.js route handler
function getOrgObligationsList(referenceDate) {
  const obligations = prnData.obligations || {}
  const result = []

  for (const orgId of Object.keys(obligations)) {
    const orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue

    // Determine worst RAG status
    const hasRed = orgResult.materials.some(m => m.status === 'red')
    const hasAmber = orgResult.materials.some(m => m.status === 'amber')
    const worstStatus = hasRed ? 'red' : (hasAmber ? 'amber' : 'green')

    // Skip green orgs (per CONTEXT.md decision)
    if (worstStatus === 'green') continue

    // Aggregated percentage: sum acquired / sum obligation
    let totalObligation = 0
    let totalAcquired = 0
    for (const m of orgResult.materials) {
      totalObligation += m.obligationTonnes
      totalAcquired += m.acquiredTonnes
    }
    const aggregatedPercent = totalObligation > 0
      ? Math.round((totalAcquired / totalObligation) * 100)
      : 100

    result.push({
      orgId: orgResult.orgId,
      orgName: orgResult.orgName,
      producerSize: obligations[orgId].producerSize,
      worstStatus: worstStatus,
      aggregatedPercent: aggregatedPercent,
      materialCount: orgResult.materials.length
    })
  }

  return result
}
```

### Pattern 2: Synthetic Task Keys for Allocation

**What:** PRN chase tasks need allocation-compatible keys.
**When to use:** When team leads assign PRN orgs to caseworkers.

```javascript
// Synthetic refNumber format: PRN-YYYY-orgId
// e.g., PRN-2025-123456
const syntheticRef = 'PRN-' + obligationYear + '-' + orgId
const taskKey = syntheticRef + ':prn-evidence'

// Compatible with existing allocation functions:
setAllocation(sessionData, taskKey, memberId)
getAllocation(sessionData, { refNumber: syntheticRef, taskType: 'prn-evidence' })
```

### Pattern 3: Team Filtering for PRN Orgs

**What:** Filter PRN orgs by team using `producerSize` field from obligations data.
**When to use:** Caseworker dashboard shows only their team's orgs.

```javascript
// producerSize 'compliance-scheme' -> compliance-schemes team
// producerSize 'large' -> direct-producers team
function filterPrnOrgsForTeam(prnOrgs, team) {
  if (!team) return prnOrgs  // team lead sees all
  if (team === 'enrolment') return []  // enrolment never sees PRN
  if (team === 'compliance-schemes') {
    return prnOrgs.filter(o => o.producerSize === 'compliance-scheme')
  }
  if (team === 'direct-producers') {
    return prnOrgs.filter(o => o.producerSize !== 'compliance-scheme')
  }
  return prnOrgs
}
```

### Pattern 4: Stat Cards (existing HTML pattern)

**What:** Clickable stat card row for PRN counts.
**When to use:** Team lead dashboard view.

```nunjucks
{# Existing pattern from dashboard.njk lines 60-69 #}
<h3 class="govuk-heading-s govuk-!-margin-top-6">PRN obligations</h3>
<div class="v2-dashboard-summary">
  <a class="v2-dashboard-summary__stat govuk-link govuk-link--no-visited-state govuk-link--no-underline" href="#prn-obligations">
    <span class="v2-dashboard-summary__number" style="color: #d4351c">{{ prnSummary.red }}</span>
    <span class="v2-dashboard-summary__label">Behind target</span>
  </a>
  <a class="v2-dashboard-summary__stat govuk-link govuk-link--no-visited-state govuk-link--no-underline" href="#prn-obligations">
    <span class="v2-dashboard-summary__number" style="color: #b58840">{{ prnSummary.amber }}</span>
    <span class="v2-dashboard-summary__label">At risk</span>
  </a>
  <a class="v2-dashboard-summary__stat govuk-link govuk-link--no-visited-state govuk-link--no-underline" href="#prn-obligations">
    <span class="v2-dashboard-summary__number" style="color: #00703c">{{ prnSummary.green }}</span>
    <span class="v2-dashboard-summary__label">On track</span>
  </a>
</div>
```

### Pattern 5: PRN Obligations Table

**What:** Table showing red/amber orgs with RAG tag and aggregated percentage.
**When to use:** Both team lead and caseworker dashboard views.

```nunjucks
{# PRN obligations section #}
<div id="prn-obligations">
  <h2 class="govuk-heading-l">PRN obligations</h2>

  {% if prnOrgs | length == 0 %}
    {{ govukInsetText({
      text: "All organisations are on track with their PRN obligations."
    }) }}
  {% else %}
    {% set tableRows = [] %}
    {% for org in prnOrgs %}
      {% set orgHtml %}
        <a class="govuk-link govuk-link--no-visited-state" href="/v2/organisation?orgId={{ org.orgId }}">{{ org.orgName }}</a>
      {% endset %}
      {% set statusHtml %}
        {% if org.worstStatus == 'red' %}
          {{ govukTag({ text: "Behind target", classes: "govuk-tag--red" }) }}
        {% elif org.worstStatus == 'amber' %}
          {{ govukTag({ text: "At risk", classes: "govuk-tag--yellow" }) }}
        {% endif %}
      {% endset %}
      {% set tableRows = (tableRows.push([
        { html: orgHtml },
        { text: org.typeLabel },
        { html: statusHtml, classes: "v2-status-column" },
        { text: org.aggregatedPercent ~ "% met", format: "numeric" }
      ]), tableRows) %}
    {% endfor %}

    {{ govukTable({
      head: [
        { text: "Organisation" },
        { text: "Type" },
        { text: "Status", classes: "v2-status-column" },
        { text: "Obligation met", format: "numeric" }
      ],
      rows: tableRows,
      classes: "govuk-body-s"
    }) }}
  {% endif %}
</div>
```

### Anti-Patterns to Avoid
- **Mixing PRN orgs into existing task groups:** PRN obligations are a separate section, not merged into registration/packaging-data tabs
- **Using buildTaskList() for PRN tasks:** PRN tasks come from prn-obligations.json, not submissions.json. Don't try to shoehorn PRN data through `buildTaskList()` -- create a parallel data pipeline
- **Filtering by typeLabel for PRN orgs:** Use `producerSize` from prn-obligations.json, not `typeLabel` from submissions, since PRN data has its own org classification

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| RAG calculation | Custom calculation | `getObligationSummary()` and `getOrgObligations()` | Already handles time-weighted gap, thresholds, edge cases |
| Allocation keys | New key format | `allocationKey()` pattern with synthetic refNumber | Maintains compatibility with existing allocation system |
| Team filtering | Custom team logic | Pattern from `filterTasksForTeam()` adapted for `producerSize` | Consistent team boundaries |
| Stat card styling | Custom CSS | `.v2-dashboard-summary` classes | Already has flex layout, hover states, link styling |

## Common Pitfalls

### Pitfall 1: PRN orgs not matching submissions for typeLabel
**What goes wrong:** PRN obligations data uses `producerSize` (`compliance-scheme` / `large`) but existing RBAC filtering uses `typeLabel` from submissions (`Compliance scheme...` / `Large producer`)
**Why it happens:** PRN data and submissions data have different field conventions for org type
**How to avoid:** For PRN team filtering, use `producerSize` from PRN data directly. Don't try to look up the submission's `typeLabel` for each PRN org.
**Warning signs:** PRN orgs appearing in wrong team's view or not appearing at all

### Pitfall 2: allocationKey format mismatch
**What goes wrong:** Synthetic PRN task keys don't match the format expected by `allocationKey()` function
**Why it happens:** `allocationKey()` builds keys as `refNumber:taskType[:personId]`. PRN tasks need `refNumber` to be the synthetic `PRN-YYYY-orgId` string.
**How to avoid:** Ensure PRN org objects passed to allocation functions have `refNumber: 'PRN-2025-' + orgId` and `taskType: 'prn-evidence'` fields
**Warning signs:** Allocations not persisting or not being found on page reload

### Pitfall 3: Dashboard route becoming too large
**What goes wrong:** Adding PRN data fetching and computation to the already-lengthy dashboard route handler
**Why it happens:** Dashboard.js GET handler is already ~160 lines
**How to avoid:** Extract PRN-specific logic into a helper function (e.g., `buildPrnDashboardData(referenceDate, team)`) either in prn-obligations.js or a new utility. Keep the route handler focused on orchestration.
**Warning signs:** Route handler exceeding 200 lines, hard to follow data flow

### Pitfall 4: Enrolment team seeing PRN data
**What goes wrong:** PRN stat cards or table appearing for enrolment team users
**Why it happens:** Forgetting to gate the PRN section on team not being enrolment
**How to avoid:** Check `currentUser.team !== 'enrolment'` before rendering PRN sections. The team-config.json update (adding `prn-evidence` only to CS and DP) handles the data layer, but template must also guard the UI.
**Warning signs:** PRN section visible when logged in as enrolment team lead/caseworker

### Pitfall 5: Green stat card showing but green orgs excluded from table
**What goes wrong:** Stat cards show all three counts (red/amber/green) but the table only shows red/amber orgs, creating confusion
**Why it happens:** The stat card counts come from `getObligationSummary()` which counts all orgs, but the table filters out green
**How to avoid:** This is intentional per CONTEXT.md -- stat cards show all three counts for awareness, table only shows actionable orgs. Consider adding a note below the green stat card like "Not shown in table below" or making the stat card rows visually distinct.
**Warning signs:** User confusion about why counts don't match table rows

## Code Examples

### Dashboard Route Handler Extension

```javascript
// In dashboard.js GET /dashboard handler, after existing data loading:
const { getObligationSummary, getOrgObligations } = require('../../lib/prn-obligations')
const prnData = require('../../data/prn-obligations.json')

// Compute PRN data (skip for enrolment team)
var prnSummary = null
var prnOrgs = []
if (!currentUser || currentUser.team !== 'enrolment') {
  var referenceDate = new Date()
  prnSummary = getObligationSummary(referenceDate)

  // Build per-org list for table (red and amber only)
  var obligations = prnData.obligations || {}
  for (var orgId of Object.keys(obligations)) {
    var orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue

    var hasRed = orgResult.materials.some(function(m) { return m.status === 'red' })
    var hasAmber = orgResult.materials.some(function(m) { return m.status === 'amber' })
    if (!hasRed && !hasAmber) continue  // Skip green orgs

    var totalObligation = 0
    var totalAcquired = 0
    for (var m of orgResult.materials) {
      totalObligation += m.obligationTonnes
      totalAcquired += m.acquiredTonnes
    }

    var orgData = obligations[orgId]
    var typeLabel = orgData.producerSize === 'compliance-scheme' ? 'Compliance scheme' : 'Direct producer'

    prnOrgs.push({
      orgId: orgId,
      orgName: orgResult.orgName,
      producerSize: orgData.producerSize,
      typeLabel: typeLabel,
      worstStatus: hasRed ? 'red' : 'amber',
      aggregatedPercent: totalObligation > 0 ? Math.round((totalAcquired / totalObligation) * 100) : 100,
      refNumber: 'PRN-' + (orgData.obligationYear || '2025') + '-' + orgId
    })
  }

  // Filter for caseworker's team
  if (currentUser && currentUser.role === 'caseworker') {
    if (currentUser.team === 'compliance-schemes') {
      prnOrgs = prnOrgs.filter(function(o) { return o.producerSize === 'compliance-scheme' })
    } else if (currentUser.team === 'direct-producers') {
      prnOrgs = prnOrgs.filter(function(o) { return o.producerSize !== 'compliance-scheme' })
    }
  }
}

// Pass to template
res.render('v2/dashboard', {
  // ...existing vars...
  prnSummary: prnSummary,
  prnOrgs: prnOrgs
})
```

### team-config.json Update

```json
{
  "compliance-schemes": {
    "taskTypes": ["registration", "packaging-data", "org-details", "prn-evidence"],
    ...
  },
  "direct-producers": {
    "taskTypes": ["registration", "packaging-data", "org-details", "prn-evidence"],
    ...
  },
  "enrolment": {
    "taskTypes": ["approved-person"],
    ...
  }
}
```

### Team Lead Assign Pattern (PRN-specific)

```javascript
// POST /v2/prn-assign - team lead assigns a PRN org to a caseworker
router.post('/prn-assign', function (req, res) {
  var orgId = req.body['prn-org-id']
  var memberId = req.body['prn-assign-to']
  var obligationYear = req.body['prn-year'] || '2025'

  if (!orgId || !memberId) return res.redirect('/v2/dashboard')

  var taskKey = 'PRN-' + obligationYear + '-' + orgId + ':prn-evidence'
  setAllocation(req.session.data, taskKey, memberId)

  // Clean up form data
  delete req.session.data['prn-org-id']
  delete req.session.data['prn-assign-to']
  delete req.session.data['prn-year']

  req.session.data['v2-prn-assign-success'] = true
  res.redirect('/v2/dashboard#prn-obligations')
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single task pipeline (submissions only) | Dual pipeline: submissions + PRN obligations | Phase 12 | Dashboard shows both submission tasks and PRN obligation status |
| Task types: 4 (registration, packaging-data, approved-person, org-details) | Task types: 5 (+ prn-evidence) | Phase 12 | team-config.json taskTypes arrays extended |

## Open Questions

1. **Reference date for PRN calculations**
   - What we know: `getOrgObligations()` and `getObligationSummary()` accept an injectable `referenceDate` parameter for demo purposes
   - What's unclear: Should the dashboard use `new Date()` or a configurable demo date?
   - Recommendation: Use `new Date()` by default. The injectable date is already there for testing -- no additional work needed. If a demo date is needed later, it can be set via session data.

2. **Auto-distribute scope for PRN**
   - What we know: Team leads can auto-distribute all red RAG orgs in bulk
   - What's unclear: Should this reuse the existing `autoDistribute()` function or be a simpler implementation?
   - Recommendation: Reuse `autoDistribute()` -- PRN orgs can be shaped as task-like objects with synthetic `refNumber` and `taskType` fields, making them compatible with the existing function.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (GOV.UK Prototype Kit) |
| Config file | none |
| Quick run command | `npm run dev` then manual browser testing |
| Full suite command | Manual walkthrough of all user journeys |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PRN-INT-01 | team-config.json has prn-evidence for CS and DP teams | manual | Inspect JSON file | N/A |
| PRN-INT-02 | PRN obligations generate dashboard entries | manual | Browse /v2/dashboard as CS team lead | N/A |
| PRN-DASH-01 | Team lead sees PRN stat cards | manual | Browse /v2/dashboard as team lead (CS or DP) | N/A |
| PRN-DASH-02 | Caseworker sees PRN obligations table | manual | Browse /v2/dashboard as caseworker (CS or DP), verify enrolment does not see PRN | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + manual check of affected views
- **Per wave merge:** Full role-switching walkthrough (TL CS, TL DP, TL EN, CW CS, CW DP, CW EN)
- **Phase gate:** All 6 role/team combinations verified, PRN section hidden for enrolment

### Wave 0 Gaps
None -- existing prototype infrastructure covers all phase requirements. No test framework to configure.

## Sources

### Primary (HIGH confidence)
- `app/lib/prn-obligations.js` - Phase 11 implementation, exports verified
- `app/lib/case-management.js` - Task shape and buildTaskList pattern
- `app/lib/allocation.js` - allocationKey format, setAllocation/getAllocation API
- `app/lib/rbac.js` - filterTasksForTeam pattern
- `app/routes/v2/dashboard.js` - Existing dashboard route, groupTasks, stat cards
- `app/routes/v2/management.js` - Team lead management view, auto-distribute flow
- `app/data/team-config.json` - Current team configuration structure
- `app/data/prn-obligations.json` - 20 orgs, producerSize field for team mapping
- `app/data/sla-config.json` - prnBased section with obligationYear and thresholds
- `app/views/v2/dashboard.njk` - Existing stat card HTML, table patterns
- `app/views/v2/management/overview.njk` - Management stat card HTML pattern

### Data Verification (HIGH confidence)
- All 20 PRN orgs confirmed present in submissions.json (100% overlap)
- producerSize values: 10 `compliance-scheme`, 10 `large` (even split)
- Verified `getObligationSummary()` returns `{ red, amber, green, total }` shape
- Verified `allocationKey()` format: `refNumber:taskType[:personId]`

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all existing project modules, no new dependencies
- Architecture: HIGH - extending well-documented existing patterns (stat cards, tables, team filtering, allocation)
- Pitfalls: HIGH - identified from direct code analysis of existing integration points

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable prototype codebase, no external dependencies)
