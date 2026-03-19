---
phase: 21-organisation-notes-and-email
verified: 2026-03-18T12:00:00Z
status: passed
score: 11/11 must-haves verified
re_verification:
  previous_status: gaps_found
  previous_score: 6/11
  gaps_closed:
    - "Regulator can initiate email flow from detail page and choose from 4 templates"
    - "Template selection pre-populates subject and body which regulator can edit"
    - "Check/confirm step shows summary with change links before sending"
    - "Sent email appears as activity log entry with type Email, template name, and subject"
    - "Success banner shows on return to detail page after sending"
  gaps_remaining: []
  regressions: []
---

# Phase 21: Organisation Notes and Email — Verification Report

**Phase Goal:** Regulators can track progress on organisations through notes and send templated emails for guidance, reminders, and queries — building an activity timeline per organisation
**Verified:** 2026-03-18T12:00:00Z
**Status:** passed
**Re-verification:** Yes — after gap closure (plan 21-03 wired the missing email flow routes)

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Certificate detail page shows MoJ sub-navigation with 4 sections: Materials, Signer, History, Activity | VERIFIED | `certificate-details.njk` lines 228–245: `moj-sub-navigation` with 4 items rendered via `{% for item in [...] %}` |
| 2 | Only the active section content renders based on `?section=` query param | VERIFIED | Route sets `var activeSection = req.query.section \|\| 'materials'` (line 431); template uses `{% if activeSection == 'materials' %}...{% elif %}` |
| 3 | Action buttons (Email organisation, Add note) sit above the sub-nav and are always visible | VERIFIED | All 4 `cert.reviewStatus` branches in `certificate-details.njk` include both Email organisation and Add note buttons with correct hrefs |
| 4 | Regulator can add a note with type and body text | VERIFIED | `add-note.njk` has govukRadios (4 types), govukCharacterCount (2000 chars), error summary. GET/POST handlers at lines 855/872 with validation and activity log push |
| 5 | Notes appear in Activity section timeline in reverse chronological order with type tag, date, author, content | VERIFIED | `activity-log.njk` iterates `activityLog \| reverse`, renders Note entries with type-specific `govukTag`, date and user metadata, note body |
| 6 | Seed note data makes the prototype look realistic on first visit | VERIFIED | `buildSeedActivityLog()` seeds 5 orgs; detail route guard uses `=== undefined` check to avoid overwriting existing data |
| 7 | Regulator can initiate email flow from detail page and choose from 4 templates | VERIFIED | GET handler at line 924 and POST handler at line 941 registered under `emailPath`. Template selection renders `email-organisation.njk` with validation (`Select an email template` on empty submit) |
| 8 | Template selection pre-populates subject and body which regulator can edit | VERIFIED | POST emailPath calls `getEmailTemplateContent(template, cert, currentUser)` (line 960), stores result in `coc-email-subject` / `coc-email-body`, redirects to email-edit. GET emailEditPath (line 974) passes `emailSubject` and `emailBody` to template |
| 9 | Check/confirm step shows summary with change links before sending | VERIFIED | GET emailCheckPath (line 1046) passes all email fields to `email-check.njk`; `email-check.njk` has govukSummaryList with 4 rows (To, Template, Subject, Message) and change links |
| 10 | Sent email appears as activity log entry with type Email, template name, and subject | VERIFIED | POST emailCheckPath (line 1076) pushes `{ type: 'Email', emailTemplate, subject, note }` to `coc-activity-log[orgId]`; `activity-log.njk` lines 18–21 handle `entry.type == 'Email'` |
| 11 | Success banner shows on return to detail page after sending | VERIFIED | Line 1105: sets `coc-just-emailed = orgId`. Detail page GET (lines 645–646): `var showEmailBanner = req.session.data['coc-just-emailed'] === orgId; if (showEmailBanner) delete req.session.data['coc-just-emailed']`. Line 668: `showEmailBanner: showEmailBanner` passed to template render |

**Score:** 11/11 truths verified

---

## Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | MoJ sub-nav restructured detail page | VERIFIED | Contains `moj-sub-navigation`, conditional section rendering, all button groups updated |
| `app/views/v3/certificates-of-compliance/add-note.njk` | Single-page add note form | VERIFIED | govukRadios with 4 types, govukCharacterCount maxlength 2000, govukErrorSummary |
| `app/views/v3/includes/certificates-of-compliance/activity-log.njk` | Extended activity log with Note and Email entry types | VERIFIED | Handles Note (4 subtypes with tags), Email (blue tag + template + subject), Contact/Queried/Cancelled/Approved |
| `app/views/v3/includes/certificates-of-compliance/detail-materials.njk` | Extracted material obligations section | VERIFIED | Contains govukTable for material rows |
| `app/views/v3/includes/certificates-of-compliance/detail-signer.njk` | Extracted certificate signer section | VERIFIED | References `cert.signer`, `personResult`, validation display |
| `app/views/v3/includes/certificates-of-compliance/detail-history.njk` | Extracted compliance history section | VERIFIED | References `cert` history data |
| `app/assets/sass/_v3.scss` | MoJ sub-navigation styles for v3 | VERIFIED | Lines 227–339: full `.moj-sub-navigation` block with `&--current` modifier |
| `app/views/v3/certificates-of-compliance/email-organisation.njk` | Step 1: template selection page | VERIFIED | 79 lines; govukRadios with 4 templates, govukErrorSummary; GET/POST route handlers registered |
| `app/views/v3/certificates-of-compliance/email-edit.njk` | Step 2: edit email content page | VERIFIED | govukInput for subject, govukCharacterCount for body; GET/POST route handlers registered; pre-populated values passed from session |
| `app/views/v3/certificates-of-compliance/email-check.njk` | Step 3: check your email page | VERIFIED | govukSummaryList with 4 rows (To, Template, Subject, Message) + change links; GET/POST route handlers registered |
| `app/routes/v3/certificates-of-compliance.js` | Email flow route handlers and showEmailBanner logic | VERIFIED | 6 handlers registered (lines 924, 941, 974, 1003, 1046, 1076); `showEmailBanner` set at line 645 and passed to render at line 668; contact-producer routes commented out at lines 1122–1151 with DEPRECATED notice |

