# Phase 14: Chase Action Flows - Research

**Researched:** 2026-03-16
**Domain:** GOV.UK Prototype Kit — session-based action flows, bulk selection, chase status tracking
**Confidence:** HIGH

## Summary

Phase 14 adds chase action flows to an existing PRN obligations dashboard. The codebase already has well-established patterns for every technical capability needed: multi-step action flows (reject/query), session-based undo (approve with undo banner), bulk operations (auto-distribute), character-counted text areas, notification banners, and MoJ timeline components. No new libraries, external APIs, or architectural patterns are required.

The implementation extends three existing files (dashboard routes, dashboard template, organisation template) and adds new chase form pages. The core challenge is not technical but structural: coordinating session state across single chase, bulk chase, undo, and chase history — all using patterns already proven in the codebase.

**Primary recommendation:** Follow the reject/query flow pattern exactly (GET form page -> POST handler -> redirect with session flags -> banner display -> flag cleanup), extending it with chase-specific session keys and a chase history array per org.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Chase action available from **both** the dashboard PRN table (link per row) and the org page obligations section (button)
- Chase is a **multi-step flow**, not an inline action — regulator selects a reason and writes a message
- Flow: Click "Chase" -> chase page showing org details + material breakdown (red/amber materials with progress %) -> select reason + write message -> confirm -> redirect back to where user came from (dashboard or org page) with success banner
- Success banner follows existing Phase 4 pattern with undo link
- After chasing, button on org page changes to "Chase again"
- **Both** individual checkboxes per row AND a "Chase all red" shortcut button
- "Select all" checkbox at the top of the PRN table; "Chase selected" button appears when >=1 selected
- Bulk chase goes through a **review page** listing selected orgs before the reason/message step
- Same message applies to all selected orgs (no per-org customisation)
- **Team leads only** for bulk chase — caseworkers chase individually from their allocated orgs
- Bulk flow: Select orgs -> review page with org list -> reason + message page -> confirm -> redirect to dashboard with success banner ("X organisations chased")
- **Additional tag alongside RAG** — RAG tag stays (shows obligation status), separate "Chased" tag appears next to it
- Dashboard PRN table has **filter tabs**: All / Not chased / Chased — default to "All"
- Org page obligations section shows a **notification banner** with last chase details: date, user, reason
- Chase button changes to "Chase again" after first chase
- **Unlimited re-chasing** — each chase adds to a history log, org page shows most recent chase + link to view all previous chases
- **Reason dropdown** with evidence-focused options: "Request PRN evidence", "Evidence shortfall warning", "Deadline approaching reminder", "Follow-up on previous request"
- **Free text message** with `govukCharacterCount` (1000 character limit)
- Chase page shows the org's **red/amber materials with progress percentages**
- **Prototype effect**: Status change + logged message in session. No actual email sent.

### Claude's Discretion
- Exact tag colour for "Chased" status (grey vs purple vs other)
- Chase history display format on org page (timeline component vs simple list)
- Filter tab implementation (govukTabs vs custom tab pattern)
- Empty state when no orgs match a filter tab
- Exact chase reason wording (the categories above are directional)
- How undo works for bulk chase (undo all at once vs individual)
- Material breakdown layout on the chase form page

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PRN-TASK-01 | Chase action flow — POST endpoint marks an org as chased with session flag and undo banner pattern | Existing reject/query flow pattern in `actions.js` provides exact template; `getOrgObligations()` feeds material breakdown; session flag + undo pattern already proven |
| PRN-TASK-02 | Bulk chase action — multi-select amber/red orgs and trigger batch chase using existing multi-select pattern | Auto-distribute bulk pattern in `dashboard.js` (line ~552) provides POST handler template; checkbox + form wrapping pattern needs HTML form around table |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Framework | Already installed, all routes/views extend it |
| GOV.UK Frontend | v5.13.0 | Components (govukSelect, govukCharacterCount, govukTag, govukNotificationBanner, govukCheckboxes, govukTable) | All components needed are already available |
| MoJ Frontend | v8 | Timeline component for chase history | Already integrated, used on org page timeline section |
| Express.js | (bundled) | Route handlers for chase POST/GET endpoints | Session management via `req.session.data` |

### Supporting
No new libraries required. All functionality is achievable with the existing stack.

## Architecture Patterns

