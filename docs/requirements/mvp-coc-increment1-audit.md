# Increment 1 (MVP) Business Requirements Audit — Certificates of Compliance

**Prototype version:** v3/mvp  
**Audit date:** 1 April 2026  
**Auditor:** Business Analyst review of v3/mvp implementation  
**Scope:** Requirements 1, 2, 3, 4, 6, 14–24, 27, 28 from the Increment 1 specification

---

## Summary

Of the 18 requirements audited, 8 are fully testable in the prototype as-is, 7 are partially implemented with gaps, and 3 are not implemented at all. The biggest outstanding gaps are: the public register page (Req 27), a persistent audit log with timestamps (Req 28), and a resubmission-specific flow covering Reqs 17 and 19. The pre-submission email templates exist as static previews but are not wired to real organisation data (Reqs 1, 2, 3).

---

## Detailed requirement audit

| Req | Requirement | Data support | Route / page | Logic gaps | Testable? |
|-----|-------------|-------------|--------------|------------|-----------|
| 1 | Auto-email to producer/CSO advising CSOC deadline approaching if at risk | Partial — `contact.email`, `obligationPercent`, `materials` exist in `certificates.json`; `needsAttention()` function in `coc-utils.js` defines the trigger condition (below 50% with < 3 months to deadline) | Static preview page: `email-nearly-met-deadline.njk`, `email-reminder-prn-purchase.njk`, `email-prns-not-accepted.njk`. No route wires these to real org data — placeholder text `[organisation name]`, `[approved person email]` | (a) No route populates the email template with real cert data. (b) No trigger mechanism or send action. (c) `needsAttention()` exists in utils but is not called from any MVP route. (d) The 5-email library covers templates but the `at risk` targeting logic is unconnected. | Partially — template content and layout testable; data population and trigger logic not testable |
| 2 | View producer/CS's progress towards meeting recycling obligations | Full — `materials[].obligationTonnes`, `materials[].acquiredTonnes`, `obligationPercent` (computed), `breakdown` (computed) present | `certificates.njk` (not-submitted tab shows `%` tags per cert); `certificate-details.njk` (material obligations table via `detail-materials.njk`); overview dashboard variants (`certificates--charts-overview`, `--stats-overview`, `--cards-overview`, `--doughnut`) | No gap in core functionality. The not-submitted tab sorts by lowest obligation met first, supporting prioritisation. | Yes — fully testable |
| 3 | View whether producer/CS has submitted their certificate/statement | Full — `submissionStatus` ("Submitted" / "Not submitted" / "Late"), `submissionDate` in `certificates.json` | Submitted / Not submitted tabs on `certificates.njk`; `certificate-details.njk` shows submission status tag and date | No gap. Late status is modelled and displayed. | Yes — fully testable |
| 4 | See list of pending submissions with: organisation, type, obligation (met/not met and %), submitted date, status | Full — all five columns present: `orgName`, `typeLabel`, `obligationStatus` + `obligationPercent`, `submissionDate`, `reviewStatus` | `certificates.njk` submitted tab; `submissions-tabs.njk` table renders all five columns with sortable headers | Minor: "status" column on the submitted tab shows only "Awaiting review" — there is no per-row variance. Resubmission flag visible as a tag on the org name, not a separate column. | Yes — fully testable |
| 6 | View each organisation's progress in % towards certificate/statement | Full — `obligationPercent` computed from materials by `getObligationPercent()` | Not-submitted tab of `certificates.njk` shows colour-coded `%` tags (green ≥100%, yellow ≥75%, orange ≥1%, red 0%); `certificate-details.njk` shows full material breakdown | No gap. Per-material shortfall in tonnes also shown on detail page. | Yes — fully testable |
| 14 | View individual declaration of compliance (met or not) | Full for submitted certs — `obligationStatus` (computed), `signer.name`, `submissionDate`. Partial: `submissionTime` referenced in the declaration text on `certificate-details.njk` line 182/184 but **`submissionTime` field does not exist in `certificates.json`** — will render blank | `certificate-details.njk` declaration section (lines 177–187); shows signer name, met/not-met statement, and signed date/time | `submissionTime` is missing from the data model. The declaration sentence reads "Signed [date] at [blank]." Also, `signer.signedDate` exists in the data but the declaration uses `cert.submissionDate` — these may differ. | Partially — declaration shows, but time is always blank; testable once `submissionTime` added to data |
| 15 | View required details of producer/CS on certificate | Partial — `orgName`, `orgId`, `typeLabel`, `companyNumber`, `signer.name`, `signer.role`, `signer.personType`, `contact.email`, `contact.phone` all present. `signer.signedDate` present but **`complianceYear` is present; regulator address or registration reference not in data** | `certificate-details.njk` summary list shows all above fields; CH link generated from `companyNumber` | (a) No compliance scheme data in `certificates.json` — all 1,665 records are `direct-producer`. A statement of compliance (CS type) cannot be tested without adding a compliance-scheme record. (b) `signer.personType` (Approved/Delegated) shown on monitoring state but not on the submitted state summary list — only `signer.name` and role shown. | Partially — direct producer certificate details fully testable; compliance scheme statements cannot be tested |
| 16 | Accept compliance/non-compliance | Full — `reviewStatus`, `reviewedBy`, `actionDate` written to session override on POST | `accept-certificate.njk` (GET confirm page); POST `/mvp/coc/accept-certificate` writes override; redirects to detail with success banner | Accept works for both met and not-met obligation status. No validation on the confirmation page (no error state if `orgId` missing). Email preview accessible via `email-accepted.njk` after accept. | Yes — fully testable |
| 17 | Accept resubmitted compliance/non-compliance | Partial — `resubmission` flag exists in session overrides; `previousCancellation` field referenced in enrichment | The submitted tab shows a "Resubmission" purple tag on the org row when `resubmission` is true. Accept action on detail page is the same flow as Req 16 | (a) **No seed data in `certificates.json` has `resubmission: true` or `previousCancellation`** — this state is only reachable via the time-machine simulation (`advance-deadline`), not directly. (b) The accept action for a resubmission does not differ from a first submission — no distinct confirmation or record of resubmission number. | Partially — reachable via time-machine, but no seeded scenario allows direct testing without running the simulation first |
| 18 | Reject compliance/non-compliance | Not implemented | No reject route, page, or data field. The `cancel-certificate` flow is the closest analogue and serves a similar purpose (sending the org back to resubmit), but is labelled "Cancel" not "Reject" throughout | (a) No `reject` reviewStatus value in data model or routes. (b) The prototype conflates "cancel" and "reject" — if business intent is that these are distinct actions, a new flow is required. (c) No "Rejected" tab on the list page. | No — not testable. **Key gap.** |
| 19 | Reject resubmitted compliance/non-compliance | Not implemented | Same as Req 18 — cancel flow is a proxy but no distinct resubmission rejection path exists | Same gaps as Req 18, compounded by no resubmission-specific data | No — not testable |
| 20 | Notify producer/CSO of rejection with reason | Partial — cancellation email template exists and shows reason and note | `email-cancelled.njk` renders a cancellation notification with reason category and free-text note. After cancel action, banner links to the email preview. The cancel POST route captures `cancel-reason` (3 predefined values) and `cancel-note` (free text, max 1,000 chars) | (a) Because Req 18 treats rejection as cancellation, the reason labels ("Data issue", "Incorrect signer", "Other") may not adequately cover rejection reasons. (b) No `Rejected` status terminology — email subject reads "cancelled", not "rejected". (c) No actual send mechanism — prototype shows preview only. | Partially — cancellation notification is testable; true rejection notification terminology not present |
| 21 | Cancel before accepted, with reason | Full — cancel form captures reason and note; cancel POST handler writes to session override | `cancel-certificate.njk` (reason radios + note textarea); POST `/mvp/coc/cancel-certificate`; `reviewStatus` set to "Cancelled" | Action is available from the sticky panel on the detail page when `reviewStatus === 'Pending'`. Warning text confirms notification will be sent. | Yes — fully testable |
| 22 | Cancel resubmitted before accepted, with reason | Partial — cancel action available on all pending certs including those with `resubmission: true` | Same cancel flow as Req 21; resubmission flag visible on detail page via `previousCancellation` summary card | Same data seed gap as Req 17 — no direct-access resubmission scenario in seed data. The cancel form does not adapt its content for a resubmission context (e.g., no "this is a second cancellation" warning). | Partially — reachable via time-machine only; no scenario-specific content |
| 23 | Notify of cancellation with reason (email) | Full — email preview populated with reason and note from session override | `email-cancelled.njk`; GET `/mvp/coc/email-cancelled` reads from `STATUS_OVERRIDES` session key; cancel success banner links to it; persistent link on detail page after cancellation | No gap in prototype terms. Template is populated with real org data (not placeholders). | Yes — fully testable |
| 24 | Cancel after previously accepted, with reason | Full — cancel action available from sticky panel when `reviewStatus === 'Accepted'` and `deadlinePassed` is false | `certificate-details.njk` sticky panel renders "Cancel submission" warning button for accepted certs (lines 213–226); same `cancel-certificate` flow used | (a) After deadline passes (`deadlinePassed === true`), the cancel button is hidden for accepted certs — deliberate design choice, but this means Req 24 cannot be tested in post-deadline state. (b) No audit distinction between "cancelled before accept" and "cancelled after accept" in the session override structure. | Yes — testable in pre-deadline state |
| 27 | Public register shows satisfactory CoC/SoC status | Not implemented | **No public register page exists anywhere in v3 or the broader prototype.** `email-accepted.njk` references "The public register will be updated" but no page implements this | (a) No `/public-register` route or view. (b) No `registerStatus` or equivalent field in `certificates.json`. (c) The accepted email references the register update as a future action but there is no prototype representation of the register itself. | No — not testable. **Key gap.** |
| 28 | Regulator ID, date, timestamp recorded | Partial — `reviewedBy` (regulator name from `currentUser.name`), `actionDate` (ISO date, no time) written to session override on accept and cancel | Session override stores: `reviewedBy`, `actionDate` (YYYY-MM-DD only). Displayed on detail page as "Actioned by" and "Action date" | (a) **No timestamp (time of day) recorded** — `actionDate` is date-only (`new Date().toISOString().split('T')[0]`), discarding the time component. (b) No persistent audit log — data lives only in session and is lost on session expiry. (c) `regulatorId` (a formal ID rather than just a display name) is not captured — only `currentUser.name`. (d) The regulator's team or organisation is not recorded. (e) No activity log in MVP (exists only in the exploration prototype). The FEATURE-GAPS.md notes this as a known gap referencing Req 20 (audit). | Partially — date and regulator name recorded; timestamp and persistent log missing |

