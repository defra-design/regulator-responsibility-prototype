# Phase 21: Organisation Notes and Email - Research

**Researched:** 2026-03-18
**Domain:** GOV.UK Prototype Kit — notes, email templates, MoJ sub-navigation, activity timeline
**Confidence:** HIGH

## Summary

Phase 21 adds two new interaction flows (add note, send email) and restructures the certificate detail page with MoJ sub-navigation. All patterns have direct precedents in the codebase: v2 notes system (session storage, single-page form), Phase 18/19 action flows (check/confirm, activity log, session flags), and v2 MoJ sub-navigation SCSS (lines 283-370 of `_v2.scss`). The email flow replaces the existing `contact-producer` flow with a multi-step template-based approach.

The existing `coc-activity-log` session storage pattern is the correct integration point. Notes and emails append entries to this same per-org array alongside existing Approve/Query/Cancel/Contact entries. The `activity-log.njk` include needs extending with new entry type rendering. Seed data should be embedded directly in session initialisation logic within the route handler (matching the allocation seeding pattern from Phase 20).

**Primary recommendation:** Implement in three waves: (1) detail page restructure with MoJ sub-nav and seed data, (2) add note flow, (3) email template flow replacing contact-producer.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Notes use **action-linked types**: Conversation, Query raised, Decision made, Reminder sent — each gets a distinct tag in the activity log
- Note fields: **type radio + body text only** — no subject line. The type tag serves as categorisation, body captures detail
- **Add note** triggered from a button on the certificate detail page (alongside Approve, Query, Email org)
- Single-page flow, no confirmation step — select type, write note, save. Redirects to detail page with success banner
- **4 email templates**: Guidance, Reminder, Query, Warning — pre-filled and fully editable
- **Check/confirm step** before sending: select template -> edit content -> check your email (summary) -> confirm send -> success banner on return
- **Email flow replaces the Phase 19 contact-producer flow** — existing contact form replaced by template selection + editable content + confirm
- Phone calls recorded via "Add note" with type "Conversation"
- Notes and sent emails appear in the **same activity log** — all entry types in one reverse-chronological timeline with distinct tag colours
- Activity log becomes its own **MoJ sub-navigation section** on the detail page
- Certificate detail page restructured with **MoJ sub-navigation** with 4 sections: **Materials** (first/default), **Signer**, **History**, **Activity**
- **Action buttons sit above the sub-nav**, always visible regardless of which section is active

### Claude's Discretion
- Tag colours for note types in the activity log (Conversation, Query raised, Decision made, Reminder sent)
- Email template default content wording
- Exact MoJ sub-navigation implementation (section anchors vs page reload)
- How the "Add note" form is styled (radio group for type + character count textarea)
- Success banner wording for notes vs emails
- Seed note data content and distribution across orgs

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COC-NOTE-01 | Regulator can add a note with type (conversation, query, decision, reminder sent) from certificate detail page | v2 notes pattern (`app/routes/v2/notes.js`), session storage in `coc-activity-log`, single-page form with `govukRadios` + `govukCharacterCount` |
| COC-NOTE-02 | Notes display as reverse-chronological timeline with date, author, type, content | Existing `activity-log.njk` include extended with Note entry type rendering, tag colours per UI spec |
| COC-NOTE-03 | Seed note data exists for realistic prototype | Session initialisation pattern from Phase 20 allocation seeding; 3-5 entries per org across 5-6 orgs |
| COC-EMAIL-01 | Regulator can initiate email flow from detail page, choosing from 4 templates | Multi-step form pattern from Phase 18 query/cancel flows; template selection via `govukRadios` with hint text |
| COC-EMAIL-02 | Email composition with pre-populated template, editable content, check/confirm step | `govukInput` for subject, `govukCharacterCount` for body, `govukSummaryList` for check page — standard GDS check-your-answers pattern |
| COC-EMAIL-03 | Sent emails recorded as activity entries alongside notes | Same `coc-activity-log` session array; entry type "Email" with `emailTemplate` and `subject` fields |
| COC-EMAIL-04 | Success banner shown on return after sending email | Existing session flag pattern (`coc-just-contacted` replaced by `coc-just-emailed`), `govukNotificationBanner` with type "success" |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| GOV.UK Prototype Kit | v13.18.1 | Application framework | Project standard |
| GOV.UK Frontend | v5.13.0 | Components and styling | Project standard |
| MoJ Frontend | v8 | Sub-navigation CSS, timeline CSS | Already installed; internal caseworking patterns |
| Express.js | (bundled) | Route handlers | Project standard |
| Nunjucks | (bundled) | Templating | Project standard |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None | — | — | All required dependencies already in the project |

