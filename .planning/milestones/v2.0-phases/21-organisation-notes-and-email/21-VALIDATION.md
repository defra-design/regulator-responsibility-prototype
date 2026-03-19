---
phase: 21
slug: organisation-notes-and-email
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-18
---

# Phase 21 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual testing (prototype — no automated tests) |
| **Config file** | none |
| **Quick run command** | `npm run dev` then manual browser testing |
| **Full suite command** | Manual walkthrough of all flows |
| **Estimated runtime** | ~5 minutes |

---

## Sampling Rate

- **After every task commit:** `npm run dev` + manual browser test of modified flow
- **After every plan wave:** Full walkthrough of all 4 sub-nav sections + both flows
- **Before `/gsd:verify-work`:** Complete flow walkthrough with all certificate states
- **Max feedback latency:** 60 seconds (page reload)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 21-01-01 | 01 | 1 | COC-NOTE-01 | manual-only | Browser: click Add note, select type, enter text, save | N/A | ⬜ pending |
| 21-01-02 | 01 | 1 | COC-NOTE-02 | manual-only | Browser: check Activity section shows entries in order | N/A | ⬜ pending |
| 21-01-03 | 01 | 1 | COC-NOTE-03 | manual-only | Browser: visit detail page, check Activity section has entries | N/A | ⬜ pending |
| 21-02-01 | 02 | 1 | COC-EMAIL-01 | manual-only | Browser: click Email organisation, select template, continue | N/A | ⬜ pending |
| 21-02-02 | 02 | 1 | COC-EMAIL-02 | manual-only | Browser: verify template content loads, edit, check summary | N/A | ⬜ pending |
| 21-02-03 | 02 | 1 | COC-EMAIL-03 | manual-only | Browser: send email, check Activity section for Email entry | N/A | ⬜ pending |
| 21-02-04 | 02 | 1 | COC-EMAIL-04 | manual-only | Browser: complete email flow, verify banner on return | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. Prototype project uses manual testing only — no test framework to set up.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Add note with type selection | COC-NOTE-01 | Prototype — no automated test framework | Click "Add note" from certificate detail page, select type radio, enter text in textarea, click "Save note", verify redirect to detail page with success banner |
| Timeline displays notes reverse-chronologically | COC-NOTE-02 | Visual ordering requires browser inspection | Check Activity sub-nav section, verify most recent entry appears first |
| Seed data populates activity log | COC-NOTE-03 | Requires visual confirmation of realistic data | Visit multiple certificate detail pages, verify Activity section has pre-populated entries |
| Email template selection | COC-EMAIL-01 | Multi-step flow requires browser navigation | Click "Email organisation", verify 4 template radios, select one, click Continue |
| Email edit and check step | COC-EMAIL-02 | Form interaction with pre-populated content | Verify template content pre-populates, edit subject/body, continue to check page, verify summary list |
| Sent emails in timeline | COC-EMAIL-03 | Requires completing full flow then checking timeline | Complete email send, return to detail page, check Activity section for new Email entry |
| Success banner after email | COC-EMAIL-04 | Session-based banner display | Complete email flow, verify green success notification banner on return |

---

## Validation Sign-Off

- [ ] All tasks have manual verification instructions
- [ ] Sampling continuity: manual check after every task commit
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
