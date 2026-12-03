---
title: Managing and approving approved and delegated people
status: done
started: 2026-12-03
area: v4 approved people (/v4/approved-persons/index)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Managing and approving approved and delegated people

Supersedes `briefs/2026-11-19-companies-house-approved-people.md` (user, 3 Dec 2026: "use anything from the old brief if relevant but the new brief superceeds it").

## 1. Context and goal

- **Problem and trigger:** New scope for how approving approved and delegated people could be designed (user, 3 Dec 2026). The user's brief, verbatim:
  - There is a goal to verify the approved person via companies house API. this means we check the company is on CH and the approved person is also on there based on the regulations that fits an approved person.
  - this means what we want is the ability to see which applications for approved people that are new from the enrolment process aka brand new users and have a status column saying whether its a verfieid companies house application or non verified and requires revieiwng
  - this means that ones that are verfiid will automatically be auto approved. we can put these into an auto approved tab or completed or whatever - the importnat bit is we can rejct them if needed and we need a way of signifying they are auto approved
  - we also need a way of showing companies house applications where companies house API was down so had to enter ifnromation manually and therefore needs to be verified by the regulator. this is VERY unlikely that it would happen so only includew 1 example visible
  - Include casse notes/submission hisotruy we have on csoc
  - when rejecting include the ability to add a reason for rejection
  - when rejecting or accepting a case the user is notified
  - we get about 120 new applications a year but 4/5changes of approved person a day. use this ratio with the data modelling.
  - for change of AP, the process remains the same for V1. we get emailed, we remove and change, then it comes back into the list for approval. this requires manually checking using current processes so keep it as it currently.

  Earlier notes carried from the 19 Nov brief (user, 19 Nov 2026, verbatim): "Companies house integration with approved people", "Auto approve", "Check information", "Delegate people different", "Organise by auto approve", "Ones to check", "Companies house look up".
- **Who:** Regulator enrolment team: team leaders are allocated by workflow, and enrolment is one of them (memory `project-where-teams-pull-new-submissions`, user 14 Oct 2026). v4 personas: admin user and basic user, own nation only (`v4/VERSION.md`). [Nation: to confirm, Environment Agency only, as the list today?]
- **User needs:** ACC-01, ACC-04, ACC-05, ACC-11, ACC-13; CWM-01 (notifications) — wording verbatim in `/docs/caseworking/research/regulator-user-needs`.
- **Evidence:**
  - EA `(Template) Enrolment Tracker.xlsx` (`app/assets/spreadsheets/Grey IT spreadsheets/EA/`): the hidden `Checks` tab already auto-assesses: director name found in FAME for the company number → "Approve", otherwise "For Review". `Stats` counts auto-approved against manually approved. `Reference` holds 8 fixed rejection reasons. `Queries and Decisions Log` lists the edge cases: LLP, joint venture, partnership or sole trader, overseas company not on Companies House, misspelt name, middle name used, shortened name.
  - EA `(Template) Change AP Tracker.xlsx`: today's change of AP process.
  - User need ACC-01 note: Companies House checks are done by hand on the Companies House site or in FAME.
  - `app/docs/shared/guidance/PEPR_REGULATIONS.md:123` (Part 11, Regs 131–134): approved person, fit and proper test, delegation. It does not say which Companies House role an approved person must hold.
- **Outcomes:** A regulator no longer checks a new approved person application that Companies House verifies. They see at a glance which applications need checking and why, and which are new and which are changes. They can still remove an auto-approved person. The applicant hears the outcome of a regulator's decision. (Assumption, from the user's words, 3 Dec 2026; the checks are under Done.)
- **Done looks like** (user, 3 Dec 2026, chosen from options):
  - On `/v4/approved-persons/index`, each New row shows whether it is verified, not verified (and why) or entered by hand. Change rows show that they need review, and are marked as changes.
  - Auto-approved requests sit in their own place, marked as auto-approved, and a regulator can remove the person from the organisation page.
  - The organisation page shows the application history and case notes, as CSoC does, including who was notified and the rejection reason.
  - The mock data holds about 1 new to 9 changes, with exactly 1 example entered by hand.
  - User, 3 Dec 2026, verbatim: "Also to be clear, show which submissions are new submissions, and which ones are changes. Changes have to be manually reviewed. Delegated person also have to be manually reviewed. delegated people are permissions changes in the frotn end, but could in the future be added from a new person"
- **In scope:**
  - New applications (enrolment, brand new users): Companies House verification status on the list.
  - Verified applications approved automatically, shown in their own place and marked as auto-approved.
  - Not verified applications, left for a regulator to review.
  - One example where the Companies House API was down and the details were entered by hand, left for a regulator to review.
  - Case notes and history, as on CSoC.
  - A reason when rejecting.
  - The applicant notified when an application is accepted or rejected.
  - Mock data in the ratio of about 120 new applications a year to 4–5 changes of approved person a day.
- **Out of scope:**
  - The producer-facing content that tells an applicant they are auto-approved: this prototype is the regulator's side (Assumption).
  - Changing the change of approved person process: it stays as it is for V1 (user, 3 Dec 2026).
  - v3: v3 is a record, and v4 is independent (CLAUDE.md).
- **Constraints:**
  - CLAUDE.md: "a decision with legal effect stays with a human; show automated output as a finding to check, with its reason". Auto-approval is the user's decision (3 Dec 2026). The AI playbook (`app/docs/shared/guidance/ai-playbook.md`) says to check with legal whether UK GDPR Article 22 applies before this goes into requirements: open question.
  - Checks against Companies House run in the system and show inline (memory `feedback-integrated-api-checks`). Reuse `app/lib/companies-house.js` and `app/lib/person-validator.js`.
  - People requests are "applications", never "submissions" (memory `feedback-submissions-vs-applications`).
  - Current statuses: Pending, Accepted, Rejected (`app/routes/v4/cdp-migration.js:1125`). "Verified", "non verified" and "auto approved" are not yet exact wording.
  - Open brief `2026-12-02-action-only-assigned-cases.md` (view any case, action only your own) applies to who can reject.
