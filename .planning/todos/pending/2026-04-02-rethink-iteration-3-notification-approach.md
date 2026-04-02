---
created: 2026-04-02T12:58:28.413Z
title: Rethink iteration 3 notification approach
area: ui
files:
  - app/views/index.njk
  - app/views/v3/m2/notifications/sent-history.njk
  - app/views/v3/m3/allocation/notifications.njk
  - app/routes/v3/m2-notifications.js
  - app/views/v3/mvp/coc/email-reminder-prn-purchase.njk
---

## Problem

Iteration 3 currently prototypes a manual bulk notification flow where team leads select a scenario, review recipient counts, and trigger sends. However, the 4 email templates (PRN purchase reminder, obligation met not submitted, PRNs not accepted, nearly met deadline) are event-driven by nature — they should fire automatically based on system state rather than requiring manual team lead action.

The current approach conflates two distinct notification patterns:
1. **Manual bulk sends** — team lead decides when and who to notify (current prototype)
2. **Event-based automated emails** — system triggers emails when conditions are met (e.g. obligation met but no certificate submitted)

The iteration 3 description on the index page now flags this as an open design question, and the email templates have been blanked out as placeholders pending content design.

## Solution

Redesign the notification iteration to clearly separate and explore both approaches:
- Define which scenarios are truly automated (system-triggered) vs manual (team lead-triggered)
- Consider whether the prototype needs to show both patterns or pick one
- Rethink the sent history view — does it show automated sends, manual sends, or both?
- Explore what the team lead's role is in an automated notification world (monitoring, overrides, escalation?)
- Content design needed for all 4 email templates regardless of trigger approach
