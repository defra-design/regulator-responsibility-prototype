# Phase 24: Accept and cancel actions - Context

**Gathered:** 2026-03-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Regulators can accept or cancel compliance declarations from the certificate detail page. Covers first submissions and resubmissions, cancel-before and cancel-after acceptance. Cancellation includes a reason and note, with warning that the organisation will be notified. Audit trail (REG-02) records regulator ID and timestamp for each action.

No allocation, no notes, no email sending, no outreach, no filter changes.

</domain>

<decisions>
## Implementation Decisions

### Action triggers
- **D-01:** Accept and Cancel buttons appear on the detail page below the certificate summary, visible only when `reviewStatus === 'Pending'` (or `'Accepted'` for cancel-after-acceptance per ACTION-05)
- **D-02:** Accept is a green primary button. Cancel is a red warning-style button. Both link to separate confirmation pages.
- **D-03:** After action completes, redirect back to the detail page with a green `govukNotificationBanner` success banner. Buttons disappear since status has changed.

### Cancel flow
- **D-04:** One cancel flow for all cancellation types (before acceptance, after acceptance, resubmissions) — same page, same form
- **D-05:** Simplified cancellation reasons (3 radios): "Data issue", "Incorrect signer", "Other"
- **D-06:** Character count text area for note to the organisation (this will be included in the notification)
- **D-07:** `govukWarningText` on the cancel page: "Cancelling this submission will send a notification to the organisation explaining the reason."

### Accept flow
- **D-08:** Simple confirmation page: "Are you sure you want to accept this [certificate/statement] for [org name]?" with Accept button and Cancel link back to detail page

### Resubmission handling
- **D-09:** After cancellation, the certificate's `reviewStatus` resets to `'Pending'` (simulating producer resubmission). It reappears in the "Awaiting review" tab.
- **D-10:** Resubmitted certificates show a visual indicator (tag or badge) so regulators know it's not a first submission. Track resubmission state in session overrides.

### Audit trail (REG-02)
- **D-11:** Each accept/cancel action records regulator ID (from `currentUser`), date, and timestamp in the session override object. This satisfies REG-02 without requiring a database.

### Success banners
- **D-12:** Accept success: "Certificate accepted" / "Statement accepted" (using docType)
- **D-13:** Cancel success: "Submission cancelled" (matches exploration pattern)

### Claude's Discretion
- Session override data structure for tracking resubmission state and action history
- Exact button placement and styling within the detail page layout
- How to visually distinguish resubmitted certificates (tag text, colour)
- Whether to add the action timestamp to the detail page summary list after an action

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Exploration action pages (pattern source — adapt, do NOT copy wholesale)
- `app/views/v3/certificates-of-compliance/accept-certificate.njk` — Accept confirmation page pattern
- `app/views/v3/certificates-of-compliance/cancel-certificate.njk` — Cancel form with radios and character count
- `app/routes/v3/certificates-of-compliance.js` lines 988-1090 — Accept and cancel route handlers with session override pattern

### MVP files to extend
- `app/routes/v3/mvp-coc.js` — Route module to add accept/cancel handlers. Already has `SESSION_KEYS.STATUS_OVERRIDES` and `enrichCertificates` with override application.
- `app/views/v3/mvp/coc/certificate-details.njk` — Detail page to add action buttons (currently has no buttons per Phase 23 D-10)

### Shared libraries
- `app/lib/coc-utils.js` — `getObligationStatus`, `getMaterialBreakdown`

### Product requirements
- `app/docs/COC_REQUIREMENTS.md` — Business requirements 7-12, business rules 6-8, 10
- `.planning/REQUIREMENTS.md` — ACTION-01 through ACTION-06, REG-02

### Phase 22/23 context
- `.planning/phases/22-mvp-scaffold-and-data-foundation/22-CONTEXT.md` — Session namespace D-08
- `.planning/phases/23-certificate-list-and-detail-pages/23-CONTEXT.md` — Detail page structure, no-action-buttons D-10

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `enrichCertificates` in `mvp-coc.js`: Already applies session overrides to `reviewStatus`, `reviewedBy`, `reviewDate` — Phase 24 just needs to write to `SESSION_KEYS.STATUS_OVERRIDES`
- `accept-certificate.njk` exploration template: Simple confirmation page, directly adaptable
- `cancel-certificate.njk` exploration template: Radios + character count, adapt reasons list

### Established Patterns
- Session override pattern: `req.session.data['mvp-coc-status-overrides'][orgId] = { reviewStatus, reviewedBy, actionDate }`
- Success banner pattern: Set session flag → redirect → read flag → display banner → delete flag
- POST → session store → redirect (never render from POST)
- `docType` / `docTypeLower` variables for Certificate vs Statement distinction

### Integration Points
- Detail page needs accept/cancel buttons added (was intentionally excluded in Phase 23)
- Route module needs 4 new handlers: GET/POST accept, GET/POST cancel
- Success banner flags need adding to SESSION_KEYS
- List page tab counts update automatically via `enrichCertificates` reading overrides

</code_context>

<specifics>
## Specific Ideas

- Cancel reasons simplified to 3 options ("Data issue", "Incorrect signer", "Other") with the free-text note carrying the detail
- Resubmitted certificates should have a visible indicator so regulators know this isn't a first-time submission
- Warning text on cancel page makes the notification consequence clear before the regulator commits

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 24-accept-and-cancel-actions*
*Context gathered: 2026-03-24*