---

## Key Link Verification

### Plan 01 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `certificate-details.njk` | `activity-log.njk` | `include when section == activity` | VERIFIED | `{% elif activeSection == 'activity' %}{% include version + "/includes/certificates-of-compliance/activity-log.njk" %}` |
| `certificates-of-compliance.js` | `coc-activity-log session` | POST /add-note appends to activity log | VERIFIED | Lines 897–907: `var log = req.session.data['coc-activity-log'] || {}; log[orgId].push({...type: 'Note'...})` |
| `certificates-of-compliance.js` | `certificate-details template` | section query param passed as activeSection | VERIFIED | `var activeSection = req.query.section \|\| 'materials'`; passed in render at line 673 |

### Plan 02 Key Links

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `email-organisation POST handler` | `email-edit GET handler` | session stores template choice via coc-email-template, redirects to email-edit | VERIFIED | Line 960: `getEmailTemplateContent` called; lines 962–965: session keys set; line 967: redirect to email-edit |
| `email-check POST handler` | `coc-activity-log session` | pushes Email entry to activity log array | VERIFIED | Lines 1092–1103: `log[orgId].push({ type: 'Email', emailTemplate, subject, note })`; session updated |
| `detail page GET handler` | `certificate-details.njk showEmailBanner` | reads coc-just-emailed from session, passes showEmailBanner to template | VERIFIED | Lines 645–646: sets and clears `showEmailBanner`; line 668: `showEmailBanner: showEmailBanner` in render call |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| COC-NOTE-01 | 21-01 | Regulator can add a note with subject, body, and note type | SATISFIED | add-note.njk + GET/POST route handlers at lines 855/872 with validation |
| COC-NOTE-02 | 21-01 | Notes display as timeline, reverse chronological, date/author/type/content | SATISFIED | activity-log.njk with `activityLog \| reverse`, govukTag per type |
| COC-NOTE-03 | 21-01 | Seed notes data for realistic first-visit experience | SATISFIED | `buildSeedActivityLog()` seeds 5 orgs; `=== undefined` guard prevents overwrite |
| COC-EMAIL-01 | 21-02 | Regulator initiates email flow, selects from 4 templates | SATISFIED | GET/POST emailPath handlers registered at lines 924/941; validation `Select an email template` |
| COC-EMAIL-02 | 21-02 | Pre-populated template content with edit + check/confirm step | SATISFIED | `getEmailTemplateContent` called on POST step 1; GET emailEditPath passes subject/body from session; GET emailCheckPath renders summary |
| COC-EMAIL-03 | 21-02 | Sent emails recorded as activity entries | SATISFIED | POST emailCheckPath pushes `{ type: 'Email' }` entry to `coc-activity-log[orgId]` |
| COC-EMAIL-04 | 21-02 | Success banner after sending | SATISFIED | `coc-just-emailed` set on POST step 3; detail GET reads and clears it; `showEmailBanner` passed to template |

---

## Anti-Patterns Found

None — all previously identified blockers have been resolved:

- `getEmailTemplateContent` helper is now called at line 960 (was previously defined but unreachable)
- `showEmailBanner` is now set and passed to the template render call
- Contact-producer routes are commented out with a DEPRECATED notice at lines 1118–1151

---

## Human Verification Required

None — all items can be verified programmatically.

---

## Gaps Summary

All gaps from the initial verification (2026-03-18T09:00:00Z) have been closed by plan 21-03:

1. **Email route handlers** — All 6 GET/POST handlers for email-organisation, email-edit, and email-check are now registered and wired correctly inside `registerCocRoutes()`.
2. **showEmailBanner logic** — The detail page GET handler now reads `coc-just-emailed` from session, sets `showEmailBanner`, clears the flag, and passes it to the template render call.
3. **Contact-producer deprecation** — Both GET and POST contactPath handlers are commented out with a DEPRECATED notice referencing Phase 21.

The phase goal is fully achieved: regulators can track progress through notes (COC-NOTE-01 through COC-NOTE-03) and send templated emails via a 3-step flow (COC-EMAIL-01 through COC-EMAIL-04), with both features recorded in the organisation activity timeline.

---

_Verified: 2026-03-18T12:00:00Z_
_Verifier: Claude (gsd-verifier)_