### Recommended File Structure
```
app/
├── routes/v2/
│   └── dashboard.js          # Add chase POST endpoints (single + bulk)
├── views/v2/
│   ├── chase/
│   │   ├── chase.njk         # Single chase: reason + message form with material breakdown
│   │   ├── bulk-review.njk   # Bulk chase: review selected orgs before reason/message
│   │   ├── bulk-chase.njk    # Bulk chase: reason + message form (shared layout with chase.njk)
│   │   └── chase-history.njk # Full chase history for an org
│   ├── includes/
│   │   └── chase-history-banner.njk  # Notification banner for last chase (org page include)
│   ├── dashboard.njk         # Modified: add checkboxes, chase links, filter tabs, "Chased" tag
│   └── organisation.njk      # Modified: add chase button, chase history, notification banner
```

### Pattern 1: Single Chase Flow (mirrors reject flow)
**What:** Multi-step form flow: GET renders form with org context, POST stores data and redirects with banner
**When to use:** Single org chase from dashboard link or org page button
**Example:**
```javascript
// GET: Chase form page
router.get('/chase', function (req, res) {
  var orgId = req.query.orgId
  var from = req.query.from  // 'dashboard' or 'org'
  var orgObligations = getOrgObligations(orgId, new Date())
  // Filter to red/amber materials only
  var materials = orgObligations.materials.filter(function (m) {
    return m.status === 'red' || m.status === 'amber'
  })
  res.render('v2/chase/chase', {
    orgId: orgId,
    orgName: orgObligations.orgName,
    materials: materials,
    from: from
  })
})

// POST: Process chase
router.post('/chase', function (req, res) {
  var orgId = req.body['chase-org-id']
  var from = req.body['chase-from']
  var reason = req.body['chase-reason']
  var message = req.body['chase-message']

  // Build chase record
  var chaseRecord = {
    orgId: orgId,
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    user: res.locals.currentUser.userName || 'Caseworker',
    reason: reason,
    message: message
  }

  // Append to chase history
  var chaseHistory = req.session.data['v2-chase-history'] || {}
  if (!chaseHistory[orgId]) chaseHistory[orgId] = []
  chaseHistory[orgId].push(chaseRecord)
  req.session.data['v2-chase-history'] = chaseHistory

  // Store undo data
  req.session.data['v2-chase-undo'] = { orgId: orgId, index: chaseHistory[orgId].length - 1 }

  // Set banner flags
  req.session.data['v2-chase-banner'] = { orgName: req.body['chase-org-name'] || orgId, count: 1 }

  // Redirect back to origin
  if (from === 'org') {
    res.redirect('/v2/organisation?orgId=' + orgId)
  } else {
    res.redirect('/v2/dashboard#prn-obligations')
  }
})
```

### Pattern 2: Bulk Chase Flow (mirrors auto-distribute + review page)
**What:** Checkbox selection -> review page -> shared reason/message form -> batch process
**When to use:** Team lead bulk chase from dashboard
**Example:**
```javascript
// POST: Store selected orgs, redirect to review
router.post('/chase-bulk-select', function (req, res) {
  var selectedOrgs = req.body['chase-select']  // array of orgIds from checkboxes
  if (!selectedOrgs || selectedOrgs.length === 0) {
    return res.redirect('/v2/dashboard#prn-obligations')
  }
  // Normalise to array (single checkbox sends string, multiple sends array)
  if (typeof selectedOrgs === 'string') selectedOrgs = [selectedOrgs]
  req.session.data['v2-chase-pending'] = selectedOrgs
  res.redirect('/v2/chase/bulk-review')
})
```

### Pattern 3: Session-Based Chase Status Detection
**What:** Check `v2-chase-history[orgId]` to determine if an org has been chased
**When to use:** Dashboard table rendering and org page display
**Example:**
```javascript
// In dashboard route, after building prnOrgs list:
var chaseHistory = req.session.data['v2-chase-history'] || {}
prnOrgs.forEach(function (org) {
  org.hasBeenChased = !!(chaseHistory[org.orgId] && chaseHistory[org.orgId].length > 0)
  if (org.hasBeenChased) {
    org.lastChase = chaseHistory[org.orgId][chaseHistory[org.orgId].length - 1]
  }
})
```

### Pattern 4: Filter Tabs (custom HTML, not govukTabs)
**What:** Filter tabs for All / Not chased / Chased using query parameter
**When to use:** Dashboard PRN table filtering
**Why not govukTabs:** `govukTabs` renders separate panel divs for each tab, duplicating the table. For filtering a single table, use simple `<a>` links with `govuk-tabs` CSS classes and a `?chase-filter=chased` query parameter. The route filters `prnOrgs` before passing to the template.

