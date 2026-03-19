---
created: 2026-03-19T20:13:26.756Z
title: Design periodic reminder emails and trigger UI
area: ui
files:
  - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
  - app/views/v3/certificates-of-compliance/email-organisation.njk
  - app/routes/v3/certificates-of-compliance.js
  - app/docs/COC_REQUIREMENTS.md:R24
---

## Problem

R24 requires periodic reminders to producers/schemes before the 31 January deadline. The existing email workflow includes a "Reminder" template for individual sends, but there is no design for how regulators trigger reminders at scale or what the reminder emails look like at different stages of the compliance cycle.

## Solution

Two parts:
1. **Draft example reminder emails** for key stages:
   - Pre-deadline (e.g., December — obligations approaching, ensure PRNs acquired)
   - Approaching deadline (e.g., mid-January — submit CoC by 31 January)
   - Post-deadline (e.g., February — deadline passed, certificate still required)

2. **Design the trigger UI** — how regulators initiate reminders:
   - Bulk send from portfolio view (select multiple orgs, send reminder)
   - Individual send from detail page (existing email flow)
   - Scheduled/automated option (system sends at set dates)
   - Consider whether regulators need to review/approve before bulk send
