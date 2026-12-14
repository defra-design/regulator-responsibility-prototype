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
- **Out of scope:** the Reg 32(3) notice and the Reg 32(5) message, for registration and CSoC: the regulator already sends these by email (user, 14 Dec 2026, Approach Q3).
- **Constraints:** v4 only.
- **Data:** [to ask]
- **Decisions already made:** Completed cases show no Assigned to row on details pages until this brief decides otherwise (user, 9 Dec 2026). Changed for certificates and registration: a completed one someone holds shows the row, with no link. Packaging data keeps no row, as an accepted submission cannot be cancelled (user, 11 Dec 2026). As a stopgap, any user can transfer an approved person application to another regulator once it is auto accepted, without taking it first. One that needs manual checks can only be transferred while it is pending, as the checks can be done before accepting. New approved people are released first, and for now are treated as having no other applications, so what a transfer does to a pending delegated person is not covered. The transfer has a check page before it happens, and lands on the approved people list with the existing banner (user, 11 Dec 2026).
  - 14 Dec 2026: the details page of a closed case that can still be cancelled has Assign to me and Unassign in its Assigned to row, as a pending case does. This applies to an accepted certificate and to a granted original registration while it can be cancelled (no open re-submission). Cancelled certificates, refused and cancelled registrations, and re-submissions are unchanged. Packaging data and approved people are not applicable, as neither can be cancelled once decided. User, verbatim: "This is because users will need to search for a submission to then take action if the completed tab is long." and "in effect this is the UI for reopening a case to action". Commits `82830e13`, `d37bd40b`, `8d7c7ff8`. This replaces, for these cases, the 11 Dec rule of a row with no link. It is at odds with the 13 Dec backend evidence above (a decided case cannot be assigned or unassigned): this brief resolves that.
- **Assumptions:**

**Clarity:** [not yet scored]

## 2. Scenarios

From `business-analyst`, 14 Dec 2026. Read from the code only; nothing was walked in the running prototype. "Prototype today" says what the code does now. Lens: IF in flight, LC lifecycle, WHO who and nation, ED edges, DS downstream.

**Complexity: High.** The UI built on 14 Dec and the backend model disagree about a decided case, and Q1 decides about half the scenarios.

