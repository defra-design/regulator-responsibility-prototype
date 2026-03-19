# Phase 19: Non-submission, Outreach, and In-year Tracking - Research

**Researched:** 2026-03-17
**Domain:** Certificate of compliance non-submission management, outreach recording, late submission handling, obligation progress flagging
**Confidence:** HIGH

## Summary

Phase 19 extends the existing v3 certificate of compliance infrastructure (Phases 16-18) to handle the post-deadline workflow: identifying non-submitters, recording outreach, displaying late submissions, and flagging organisations needing attention based on obligation progress. All seven requirements build on established patterns -- session overrides, filter panels, action forms, and the existing three-tab list page.

The existing codebase already has the data foundation in place: `certificates.json` contains 4 "Not submitted" and 3 "Late" organisations with the correct field structure. The `prn-obligations.js` RAG calculator provides the mathematical basis for the "Needs attention" threshold. The v2 notes route provides the session-based single-page form pattern needed for the contact producer flow.

**Primary recommendation:** Extend the tracking tab to serve dual duty (pre-deadline obligation monitoring + post-deadline non-submission chasing), add a contact producer action flow following the Phase 18 action pattern, replace the separate query/cancel detail sections with a unified activity log, add "Late" indicators to the review tab, and implement a session-based scenario toggle.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Non-submitters appear as **rows in the existing tracking tab** -- no new 4th tab
- After 31 Jan deadline, **RAG tag replaced by submission status tag** ("Not submitted" / "Late" / "Submitted")
- **"Submission status" filter group** added to tracking tab filters -- checkboxes for Submitted, Not submitted, Late
- **Post-deadline count summary** replaces obligation count -- shows non-submission count
- **"Contact producer" action button** on certificate detail page alongside approve/query/cancel
- Single-page contact form with: **contact method radio** (email / phone), **email template text** above text area, **free-text area**
- **Auto-captures date and current user** from session -- no date input or name field
- Contact also available as **direct "Contact" action link from tracking tab rows**
- **Single "Activity log" section** on detail page -- chronological list of all interactions
- Each entry shows: date, user, type tag (Contact / Query / Cancel / Approve), and note text
- **Replaces Phase 18's separate "Query details" and "Cancellation details" sections**
- Activity data stored in session keyed by orgId
- Review tab shows **date + "Late" tag** together for late submissions
- Detail page header shows **"Late" tag next to submission date** row
- **No prototype transition** from "Not submitted" to "Late" -- both states exist in data
- **Late submissions sorted last** on review tab
- **Toggleable scenario mode** activated via session, clearable by clearing session data
- **"Needs attention" tag** on tracking tab rows for orgs crossing hardcoded threshold (<50% acquired with <3 months to deadline)
- **Filterable** via tracking tab filters -- add "Needs attention" as a filter option

### Claude's Discretion
- Exact "Needs attention" threshold implementation (the <50% / <3 months rule is the intent, but calculation logic is flexible)
- Email template wording for the contact producer flow
- Activity log visual design (timeline style vs simple list)
- How scenario mode switcher is presented to users (URL param, button, settings page)
- Tag colours for "Late", "Not submitted", "Needs attention"
- Whether the tracking tab filter panel needs restructuring to accommodate new filters