No new packages needed. All components use existing GOV.UK/MoJ Frontend installed packages.

## Architecture Patterns

### Recommended Project Structure
```
app/
├── routes/v3/certificates-of-compliance.js   # Extended with add-note + email routes
├── views/v3/certificates-of-compliance/
│   ├── certificate-details.njk               # Restructured with MoJ sub-nav
│   ├── add-note.njk                          # NEW: single-page note form
│   ├── email-organisation.njk                # NEW: step 1 template selection
│   ├── email-edit.njk                        # NEW: step 2 edit content
│   ├── email-check.njk                       # NEW: step 3 check/confirm
│   └── contact-producer.njk                  # DEPRECATED: replaced by email flow
├── views/v3/includes/certificates-of-compliance/
│   ├── activity-log.njk                      # Extended with Note + Email types
│   ├── detail-materials.njk                  # NEW: extracted materials section
│   ├── detail-signer.njk                     # NEW: extracted signer section
│   └── detail-history.njk                    # NEW: extracted history section
└── assets/sass/_v3.scss                      # Extended with sub-nav + timeline styles
```

### Pattern 1: MoJ Sub-Navigation (Server-Driven)
**What:** Section query parameter controls which content renders; no JS required.
**When to use:** When detail page has 3+ content sections that benefit from compartmentalisation.
**Example:**
```nunjucks
{# Build sub-nav items with active state #}
{% set activeSection = section or 'materials' %}
<nav class="moj-sub-navigation" aria-label="Sub navigation">
  <ul class="moj-sub-navigation__list">
    {% for item in [
      { label: 'Materials', id: 'materials' },
      { label: 'Signer', id: 'signer' },
      { label: 'History', id: 'history' },
      { label: 'Activity', id: 'activity' }
    ] %}
      <li class="moj-sub-navigation__item">
        <a class="moj-sub-navigation__link{% if activeSection == item.id %} moj-sub-navigation__link--current{% endif %}"
           {% if activeSection == item.id %}aria-current="page"{% endif %}
           href="/v3/certificates-of-compliance/certificate-details?orgId={{ cert.orgId }}&section={{ item.id }}">
          {{ item.label }}
        </a>
      </li>
    {% endfor %}
  </ul>
</nav>
```

### Pattern 2: Session Activity Log Append
**What:** POST handler appends entry to per-org activity log array in session, sets banner flag, redirects.
**When to use:** All action flows (notes, emails, queries, approvals).
**Example:**
```javascript
// Append to activity log — established pattern from Phase 18/19
var log = req.session.data['coc-activity-log'] || {}
if (!log[orgId]) log[orgId] = []
log[orgId].push({
  date: todayFormatted(),
  user: (currentUser && currentUser.name) || 'Current user',
  type: 'Note',
  noteType: noteType,  // 'Conversation', 'Query raised', etc.
  note: noteBody
})
req.session.data['coc-activity-log'] = log
req.session.data['coc-just-noted'] = orgId
res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId + '&section=activity')
```

### Pattern 3: Multi-Step Email Flow with Session State
**What:** Step 1 stores template choice in session, step 2 pre-populates and stores edits, step 3 shows summary, POST on step 3 records and redirects.
**When to use:** Email composition flow.
**Example:**
```javascript
// Step 1 POST: store template, redirect to edit
router.post(emailPath, function (req, res) {
  var template = req.body['email-template']
  req.session.data['coc-email-template'] = template
  // Pre-populate subject and body based on template
  req.session.data['coc-email-subject'] = getTemplateSubject(template, cert)
  req.session.data['coc-email-body'] = getTemplateBody(template, cert, currentUser)
  res.redirect('/v3/certificates-of-compliance/email-edit?orgId=' + orgId)
})
```

### Pattern 4: Seed Data on First Visit
**What:** Route handler checks for undefined session key, populates with realistic seed entries.
**When to use:** Activity log should look populated without manual data entry.
**Example:**
```javascript
// Seed activity log on first visit (like allocation seeding in Phase 20)
if (req.session.data['coc-activity-log'] === undefined) {
  req.session.data['coc-activity-log'] = buildSeedActivityLog()
}
```