- **Data:**
  - People sit on registration records in `app/data/submissions.json` (`persons`), read through `app/lib/data/applications.js`, and are grouped into requests in `loadRequests` (`app/routes/v4/cdp-migration.js:1148`).
  - `requestType` is "New" or "Change", taken from `registrationStatus` ("Granted" → Change).
  - The list keeps at most 30 pending requests (`AP_PENDING_LIMIT`).
  - Ratio: Assumption: 4–5 changes a working day over about 250 working days is about 1,100 changes a year, against 120 new applications, so about 1 new to 9 changes. In 30 pending requests, that is about 3 new and 27 changes.
  - New states needed on New rows: verified (auto-approved); not verified, no match; not verified, organisation not on Companies House, with its kind of organisation; Companies House unavailable, entered by hand (1 row). Change rows: needs review, marked as a change.
- **Decisions already made:**
  - The applicant is the one notified (user, 3 Dec 2026).
  - Rejecting an auto-approved application uses the existing remove on the organisation page (user, 3 Dec 2026).
  - Verified at Companies House means the company is on Companies House and the approved person holds one of these roles there: "Director, Company secretary, Partner or Member" (user, 3 Dec 2026, verbatim).
  - An organisation not on Companies House (for example a partnership, sole trader or overseas company) is not verified, shows what kind of organisation it is, and needs reviewing (user, 3 Dec 2026: "not verified, flag what kind of company they are and needs reviewing"). Meets ACC-11.
  - Change of approved person rows need review, and the list makes it clear they are changes (user, 3 Dec 2026: "Needs review byt also need to make it clear these are changes").
  - Delegated people are always reviewed by a regulator, never auto-approved, and are listed apart from the approved person (user, 3 Dec 2026: "Delegates always reviewed, lets keep them as separate submissions based on this"). This changes today's one row per request, where a request can hold an approved person and a delegated person (`app/routes/v4/cdp-migration.js:1130`).
  - The split of delegated people from the approved person is important (user, 3 Dec 2026: "split is important").
  - People requests stay "applications", data stays "submissions" (user, 3 Dec 2026: "applications agree"). Where the user's words above say "submissions" for people, read "applications".
  - Delegated people are permissions changes in the front end, but could in future be added from a new person (user, 3 Dec 2026).
  - Auto-approval sends no notification. When the applicant submits, the producer-facing content says it is auto-approved and could be rejected if there are issues (user, 3 Dec 2026: "No, when submitted the content will change on the front stage to say its auto approved and if issues could be rejected if needed"). Producer-facing pages are not in this prototype: Assumption that this is out of scope here.
  - The change of AP process is unchanged for V1 (user, 3 Dec 2026).
  - Decisions are made on `manage-organisation/organisation-details`, not on the list (design option B, 19 Oct 2026, `v4/VERSION.md:257`).
  - Reject with a reason already exists: `app/views/v4/approved-persons/reject-application.njk`, 200 characters, free text.
- **Assumptions:** Listed inline above.

**Clarity** (3 Dec 2026, after 3 rounds):
```
Goal and outcomes   0.8 / 0.8  ✓
Users and evidence  0.8 / 0.7  ✓
Scope               0.8 / 0.7  ✓
Data and rules      0.7 / 0.7  ✓ (wording of the new statuses comes at Content)
Done                0.8 / 0.7  ✓
```

## 2. Scenarios

From the `business-analyst` agent, 3 Dec 2026. R = `app/routes/v4/cdp-migration.js`; A = `briefs/2026-12-02-action-only-assigned-cases.md`. "Today" is from reading code, not running it.

**Complexity:** High. The CH check is not the hard part. The whole approved people pipeline is keyed on one row per request (`id: people[0].id`, allocation, hold-back, `requestStatus`, release, the 30-row cap), and the delegated person split touches all of them.

