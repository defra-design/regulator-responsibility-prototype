# Phase 21: Organisation Notes and Email - Context

**Gathered:** 2026-03-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can track progress on organisations through notes and send templated emails for guidance, reminders, and queries — building an activity timeline per organisation. The certificate detail page is restructured with MoJ sub-navigation to accommodate the growing number of sections.

</domain>

<decisions>
## Implementation Decisions

### Notes structure and types
- Notes use **action-linked types**: Conversation, Query raised, Decision made, Reminder sent — each gets a distinct tag in the activity log
- Note fields: **type radio + body text only** — no subject line. The type tag serves as categorisation, body captures detail
- Primary use case is recording producer contact (especially phone calls and other non-email interactions). Email is the primary contact method; phone is important and secondary
- **Add note** triggered from a button on the certificate detail page (alongside Approve, Query, Email org)
- Single-page flow, no confirmation step — select type, write note, save. Redirects to detail page with success banner

### Email template system
- **4 templates** matching the CoC workflow stages: Guidance (explaining obligations), Reminder (deadline approaching/passed), Query (requesting specific information), Warning (non-compliance escalation)
- Templates are **pre-filled and fully editable** — template loads default content in a textarea, regulator can edit any part before sending. Template is a starting point, not a locked message
- **Check/confirm step** before "sending": select template → edit content → check your email (summary) → confirm send → success banner on return
- **Email flow replaces the Phase 19 contact-producer flow** — the existing contact form (method radio + free text) is replaced by template selection + editable content + confirm. One flow, not two
- Regulators can still **record phone calls** via the "Add note" feature with type "Conversation" — this covers the secondary non-email contact recording need

### Activity timeline unification
- Notes and sent emails appear in the **same activity log** that Phase 19 built — all entry types (notes, emails, queries, approvals, cancellations) in one reverse-chronological timeline with distinct tag colours per type
- Activity log becomes its own **MoJ sub-navigation section** on the detail page

### Detail page restructure (MoJ sub-navigation)
- Certificate detail page restructured with **MoJ sub-navigation** with 4 sections: **Materials** (first/default), **Signer**, **History**, **Activity**
- Materials is the first sub-nav item — the core decision data regulators need
- **Action buttons sit above the sub-nav**, always visible regardless of which section is active. Buttons: Approve, Query, Email organisation, Add note
- This restructure moves the page from a long single-scroll layout to sectioned navigation

### Claude's Discretion
- Tag colours for note types in the activity log (Conversation, Query raised, Decision made, Reminder sent)
- Email template default content wording
- Exact MoJ sub-navigation implementation (section anchors vs page reload)
- How the "Add note" form is styled (radio group for type + character count textarea)
- Success banner wording for notes vs emails
- Seed note data content and distribution across orgs

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Certificate of compliance domain
- `docs/COC_REQUIREMENTS.md` — Functional requirements COC-NOTE-01 through COC-EMAIL-04
- `docs/COC_PROTOTYPING_BRIEF.md` — Design principles, audit trail requirement ("Every decision, query, and status change must be recorded")
- `docs/COC_PROCESS_MAP.md` — Regulator stages including query handling, enforcement context

### Existing v3 certificate infrastructure
- `app/routes/v3/certificates-of-compliance.js` — Route handlers including Phase 19 contact-producer flow (to be replaced by email flow), activity log session storage
- `app/views/v3/certificates-of-compliance/certificate-details.njk` — Detail page to be restructured with MoJ sub-nav
- `app/views/v3/certificates-of-compliance/contact-producer.njk` — Existing contact form (to be replaced)
- `app/views/v3/includes/certificates-of-compliance/activity-log.njk` — Activity log include (to be extended with note and email entry types)

### Component reference
- `docs/MOJ_FRONTEND.md` — MoJ Frontend v8 sub-navigation component reference

### Prior patterns
- `app/routes/v2/notes.js` — v2 notes pattern (session storage, single-page form, success banner)
- `app/data/notes.json` — v2 seed notes data structure

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `activity-log.njk`: Phase 19 include — already renders Contact, Query, Cancel, Approve entries with tag colours. Extend with Note and Email entry types
- `v2 notes.js`: Session-based note storage pattern — adapt for v3 with type field instead of subject
- `coc-status-overrides` session key: Stores activity log entries alongside status changes — extend to store note and email entries
- `contact-producer.njk` + route: Existing contact form — replace with email template flow

### Established Patterns
- Session flag pattern: POST sets flag → redirect → GET reads and clears flag (all v3 actions)
- `govukCharacterCount` for free-text areas in action flows
- `govukRadios` for type selection (inline for binary, stacked for multiple options)
- Auto-capture of `currentUser` from session for recording who performed an action
- Check/confirm pattern used in Phase 18 query and cancel flows

### Integration Points
- Restructure `certificate-details.njk` from single-scroll to MoJ sub-navigation with 4 sections
- Move action buttons above sub-nav in detail page header
- Replace `contact-producer.njk` with new email flow templates (select template → edit → check → confirm)
- Add "Add note" GET/POST routes in `certificates-of-compliance.js`
- Create `add-note.njk` template
- Create email flow templates: `email-organisation.njk`, `email-check.njk`
- Extend `activity-log.njk` to render Note and Email entry types with appropriate tags
- Add seed note/email data to certificates.json or session initialisation

</code_context>

<specifics>
## Specific Ideas

- The key note type is from contacting the producer — notes primarily record outreach and conversations, not internal memos
- Email is the primary contact method; phone is important and secondary. The email flow (templated, with confirm step) handles the primary path. The "Add note" with type "Conversation" handles the secondary path (recording phone calls)
- The MoJ sub-navigation restructure keeps the detail page manageable as it grows — Materials stays front and centre as the decision data, Activity gets its own dedicated section

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 21-organisation-notes-and-email*
*Context gathered: 2026-03-18*
