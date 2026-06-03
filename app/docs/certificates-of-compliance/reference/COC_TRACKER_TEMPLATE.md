# CoC Tracker — allocation tracking template

Source file: `CoC Tracker.xlsx` (snapshot 7 May 2026, supplied by stakeholder).

This document captures the structure of the regulator's existing allocation tracker — what columns are tracked, how obligations are versioned, and what rejection data reveals about real-world practice.

> **The supplied snapshot is anonymised.** Company Name and Allocated Officer are empty on all rows; obligations, statuses, dates and comments are populated. Use this as structural reference only.

---

## Workbook overview

The workbook has **5 tabs**. The **Tracker** tab holds the working list (351 rows in snapshot). The other four tabs are outcome buckets — categorised lists of producers for bulk actions.

| Tab | Purpose | Columns | Rows in snapshot |
|---|---|---|---|
| **Tracker** | Master working list — one row per producer | 69 | 351 |
| **Compliant List** | Acceptable CoCs received (for acceptance emails) | 4 | 0 (note: "308 acceptance emails sent via Notify on 12/02/2026") |
| **Received Late** | Acceptable but 2–3 days late | 5 | 0 |
| **Incorrect sign off** | Missing correct AP/DP sign-off, no corrected version | 4 | 0 |
| **Non-compliant** | No response from producer | 4 | 0 |

---

## Tracker tab — column structure

The Tracker uses a **two-row header**. Row 1 groups obligation columns into "Obligations versions" (5 snapshots of PRN figures, each updated as upstream data changed). Row 2 holds column names.

### Section A — Case identity & contact (cols 1–12)

| Col | Header | Captures |
|---|---|---|
| 1 | Allocated Officer | Which regulator officer owns the case |
| 2 | Resub to check? | Flag: producer resubmitted and needs re-review |
| 3 | Company Name | Producer name (cell colour = acceptable CoC received) |
| 4 | PRN Obligations Met? | `Met` / `Not Met` / `Unknown` / `N/A` (double-encoded in cell fill: green = Met, red = Not Met) |
| 5–6 | CH Num / Org ID | Companies House and internal ID |
| 7–10 | Registered Address | Lines 1–2, city, postcode |
| 11–12 | Email address 1 & 2 | Primary and secondary contact |

### Section B — Obligation snapshots (cols 13–57, 5 versions)

Five blocks (v1 through v5), each with 9 columns:

| Column | Captures |
|---|---|
| Aluminium–Wood | Tonnes obligation by material (7 materials) |
| Total | Sum of all materials |
| CoC v*N* sent (date) | Date this version pre-fill was sent to producer |

**Why 5 versions?** Each time upstream data changed, a new pre-filled CoC was issued. The tracker keeps every version so officers see what producers were originally asked to certify versus current figures.

### Section C — Return tracking & sign-off (cols 58–69)

| Col | Header | Captures |
|---|---|---|
| 58 | CoC returned to us? | `Yes` / `No` / `N/A` |
| 59 | Date Received | When CoC arrived (first submission) |
| 60 | Acceptable? | `Yes` / `No` — meets criteria (correct sign-off, correct figures) |
| 61–63 | Chaser emails (1st, 2nd, final) | Dates of escalating chaser emails |
| 64 | Comments | Free-text — often holds the real story |
| 65–67 | New CoC returned / Date / Acceptable? | Resubmission tracking (second pass) |
| 68 | Registration status 12/12/25 | Point-in-time snapshot: `Granted` / `Pending` / `Queried` / `Accepted` / `Refused` |
| 69 | Further Comments | Free-text overflow |

---

## Data quality observations

| Field | Issue |
|---|---|
| Company Name / Allocated Officer | **Empty on all rows.** Snapshot was anonymised. Cannot characterise allocation patterns or producer mix. |
| CoC returned / Acceptable? | Mixed casing and whitespace (`Yes`, `yes`, `Yes `, `N/A`, blank). No validation. |
| Registration status | One row contains a note instead of status — column overloaded. |
| Cell colour (PRN Met) | Reliably double-encoded (322 green / 12 red / others grey). Colour is reliable fallback. |
| Cell colour (Acceptable?) | Almost unused (1 green, 15 grey, 317 blank). Convention not applied in practice. |

---

## Rejection reason breakdown

**Question:** Of rejected CoCs, how many failed due to sign-off vs obligation issues?

**Method:** Keyword classification of free-text comments (cols 64, 69) for 68 rows where initial submission was rejected.

**Results:**

| Reason | Count | % of 68 |
|---|---|---|
| **Sign-off only** | 50 | 73.5% |
| **Obligations only** | 3 | 4.4% |
| **Both** | 9 | 13.2% |
| **Other** (PRN status, display, misc) | 6 | 8.8% |

**Key finding:** Sign-off issues outnumber obligations issues roughly **5:1** (59 rows with sign-off vs 12 with obligations, including overlap).

**Caveats:**
- On "Both" rows, sign-off is usually the actual blocker; obligations comment is contextual.
- "Other" rows are mostly PRN-acceptance-status problems, not "figures wrong".
- No rejections were recorded on resubmission. All second submissions were accepted.

**Implication:** A reject/cancel flow that captures *why* — dominated by sign-off variants with obligations secondary — would match real practice. The v3 prototype currently treats reject as undifferentiated.

---

## How to approach this for further analysis

### 1. Confirm scope with the stakeholder
- **Allocation:** Is the `Allocated Officer` column tracked anywhere (verbally, Power BI, elsewhere)?
- **Outcome tabs:** Are these the only terminal states? Assigned by rule or manually?

### 2. Map columns to v3 concepts
Cross-reference against the v3 CoC data model:
- **Already represented:** orgName, orgId, materials obligations, accept/reject status
- **Partially represented:** chaser emails (feature exists but doesn't track per-producer ladder)
- **Missing:** Resub flag, versioned obligation snapshots, two-stage return with explicit resubmission cycle

### 3. Model the implied state machine
```
Pre-filled CoC sent (v1–v5) → Awaiting return → (chaser 1 → chaser 2 → final chaser)
   Returned → Acceptable?
      ├─ Yes → Compliant / Received Late
      └─ No  → Resubmission requested → Acceptable?
         ├─ Yes → Compliant
         └─ No response → Non-compliant / Incorrect sign-off
```

This shows what v3 doesn't model: chaser ladder, resubmission cycle, "returned but unacceptable" branch.

### 4. Decide what to bring into the prototype
Strong candidates:
- **Chaser ladder** on certificate detail page (3 dates + status)
- **Resubmission flow** distinct from initial accept/cancel
- **Outcome tags** on certificate list (for bulk-email notifications feature)

---

## Limitations

- Snapshot is single point in time (7 May 2026). Older cycles may have used a different template.
- Anonymised — cannot draw patterns about producer distribution or officer allocation.
- Four outcome tabs were empty in this snapshot. Volume and churn undocumented.
- Original Excel file in `/Users/alexcolbeck/Downloads/CoC Tracker.xlsx` (not committed to repo).