| # | Scenario | Expected | Source | Lens | Prototype today |
|---|---|---|---|---|---|
| S1 | A granted original is held for cancelling, then the producer re-submits, so a re-submission is open | It can no longer be cancelled. The holder is told why and has a way out. **Assumption:** the holder keeps it until they unassign it | `cdp-migration.js` `cancellable`; CLAUDE-REFERENCE.md "Domain rules"; user, 14 Dec | IF, LC | **Gap.** The row stays, both links and Cancel go, no message. Unassign only on the list |
| S2 | A holds an accepted certificate or granted registration; B opens it | B sees A's name and the holder message, cannot cancel. B can unassign A in one click, no confirmation | `allocation-layer.js` `registerDetailRoutes`; `briefs/2026-12-09-assign-to-me-on-details-pages.md`; `briefs/2026-12-02-action-only-assigned-cases.md` S4 | IF, WHO | Handled; one-click unassign is a known gap |
| S3 | The case is unassigned or reassigned while the holder is part way through cancelling | Confirm is refused, nothing saved, held reason cleared; the page says who holds it | `briefs/2026-12-02-action-only-assigned-cases.md` S1, S3; `cdp-migration.js` `regMayDecide` | IF | Handled there. **Not checked** for a case taken from Completed (`certificates-of-compliance.js` `canCancel`) |
| S4 | A certificate is held for cancelling; the producer re-submits, or someone else cancels it | No re-submission rule on certificates: cancel stays with the holder. If someone else cancels first, the holder's confirm is refused | `certificates-of-compliance.js` `canCancel`; `csoc-states.model.json` T4 | IF, LC | Handled by the status guard. **Not checked** for two tabs |
| S5 | 31 January passes, or the year rolls over, while a certificate is held | Cancelling an accepted certificate stays allowed after the deadline. The page must not invite a new certificate that cannot follow | `certificates-of-compliance.js` comment "cancelling after the deadline is allowed"; CSA-S-171; Reg 41(2) | IF | **Not checked** on this path |
| S6 | The case is off the Completed tab (registration keeps 12 months, certificates one year) | Found by search, taken from its details page. Search names the holder, no actions | User, 14 Dec; `briefs/2026-11-26-case-management-model.md` R11; CWM-02 | IF, ED | Handled once found. **Not checked** that search reaches every decided case |
| S7 | The case is taken, then never cancelled or released | Stays in Completed, naming the holder, until unassigned: nothing decided sits in a work tab (user, 13 Dec, case management brief Q3). **Not checked** whether it counts in Team workload | `allocation-layer.js` `tabFor`; user, 11 Dec; `briefs/2026-11-26-case-management-model.md` Q3, D2 | IF, DS | CSoC all users: handled, stays in Completed (`ad9a3798`). Registration: still moves to Assigned to me (later iteration there) |
| S8 | The holder cancels it | It is held by no one after. The record flips to Cancelled | `cdp-migration.js` cancel confirm; `certificates-of-compliance.js` cancel confirm; CSA-S-165 | IF, LC | Handled. **Gap against the backend:** one record flips in place; the backend wants a second record (Q1) |
| S9 | A registration is cancelled: obligations, scheme, open packaging data | Producer leaves the register, obligations cancelled; open packaging data stays with its holders; a scheme administrator is told | CLAUDE-REFERENCE.md "Domain rules"; Reg 32(5); PP-12; VAL-S-037 | IF, DS | **Not checked** |
| S10 | Reg 32(3): before cancelling, written notice of the decision, the reasons, and the date it takes effect. That date is no earlier than the appeal time limit (Schedule 11 paragraph 2 or 4) for a cancellation under 32(1) or 32(2)(a), or 5 working days after the notice under 32(2)(b). The notice also gives the right of appeal (Reg 104(1)(b)) and, under 32(1), any offence (Reg 115 or 118). Reg 32(4): no notice when the producer has died | Cancellation is not immediate | `app/docs/shared/guidance/epr-regs.md` lines 486–495 | LC | Out of scope: done by email outside the service (user, 14 Dec, Approach Q3) |
| S11 | A granted original has an Accepted re-submission, which is now the current record | Should the original still be cancellable? | CLAUDE-REFERENCE.md "Domain rules" | IF, LC | **Unclear.** `cancellable` only checks for an open re-submission (Q8) |
| S12 | The list's Completed offers Assign on every decided row; details only on cancellable ones | Refused, Rejected or Cancelled registrations, accepted packaging data and decided applications should not be assignable | VAL-S-071; CSA-S-149, CSA-S-150; `VERSION.md`; `briefs/2026-11-26-case-management-model.md` S8 | LC, ED | CSoC all users: handled, Completed has a checkbox only on Accepted rows (`ad9a3798`). Registration: **Gap**, list POSTs and `bulkPool` take any decided row (Q3) |
| S13 | A stale or typed POST assigns or unassigns a decided case that is not allowed | Refused, nothing changes | `briefs/2026-11-26-case-management-model.md` S7; R02 | IF, ED | CSoC all users: handled for Cancelled (`ad9a3798`). Registration: **Gap** on list POSTs; details routes are guarded |
| S14 | First release, all users | Everyone in their own nation sees Assign to me and Unassign on a case that can be cancelled, then Cancel once held | `briefs/2026-12-09-assign-to-me-on-details-pages.md` | WHO | Handled |
| S15 | Future release, admin user and basic user | Only the admin user takes a closed case. A basic user sees no row. By design | CLAUDE.md "Allocation"; `VERSION.md` | WHO | Handled |
| S16 | Another nation's case, opened by its address, then Assign to me | Not found | R13; `cdp-migration.js` registration find | WHO | Registration handled. CSoC: **Gap**, no nation check on its details routes |
| S17 | Unknown id, or a decided case with no allocation entry | Unknown: not found. No entry: unassigned | `briefs/2026-11-26-case-management-model.md` S20, Q9 | ED | **Gap:** v4 has no not-found view yet |
| S18 | A producer with two or more submissions, one decided one held | Only the clicked case moves | `allocation-layer.js` `save` | IF, ED | Handled for decided rows |
| S19 | A held registration is decided in v3 (shared state) | The v4 holder's Cancel goes as the status moved | `VERSION.md`; `briefs/2026-11-26-case-management-model.md` S29 | IF, DS | Handled |
| S20 | Activity log: taking a decided case, unassigning it, cancelling | A reader can tell "taken to cancel" from ordinary work; the cancellation has a reason on record | CWM-24; CA-14; `briefs/2026-12-11-record-assign-and-unassign.md` S4, S10 | DS | Certificates handled. Registration: **Gap** until that brief is built (Q4) |
| S21 | Completed, search and details for a held closed case | In Completed, as S7. Completed, search and details name the holder. Status stays Granted or Accepted; no new status | User, 11 and 13 Dec; `VERSION.md`; memory "allocation is kept distinct from review status"; `briefs/2026-11-26-case-management-model.md` Q3 | DS, LC | CSoC all users: handled (`ad9a3798`). Registration: in a work tab until its iteration (Q6) |
| S22 | Back link and banner after Assign to me, Unassign and Cancel | Back link to the tab the case is now in; banner once; after Cancel the cancelled state | `allocation-layer.js` `tabFor`; VAL-S-072 | DS | Banner handled. CSoC all users, walked 14 Dec by `?caseId=`: the Back link goes to the last list tab the session saw, Unassigned when there is none, not to Completed. This predates the 14 Dec links |
| S23 | Excel export, Team workload, tab counts, regulator index | Counts move with the case; the export keeps its own shape, no Assigned to column | `briefs/2026-11-26-case-management-model.md` S28 | DS | **Not checked** |
| S24 | Packaging data and approved people | No Assign on a decided case on details. A decided application is only transferred (stopgap) | User, 11 and 14 Dec | LC | Handled on details; the list still offers Assign on Completed (S12) |

