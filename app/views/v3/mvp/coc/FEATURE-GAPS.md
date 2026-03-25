# Feature gap report: MVP vs Exploration (CoC)

## List page

| Feature | MVP | Exploration | Gap |
|---|---|---|---|
| Tab navigation (review/not submitted/completed) | Yes | Yes | -- |
| Search by name or ID | Yes | Yes | -- |
| Tab counts with notification badges | Yes | Yes | -- |
| Sortable table columns | Yes | Yes | -- |
| Batch checkbox selection | No | Yes | **Gap** |
| "Assign to me" action bar | No | Yes | **Gap** |
| Assigned to / Actioned by column | No | Yes | **Gap** |
| Contact link on in-progress tab | No | Yes | **Gap** |
| Pagination | No | Yes | **Gap** |
| Scenario mode (late submissions toggle) | No | Yes | Design exploration only |
| Assignment success banner | No | Yes | **Gap** |
| Deadline passed banner | Yes | No | MVP only |
| CSV export (not submitted, post-deadline) | Yes | No | MVP only |

## Certificate detail page

| Feature | MVP | Exploration | Gap |
|---|---|---|---|
| Summary list with key cert info | Yes | Yes | -- |
| Obligation status tags (met/not met) | Yes | Yes | -- |
| Material obligations breakdown table | Yes | Yes | -- |
| Accept / Cancel actions | Yes | Yes | -- |
| Notification banners (accept/cancel) | Yes | Yes | -- |
| Monitoring state (not submitted orgs) | Yes | Yes | -- |
| Declaration section (inset text) | Yes | No | MVP only |
| Sticky action panel (bottom bar) | Yes | No | MVP design choice |
| Sub-navigation (materials/signer/history/activity) | No | Yes | **Gap** |
| Signer/approved person details section | No | Yes | **Gap** |
| Companies House validation (officer lookup) | No | Yes | **Gap** |
| Signer mismatch warning | No | Yes | **Gap** |
| Compliance history (prior years) | No | Yes | **Gap** |
| Activity log (timestamped entries) | No | Yes | **Gap** |
| Contact button (email organisation) | No | Yes | **Gap** |
| Add note button | No | Yes | **Gap** |
| Contact/note/email success banners | No | Yes | **Gap** |
| Cancellation reason summary card | Yes | No | MVP only |

## Workflows (pages that only exist in exploration)

| Feature | Exploration pages | Description |
|---|---|---|
| Email flow (3-step) | `email-organisation` → `email-edit` → `email-check` | Template selection, edit subject/body, review and send |
| Add note | `add-note` | Subject + body with character count, error handling |
| Contact producer | `contact-producer` | Phone contact details + link to add note |

## Shared lib features used

| Feature | MVP | Exploration |
|---|---|---|
| `coc-utils.js` (obligation status, material breakdown) | Yes | Yes |
| `coc-filtering.js` (6-dimension filtering) | No | Yes |
| Companies House signer validation | No | Yes |
| Activity log seed data in `certificates.json` | No | Yes |

---

## Iteration plan: closing the gaps

Three iterations to bring MVP to parity, ordered by user value.

### Iteration 1 — Case management basics

Add to MVP detail page: sub-navigation, signer details section, compliance history section. These are read-only data displays that require no new workflows, just includes and route data.

- Copy/adapt the 3 includes (`detail-signer.njk`, `detail-history.njk`, `activity-log.njk`) into `mvp/coc/includes/`
- Add `?section=` query param routing to the MVP detail GET handler
- Add sub-navigation markup to `certificate-details.njk`
- Pull signer and history data from `certificates.json` (already available)

### Iteration 2 — Communication tools

Add email flow and add note to MVP. These are the core regulator actions beyond accept/cancel.

- Copy the 3 email pages (`email-organisation`, `email-edit`, `email-check`) and `add-note` into `mvp/coc/`
- Add POST route handlers to `mvp-coc.js` (adapt from exploration routes)
- Wire activity log entries from these actions into session
- Add Contact + Add note buttons to the detail page

### Iteration 3 — List page enhancements

Add assignment and batch operations to the MVP list page.

- Add checkbox column + select-all JS to the table
- Add "Assign to me" form/action bar
- Add "Assigned to" column on review/in-progress tabs
- Add pagination support
- Consider whether CSV export (MVP-only) and the deadline banner should remain as differentiators

### To explore — Audit log for team leads

Regulators need an audit trail of actions taken on certificates (accept, cancel, notes, emails). Currently audit data is pulled from the system ad hoc. Explore whether team leads need an in-service audit log to review regulator activity — e.g. who actioned what, when, with what reason. Could surface as a per-certificate activity log (already in exploration) or a cross-cutting team activity view.

**Requirement:** COC_REQUIREMENTS.md #20 — regulator ID, date and timestamp recorded for auditing purposes.

### What to deliberately leave out

- The 6 filter variants — these are design explorations, not features. Pick the winner and apply it later.
- Scenario mode — testing-only tool, not needed in MVP.
- Companies House validation — could be iteration 4 if signer checking proves valuable in user research.
