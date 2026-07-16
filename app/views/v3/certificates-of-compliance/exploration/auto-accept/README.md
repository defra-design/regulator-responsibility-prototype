# Auto-accept — proof of concept

**Status:** Throwaway proof of concept. Isolated copy of `main/` exploring auto-accept behaviour. Not part of the live demo flow.

**Entry point:** `/v3/certificates-of-compliance/exploration/auto-accept/regulator-index`

**Route file:** `app/routes/v3/auto-accept-coc.js`

## What changes vs main

- Tabs reduced to **Accepted, Cancelled, Not submitted** — no Pending tab.
- All submitted certificates are automatically treated as Accepted (regulators only intervene to cancel).
- The detail page shows only the **Cancel** action (no Accept button).
- Underlying `certificates.json` data is unchanged. The auto-accept view flips `reviewStatus` for in-memory rendering only.

## Isolation

- Separate session keys (`auto-accept-coc-*`) — does not read or write the main prototype's overrides.
- Does not share route handlers, template includes, or session state with `main/` or other feature folders.

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page |
| `certificates.njk` | Tabbed list (Accepted / Cancelled / Not submitted) |
| `certificate-details.njk` | Detail page with Cancel-only action |
| `cancel-certificate.njk` | Reason selection for cancelling |
| `cancel-certificate-check.njk` | Check-your-answers before confirming cancel |
| `cancelled-submission.njk` | Read-only snapshot of a cancelled submission |
| `email-cancelled.njk` | Email preview: certificate cancelled notification |
| `historical-certificate-details.njk` | Read-only historical year detail |
