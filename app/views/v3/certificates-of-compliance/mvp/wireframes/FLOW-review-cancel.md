# Flow: Review and cancel a submission

This flow covers a regulator cancelling a submitted certificate or statement, notifying the organisation, and handling the subsequent resubmission.

## Flow diagram

```mermaid
flowchart TD
    A["<strong>Certificate list</strong>\n(Awaiting review tab)\n─────────────────\nSame as review-accept flow"]

    A -->|"Click organisation name"| B

    B["<strong>Certificate details</strong>\n(Pending state)\n─────────────────\nFull summary, materials,\ndeclaration, action buttons"]

    B -->|"Click Cancel submission"| C

    C["<strong>Cancel form</strong>\n─────────────────\nWhy are you cancelling?\n• Data issue\n• Incorrect signer\n• Other\n─────────────────\nNote to organisation (1000 chars)\n─────────────────\nWarning: will send notification"]

    C -->|"Back"| B
    C -->|"Submit cancellation"| D

    D["<strong>Certificate details</strong>\n(Cancelled state)\n─────────────────\nRed banner: 'Submission cancelled'\n+ link to view email\n─────────────────\nCancellation reason card\nTask status: Cancelled"]

    D -->|"View the email"| E

    E["<strong>Cancellation email preview</strong>\n─────────────────\nTo: contact email\nReason, note, resubmission\ndeadline, sign-in link"]

    D -.->|"Organisation resubmits\n(outside this tool)"| F

    F["<strong>Certificate details</strong>\n(Resubmission state)\n─────────────────\nTask status: Awaiting review\n+ Resubmission tag (purple)\n─────────────────\nPrevious cancellation card\nshown above summary"]

    style A fill:#f3f2f1,stroke:#0b0c0c
    style B fill:#f3f2f1,stroke:#0b0c0c
    style C fill:#f3f2f1,stroke:#0b0c0c
    style D fill:#f3f2f1,stroke:#0b0c0c
    style E fill:#f3f2f1,stroke:#0b0c0c
    style F fill:#f3f2f1,stroke:#0b0c0c
```

---

## Screen 1: Certificate list

Same as the Awaiting review tab described in [FLOW-review-accept.md](FLOW-review-accept.md).

---

## Screen 2: Certificate details (Pending state)

Same as the Pending state described in [FLOW-review-accept.md](FLOW-review-accept.md). The user clicks "Cancel submission" (warning button) instead of "Accept certificate".

---

## Screen 3: Cancel form

A form collecting the reason for cancellation and a note to the organisation.

### Page data

| Element | Detail |
|---|---|
| Heading | "Cancel submission for {orgName}" |
| Hidden field | orgId |

### Form fields

| Field | Type | Detail |
|---|---|---|
| Why are you cancelling this certificate? | Radio buttons (legend, --m) | 3 options (see below) |
| Note to the organisation | Character count textarea (max 1000) | Hint: "Explain why the certificate is being cancelled and what the organisation needs to do next." |

### Cancellation reasons

| Value | Label |
|---|---|
| data-issue | Data issue |
| incorrect-signer | Incorrect signer |
| other | Other |

### Other elements

| Element | Detail |
|---|---|
| Warning text | "Cancelling this submission will send a notification to the organisation explaining the reason." |
| Submit button | "Cancel submission" (warning style, red) |
| Back link | Returns to certificate details |

**What happens on submit:**
- Status updated to "Cancelled"
- Cancellation reason and note stored
- Actioned by = current user name
- Action date = today
- Redirects to certificate details with cancellation banner

---

## Screen 4: Certificate details (Cancelled state)

Same layout as the Pending state but with cancellation information prominently displayed.

### Changes from Pending state

| Element | Change |
|---|---|
| Cancellation banner (red) | "Submission cancelled" + "A cancellation email has been sent to {orgName} with the reason and your note." + link to view email |
| Task status tag | `[TAG: Cancelled (red)]` (was Awaiting review) |
| Actioned by | Now populated |
| Action date | Now populated |
| Both action buttons | Removed (no further actions) |
| Email link | "View the email sent to {orgName}" shown below materials table |

### Cancellation reason card

Shown prominently between the heading and the summary list.

| Field | Example value |
|---|---|
| Card title | "Cancellation reason" |
| Reason | Data issue |
| Note to organisation | "Missing Q4 data for plastic materials" (or "No note provided") |
| Cancelled by | Jane Smith |
| Action date | 25 March 2026 |

---

## Screen 5: Cancellation email preview

Preview of the GOV.UK Notify email sent to the organisation after cancellation.

### Email fields

| Field | Value |
|---|---|
| From | Extended Producer Responsibility for Packaging (pEPR) |
| To | {contact.email} — e.g. a.sklut@hildon.co.uk |
| Subject | "Your certificate of compliance submission has been cancelled" |

### Email body

| Section | Content | Condition |
|---|---|---|
| Greeting | "Dear {contact.name}," | Always |
| Main message | "Your certificate of compliance for **{orgName}** ({orgId}) for the {complianceYear} compliance year has been cancelled by your regulator." | Always |
| Reason for cancellation | Heading + reason text (e.g. "Data issue") | `[IF cancelReason provided]` |
| Note from your regulator | Heading + note text | `[IF cancelNote provided]` |
| What you need to do | "Review the reason for cancellation and resubmit your certificate of compliance before the deadline of **31 January {complianceYear + 1}**." | Always |
| Sign-in link | Link to pEPR service to resubmit | Always |
| Questions | "If you have any questions, contact your regulator." | Always |
| Footer | "Sent by GOV.UK Notify on behalf of the Environment Agency" | Always |

---

## Screen 6: Certificate details (Resubmission state)

When an organisation resubmits after cancellation, the certificate returns to "Awaiting review" with additional context about the previous cancellation.

### Changes from standard Pending state

| Element | Change |
|---|---|
| Task status | `[TAG: Awaiting review (blue)]` + `[TAG: Resubmission (purple)]` |
| Resubmission tag on list | Purple "Resubmission" tag shown next to org name in the certificate list |
| Previous cancellation card | Shown between heading and summary list (see below) |
| Submission date | New submission date (after resubmission) |

### Previous cancellation card

| Field | Example value |
|---|---|
| Card title | "Reason for last submission cancellation" |
| Reason | Data issue |
| Note to organisation | "Missing Q4 data for plastic materials" |
| Cancelled by | Jane Smith |
| Date | 5 January 2027 |

This gives the reviewer full context on why the previous submission was cancelled, so they can check whether the issue has been resolved.
