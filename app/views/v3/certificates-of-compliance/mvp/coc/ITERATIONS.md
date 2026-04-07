# MVP iterations — Certificates of compliance

Tracks which features ship in each iteration of the MVP prototype. Use this to know what to show in demos and what's coming next.

---

## Iteration 1 — Core review workflow (shipped)

The minimum needed for regulators to review and action submitted certificates.

| Feature | Page | Req | Status |
|---|---|---|---|
| Certificate list with 3 tabs (awaiting review, not submitted, completed) | `certificates.njk` | 2, 15 | Done |
| Search by organisation name or ID | `certificates.njk` | — | Done |
| Sortable table columns (including by met/not met) | `certificates.njk` | 16 | Done |
| Tab counts with notification badges | `certificates.njk` | — | Done |
| Certificate detail page with summary list | `certificate-details.njk` | 1, 5, 6 | Done |
| Obligation status tags (met/not met) | `certificate-details.njk` | 1, 5 | Done |
| Material obligations breakdown table | `includes/detail-materials.njk` | 1 | Done |
| Declaration section (inset text, met/not met) | `certificate-details.njk` | 5 | Done |
| Contact details on certificate (email, phone) | `certificate-details.njk` | 6 | Done |
| Accept certificate workflow | `accept-certificate.njk` | 7, 8 | Done |
| Cancel certificate with reason and note | `cancel-certificate.njk` | 9, 10 | Done |
| Resubmission tag and previous cancellation card | `certificate-details.njk` | 8, 10 | Done |
| Cancellation email preview (GOV.UK Notify style) | `email-cancelled.njk` | 11 | Done |
| Monitoring state for not-submitted orgs | `certificate-details.njk` | 2 | Done |
| Success banners after accept/cancel | `certificate-details.njk` | — | Done |
| Deadline passed banner | `certificates.njk` | — | Done |
| Advance deadline simulation (time machine) | POST route | — | Done |
| CSV export of not-submitted orgs (post-deadline) | GET route | — | Done |

---

## Iteration 2 — Planned

Features to add in the next iteration, ordered by user value.

| Feature | Req | Notes |
|---|---|---|
| Accepted email preview (GOV.UK Notify style) | 11 | Code ready at `email-accepted.njk` + route in `mvp-coc.js` — just needs linking from detail page |
| Signer/approved person details section | 6 | Adapt `detail-signer.njk` from exploration |
| Compliance history (prior years) | — | Adapt `detail-history.njk` from exploration |
| Sub-navigation on detail page (materials, signer, history) | — | Add `?section=` routing |

---

## Iteration 3 — Communication tools

| Feature | Req | Notes |
|---|---|---|
| Email organisation flow (template select, edit, send) | 3 | 3-step flow from exploration |
| Add note to certificate | — | Subject + body, recorded in activity log |
| Activity log (timestamped entries per certificate) | 20 | Adapt from exploration |

---

## Iteration 4 — List page enhancements

| Feature | Req | Notes |
|---|---|---|
| Batch checkbox selection + assign to me | — | From exploration |
| Assigned to column on review/in-progress tabs | — | From exploration |
| Pagination | — | For large certificate lists |
| Filter panel (pick winning variant from exploration) | 17 | 7 variants explored — choose one |

---

## To explore

| Feature | Req | Notes |
|---|---|---|
| Audit log for team leads | 20 | Currently pulled ad hoc — explore in-service audit view |
| Companies House signer validation | — | Async officer lookup, signer mismatch warning |
| Public register updates | 18 | Out of scope for MVP |
| Download certificate as PDF | 14 | TBC |
