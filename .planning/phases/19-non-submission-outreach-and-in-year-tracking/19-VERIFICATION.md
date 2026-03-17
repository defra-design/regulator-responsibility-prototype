---
phase: 19-non-submission-outreach-and-in-year-tracking
verified: 2026-03-17T18:15:00Z
status: passed
score: 13/13 must-haves verified
re_verification: false
---

# Phase 19: Non-submission, Outreach, and In-Year Tracking Verification Report

**Phase Goal:** Regulators can identify non-submitters, record outreach, handle late submissions, and monitor during-year PRN obligation progress — all within the same certificate list interface
**Verified:** 2026-03-17T18:15:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Tracking tab shows all orgs from certificates.json with submission status tags (Not submitted / Late / Submitted) instead of RAG tags | VERIFIED | `certificates-of-compliance.njk` line 203-212 renders `Not submitted` (red), `Late` (orange), `Submitted` (green) tags per `org.submissionStatus`; `getTrackingData()` in routes uses `certificates.json` as primary source |
| 2 | Non-submission count summary replaces behind-on-obligations count | VERIFIED | Routes line 326 counts `submissionStatus === 'Not submitted'`; template line 186-189 renders "N organisations have not submitted" |
| 3 | Submission status filter group (Submitted, Not submitted, Late) works on tracking tab | VERIFIED | `filter-tracking.njk` lines 76-105 have `coc-tracking-submission-status` checkboxes; `coc-filtering.js` `filterCocTrackingOrgs` filters via statusMap; routes call `filterCocTrackingOrgs` at line 323 |
| 4 | Needs attention tag appears on orgs with <50% acquired and <3 months to deadline | VERIFIED | `coc-utils.js` exports `needsAttention(aggregatedPercent, referenceDate)` returning true when both conditions met; `getTrackingData` sets `needsAttention` per org; template lines 210-213 render yellow "Needs attention" tag |
| 5 | Needs attention filter checkbox works on tracking tab | VERIFIED | `filter-tracking.njk` lines 107-121 have `coc-tracking-needs-attention` checkbox; `coc-filtering.js` filters orgs where `org.needsAttention === true`; `clearCocTrackingFilters` deletes both new session keys |
| 6 | Contact action link appears in tracking tab table rows | VERIFIED | `certificates-of-compliance.njk` lines 217-219 render `<a href="/v3/certificates-of-compliance/contact-producer?orgId=...">Contact</a>` per row |
| 7 | Regulator can record a contact attempt from the detail page or tracking tab | VERIFIED | Contact GET/POST routes at `/certificates-of-compliance/contact-producer`; form has email/phone radio and character count textarea; POST validates both fields and appends to `coc-activity-log` |
| 8 | Activity log on detail page shows all interactions in reverse chronological order | VERIFIED | `activity-log.njk` uses `for entry in activityLog \| reverse`; renders type-coloured tags (Contact=turquoise, Query=purple, Cancel=red, Approve=green); all four action POST handlers (approve, query, cancel, contact) write to `coc-activity-log` session |
| 9 | Activity log replaces Phase 18 separate query/cancel detail sections | VERIFIED | `certificate-details.njk` line 184 includes `activity-log.njk`; grep for "Query details" and "Cancellation details" returns no matches — old sections removed |
| 10 | Late submissions show Late tag on review tab and are sorted last | VERIFIED | `certificates-of-compliance.njk` line 105 renders orange Late tag next to submission date; `getReviewCertificates` sort at lines 97-107 uses 3-tier sort (auto-approve first, late last) |
| 11 | Scenario mode toggle adds extra late submissions and shows a banner | VERIFIED | Routes lines 296-303 check `?scenario=late-submissions` and `?scenario=clear`; `getReviewCertificates` receives `scenarioActive` and converts up to 2 Not submitted orgs to Late; `certificates-of-compliance.njk` lines 18-23 render scenario notification banner |
| 12 | Contact success banner appears on detail page after recording outreach | VERIFIED | Routes lines 506-507 check `coc-just-contacted` flag and clear after read; `certificate-details.njk` line 45 renders `showContactBanner` notification banner |
| 13 | Contact button available on all cert states | VERIFIED | `certificate-details.njk` lines 141, 158, 166, 174 show "Contact producer" button in Pending, Queried, Not submitted, and Approved/Cancelled states |

