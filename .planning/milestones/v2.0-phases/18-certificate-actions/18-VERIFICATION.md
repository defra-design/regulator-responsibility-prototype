---
phase: 18-certificate-actions
verified: 2026-03-17T15:00:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
---

# Phase 18: Certificate Actions Verification Report

**Phase Goal:** Regulators can approve, query, or cancel certificates with appropriate notes capture, and see status changes reflected immediately using v3's session flag pattern
**Verified:** 2026-03-17T15:00:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth                                                                                  | Status     | Evidence                                                                                      |
|----|----------------------------------------------------------------------------------------|------------|-----------------------------------------------------------------------------------------------|
| 1  | Regulator can click Approve on a pending certificate and see a confirm page            | VERIFIED | `approve-certificate.njk` exists; GET route renders it with cert and orgId                   |
| 2  | After confirming approval, regulator sees success banner with updated Approved status  | VERIFIED | POST sets `coc-just-approved` flag; detail route reads flag, deletes it, passes `showApprovalBanner`; banner text present in detail template |
| 3  | Actioned certificate moves from review tab to completed tab on list page               | VERIFIED | `getReviewCertificates` excludes overridden certs; `getCompletedCertificates` adds them; list route passes `sessionOverrides` to both |
| 4  | Certificates with all obligations met sorted first on review tab                      | VERIFIED | `enriched.sort()` in `getReviewCertificates` puts `isAutoApprove` certs first (unchanged from Phase 16) |
| 5  | Regulator can query a certificate by selecting materials and providing a reason        | VERIFIED | `query-certificate.njk` has `govukCheckboxes` with `queried-materials` and `govukCharacterCount` with `query-reason` |
| 6  | Not-met materials are pre-selected on the query form                                   | VERIFIED | GET query route builds `checkboxItems` with `checked: m.status === 'not-met'`                 |
| 7  | Regulator can cancel a certificate with a reason and re-submission option              | VERIFIED | `cancel-certificate.njk` has `cancel-reason` character count field and `resubmission` inline radios |
| 8  | Query/cancel details appear on the detail page after action                            | VERIFIED | `actionData` passed from detail route; `certificate-details.njk` renders "Query details" and "Cancellation details" summary lists |
| 9  | Queried certificates show Approve and Cancel buttons for re-review                     | VERIFIED | `{% elif cert.reviewStatus == 'Queried' %}` block in detail template shows Approve + Cancel buttons |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `app/routes/v3/certificates-of-compliance.js` | GET/POST handlers for approve, query, cancel; session override mechanism | VERIFIED | All 6 handlers present (lines 466-597); `coc-status-overrides` session key; `sessionOverrides` parameter in both helper functions |
| `app/views/v3/certificates-of-compliance/approve-certificate.njk` | Confirm page with green button and cancel link | VERIFIED | Contains heading "Are you sure you want to approve", single `govukButton`, cancel link, no radios |
| `app/views/v3/certificates-of-compliance/query-certificate.njk` | Query form with material checkboxes and character count reason | VERIFIED | `govukCheckboxes` with `queried-materials`, `govukCharacterCount` with `query-reason` 500 char, "Which materials are you querying?" legend |
| `app/views/v3/certificates-of-compliance/cancel-certificate.njk` | Cancel form with reason field and re-submission radio | VERIFIED | `govukCharacterCount` with `cancel-reason`, `govukRadios` with `resubmission` inline, warning button |
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | Action buttons, action details section, updated banners | VERIFIED | `govuk-button-group` present; `approve-certificate?orgId=`, `query-certificate?orgId=`, `cancel-certificate?orgId=` hrefs; "Query details" and "Cancellation details" headings; email notification note in all three banners |

---

### Key Link Verification

