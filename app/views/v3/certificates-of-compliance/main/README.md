# MVP — Core review workflow

**Status:** Active (the live prototype for demos and sign-off)

**Entry point:** `/v3/certificates-of-compliance/main/regulator-index`

**Route file:** `app/routes/v3/main-coc.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page with link cards to service areas |
| `certificates.njk` | Main certificates list with tabs (Submitted, Compliant, Non-compliant, Cancelled, Not submitted) |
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
- `submissions-tabs.njk` — main tabbed submissions table (4-tab Pending/Accepted/Cancelled/Not submitted)
- `submissions-tabs--archive.njk` — earlier 5-tab variant kept for reference

## Snapshots

This folder ships with a `.snapshot.json` manifest read by `scripts/snapshot-folder.js`. Run `npm run snapshot:folder app/views/v3/certificates-of-compliance/main` (with the dev server running) to capture a self-contained dated bundle to `snapshots/<date>/`. The bundle works as both stakeholder demo and design-history evidence — internal links stay inside the bundle, forms are wired GET-style, and a yellow "Snapshot" banner is injected. Each capture also gets an auto-generated `index.html` listing the entry pages.
