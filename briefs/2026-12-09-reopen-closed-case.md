---
title: Opening a closed case to action
status: draft
started: 2026-12-09
area: v4 allocation, every workflow (registration, packaging data, approved people, CSoC)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Opening a closed case to action

## 1. Context and goal

- **Problem and trigger:** A decided case is held by no one (`briefs/2026-12-02-action-only-assigned-cases.md`), and only the holder can action a case. So a case that is closed but still has an action, such as cancelling a granted registration or an accepted CSoC, has no clear way to be taken and actioned. While deciding where Assign to me shows on details pages, the user left completed cases off: "leave off completed cases as we need to create a brief around the concept of opening a closed case to action" (user, 9 Dec 2026, in `briefs/2026-12-09-assign-to-me-on-details-pages.md`).
- **Who:** [to ask]
- **User needs:** [to ask]
- **Evidence:** User, 9 Dec 2026. [More to ask]
  - 13 Dec 2026: v4 now follows the case management backend (`briefs/2026-11-26-case-management-model.md`). In the backend a decided case is final: it cannot be assigned, unassigned or actioned, and a cancellation after acceptance is a second case of its own type, which nothing creates yet (`app/docs/cdp-across-journeys/audits/v4-against-production-code.md` R01, R02). The Completed tab will have no Assign actions for anything accepted. User, verbatim: "i think we need to explore how to re-open and cancel a case based on this".
- **Outcomes:** [to ask]
- **Done looks like:** [to ask]
- **In scope:**
- **Out of scope:**
- **Constraints:** v4 only.
- **Data:** [to ask]
- **Decisions already made:** Completed cases show no Assigned to row on details pages until this brief decides otherwise (user, 9 Dec 2026). Changed for certificates and registration: a completed one someone holds shows the row, with no link. Packaging data keeps no row, as an accepted submission cannot be cancelled (user, 11 Dec 2026). As a stopgap, any user can transfer an approved person application to another regulator once it is auto accepted, without taking it first. One that needs manual checks can only be transferred while it is pending, as the checks can be done before accepting. New approved people are released first, and for now are treated as having no other applications, so what a transfer does to a pending delegated person is not covered. The transfer has a check page before it happens, and lands on the approved people list with the existing banner (user, 11 Dec 2026).
  - 14 Dec 2026: the details page of a closed case that can still be cancelled has Assign to me and Unassign in its Assigned to row, as a pending case does. This applies to an accepted certificate and to a granted original registration while it can be cancelled (no open re-submission). Cancelled certificates, refused and cancelled registrations, and re-submissions are unchanged. Packaging data and approved people are not applicable, as neither can be cancelled once decided. User, verbatim: "This is because users will need to search for a submission to then take action if the completed tab is long." and "in effect this is the UI for reopening a case to action". Commits `82830e13`, `d37bd40b`, `8d7c7ff8`. This replaces, for these cases, the 11 Dec rule of a row with no link. It is at odds with the 13 Dec backend evidence above (a decided case cannot be assigned or unassigned): this brief resolves that.
- **Assumptions:**

**Clarity:** [not yet scored]

## 2. Scenarios

## 3. Approach

## 4. Content

Only the transfer stopgap so far (user, 11 Dec 2026).

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Transfer check page (new) | Browser tab title | [Heading] - {orgName} - GOV.UK | Placeholder, in the shape of `reject-application-check.content.md` pageTitle |
| Transfer check page | Back link | Back | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | H1 | [Heading] | Placeholder |
| Transfer check page | Row: organisation | Organisation | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | Row: the regulator | [Label] | Placeholder |
| Transfer check page | Row: the reason | [Label] | Placeholder |
| Transfer check page | Change links on the regulator and reason rows | Change | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |
| Transfer check page | Change links' hidden text | [Hidden text] | Placeholder |
| Transfer check page | Button | [Button label] | Placeholder |
| Transfer check page | Link beside the button, to the organisation page | Cancel | Existing: `app/views/v4/approved-persons/reject-application-check.content.md` |

## 5. Plan

## 6. Verification

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
