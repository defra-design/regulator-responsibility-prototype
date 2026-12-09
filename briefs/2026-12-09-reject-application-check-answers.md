---
title: Reject an approved person application with a check your answers page
status: done
started: 2026-12-09
area: v4 approved people (approved-persons/, manage-organisation/organisation-details)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->

# Reject an approved person application with a check your answers page

## 1. Context and goal

- **Problem and trigger:** The reject page (`/v4/approved-persons/reject-application?id=…`) rejects as soon as its red "Reject application" button is pressed. There is no step to check the reason before the decision is made and the applicant is emailed. The v4 CSoC cancel journey has that step (`cancel-certificate` → `cancel-certificate-check`). Prompted by the user reviewing the scope for increment 1, 9 Dec 2026.
- **Who:** The regulator user the application is assigned to (admin user or basic user), in the regulator's own nation. Only the holder can decide (`canDecide`, brief `2026-12-02-action-only-assigned-cases.md`).
- **User needs:** **Assumption:** no user need named for this change. The 3 Dec brief cites ACC-13 for the history and CWM-01 for notification.
- **Evidence:** User, 9 Dec 2026: "should use continue button then go to a check your answers page, similar to csoc" and "this notification banner should be placeholder for now". Pattern: `app/views/v4/certificates-of-compliance/cancel-certificate-check.njk`.
- **Outcomes:** The regulator sees the organisation, the applicant and the reason on one page, can change the reason, and only then rejects.
- **Done looks like:** Choosing a reason and pressing Continue opens a check page. Change goes back to the reason page with the choice kept. Confirming rejects the application, as today. The rejected banner shows placeholders.
- **In scope:**
  - Reject page: the button becomes "Continue" and leads to the new check page.
  - New check page: rows for Organisation, the applicant's name, and the reason with a Change link; an inset; a confirm button (user, 9 Dec 2026: CSoC's rows, no email row).
  - The "Application has been rejected" banner on the organisation page: title, heading and body become placeholders (user, 9 Dec 2026).
- **Out of scope:**
  - An email preview page. The user chose no email row, 9 Dec 2026.
  - The accept page and the "Application has been accepted" banner. Not asked for (user chose rejected banner only, 9 Dec 2026).
  - Removing a person, which also asks a reason. Not asked for.
  - The current service's pages (`v4/current-service/`). They are the live service's own journeys.
- **Constraints:** v4 only; v3 is not touched. The decision rules stay as they are: holder only, held-back delegated people, the reason kept as its text, "notified" recorded, delegated people demoted when the approved person is rejected.
- **Data:** The application (`person.id`, e.g. `app-9505`), its organisation (`orgName`), the chosen reason (one of 8 fixed reasons, or Other with up to 200 characters). No new mock data.
- **Decisions already made:** 8 fixed reasons plus Other (user, 3 Dec 2026). Rejecting notifies the applicant (user, 3 Dec 2026). Check page has no email row; wording is placeholders except words that already exist; the whole rejected banner is placeholder (user, 9 Dec 2026).
- **Assumptions:** The chosen reason is held in the session between the reason page and the check page, as CSoC does.

**Clarity:**