### Anti-Patterns to Avoid
- **Building HTML in routes:** Never construct tag HTML or timeline markup in route handlers. Pass raw data, render in templates.
- **Storing emails as separate session key:** Use the unified `coc-activity-log` per-org array for both notes and emails. Do not create a separate `coc-emails` store.
- **Using MoJ macros without filter registration:** The `mojTimeline` macro requires MoJ Nunjucks filters. Use CSS classes only with custom HTML markup instead.
- **Modifying certificates.json:** Seed data goes in session initialisation, not static JSON files.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Sub-navigation component | Custom tab HTML | MoJ `moj-sub-navigation` CSS classes | Established pattern in v2 SCSS (lines 283-370), handles responsive and focus states |
| Character-limited textarea | Custom textarea with JS counter | `govukCharacterCount` macro | Handles accessibility, ARIA, and count display |
| Check your answers page | Custom summary HTML | `govukSummaryList` with change links | Standard GDS pattern, handles `visuallyHiddenText` |
| Success banners | Custom alert div | `govukNotificationBanner` with type "success" | Standard pattern, already used throughout v3 |
| Error summary | Custom error display | `govukErrorSummary` + field-level `errorMessage` | GDS accessibility pattern, links to fields |

## Common Pitfalls

### Pitfall 1: MoJ Macro Dependency
**What goes wrong:** Using `mojTimeline` or `mojSubNavigation` macros crashes because MoJ Nunjucks filters are not registered.
**Why it happens:** MoJ Frontend v8 requires `@ministryofjustice/frontend/moj/filters/all.js` to be registered with the Nunjucks environment. The Prototype Kit does not do this automatically.
**How to avoid:** Use MoJ CSS classes only. Build the HTML structure manually following the class naming conventions. The UI spec confirms this approach.
**Warning signs:** `Template render error: filter not found` at runtime.

### Pitfall 2: Session Data Key Conflicts
**What goes wrong:** Email flow form fields clash with other session data keys.
**Why it happens:** Prototype Kit stores all form inputs in flat `req.session.data` using the input `name` attribute as key.
**How to avoid:** Prefix email flow session keys with `coc-email-` (e.g., `coc-email-template`, `coc-email-subject`, `coc-email-body`). Clear all keys after completing the flow.
**Warning signs:** Stale form data appearing on revisit.

### Pitfall 3: Contact-Producer Route Left Active
**What goes wrong:** Both old contact-producer and new email-organisation routes active simultaneously.
**Why it happens:** Forgetting to remove or redirect the old route when adding the replacement.
**How to avoid:** Remove the `contact-producer` GET/POST routes and replace the button href in the detail page template. Keep the `contact-producer.njk` template file temporarily for reference but remove its route registration.
**Warning signs:** Two different contact forms accessible.

### Pitfall 4: Activity Log Seed Overwriting User Entries
**What goes wrong:** Seed data function runs every page load, overwriting user-added notes.
**Why it happens:** Using `||` instead of checking for `undefined` specifically.
**How to avoid:** Use `=== undefined` check (not falsy check) to seed only on first visit. Identical to Phase 20 allocation seeding pattern.
**Warning signs:** Notes disappear after navigating away and returning.

### Pitfall 5: Sub-Nav Active State on Return from Actions
**What goes wrong:** After adding a note or sending email, the detail page loads with Materials (default) active instead of Activity.
**Why it happens:** Redirect URL omits `&section=activity` parameter.
**How to avoid:** All note/email POST redirects must include `&section=activity` in the redirect URL.
**Warning signs:** User has to click Activity tab to see their just-added entry.

### Pitfall 6: Nunjucks Array Building in Templates
**What goes wrong:** Template crashes when trying to use `| filter()` or `| merge()` to build sub-nav items or timeline entries.
**Why it happens:** Nunjucks has no `filter`, `merge`, `concat`, or `slice` filters.
**How to avoid:** Use the `.push()` pattern: `{% set arr = (arr.push(item), arr) %}`. Documented in CLAUDE.md.
**Warning signs:** `Error: filter "filter" not found` at render time.

## Code Examples

