# Allocation — CSOC requirements

> Status: Updated · Prototype version: v3 · Originally captured: 2026-06-03 · Last updated: 2026-06-08
> Purpose: Hand the allocation prototype design over to business analysts and engineers to scope and build.

## Contents

- [Overview](#overview)
- [Scope and decisions](#scope-and-decisions)
- [Personas](#personas)
- [Functional requirements](#functional-requirements)
- [User needs](#user-needs)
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
| The `assign.njk` page | An earlier bulk-assign page at `/allocation/assign`. Kept for reference but the pattern is broken — do not copy it. |

### Design decisions

| Decision | Notes |
|----------|-------|
| Caseworker cannot unassign their own cases | Only a team lead can unassign. A caseworker who needs to hand back a case must ask their team lead. |
| Unassigning does not capture a reason | A team lead returns a case to the unallocated pool in one action. No reason is asked for or recorded. |
| "Cancel" and "reject" | These are the same action in the prototype. Terminology is still to be confirmed with stakeholders — see open questions. |
| Producer-type sub-navigation | Direct producers and compliance schemes are shown in separate streams, selected by a sub-nav above the tabs. Counts in each tab reflect the current producer-type view only. |



## Personas

| Persona | Organisation | Role |
|---|---|---|
| Team lead  | Environment Agency | Oversees the queue. Distributes and unassigns cases. Adds case notes. Can also accept or cancel submissions. |
| Caseworker | Environment Agency | Claims and reviews cases. Accepts or cancels submissions. Adds case notes. Cannot distribute or unassign. |

**Prototype identities**

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| Team lead | `cs-tl-01` | Rachel Adams |
| Caseworker | `cs-cw-01` | Sarah Sheridan |

Persona is applied automatically on first GET of any journey URL. Switching persona requires navigating to the other journey's entry URL.



## Functional requirements

High-level requirements grouped by who can do what. IDs are stable so they can be referenced.

### Team lead (TL)

| ID | Requirement | Description |
|---|---|---|
| TL-1 | See allocation and review progress | View counts by status, plus submissions to action and total allocated. |
| TL-2 | Bulk assign submissions to caseworkers | Split the unallocated pending pool across caseworkers, then review and confirm. |
| TL-4 | Unassign selected cases from a caseworker | Return selected cases to the unallocated pool. |
| TL-6 | Accept a certificate / statement | Confirm the submission is accepted; record the outcome on the case. |
| TL-7 | Cancel a certificate / statement | Select a reason, review the check page, preview the email, confirm cancellation. |
| TL-8 | Add a case note | Add a shared note to a case, visible to the whole team. |
| TL-9 | Self-assign cases | Claim one or more unallocated cases from the Pending tab. |

### Caseworker (CW)

| ID | Requirement | Description |
|---|---|---|
| CW-1 | Accept a certificate / statement | Confirm the submission is accepted; record the outcome on the case. |
| CW-2 | Cancel a certificate / statement | Select a reason, review the check page, preview the email, confirm cancellation. |
| CW-3 | Add a case note | Add a shared note to a case, visible to the whole team. |
| CW-4 | Self-assign cases | Claim one or more unallocated cases from the Pending tab. |



## User needs

This section restates the functional requirements as user needs in GDS form. Each need identifies the real goal and outcome, not the UI mechanism.

### Team lead needs

| I need to | so that | Done when |
|-----------|---------|-----------|
| see the current status and allocation of submissions | I can spot cases at risk of missing the 31 January deadline and identify resource gaps early | Nothing is slipping toward the deadline without me knowing, and I can see where the team is overloaded. |
| share out the unassigned cases across my team fairly | I can balance the team fairly without assigning cases one by one | The unallocated workload is split fairly across the team and every case has an owner. |
| unassign cases when a caseworker becomes unavailable | work does not stall | Cases that can't be handled are back in the unallocated pool and ready for someone else. |
| accept a submitted certificate or statement | the producer's submission is formally closed for this review period | The case is closed for this year and I can move on, confident the decision is on record for anyone who looks later. |
| reject a submission that isn't right and tell the producer why | the producer understands what went wrong and knows how to resubmit before the 31 January deadline | The producer knows exactly what was wrong and what to do, with enough time to resubmit before the deadline. |
| add a note to a case visible to everyone reviewing it | caseworkers have the context they need when they inherit a case and important decisions are not lost on handover | The next person to pick up the case has the context they need, and the reasoning behind decisions isn't lost. |
| take on unassigned cases when I have capacity | I can share the workload fairly | I'm working on cases that suit my capacity, and none are sitting idle waiting for an owner. |

### Caseworker needs

| I need to | so that | Done when |
|-----------|---------|-----------|
| accept a submitted certificate or statement | the producer's submission is formally recorded as complete and I can move to my next case | The case is closed for this year and I can move to my next submission. |
| reject a submission that isn't right and tell the producer why | the producer understands the issue and knows they must resubmit before the deadline | The producer knows exactly what was wrong and what to do, with enough time to resubmit before the deadline. |
| add notes to cases visible to the whole team | if a case is passed to someone else my findings are not lost and others have the context they need | The next person to review this case has the context they need, and my work isn't lost if the case moves to someone else. |
| take on unassigned cases when I have capacity | I can keep my workload steady and cases do not sit idle waiting to be reviewed | I'm working on cases that suit my capacity, and none are sitting idle waiting for an owner. |

### Gaps and deferred needs

The following user needs have been identified as important to the service but are not yet in functional requirements. They represent design debt or future scope.

| As a | I need to | so that | Rationale |
|------|-----------|---------|-----------|
| caseworker | understand what action to take when I open a case after 31 January | I do not make a decision in uncertainty about whether the producer can still resubmit | A case may still show as pending even if the deadline is past; the caseworker has no in-service guidance about what this means or what to do. |
| caseworker | see why my case was unassigned | I understand the decision and do not feel it was arbitrary | No reason is captured when a case is unassigned, so a caseworker has no way to find out why their case was handed back. |
| caseworker | hand back a case I cannot handle | I do not have to ask my team lead verbally | Currently there is no self-service workflow for caseworkers to return a case they cannot or should not handle. |
| team lead or caseworker | find a case quickly by producer name, reference, or other detail | I can locate a case quickly without scrolling through tabs and lists | Currently there is no search feature; cases can only be found by navigating tabs and sorting. |



## Journeys

### Team lead

1. Arrives at the Pending tab (direct producers, default). Reads the progress stats.
2. Switches between direct producers / compliance schemes and status tabs as needed.
3. Distributes work: clicks "Distribute", sets counts per caseworker, reviews the proposed split, confirms.
4. Or unassigns selected cases: selects rows, clicks "Unassign cases", confirms.
5. Opens a case to add a note.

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
| Unassign cases | POST from list form ("Unassign cases" button) | At least one case selected; at least one currently assigned. If none are assigned: error on list. | Allocations removed immediately, unassign recorded on each timeline, redirect to list with success banner |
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

### List page bulk actions (error summary on list, no redirect to sub-page)

| Trigger | Error shown |
|---------|------------|
| "Unassign cases" clicked with nothing selected | "Select a submission to unassign" |
| "Assign to me" (team lead) clicked with nothing selected | "Select a submission to assign to you" |
| "Unassign cases" clicked and selected cases already unallocated | "This case is already unassigned." (1) / "These cases are already unassigned." (multiple) |
| "Assign to me" (team lead or caseworker) clicked and cases already assigned to someone else | "You must unassign a case before you can assign it to yourself." |
| "Assign to me" (team lead) clicked and cases already assigned to the team lead themselves | "This case is already assigned to you." (1) / "These cases are already assigned to you." (multiple) |



## Conditional logic and branching

### Detail page — action buttons

The Accept and Cancel buttons on the caseworker detail page are conditional on all three:
- `isMonitoring` is false (cert is submitted, not "Not submitted" or "Late")
- `cert.reviewStatus === 'Pending'` (cert has not already been accepted or cancelled)
- `isMine === true` (the case is assigned to the current caseworker)

When `reviewStatus === 'Accepted'`, a Cancel button is shown only if `deadlinePassed` is false.

When `reviewStatus === 'Cancelled'`, no action buttons are shown.

The team lead detail page also shows Accept and Cancel, but without the `isMine` check — the team lead can act on any submitted, non-cancelled case regardless of who it is assigned to.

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
| "Unassign cases" button | Shown (Pending tab) | Hidden |
| "Assign to me" button | Shown (Pending tab, unallocated rows) | Shown (Pending tab, unallocated rows only) |
| Select-all checkbox in table header | Shown | Hidden |
| Selectable rows | All rows on all tabs | Unallocated rows on Pending tab only |

### Detail page

| Element | Team lead | Caseworker |
|---------|-----------|------------|
| Accept / Cancel buttons | Shown when submitted and `reviewStatus === 'Pending'` (no `isMine` check) | Shown when `isMine` and `reviewStatus === 'Pending'` |
| Self-assign "Assign to me" action | Shown when case is unallocated | Shown when case is unallocated |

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
| Distribute settings | [Pending submissions / Submissions not yet submitted] | How many submissions should each team member review? |
| Distribute review | — | Review bulk assignment |

### Cancel reason radio labels and hint text

| Value | Label | Hint |
|-------|-------|------|
| `incorrect-signer` | Not signed by correct person | Name entered is not an approved or delegated person |
| `obligations-changed` | Recycling obligations changed | For example, the producer resubmitted packaging data |
| `submitted-early` | Producer can meet recycling obligations | Certificate submitted as not met with time to buy PRNs |
| `producer-request` | Producer requested to cancel | For example, to update information and resubmit |

### Success banners (list page)

All use `govukNotificationBanner` with `type: "success"`.

| Trigger | Banner text |
|---------|------------|
| Bulk distribute confirmed | "[N] submissions bulk assigned to caseworkers." |
| Team lead self-assign | "[N] case[s] assigned to you." + link "View submissions assigned to you" |
| Caseworker self-assign | "[N] case[s] assigned to you." + link "View submissions assigned to you" |
| Unassign confirmed | "[N] case[s] now unassigned." |

### Success banners (detail page)

| Trigger | Title | Body |
|---------|-------|------|
| Self-assign from detail page | Case assigned | "This case is now assigned to you." |
| Certificate accepted | Certificate accepted | "[Certificate/Statement] has been accepted." |
| Certificate cancelled | Certificate cancelled | "[Certificate/Statement] has been cancelled and an email sent to the [producer/compliance scheme]." |

Note: the "Certificate cancelled" banner uses `classes: "v3-notification-banner--grey"` (grey, not green).

### Activity timeline event labels

| Event type | Display text |
|-----------|-------------|
| `submitted` | [Certificate/Statement] of compliance submitted |
| `assigned` | Assigned to [name] |
| `unassigned` | Unassigned |
| `accepted` | Accepted [certificate/statement] |
| `cancelled` | Cancelled [certificate/statement] |
| Case note | Case note added by [author name] |

### Terminology

| Term | Definition | Notes |
|------|-----------|-------|
| Distribute | The team lead bulk-assigns the entire unallocated pool to caseworkers by setting a count per person. Two-step: settings → review → confirm. | Distinct from self-assign. |
| Self-assign / Assign to me | A user (caseworker or team lead) claims one or more unallocated cases for themselves directly. | Used by both personas. |
| Unassign | Team lead returns one or more cases to the unallocated pool. Caseworkers cannot unassign. | |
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
| Team lead self-assign | Success banner on list page + link to "Assigned to me" tab |
| Unassign | Success banner on team lead list page |
| Caseworker self-assign (from list) | Success banner on caseworker list page + link to "Assigned to me" tab |
| Caseworker self-assign (from detail) | "Case assigned" success banner on caseworker detail page |
| Accept | "Certificate/Statement accepted" success banner on caseworker detail page |
| Cancel | "Certificate/Statement cancelled" grey banner on caseworker detail page |
| Any allocation action with nothing selected | Error summary on the list page, no navigation away |
| Any allocation action with wrong case state | Error summary on the list page (see [Validation rules](#validation-rules)) |
| Accept with no radio selected | Error summary + inline error on accept page |
| Cancel with no reason selected | Error summary + inline error on cancel page |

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
| E — Content | Documented | Copy inventory for headings, banners, errors, empty states, cancel reasons, email body, activity events, and terminology glossary all documented. |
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

### Caseworker

| Page / view | URL |
|---|---|
| List — Assigned to me (default) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates |
| List — Pending tab (claim work) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates?tab=pending |
| List — compliance schemes stream | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificates?producer-type=compliance-scheme |
| Certificate / statement detail | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/certificate-details?orgId=107643 |
| Accept a certificate | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/accept-certificate?orgId=107643 |
| Cancel a certificate (step 1 — reason) | https://regulator-responsibility-app-359d82a07820.herokuapp.com/v3/certificates-of-compliance/allocation/caseworker/cancel-certificate?orgId=107643 |