**In flight (what changes while a regulator holds the case)**

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S1 | Delegated person split from the approved person while a regulator holds one of them | Each application is its own row with its own id, status and holder. Deciding one never changes the other. Admin allocates each row on its own | User, 3 Dec 2026 ("split is important") | Gap: one row per request, `id: people[0].id` (R:1185); allocation, `findRequest`, `releaseIfDecided` (R:2550) use that id |
| S2 | Delegated person's application while the approved person's is still pending or not verified | Delegated row held back: no Accept, existing inset shows. Rule looks across rows for the same organisation | `organisation-details.njk:299-309` | Gap: `heldBack` (R:2555, R:3212) looks inside one request only |
| S3 | Approved person rejected or removed while the delegated person's application is pending | Delegated people are removed and changed to a basic user; a new approved person updates their permissions again, as in the current process | User, 3 Dec 2026 (Q5); ACC-05; ACC-12; PP-07 | Gap: a rejected AP frees the delegated row to be accepted with no AP |
| S4 | Approved person auto-approved, delegated person arrives later or the same day | Not held back. Delegated person goes to manual review, never auto-approved | User, 3 Dec 2026 | Gap |
| S5 | Change of AP arrives while the original new application is still pending | Marked as a change; needs review; both visible on the organisation page | ACC-05; **Assumption** for the pending-original case | Gap: `requestType` follows registration status only (R:1197) |
| S6 | Change of AP on an organisation whose AP was auto-approved | Change row, needs review, never auto-approved. Old AP stays until a regulator removes them (V1 process) | User, 3 Dec 2026; Change AP Tracker | Gap |
| S7 | Regulator removes an auto-approved person (the undo) | Asks for a reason and notifies the applicant (Q7). History records auto-approved, then removed, with who, when and the reason. Row no longer says Accepted with no sign of the undo | User, 3 Dec 2026; A; ACC-13 | Gap: remove only adds to a removed list (R:1482, R:1579), no status change, no history |
| S8 | Sole approved person removed, organisation has none | Nominate offered | `organisation-details.njk:315`; R:3231-3248 | Handled for rejected/removed; not checked for auto-approved |
| S9 | CH result changes after auto-approval (officer resigns, company dissolved) | Auto-approval is a one-off result at submission, shown with its check date. Nothing changes the list by itself; no re-check | User, 3 Dec 2026 (Q3); ACC-01 | Gap: no check date stored |
| S10 | CH API down at submission, details entered by hand | One row, needs review, reason shown. CH recovering later does not auto-approve it | User, 3 Dec 2026 (1 example) | Gap |
| S11 | Not verified: no match | Needs review; reason: on CH but no officer in a qualifying role | User, 3 Dec 2026 (role rule) | Gap: `person-validator.js:32-55` has no partner or member |
| S12 | Not verified: organisation not on CH | Shows what kind of organisation it is; needs review; never auto-approved | User, 3 Dec 2026; ACC-11; Enrolment Tracker `Queries and Decisions Log` | Gap: no organisation-type field confirmed in the data (Q9) |
| S13 | Near-match name (misspelt, middle name, shortened, different order) | Not auto-approved; not verified, reason no match | Enrolment Tracker `Queries and Decisions Log`; **Assumption** | Not checked: `namesMatch` ignores middle names, so some would pass |
| S14 | Applications age while waiting | Work tabs oldest first; anything past the cap still reachable (S20) | memory `project-v4-oldest-first`; R:1218-1227 | Gap |
| S15 | Organisation moves nation or is transferred while an application is pending | Its applications leave list, counts and search at once, auto-approved too | R:1157; `VERSION.md:109-117` | Handled for pending; not checked for auto-approved |
| S16 | Two people open the same pending application | Anyone reads; only the holder accepts or rejects | A; R:2541-2547 | Handled |
| S17 | Reject from a stale page | Refused, nothing saved | R:2647; A | Handled; typed reason not kept |

**Lifecycle and list structure**

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S18 | Where auto-approved rows sit and which counts include them | Own place; not in Pending, workload or To action; marked auto-approved; counts still add up | User, 3 Dec 2026 | Gap: admin list omits Completed (`adminOmitTabs`, R:760) though `VERSION.md:125` lists it |
| S19 | "Actioned by" on an auto-approved row | Shows it was automatic, never a person's name | CLAUDE.md (legal-effect rule) | Gap: falls back to a seeded decider (R:1212). See Q8 |
| S20 | Pending over 30 rows after the split | Rows that need review must not drop off | R:1147, R:1221-1227 | Gap: cap hides the oldest, likely the New ones. See Q4 |
| S21 | Mock data at 1 new to 9 changes, 1 entered by hand | See Q4 for whether the ratio is the whole data or Pending | User, 3 Dec 2026; **Assumption** (working days) | Gap: 283 pending people, no ratio or verification in data |
| S22 | Every status on every page (Pending, Accepted, Rejected, auto-approved, removed, held back) | Same wording on list, organisation page and search | User, 3 Dec 2026 | Gap for auto-approved and removed |
| S23 | Application history and case notes on the organisation page | Each application: submitted, CH result and date, auto-approved or reviewed, accepted, rejected with reason, removed, who was notified. AP and DP separate | User, 3 Dec 2026; ACC-13; `includes/allocation/activity.njk` | Gap: `VERSION.md:220-222` |

**Who and permissions**

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S24 | Basic user wants to find or remove an auto-approved person | Basic user sees the auto-approved place and can remove (user, 3 Dec 2026, Q2) | A; `VERSION.md:94,159`; R:2507-2511 | Gap: basic user's list and search show own cases only |
| S25 | Admin allocates the split rows | Each row on its own, own nation only. Basic users never self-assign (by design) | CLAUDE.md; memory `project-v4-regulator-nation-pools` | Handled per request; needs single-application rows |
| S26 | Transfer organisation with split rows | Both rows leave together | R:2709-2711 | Handled by org id |

**Edges**

| # | Scenario | Expected | Source | Today |
|---|---|---|---|---|
| S27 | Rejection reason | One of the EA tracker's 8 fixed reasons plus free text; recorded and shown in the history (Q6) | R:2641; user, 3 Dec 2026 | Handled (free text, 200 characters, optional); not shown in a history |
| S28 | Notification | Accept or reject notifies the applicant; history says who was notified. Removal: see Q7 | User, 3 Dec 2026; CWM-01 | Gap: nothing recorded |
| S29 | Empty states | No pending, no auto-approved, no applications for an organisation: each says so | `allocation-workflows.js:569-571` | Gap for auto-approved |
| S30 | Bad id in the address; person on a cancelled (`-C`) record | Back to the list; live record wins; no one twice | `applications.js:15-56`; R:2573 | Handled |
| S31 | v3 reads the same `persons` | Add fields only; never rewrite `applicationStatus` for mock auto-approvals | `applications.js:5-8`; CLAUDE.md "v3 data — one source" | Not checked |

**Gotchas:**
- The user's role rule ("Director, Company secretary, Partner or Member") is not the code's rule: `person-validator.js` maps director and secretary only, plus job titles that are not CH roles. Match on the role CH holds, not the role the applicant claims.
- The CH check is async and the list is built on every page: store the result on the person with a check date; don't look it up on render.
- The split is not a view change: one row per request is built in `loadRequests`, `requestStatus`, two `heldBack` copies and allocation by `request.id`.
- The 30-row cap hides rows that need review, and the organisation page reads the same capped list (R:3205).
- Remove is not reject: it does not change the application's status or leave a history entry.
- `requestType` is wrong for a change on a pending registration (S5), and says Change for any delegated person on a Granted organisation.
- Reg 131's fit and proper test (convictions, bankruptcy, competence) is not something CH shows (`PEPR_REGULATIONS.md:126-136`). The brief must say what auto-approval checks and what it does not.
- v3 shares `persons`: add fields, don't rewrite statuses.

