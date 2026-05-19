# Phase 27: Bulk email notifications for producers - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-01
**Phase:** 27-bulk-email-notifications-for-producers
**Areas discussed:** Scenario selection UI, Recipient filtering and review, Email personalisation, Send confirmation and audit

---

## Scenario selection UI

| Option | Description | Selected |
|--------|-------------|----------|
| Scenario cards page | Dedicated page listing each scenario as a card with count badge and Send button | |
| Integrated into tabs | Send reminder button appears contextually within each tab | |
| Action menu on overview | Single Bulk actions button opening pick-scenario flow | |

**User's choice:** New "Send notifications" tab or section on the dashboard overview. Radio buttons to select scenario. All work in `v3/m2/` folder.
**Notes:** User wants this alongside existing Overview/Submissions navigation. Referenced `certificates--cards-overview` as entry point.

---

## Recipient filtering and review

| Option | Description | Selected |
|--------|-------------|----------|
| Preview list with deselect | Full MOJ multi-select table of matching producers with checkboxes | |
| Summary count only | Show count and type breakdown, no individual selection | ✓ |
| Middle ground | Summary count + expandable full list, no deselection | |

**User's choice:** Summary count only. System auto-filters based on selected scenario radio button. No manual recipient selection needed.
**Notes:** User clarified the email list is purely data-driven from the scenario triggers.

---

## Email personalisation

| Option | Description | Selected |
|--------|-------------|----------|
| Real data preview + editable | Show populated example, allow body editing | |
| Real data preview + fixed | Show populated example, no editing | |
| Template preview + fixed | Show template with placeholders, no editing | ✓ |

**User's choice:** Fixed pre-written templates only. Placeholders populated in production. Preview link available for team leads to check content before triggering.
**Notes:** No editing capability needed — just trigger and preview.

---

## Send confirmation and audit

| Option | Description | Selected |
|--------|-------------|----------|
| Success banner only | Notification banner after send | |
| Sent history log | Table of past sends on notifications tab | |
| Both + contacted flag | Banner, history log, and "Contacted" indicator on submissions | ✓ |

**User's choice:** All three — success banner, sent history log on notifications tab, and "Contacted" flag on submission detail page and submissions list table.
**Notes:** User specifically requested the contacted flag so caseworkers can see who has already been emailed.

---

## Claude's Discretion

- Route structure and session key naming for m2
- Layout of sent history table
- How "Contacted" flag is stored and displayed
- Whether notifications tab appears on all dashboard variants or just one

## Deferred Ideas

- Periodic/scheduled auto-triggered reminder emails
- Email body editing by team leads
- Individual email send from certificate detail page
