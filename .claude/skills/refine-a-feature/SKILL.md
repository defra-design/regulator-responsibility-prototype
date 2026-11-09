---
name: refine-a-feature
description: >
  For GOV.UK Prototype Kit prototypes only. Prepare for backlog refinement and
  three amigos sessions, then capture what they decide. Interrogates a feature
  from a prototype page or journey, a pasted ticket or epic, a brief or doc,
  or an idea in chat, and writes one Markdown pack ready for Jira and
  Confluence: the problem and user needs, a story map slice, user stories, an
  example map (rules, examples, questions) per story, unhappy paths,
  non-functional needs, INVEST checks and split proposals, and the questions
  each perspective must answer. After the session it records decisions and
  answers, writes Given/When/Then acceptance criteria and judges each story's
  readiness. Follows the GOV.UK Service Manual, government practice and
  Example Mapping. Use when the user says "/refine-a-feature", "prep for
  refinement", "three amigos", "3 amigos", "write the stories for", "break
  this epic down", "acceptance criteria for", "example map", "is this story
  ready", or pastes notes from a refinement session.
---

# refine-a-feature

Give a refinement or three amigos session what it needs to be short and
decisive: **the stories, the rules, concrete examples, and the questions only
the people in the room can answer.** Then capture what they decided.

A story is "a prompt for a conversation", not a specification
([Service Manual](https://www.gov.uk/service-manual/agile-delivery/agile-tools-techniques)).
The pack prepares that conversation. It never replaces it, and it never
decides what the team should decide.

Read `references/refinement-practice.md` before the first run in a session.
Cite it for every practice you apply. Never quote best practice from memory.

## How this differs

| | refine-a-feature | brief | ready-for-build |
|---|---|---|---|
| Question | What exactly are we building, and what don't we know yet? | How will Claude build this change in the prototype? | Can engineers build this feature? |
| For | The team in refinement and three amigos | The designer and Claude | Engineers at handover |
| Output | Markdown pack for Jira and Confluence | `briefs/*.md` | Scenarios, gaps, build guide |

A refined story can feed a brief (to change the prototype) or a build guide
(to hand over). Offer the next step; don't start it.

## Rules

- **Never write or reword user-facing copy.** Error messages, labels and hint
  text in the pack are quoted verbatim from an existing page with
  `file:line`, or left as `[Error message]`. Copy belongs to the content
  designer.
- **Never estimate.** Sizing belongs to the developers (Scrum Guide).
- **No final Gherkin before the session.** Prepare rules and named examples;
  formulate Given/When/Then after the team has agreed them (Wynne).
- **Never answer a question for the team.** If the sources do not settle it,
  it is a question in the pack, with who can answer it. An example whose
  outcome is unknown is a question, not an example.
- **Tag every claim** `grounded`, `team-stated` (with date) or `assumption`.
  Anything that does not come from users or a source is an assumption
  (Service Manual, learning about users).
- **Readiness is a judgement, not a gate.** Only an unresolved dependency on
  another team, system or supplier blocks a story (Cohn).
- **Decisions with legal effect stay with a person.** If a story automates a
  grant, refusal, acceptance, rejection or cancellation, write it as support
  for a human decision and raise it as a question.

## Ask first

In one message:

1. **What to refine** — a prototype URL or folder, a pasted ticket or epic, a
   brief or doc, or a description. If nothing is given, ask for it.
2. **Prepare or capture?** Prepare a pack before the session, or update an
   existing pack after it (ask for the notes, photo or transcript).
3. **Who will be in the room**, by perspective: business (product manager or
   business analyst), development, test, and anyone else. Unknown is fine;
   the pack will say who is needed.

<!-- repo-only -->
Also ask which version and folder, if it is a prototype page.
<!-- /repo-only -->

## Prepare

### 1. Gather what is already known

Read every source before asking anything, so the session only spends time on
what nobody has written down.

| Input | Read |
|---|---|
| Prototype page or journey | The templates, routes, data and any README for the area. Note every state, branch, permission and validation the code already handles. Run the prototype and open the pages if it helps. |
| Ticket or epic | The text as given. Separate what it says from what it assumes. |
| Brief or doc | The doc, and every source it links. |
| Idea in chat | Interview the user: 1–3 questions per round, on problem, users, trigger and outcome, until you can write the problem section. |

Then find the evidence: user needs, research, legislation and policy, earlier
decisions, and any scenarios already catalogued for this area.

Three checks before you state anything about a prototype:

- **A rule holds everywhere you say it does.** Read the code for every
  section, role and branch it covers. A rule true for one section is written
  as true for that section only.
- **Where a requirement or need and the code disagree, it is a question.**
  Quote both. Never pick one.
- **Where the prototype's behaviour cannot prove a rule, say so.** For
  example, state kept per browser session proves nothing about two people
  acting at once.
<!-- repo-only -->

| Evidence | Where it is here |
|---|---|
| User needs (cite IDs like `CWM-04`) | `app/docs/caseworking/research/_user-needs.json`, `/docs/caseworking/research/regulator-user-needs` |
| Pain points (primary research) | `app/docs/cdp-across-journeys/research/rpd-regulators-pain-points.html` |
| Regulations and guidance | `app/docs/shared/guidance/` (epr-regs, roles, AI playbook) |
| Domain rules | CLAUDE.md: annual cycle, obligation status, registration vs CSoC statuses, allocation |
| Scenarios already catalogued | `app/docs/*/audits/_*-scenarios.json`, `*-scenarios-and-gaps.html` |
| Version context | `app/views/{version}/VERSION.md`, feature folder READMEs |
| Earlier decisions | memory, `briefs/`, `app/data/changes/` |

Do not use the prototype as evidence that users need something. It is the
thing being refined.
<!-- /repo-only -->

### 2. Write the problem and context

Problem, every actor, the user needs (verbatim, with IDs), the When and
Because, how we'll know it worked, constraints with their clause, and what
comes before and after in the journey, including letters and emails
(Service Standard points 1, 2, 4 and 10).

### 3. Draft the stories

"As a … I need … so that …", each traced to a need. If you cannot write the
goal, say so and question whether the story is needed (Service Manual,
writing user stories). Reject "so that I comply with the law" as a goal
(Defra). Place each story on the story map slice: in this slice or later.

### 4. Pre-fill an example map per story

- **Rules** you can source, each tagged.
- **Examples** under each rule, named "The one where …", with concrete,
  realistic data (names, dates, amounts) and the outcome. When an example
  names a real record, open it in the running prototype in a fresh session
  and check its state, period and holder match what the example says.
- **Questions** for anything you cannot source, each with the perspective or
  specialist who can answer it.

Read the map back as Wynne does: many questions means not enough is known;
many rules means the story is big; a rule with many examples may be too
complex.

### 5. Work out the unhappy paths

For each input, state and rule: valid, missing or default, invalid, and what
the user sees (GOV.UK Pay's pattern). Then the conditions that apply: empty
state, no permission, someone else already acted on it, stale data, large
volumes, a dependency unavailable. Ask the tester's question for each story:
"What about this, what could possibly happen?"

### 6. Add non-functional needs

Accessibility criteria specific to this component's high-risk barriers, not a
copy of WCAG (Inside GOV.UK). Security and privacy, performance, monitoring
and who responds (points 9 and 14). Leave team-wide definition-of-done items
out of each story.

### 7. Check and split

Run INVEST on each story: Pass, Query or Fail, one line each. Split when a
story fails Small, has more than about 10 criteria (Defra) or many rules:
name the source of variation (path, rule, data, interface, workflow step,
operation), keep one in the first story and defer the rest. Prefer a split
that lets a story be dropped; a spike is the last resort (Lawrence and Green,
SPIDR). A slice that relaxes a legal rule can be built first but not released
without it.

### 8. Try to break it

Give the stories, example maps and unhappy paths to one fresh agent, with
`references/refinement-practice.md`. It only reads. Ask it to play the tester
and the developer: find missing examples, unhappy paths, dependencies and
questions, and check every rule, example, quote and `file:line` against the
code. Check its strongest claims yourself before acting on them. Add what
holds up; tell the user what you rejected. Bugs it finds in the prototype go
in the pack as "Prototype issues found while preparing", not fixed.

### 9. Write the pack

Copy `template.md`. Fill sections 1–6; leave 7 and 8 for after the session.
Drop any template row that does not apply rather than writing "N/A". Group
the session questions by perspective and ask each only what the sources
could not answer.

Ask where to save it. If the user has no preference, use
`refinement/<YYYY-MM-DD>-<slug>.md`.
<!-- repo-only -->
Here, default to `app/docs/<topic>/requirements/<feature>-refinement.md`,
served at `/docs/<topic>/requirements/<feature>-refinement`. Keep the
`<!-- description: -->` line. The folder's section lists it automatically;
don't add it to `DOCS_SECTIONS`. If the area already has a pack, update it.
<!-- /repo-only -->

Run the **`content-designer`** agent on the pack's prose, at the same time as
step 8. Tell it to skip quoted copy, quoted user needs and quotes from the
practice reference. Apply what you agree with, and tell the user what you
declined. Define the pack's working words once, near the top.

Then tell the user: where the pack is, the stories, which perspectives must
be in the room, and the three questions that most need answering.

## Capture (after the session)

1. Read the pack and the session notes. Ask about anything in the notes you
   cannot place.
2. Record each **decision** with who made it, and each **answer** against its
   question, tagged `team-stated` with the date. Change rules and examples to
   match. Never resolve a question the notes leave open.
3. Add new stories or splits the session agreed. Remove deferred ones from
   this slice.
4. **Formulate acceptance criteria** from the agreed examples, one
   `Scenario` per example: declarative, one idea per step, the same words for
   the same thing, no clicks, field names or URLs. Check each against "Will
   this wording need to change if the implementation does?" (Cucumber). Put
   implementation detail in Technical notes. Quote any copy verbatim or use a
   placeholder.
5. **Judge readiness** per story: Ready, Ready with questions, or Not ready,
   with the reason. Use the team's thumb vote if the notes have it. Only an
   external dependency blocks.
6. Fill sections 7 and 8, set Status to Refined with the date, and give the
   user the ticket blocks to paste.
7. Offer the next step once: a `brief` to change the prototype, or
   `ready-for-build` to hand over.

## Keep it in proportion

Card, conversation, confirmation: add documents "only if they are clearly
needed" (Jeffries). A small story gets a short pack. Never pad a section to
fill the template.