**Score:** 13/13 truths verified

---

## Required Artifacts

### Plan 01 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/lib/coc-utils.js` | needsAttention helper function | VERIFIED | `needsAttention(40, new Date('2025-12-01'))` returns `true`; `needsAttention(60, new Date('2025-12-01'))` returns `false`; exported in module.exports |
| `app/lib/coc-filtering.js` | Extended tracking tab filters | VERIFIED | `getCocTrackingFilterValues` returns `selectedSubmissionStatuses` and `selectedNeedsAttention`; `filterCocTrackingOrgs` applies both filters; `clearCocTrackingFilters` deletes both session keys |
| `app/routes/v3/certificates-of-compliance.js` | Merged tracking data via getTrackingData | VERIFIED | `getTrackingData` function exists (2 occurrences); imports `needsAttention` from coc-utils; routes module loads without error |
| `app/views/v3/certificates-of-compliance/certificates-of-compliance.njk` | Tracking tab with submission status tags and contact links | VERIFIED | "Not submitted" tags, "Late" tags, "Needs attention" tags, contact links, nonSubmissionCount summary, scenario banner all present |
| `app/views/v3/includes/certificates-of-compliance/filter-tracking.njk` | Extended filter panel | VERIFIED | `coc-tracking-submission-status` checkbox group (3 items); `coc-tracking-needs-attention` checkbox |

### Plan 02 Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `app/views/v3/certificates-of-compliance/contact-producer.njk` | Contact producer form | VERIFIED | File exists; has `govukRadios` (contact-method, email/phone), `govukCharacterCount` (contact-notes, maxlength 1000), `govukInsetText` with reminder, hidden orgId input, "Record contact" button, error summary, back link, cancel link |
| `app/views/v3/includes/certificates-of-compliance/activity-log.njk` | Reusable activity log include | VERIFIED | File exists; `for entry in activityLog \| reverse`; renders Contact (turquoise), Query (purple), Cancel (red), Approve (green) tags; shows method for Contact, queried materials for Queried, resubmission for Cancelled |
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | Detail page with activity log, contact button, late tag, contact banner | VERIFIED | Includes `activity-log.njk`; "Contact producer" in 4 button states; showContactBanner conditional; Late tag with orange styling |
| `app/routes/v3/certificates-of-compliance.js` | Contact GET/POST routes, activity log, scenario toggle | VERIFIED | GET and POST `/contact-producer` routes exist; `coc-activity-log` written by all 4 action types; `coc-scenario-late` toggle; late sort; `activityLog`, `showContactBanner`, `scenarioActive` passed to detail template |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `app/routes/v3/certificates-of-compliance.js` | `app/lib/coc-utils.js` | needsAttention import | WIRED | Line 27-30 destructure import; `needsAttention` called in `getTrackingData` |
| `app/routes/v3/certificates-of-compliance.js` | `app/lib/coc-filtering.js` | filterCocTrackingOrgs | WIRED | `getCocTrackingFilterValues` and `filterCocTrackingOrgs` imported and called at lines 322-323 |
| `app/views/v3/certificates-of-compliance/certificate-details.njk` | `app/views/v3/includes/certificates-of-compliance/activity-log.njk` | include directive | WIRED | Line 184: `{% include version + "/includes/certificates-of-compliance/activity-log.njk" %}` |
| `app/routes/v3/certificates-of-compliance.js` | contact-producer.njk | res.render for contact form | WIRED | GET route renders `version + '/certificates-of-compliance/contact-producer'` |
| `app/routes/v3/certificates-of-compliance.js` | coc-activity-log session key | session storage for activity entries | WIRED | Written in approve (line 573), query (line 649), cancel (line 703), contact (line 761) POST handlers; read and passed to detail template at line 529 |

