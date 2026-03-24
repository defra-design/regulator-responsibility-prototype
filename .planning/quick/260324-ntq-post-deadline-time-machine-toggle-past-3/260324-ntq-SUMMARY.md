---
type: quick-task-summary
plan: 260324-ntq
description: Post-deadline time machine toggle for v3 CoC MVP
completed: 2026-03-24
duration: 3min
tasks_completed: 2
tasks_total: 2
files_modified:
  - app/routes/v3/mvp-coc.js
  - app/views/v3/includes/footer.njk
  - app/views/v3/mvp/coc/certificates.njk
  - app/views/v3/mvp/coc/certificate-details.njk
commits:
  - hash: 53a0b22
    message: "feat(260324-ntq): add time machine routes and deadline toggle in footer"
  - hash: ce84ad9
    message: "feat(260324-ntq): add deadline banner and conditional action panel logic"
---

# Quick Task 260324-ntq: Post-deadline time machine toggle

**One-liner:** Session-based time machine toggle that simulates 31 Jan 2027 deadline passing, hiding cancel actions, showing info banners, and enabling CSV export of non-submitters.

## What was done

### Task 1: Time machine routes and footer toggle
- Added `DEADLINE_PASSED` session key to SESSION_KEYS object
- Added `deadlinePassed` flag to all 5 `res.render()` calls (certificates, certificate-details, accept-certificate, cancel-certificate)
- Created POST `/mvp/coc/advance-deadline` route that sets session flag and redirects to list
- Created GET `/mvp/coc/export-not-submitted` route that builds and serves CSV with headers: Organisation name, Organisation ID, Type, Obligation status, Obligations met (%)
- Added collapsible "Prototype tools" details component above footer with "Advance past deadline" secondary button, hidden once activated

### Task 2: Conditional UI behaviour
- Added blue info notification banner ("The submission deadline of 31 January 2027 has passed.") on certificates list and certificate-details pages
- Added "Export list (CSV)" download link on the not-yet-submitted tab (only when deadline passed and tab has data)
- Modified sticky action panel: post-deadline pending certs show accept only (no cancel), post-deadline accepted certs show no action panel
- Pre-deadline behaviour is completely unchanged

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED
