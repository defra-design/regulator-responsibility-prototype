# MVP — Core review workflow

**Status:** Active (the live prototype for demos and sign-off)

**Entry point:** `/v3/certificates-of-compliance/main/regulator-index`

**Route file:** `app/routes/v3/main-coc.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page with link cards to service areas |
| `certificates.njk` | Main certificates list with tabs (Submitted, Compliant, Non-compliant, Cancelled, Not submitted) |
| `certificates--v2.njk` | Second iteration of the list: a Cancelled tab of one row per cancellation with the producer's current state, and one Download all above the tabs in place of the four per-tab CSVs |
| `certificate-details.njk` | Individual certificate detail with status, obligations, declaration, and action buttons |
| `accept-certificate.njk` | Confirmation page for accepting a certificate |
| `cancel-certificate.njk` | Reason selection for cancelling a certificate |
| `cancel-certificate-check.njk` | Check-your-answers before confirming cancellation |
| `email-cancelled.njk` | Email preview: certificate cancelled notification |

## Includes

Shared includes in `includes/` are used by other feature folders:
- `detail-materials.njk` — material obligations table
- `detail-submission-history.njk` — submission history timeline
- `email-preview.njk` — reusable email preview component
- `submissions-tabs.njk` — the tabbed submissions table (Pending/Accepted/Cancelled/Not submitted). Cancelled is one row per cancellation; one Download report above the tabs, no per-tab downloads. Rendered by both `certificates.njk` and `certificates--v2.njk`
- `submissions-tabs--archive.njk` — earlier 5-tab variant kept for reference

## Design history

Changes to this folder are recorded as change records — see the "Recording changes" section in the root instructions and `/changes`. (The older dated-HTML snapshot system was retired in July 2026; recover any past bundle from the `snapshots-archived-2026-07-16` git tag.)
