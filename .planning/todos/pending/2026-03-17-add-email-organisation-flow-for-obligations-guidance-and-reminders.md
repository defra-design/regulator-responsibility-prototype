---
created: 2026-03-17T08:30:27.228Z
title: Add email organisation flow for obligations guidance and reminders
area: ui
milestone: v2.0
files:
  - app/views/v3/organisation.njk
  - app/routes/v3/ (new email routes)
  - app/views/v3/email/ (new templates)
---

## Problem

**Milestone 2 (v3 views).** Regulators need to contact organisations during the CoC cycle to send guidance about their obligations, remind them of upcoming deadlines (e.g., CoC submission by 31 January), request missing information, or chase non-submissions. Currently there is no way in the prototype to initiate outbound communication with an organisation. This is a core regulator activity identified in the CoC process map — regulators send reminders, raise queries, and issue warnings throughout the annual cycle.

Key scenarios:
- Sending obligation guidance before the compliance year starts
- Reminding organisations of the 31 January CoC submission deadline
- Chasing organisations that haven't submitted their CoC
- Requesting clarification on submitted certificates
- Sending formal warnings about non-compliance

## Solution

Create an "email organisation" flow accessible from the organisation page:
1. Action link/button on organisation page to "Email organisation"
2. Email composition page with:
   - Pre-populated recipient (from organisation contact details)
   - Template selection (guidance, reminder, query, warning) with pre-filled content
   - Free-text editing of the email body
   - Option to attach/reference specific obligations or submissions
3. Confirmation/check page before "sending"
4. Record the sent email as a note/activity on the organisation timeline
5. Success banner on return to organisation page

This is a prototype — no actual emails sent. The flow simulates the regulator's email workflow and records the action for the activity history.
