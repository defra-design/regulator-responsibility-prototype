# Exploration — Archived early-stage design variants

**Status:** Archived (superseded by main/ and dashboard/ implementations)

**Entry point:** `/v3/certificates-of-compliance/exploration/certificates-of-compliance`

**Route file:** `app/routes/v3/certificates-of-compliance.js`

## Filter variants

These explored different approaches to filtering the certificates list before the current tab-based design was chosen:

| File | Variant | Description |
|------|---------|-------------|
| `certificates-of-compliance.njk` | Baseline | Original list layout |
| `certificates-of-compliance--minimal-filters.njk` | Minimal filters | Simplified filter controls |
| `certificates-of-compliance--moj-filters.njk` | MoJ filter pattern | MoJ-style side panel filters |
| `certificates-of-compliance--top-filters.njk` | Top filter bar | Horizontal filter bar above table |
| `certificates-of-compliance--task-filters.njk` | Task-based filters | Filters organised by task type |
| `certificates-of-compliance--unified-status.njk` | Unified status | Single combined status column |
| `certificates-of-compliance--receipt-decision.njk` | Receipt + decision | Two-stage status display |

## Workflow pages

Early versions of action flows (now implemented in main/):

| File | Purpose |
|------|---------|
| `certificate-details.njk` | Early detail page layout |
| `accept-certificate.njk` | Early accept flow |
| `cancel-certificate.njk` | Early cancel flow |
| `contact-producer.njk` | Contact producer flow (not carried forward) |
| `add-note.njk` | Add case note (not carried forward) |
| `email-organisation.njk` | Email compose screen |
| `email-edit.njk` | Email editor |
| `email-check.njk` | Email review before sending |
