---
name: service-assessment-check
description: >
  For GOV.UK Prototype Kit prototypes only. Check how ready a prototype,
  journey or section is for a GDS service assessment. Goes through all 14
  points of the Service Standard for the phase being assessed (alpha, beta or
  live), gathers what the project already shows, asks the team for what only
  they hold, and writes a doc rating each point Red, Amber, Green or Cannot
  assess from here, with what the team cannot yet show. It reuses
  ready-for-build and accessibility-review results rather than testing again.
  Use when the user asks to "check this against the Service Standard", "run a
  service assessment check", "are we ready for a service assessment", "are we
  ready for an alpha / beta / live assessment", "mock assessment", "Service
  Standard RAG", "what can't we show a panel yet", or is preparing to book an
  assessment. To ask whether a feature can go to engineers, use ready-for-build
  instead.
---

# service-assessment-check

Answer one question: **are we ready to face a service assessment panel, and
what can we not yet show?** Rate each of the 14 Service Standard points, back
each rating with a source, and write one doc.

GOV.UK tells teams to do this before booking: "check your service against the
Service Standard to see if you're covering all the points" ([Book a service
assessment](https://www.gov.uk/service-manual/service-assessments/book-a-service-assessment)).

This skill changes nothing except its own doc. It never fixes gaps or changes
copy.

## How this differs from ready-for-build

| | ready-for-build | service-assessment-check |
|---|---|---|
| Question | Can engineers build this feature? | Are we ready for a panel? |
| Covers | A page, folder or flow | The section, its wider journey, the team, technology and operations |
| Evidence | The running prototype, tested | Research, decisions, team answers, plus ready-for-build's results |
| When | Each feature, at handover | Before an assessment, and while closing gaps |
| For | Engineers, designers, analysts | Service owner, delivery lead, product lead |

A section can pass every ready-for-build gate and still be Amber here, because
no real users have tried it. That difference is why both exist.

## First-time setup

1. **It is a GOV.UK Prototype Kit.** `package.json` lists `govuk-prototype-kit`
   in `dependencies`. If it does not, stop and tell the user this skill only
   supports GOV.UK Prototype Kit prototypes.
2. **The sibling skills are available.** ready-for-build and
   accessibility-review supply the evidence for points 2, 4, 5 and 13. Without
   them, those points can only be rated from existing reports.
3. **The `content-designer` agent is available** for step 7. Without it, say
   in the doc that its wording was not checked.

## Ask first

Ask these in one message. Do not start without the first two.

1. **What to check.** A journey, a section or the whole prototype.<!-- repo-only --> Also which version and folder.<!-- /repo-only -->
2. **Which phase to check:** alpha, beta or live. Ask on every run, because
   everything is rated against this. If nobody knows, tell the user to find out before continuing.
   Do not assume one from the prototype.<!-- repo-only --> This project is in
   beta, so offer beta first, but still ask.<!-- /repo-only -->
3. **Whether an assessment is planned**, when, and who will run it.

## Know what you can and cannot rate

Read `references/service-standard.md`. It holds the GOV.UK wording for all 14
points, what each phase expects, and how to check and rate each point. Use
that copy. Do not open the GOV.UK links: they are for the reader.

- **Assessments cover more than a section.** They look at "the transaction
  you've been working on" and "your understanding of the user's wider journey"
  ([Check if you need an assessment](https://www.gov.uk/service-manual/service-assessments/check-if-need-to-meet-service-standard)).
  Say plainly in the doc when you have rated a slice, not a whole service.
- **Most evidence is not in the project.** Team, technology, security and
  operations evidence sits outside it. Expect points 6, 7, 9, 11, 12 and 14 to
  be Cannot assess from here unless the team answers. That is the honest
  result, not a shortfall in the check.
- **A prototype is the demo, not the proof.** Never treat what the prototype
  does as evidence that users need it.

## Process

### 1. Find earlier checks

Look for an earlier report on this section or a neighbouring one. Reuse its
team answers, with their dates, and ask only what may have changed. Team,
technology and security answers rarely differ from one section to the next.

### 2. Gather the evidence

Work through each point's **Check** list in the reference.

- Read the existing ready-for-build and accessibility-review reports for this
  section.
- If either is missing or out of date, tell the user and offer to run it.
  Say that those skills can change the prototype's files, so they need the
  user's own go-ahead, and offer to run them to report only. Do
  not test the prototype yourself. If they say no, record the section as not
  tested. Never rate something nobody tested as Green.
- Note each source's path or link. Every rating cites one.
<!-- repo-only -->

| Evidence | Where it is here |
|---|---|
| User needs | `app/docs/caseworking/research/_user-needs.json`, `/docs/caseworking/research/regulator-user-needs` |
| Pain points | `app/docs/cdp-across-journeys/research/rpd-regulators-pain-points.html` (primary research only) |
| Journeys and channels | `app/docs/shared/overview/regulator-process-map.html`, `app/docs/shared/overview/grey-it-process-flow.html`, `app/docs/cdp-across-journeys/flows/regulator-journeys.html` |
| Feature assessments | `/assessments` and `/assessments/<feature>` (registry `app/docs/_assessments.json`): each feature's verdict, its two lenses and the child docs behind them. Read these, not the child docs one by one |
| Iteration | `app/data/changes/`, `app/data/milestones.json`, `app/views/{version}/VERSION.md` |
| Roles and access | `app/docs/shared/guidance/rpd_roles.md` |
| AI and automation | `app/docs/shared/guidance/ai-playbook.md` |

Do not count as evidence: `.claude/agents` as a team, `package.json` as the
production stack, Jest and `check:journeys` as reliability, `app/lib/rbac.js`
as a security control, or the prototype's compliance RAG tags, which rate
producers.
<!-- /repo-only -->

### 3. Ask the team

Send the **Ask the team** questions for every point you could not settle, in
one list, in chat. "Don't know" is a fine answer: the point stays Cannot assess
from here. Mark every answer `team-stated` with the date.

The doc is saved in the project and may be shared or published. Record each
answer as what is in place (yes, no or partly), with the date and the role
that answered. Never record people's names or contact details, passwords,
keys or tokens, hostnames, details of vulnerabilities or a threat model, or
costs. If someone gives one, leave it out and tell them why.

If the section proposes AI or automated decisions, always ask who
fully understands it and how risks are managed. The panel will ask, and it may
include an AI specialist.

### 4. Rate each point

Use each point's **Readiness** table, against the phase from "Ask first".

| Rating | Means here | What GOV.UK's rating means from a panel |
|---|---|---|
| Green | The evidence looks ready for this phase | "met the standard and can continue to the next phase of delivery" |
| Amber | Evidence is known to be missing or weak, and the issue is not critical | "not yet been met, but the issues are not critical" |
| Red | A critical issue, or nothing to show | "not yet been met and the issues are critical" |
| Cannot assess from here | Evidence may exist, but it is out of sight | No equivalent |

- **Amber or Cannot assess?** If you know it is missing, it is Amber or Red. If
  you cannot see whether it exists, it is Cannot assess from here.
- **Judge, never count.** GOV.UK says meeting the standard "is a matter of
  judgement". Never work out a colour from a score or percentage.
- **Tag every claim:** `grounded` (a document or result shows it),
  `team-stated`, or `inferred` (it follows from other evidence). Never present
  an inference as grounded.

Then give one overall rating, and say why in a sentence:

- **Red:** a critical issue, especially one you "cannot iterate your way out
  of". GOV.UK names accessibility and security by the time real users arrive,
  understanding AI risks, and locking in a solution that cannot be iterated.
- **Amber:** no critical issues, but gaps remain. While any point is Cannot
  assess from here, Amber is the best overall rating.
- **Green:** all 14 points are Green.

### 5. Try to disprove every Red and Amber

Give the Reds and Ambers to one fresh agent, with their sources and the
reference. It only reads. Ask it to find evidence that overturns each rating.
Keep what it cannot overturn, and change the rest.

### 6. Write the doc

Ask where to save it. If the user has no preference, use
`service-assessment/<section>-readiness.md`.
<!-- repo-only -->
Here: copy `app/docs/_template.html` to
`app/docs/<topic>/audits/<section>-service-standard-readiness.html`, served at
`/docs/<topic>/audits/<section>-service-standard-readiness`. List it under its
section in `DOCS_SECTIONS` in `app/routes.js` (in `docs`, never `key`). Follow
the docs house style and the report shape of
`app/docs/certificates-of-compliance/archive/allocation-build-readiness-csoc.html`
(archived; build verdicts now live only at `/assessments`). Use `.status--good`, `--warn` and `--bad` for the
ratings, and `.status--neutral` for Cannot assess from here.
<!-- /repo-only -->

If the section already has a report, update it and add what changed, rather
than writing a second one.

In this order:

1. **Title and statement.** "[Section]: Service Standard readiness", then this
   line, word for word: "This is a readiness check, not a service assessment.
   Only an assessment panel can say whether the standard is met."
2. **Overall rating**, its reason, and the most important issues, one line
   each. State the phase, what the check covered and today's date.
3. **All 14 points** in one table: point, rating, why, what would improve it.
   Always write the rating as text. Colour is never the only signal.
4. **What we cannot show yet**, as a list. Name the role that could supply each
   item, if known.
5. **Before booking.** Whether an assessment applies, and what is ready for the
   service brief (see below).
6. **What to show the panel.** The important journeys, and the paths where things go
   wrong: GOV.UK says "Do not just focus on the happy path".
7. **Evidence** for each point: what was found, with inline links and tags.
8. **Not checked.** What was out of scope, which sections were not tested, and
   the date of the GOV.UK copy in the reference.

Use the words "ready", "Amber" and "gap". Never write "met", "passed" or
"failed" about a point, because those are a panel's words.
<!-- repo-only -->
Keep the Service Standard's point titles as they are, but in your own text call
the regulator's tool "the system", not "the service". RPD is the service, so
say the section supports RPD.
<!-- /repo-only -->

### 7. Check the wording and report back

Run the **`content-designer`** agent on the doc, and apply the fixes the
user agrees to. If it isn't available, say so in the doc's "Not checked"
section. Then give the user the doc's file path or address, the overall
rating, each Red in a line, and the questions still open.

## Whether an assessment applies

Use this for "Before booking". All of it is from [Check if you need an
assessment](https://www.gov.uk/service-manual/service-assessments/check-if-need-to-meet-service-standard)
and [Book a service
assessment](https://www.gov.uk/service-manual/service-assessments/book-a-service-assessment).

- **Who must be assessed.** "If you're developing a transactional service for
  central government, you must get it assessed. This applies even if your
  service is internal and will only be used by civil servants." A service is
  transactional if it lets users "exchange information, money, permission,
  goods or services" or "submit personal information that results in a change
  to a government record".
- **Who assesses.** A cross-government panel if the service "is likely to
  handle more than 100,000 transactions per year" or "civil servants in more
  than one organisation will use your service". Otherwise a panel from the
  department, which may rate "met" or "not met" instead of red, amber and green.
- **Voluntary.** Services that do not need an assessment can still ask for one.
- **Staff services.** "you could take a more relaxed view of things like
  uptime", but "make sure to schedule any downtime outside office hours".
- **Who decides.** Say what you think applies, marked `inferred`. The
  department's assessment team confirms it. You never decide this.

**Service brief.** Say which of these are ready: "a description of your service
and its users", "a recent prototype or link to a development environment", "a
high-level technical architecture diagram", and "whether your service uses
artificial intelligence (AI), and if so how".

**Before booking**, the team should also meet the department's assessment team.
The department's assessment team must contact GDS "at least 4 weeks" before
the date if a cross-government panel is needed.

**Who attends.** At least the "service owner", "technical architect or lead
developer", "user researcher", "designer" and "performance analyst (for beta
and live assessments)".

Keep it in proportion. GOV.UK says "try not to over-prepare", and "the panel is
not there to catch you out".
