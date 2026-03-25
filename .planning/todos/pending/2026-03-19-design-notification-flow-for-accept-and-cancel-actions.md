---
created: 2026-03-19T20:13:26.756Z
title: Design notification flow for accept and cancel actions
area: ui
files:
  - app/views/v3/mvp/coc/email-accepted.njk
  - app/views/v3/mvp/coc/email-cancelled.njk
  - app/routes/v3/mvp-coc.js
  - app/views/v3/mvp/coc/ITERATIONS.md
  - app/docs/COC_REQUIREMENTS.md:R11
---

## Problem

R11 requires producers to be notified on cancellation (with reason). Regulators need to see what email the producer receives as part of the action flow.

## Progress (25 Mar 2026)

- **Cancellation email preview: DONE** — GOV.UK Notify-style template at `email-cancelled.njk` with route. Linked from cancel success banner and persistently at bottom of detail page.
- **Acceptance email preview: CODE READY** — Template at `email-accepted.njk` with route in `mvp-coc.js`. Not linked from UI yet — deferred to iteration 2 (see `ITERATIONS.md`). Met/not-met variants included.

## Remaining

- Link accepted email preview from detail page (iteration 2 — just add link, code is ready)
