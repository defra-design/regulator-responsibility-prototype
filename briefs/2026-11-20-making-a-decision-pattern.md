---
title: Making a decision design pattern page
status: draft
started: 2026-11-20
area: docs — design patterns (app/docs/design-patterns/patterns/)
---

<!-- status: draft → agreed → building → done. The copy check reads every brief whose status is not done. -->
<!-- For a small change, write "Not needed" and the reason in any section that does not apply. -->

# Making a decision design pattern page

## 1. Context and goal

- **Problem and trigger:** The design patterns library has no page for how a regulator makes a decision on a submission. Trigger: the user asked for one on 20 November 2026, with a screenshot of the Batteries EPR beta prototype decision page as the reference. **To confirm:** what prompted it now, and what the page is for (record what we do, propose the Batteries layout, or compare the two).
- **Who:** Readers of the pattern library — designers and developers on the regulator work. **Assumption.** The pattern itself is for the regulator who decides on a submission (admin user and basic user).
- **User needs:** **To confirm.** Candidates that mention decisions in the user needs log: CWM-05, CWM-24, CWM-25, CWM-26, INV-05.
- **Evidence:**
  - Reference screenshot, Batteries EPR beta prototypes version 4, "July to September 2026 decision", captured 20 November 2026 (`~/Downloads/July-to-September-2026-decision-ERP-UK-Ltd-version-4-Batteries-EPR-beta-prototypes-11-20-2026_04_57_PM.png`).
  - This prototype's decision pages today, one page per action: `app/views/v4/packaging-data/{accept,query,reject}-submission.njk`, `app/views/v4/registration/{grant,query,refuse,cancel}-registration.njk`, `app/views/v3/certificates-of-compliance/main/{accept,cancel}-certificate.njk`.
  - Existing pattern pages and their structure (Example, When to use this pattern, When not to use this pattern, How it works): `app/docs/design-patterns/patterns/_pattern-submission-history.html`.
- **Outcomes:** **To confirm.** Draft: someone designing or building a decision page can see one agreed pattern and when to use it.
- **Done looks like:** A "making a decision" page is listed in the pattern library side navigation and overview, with an example, when to use it, when not to use it and how it works. **Assumption** — follows the existing pattern pages.
- **In scope:**
  - One new pattern page in `app/docs/design-patterns/patterns/`.
  - A link to it from `patterns.html` and from the side navigation of the nine existing pattern pages.
- **Out of scope:**
  - Changing any v3 or v4 decision page to match the pattern — the request is for a pattern page only. **Assumption.**
  - Allocation — it has its own pattern page.
- **Constraints:**
  - The screenshot is another service (batteries, schemes, "Return the submission"). Its vocabulary is not this prototype's: registration is Granted / Refused / Cancelled / Queried, re-submissions Accepted / Rejected, CSoC Accepted / Cancelled with no query action (CLAUDE.md "Domain"; memory `coc-reject-cancel`).
  - A decision with legal effect stays with a human (`app/docs/shared/guidance/ai-playbook.md`).
  - Nothing in the library is signed off; docs styling lives in `_docs.scss`, no per-doc styling.
  - The nine pattern files and `patterns.html` have uncommitted changes in the working tree today. Check `git status` before editing them.
- **Data:** Not needed — a static docs page. The example needs one sample organisation and period. **To confirm** which.
- **Decisions already made:** For future design (user, 26 Nov 2026): grant and accept get an optional note, not a required reason. Cancel after a decision stays, verbatim: "regulations say granted and accepted can be cancelled so this is a regaultion requirement, proposal isnt true". Attachments are in future scope (`2026-11-26-attachments.md`). Source: "W&CE Case Management — HL Solution Overview (WIP)" v0.3, 24 Nov 2026 (solutions architect; not in the repo), which records each decision with its reason and the submission version it was made against, and treats accepted and approved as final.
- **Assumptions:** marked above.

**Clarity:** after round 0 (files read, no questions answered yet)

```
Goal and outcomes   0.4 / 0.8  ↑ purpose of the page and trigger unclear
Users and evidence  0.5 / 0.7  ↑ user need IDs not confirmed
Scope               0.6 / 0.7  ↑ one combined page, or the current page-per-action pages?
Data and rules      0.6 / 0.7  ↑ which decisions and vocabulary the pattern covers
Done                0.6 / 0.7  ↑ assumed from existing pattern pages
```

## 2. Scenarios

Not started. Runs after section 1 passes the clarity gate.

| # | Scenario | Expected | Source |
|---|---|---|---|
| S1 | | | |

**Gotchas:**

**Questions for the team:**

## 3. Approach

Not started.

- **Existing component or pattern to reuse:** the pattern page layout in `app/docs/design-patterns/patterns/_pattern-submission-history.html`.
- **Reuse across journeys or keep isolated:**

| Option | What it means | Recommended | Chosen |
|---|---|---|---|
| A | | | |
| B | | | |

## 4. Content

Not started. The rows below are the wording seen in the reference screenshot. They are recorded as evidence, not agreed as wording for this page.

| Page | Slot | Wording (exact) | Source |
|---|---|---|---|
| Reference screenshot | Caption | ERP UK Ltd | Screenshot, 20 Nov 2026 |
| Reference screenshot | H1 | July to September 2026 decision | Screenshot, 20 Nov 2026 |
| Reference screenshot | Body | No members selected. | Screenshot, 20 Nov 2026 |
| Reference screenshot | Legend | What's your decision? | Screenshot, 20 Nov 2026 |
| Reference screenshot | Radio | Accept the submission | Screenshot, 20 Nov 2026 |
| Reference screenshot | Radio | Query the submission | Screenshot, 20 Nov 2026 |
| Reference screenshot | Radio | Return the submission | Screenshot, 20 Nov 2026 |
| Reference screenshot | Label | Message to the scheme | Screenshot, 20 Nov 2026 |
| Reference screenshot | Hint | Optional if you're accepting the submission. | Screenshot, 20 Nov 2026 |
| Reference screenshot | Character count | You have 1,000 characters remaining | Screenshot, 20 Nov 2026 |
| Reference screenshot | Label | Attach a file (optional) | Screenshot, 20 Nov 2026 |
| Reference screenshot | Label | Internal note (optional) | Screenshot, 20 Nov 2026 |
| Reference screenshot | Hint | The scheme will not see this. You can read it on Submission details. | Screenshot, 20 Nov 2026 |
| Reference screenshot | Button | Send to the scheme | Screenshot, 20 Nov 2026 |
| Pattern page | Title, description, H1, body, side navigation label | [Placeholder] | Placeholder |

**Wording to remove**

| Page | Wording (exact) |
|---|---|
| | |

**Content designer check:**

## 5. Plan

Not started.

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
