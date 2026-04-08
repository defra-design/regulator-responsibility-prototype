# Version changelog

High-level record of what each prototype version explores and when changes were made. Useful for GDS assessments to show the design timeline and iteration history.

---

## v3 — Certificates of Compliance

**Created:** March 2026 | **Source:** v2

Regulator dashboard and certificate review — explore certificate acceptance, email notifications, case allocation, and regulator workflows for packaging data compliance across three milestone iterations.

| Date | Change |
|---|---|
| Mar 2026 | Initial version created from v2 |
| Mar 2026 | Built CoC list with tab-based navigation |
| Mar 2026 | Added 6 filter variant explorations (tabs, MoJ sidebar, top bar, unified status, receipt+decision, task-first, minimal) |
| Mar 2026 | Added certificate acceptance and cancellation workflows |
| Mar 2026 | Added email organisation 3-step flow (template selection, edit, review and send) |
| Mar 2026 | Added per-certificate activity log with seed data |
| Mar 2026 | Added Companies House signer validation (async, cached in session) |
| 23 Mar 2026 | Removed query concept from v3 CoC |
| 25 Mar 2026 | Added email notification previews to MVP (accepted and cancelled) |
| 25 Mar 2026 | Added MVP regulator index with self-contained navigation |
| 25 Mar 2026 | Security hardening — CSV escape, XSS sanitisation, input validation |
| 26 Mar 2026 | MVP CoC redesign — shared includes, email templates, detail page improvements |
| 26 Mar 2026 | Split CoC certificates into 4 tabs — submitted, not submitted, accepted, cancelled |
| 26 Mar 2026 | Added dashboard exploration variants — half-doughnut charts, big-stat cards, progress cards |
| 27 Mar 2026 | Added full doughnut chart variant with interactive tooltip and colour swatches |
| 27 Mar 2026 | Added sub-nav variants for dashboard views (overview/submissions split) |
| 27 Mar 2026 | Scaled certificates data to 1,665 entries and extracted shared submissions tabs include |
| 28 Mar 2026 | Created milestone 2 (m2) — bulk email notification templates and contacted tags |
| 28 Mar 2026 | Created milestone 3 (m3) — case allocation, distribute settings, ad-hoc assign |
| 29 Mar 2026 | Replaced email template content with placeholder text |
| 30 Mar 2026 | Added pagination to certificate tables across mvp, m2, and m3 |
| 2 Apr 2026 | Reduced certificates to 1,211 entries (Environment Agency volume) |
| 2 Apr 2026 | Added tab count badges and refactored to compliant/non-compliant categories |
| 2 Apr 2026 | Added regulator index pages for m2 and m3 milestones |
| 7 Apr 2026 | Reorganised v3 folder — moved mvp, m2, m3 into certificates-of-compliance/ |
| 7 Apr 2026 | Phase banner now shows on all v3 pages via layout override |
| 7 Apr 2026 | Split org ID into own table column, resubmission tag moved to submitted column |
| 7 Apr 2026 | Added sortable obligation column on all tabs, increased pagination to 50 per page |
| 7 Apr 2026 | Split status summary into own summary list on certificate details |
| 7 Apr 2026 | Redesigned cancel flow — 3 pre-written template reasons, check your answers page |
| 7 Apr 2026 | Changed notification banners from success to important style |
| 8 Apr 2026 | Updated cancel banner with email view link, inline submission date with tag |

---

## v2 — Caseworking experiment

**Created:** March 2026 | **Source:** v1

Exploring work allocation within RPD to reduce reliance on grey IT.

| Date | Change |
|---|---|
| Mar 2026 | Initial version created from v1 |
| Mar 2026 | Built caseworker dashboard with task grouping, allocation display, and SLA tracking |
| Mar 2026 | Added team lead management overview with work allocation and auto-distribution |
| Mar 2026 | Added role-based access control (team lead / caseworker) with role selection |
| Mar 2026 | Added approve/reject/query flows for 4 submission types |
| Mar 2026 | Added organisation detail page with variants (default, v2 layout, tabbed experiment) |
| Mar 2026 | Added chase workflow — single and bulk message composition |
| Mar 2026 | Added notes feature (single-page add flow) |
| Mar 2026 | Added Companies House person validation (5 states) |

---

## v1 — Release 17

**Created:** February 2026 | **Source:** baseline

Initial changes to registration submissions and the beginnings of small UI and content improvements.

| Date | Change |
|---|---|
| Feb 2026 | Initial version created from baseline |
| Feb 2026 | Added registration submission management with filtering and status tracking |
| Feb 2026 | Added packaging data submissions with accept/reject flows |
| Feb 2026 | Added approved person applications with accept/reject and reason capture |
| Feb 2026 | Added organisation details submissions with accept/reject flows |
| Feb 2026 | Added change organisation and approved persons — multi-step search, view, remove, nominate |
| Feb 2026 | Added team member management (add with email, account type selection) |
| Feb 2026 | Added experimental filter variant for registration list |
| 7 Apr 2026 | Added closed loop recycling registration details page with packaging waste fee line item |
| 7 Apr 2026 | Updated application fee to £2,842 across all versions |

---

## baseline — Baseline

**Created:** January 2026

Documents the as-is process for regulators. Forms the baseline to iterate on based on user and business needs.

| Date | Change |
|---|---|
| Jan 2026 | Initial baseline version created |
| Jan 2026 | Registration submission list with basic filtering (org name/ID, type, status, year) |
| Jan 2026 | Organisation registration detail view (type, address, CH link, payments) |
| Jan 2026 | Team management page (list members, add by email) |
| Jan 2026 | Language selector (English/Welsh) |