### Activity Log Entry Rendering (Extended)
```nunjucks
{# Source: extending existing activity-log.njk pattern #}
{% for entry in activityLog | reverse %}
  <div class="govuk-!-margin-bottom-4">
    <p class="govuk-body-s govuk-!-margin-bottom-1" style="color: #505a5f">
      {{ entry.date }} by {{ entry.user }}
    </p>
    {% if entry.type == 'Note' %}
      {% if entry.noteType == 'Conversation' %}
        {{ govukTag({ text: "Conversation", classes: "govuk-tag--grey" }) }}
      {% elif entry.noteType == 'Query raised' %}
        {{ govukTag({ text: "Query raised", classes: "govuk-tag--purple" }) }}
      {% elif entry.noteType == 'Decision made' %}
        {{ govukTag({ text: "Decision made", classes: "govuk-tag--green" }) }}
      {% elif entry.noteType == 'Reminder sent' %}
        {{ govukTag({ text: "Reminder sent", classes: "govuk-tag--yellow" }) }}
      {% endif %}
    {% elif entry.type == 'Email' %}
      {{ govukTag({ text: "Email sent", classes: "govuk-tag--blue" }) }}
      <p class="govuk-body govuk-!-margin-top-1 govuk-!-margin-bottom-1">Template: {{ entry.emailTemplate }}</p>
      <p class="govuk-body govuk-!-margin-top-1 govuk-!-margin-bottom-1">Subject: {{ entry.subject }}</p>
    {% elif entry.type == 'Contact' %}
      {{ govukTag({ text: "Contact", classes: "govuk-tag--turquoise" }) }}
    {# ... existing types unchanged ... #}
    {% endif %}
    <p class="govuk-body govuk-!-margin-top-1">{{ entry.note }}</p>
  </div>
{% endfor %}
```

### MoJ Sub-Navigation SCSS (Copy from v2)
```scss
// Source: _v2.scss lines 283-370 — copy to _v3.scss
.v3 {
  .moj-sub-navigation {
    margin-top: 0;
    margin-bottom: 0;
  }
  .moj-sub-navigation__list {
    margin: 0;
    padding: 0;
    font-size: 0;
    list-style: none;
    @include govuk-media-query($from: tablet) {
      width: 100%;
      box-shadow: inset 0 -1px 0 $govuk-border-colour;
    }
  }
  // ... remaining styles identical to v2 pattern
}
```

### Add Note Form
```nunjucks
{# Source: GDS patterns — govukRadios + govukCharacterCount #}
<form method="post" action="/{{ version }}/certificates-of-compliance/add-note">
  <input type="hidden" name="orgId" value="{{ orgId }}">
  {{ govukRadios({
    name: "note-type",
    fieldset: {
      legend: { text: "Note type", classes: "govuk-fieldset__legend--m" }
    },
    items: [
      { value: "Conversation", text: "Conversation" },
      { value: "Query raised", text: "Query raised" },
      { value: "Decision made", text: "Decision made" },
      { value: "Reminder sent", text: "Reminder sent" }
    ],
    errorMessage: { text: errors['note-type'] } if errors and errors['note-type']
  }) }}
  {{ govukCharacterCount({
    name: "note-body",
    id: "note-body",
    maxlength: 2000,
    rows: 5,
    label: { text: "Note", classes: "govuk-label--m" },
    hint: { text: "Record what was discussed, decided, or observed." },
    errorMessage: { text: errors['note-body'] } if errors and errors['note-body']
  }) }}
  <div class="govuk-button-group">
    {{ govukButton({ text: "Save note" }) }}
    <a class="govuk-link" href="/{{ version }}/certificates-of-compliance/certificate-details?orgId={{ orgId }}">Cancel</a>
  </div>
</form>
```

