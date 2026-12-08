---
title: Nominate an approved person with an off-system Companies House check
status: draft
started: 2026-12-07
area: v4 manage organisation (/v4/manage-organisation/), approved people, producer side and email (new)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Nominate an approved person with an off-system Companies House check

**Second iteration. Do not build.** This brief is for a second iteration, so it is not to be implemented now. It stays a draft until the user brings it forward (user, 7 Dec 2026). Today's v4 keeps the 3 Dec 2026 rule: a change of approved person is always reviewed by a person.

## 1. Context and goal

- **Problem and trigger:** (user, 7 Dec 2026, verbatim)
  > lets create a new brief for http://localhost:3000/v4/manage-organisation/confirm-remove?id=900185&personId=app-9505
  >
  > the goal here is to add another screen in the flow which asks or checks whether the user has done a compliance check on the person we are sending an email nominating them as an approved person.
  >
  > These checks are done off system so we need a way for users to add that they have done this check off system. this check is confirming the user is on compnaies house and can be an approved perosn.
  >
  > The system will then auto accept this change of approved person like we do for new applications for an approved person. this work covers 90% of the workload of users, so having the ability to nominate, verify and send the email would improve their workflow.
  >
  > We would also need to improve other parts of the journey as a result of this page. Impacted changes include:
  >
  > - new page or seciton in the transaction that asks if the caseworker has completed the check and are they valid ( they have to be to continue)
  > - the email content informing the user
  > - the floe for the new approved person. I think the confirmation page would need to change to tell them that they are approved and can start using the service as an approved service
  >
  > - we would need to build prototype examples of the email and the producer flow to show the changes needed for this.
- **Who:** Regulator enrolment team, v4 admin user and basic user, own nation only (`app/views/v4/VERSION.md`). Second persona, new to this prototype: the nominated person on the producer side. [Nation: to confirm.]
- **User needs** (`app/docs/caseworking/research/_user-needs.json`, verbatim):
  - ACC-01: to check company profile information has been provided and is accurate, so that I know the organisation is who they say they are
  - ACC-04: to receive and decide requests to change an organisation's details or Approved Person in my workflow, so that changes are handled promptly and on record
  - ACC-05: to know whether an Approved Person application is a change or a new nomination, so that my decision has the intended effect
  - ACC-12: to see and confirm what happens to delegates when an Approved Person changes, so that people acting for the organisation aren't removed without warning
  - ACC-13: to see an organisation's history of Approved Persons and delegates, and the decisions made on them, so that I know who could act for it at any point
- **Evidence:**
  - Workload: changes of approved person are "90% of the workload" (user, 7 Dec 2026). Supported by the ratio of about 120 new applications a year to 4–5 changes of approved person a day (user, 3 Dec 2026, `briefs/2026-12-03-approved-people-companies-house-verification.md`).
  - Today's change of AP process: EA `(Template) Change AP Tracker.xlsx` (`app/assets/spreadsheets/Grey IT spreadsheets/EA/`), tab `Change of AP`. The check against Companies House is done by hand today (ACC-01 note: on the Companies House site or in FAME).
  - Auto-approval of verified new applications: `briefs/2026-12-03-approved-people-companies-house-verification.md`, built in v4.
  - Related, not merged: `briefs/2026-11-26-auto-approve.md` (future auto approval concept).