### Anti-Patterns to Avoid
- **Building HTML in routes:** Never construct tag HTML or banner HTML in route files. Pass `hasBeenChased` boolean and let the template render the tag.
- **Storing chase state in JSON data files:** Chase status is session-only (prototype). Never modify `prn-obligations.json`.
- **Per-org message in bulk chase:** The user decision is explicit — same message applies to all selected orgs.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Character-counted textarea | Custom counter JS | `govukCharacterCount` macro | Already used in reject flow, handles a11y |
| Reason selection | Custom dropdown | `govukSelect` macro | Standard component, handles error states |
| Success banners | Custom banner HTML | `govukNotificationBanner` with `type: "success"` | Matches existing Phase 4 pattern exactly |
| Chase history timeline | Custom list markup | MoJ `moj-timeline` CSS classes | Already in use on org page timeline section |
| Checkbox select-all | Custom JS | Small inline `<script>` with vanilla JS | Prototype-appropriate; no framework needed |
| Filter tabs | `govukTabs` macro | Custom `<a>` links with `govuk-tabs__list` CSS | govukTabs duplicates panels; filtering needs one table with query param |

## Common Pitfalls

### Pitfall 1: Checkbox value normalisation
**What goes wrong:** When only one checkbox is selected, Express sends a string instead of an array. When none are selected, the field is absent.
**Why it happens:** HTML form serialisation behaviour — multiple same-name inputs become an array, single becomes string.
**How to avoid:** Always normalise: `if (typeof val === 'string') val = [val]` and check for undefined/null before processing.
**Warning signs:** Bulk chase works for 2+ orgs but breaks for exactly 1 selected org.

### Pitfall 2: Session key cleanup after undo
**What goes wrong:** Undo removes chase from history but banner flags remain, causing stale banners on next page load.
**Why it happens:** Missing cleanup of `v2-chase-banner` or `v2-chase-undo` after undo executes.
**How to avoid:** Follow the established pattern — clear ALL related session keys in undo handler, just like `actions.js` clears `v2-action-ref`, `v2-action-type`, etc.

### Pitfall 3: Form wrapping the entire table for checkboxes
**What goes wrong:** If the `<form>` wrapping checkboxes doesn't also wrap the submit button, or wraps other nested forms (like the assign dropdown), form submission breaks.
**Why it happens:** The team lead PRN table already has inline `<form>` elements for assign dropdowns per row.
**How to avoid:** Use a separate `<form>` for the bulk chase that wraps only the checkboxes and the "Chase selected" button. The assign dropdown forms are independent inline forms inside table cells — they won't conflict as long as the bulk form's submit button is outside the table or uses a different action URL. Alternatively, place checkboxes as `<input>` elements outside the assign form elements within each row.

### Pitfall 4: Filter tabs losing state after chase action
**What goes wrong:** User filters to "Not chased", chases an org, redirects back to dashboard — the filter resets to "All".
**Why it happens:** Redirect URL doesn't preserve the filter query parameter.
**How to avoid:** Store the current filter in session or pass it through the chase flow as a hidden field, then include it in the redirect URL.