### Deferred Ideas (OUT OF SCOPE)
- Query response tracking (QRT-01, QRT-02)
- Enforcement case management
- Batch contact (contacting multiple non-submitters at once)
- Automated reminders
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-NSUB-01 | "Not submitted" tab or filter state showing non-submitting organisations | Tracking tab extension -- filter certificates.json for submissionStatus === "Not submitted", add submission status filter group, replace RAG tags with submission status tags post-deadline |
| COC-NSUB-02 | Record outreach attempt (date, method, response) | Contact producer form -- single-page pattern from v2 notes, session storage keyed by orgId, auto-capture date/user |
| COC-NSUB-03 | Non-submitters with outreach show history on list and detail pages | Activity log -- session array per orgId, render as chronological list on detail page; last contact date column on tracking tab |
| COC-NSUB-04 | Late submissions enter review flow with "Late" indicator | Review tab sort + tag -- late certs already in data with submissionStatus "Late", add tag rendering + sort-last logic |
| COC-TRACK-01 | During-year PRN obligation progress view | Already exists as tracking tab -- extend getAllOrgObligationsForTracking to merge certificate submission status data |
| COC-TRACK-02 | Organisations flagged based on obligation progress | "Needs attention" flag -- derive from calculateMaterialRAG threshold, add tag to tracking rows, add filter option |
| COC-SCEN-01 | Toggleable late submissions scenario mode | Session flag `coc-scenario-late` -- when active, inject additional late submission records into review data |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | 13.18.1 | Application framework | Project foundation |
| GOV.UK Frontend | 5.13.0 | Components and styling | Design system compliance |
| MoJ Frontend | 8.x | Sortable tables | Already in use for tracking/review tabs |
| Express.js | (bundled) | Route handling | Prototype Kit standard |
| Nunjucks | (bundled) | Templating | Prototype Kit standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `app/lib/coc-utils.js` | local | Obligation status, material breakdown | Detail page enrichment |
| `app/lib/coc-filtering.js` | local | Per-tab filter functions | Tracking tab filter extension |
| `app/lib/prn-obligations.js` | local | RAG calculation | "Needs attention" threshold derivation |

No new npm packages needed. All requirements can be met with existing dependencies.

## Architecture Patterns

### Recommended File Structure
```
app/
├── routes/v3/certificates-of-compliance.js    # MODIFY: add contact routes, activity log, scenario toggle
├── lib/coc-filtering.js                       # MODIFY: extend tracking filters (submission status, needs-attention)
├── lib/coc-utils.js                           # MODIFY: add needsAttention() helper
├── data/certificates.json                     # NO CHANGE: data already has Not submitted + Late orgs
├── views/v3/certificates-of-compliance/
│   ├── certificates-of-compliance.njk         # MODIFY: tracking tab dual-mode, review tab late tags
│   ├── certificate-details.njk                # MODIFY: activity log replaces query/cancel sections, contact button
│   └── contact-producer.njk                   # NEW: contact producer form page
├── views/v3/includes/certificates-of-compliance/
│   ├── filter-tracking.njk                    # MODIFY: add submission status + needs-attention filters
│   └── activity-log.njk                       # NEW: reusable activity log include
```

### Pattern 1: Tracking Tab Dual-Mode (Pre/Post Deadline)
**What:** The tracking tab serves two purposes based on temporal context. Before the 31 Jan deadline, it shows RAG obligation progress. After the deadline, it transitions to showing submission status.
**When to use:** When the tracking tab is rendered
**Implementation:**
```javascript
// In route handler, determine mode based on scenario or date
var isPostDeadline = true // For prototype, default to post-deadline view
// Could check: new Date() > new Date('2025-01-31')

if (isPostDeadline) {
  // Merge certificate submission statuses into tracking data
  // Replace RAG tags with submission status tags
  // Show non-submission count instead of behind count
}
```

### Pattern 2: Activity Log Session Storage
**What:** All actions (approve, query, cancel, contact) append entries to a session-based activity log keyed by orgId. Replaces Phase 18's separate query/cancel detail sections.
**When to use:** After any action is performed on a certificate
**Implementation:**
```javascript
// Session key: 'coc-activity-log'
// Structure: { [orgId]: [{ date, user, type, note, materials? }] }

// In any action POST handler:
var log = req.session.data['coc-activity-log'] || {}
if (!log[orgId]) log[orgId] = []
log[orgId].push({
  date: '17 March 2026',
  user: (req.session.data['currentUser'] && req.session.data['currentUser'].name) || 'Current user',
  type: 'Contact',  // or 'Query', 'Cancel', 'Approve'
  note: 'Called producer to discuss missing certificate submission.'
})
req.session.data['coc-activity-log'] = log
```