Already covered elsewhere, not repeated: `briefs/2026-11-26-case-management-model.md` S7–S13, S17–S21, S30 (this brief resolves its S8 and S9); `briefs/2026-12-02-action-only-assigned-cases.md`; `briefs/2026-12-09-assign-to-me-on-details-pages.md`; `briefs/2026-12-11-record-assign-and-unassign.md`; catalogue VAL-S-005, VAL-S-037, VAL-S-071 to 074, CSA-S-149, 150, 165, 168, 171.

### Gotchas

- Reopen, as built, is "assign a decided case", which the backend does not allow. There a cancellation after acceptance is a second, already-final record that nothing creates yet (audit R01, R02, both inferred). A holder for a cancellation may not exist at all.
- Two different gates: the list's Completed lets you take any decided case; the details page only one that can be cancelled. Anything else taken from the list sits in Assigned to me with nothing to do.
- S1 is a trap: take a granted registration to cancel, a re-submission opens, and the holder's links and Cancel go with no reason given.
- `cancellable` means "no open re-submission", not "is the current record" (S11).
- A held decided case leaves Completed, so it is no longer where someone looking in Completed expects it.
- CSoC's details routes have no nation or admin check (S16).
- A held decided case counts as an active hold in workload and Assigned to me, which is not the same as awaiting review (S7).
- Reg 32(3): cancellation is not immediate in law; in the prototype it is.
- Allocation is session state; the decision is in `app/lib/state/`, shared with v3. A cancellation record there would change v3: keep it in v4's case management wrapper.
- CSoC is keyed by `orgId`, so a second record per certificate has no identity until case IDs land (T01, T02).