**Questions for the team:**
1. Policy/legal: does UK GDPR Article 22 apply to auto-approval, and does the CH role check meet Reg 131's fit and proper test, or only part of it? **Answered:** user, 3 Dec 2026, verbatim: "artucle 22 no longer applies to the UK - it does the current check they do is basically if the company is on cmpanies house and is that person a named director secratery etc".
2. Who can see the auto-approved place: admin only, or the basic user too? **Answered:** both the admin user and the basic user (user, 3 Dec 2026).
3. Is the CH result a one-off at submission, or re-checked? Is a dissolved, struck off or liquidating company "on Companies House"? **Answered (first part):** one-off at submission; the result and its date show in the history; no re-check (user, 3 Dec 2026, chosen option). **Answered (second part):** the company has to be active to be valid (user, 3 Dec 2026: "yes company has to be active to be valid").
4. Is the 1 to 9 ratio for the whole data or for Pending? Does the 30-row cap count rows after the split? **Answered:** ratio over all data (Pending, auto-approved and completed); the cap counts rows after the split (user, 3 Dec 2026, chosen option).
5. Delegated rows: labelled New or Change? With the approved person rejected or removed, can a delegated person still be accepted? **Answered (second part):** user, 3 Dec 2026, verbatim: "remove them and change to a basic user - they wil need to have their permissions updated again like the current process from a new approved person". **Answered (first part):** delegated rows get their own label, neither New nor Change (user, 3 Dec 2026, chosen option).
6. Rejection reason: free text (200 characters, optional, as now) or the EA tracker's 8 fixed reasons? Required? **Answered:** the EA tracker's 8 fixed reasons plus free text (user, 3 Dec 2026, chosen option). Wording comes verbatim from the Enrolment Tracker `Reference` tab at the Content stage. Required or optional: to settle at Content.
7. Does removing an auto-approved person ask for a reason and notify the applicant? For a delegated person, who is "the applicant"? **Answered (first part):** yes, ask for a reason, record it in the history and notify the applicant, as for a rejection (user, 3 Dec 2026, chosen option).
8. What shows as "actioned by" on an auto-approved row? **Moved to Content:** a wording question; `[Placeholder]` until then. It must not name a person (S19).
9. Does "kind of organisation" exist in the data? If not, new mock data is needed for S12. **Answered from the data:** `organisationType` exists in `app/data/submissions.json`: 536 "Companies House Company", 2 "Sole Trader". Rows for other kinds (partnership, overseas company) need new mock data.

## 3. Approach

Options written up for review in `app/docs/cdp-across-journeys/design-options/manage-people-design-options.html#ch-check` (served at `/docs/cdp-across-journeys/design-options/manage-people-design-options#ch-check`), as options 1 to 3 so they don't clash with that doc's options A to C of 19 Oct. In chat they were A to C: chat A = doc option 1.