### Pattern 3: Contact Producer Form (v2 Notes Pattern)
**What:** Single-page form with radio for contact method, template text, and free-text area. Auto-captures date and user.
**When to use:** When regulator clicks "Contact producer" from detail page or tracking tab
**Implementation approach:**
- GET route loads cert data, renders form with email template text
- POST route creates activity log entry, sets banner flag, redirects to detail page
- Session keys: `coc-contact-method`, `coc-contact-notes` (cleared after POST)

### Pattern 4: Scenario Mode Toggle
**What:** Session flag that switches the prototype into "late submissions" mode, injecting additional late submissions into the review flow.
**When to use:** For demonstrating the late submissions workflow in user research
**Implementation:**
```javascript
// Activation: URL parameter ?scenario=late-submissions
// Storage: req.session.data['coc-scenario-late'] = true
// Effect: getReviewCertificates includes "Not submitted" orgs as "Late" with synthetic dates
// Clearing: clear session data or ?scenario=clear
```

### Pattern 5: "Needs Attention" Flag Derivation
**What:** Hardcoded threshold check: org has <50% PRNs acquired AND <3 months to deadline
**When to use:** When building tracking tab data
**Implementation:**
```javascript
// In coc-utils.js or inline in route:
function needsAttention (aggregatedPercent, referenceDate) {
  var deadline = new Date('2026-01-31')
  var monthsToDeadline = (deadline - referenceDate) / (1000 * 60 * 60 * 24 * 30)
  return aggregatedPercent < 50 && monthsToDeadline < 3
}
```

### Anti-Patterns to Avoid
- **Separate non-submission tab:** CONTEXT.md explicitly says no 4th tab -- non-submitters go in tracking tab
- **Modifying certificates.json for actions:** All actions are session-based overrides, never modify the JSON file
- **Building HTML in routes:** All presentation in templates, following CLAUDE.md hard rule
- **Date inputs for contact form:** Auto-capture date from system, don't ask the user to enter it

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date formatting | Custom date logic | Match existing pattern (`'17 March 2026'` string format) | Consistency with Phase 18 actionDate format |
| Filter state management | New session pattern | Extend existing `coc-filtering.js` with same get/filter/hasActive/clear pattern | Proven pattern, tab-specific prefixes prevent leaking |
| Sortable tables | Custom sort JS | MoJ `data-module="moj-sortable-table"` with `data-sort-value` spans | Already working in all three tabs |
| Banner notifications | Custom HTML | `govukNotificationBanner` with session flag pattern | Phase 18 pattern, clear after display |
| Form validation | Custom error handling | `govukErrorSummary` + inline error messages | GOV.UK standard |

## Common Pitfalls

### Pitfall 1: Activity Log vs Session Overrides Conflict
**What goes wrong:** Phase 18 stores action data (query reason, cancel reason) in `coc-status-overrides[orgId]`. Phase 19 introduces `coc-activity-log[orgId]`. The detail page needs both.
**Why it happens:** Two independent session structures tracking related information.
**How to avoid:** Keep both. `coc-status-overrides` drives status display (Approved/Queried/Cancelled tag). `coc-activity-log` drives the activity log section. When performing an action, write to BOTH: override for status, log for history. Existing Phase 18 POST handlers need updating to also append to the activity log.
**Warning signs:** Detail page shows status tag but no activity log entry, or vice versa.

### Pitfall 2: Tracking Tab Data Source Mismatch
**What goes wrong:** The tracking tab currently pulls from `prn-obligations.json` via `getAllOrgObligationsForTracking()`, but non-submitters need to come from `certificates.json`. These are different data sets with different orgIds.
**Why it happens:** Two data files, not all orgs appear in both.
**How to avoid:** Merge both data sources in the route handler. Start with all orgs from certificates.json (which includes all orgs including non-submitters). Enrich each with PRN obligation data where available. This ensures every org appears on the tracking tab.
**Warning signs:** Non-submitters don't appear on tracking tab, or orgs appear twice.