---

## Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| COC-NSUB-01 | Plan 01 | "Not submitted" tab or filter state on certificate list page | SATISFIED | Tracking tab shows Not submitted tags and filter; `getTrackingData` includes non-submitted orgs from certificates.json |
| COC-NSUB-02 | Plan 02 | Regulator can record outreach attempt (date, method, response) | SATISFIED | Contact producer form captures method (email/phone) and notes; POST appends to `coc-activity-log` with date and user |
| COC-NSUB-03 | Plan 02 | Non-submitters with outreach show history on list and detail page | SATISFIED | Activity log on detail page; tracking tab contact link; outreach entries visible in `activityLog` array passed to detail template |
| COC-NSUB-04 | Plan 02 | Late submissions from non-submitters enter review flow with "Late" indicator | SATISFIED | Late tag on review tab (orange, sorted last); Late tag on detail page header; scenario mode converts non-submitters to Late |
| COC-TRACK-01 | Plan 01 | During-year PRN obligation progress view showing orgs behind on acquiring PRNs | SATISFIED | Tracking tab merges PRN obligation data (aggregatedPercent, worstStatus) with certificate data; progress column shows "X% acquired" |
| COC-TRACK-02 | Plan 01 | Orgs needing reminding flagged based on obligation progress | SATISFIED | `needsAttention` flags orgs with <50% acquired and <3 months to deadline; yellow "Needs attention" tag on tracking tab; filter checkbox works |
| COC-SCEN-01 | Plan 02 | Toggleable "late submissions" scenario mode activatable via session | SATISFIED | `?scenario=late-submissions` sets `coc-scenario-late` session flag; `?scenario=clear` removes it; converts up to 2 non-submitters to Late at read time; banner shown when active |

**Orphaned requirements:** None. All 7 requirement IDs declared in plan frontmatter and all are covered.

---

## Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `certificate-details.njk` | 19 | Comment says "placeholders" | Info | Section heading comment only — actual banner logic follows immediately at line 21. Not a code stub. |

No blockers or warnings found.

---

## Human Verification Required

### 1. Contact form flow end-to-end

**Test:** From the tracking tab, click "Contact" for a non-submitted org. Fill in email/phone radio and notes. Submit.
**Expected:** Redirect to detail page with "Outreach recorded for [org name]" success banner. Activity log section shows new Contact entry with method and notes.
**Why human:** Session-based banner display and dynamic activity log rendering cannot be fully verified statically.

### 2. Scenario mode in user research

**Test:** Navigate to the certificate list and append `?scenario=late-submissions` to the URL. Check review tab.
**Expected:** Blue "Scenario mode" notification banner appears. Up to 2 organisations that previously showed "Not submitted" now show as "Late" with a submission date of "3 February 2026" and an orange Late tag.
**Why human:** Dynamic data transformation at read time — static analysis confirms the code path exists but not the visual outcome.

### 3. Needs attention filter accuracy

**Test:** With current date set to December 2025 (within 3 months of 31 Jan 2026 deadline), check tracking tab for orgs with less than 50% PRN obligation acquired.
**Expected:** Yellow "Needs attention" tag appears for qualifying orgs. "Needs attention" checkbox filter reduces list to those orgs only.
**Why human:** Threshold logic depends on reference date and real PRN obligation data — functional correctness requires live data traversal.

---

## Gaps Summary

No gaps found. All 13 observable truths verified, all 9 artifacts exist and are substantive, all 5 key links are wired, all 7 requirements are satisfied. Commits `e6e443c`, `7efb3cb`, `5db7aae`, `ef9f9d2` all exist in git history.

---

_Verified: 2026-03-17T18:15:00Z_
_Verifier: Claude (gsd-verifier)_
