---
created: 2026-03-19T20:13:26.756Z
title: Design notification flow for accept and cancel actions
area: ui
files:
  - app/views/v3/certificates-of-compliance/approve-certificate.njk
  - app/views/v3/certificates-of-compliance/cancel-certificate.njk
  - app/routes/v3/certificates-of-compliance.js
  - app/docs/COC_REQUIREMENTS.md:R21
---

## Problem

R21 requires producers to be notified on acceptance, cancellation (with reason), or query. The query notification is covered by the email workflow (Phase 21). However, the approve and cancel flows currently update status and show a success banner to the regulator but do not show what notification the producer will receive. The regulator needs to see a confirmation of the email that will be sent to the producer/scheme as part of the action.

## Solution

Two things to design:
1. **Confirmation screen** — after approving or cancelling, show the regulator a summary of the notification that will be sent to the producer (recipient, subject, body). Similar to the email-check page in the existing email workflow.
2. **Email templates** — draft acceptance and cancellation email content. Cancellation already captures a "note to organisation" in the cancel form — this should feed into the email template. Acceptance needs a standard confirmation template.