### Questions

1. **How does cancelling fit the backend?** (Blocking.) (A) Keep it as built: take the decided case, the same record flips to Cancelled. (B) Cancel on the decided case's page makes a separate, already-final cancellation record with reason and who; no take, no hold, so Assign to me would go from those pages. (C) Cancel makes a cancellation case held by its creator only while they fill the form. The analyst's likely answer is B (audit R01, R02); B needs an exception to "only the holder can action" (2 Dec).
2. **Who can take and cancel?** First release: everyone in their nation. Future release: admin user only. Confirm this covers cancelling, and that a basic user who accepted a case cannot cancel it.
3. **Which decided cases can be taken?** Only accepted certificates and cancellable granted registrations (as details does), or any decided case (as the list does)? If the first, the list's Completed Assign narrows (S12, S13).
4. **What goes in the activity log?** A row for "taken" and one for "cancelled with reason", or only the cancellation? Wording is the content designer's.
5. **Reg 32(3) (policy):** immediate cancellation, or a notice date and effective date, and the Reg 32(5) message to a scheme administrator?
6. **Should a held closed case look different** on Completed, search or details, or just name the holder, as now?
7. **A re-submission opens while a granted original is held (S1):** release it automatically, keep it held and say why, or leave it as now?
8. **Policy:** can a granted original be cancelled when an Accepted re-submission is the current record (S11)?
9. **Grey IT spreadsheets:** the EA DR tracker and small producer tracker are the only related ones, with no tab summary for reopen or cancel. Not blocking; add a summary if wanted.

### Answers (user, 14 Dec 2026)

- **Q1:** B. Cancelling an accepted certificate or granted registration makes a separate, final cancellation record (who, reason). The decided case stays final.
- **Q3:** only decided cases that can be cancelled: accepted certificates, and granted originals with no open re-submission.
- **Q6:** no. A held closed case shows only the holder's name, as now.
- **Q7:** keep it held and say why, with Unassign.
- **Cancelled cases:** user, verbatim: "if a case has been cancelled, there is no further action and no need to assign".
- **Today's links stay:** Assign to me and Unassign on an accepted certificate or a granted original that can be cancelled. A regulator takes the case, then cancels it, and cancelling makes its own record (Q1). User, verbatim: "keep todays links".
- **Q2:** anyone, once they take it, in the first release: any regulator in the nation can take the case and then cancel it. Only the holder sees Cancel, as now. User, verbatim: "anyone can cancel". In the future release only the admin user takes a closed case, as for all other work, so S15 stands (user, 14 Dec 2026, Approach Q4: "First release only").
- **Q4:** two activity rows: one when someone takes the case, as any assign, and one when it is cancelled, with the reason. Wording is the content designer's: placeholders until then.
- **Q5:** ~~yes, in this brief~~. Replaced at Approach (user, 14 Dec 2026, verbatim): "we dont neeed to do this for csoc or for registration as we already do this my emailing them - not need for further work". The cancel flows stay as they are.
- **Q8:** yes. User, verbatim: "yes the original is the one to cancel. re=submissiona are just data submissions". So `cancellable` stays as it is: an Accepted re-submission does not stop the original being cancelled.
- **Q9:** not asked; not blocking.

## 3. Approach

Drafted 14 Dec 2026. **Chosen (user, 14 Dec 2026):** 1A, 2A, 4 and 5 as recommended. Option 3 is dropped: no Reg 32 work (see Q5). Basic user: first release only (see Q2).

