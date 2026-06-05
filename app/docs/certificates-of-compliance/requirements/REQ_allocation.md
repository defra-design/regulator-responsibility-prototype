# Allocation — CSOC requirements

> Status: Updated · Prototype version: v3 · Originally captured: 2026-06-03 · Last updated: 2026-06-05
> Purpose: Hand the allocation prototype design over to business analysts and engineers to scope and build.

## Contents

- [Overview](#overview)
- [Scope and decisions](#scope-and-decisions)
- [Personas](#personas)
- [Functional requirements](#functional-requirements)
- [Journeys](#journeys)
- [Submission statuses and tab membership](#submission-statuses-and-tab-membership)
- [Entry and exit points](#entry-and-exit-points)
- [Validation rules](#validation-rules)
- [Conditional logic and branching](#conditional-logic-and-branching)
- [Role differences](#role-differences)
- [States and empty states](#states-and-empty-states)
- [Content inventory](#content-inventory)
- [Feedback and messages](#feedback-and-messages)
- [Cancel email](#cancel-email)
- [Accessibility notes](#accessibility-notes)
- [Design coverage](#design-coverage)
- [Open questions](#open-questions)
- [Prototype links](#prototype-links)



## Overview

This feature covers the allocation of certificates and statements of compliance (CSOC) for the 2026 relevant year. Two regulator personas — a team lead and a caseworker — share a single allocation and review-status store. Both see the same list of submissions and the same allocation state in real time.

The list is split by producer type (direct producers / compliance schemes) and filtered by review status using tabs. Both personas can search, sort, and open individual cases. Only the team lead can distribute, assign work and track the progress of submissions.



## Scope and decisions

### Out of scope

| Area | Decision |
|------|----------|
| Role-based access control (RBAC) | Not built. Persona is set by session flag on first visit to each journey URL. No server-side permission checks on direct URL access. |
| Auto-email triggers | The cancellation email preview is shown as a design artefact. The prototype does not actually send emails. |
| Cancelled tab | Cancelled certificates fall out of all three status tabs by filter logic. They are only reachable via search or the "Assigned to me" tab. No dedicated Cancelled tab exists. See open questions. |
| Capacity limits | No cap on cases per caseworker. The team lead uses workload counts as a judgement guide, not a system-enforced limit. |
| Multi-team / multi-regulator | The prototype is scoped to the EA compliance-schemes team. NRW, SEPA, NIEA are not represented in the allocation model. |
| The `assign.njk` page | An earlier bulk-assign page at `/allocation/assign`. Kept for reference but the pattern is broken — do not copy it. The current live assign flow is the team-lead multi-select picker at `/allocation/team-lead/assign-to-caseworker`. |

### Design decisions

| Decision | Notes |
|----------|-------|
| Caseworker cannot unassign their own cases | Only a team lead can unassign. A caseworker who needs to hand back a case must ask their team lead. |
| Unassign requires a reason | The team lead must give a reason before the unassign is applied. Reasons are recorded on the case timeline but are only visible to team leads — caseworkers never see why a case was unassigned. |
| Team lead does not accept or cancel | The team lead detail page has no Accept/Cancel buttons. The prototype routes the team lead to the caseworker view to act on a case. |
| Prototype seeds 10 cases on first visit | `seedAllocationsIfEmpty` assigns 10 Pending cases to the EA caseworker persona (cs-cw-01) and 50 across the other 9 caseworkers on first visit, so both personas start in a realistic state. Runs once per session; does not overwrite after a Distribute or Assign action. |
| "Cancel" and "reject" | These are the same action in the prototype. Terminology is still to be confirmed with stakeholders — see open questions. |
| Producer-type sub-navigation | Direct producers and compliance schemes are shown in separate streams, selected by a sub-nav above the tabs. Counts in each tab reflect the current producer-type view only. |



## Personas

| Persona | Organisation | Role |
|---|---|---|
| Team lead  | Environment Agency | Oversees the queue. Distributes, assigns, and unassigns cases. Adds case notes. Does not review. |
| Caseworker | Environment Agency | Claims and reviews cases. Accepts or cancels submissions. Adds case notes. Cannot distribute or unassign. |

**Prototype identities**

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| Team lead | `cs-tl-01` | Rachel Adams |
| Caseworker | `cs-cw-01` | Sarah Sheridan |

Persona is applied automatically on first GET of any journey URL. Switching persona requires navigating to the other journey's entry URL.



## Functional requirements

High-level requirements grouped by who can do what. IDs are stable so they can be referenced.

### Shared (SH)

| ID | Requirement | Description |
|---|---|---|
| SH-1 | Add a case note | Add a shared note to a case, visible to the whole team. |
| SH-2 | Self-assign cases | Claim one or more unallocated cases from the Pending tab. |

### Team lead only (TL)

| ID | Requirement | Description |
|---|---|---|
| TL-1 | See allocation and review progress | View counts by status, plus submissions to action and total allocated. |
| TL-2 | Bulk assign submissions to caseworkers | Split the unallocated pending pool across caseworkers, then review and confirm. |
| TL-3 | Assign selected cases to a caseworker | Multi-select cases and assign them to one caseworker. |
| TL-4 | Unassign selected cases from a caseworker | Return selected cases to the unallocated pool, giving a reason. |
| TL-5 | Reassign a single case | From the case detail page, move a case from one caseworker to another. |

### Caseworker only (CW)

| ID | Requirement | Description |
|---|---|---|
| CW-1 | Accept a certificate / statement | Confirm the submission is accepted; record the outcome on the case. |
| CW-2 | Cancel a certificate / statement | Select a reason, review the check page, preview the email, confirm cancellation. |



## Journeys

### Team lead

1. Arrives at the Pending tab (direct producers, default). Reads the progress stats.
2. Switches between direct producers / compliance schemes and status tabs as needed.
3. Distributes work: clicks "Distribute", sets counts per caseworker, reviews the proposed split, confirms.
4. Or assigns selected cases: selects rows, clicks "Assign to caseworker", picks a caseworker, confirms.
5. Or unassigns selected cases: selects rows, clicks "Unassign cases", gives a reason, confirms.
6. Opens a case to add a note or to reassign it to a different caseworker.

### Caseworker

1. Arrives on the "Assigned to me" tab — their current cases.
2. Switches to the Pending tab to find unallocated work; selects one or more rows and claims them with "Assign to me".
3. Opens a case to review it: reads the obligation/compliance status, material breakdown, Regulation 43 (if applicable), previous years.
4. Accepts the certificate/statement, or cancels it (selects a reason, reviews the check page, previews the email if needed, confirms).
5. Adds case notes at any point from the detail page.



## Submission statuses and tab membership

The list page has four tabs. Which tab a certificate appears in depends on its `submissionStatus` and `reviewStatus`.

| Tab | Membership rule | Default sort |
|-----|----------------|--------------|
| Assigned to me | All certs where `allocatedTo === currentUser.id`, at any status | Status: Pending → Not submitted → Accepted → Cancelled. Within Pending: oldest submission date first. |
| Pending | `submissionStatus` not "Not submitted" or "Late", AND `reviewStatus === 'Pending'` | Unallocated first (oldest date), then allocated (by assignee name, then date). |
| Accepted | `reviewStatus === 'Accepted'` | Oldest submission date first. |
| Not submitted | `submissionStatus === 'Not submitted'` or `'Late'` | Percentage met, low to high. |

**Cancelled certificates** do not appear in any of the above tabs (the Pending/Accepted/Not submitted filters exclude them by definition). They surface only through search or the "Assigned to me" tab (if still allocated to that caseworker). There is no dedicated Cancelled tab. See open questions.

**Compliance-scheme vs direct-producer column differences**

The list table renders different status columns depending on producer type.

| Producer type | Tab: Pending, Accepted, Assigned to me | Tab: Not submitted |
|--------------|----------------------------------------|--------------------|
| Direct producer | Recycling obligations (tag) + Percentage met | Recycling obligations (tag) + Percentage met |
| Compliance scheme | Regulation 43 (tag) + Recycling obligations (tag) | No Reg 43 or Recycling obligations column |



## Entry and exit points

### List pages

| Journey | Entry | Preconditions | Exit / done state |
|---------|-------|--------------|-------------------|
| Team lead list | GET `/allocation/team-lead/certificates` | None — persona is auto-applied on entry | User navigates to a sub-journey or opens a detail page |
| Caseworker list | GET `/allocation/caseworker/certificates` | None — persona is auto-applied on entry | User navigates to a sub-journey or opens a detail page |

### Detail pages

| Journey | Entry | Preconditions | Exit / done state |
|---------|-------|--------------|-------------------|
| Team lead detail | GET `/allocation/team-lead/certificate-details?orgId=X` | `orgId` must match a cert in the data. If not found: redirects to the team lead list. | User navigates back or opens a sub-journey |
| Caseworker detail | GET `/allocation/caseworker/certificate-details?orgId=X` | `orgId` must match a cert in the data. If not found: redirects to the caseworker list. | User navigates back or triggers Accept/Cancel |

### Allocation actions (team lead)

| Action | Entry | Preconditions | Exit / done state |
|--------|-------|--------------|-------------------|
| Bulk distribute (step 1 — settings) | Link "Bulk assign" from the allocation panel | None (but if no caseworkers exist, a "No caseworkers available" message renders instead of the form) | Submitting the form goes to step 2 (distribute-review) |
| Bulk distribute (step 2 — review) | POST from settings page | Proposed allocation must be in session. If not, redirects to the settings page. | Confirming writes allocations to session and redirects to the team lead list with a success banner |
| Assign to caseworker (multi-select) | POST from list form (checkboxes selected, "Assign to caseworker" button) | At least one case selected; none already assigned. If validation fails: error summary on list, no redirect to picker. If valid: pending assignment stored in session, redirect to the picker GET. | Confirming the picker writes allocations and redirects to the list with a success banner. Cancelling returns to the list. |
| Unassign cases | POST from list form ("Unassign cases" button) | At least one case selected; at least one currently assigned. If none are assigned: error on list. | Reason screen submitted → allocations removed, unassign event recorded on each timeline, redirect to list with success banner |
| Reassign (single case) | Link "Re-assign" on team lead detail page | `orgId` must be in session context | Confirming a new caseworker redirects to the detail page with a success banner. Cancelling returns to the detail page. |
| Self-assign (team lead) | POST "Assign to me" button from list or "Assign self" GET from detail page | Cases must be unallocated. Already-assigned cases: error summary on list. | Redirect to list (from list) or detail page (from detail) with success banner |

### Allocation actions (caseworker)

| Action | Entry | Preconditions | Exit / done state |
|--------|-------|--------------|-------------------|
| Self-assign (list) | POST "Assign to me" from Pending tab | Cases must be unallocated. Already-assigned: error summary on list. | Redirect to Pending tab with success banner |
| Self-assign (detail) | GET `/allocation/caseworker/assign-self?orgId=X` (link in summary list) | Case must be unallocated | Redirects to caseworker detail page with success banner |
| Accept | GET + POST `/allocation/caseworker/accept-certificate?orgId=X` | Cert must exist. Accept/Cancel buttons only render when `isMine === true` and `reviewStatus === 'Pending'`. | Yes → redirect to detail page with "Certificate accepted" banner. No → redirect back to detail page. Cert not found → redirect to list. |
| Cancel (step 1 — reason) | GET + POST `/allocation/caseworker/cancel-certificate?orgId=X` | Cert must exist. | Valid reason → reason stored in session, redirect to check page. Invalid → error re-render. |
| Cancel (step 2 — check) | GET `/allocation/caseworker/cancel-certificate-check?orgId=X` | Cert must exist; reason must be in session (falls back to `'incorrect-signer'` if missing). | Confirm → cancel applied, redirect to detail page with "Certificate cancelled" banner. |
| Email preview | GET `/allocation/caseworker/cancel-certificate-email-preview?orgId=X` | Cert must exist | Read-only standalone page. Returns to check page via browser back. |



## Validation rules

All errors use `govukErrorSummary` at the top of the page and an inline `errorMessage` on the relevant field. All are hard stops — no soft warnings.

### Accept journey

| Trigger | Error summary | Inline message |
|---------|--------------|----------------|
| No radio selected on accept page | "There is a problem" (summary heading) + "Select yes or no" | "Select yes or no" on the radio group |

### Cancel journey

| Trigger | Error summary | Inline message |
|---------|--------------|----------------|
| No reason radio selected on cancel page | "There is a problem" + "Select why you are cancelling this certificate" | "Select why you are cancelling this certificate" on the radio group |

### Assign to caseworker (multi-select picker)

| Trigger | Error summary | Inline message |
|---------|--------------|----------------|
| No caseworker radio selected | "There is a problem" + "Select a caseworker" | "Select a caseworker" on the radio group |

### Unassign reason

| Trigger | Error summary | Inline message |
|---------|--------------|----------------|
| No reason selected | "There is a problem" + "Select a reason for unassigning" | "Select a reason for unassigning" on the radio group |
| "Other" selected but no text entered | "There is a problem" + "Give a reason for unassigning" | "Give a reason for unassigning" on the character count field |

### List page bulk actions (error summary on list, no redirect to sub-page)

| Trigger | Error shown |
|---------|------------|
| "Assign to caseworker" clicked with nothing selected | "Select a submission to assign to a caseworker" |
| "Unassign cases" clicked with nothing selected | "Select a submission to unassign" |
| "Assign to me" (team lead) clicked with nothing selected | "Select a submission to assign to you" |
| "Assign to caseworker" clicked and selected cases already assigned | "This case is already assigned. Unassign it first." (1 case) / "These cases are already assigned. Unassign them first." (multiple) |
| "Unassign cases" clicked and selected cases already unallocated | "This case is already unassigned." (1) / "These cases are already unassigned." (multiple) |
| "Assign to me" (team lead or caseworker) clicked and cases already assigned to someone else | "You must unassign a case before you can assign it to yourself." |
| "Assign to me" (team lead) clicked and cases already assigned to the team lead themselves | "This case is already assigned to you." (1) / "These cases are already assigned to you." (multiple) |

### Reassign (single case)

| Trigger | Error summary | Inline message |
|---------|--------------|----------------|
| No caseworker selected | "There is a problem" + "Select a caseworker" | "Select a caseworker" on the radio group |



## Conditional logic and branching

### Detail page — action buttons

The Accept and Cancel buttons on the caseworker detail page are conditional on all three:
- `isMonitoring` is false (cert is submitted, not "Not submitted" or "Late")
- `cert.reviewStatus === 'Pending'` (cert has not already been accepted or cancelled)
- `isMine === true` (the case is assigned to the current caseworker)

When `reviewStatus === 'Accepted'`, a Cancel button is shown only if `deadlinePassed` is false.

When `reviewStatus === 'Cancelled'`, no action buttons are shown.

The team lead detail page never shows Accept or Cancel.

### Detail page — isMonitoring branch

When `submissionStatus === 'Not submitted'` or `'Late'` (`isMonitoring === true`):
- Inset text reads: "This [certificate/statement] is not submitted so the information will update if changed by the [producer/compliance scheme]."
- Declaration section is hidden.
- Accept/Cancel buttons are hidden.
- Status summary list shows a "Not submitted" tag row (grey) instead of "Submitted on" date.

When `isMonitoring === false`:
- Inset text reads: "The information on this [certificate/statement] was correct at the time of submission."
- Declaration section renders.
- Accept/Cancel are available (subject to status and assignment rules above).

### Detail page — compliance scheme vs direct producer

Compliance scheme certs additionally render:
- A Regulation 43 tag row in the status summary list
- A "Regulation 43" section in the page body
- A "Recycling obligations" tag row labelled separately from the obligation status

These sections are not rendered for direct producers.

### List page — column switching by producer type

See [Submission statuses and tab membership](#submission-statuses-and-tab-membership).

### Activity timeline — unassign reason visibility

When an unassign event is displayed in the activity timeline:
- Team leads see: "Unassigned" + "Reason: [reason text]"
- Caseworkers see: "Unassigned" only — the reason is not shown

This is a hard rule in the template (`activity.njk`): `{% if item.reason and (item.event != 'unassigned' or isTeamLead) %}`.

### Accept journey — yes/no branch

- Yes → certificate status set to Accepted, redirect to detail page with success banner
- No → redirect back to detail page with no change

### Cancel journey — reason to email content

Each cancel reason key maps to a distinct label, email note paragraph, and call-to-action paragraph. See [Cancel email](#cancel-email).

### Distribute-review — zero count state

If every caseworker count is set to 0 on the settings page, the review page shows a "Nothing to assign yet" state with a link back to the settings step, and the "Confirm bulk assignment" button is not rendered.

### Tab default on arrival

- Caseworker: default tab is "Assigned to me" (`activeTab` defaults to `'mine'`)
- Team lead: default tab is "Pending" (`activeTab` defaults to `'pending'`)

### Selectable rows — by persona and tab

| Persona | Tab | Which rows can be checked |
|---------|-----|--------------------------|
| Team lead | Any | All rows (`selectableWhen = 'all'`). Select-all checkbox in the header. |
| Caseworker | Pending | Unallocated rows only (`selectableWhen = 'unallocated'`). Allocated rows show no checkbox. |
| Caseworker | Assigned to me | No checkboxes (caseworker cannot unassign). |
| Caseworker | Accepted, Not submitted | No action button, no checkboxes. |



## Role differences

The same page template is shared where possible. The differences by role are below.

### List page

| Element | Team lead | Caseworker |
|---------|-----------|------------|
| Default tab on arrival | Pending | Assigned to me |
| Allocation panel (progress + allocation table) | Shown | Hidden |
| Caseworker workload breakdown (details component) | Shown | Hidden |
| "Distribute submissions" / "Bulk assign" links | Shown (panel) | Hidden |
| "Assign to caseworker" button | Shown (Pending tab) | Hidden |
| "Unassign cases" button | Shown (Pending tab) | Hidden |
| "Assign to me" button | Shown (Pending tab, unallocated rows) | Shown (Pending tab, unallocated rows only) |
| Select-all checkbox in table header | Shown | Hidden |
| Selectable rows | All rows on all tabs | Unallocated rows on Pending tab only |

### Detail page

| Element | Team lead | Caseworker |
|---------|-----------|------------|
| Accept / Cancel buttons | Never shown | Shown when `isMine` and `reviewStatus === 'Pending'` |
| Reassign link in summary list | Shown | Hidden |
| Self-assign "Assign to me" action | Shown when case is unallocated | Shown when case is unallocated |
| Unassign reasons in activity timeline | Shown | Hidden |

### Session / state

Both personas write to the same session keys (`v2-allocations` for assignments, `mvp-coc-status-overrides` for accept/cancel review status). An action taken from either persona's journey is immediately visible to the other.



## States and empty states

### Tab empty states

| Tab | Empty state message |
|-----|-------------------|
| Assigned to me | "You have no cases assigned to you. Claim work from the Pending tab." |
| Pending | "No pending submissions." |
| Accepted | "No accepted submissions." |
| Not submitted | "All submitted." |

### Activity timeline empty state

> "No activity yet. Add a note to record decisions, follow-ups or context for the next person reviewing this case."

### Distribute-review zero-count state

Shown when the review table has no rows (all counts are 0):

> **Nothing to assign yet**
>
> You haven't set a case count for any caseworker. Go back and choose how many cases each person should review.

Link: "Back to set case counts" → distribute-settings page.

### Distribute-settings no-caseworkers state

Shown when the team member list is empty:

> **No caseworkers available**
>
> You need at least one caseworker on your team before you can bulk assign submissions. Add a caseworker, or contact your service administrator.

### Other interaction states

| Interaction | State |
|------------|-------|
| Distribute-settings remaining-count counter | Updates live as counts are entered. `aria-live="polite"` on the counter paragraph. Reads: "[N] of [total] submissions remaining to assign". |
| "Assign to caseworker" picker when session has expired or no pending assignment | Redirects to the team lead list. |
| Unassign-reason page when session has expired | Redirects to the team lead list. |
| Certificate detail page — cert not found | Redirects to the relevant persona's list page. |



## Content inventory

### Page headings and captions

| Page | Caption | Heading |
|------|---------|---------|
| List (both personas) | 2026 relevant year | Certificates and statements of compliance |
| Certificate detail | [year] certificate/statement of compliance | [org name] |
| Accept | — | Are you sure you want to accept this [certificate/statement] for [org name]? |
| Cancel (reason) | — | Why are you cancelling [org name]'s [certificate/statement] |
| Cancel (check) | — | Confirm and send cancellation email |
| Unassign reason | — | Why are you unassigning this case? / Why are you unassigning these [N] cases? |
| Distribute settings | [Pending submissions / Submissions not yet submitted] | How many submissions should each team member review? |
| Distribute review | — | Review bulk assignment |
| Assign to caseworker picker | — | [not yet written — heading not currently present on the page] |
| Reassign case | — | [not yet written] |

### Cancel reason radio labels and hint text

| Value | Label | Hint |
|-------|-------|------|
| `incorrect-signer` | Not signed by correct person | Name entered is not an approved or delegated person |
| `obligations-changed` | Recycling obligations changed | For example, the producer resubmitted packaging data |
| `submitted-early` | Producer can meet recycling obligations | Certificate submitted as not met with time to buy PRNs |
| `producer-request` | Producer requested to cancel | For example, to update information and resubmit |

### Unassign reason radio labels

Pre-defined options (values used verbatim as the stored reason):

1. The caseworker is on leave or away from work
2. The caseworker's workload is at capacity
3. The case was assigned to the wrong caseworker
4. Other — reveals a character-count text field (max 200 characters) labelled "Give a reason"

Hint text on the radios: "Only team leads can see this reason. Caseworkers will not see it."

Button label: "Unassign case" (1 case) / "Unassign cases" (multiple).

### Success banners (list page)

All use `govukNotificationBanner` with `type: "success"`.

| Trigger | Banner text |
|---------|------------|
| Bulk distribute confirmed | "[N] submissions bulk assigned to caseworkers." |
| Assign to caseworker confirmed | "[N] submission[s] assigned to [caseworker name]." |
| Team lead self-assign | "[N] case[s] assigned to you." + link "View submissions assigned to you" |
| Caseworker self-assign | "[N] case[s] assigned to you." + link "View submissions assigned to you" |
| Unassign confirmed | "[N] case[s] now unassigned." |

### Success banners (detail page)

| Trigger | Title | Body |
|---------|-------|------|
| Self-assign from detail page | Case assigned | "This case is now assigned to you." |
| Certificate accepted | Certificate accepted | "[Certificate/Statement] has been accepted." |
| Certificate cancelled | Certificate cancelled | "[Certificate/Statement] has been cancelled and an email sent to the [producer/compliance scheme]." |
| Case reassigned (team lead detail) | Case re-assigned | "This case is now assigned to **[caseworker name]**." |

Note: the "Certificate cancelled" banner uses `classes: "v3-notification-banner--grey"` (grey, not green).

### Activity timeline event labels

| Event type | Display text |
|-----------|-------------|
| `submitted` | [Certificate/Statement] of compliance submitted |
| `assigned` | Assigned to [name] |
| `unassigned` | Unassigned (team lead additionally sees: "Reason: [reason]") |
| `accepted` | Accepted [certificate/statement] |
| `cancelled` | Cancelled [certificate/statement] |
| Case note | Case note added by [author name] |

### Terminology

| Term | Definition | Notes |
|------|-----------|-------|
| Distribute | The team lead bulk-assigns the entire unallocated pool to caseworkers by setting a count per person. Two-step: settings → review → confirm. | Distinct from "Assign", which is multi-select. |
| Assign (multi-select) | Team lead selects specific cases and assigns them to one named caseworker. | Distinct from "Distribute" (full-pool bulk) and "Self-assign". |
| Self-assign / Assign to me | A user (caseworker or team lead) claims one or more unallocated cases for themselves directly, without going through a picker. | Used by both personas. |
| Unassign | Team lead returns one or more cases to the unallocated pool. A reason is required. Caseworkers cannot unassign. | |
| Reassign | Team lead moves a single case from one caseworker to another, from the case detail page. | |
| Pending | A submitted certificate/statement not yet accepted or cancelled, awaiting review. | Also the name of the list tab. |
| Not submitted | A producer/scheme has not yet submitted their certificate/statement. The regulator may still assign a caseworker to monitor. | Also the name of the list tab. |
| Monitoring | Internal term for the not-submitted/late state on a detail page (`isMonitoring`). Not shown to users. | |
| Cancel / Reject | The same action in the prototype. Terminology TBC — see open questions. | |
| Certificate | Used for direct producers. | |
| Statement | Used for compliance schemes. Full term: "statement of compliance". | |
| CSOC | Certificates and statements of compliance (collective abbreviation). | Used internally, not in user-facing copy. |

### Date and number formats

| Data type | Format | Example |
|-----------|--------|---------|
| Dates | `displayDate` filter — day month year, no leading zero | 4 June 2026 |
| Times | 12-hour clock, lowercase am/pm, no leading zero, on-the-hour drops the minutes | 9am, 2:30pm |
| Large numbers | `numComma` filter — thousands separator | 1,234 |
| Percentage met | Whole number, "%" suffix | 87% |



## Feedback and messages

### On-screen feedback summary

Every action that changes state shows feedback. No action is "silent".

| Action | Feedback |
|--------|---------|
| Bulk distribute | Success banner on team lead list page |
| Assign to caseworker | Success banner on team lead list page |
| Team lead self-assign | Success banner on list page + link to "Assigned to me" tab |
| Unassign | Success banner on team lead list page |
| Caseworker self-assign (from list) | Success banner on caseworker list page + link to "Assigned to me" tab |
| Caseworker self-assign (from detail) | "Case assigned" success banner on caseworker detail page |
| Reassign (team lead detail) | "Case re-assigned" success banner on team lead detail page |
| Accept | "Certificate/Statement accepted" success banner on caseworker detail page |
| Cancel | "Certificate/Statement cancelled" grey banner on caseworker detail page |
| Any allocation action with nothing selected | Error summary on the list page, no navigation away |
| Any allocation action with wrong case state | Error summary on the list page (see [Validation rules](#validation-rules)) |
| Accept with no radio selected | Error summary + inline error on accept page |
| Cancel with no reason selected | Error summary + inline error on cancel page |
| Assign to caseworker with no caseworker selected | Error summary + inline error on picker page |
| Unassign with no reason / no "Other" text | Error summary + inline error on reason page |

### Allocation state updates

After any successful allocation action, the list page re-renders with updated tab counts and "Assigned to" column values. The allocation panel stats (if team lead) also refresh.

After an Accept or Cancel, the detail page re-renders with the updated review status tag and audit trail (reviewed by, date, reason).



## Cancel email

Cancelling a certificate sends an email to the producer. The prototype shows a read-only preview at step 2 of the cancel journey.

### Email metadata

| Field | Value |
|-------|-------|
| From | Extended Producer Responsibility for Packaging (pEPR) &lt;noreply@notifications.service.gov.uk&gt; |
| To | `cert.signer.email` if set; otherwise `cert.contact.email` |
| Subject | You need to resubmit your certificate of compliance |

### Email body structure

```
Dear [cert.signer.name]

[reasonNote paragraph]

What you need to do
[reasonNote2 paragraph]

Need help?
Contact packagingproducers@environment-agency.gov.uk.
```

### Cancel reason email content

Each reason maps to a `note` (first body paragraph) and a `note2` (what to do next).

**incorrect-signer — Not signed by correct person**
- Note: "The name you typed into the certificate of compliance declaration does not match the name on your account."
- Note 2: "Resubmit your certificate of compliance before 31 January 2027 making sure that the name you type into the declaration exactly matches: [cert.signer.name]"

**obligations-changed — Recycling obligations changed**
- Note: "Your recycling obligations have changed since you submitted your certificate of compliance."
- Note 2: "Meet your new recyling obligations and resubmit your certificate of compliance before 31 January 2027."

**submitted-early — Producer can meet recycling obligations**
- Note: "You have time to buy enough packaging recycling notes (PRNs) or packaging export recycling notes (PERNs) to meet your recycling obligations."
- Note 2: "Buy enough PRNs or PERNs to meet the recycling obligations detailed in the report packaging data service and resubmit your certificate of compliance before 31 January 2027."

**producer-request — Producer requested to cancel**
- Note: "You have asked us to cancel your certificate of compliance."
- Note 2: "Resubmit your certificate of compliance before 31 January 2027."

### Inset text on check page

> "When you confirm and send, we'll cancel the [certificate/statement] and email the person who submitted it from the report packaging data service."

### Email recipient gap

The prototype reads `cert.signer.email` then falls back to `cert.contact.email`. If both are absent, no address is shown and the email would not send. This edge case is not currently handled in the prototype — see open questions.



## Accessibility notes

These are annotations on known dynamic behaviour, not a full audit.

| Element | Behaviour |
|---------|----------|
| Error summary | Receives focus on page load when errors are present (GOV.UK Frontend default behaviour). Both error summary and inline field message are shown — never one without the other. |
| Distribute-settings remaining counter | `aria-live="polite"` on the counter paragraph. Updates as number inputs change. |
| Checkbox labels on multi-select rows | Visually hidden label text: "Select [org name]". One checkbox per row, not grouped. |
| Status tags | Tags carry text ("Met"/"Not met", "Compliant"/"Not compliant", "Accepted"/"Cancelled") — colour is not the only signal. |
| Cancel email preview | Opens in a new tab (`target="_blank"`). Link text: "View the cancellation email (opens in new tab)". |
| Tab init script | A `DOMContentLoaded` script synthesises a click on the desired tab after GOV.UK tabs initialises, to set the active tab without triggering browser scroll-to-anchor. |
| Sortable tables | `aria-sort="ascending"` is set server-side on the column matching the default sort for each tab, so the initial sort state is announced correctly. |
| "Assigned to" column on "Assigned to me" tab | Column is hidden — every row there already belongs to the current user, so the column is redundant. `visually-hidden` is used for caption. |

**Responsive / device:** This tool is designed for desktop. No minimum viewport is currently defined. Wide allocation tables (7+ columns) may require horizontal scrolling at smaller viewports. This has not been designed for mobile. Record this as a design decision if confirmed desktop-only.

**Exports / print:** N/A — no export or print view exists in the allocation feature.

**Help and onboarding:** No dedicated in-service help. The "View current allocation by caseworker" details component on the team lead list is the only contextual aid. No first-use state beyond the seeded data.

**Change control:** Reviewed against prototype as at 2026-06-05. The caseworker breakdown panel moved below the allocation table in commit `c0e09e7`. The `assign.njk` page pattern is noted as broken — see scope decisions.



## Design coverage

| Section | Status | Notes |
|---------|--------|-------|
| A — Scope and decisions | Documented | Out-of-scope decisions, design decisions, and open questions all recorded. |
| B — What it does | Documented | Entry/exit points, validation rules, conditional branching, status and tab membership, confirmation steps, and bulk actions all documented. |
| C — Who uses it | Documented | Role table, per-role differences on list and detail pages, shared session state documented. |
| D — Every state | Documented | Tab empty states, activity empty state, distribute zero-count and no-caseworker states, error states, and the remaining-counter live state documented. |
| E — Content | Documented | Copy inventory for headings, banners, errors, empty states, cancel reasons, email body, unassign reasons, activity events, and terminology glossary all documented. |
| F — Feedback and messages | Documented | All on-screen feedback mapped. Cancel email structure and content documented. Email recipient edge case flagged in open questions. |
| G — Cross-cutting design needs | Documented | Accessibility annotations added. Exports/print confirmed N/A. Responsive noted as desktop-only (unconfirmed). Change control reference added. |



## Open questions

- [ ] **Cancel vs reject terminology** — the action is called "Cancel" in the prototype but "reject" is used informally. Which term should the live service use? Owner and target date needed.
- [ ] **Cancelled tab** — cancelled certificates are not shown in any status tab. Is this intentional? Or should there be a Cancelled tab alongside Pending/Accepted/Not submitted? Owner: product/policy.
- [ ] **Email recipient edge case** — if both `cert.signer.email` and `cert.contact.email` are absent, no recipient is populated. The prototype does not warn the caseworker or block the cancellation. Should the cancel flow check for a valid email address before proceeding?
- [ ] **"obligations-changed" email note 2 typo** — the email template reads "recyling" (missing 'c'). This is copied verbatim from the prototype source. Confirm whether to fix before the design is handed over.
- [ ] **Caseworker cannot unassign** — a caseworker who needs to hand back a case has no self-service route. Is this intentional? If so, what is the expected process (ask team lead verbally)?
- [ ] **Responsive / viewport** — is allocation confirmed desktop-only? If so, record as an explicit design decision and note the minimum supported viewport.
- [ ] **Distribute settings — zero-count submit** — the prototype allows submitting the distribute-settings form with all counts at 0, which leads to the "Nothing to assign yet" state on the review page. Should this be a validation error on the settings page instead?



## Prototype links

### Team lead

| Page / view | URL |
|---|---|
| List — Pending tab (default) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/certificates#pending |
| List — compliance schemes stream | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/certificates?producer-type=compliance-scheme#pending |
| List — Accepted tab | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/certificates#accepted |
| List — Not submitted tab | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/certificates#not-submitted |
| Certificate / statement detail | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/certificate-details?orgId=100032 |
| Distribute pending submissions (step 1 — settings) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/distribute-settings |
| Distribute pending submissions (step 2 — review) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/distribute-review |
| Assign selected cases to a caseworker (picker) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/team-lead/assign-to-caseworker |

### Caseworker

| Page / view | URL |
|---|---|
| List — Assigned to me (default) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates |
| List — Pending tab (claim work) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates?tab=pending |
| List — compliance schemes stream | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates?producer-type=compliance-scheme |
| Certificate / statement detail | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificate-details?orgId=107643 |
| Accept a certificate | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/accept-certificate?orgId=107643 |
| Cancel a certificate (step 1 — reason) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/cancel-certificate?orgId=107643 |
