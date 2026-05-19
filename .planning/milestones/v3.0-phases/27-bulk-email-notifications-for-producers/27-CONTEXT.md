# Phase 27: Bulk email notifications for producers - Context

**Gathered:** 2026-04-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Team leads can trigger pre-written bulk email campaigns to producers based on certificate/obligation data scenarios. The feature lives on the dashboard overview as a new "Send notifications" tab or section, with sent history and a "Contacted" flag on individual submissions.

All work in `app/views/v3/m2/` and `app/routes/v3/m2/` (new milestone 2 folder).

</domain>

<decisions>
## Implementation Decisions

### Scenario selection
- **D-01:** Radio buttons present the available email scenarios — user picks one, system auto-filters matching producers
- **D-02:** Scenarios map to the 4 existing email templates: obligation met but not submitted, PRNs not accepted, near deadline need to purchase PRNs, reminder to purchase PRNs

### Recipient handling
- **D-03:** No individual recipient selection or deselection — system filters automatically based on scenario criteria
- **D-04:** Summary count only shown to team lead (e.g. "This will email 247 producers") with breakdown by type

### Email content
- **D-05:** Fixed pre-written templates only — no editing by team lead
- **D-06:** Placeholders (`[approved person name]`, `[organisation name]`, etc.) populated automatically in production
- **D-07:** Preview link available so team lead can check the email content before triggering

### Confirmation and audit
- **D-08:** Success notification banner after send (e.g. "Email sent to 247 producers")
- **D-09:** Sent history log on the notifications tab — shows scenario, count, date, and who triggered it
- **D-10:** "Contacted" flag visible on individual submission detail page and on the submissions list table

### Location and navigation
- **D-11:** New "Send notifications" tab or section on the dashboard overview pages (alongside Overview / Submissions)
- **D-12:** All new files in `v3/m2/` folder structure — separate from MVP work

### Claude's Discretion
- Route structure and session key naming for m2
- How the "Contacted" flag is stored (session override pattern like existing status overrides)
- Layout of the sent history table
- Whether notification tab shows on all dashboard variants or just one

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Email templates (existing design artefacts)
- `app/views/v3/mvp/coc/email-obligation-met-not-submitted.njk` — Met obligations, not submitted CoC
- `app/views/v3/mvp/coc/email-prns-not-accepted.njk` — Purchased PRNs but not accepted
- `app/views/v3/mvp/coc/email-nearly-met-deadline.njk` — Near deadline, need to purchase PRNs
- `app/views/v3/mvp/coc/email-reminder-prn-purchase.njk` — General PRN purchase reminder
- `app/views/v3/mvp/coc/includes/email-preview.njk` — Reusable email preview macro

### Requirements
- `app/docs/COC_REQUIREMENTS.md` — "As a regulator, I can bulk email those at risk of non-compliance" listed as not yet built

### Existing patterns
- `app/routes/v3/mvp-coc.js` — enrichCertificates(), getCertificatesRenderData(), session override pattern
- `app/views/v3/mvp/coc/includes/submissions-tabs.njk` — Shared tab navigation include
- `app/views/v3/mvp/coc/certificates--cards-overview.njk` — Dashboard overview variant (entry point)

### Prior bulk action patterns
- `app/views/v2/chase/bulk-chase.njk` — v2 bulk chase pattern
- `app/views/v2/chase/bulk-review.njk` — v2 bulk review pattern

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `emailPreview` macro — renders email preview with to/subject fields and GOV.UK styling
- `enrichCertificates()` — already calculates obligationStatus, obligationPercent, material breakdown per cert
- `getCertificatesRenderData()` — shared helper returning filtered/counted tab data
- `submissions-tabs.njk` — shared include for tab navigation with badges
- `progress-dashboard-*.njk` — 4 dashboard overview component variants

### Established Patterns
- Session override pattern (`mvp-coc-status-overrides`) — extends certificate data without mutating JSON
- Success banner pattern — set session flag in POST, display and clear in GET
- Tab navigation with `mojNotificationBadge` counts
- Route handlers use `getCertificatesRenderData()` for shared data logic

### Integration Points
- New "Send notifications" tab integrates with existing sub-navigation (Overview / Submissions)
- "Contacted" flag would extend the session overrides object per orgId
- Sent history would need a new session key for the log array
- New routes under `/v3/m2/` with own router registration in `app/routes.js`

</code_context>

<specifics>
## Specific Ideas

- Entry point is the dashboard overview page (e.g. `certificates--cards-overview`)
- The notification scenarios should show live recipient counts based on current certificate data
- Preview link opens the existing email template page so team leads can check wording
- "Contacted" tag should be visible both in the table row and on the detail page

</specifics>

<deferred>
## Deferred Ideas

- Periodic/scheduled reminder emails (auto-triggered on a schedule) — separate from manual bulk send
- Email editing/customisation by team leads — kept as fixed templates for now
- Individual email send from certificate detail page — exists in concept but not part of bulk flow

### Folded Todos
- "Add email organisation flow for obligations guidance and reminders" — directly covered by this phase
- "Design periodic reminder emails and trigger UI" — trigger UI covered, periodic scheduling deferred

### Reviewed Todos (not folded)
- "Design notification flow for accept and cancel actions" — relates to accept/cancel emails, not bulk outreach
- "Add CSV export to CoC portfolio view" — unrelated to email

</deferred>

---

*Phase: 27-bulk-email-notifications-for-producers*
*Context gathered: 2026-04-01*