### Pitfall 3: Filter Session Key Collisions
**What goes wrong:** New tracking tab filters (submission status, needs-attention) use session keys that could conflict with existing keys.
**Why it happens:** Tracking tab already has `coc-tracking-rag-status`, `coc-tracking-org-type`, `coc-tracking-organisation-name`.
**How to avoid:** Follow established prefix convention: `coc-tracking-submission-status`, `coc-tracking-needs-attention`. Update `clearCocTrackingFilters` to also clear new keys.
**Warning signs:** Clearing filters doesn't clear new filter values, or old filters get accidentally cleared.

### Pitfall 4: Late Submission Sort Position
**What goes wrong:** Late submissions don't sort after standard submissions on the review tab.
**Why it happens:** Current sort only handles auto-approve vs non-auto-approve. Need a third tier.
**How to avoid:** Three-tier sort in `getReviewCertificates`: (1) auto-approve candidates first, (2) standard submissions (submissionStatus === 'Submitted'), (3) late submissions last. Within each tier, maintain date ordering.
**Warning signs:** Late submissions appear mixed in with on-time submissions.

### Pitfall 5: Scenario Mode Leaking Into Normal View
**What goes wrong:** Scenario toggle state persists and users see "wrong" data.
**Why it happens:** Session flag `coc-scenario-late` survives page navigation.
**How to avoid:** Provide clear visual indicator when scenario mode is active (e.g., notification banner at top of page). Provide easy way to deactivate (link or button). Document that clearing session data also clears scenario.
**Warning signs:** User is confused about why they see different data than expected.

## Code Examples

### Contact Producer Route Handler
```javascript
// GET: Contact producer form
var contactPath = '/certificates-of-compliance/contact-producer'
router.get(contactPath, function (req, res) {
  var orgId = req.query.orgId
  var allCerts = certificatesData.certificates || {}
  var cert = allCerts[orgId]
  if (!cert) return res.redirect(basePath)

  res.render(version + '/certificates-of-compliance/contact-producer', {
    version: version,
    cert: cert,
    orgId: orgId
  })
})

// POST: Record contact
router.post(contactPath, function (req, res) {
  var orgId = req.body.orgId
  var method = req.body['contact-method']
  var notes = req.body['contact-notes']

  // Append to activity log
  var log = req.session.data['coc-activity-log'] || {}
  if (!log[orgId]) log[orgId] = []
  log[orgId].push({
    date: '17 March 2026',
    user: (req.session.data['currentUser'] && req.session.data['currentUser'].name) || 'Current user',
    type: 'Contact',
    method: method,
    note: notes
  })
  req.session.data['coc-activity-log'] = log

  // Banner flag
  req.session.data['coc-just-contacted'] = orgId

  // Clear form data
  delete req.session.data['contact-method']
  delete req.session.data['contact-notes']

  res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
})
```

### Activity Log Template Include
```nunjucks
{# activity-log.njk #}
{% set activityLog = data['coc-activity-log'] %}
{% set orgActivities = activityLog[cert.orgId] if activityLog else [] %}

{# Also include Phase 18 action data as first entry if exists #}
{% set allActivities = [] %}
{% if actionData %}
  {% set typeLabel = actionData.reviewStatus %}
  {% set noteText = actionData.reason if actionData.reason else ("Certificate " + actionData.reviewStatus | lower) %}
  {% set allActivities = (allActivities.push({
    date: actionData.actionDate,
    user: "Current user",
    type: typeLabel,
    note: noteText
  }), allActivities) %}
{% endif %}

{% if orgActivities %}
  {% for entry in orgActivities %}
    {% set allActivities = (allActivities.push(entry), allActivities) %}
  {% endfor %}
{% endif %}

{% if allActivities.length > 0 %}
  <h2 class="govuk-heading-m">Activity log</h2>
  {% for entry in allActivities %}
    <div class="govuk-!-margin-bottom-4">
      <p class="govuk-body-s govuk-!-margin-bottom-1 govuk-!-colour-secondary">
        {{ entry.date }} by {{ entry.user }}
      </p>
      {% if entry.type == 'Contact' %}
        {{ govukTag({ text: "Contact", classes: "govuk-tag--blue" }) }}
      {% elif entry.type == 'Queried' %}
        {{ govukTag({ text: "Query", classes: "govuk-tag--purple" }) }}
      {% elif entry.type == 'Cancelled' %}
        {{ govukTag({ text: "Cancel", classes: "govuk-tag--red" }) }}
      {% elif entry.type == 'Approved' %}
        {{ govukTag({ text: "Approve", classes: "govuk-tag--green" }) }}
      {% endif %}
      <p class="govuk-body govuk-!-margin-top-1">{{ entry.note }}</p>
    </div>
  {% endfor %}
{% endif %}
```

