# Flow: Monitor organisations that have not submitted

This flow covers how regulators track organisations that haven't yet submitted their certificate or statement of compliance, monitor their obligation progress, and handle the post-deadline scenario.

## Flow diagram

```mermaid
flowchart TD
    A["<strong>Certificate list</strong>\n(Not submitted tab)\n─────────────────\norgName, orgId, type,\nstatus (Late/Not submitted),\nobligations met %\n─────────────────\nSearch | Sort | Export CSV"]

    A -->|"Click organisation name"| B

    B["<strong>Certificate details</strong>\n(Monitoring state)\n─────────────────\nContact info, obligation status,\nmaterial progress — NO actions,\nNO declaration section\n─────────────────\nRead-only view"]

    B -->|"Back"| A

    A -.->|"Deadline passes\n(31 January 2027)"| C

    C["<strong>Certificate list</strong>\n(Post-deadline)\n─────────────────\nNotification banner:\n'Deadline has passed'\n─────────────────\nLate orgs: orange 'Late' tag\nOrgs that submitted: moved\nto Awaiting review tab"]

    style A fill:#f3f2f1,stroke:#0b0c0c
    style B fill:#f3f2f1,stroke:#0b0c0c
    style C fill:#f3f2f1,stroke:#0b0c0c
```

---

## Screen 1: Certificate list (Not submitted tab)

Shows all organisations that have not yet submitted their certificate or statement.

### Page data

| Element | Detail |
|---|---|
| Caption | Compliance year 2026 |
| Heading | Certificates and statements of compliance |
| Notification banner | "The submission deadline of 31 January 2027 has passed." `[IF deadline passed]` |
| Search | Text input — search by organisation name or ID |
| Active tab | Not submitted (with badge count) |
| Summary text | "{count} organisations have not yet submitted." |
| Export button | "Export list (CSV)" — downloads filtered data |

### Table columns (Not submitted tab)

| Column | Example value | Format | Sort |
|---|---|---|---|
| Organisation | Hildon Limited (link) + orgId below | Text + hint | Alphabetical |
| Type | Compliance scheme | Text | Alphabetical |
| Status | `[TAG: Not submitted (blue)]` or `[TAG: Late (orange)]` | Status tag | — |
| Obligations met | `[TAG: 85% (yellow)]` | % tag, colour-coded | Default: lowest % first |

### Obligation % colour thresholds

| Range | Tag colour | Meaning |
|---|---|---|
| 100% | Green | All obligations met |
| 75–99% | Yellow | Nearly there |
| 1–74% | Orange | Significant shortfall |
| 0% | Red | No PRNs/PERNs acquired |

### Status tags

| Status | Tag | Meaning |
|---|---|---|
| Not submitted | `[TAG: Not submitted (blue)]` | Deadline has not passed, no submission received |
| Late | `[TAG: Late (orange)]` | Deadline has passed, no submission received |

---

## Screen 2: Certificate details (Monitoring state)

A read-only view showing the organisation's current obligation progress and contact details. No actions available — the regulator is monitoring, not reviewing.

### Summary list fields

| Field | Example value | Shown when |
|---|---|---|
| Task status | `[TAG: Not submitted (blue)]` | Always |
| Obligation status | `[TAG: Met (green)]` or `[TAG: Not met (red)]` | Always |
| Submission status | "Not submitted" | Always |
| Type | Direct producer | Always |
| Organisation ID | 100382 | Always |
| Company number | 01866557 (link to Companies House) | Always |
| Approved person | Avi Sklut, Director | Always |
| Email address | a.sklut@hildon.co.uk | Always |
| Phone number | 0113 879 6386 | Always |
| Registration file | registration_file.csv (link) | Always |

### What is NOT shown (compared to submitted state)

| Element | Why hidden |
|---|---|
| Declaration section | No submission has been made, so no declaration exists |
| "Declaration signed by" field | No signer — not yet submitted |
| Accept/Cancel buttons | No submission to action |
| Actioned by / Action date | No action has been taken |

### Material obligations table

Same table as in the submitted state, but here it shows the organisation's current PRN/PERN acquisition progress against their obligations:

| Column | Example | Format |
|---|---|---|
| Material | Plastic | Text |
| Recycling obligations to meet | 800 | Numeric (tonnes) |
| Tonnage accepted | 600 | Numeric (tonnes) |
| Tonnage outstanding | 200 | Numeric (tonnes) |
| Status | `[TAG: Not met (red)]` | Status tag |
| **Totals** | **4,500 / 3,800 / 700** | **Summed** |

This lets the regulator assess whether the organisation is on track to meet its obligations before the deadline.

---

## Post-deadline scenario

When the submission deadline passes (31 January 2027), the interface changes:

### Changes to the certificate list

| Change | Detail |
|---|---|
| Notification banner | "The submission deadline of 31 January 2027 has passed." — shown on all tabs |
| Status tags update | "Not submitted" changes to "Late" (orange) for remaining orgs |
| Orgs that submitted | Move from "Not submitted" tab to "Awaiting review" tab |
| Badge counts | Update to reflect movements between tabs |

### Changes to certificate details

| Change | Detail |
|---|---|
| Cancel submission button | Hidden on all tabs (no cancellations allowed post-deadline) |
| Accept button | Still available for pending submissions |

### Changes to the Completed tab

After the deadline, accepted certificates also appear here as regulators work through the review queue.

| Column | Example value | Format |
|---|---|---|
| Organisation | Hildon Limited (link) + orgId below | Text + hint |
| Type | Direct producer | Text |
| Obligation | `[TAG: Met (green)]` or `[TAG: Not met · 85% (red)]` | Status tag |
| Outcome | `[TAG: Accepted (green)]` or `[TAG: Cancelled (red)]` | Status tag |
| Submission date | 15 January 2027 | Date, default: most recent first |
