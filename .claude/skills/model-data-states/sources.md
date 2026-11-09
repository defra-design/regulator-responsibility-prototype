# Where states come from

Starting points for step 1. Open each one and find the exact section before
citing it. The prototype's own code is never a source.

## Kinds of source, and how to tag them

| Kind | What it can ground | Tag |
|---|---|---|
| Legislation | Statuses a record must have, deadlines, what a submission must contain, who may sign | `grounded`, cite the section and paragraph |
| GOV.UK guidance | How the service works for its users, timings, what happens next | `grounded`, cite the page and heading |
| The team's requirements and business rules | Agreed behaviour, numbered rules, open rules | `grounded`, cite the rule or requirement number |
| Research findings | What users do and expect | `grounded`, cite the study and finding |
| A decision the team recorded, or one the user gives you | Anything the sources above leave open | `team-decision`, say what was decided and when |
| Your own reading | Gaps you had to fill | `inferred`, with a note saying what you assumed |

A source that says a thing is still open (a business rule marked "to be
decided") grounds an open question, not a state.

<!-- repo-only -->
## In this repo

### Regulations

| Doc | Path | What it grounds |
|---|---|---|
| EPR regulations, full text | `app/docs/shared/guidance/epr-regs.md` | Reg 41 (CoC: deadline 41(2), content 41(3)–(4)), Reg 43–44 (scheme operator obligations), Reg 56 (statement of compliance). Cite by regulation and paragraph. |
| Regulations summary | `app/docs/shared/guidance/PEPR_REGULATIONS.md` | Index of which regulation covers what. Use it to find the regulation, then cite the full text. |
| PRN obligations | `app/docs/shared/guidance/PRN_OBLIGATIONS.md` | Obligation calculation, PRN/PERN timing. |
| RPD roles | `app/docs/shared/guidance/rpd_roles.md` | Approved and delegated persons, who can sign what. |

### Repo docs

| Area | Docs |
|---|---|
| CSoC | `certificates-of-compliance/overview/COC_OVERVIEW.html` (review process, timeline), `requirements/ITERATION_1_REQUIREMENTS.html` (numbered requirements and business rules), `audits/cancelled-submission-logic.html` (the cancel and re-submission rule) |
| Allocation | `certificates-of-compliance/requirements/allocation-roles-and-requirements.html` |
| Registration | `app/docs/caseworking/` (search for the area). Registration statuses are Pending, Queried, Granted, Refused and Cancelled, and are different from the CSoC ones. |

### Team decisions

- CLAUDE-REFERENCE.md "Domain rules": "Status vocabularies", "Obligation-status data rules", "Key domain timing" (summarised in CLAUDE.md "Project").
- Memory files (`project-*`), for example reject and cancel being the same action. Cite the decision, not the file name.

### GOV.UK guidance

`app/docs/shared/guidance/gov-guidance.md`, `PEPR_GUIDANCE.md`, `q-and-a.md`. Fetch live GOV.UK pages only if the user asks.
<!-- /repo-only -->