### Tracking Tab Merged Data Source
```javascript
// In route handler, merge certificates + PRN obligations for tracking tab
function getTrackingData (referenceDate) {
  var allCerts = certificatesData.certificates || {}
  var prnOrgs = getAllOrgObligationsForTracking(referenceDate)
  var result = []

  // Start from certificates (source of truth for all orgs)
  for (var orgId in allCerts) {
    var cert = allCerts[orgId]
    var prnOrg = prnOrgs.find(function (o) { return o.orgId === orgId })

    result.push({
      orgId: cert.orgId,
      orgName: cert.orgName,
      typeLabel: cert.typeLabel,
      producerSize: cert.type,
      submissionStatus: cert.submissionStatus,
      worstStatus: prnOrg ? prnOrg.worstStatus : null,
      aggregatedPercent: prnOrg ? prnOrg.aggregatedPercent : 0,
      needsAttention: prnOrg ? needsAttention(prnOrg.aggregatedPercent, referenceDate) : false
    })
  }

  return result
}
```

### Submission Status Tag Rendering (Tracking Tab)
```nunjucks
{# Replace RAG tag with submission status tag in tracking tab rows #}
{% set statusHtml %}
  {% if org.submissionStatus == 'Not submitted' %}
    <span data-sort-value="1">{{ govukTag({ text: "Not submitted", classes: "govuk-tag--red" }) }}</span>
  {% elif org.submissionStatus == 'Late' %}
    <span data-sort-value="2">{{ govukTag({ text: "Late", classes: "govuk-tag--orange" }) }}</span>
  {% elif org.submissionStatus == 'Submitted' %}
    <span data-sort-value="3">{{ govukTag({ text: "Submitted", classes: "govuk-tag--green" }) }}</span>
  {% endif %}
  {% if org.needsAttention %}
    <span class="govuk-!-display-block govuk-!-margin-top-1">
      {{ govukTag({ text: "Needs attention", classes: "govuk-tag--yellow" }) }}
    </span>
  {% endif %}
{% endset %}
```

### Late Indicator on Review Tab
```nunjucks
{# In review tab row, show date + Late tag together #}
{% set dateHtml %}
  {{ cert.submissionDate }}
  {% if cert.submissionStatus == 'Late' %}
    {{ govukTag({ text: "Late", classes: "govuk-tag--orange govuk-!-margin-left-1" }) }}
  {% endif %}
{% endset %}
```

