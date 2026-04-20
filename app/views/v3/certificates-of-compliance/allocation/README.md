# Allocation — Case assignment and data transfer

**Status:** Active (iteration 2 features)

**Entry point:** `/v3/certificates-of-compliance/allocation/regulator-index`

**Route file:** `app/routes/v3/allocation.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page for allocation features |
| `certificates.njk` | Certificates list with assignment column |
| `certificate-details.njk` | Detail page with assignee info |
| `overview.njk` | Dashboard overview for allocation |
| `dashboard.njk` | Team dashboard |
| `assign.njk` | Assign certificate to team member |
| `distribute-settings.njk` | Configure automatic distribution rules |
| `distribute-review.njk` | Review distribution settings |
| `my-certs.njk` | "My certificates" filtered view |
| `notifications.njk` | Allocation notification preferences |

## Data transfer explorations

These explore how regulators copy submission data into external tools:

| File | Variant | Description |
|------|---------|-------------|
| `certificates--copy-button-submissions.njk` | Per-row copy button | Small clipboard icon per row, copies org name + ID |
| `certificates--multi-select-submissions.njk` | Multi-select + CSV | Checkboxes with bulk CSV download |
| `certificates--clipboard-submissions.njk` | Multi-select + clipboard | Checkboxes with bulk copy to clipboard |