---

## Cross-cutting gaps

### Compliance scheme data absent

All 1,665 records in `certificates.json` are `type: "direct-producer"`. There are zero compliance-scheme records. Requirements that explicitly mention "CS" (compliance scheme) — Reqs 1, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24 — cannot be tested for the statement-of-compliance (SoC) variant. The doc-type conditional logic (`"Certificate" if cert.type != "compliance-scheme" else "Statement"`) is implemented throughout the templates but cannot be exercised.

**Action needed:** Add at least 2–3 compliance-scheme records to `certificates.json` (one submitted/pending, one not submitted, one accepted) to make the SoC path testable.

### `submissionTime` missing from data

`certificate-details.njk` line 182 renders `cert.submissionTime` in the declaration text. This field does not exist in `certificates.json`. The declaration sentence will always read "Signed [date] at ." until the field is added.

**Action needed:** Add `submissionTime` (e.g. `"09:34:00"`) to submitted certificate records in `certificates.json`.

### Resubmission scenario not directly accessible

`resubmission: true` and `previousCancellation` are only applied via the `advance-deadline` time-machine simulation. There is no seed certificate in a resubmission state that researchers can navigate to directly. This makes testing Reqs 17, 19, and 22 dependent on first running the simulation.

**Action needed:** Add one or two seed records to `certificates.json` with `submissionStatus: "Submitted"`, `reviewStatus: "Pending"`, `resubmission: true`, and a populated `previousCancellation` object.