### Pitfall 5: "Chase all red" creating duplicate chases
**What goes wrong:** "Chase all red" button selects orgs that have already been chased (they're still red), creating unwanted duplicate chase records.
**Why it happens:** Red status is based on RAG calculation, not chase status.
**How to avoid:** "Chase all red" should filter to red orgs that have NOT been chased yet. The route handler checks `v2-chase-history` before including orgs.

## Code Examples

### Chase form page template
```nunjucks
{# views/v2/chase/chase.njk #}
{% extends "layouts/" ~ version ~ ".njk" %}

{% block content %}
<div class="govuk-grid-row">
  <div class="govuk-grid-column-two-thirds">
    <h1 class="govuk-heading-l">Chase {{ orgName }}</h1>

    {# Material breakdown — red/amber only #}
    <h2 class="govuk-heading-m">Materials behind or at risk</h2>
    {% set matRows = [] %}
    {% for mat in materials %}
      {% set statusHtml %}
        {% if mat.status == 'red' %}
          {{ govukTag({ text: "Behind", classes: "govuk-tag--red" }) }}
        {% else %}
          {{ govukTag({ text: "At risk", classes: "govuk-tag--orange" }) }}
        {% endif %}
      {% endset %}
      {% set matRows = (matRows.push([
        { text: mat.materialLabel },
        { text: mat.percentageMet ~ "% met", format: "numeric" },
        { text: mat.outstandingFormatted ~ " tonnes outstanding", format: "numeric" },
        { html: statusHtml }
      ]), matRows) %}
    {% endfor %}
    {{ govukTable({ rows: matRows, head: [
      { text: "Material" },
      { text: "Progress", format: "numeric" },
      { text: "Outstanding", format: "numeric" },
      { text: "Status" }
    ] }) }}

    <form method="post" action="/v2/chase">
      <input type="hidden" name="chase-org-id" value="{{ orgId }}">
      <input type="hidden" name="chase-org-name" value="{{ orgName }}">
      <input type="hidden" name="chase-from" value="{{ from }}">

      {{ govukSelect({
        id: "chase-reason",
        name: "chase-reason",
        label: { text: "Reason for chasing", classes: "govuk-label--m" },
        items: [
          { value: "", text: "Select a reason" },
          { value: "request-evidence", text: "Request PRN evidence" },
          { value: "evidence-shortfall", text: "Evidence shortfall warning" },
          { value: "deadline-reminder", text: "Deadline approaching reminder" },
          { value: "follow-up", text: "Follow-up on previous request" }
        ]
      }) }}

      {{ govukCharacterCount({
        name: "chase-message",
        id: "chase-message",
        maxlength: 1000,
        label: { text: "Message", classes: "govuk-label--m" },
        hint: { text: "Provide context about which materials or evidence are needed." }
      }) }}

      <div class="govuk-button-group">
        {{ govukButton({ text: "Send chase" }) }}
        <a class="govuk-link" href="{{ cancelUrl }}">Cancel</a>
      </div>
    </form>
  </div>
</div>
{% endblock %}
```

### Dashboard checkbox and "Chased" tag in PRN table row
```nunjucks
{# Inside the prnTableRows loop in dashboard.njk #}
{% set checkboxHtml %}
  <div class="govuk-checkboxes__item govuk-checkboxes--small" style="min-height: auto; padding-left: 24px">
    <input type="checkbox" class="govuk-checkboxes__input" name="chase-select" value="{{ org.orgId }}" id="chase-{{ org.orgId }}">
    <label class="govuk-label govuk-checkboxes__label govuk-visually-hidden" for="chase-{{ org.orgId }}">Select {{ org.orgName }}</label>
  </div>
{% endset %}

{% set statusHtml %}
  {% if org.worstStatus == 'red' %}
    {{ govukTag({ text: "Behind target", classes: "govuk-tag--red" }) }}
  {% elif org.worstStatus == 'amber' %}
    {{ govukTag({ text: "At risk", classes: "govuk-tag--yellow" }) }}
  {% endif %}
  {% if org.hasBeenChased %}
    <span style="display:block;height:4px"></span>
    {{ govukTag({ text: "Chased", classes: "govuk-tag--purple" }) }}
  {% endif %}
{% endset %}
```

### Undo chase handler
```javascript
// GET: Undo last chase
router.get('/chase-undo', function (req, res) {
  var undoData = req.session.data['v2-chase-undo']
  if (!undoData) return res.redirect('/v2/dashboard')

  var chaseHistory = req.session.data['v2-chase-history'] || {}
  var orgHistory = chaseHistory[undoData.orgId]
  if (orgHistory && orgHistory.length > 0) {
    // For single: remove last entry. For bulk: remove all entries at the stored indices.
    if (Array.isArray(undoData.orgIds)) {
      // Bulk undo — remove last entry for each org
      undoData.orgIds.forEach(function (oid) {
        if (chaseHistory[oid] && chaseHistory[oid].length > 0) {
          chaseHistory[oid].pop()
        }
      })
    } else {
      orgHistory.pop()
    }
  }
  req.session.data['v2-chase-history'] = chaseHistory

  // Clear all chase-related flags
  delete req.session.data['v2-chase-undo']
  delete req.session.data['v2-chase-banner']

  res.redirect('/v2/dashboard#prn-obligations')
})
```

### Select-all checkbox JavaScript
```html
<script>
  (function () {
    var selectAll = document.getElementById('chase-select-all')
    if (!selectAll) return
    selectAll.addEventListener('change', function () {
      var boxes = document.querySelectorAll('input[name="chase-select"]')
      for (var i = 0; i < boxes.length; i++) { boxes[i].checked = selectAll.checked }
    })
  })()
</script>
```

## Discretion Recommendations

Based on codebase analysis and GOV.UK conventions:

### Tag colour for "Chased" status
**Recommendation: Purple (`govuk-tag--purple`)**
Rationale: Blue is used for "Pending", yellow for "At risk"/"Re-submission", red for "Behind"/"Overdue", green for "On track". Grey implies inactive/disabled. Purple is distinct and suggests "actioned but not resolved" — the org was chased but RAG status persists until evidence improves.

### Chase history display format
**Recommendation: MoJ timeline component**
Rationale: Already in use on the org page timeline section. Provides date, byline (user), and description (reason + message) structure that maps perfectly to chase records. Visually familiar to users who see the same component elsewhere on the page.

### Filter tab implementation
**Recommendation: Custom `<a>` links with `govuk-tabs__list` CSS classes and `?chase-filter=` query parameter**
Rationale: `govukTabs` macro creates separate panel `<div>` elements, requiring the table to be duplicated in each panel. A single table with server-side filtering via query parameter is simpler and avoids markup duplication. The route handler filters `prnOrgs` before passing to the template.

### Empty state for filter tabs
**Recommendation: `govukInsetText` with contextual message**
- "Not chased" empty state: "All organisations in this view have been chased."
- "Chased" empty state: "No organisations have been chased yet."

### Bulk chase undo
**Recommendation: Undo all at once**
Rationale: The bulk chase applies a single message to all selected orgs. Undoing individually would be confusing — the user performed one action, so undo should reverse that one action. Store all affected orgIds in `v2-chase-undo` and pop the last chase entry from each.

### Material breakdown layout
**Recommendation: `govukTable` showing only red/amber materials**
Rationale: Green materials don't need chasing. A focused table with material name, progress percentage, and outstanding tonnes gives the regulator exactly the context needed to write a specific message.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (GOV.UK Prototype Kit) |
| Config file | none |
| Quick run command | `npm run dev` + manual browser testing |
| Full suite command | Manual walkthrough of all chase flows |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PRN-TASK-01 | Single chase flow: click chase -> form -> submit -> banner + undo | manual-only | Navigate to PRN org, click Chase, fill form, verify banner and undo | N/A |
| PRN-TASK-02 | Bulk chase: select orgs -> review -> form -> submit -> banner | manual-only | Dashboard, select checkboxes, click Chase selected, verify flow | N/A |

**Manual-only justification:** GOV.UK Prototype Kit has no test framework. This is a design prototype, not production code. Testing is visual and interactive via browser.

### Sampling Rate
- **Per task commit:** `npm run dev` and manually verify the modified flow
- **Per wave merge:** Full manual walkthrough of single chase, bulk chase, undo, filter tabs, and org page history
- **Phase gate:** All three success criteria verified manually

### Wave 0 Gaps
None — no test infrastructure to set up for a prototype project.

## Sources

### Primary (HIGH confidence)
- **Codebase analysis** — `app/routes/v2/actions.js` (reject/query/approve/undo patterns, session flag management)
- **Codebase analysis** — `app/routes/v2/dashboard.js` (PRN table rendering, auto-distribute bulk pattern, org page data passing)
- **Codebase analysis** — `app/lib/prn-obligations.js` (getOrgObligations API, material data structure)
- **Codebase analysis** — `app/views/v2/dashboard.njk` (PRN table structure, both caseworker and team lead variants)
- **Codebase analysis** — `app/views/v2/organisation.njk` (obligations section, MoJ timeline usage)
- **Codebase analysis** — `app/views/v2/approved-person/reject.njk` (govukCharacterCount form pattern)
- **Project CLAUDE.md** — GOV.UK component conventions, session management patterns, separation of concerns rules

### Secondary (MEDIUM confidence)
- **GOV.UK Design System** — Tag, Select, CharacterCount, NotificationBanner, Checkboxes macro specifications (well-known, stable API)
- **MoJ Frontend v8** — Timeline component CSS classes (already integrated in codebase)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all components already in use, no new dependencies
- Architecture: HIGH — every pattern (multi-step form, undo, bulk action, session state) has a direct precedent in the codebase
- Pitfalls: HIGH — identified from direct code analysis of existing patterns and HTML form behaviour

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable — GOV.UK Prototype Kit and component APIs change slowly)