### Scenario Mode Toggle
```javascript
// In main GET route, check for scenario activation
if (req.query.scenario === 'late-submissions') {
  req.session.data['coc-scenario-late'] = true
}
if (req.query.scenario === 'clear') {
  delete req.session.data['coc-scenario-late']
}

var scenarioActive = req.session.data['coc-scenario-late'] || false

// Pass to template for banner display
res.render(templatePath, {
  // ... existing vars
  scenarioActive: scenarioActive
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate query/cancel detail sections | Unified activity log | Phase 19 | All actions in one chronological view |
| RAG-only tracking tab | Dual-mode (RAG pre-deadline, submission status post-deadline) | Phase 19 | Tracking tab serves full annual cycle |
| Static certificate data | Scenario mode toggle | Phase 19 | Prototype can demonstrate temporal workflows |

## Open Questions

1. **Tag colour for "Late"**
   - What we know: User prefers orange for warnings (from MEMORY.md). "Late" is a warning state.
   - Recommendation: Use `govuk-tag--orange` for "Late", `govuk-tag--red` for "Not submitted", `govuk-tag--yellow` for "Needs attention"

2. **Activity log visual design**
   - What we know: GOV.UK Design System has no official timeline component. MoJ has a timeline component but it may be heavy for this use case.
   - Recommendation: Use a simple stacked list with date/user metadata line, type tag, and note text. This matches the lightweight prototype approach and avoids introducing new component dependencies. Can use `govuk-!-margin-bottom-4` dividers.

3. **Scenario mode switcher UI**
   - What we know: URL parameter is simplest and doesn't need additional UI. But it's not discoverable.
   - Recommendation: Use URL parameter (`?scenario=late-submissions`) for simplicity, with a small notification banner when scenario is active showing "Scenario: Late submissions active" with a "Clear scenario" link. This is discoverable once active and trivially clearable.

4. **Tracking tab data source merge strategy**
   - What we know: certificates.json has all orgs (including non-submitters). prn-obligations.json has obligation progress for some orgs. Not all orgIds overlap.
   - Recommendation: Use certificates.json as the primary data source for the tracking tab (it has all orgs). Enrich with PRN data where available. This ensures non-submitters appear even if they have no PRN data entry.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual browser testing (GOV.UK Prototype Kit) |
| Config file | none |
| Quick run command | `npm run dev` + browser check |
| Full suite command | Manual walkthrough of all requirements |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-NSUB-01 | Tracking tab shows non-submitters with submission status tags and filters | manual | Browse to `?tab=tracking`, verify "Not submitted" orgs visible | N/A |
| COC-NSUB-02 | Contact producer form records outreach | manual | Click "Contact producer", fill form, verify activity log entry | N/A |
| COC-NSUB-03 | Outreach history on list and detail pages | manual | Record contact, check detail page activity log and tracking tab | N/A |
| COC-NSUB-04 | Late submissions in review tab with "Late" tag, sorted last | manual | Check review tab for late certs at bottom with orange tag | N/A |
| COC-TRACK-01 | PRN obligation progress in tracking tab | manual | Check tracking tab shows progress percentages | N/A |
| COC-TRACK-02 | "Needs attention" flag on qualifying orgs | manual | Check tracking tab for yellow "Needs attention" tags | N/A |
| COC-SCEN-01 | Scenario toggle activates/deactivates late submissions | manual | Add `?scenario=late-submissions` to URL, verify extra data, clear | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + visual check of affected pages
- **Per wave merge:** Full manual walkthrough of all 7 requirements
- **Phase gate:** All 7 requirements verified before `/gsd:verify-work`

### Wave 0 Gaps
None -- existing test infrastructure (manual browser testing) covers all phase requirements. No automated test framework needed for this prototype project.

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/certificates-of-compliance.js` -- existing route structure, session override pattern, helper functions
- `app/lib/coc-filtering.js` -- filter pattern (get/filter/hasActive/clear per tab)
- `app/lib/coc-utils.js` -- obligation status, auto-approve, material breakdown functions
- `app/lib/prn-obligations.js` -- RAG calculation, `calculateMaterialRAG` for threshold logic
- `app/data/certificates.json` -- confirmed 4 "Not submitted" orgs (600013, 600014, 600015, 600016) and 3 "Late" orgs with correct field structure
- `app/data/sla-config.json` -- PRN deadline and threshold config
- `app/routes/v2/notes.js` -- single-page form pattern with session storage
- `app/views/v3/certificates-of-compliance/certificate-details.njk` -- current detail page with query/cancel sections to replace
- `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` -- current tracking filter panel structure
- `CLAUDE.md` -- project conventions, coding standards, template patterns

### Secondary (MEDIUM confidence)
- `19-CONTEXT.md` -- user decisions constraining implementation approach

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- no new libraries, all existing infrastructure
- Architecture: HIGH -- all patterns directly extend proven Phase 16-18 patterns
- Pitfalls: HIGH -- identified from reading actual code and data structures

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable -- prototype codebase, no external dependency changes)
