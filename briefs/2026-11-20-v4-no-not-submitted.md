---
title: v4 has no "Not submitted"
status: draft
started: 2026-11-20
area: v4 (all of it: certificates of compliance, organisation view, regulator index)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# v4 has no "Not submitted"

## 1. Context and goal

- **Problem and trigger:** v4 still shows a certificate or statement of compliance that no one has submitted, with the status "Not submitted". With case management, a case exists only once something has been submitted, so v4 cannot show it. Trigger: the user saw a "Not submitted" row in the v4 CSoC search (20 Nov 2026).
- **Who:** admin user and basic user, all nations, in v4.
- **User needs:** [not yet linked]
- **Evidence:** User, chat, 20 Nov 2026: "for v4 - across all of it the concept of not submitted is not a thing. We can only view casses once something has been submitted. only apply to v4". And: "When we intropduce case manaegement we dont have the concept of not submitted. we can only show cases when they have submitted".
- **Outcomes:** A regulator in v4 only ever sees submissions that exist. Nothing in v4 lists, counts, allocates or opens a certificate or statement that has not been submitted.
- **Done looks like:** No v4 page shows the status "Not submitted" for a current case, and no v4 link opens a details page for one. v3 pages are unchanged in the snapshot compare.
- **In scope:** where v4 shows it today (checked in the running prototype, 20 Nov 2026):
  - CSoC search results. Done in commit `5b1cd02e`.
  - Basic user "Assigned to me": one seeded not-submitted scheme (REPIC, 363738). Four not-submitted direct producers are also seeded onto other team members.
  - Certificate details for a not-submitted certificate (for example `certificate-details?orgId=100049`): the "is not submitted so the information will update" line and the "Not submitted" status.
  - The re-submission a cancellation leaves behind: the link from a cancelled submission opens details with `resubmissionView=not-submitted`.
  - Organisation view: a not-submitted certificate is added to the open cases (`app/routes/v4/explorations/organisation-view.js:119`).
  - CSoC Excel export: rows with status "Not submitted".
  - Dead code that only serves these (tab keys, counts, sort ranks).
- **Out of scope:**
  - v3, all of it. The user said v4 only.
  - Registration, packaging data and approved people in v4. They already leave "Not submitted" out (`app/routes/v4/cdp-migration.js:120`, `:450`).
  - `app/data/certificates.json` and `app/lib/data/`. v3 shares them, so v4 filters and the data stays.
- **Constraints:** v3 and v4 are independent. Shared data loaders must not change behaviour for v3. v4 CSoC search, lists and details must keep working for Pending, Accepted and Cancelled.
- **Data:** `enrichCertificates` gives 28 certificates with `submissionStatus` "Not submitted" (27 direct producers, 1 scheme) and 3 with `reviewStatus` "Cancelled". No "Late" rows today, but v4 code treats "Late" as "Not submitted".
- **Decisions already made:** No "Not submitted" in v4; a case exists only once submitted (user, 20 Nov 2026). This replaces, for v4 only, the 3 Aug 2026 decision that "Not submitted" means every producer without a final submission.
- **Assumptions:**
  - **Assumption:** "Late" is treated the same as "Not submitted" and goes too.
  - **Assumption:** a v4 details URL for a not-submitted certificate, typed by hand, redirects to the list.

**Clarity:** see chat, round 1.

## 2. Scenarios

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:**

## 3. Approach

- **Existing component or pattern to reuse:**
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| | | | |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:**

## 5. Plan

- **Pages and files that change:**
- **Must not change:**
- **How we check it:**
  - `npm test` passes
  - Pages expected to change in the snapshot compare:
  - Pages to open:
  - Scenarios to walk:

## 6. Verification

- `npm test`:
- Copy check:
- Snapshot compare (pages changed vs expected):
- Scenarios walked:
- Commit:
