# Flow: Review and accept a certificate

This flow covers a regulator reviewing a submitted certificate or statement of compliance and accepting it.

## Flow diagram

```mermaid
flowchart TD
    A["<strong>Certificate list</strong>\n(Awaiting review tab)\n─────────────────\norgName, orgId, type,\nobligation status, submission date\n─────────────────\nSearch | Sort | Export CSV"]

    A -->|"Click organisation name"| B

    B["<strong>Certificate details</strong>\n(Pending state)\n─────────────────\nTask status, obligation, submission date,\ntype, orgId, company number,\nsigner, contact, declaration,\nmaterial obligations breakdown\n─────────────────\n[Accept certificate] [Cancel submission]"]

    B -->|"Click Accept certificate"| C

    C["<strong>Accept confirmation</strong>\n─────────────────\n'Are you sure you want to accept\nthis certificate for {orgName}?'\n─────────────────\n[Accept certificate] [Cancel]"]

    C -->|"Cancel"| B
    C -->|"Confirm acceptance"| D

    D["<strong>Certificate details</strong>\n(Accepted state)\n─────────────────\nGreen success banner:\n'Certificate accepted'\n─────────────────\nTask status: Accepted\nActioned by, Action date added\n─────────────────\n[Cancel submission] — pre-deadline only"]

    D -.->|"View acceptance email\n(prototype only)"| E

    E["<strong>Acceptance email preview</strong>\n─────────────────\nTo: contact email\nSubject: ...has been accepted\nBody: met/not met variant\n+ what happens next"]

    style A fill:#f3f2f1,stroke:#0b0c0c
    style B fill:#f3f2f1,stroke:#0b0c0c
    style C fill:#f3f2f1,stroke:#0b0c0c
    style D fill:#f3f2f1,stroke:#0b0c0c
    style E fill:#f3f2f1,stroke:#0b0c0c
```

---

## Screen 1: Certificate list (Awaiting review tab)

The main landing page. Shows all certificates awaiting review in a sortable, searchable table.

### Page data

| Element | Detail |
|---|---|
| Caption | Compliance year 2026 |
| Heading | Certificates and statements of compliance |
| Notification banner | "The submission deadline of 31 January 2027 has passed." `[IF deadline passed]` |
| Search | Text input — search by organisation name or ID |
| Active tab | Awaiting review (with badge count) |
| Summary text | "{count} submissions awaiting review." |
| Export button | "Export list (CSV)" — downloads filtered data |

### Table columns (Awaiting review tab)

| Column | Example value | Format | Sort |
|---|---|---|---|
| Organisation | Hildon Limited (link) + orgId below | Text + hint | Alphabetical |
| Type | Direct producer | Text | Alphabetical |
| Obligation | `[TAG: Met (green)]` or `[TAG: Not met · 85% (red)]` | Status tag | Numeric (by %) |
| Submission date | 15 January 2027 | Date | Default: oldest first |

### Conditional elements

| Element | Condition |
|---|---|
| Resubmission tag (purple) | Shown next to org name when `resubmission = true` and `reviewStatus = Pending` |
| Notification banner | Only shown when deadline has passed |

---

## Screen 2: Certificate details (Pending state)

Full detail view of a single certificate awaiting review.

### Summary list fields

| Field | Example value | Shown when |
|---|---|---|
| Task status | `[TAG: Awaiting review (blue)]` | Always |
| | `[TAG: Resubmission (purple)]` | `[IF resubmission AND Pending]` |
| Obligation status | `[TAG: Met (green)]` or `[TAG: Not met (red)]` | Always |
| Submission status | "Submitted 15 January 2027" | Always (submitted certs) |
| Type | Direct producer | Always |
| Organisation ID | 100382 | Always |
| Company number | 01866557 (link to Companies House) | Always |
| Approved person | Avi Sklut, Director | Always |
| Email address | a.sklut@hildon.co.uk | Always |
| Phone number | 0113 879 6386 | Always |
| Declaration signed by | Avi Sklut | Always (submitted certs) |
| Registration file | registration_file.csv (link) | Always |

### Previous cancellation card

`[IF resubmission AND previousCancellation AND Pending]`

| Field | Example value |
|---|---|
| Card title | "Reason for last submission cancellation" |
| Reason | Data issue |
| Note to organisation | "Missing Q4 data for plastic materials" |
| Cancelled by | Jane Smith |
| Date | 5 January 2027 |

### Declaration section

`[IF submitted — not shown for monitoring state]`

> "{Signer name} declared that {orgName} has **met/not met** its recycling obligations for the {complianceYear} compliance year. Signed {submissionDate} at {submissionTime}."

### Material obligations table

| Column | Example | Format |
|---|---|---|
| Material | Paper/Card | Text |
| Recycling obligations to meet | 1,200 | Numeric (tonnes) |
| Tonnage accepted | 1,200 | Numeric (tonnes) |
| Tonnage outstanding | 0 | Numeric (tonnes) |
| Status | `[TAG: Met (green)]` | Status tag |
| **Totals (bold row)** | **4,500 / 4,100 / 400** | **Summed** |

Materials: Aluminium, Glass, Paper/Card, Plastic, Steel, Wood (not all orgs have all materials)

### Action buttons (sticky panel at bottom)

| Button | Style | Condition |
|---|---|---|
| Accept certificate | Primary (green) | Always (when Pending) |
| Cancel submission | Warning (red) | `[IF pre-deadline only]` |

---

## Screen 3: Accept confirmation

Simple confirmation page before accepting.

| Element | Detail |
|---|---|
| Heading | "Are you sure you want to accept this certificate for {orgName}?" |
| Button | "Accept certificate" (primary) |
| Link | "Cancel" — returns to certificate details |
| Hidden field | orgId |

**What happens on confirm:**
- Status updated to "Accepted"
- Actioned by = current user name
- Action date = today
- Redirects to certificate details with success banner

---

## Screen 4: Certificate details (Accepted state)

Same layout as Screen 2 but with updated status and success banner.

### Changes from Pending state

| Element | Change |
|---|---|
| Success banner (green) | "Certificate accepted" — shown once after action |
| Task status tag | `[TAG: Accepted (green)]` (was Awaiting review) |
| Actioned by | Now populated — e.g. "Jane Smith" |
| Action date | Now populated — e.g. "25 March 2026" |
| Accept button | Removed |
| Cancel submission button | Still available `[IF pre-deadline]` |

---

## Screen 5: Acceptance email preview

Preview of the GOV.UK Notify email sent to the organisation after acceptance.

### Email fields

| Field | Value |
|---|---|
| From | Extended Producer Responsibility for Packaging (pEPR) |
| To | {contact.email} — e.g. a.sklut@hildon.co.uk |
| Subject | "Your certificate of compliance has been accepted" |

### Email body

| Section | Content | Condition |
|---|---|---|
| Greeting | "Dear {contact.name}," | Always |
| Main message | "Your certificate of compliance for **{orgName}** ({orgId}) for the {complianceYear} compliance year has been accepted by your regulator." | Always |
| Obligations met variant | "{orgName} has **met** its recycling obligations... The public register will be updated." | `[IF obligations met]` |
| Obligations not met variant | "{orgName} has **not met** its recycling obligations..." | `[IF obligations not met]` |
| What happens next | "Your regulator may contact you about enforcement action." | `[IF obligations not met only]` |
| Sign-in link | Link to pEPR service | Always |
| Footer | "Sent by GOV.UK Notify on behalf of the Environment Agency" | Always |