- **Outcomes** (from the user's words, 7 Dec 2026): for a change of approved person at a Companies House organisation, the caseworker nominates, records the check and sends the email in one journey. When the nominee completes their part, they are accepted with no second review by a caseworker. The nominee is told they are approved and can start using the service. For an organisation not on Companies House, the nomination is flagged and still reviewed by a person when it comes back.
- **Done looks like** (user, 7 Dec 2026, chosen from options):
  - After removing the approved person, the caseworker records the check, or picks the option for an organisation not on Companies House, before check answers. This applies whether they pick an existing member or someone new. Without a confirmed check, they see an error.
  - After confirming, the organisation page shows the nominee as pending. The caseworker is named as the nominator, and the check and note are in the history.
  - A prototype page shows the email the nominee gets, with placeholder wording, in two versions: checked, and not on Companies House.
  - The nominee goes from the email, through their part, to a confirmation. Checked: they are approved. Not on Companies House: a regulator will review. Back in the regulator's view, the person shows as Auto accepted (with the caseworker named), or as Pending for review.
- **In scope** (user, 7 Dec 2026):
  - A new page or section in the nominate journey: has the caseworker done the check, and is the person valid. They must be valid to continue.
  - The change of approved person is auto-accepted once the check is recorded.
  - The email to the nominated person.
  - The nominated person's flow, with a confirmation page that says they are approved and can start using the service.
  - Prototype examples of the email and the producer flow.
  - The check page applies when the caseworker picks an existing member or someone new (user, 7 Dec 2026: "Yes, same check").
  - Producer flow screens (user, 7 Dec 2026): email; sign in or create account (one placeholder page); accept nomination / declaration; confirmation.
  - [To confirm in scenarios] Changes to the applications list `/v4/approved-persons/index`: the user did not put these out of scope (7 Dec 2026).
- **Out of scope** (user, 7 Dec 2026):
  - A nominee who never responds: reminders or expiry of an unanswered nomination.
  - Emails to delegated people when the approved person changes. The existing `confirm-remove` wording covers them.
  - Nominating when nobody holds the role (`/manage-organisation/nominate`): keeps today's route, with no check page.
  - v3: v3 is a record, and v4 is independent (CLAUDE.md).
- **Constraints:**
  - v4 only; v3 is a record (CLAUDE.md).
  - CLAUDE.md: a decision with legal effect stays with a human. Here a caseworker records the check, and is named as the one who sent the nomination (user, 7 Dec 2026).
  - Wording on these pages comes from the live service (screenshots, 22 Sep 2026); new wording is a placeholder until content design writes it.
  - Existing wording this change makes untrue (listed, not reworded):
    - `app/views/v4/manage-organisation/new-ap-email.njk` hint: "An email will be sent to them telling them how to apply to be a nominated person. You will need to accept or reject their application."
    - `app/views/v4/manage-organisation/organisation-details.njk` nomination banner: "The nomination is awaiting verification."
    - The organisation page shows a nomination made this session as Pending.
- **Data:**
  - The journey starts on `confirm-remove` (organisation 900185, person app-9505) or on `manage-organisation/nominate` (nobody holds the role). An existing member skips name and email and goes straight to `check-answers` (`app/routes/v4/cdp-migration.js`, `select-new-ap` POST).
  - Nomination answers live in session (`a21org-*` keys). Decisions use `person.decision` (by, date, time, reason) as in `VERSION.md`.
  - Companies House check results for new applications: `app/data/v4-companies-house-checks.json`.
  - No producer-side pages or nomination email exist in the prototype today. v4 has an email preview macro: `app/views/v4/certificates-of-compliance/macros/cancel-email-preview/macro.njk`.
- **Decisions already made:**
  - This brief replaces the 3 Dec 2026 rule that a change of approved person is always reviewed by a person and the V1 change process stays as it is (`briefs/2026-12-03-approved-people-companies-house-verification.md`). A change nominated with a recorded check is auto-accepted (user, 7 Dec 2026: "Yes, it replaces it").
  - How it shows (user, 7 Dec 2026, verbatim): "Auto accepted, but name caseworker as they sent the nomination".
  - If the check is not done or the person is not valid, the caseworker cannot continue: the page shows an error (user, 7 Dec 2026: "Blocked with an error").
  - The producer flow and the email are built at the v4 root as release work, with `[Placeholder]` wording (user, 7 Dec 2026: "v4 root, placeholders").
  - Acceptance happens when the nominee completes their part from the email, not at nomination. The system then auto-accepts, and their confirmation page says they are approved. The organisation page shows them as pending until then (user, 7 Dec 2026: "When nominee completes").
  - The check page is added only to the journey that starts by removing the approved person (`confirm-remove` → nominated? Yes → who → …) (user, 7 Dec 2026: "After removing the AP").
  - The check page records a confirmation and an optional free-text note. The system adds who recorded it and when (user, 7 Dec 2026: "Confirmation only, Free-text note").
  - Organisations not on Companies House (user, 7 Dec 2026, verbatim): "Add this as an option in the check page - this is the option to manually check and send te relevant eclaration. we can flag this but would still need to be approved manually later onc the nomimcation is sent back".
  - Auto-approval sends no notification to the applicant for new applications; the producer front end says it is auto-approved (user, 3 Dec 2026).
- **Assumptions:**

**Clarity** (after round 3, 7 Dec 2026):

```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.7 / 0.7  ✓ applications list changes still to confirm
Data and rules      0.7 / 0.7  ✓
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

Include empty, error and permission states, and what can change while a regulator holds the case (the `business-analyst` agent lists these). Each row becomes a check in the Verify step, and seeds the ready-for-build catalogue.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:** [each answered, or marked deferred by the user, before the brief is agreed]

## 3. Approach

- **Existing component or pattern to reuse:**
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| | [H1, label, hint, button, error, column…] | | [Existing: file:line · User, date · Placeholder] |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:** [consistency findings for the user to decide]

## 5. Plan

- **Pages and files that change:**
- **Must not change:**
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare:
  - Pages to open:
  - Scenarios to walk:

## 6. Verification

Filled in during the Verify step.

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