| From | To | Via | Status | Details |
|---|---|---|---|---|
| `approve-certificate` POST handler | `coc-just-approved` session flag | `req.session.data['coc-just-approved'] = orgId` | WIRED | Line 486 in routes file; detail route reads and clears flag at lines 432-438 |
| `getReviewCertificates` helper | `coc-status-overrides` session data | `overrides[cert.orgId]` check excludes actioned certs | WIRED | Lines 52-63; list route passes `sessionOverrides` at line 239, 248 |
| `certificate-details.njk` action buttons | approve/query/cancel GET routes | `href` links with `?orgId=` query param | WIRED | Lines 110, 114, 119 in detail template contain `approve-certificate?orgId=`, `query-certificate?orgId=`, `cancel-certificate?orgId=` |
| `certificate-details.njk` action details section | `actionData` from session overrides | `actionData.reviewStatus` conditionals | WIRED | Lines 140, 160 render Query details and Cancellation details sections from `actionData` |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|---|---|---|---|---|
| COC-ACT-01 | 18-01 | Approve action — session flag set, redirect with success banner | SATISFIED | POST sets `coc-just-approved`, redirects to detail; banner renders on return |
| COC-ACT-02 | 18-02 | Query action — notes form with material checkboxes and reason | SATISFIED | `query-certificate.njk` with pre-selected not-met checkboxes and 500-char reason |
| COC-ACT-03 | 18-02 | Cancel action — notes form with reason and re-submission option | SATISFIED | `cancel-certificate.njk` with reason field and inline yes/no radios |
| COC-ACT-04 | 18-01 | Certificates with all obligations met sorted first on review tab | SATISFIED | Sort logic in `getReviewCertificates` puts `isAutoApprove` certs first |
| COC-ACT-05 | 18-01 & 18-02 | After any action, status change visible on detail page | SATISFIED | Session override applied in detail route; `cert.reviewStatus` updated before render |
| COC-ACT-06 | 18-01 | Updated status on list page after action | SATISFIED | `getReviewCertificates` excludes overridden pending certs; `getCompletedCertificates` includes them with new status |
| COC-ACT-07 | 18-02 | Query/cancel reason shown on detail page | SATISFIED | "Query details" and "Cancellation details" summary list sections in `certificate-details.njk` |

All 7 requirement IDs from PLAN frontmatter are satisfied. No orphaned requirements detected — REQUIREMENTS.md traceability table maps COC-ACT-01 through COC-ACT-07 to Phase 18 (lines 347-353).

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|---|---|---|---|---|
| None found | — | — | — | — |

Scanned all 5 modified/created files for TODO/FIXME, `return null`, placeholder comments, and console-only handlers. No blockers or warnings identified.

Note: The approve POST handler hardcodes `actionDate: '17 March 2026'` rather than computing a dynamic date. This is acceptable for a prototype using fixed mock data — it mirrors the approach taken throughout the codebase.

---

### Human Verification Required

The following items cannot be confirmed programmatically:

#### 1. Checkbox pre-selection renders correctly

**Test:** Navigate to a certificate where some materials are "not met". Click Query. Verify that not-met material checkboxes arrive pre-checked and met-material checkboxes arrive unchecked.
**Expected:** Not-met materials pre-selected; met materials unchecked; shortfall tonnage in label text.
**Why human:** `checked: true` is set in route data but Nunjucks checkbox rendering requires visual confirmation.

#### 2. Tab filtering works after action

**Test:** Approve a pending certificate. Return to the list page. Verify the certificate is gone from the Review tab and appears in the Completed tab with "Approved" status.
**Expected:** Certificate absent from Review tab; present in Completed tab with green "Approved" tag.
**Why human:** Session state interaction across page navigations requires live browser testing.

#### 3. Queried certificate re-review path

**Test:** Query a certificate, return to detail page, verify Approve and Cancel buttons appear (not Query). Click Approve and complete the approval.
**Expected:** After query: two buttons (Approve, Cancel). After approval from queried state: success banner, status shows "Approved", no action buttons.
**Why human:** Multi-step session state flow requires browser walkthrough.

---

### Gaps Summary

No gaps. All 9 observable truths are verified, all 5 artifacts pass all three levels (exists, substantive, wired), all 4 key links are confirmed wired, and all 7 requirement IDs are satisfied. The phase goal is achieved.

---

_Verified: 2026-03-17T15:00:00Z_
_Verifier: Claude (gsd-verifier)_