- **Existing component or pattern to reuse:** v4 sub-navigation lanes (`subNavParam`, `rowsFor(req, lane)` in `app/lib/v4/allocation-layer.js`, as registration's four lanes); the allocation tabs (`app/lib/v4/allocation-workflows.js:124-132`); the activity timeline `app/views/v4/includes/allocation/activity.njk` with its "Application history" heading; `reject-application.njk` (extend with the fixed reasons); the existing remove flow (extend with a reason); `app/lib/person-validator.js` for the role match (add partner and member).
- **Reuse across journeys or keep isolated:** v4 approved people only. The history include is already shared; nothing new is shared.
- **Same in every option:** one row per application; the CH result stored once on the person with its date; history and case notes on the organisation page; fixed reasons plus free text on reject; reason and notification on removing an auto-approved person; no person named as the decider on an auto-approved row; admin and basic user both see auto-approved.

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| 1 | Lanes ([New approved people], [Changes], [Delegated people]) with allocation tabs in each; the new lane adds a CH check column and an [Auto-approved] tab | Yes | No: picked first, then changed after review of the options doc |
| 2 | One list, [Type] and CH check columns; [Auto-approved] tab after the allocation tabs | | **Yes, changed** (user, 3 Dec 2026, verbatim: "lets run with option 2, but auto approved tab should be completed, with auto approved in therre with the label to show its been verified") |
| 3 | As 1, but auto-approved is a fourth lane with no allocation tabs | | |

**Chosen approach (option 2, changed):**
- One list, one row per application. The existing "Application type" column (New / Change) gains the delegated person's own label; a new Companies House check column is added.
- No [Auto-approved] tab. The admin user's list gets the existing "Completed" tab back (today it is left out: `adminOmitTabs: ['completed']`, `app/routes/v4/cdp-migration.js:760`). Auto-approved applications sit in Completed, with a tag in the Companies House check column that shows they were verified. The basic user's Completed holds them too (Q2).
- Completed keeps the admin user's 12-month window (`app/routes/v4/cdp-migration.js:199-207`).

## 4. Content

Every piece of user-facing wording this change adds, changes or removes. Claude never writes wording: each row is reused verbatim from an existing file, pasted by the user, or a placeholder. AF = `app/lib/v4/allocation-workflows.js`; AT = `app/views/v4/approved-persons/includes/applications-tabs.njk`.

**Applications list** (`/v4/approved-persons/index`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| List | Tab label (admin user, brought back) | Completed | Existing: AF:132 |
| List | Tab summary | completed application{n_s} | Existing: AF:132 (`'completed ' + n + '{n_s}'`), noun `application` passed by `app/routes/v4/cdp-migration.js:212`; the basic user's Completed already renders it (AF:108) |
| List | Table caption | Completed applications | Existing: AF:132 / AF:109, as above; rendered today on the basic user's Completed |
| List | Empty state | No completed applications. | Existing: AF:132 / AF:110, as above |
| List | Completed paragraph | Showing applications from the last 12 months. Find historical applications on the organisation details page. | Existing: AT:66 |
| List | Completed column header | Actioned by | Existing: `app/views/v4/includes/allocation-cells.njk:94` |
| List | "Actioned by" value on an auto-approved row (never a person, S19) | Not applicable (grey hint style) | Existing: `app/views/v4/includes/allocation-cells.njk:149`. User, 3 Dec 2026: "lets use Not applicable style which is slightly grey" |
| List | Column header (kept) | Applications | Existing: AT:86 |
| List | Applications cell, one row per application | Approved person / Delegated person | Existing: `app/lib/data/applications.js:17` |
| List | Column header (kept) | Application type | Existing: AT:87 |
| List | Application type value, new | New | Existing: `app/routes/v4/cdp-migration.js:1197` |
| List | Application type value, change | Change | Existing: `app/routes/v4/cdp-migration.js:1197` |
| List | Application type value, delegated person | Change | Existing type value. User, 3 Dec 2026: delegated people are a Change (replaces their own label, Q5) |
| List | New column header: Companies House check | Removed: no column | User, 3 Dec 2026: "I dont think we need verification stuatus" (it was "Verification status") |
| List | Application status of an auto-approved row | Auto approved | User, 3 Dec 2026: "for auto approved cases we use Auto approved and for unverified we just use Accepted" |
| List | Check tag: verified at Companies House, auto-approved (in Completed) | Verified | User, 3 Dec 2026: "Verified is on companihes house" |
| List | Check tag: not verified, no match | Removed: can't happen | User, 3 Dec 2026: "the user cant add this in because the name wont appear in the frontstage". app-8187 is now a change |
| List | Check tag: not verified, not on Companies House | Other company type | User, 3 Dec 2026 |
| List | Kind of organisation beside Tag 4: sole trader | Sole Trader | Existing: `app/data/submissions.json:15900` (`organisationType`) |
| List | Kind of organisation beside Tag 4: other kinds (partnership, overseas company) | Removed: no list column; the 'other' example (app-8247, 000133) is now a change, as its data says Companies House Company | User, 3 Dec 2026 |
| List | Check tag: Companies House unavailable, entered by hand | Unverified | User, 3 Dec 2026: "Unverfied is entered manually" |
| List | Check value on change and delegated rows: needs review | Unverified | User, 3 Dec 2026 (replaces [Tag 6]) |
| List | Status tag on an accepted row whose person was later removed (grey) | Removed | Existing: `app/views/v3/caseworking/producer-view/version-2/includes/section-approved-persons.njk:30`. Decided by the user, 3 Dec 2026: "flag it as removed in the same column where we put it in as accepted or verified" |

**Organisation page** (`/v4/manage-organisation/organisation-details`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Organisation | History section heading | Application history | Existing: AF:941 |
| Organisation | History event: submitted | Application submitted | Existing: AF:587 |
| Organisation | History event: accepted | Accepted application | Existing: AF:589 |
| Organisation | History event: rejected | Rejected application | Existing: AF:590 |
| Organisation | History event: CH check result, with its date | [Body] | Placeholder |
| Organisation | History event: auto-approved | [Body] | Placeholder |
| Organisation | History event: removed, with reason | [Body] | Placeholder |
| Organisation | History event: applicant notified | [Body] | Placeholder |
| Organisation | Case notes (field, button; they share the history's one heading, `activity.njk:37`) | Carried verbatim from `app/views/v4/includes/allocation/activity.njk` | Existing |
| Organisation | Person card: CH check result and date | Removed (user, 3 Dec 2026): the organisation type is in the summary | Removed |
| Organisation | Person card status for an auto-approved person | Auto approved | From the list's status column |
| Organisation | Delegated person card row: whether they are an employee (a consultant is not) | Employee of organisation | Existing: `epr-regulator-service` `Resources/Views/Shared/Partials/_EnrolmentRequestDelegatedUser.en.resx` (Summary.EmployeeOfOrganisation) and `app/views/v3/cdp-migration/approved-persons/application-details.njk:145` |
| Organisation | Summary list "Organisation type" value: the record's `organisationType` (Companies House Company, Sole Trader) in place of Direct producer / Compliance scheme | Companies House Company | User, 3 Dec 2026: "still days direct producer when should be companies house company", from the live service (`epr-regulator-service` `Views/Applications/EnrolmentRequests.cshtml:66-67`) |
| Organisation | Summary list "Organisation type" value for an enrolment-only organisation | Partnership | User, 3 Dec 2026: "the different company types than can be on pEPR"; kinds named in the EA enrolment tracker, Queries and Decisions Log (partnerships, overseas companies not on Companies House, mutual societies, joint ventures), in the data's own style ("Companies House Company") |
| Organisation | Summary list "Organisation type" value for an enrolment-only organisation | Overseas Company | User, 3 Dec 2026: "the different company types than can be on pEPR"; kinds named in the EA enrolment tracker, Queries and Decisions Log (partnerships, overseas companies not on Companies House, mutual societies, joint ventures), in the data's own style ("Companies House Company") |
| Organisation | Summary list "Organisation type" value for an enrolment-only organisation | Mutual Society | User, 3 Dec 2026: "the different company types than can be on pEPR"; kinds named in the EA enrolment tracker, Queries and Decisions Log (partnerships, overseas companies not on Companies House, mutual societies, joint ventures), in the data's own style ("Companies House Company") |
| Organisation | Summary list "Organisation type" value for an enrolment-only organisation | Joint Venture | User, 3 Dec 2026: "the different company types than can be on pEPR"; kinds named in the EA enrolment tracker, Queries and Decisions Log (partnerships, overseas companies not on Companies House, mutual societies, joint ventures), in the data's own style ("Companies House Company") |

**Reject an application** (`/v4/approved-persons/reject-application`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Reject | H1 (moves from the text box label to the radios' legend) | Why are you rejecting {name}'s application? | Existing: `reject-application.njk:39` |
| Reject | Radio 1 | The company details are incorrect. | User-supplied file: EA `(Template) Enrolment Tracker.xlsx`, `Reference` tab |
| Reject | Radio 2 | The application has been withdrawn. | Same |
| Reject | Radio 3 | We are unable to approve the nominated Approved Person as they do not appear on Companies House as a Director or the Company Secretary. | Same |
| Reject | Radio 4 | We are unable to approve the nominated Approved Person as the name submitted does not match that of any Director or the Company Secretary listed on Companies House. | Same |
| Reject | Radio 5 | We are unable to approve the nominated Approved Person because they are not the correct authority for the organisation to fulfil this role. | Same |
| Reject | Radio 6 | We are unable to approve the nominated Approved Person because we have not been provided with evidence required to establish that they satisfy this role. | Same |
| Reject | Radio 7 | We are unable to approve the nominated Delegate because we have not been provided with evidence required to establish that they satisfy this role. | Same |
| Reject | Radio 8 | The application has been submitted to the incorrect National Regulator. | Same |
| Reject | Radio 9: other, reveals the free text box (user, 3 Dec 2026: "include other as an option so they can write it in the free text box") | [Radio 9] | Placeholder (user's word was "other") |
| Reject | Free text label, inside the Other reveal | [Label] | Placeholder |
| Reject | Free text hint (moves from the old single box) | We use this information in an email to {name} | Existing: `reject-application.njk:44` |
| Reject | Button | Reject application | Existing: `reject-application.njk:50` |
| Reject | Error: no reason chosen (a reason is required, user 3 Dec 2026) | [Error message] | Placeholder |
| Reject | Error: Other chosen, free text empty | [Error message] | Placeholder |
| Reject, Confirm remove | Page title prefix on error | Error: | Existing: `app/views/v4/approved-persons/index.njk:22` |
| Reject | Page title, unchanged (person and organisation are data) | Reject application - - GOV.UK | Existing: `reject-application.njk` pageTitle |
| Reject | Page title after an error: the existing prefix on the existing title | Error: Reject application - - GOV.UK | Existing: as the two rows above |
| Confirm remove | Page title, unchanged | You have selected to be removed from account – pEPR: Regulators' Service – GOV.UK | Existing: `confirm-remove.njk` pageTitle |
| Confirm remove | Page title after an error | Error: You have selected to be removed from account – pEPR: Regulators' Service – GOV.UK | Existing: as above |
| Reject, Confirm remove, Organisation | Error summary title | There is a problem | Existing: `app/views/v4/approved-persons/index.njk:65` |
| Organisation | Empty case note error (summary; the inline one is in `activity.njk`) | Enter a note | Existing: `app/views/v4/includes/allocation/activity.njk:51` |

**Remove an auto-approved person** (`/v4/manage-organisation/confirm-remove`)

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Confirm remove | H1, warning, paragraph, button | Unchanged | Existing: `confirm-remove.njk` |
| Confirm remove | Reason field label (auto-approved person only, Q7) | [Label] | Placeholder |
| Confirm remove | Reason hint | [Hint] | Placeholder |
| Confirm remove | Error if no reason | [Error message] | Placeholder |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| List | Single application (AT:100: one row per application now; user agreed removal, 3 Dec 2026) |
| List | Multiple applications (AT:100) |

Placeholders: the user chose to build with placeholders; wording comes later from content design (3 Dec 2026).

**Content designer check** (3 Dec 2026). The content designer's consistency findings, for the user to decide:

1. *Completed tab wording is new copy.* Checked: not so. The route passes the noun `application` (`app/routes/v4/cdp-migration.js:212`) and the basic user's Completed already renders "Completed applications" on `/v4/approved-persons/index?tab=completed`. Sources above corrected.
2. **Decided:** accept for now, tweak in future (user, 3 Dec 2026: "yes for now we can tweak in the future"). Auto-approved rows sit in Completed; S7 says the row must not just "say Accepted". The basic user's Completed shows an Application status column, so an auto-approved row there would show Accepted unless its tag says otherwise. (The Accepted and Rejected tabs it cites are the caseworking config, not the v4 page.)
3. **Decided:** keep verbatim, polish later (user, 3 Dec 2026: "fine we can poloish later"). Rejection radios 3 and 4 name only "Director or the Company Secretary"; the decided role rule also has "Partner or Member". The radios are verbatim from the EA tracker.
4. Capitals in the EA wording: "Approved Person", "Delegate", "National Regulator" against lower-case "approved person" in v4 (`confirm-remove.njk:38`, `pepr-style-guide.md:59-61`) and "Delegated person" in the data (`app/lib/data/applications.js:17`).
5. Reject page: once radios sit above the free text, the hint "We use this information in an email to {name}" may read as describing the choice. Brief places it on the free text (inside Other).
6. History and case notes share one heading in `activity.njk:37` (default "Submission history"; "Application history" passed in). `organisation-details.njk` does not include `activity.njk` today. Two versions of note wording exist: `activity.njk:47,73` ("Add a note", "Case note added") and `explorations/organisation-view/includes/section-notes.njk:6` ("Add note", "Note added"). Brief uses `activity.njk`.
7. `activity.njk:67` already prints "Reason:" before a reason; the "removed, with reason" event should not repeat it.
8. "Needs review" ([Tag 6] note) against the one-word "Review" used in the registration checklist (`app/data/changes/registration-details-design-options.json:50`).
9. "Sole Trader" is the data value (`app/data/submissions.json:15900`); sentence case would give "Sole trader".

## 5. Plan

v4 only. R = `app/routes/v4/cdp-migration.js`.

- **Pages and files that change:**
  1. **Data:** Companies House check results as mock data, stored once per person with a check date (S9, S10). **Assumption:** a v4-only file keyed by person id (for example `app/data/v4-companies-house-checks.json`), so `submissions.json` and v3 stay untouched (S31). It holds the result (verified, no match, not on Companies House with its kind of organisation, entered by hand), the date, and which new people are auto-approved. Ratio about 1 new to 9 changes over all the data; exactly 1 entered by hand; at least 1 of each other result. No live API call. `person-validator.js` is not changed (see Gotchas).
  2. **R, `loadRequests` and its callers:** one row per application, not per request (S1). Application type: New, Change, or the delegated label (S5, Q5; a change on a pending registration counts as a change). Hold-back looks across the organisation's rows (S2, both `heldBack` copies). `AP_PENDING_LIMIT` counts rows (Q4). Auto-approved people are Accepted with an `autoApproved` flag and no human decider (S18, S19).
  3. **R, `apAllocation`:** drop `adminOmitTabs: ['completed']` so the admin user has Completed (option 2, changed). The basic user's Completed also lists auto-approved rows (Q2).
  4. **`app/views/v4/approved-persons/includes/applications-tabs.njk`:** remove "Single application" / "Multiple applications"; add the Companies House check column with its tags; the delegated label in Application type.
  5. **`app/views/v4/approved-persons/reject-application.njk` and its POST in R:** the 8 fixed reasons plus Other with a free text reveal; a reason is required, with error summary and inline errors. Record the reason and an "applicant notified" event.
  6. **`app/views/v4/manage-organisation/confirm-remove.njk` and its POST in R:** for an auto-approved person only, a reason field (required) and an "applicant notified" event (Q7). Existing wording unchanged. Delegated people become basic users, as the page already says (Q5).
  7. **`app/views/v4/manage-organisation/organisation-details.njk` and its GET in R:** include `includes/allocation/activity.njk` with the "Application history" heading and case notes, plus an add-note POST (S23). Show the Companies House result and date on the person card.
  8. **`app/views/v4/VERSION.md`:** update "Approved and delegated people" and the line saying the activity timeline is not on these pages.
  9. **Tests:** a small route test for one row per application, the hold-back across rows, and a required reason on reject.
- **Must not change:** v3 (any page or data); `app/data/submissions.json`; the registration, packaging data and CSoC lists; the shared allocation tabs for other sections; the existing wording of `confirm-remove.njk`; the change of approved person process; the regulator index.
- **How we check it:**
  - `npm test` passes
  - `node scripts/check-copy.js` passes
  - Pages expected to change in the snapshot compare: `/v4/approved-persons/index` (each tab, both personas), `/v4/approved-persons/reject-application`, `/v4/manage-organisation/organisation-details` (organisations with applications), `/v4/manage-organisation/confirm-remove`. Nothing in v3, registration, packaging data or CSoC.
  - Pages to open: the list as the admin user (Unassigned, Assigned to team, Assigned to me, Completed) and as the basic user (To action, Completed); one organisation of each kind (verified and auto-approved, no match, not on Companies House, entered by hand, change, delegated held back); the reject page with each error; remove an auto-approved person.
  - Scenarios to walk: S1–S8, S10–S12, S15, S16–S20, S22–S24, S27–S29. S9 and S13 by reading the data (no re-check; near matches are not auto-approved).

Agreed by the user, 3 Dec 2026 ("yes agree").

## 6. Verification

3 Dec 2026.

- `npm test`: 288 passed (7 new in `tests/routes/v4-approved-people.test.js`), 17 of 17 data checks, all journey checks.
- Copy check: passes (run on a private index, before the commit).
- Snapshot compare (`before-approved-people-ch` → `after-approved-people-ch`): 1010 pages, 27 changed, 0 status changed. All planned: `/v4/approved-persons/index` (and the bare, accept and transfer addresses without an id, which redirect to it), `reject-application`, 10 `confirm-remove`, 11 `organisation-details`. **Not planned:** `/v4/explorations/regulator-index/dashboard?persona=basic-user`, which reads the same rows: its template is unchanged, its rows are now one per application ([Tag 1] for delegated, "Single application" on every row). Left as it is; flagged to the user.
- Found and fixed while verifying: the 30-row cap split organisation 678901 (approved person in, delegated person out), so the delegated card lost its status and hold-back. The organisation page and the hold-back rule now read every application; only the lists are capped (test added).
- Scenarios walked in the running prototype: S1 (two rows for 000086), S2 (000086 delegated card held back), S3 (removing 900143's auto-approved person moved Maria Fairbairn to basic users), S4 (900120: delegated not held back behind an auto-approved person), S7 (remove with reason; empty reason refused; history shows removal, reason, notified; the Completed row's status now says Removed, see below), S10 and S27 (Betapack app-8209, entered by hand: reject with no reason refused, Other with no text refused, reason 4 recorded and shown as "Reason:"), S11/S12 tags on the list, S18 (admin Completed 108, 4 auto-approved), S19 ("Actioned by" [Body]), S20 (Pending 30 rows), S23 (history on 900143), S24 (basic user Completed 7 own + 4 auto-approved), S28 (notified events). By reading code or data only: S5, S6, S9, S13, S15, S16, S17, S29–S31.
- Follow-up fixes after review (same day): the admin user's Completed shows the Application status column (Accepted, Rejected and auto-approved rows were indistinguishable); rejecting a change of approved person no longer makes the delegated people basic users while an accepted approved person stays (walked on 678901: app-8051 rejected, delegated people kept); decided delegated rows stay in Completed after demotion; header comments updated.
- S7 decided (user, 3 Dec 2026): an accepted row whose person was later removed shows Removed (grey) in the status column, for any accepted person, not only auto-approved ones. Walked on 900143: removed app-9218, admin and basic user Completed both show Removed; the other verified rows still show Accepted (test added). The dashboard exploration change and the content rows added after agreement were both accepted by the user ("fine").
- One approved person per organisation (user, 3 Dec 2026, from 000086 showing two): 98 organisations held an accepted approved person and a pending one. In v4 the pending one is the organisation's only approved person (the V1 change process removes the old one first); the accepted one is off the organisation page and out of the lists (dropped, not shown as Removed). v4 only, v3 untouched. Knock-on: rejecting a change now leaves no accepted approved person, so the delegated people become basic users (the Q5 rule). Snapshot compare (`after-approved-people-ch` → `after-one-ap`): 18 changed, all v4: the approved people list and its id-less addresses, organisation details 000114, 000119, 678901, the regulator index dashboard exploration, and the organisation view exploration for 000108 (its approved person is now the pending one). 3 confirm-remove links for the old people are gone. Admin Completed 108 → 106. Test added.
- List tags (user, 3 Dec 2026): the Companies House column stays, with Verified, Other company type and Unverified (entered by hand, changes and delegated people); the status stays Accepted; a delegated person's type is Change; "no match" can't happen, so app-8187 is now a change (new applications 8 → 7). Walked on the admin list: Completed, Assigned to team and Unassigned show only those tags and only New or Change.
- Columns (user, 3 Dec 2026): Application type (New or Change, plain text) moved beside Applications so the person and new-or-change read apart; the check column is headed Verification status.
- No Companies House column on the list (user, 3 Dec 2026): an auto-approved row's status says Auto approved (green); a person's acceptance stays Accepted. The tags Verified, Other company type and Unverified now show only on the organisation page card and in the history. Supersedes "status stays Accepted" above.
- Actioned by on an auto-approved row says Not applicable in the grey hint style (user, 3 Dec 2026), checked on the admin user's Completed tab.
- Central data check (3 Dec 2026): npm test 294 passing, including 4 tests that hold every new, rejected and removed row to the central data. Snapshot compare before-central-data → after-central-data: changed pages are the v4 approved people list, accept, reject and transfer pages and the organisation pages with changed people, and, because the data is shared, the v3 approved people and enrolment allocation pages (new delegated roles, 2 more rejected) plus v4 regulator index counts and the organisation view's users. No page errors. Process map and VERSION.md refreshed.
- Rejected examples (user, 3 Dec 2026), in the central data, each with a decider, a date and one of the 8 fixed reasons verbatim: 2 rejected new applications (made-up 900187 overseas company, 900188 partnership), 2 rejected changes of approved person (000103, 000133; the earlier approved person counts as already removed, as for a pending change), reasons on the 2 delegated people already rejected, and 2 auto-approved people removed later (900101, 900102), which show Removed (user's rule). person.decision and person.removal carry them; the card, list and history read them as they read a session decision, and those organisations' delegated people are basic users. The auto-approved test now expects Removed for a removed one.
- Delegated people (user, 3 Dec 2026): every delegated person in submissions.json has a senior job title that is not Director or Company Secretary, and half (179 of 358, by person id) are consultants: Employee of organisation No, with a consultant title. Shared data, so v3 shows the new roles too. The v4 card adds the live service's Employee of organisation row for delegated people. The live card calls the role Job title; v4 keeps Company role.
- Central data (user, 3 Dec 2026, "we aren't fudging anything"): the Partnership, Overseas Company, Mutual Society and Joint Venture types on 323334, 141516, 000100 and 575859 are reverted: those are real Companies House companies (organisations.json comes from the public register). Pending new applications now belong to 6 made-up enrolment-only organisations (900181 to 900186, declared in organisations.json's _comment), with their people in app/data/enrolments.json: a sole trader, a partnership, an overseas company with no UK number, a mutual society, a joint venture (not on Companies House) and one entered by hand. v4 reads them through applications.getApplicants(..., { withEnrolments: true }); v3 does not. 000099 and 000114 are changes again. FC and BR companies count as Companies House companies (user). The two central Sole Traders stay as they are (user), a known inconsistency: both are Ltd companies with numbers. Tests now check every new row against the central data.
- Person card (user, 3 Dec 2026): the [Label] check row is removed, because it is about the organisation and the type is at the top. An auto-approved person's Status tag says Auto approved, as in the list. Walked on 000100, 900143 and 000114.
- List volumes (user, 3 Dec 2026): Unassigned has 30 (every pending new application, then 24 changes), the team 25, so the pending cap is 55 and new applications are always kept. Kite Environmental Solutions (575859) is a Joint Venture, so 5 not on Companies House wait in Unassigned. 100 more auto-approved examples: the 100 newest accepted approved persons at an English Companies House company are marked verified. The seed's batches now count from the first assigned row, so the basic user still gets 10. Supersedes the 30-row cap (Q4).
- More company types (user, 3 Dec 2026), v4 only, from the EA enrolment tracker's Queries and Decisions Log: Partnership (323334, role Partner), Overseas Company (141516) and Mutual Society (000100) join Sole Trader (000099) as "Other company type" new applications. LLPs are on Companies House, so they follow the verified path as a Companies House Company. The Companies House number row shows only for a Companies House company. New applications are now 9.
- Application history (user, 3 Dec 2026): the separate Companies House check row is removed, as it repeated the submission row (the check stays on the person card).
- Organisation page (user, 3 Dec 2026): "Organisation type" in the summary at the top shows the record's organisationType (Companies House Company, Sole Trader); the person card's check row is back to [Label] (96cc122f's card row reverted). app-8247 (000133) is now a change, so new applications are 6. Walked on 000114, 000099 (Sole Trader) and 900143.
- Commits: b7d65423, 6f6e8cca, 9a445bf6 (S7), 6d615cd3 (one approved person), d394f4d0 (list tags), 072f1983 (columns), 986b341b (Auto approved), 690fb006 (Not applicable), 96cc122f (Organisation type on the card), then Organisation type in the summary.