**Ground since section 2.** `briefs/2026-11-26-case-management-model.md` (agreed, building in a parallel session) is Phase 1, CSoC all users pages only; registration is a later iteration there. Its slice 1 (`24a6eccb`) moved the CSoC case pages to `?caseId=`. Its slice 2 (`ad9a3798`) keeps a held decided certificate in Completed and keeps a Completed checkbox only on Accepted rows. Today's links still work there: walked 14 Dec on `?caseId=K8XNH61H606MY1A80BQ05S4DG0` (orgId 103030): Assign to me, then Rachel Adams, Unassign and Cancel certificate.

**Clash with that brief.** Its S8, S9 and Q1, and the comment in `ad9a3798`, say Assign on an Accepted certificate and a Granted registration goes "when the reopen design lands". This brief's later answer (user, 14 Dec: "keep todays links") makes Assign to me on the details page the reopen design. So that Assign stays, and those lines are stale. The other brief is not edited here without asking.

**Already owned elsewhere: dependencies, not options**

| Part | Where it is decided | State |
|---|---|---|
| CSoC cancellation as its own record (Q1 B) | Case management brief D7, option A: worked out in v4's read layer from `buildCancellationRows` | Slice 4 there, after `2026-12-11-record-assign-and-unassign` |
| Activity rows: taken (an assign row) and cancelled with reason (Q4) | `briefs/2026-12-11-record-assign-and-unassign.md` | Draft. This brief adds only what that one lacks |
| Only cases that can be cancelled can be taken from Completed; stale posts refused (Q3, S12, S13) | Case management brief S7, S8 | CSoC all users done (`ad9a3798`). Registration: later iteration there |
| A held decided case stays in Completed (S7, S21) | Case management brief Q3, D2 | CSoC all users done. Registration: later iteration there |

**Options for what this brief owns**

1. **When the registration part is built**
   - A. Now, in this brief: the Completed rules for registration (as CSoC), S1, the cancellation record and the Reg 32 flow. CSoC parts land through the case management brief's slices. **Recommended:** the 14 Dec links are already on registration, and Q5 put Reg 32 in this brief.
   - B. Design now, build with registration's later iteration: this brief stops at an agreed design for registration.
   - C. This brief builds everything, including CSoC's D7, and the case management brief points here.
2. **A registration cancellation as its own record (Q1 B)**
   - A. Read layer, as D7 for CSoC. Cancel still writes Cancelled to the shared state, so v3 sees it as now (`VERSION.md`: "A grant, accept or cancel in v4 shows in v3"). v4 shows the Granted original as it was, plus a Cancelled record with who, reason and date. Nothing in `app/lib/state/` or `app/lib/data/` changes. **Recommended.**
   - B. A stored record in the shape of the 10 `-Cn` rows in `app/data/submissions.json`, kept in v4's session. The shared state is not written, so v3 no longer sees a v4 cancellation.
3. **Dropped (user, 14 Dec 2026, Q5).** The Reg 32(3) and 32(5) cancel flow (registration only; wording all placeholders; no date picker)
   - A. Mirror the CSoC cancel flow: the reason page as now (`cancel-registration.njk`), then a new check page (reason, the date it takes effect, the right of appeal, whether the scheme administrator is told), then a notice preview modelled on `cancel-certificate-email-preview.njk`, then cancelled. **Recommended:** one pattern for both cancel flows, and the reason page does not change.
   - B. Add the extra parts to the one reason page, with no check page.
   - Open either way, for policy: is the effective date worked out from the ground (appeal limit, or 5 working days) or entered? Until it takes effect, does the registration stay Granted with the date shown? No new status either way.
4. **S1: a re-submission opens while a granted original is held (Q7)**
   - One option: extend `app/views/v4/includes/allocation/holder-message.njk` with a variant for "held, but can no longer be cancelled", shown with Unassign. Wording is a placeholder. Not a new include (CLAUDE.md: variants extend the existing macro).
5. **Reuse or isolated.** **Recommended:** v4 only. The "can it be taken" gate is the `takeable` mark in the shared allocation layer (`app/lib/v4/allocation-layer.js`), used by each section that can cancel. v3 is not touched.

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
