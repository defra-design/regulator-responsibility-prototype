# Where states come from

Starting points for step 1. Open each one and find the exact section before
citing it. The prototype's own code is never a source (rule 2).

## Regulations — statuses, deadlines, what a submission must contain

| Doc | Path | What it grounds |
|---|---|---|
| EPR regulations, full text | `app/docs/shared/guidance/epr-regs.md` | Reg 41 (CoC: deadline 41(2), content 41(3)–(4)), Reg 43–44 (scheme operator obligations), Reg 56 (statement of compliance). Cite by regulation and paragraph. |
| Regulations summary | `app/docs/shared/guidance/PEPR_REGULATIONS.md` | Index of which regulation covers what. Use it to find the regulation, then cite the full text. |
| PRN obligations | `app/docs/shared/guidance/PRN_OBLIGATIONS.md` | Obligation calculation, PRN/PERN timing. |
| RPD roles | `app/docs/shared/guidance/rpd_roles.md` | Approved and delegated persons, who can sign what. |

## Repo docs — review process, business rules, decided behaviour

| Area | Docs |
|---|---|
| CSoC | `certificates-of-compliance/overview/COC_OVERVIEW.html` (review process, timeline), `requirements/ITERATION_1_REQUIREMENTS.html` (numbered requirements and business rules, some still open), `audits/cancelled-submission-logic.html` (the cancel and re-submission rule) |
| Allocation | `certificates-of-compliance/requirements/allocation-roles-and-requirements.html` |
| Registration | `app/docs/caseworking/` (grep for the area). Registration statuses are Pending, Queried, Granted, Refused and Cancelled, and are different from the CSoC ones. |

## Team decisions — tag as `team-decision`, never as grounded

- CLAUDE.md: "Status vocabularies", "Obligation-status data rules", "Key domain timing".
- Memory files (`project-*`), for example reject and cancel being the same action, "Not submitted" meaning there is no final submission, and the original being Refused or Cancelled. Cite the decision, not the file name.

## GOV.UK guidance — only if the user picks it

`app/docs/shared/guidance/gov-guidance.md`, `PEPR_GUIDANCE.md`, `q-and-a.md`. Fetch live GOV.UK pages only if the user asks.