### Rejection vs cancellation conflation

Requirements 18 and 19 use the term "reject", while the prototype exclusively uses "cancel". If these are genuinely distinct actions in the business process (e.g., cancel = send back for correction before deadline; reject = formal refusal after deadline), the prototype does not model the distinction. This needs a business decision before building.

**Action needed:** Confirm with the product owner whether "reject" and "cancel" are the same action or distinct. If distinct, a new `reject` flow and `Rejected` status value are required.

---

## Requirement status summary

| Status | Count | Requirements |
|--------|-------|-------------|
| Fully testable | 8 | 2, 3, 4, 6, 16, 21, 23, 24 |
| Partially testable | 7 | 1, 14, 15, 17, 20, 22, 28 |
| Not implemented | 3 | 18, 19, 27 |

---

## Recommended actions (prioritised)

1. **Add compliance-scheme seed records** — unblocks SoC testing across all individual submission requirements.
2. **Add `submissionTime` to submitted certificate records** — fixes the broken declaration sentence (Req 14).
3. **Add resubmission seed records** — enables direct testing of Reqs 17, 22 without the simulation.
4. **Build a public register page** — required for Req 27; a simple filtered table of accepted certificates would suffice as a prototype.
5. **Add timestamp to audit fields** — change `actionDate` capture to retain time of day (`new Date().toISOString()` without splitting); display as date + time on detail page (Req 28).
6. **Resolve reject vs cancel terminology** — take a product decision and either rename "cancel" to "reject" or build a separate reject flow (Reqs 18, 19).