```
Goal and outcomes   0.9 / 0.8  ✓
Users and evidence  0.7 / 0.7  ✓ (no user need named: Assumption)
Scope               0.9 / 0.7  ✓
Data and rules      0.8 / 0.7  ✓
Done                0.9 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 9 Dec 2026. C = `app/routes/v4/cdp-migration.js`, K = `app/routes/v4/certificates-of-compliance.js`, A = `briefs/2026-12-02-action-only-assigned-cases.md`. Complexity: two new steps between an unchanged guard and an unchanged decision; the risk is that the guard (`heldBack || cannotDecide`) must run on every step, and the reason sits in the session, so it can go stale or collide across tabs.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | Unassigned or reassigned after the reason page opens, then Continue | Refused, nothing stored, holder message shown | User, 9 Dec 2026; A S19; C:2962 |
| S2 | Unassigned or reassigned between the check page and Confirm | Confirm refused: no decision, no notified event, no banner, no demotion; stored reason cleared | User, 9 Dec 2026; A S20; K:419-425 |
| S3 | Decided by someone else, or in another tab, before Continue or Confirm; or Confirm pressed twice (Back button) | Refused, decision never overwritten; a double Confirm must not look like an unassignment | C:2851-2859; A S29 |
| S4 | Application leaves the list between steps (demoted delegated person, organisation transferred) | Redirect to the list; stored reason ignored | C:2957-2960, C:1196 |
| S5 | Delegated person's pages while the approved person is pending | Redirect to the organisation page (held back), on the check page and Confirm too | C:2862-2865 |
| S6 | Check page typed or bookmarked with no stored reason | Redirect to the reason page | K:401-402 |
| S7 | Reason stored for application A, check page opened for B (two tabs) | B has no reason, so goes to the reason page; A's reason is never used for B | K:229-230, K:392 |
| S8 | Change from the check page | Reason page with the choice kept, and the Other text kept | User, 9 Dec 2026; `reject-application.njk:56-58` |
| S9 | Continue with no reason, or Other with no text | The two existing errors, nothing stored | C:2969-2981 |
| S10 | Other text over 200 characters | As today: counter only, not checked on the server | `reject-application.njk:46`; **Assumption:** not changed by this brief |
| S11 | Stored reason no longer one of the 8, or form tampered | Back to the reason page; the text read from the fixed list at Confirm | K:421-424; C:2967 |
| S12 | Confirm succeeds | As today's POST: Rejected with the reason text, notified recorded, delegated people demoted if no approved person remains, released, banner; stored reason cleared; to the organisation page | C:2983-2991 |
| S13 | Back from the check page, or Cancel on the reason page | Back keeps the choice (S8); Cancel goes to the organisation page | `reject-application.njk:27,80` |
| S14 | Rejected banner on the organisation page | Title, heading and body are placeholders; still shown once, then cleared | User, 9 Dec 2026; `organisation-details.njk:138-151` |

**Gotchas:**
1. `cannotDecide` sets a one-time "refused" message. A second Confirm after the user's own reject (Back, double click) would show it straight after the success (S3).
2. CSoC holds one reason slot matched by orgId. An organisation can have two applications (approved and delegated), so key on the person id.
3. Carry the Other text through the session, not a hidden field, and read the fixed reason's text at Confirm (S11).
4. The check page must not say the email has been sent: `notified` is recorded only at Confirm.

**Questions for the team:**
- Q1 (answered): a refused Continue or Confirm lands on the organisation page with the existing refused error and holder message, as today (user, 9 Dec 2026).
- Q2 (answered): one stored reason per application, keyed by the person id; Confirm clears it, and opening the reason page fresh starts empty (user, 9 Dec 2026).
- Q3 (answered): the inset is a placeholder (user, 9 Dec 2026: placeholders except words that already exist).
- Q4 (deferred by default): server check of the 200 characters stays out of scope (S10).

## 3. Approach

- **Existing component or pattern to reuse:** the v4 CSoC cancel journey: `cancel-certificate` POST stores the reason and redirects to `cancel-certificate-check`, which shows a `govukSummaryList` and posts to `cancel-certificate-confirm` (`app/routes/v4/certificates-of-compliance.js:377-434`, `cancel-certificate-check.njk`).
- **Reuse across journeys or keep isolated:** isolated to v4 approved people. CSoC is not changed.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | A new page `approved-persons/reject-application-check`, as CSoC: the reason page's POST validates and stores the reason, the check page shows it, a new confirm POST makes the decision | Yes: the same shape as CSoC, one URL per step, Back and Change are plain links | Yes (user, 9 Dec 2026) |
| B | The reason page shows the check as a second state of the same URL | No: Back and refresh behave oddly, and it differs from CSoC | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Reject reason page | Button (was a red "Reject application", now a green button) | Continue | Existing: `app/views/v4/certificates-of-compliance/includes/common.content.md:28` |
| Check page (new) | Browser tab title | [Heading] - {orgName} - GOV.UK | Placeholder, in the shape of `reject-application.content.md` pageTitle |
| Check page | Back link | Back | Existing: `app/views/v4/certificates-of-compliance/includes/common.content.md:26`, as the CSoC check page |
| Check page | H1 | [Heading] | Placeholder |
| Check page | Row: organisation | Organisation | Existing: `app/views/v4/certificates-of-compliance/cancel-certificate-check.content.md:9` |
| Check page | Row: the applicant's name | [Label] | Placeholder |
| Check page | Row: the reason | [Label] | Placeholder |
| Check page | Change link on the reason row | Change | Existing: `app/views/v4/certificates-of-compliance/cancel-certificate-check.content.md:11` |
| Check page | Change link hidden text | [Hidden text] | Placeholder |
| Check page | Inset | [Placeholder text] | Placeholder |
| Check page | Button (green, as CSoC; user, 9 Dec 2026) | [Button label] | Placeholder |
| Check page | Link beside the button, to the organisation page (user, 9 Dec 2026) | Cancel | Existing: `app/views/v4/approved-persons/reject-application.content.md:34` |
| Organisation page | Rejected banner title | [Title] | Placeholder (user, 9 Dec 2026) |
| Organisation page | Rejected banner heading | [Heading] | Placeholder (user, 9 Dec 2026) |
| Organisation page | Rejected banner body | [Body] | Placeholder (user, 9 Dec 2026) |

The reason values themselves (the 8 fixed reasons and the "[Radio 9]" option) are unchanged and shown as they are.

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| Reject reason page | Reject application |
| Organisation page | Application has been rejected |
| Organisation page | {name} has been rejected as {personType} for {orgName} |
| Organisation page | The organisation cannot submit data. An email has been sent to the applicant with the reason for rejection. |

**Content designer check** (the content designer's findings, 9 Dec 2026; the user decided green and a Cancel link):
- The confirm button is red in this brief, but green on the CSoC check page (`cancel-certificate-check.njk:65-67`). A green Continue would lead to a red confirm, unlike CSoC.
- The reason page has a Cancel link (`reject-application.njk:80`). Neither CSoC page has one, and the check page in this brief has none, so its only way out is Back.
- The Back source was moved to `common.content.md:26`, to match the CSoC check page. The wording is the same.
- Continue, Organisation, Change and the removed banner lines match their sources character for character.

## 5. Plan

- **Pages and files that change:**
  - `app/routes/v4/cdp-migration.js`: the reject POST validates, stores the reason per person id and redirects to the check page; new GET `reject-application-check` and POST `reject-application-confirm`, each with the existing guards (record, person, held back, can decide); the decision code moves to the confirm POST unchanged; the reason page GET pre-fills from the store only when opened from the check page (`&change=true`).
  - `app/views/v4/approved-persons/reject-application.njk` and `.content.md`: the Continue button; the Other text pre-filled.
  - `app/views/v4/approved-persons/reject-application-check.njk` and `.content.md`: new.
  - `app/views/v4/manage-organisation/organisation-details.content.md`: the rejected banner's three lines.
- **Must not change:** the accept page and its banner; removing a person; the decision itself (status, reason text, notified, demotion, release, history); `v4/current-service/`; v3; CSoC.
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare: none (the snapshot is v3 only)
  - Pages to open: `/v4/approved-persons/reject-application?id=app-9505`, `/v4/approved-persons/reject-application-check?id=app-9505`, `/v4/manage-organisation/organisation-details?id=900184&view=new` after a reject
  - Scenarios to walk: S1–S9, S11–S14

## 6. Verification

- `npm test`: all journey checks pass.
- Copy check: run by the commit hook on the staged diff.
- Snapshot compare (`before-reject-check` → `after-reject-check`): 1065 pages, 0 changed, 1 new (`reject-application-check`, which redirects with no stored reason). As expected: the reason page and the banner only differ with session state.
- Scenarios walked with a session (curl, admin user): S9 both errors; Continue with Other stores the reason; the check page shows Organisation, name and reason; S8 Change keeps the Other choice and its words; S12 Confirm rejects, the card shows Rejected and the reason, the banner shows [Title] [Heading] [Body]; S3 a second Confirm goes to the organisation page with no refusal error; S6 the check page with no reason redirects; S2 unassigned before Confirm is refused with the error, still Pending; S1, S4, S5 use the same guards as the reason page (not walked separately).
- Commit: this commit.
