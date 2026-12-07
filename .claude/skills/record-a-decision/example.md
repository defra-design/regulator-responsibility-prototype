# Applicants must pay before they can submit a licence application

## Decision

Applicants pay the licence fee as the last step of their application. They can no longer submit first and pay later. Caseworkers only see applications that are paid.

> From this release an application is not submitted until it is paid. We stop chasing payment after submission.

## Rationale

- The service owner set a new requirement, quoted above: an application is only submitted once it is paid
- Caseworkers told us they spend part of each week chasing payment for applications that are never paid
- With this rule, every application a caseworker opens is ready to assess

## What changes for users

- Applicants pay before they submit. If payment fails, their application is saved and not submitted
- Caseworkers no longer see unpaid applications in their list

## Impact

Knock-on changes based on the decision

| Change | Action |
|---|---|
| Move the payment step before the declaration. | |
| Save an application when payment fails, so the applicant can try again. | |
| Remove the Awaiting payment status from the caseworker's list. | |
| Remove the payment reminder emails. | |

## Risk

| Risk | Follow-up |
|---|---|
| An applicant who cannot pay online cannot submit. | |
| We need to decide what happens to applications already submitted and unpaid. Options are:<ul><li>Cancel them after 28 days – not recommended</li><li>Let caseworkers chase them as today – recommended</li></ul> | |

## Open questions

| Open question | Answer |
|---|---|
| Do applicants who are exempt from the fee skip the payment step? It depends on how exemptions are checked. | |

## See the change in the prototype

The prototype asks for its password first.

- [Change record: what changed and why](https://my-prototype.example.com/changes/pay-before-submit)
- [Pay for your licence (applicant)](https://my-prototype.example.com/apply/pay)
- [Applications list, with no unpaid applications (caseworker)](https://my-prototype.example.com/caseworker/applications)
