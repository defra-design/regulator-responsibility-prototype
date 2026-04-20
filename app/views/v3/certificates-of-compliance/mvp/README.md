# MVP — Core review workflow

**Status:** Active (the live prototype for demos and sign-off)

**Entry point:** `/v3/certificates-of-compliance/mvp/regulator-index`

**Route file:** `app/routes/v3/mvp-coc.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page with link cards to service areas |
| `certificates.njk` | Main certificates list with tabs (Submitted, Compliant, Non-compliant, Cancelled, Not submitted) |
| `certificate-details.njk` | Individual certificate detail with status, obligations, declaration, and action buttons |
| `accept-certificate.njk` | Confirmation page for accepting a certificate |
| `cancel-certificate.njk` | Reason selection for cancelling a certificate |
| `cancel-certificate-check.njk` | Check-your-answers before confirming cancellation |
| `email-accepted.njk` | Email preview: certificate accepted notification |
| `email-cancelled.njk` | Email preview: certificate cancelled notification |
| `email-reminder-prn-purchase.njk` | Email preview: reminder to purchase PRNs |
| `email-prns-not-accepted.njk` | Email preview: PRNs not accepted warning |
| `email-obligation-met-not-submitted.njk` | Email preview: obligation met but certificate not submitted |
| `email-nearly-met-deadline.njk` | Email preview: approaching deadline reminder |

## Includes

Shared includes in `includes/` are used by other feature folders:
- `detail-materials.njk` — material obligations table
- `detail-submission-history.njk` — submission history timeline
- `email-preview.njk` — reusable email preview component
- `submissions-tabs.njk` — main tabbed submissions table