### Email Template Content Helper
```javascript
// Source: project pattern — helper function in route file
function getEmailTemplateContent (template, cert, currentUser) {
  var userName = (currentUser && currentUser.name) || 'Regulator'
  var templates = {
    'guidance': {
      subject: 'Your recycling obligation requirements under EPR',
      body: 'Dear ' + cert.orgName + ',\n\nThis email is to provide guidance...\n\nRegards,\n' + userName
    },
    'reminder': {
      subject: 'Reminder: Certificate of compliance deadline',
      body: 'Dear ' + cert.orgName + ',\n\nThis is a reminder...\n\nRegards,\n' + userName
    },
    'query': {
      subject: 'Query regarding your certificate of compliance',
      body: 'Dear ' + cert.orgName + ',\n\nFollowing our review...\n\nRegards,\n' + userName
    },
    'warning': {
      subject: 'Warning: Non-compliance with recycling obligations',
      body: 'Dear ' + cert.orgName + ',\n\nWe are writing to inform you...\n\nRegards,\n' + userName
    }
  }
  return templates[template] || templates['guidance']
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Contact-producer (method radio + free text) | Email templates (select + edit + confirm) | Phase 21 | Replaces Phase 19 contact flow; richer, more structured |
| Long single-scroll detail page | MoJ sub-navigation sections | Phase 21 | Materials, Signer, History, Activity as separate sections |
| Activity log inline on detail page | Activity log as dedicated sub-nav section | Phase 21 | Activity gets equal prominence; always accessible |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Manual testing (prototype — no automated tests) |
| Config file | none |
| Quick run command | `npm run dev` then manual browser testing |
| Full suite command | Manual walkthrough of all flows |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COC-NOTE-01 | Add note with type selection | manual-only | Browser: click Add note, select type, enter text, save | N/A |
| COC-NOTE-02 | Timeline displays notes reverse-chronologically | manual-only | Browser: check Activity section shows entries in order | N/A |
| COC-NOTE-03 | Seed data populates activity log | manual-only | Browser: visit detail page, check Activity section has entries | N/A |
| COC-EMAIL-01 | Email flow template selection | manual-only | Browser: click Email organisation, select template, continue | N/A |
| COC-EMAIL-02 | Email edit with pre-populated content, check step | manual-only | Browser: verify template content loads, edit, check summary | N/A |
| COC-EMAIL-03 | Sent emails appear in activity timeline | manual-only | Browser: send email, check Activity section for Email entry | N/A |
| COC-EMAIL-04 | Success banner after sending email | manual-only | Browser: complete email flow, verify banner on return | N/A |

### Sampling Rate
- **Per task commit:** `npm run dev` + manual browser test of modified flow
- **Per wave merge:** Full walkthrough of all 4 sub-nav sections + both flows
- **Phase gate:** Complete flow walkthrough with all certificate states

### Wave 0 Gaps
None -- prototype project uses manual testing only. No test infrastructure to set up.

## Open Questions

1. **Contact email address for organisations**
   - What we know: UI spec references `{contact email from cert data}` for the email recipient field
   - What's unclear: `certificates.json` does not currently have a contact email field
   - Recommendation: Add a `contactEmail` field to the seed data display, or use a generic placeholder like `{orgName-slug}@example.com`. Since this is a prototype, a static placeholder per org works.

2. **Legacy "Contact" entries in activity log**
   - What we know: Phase 19 created entries with type "Contact" and method "email"/"phone". Phase 21 replaces this flow.
   - What's unclear: Should existing Contact entries still render if present in seed data?
   - Recommendation: Keep the Contact entry rendering in `activity-log.njk` for backwards compatibility. New entries use "Note" (for conversations) and "Email" (for sent emails) types.

## Sources

### Primary (HIGH confidence)
- `app/routes/v3/certificates-of-compliance.js` — existing route patterns, activity log session storage, banner flags
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — current detail page structure to be restructured
- `app/views/v3/includes/certificates-of-compliance/activity-log.njk` — existing timeline rendering
- `app/views/v3/certificates-of-compliance/contact-producer.njk` — flow being replaced
- `app/routes/v2/notes.js` — notes session storage pattern
- `app/data/notes.json` — seed notes data structure reference
- `app/assets/sass/_v2.scss` (lines 283-370) — MoJ sub-navigation SCSS to copy
- `app/assets/sass/_v3.scss` — current v3 styles to extend
- `.planning/phases/21-organisation-notes-and-email/21-UI-SPEC.md` — visual and interaction contract
- `.planning/phases/21-organisation-notes-and-email/21-CONTEXT.md` — user decisions

### Secondary (MEDIUM confidence)
- `app/docs/MOJ_FRONTEND.md` — MoJ component reference, filter registration caveat

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already installed and in use
- Architecture: HIGH — all patterns have direct codebase precedents
- Pitfalls: HIGH — based on observed codebase constraints (Nunjucks limitations, MoJ filter issue, session key patterns)

**Research date:** 2026-03-18
**Valid until:** 2026-04-18 (stable prototype project, no dependency changes expected)
