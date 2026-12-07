# Users can only action cases that are assigned to themselves

## Decision

Anyone can open any case in their nation to read it. Only the person a case is assigned to can grant, query, refuse, accept, reject or cancel it. The admin user follows the same rule.

> As a product for this increment I have taken the decision that:-
>
> Users will only have available the ‘decision’ buttons if they are assigned to a case, if a case is unassigned or assigned to another user then the following would apply
>
> - They can view the case details
> - They can get the case assigned to themselves
> - They wont be able to take any actions on the submission itself
>
> We need to start off the the principle / golden rule that a case can only be allocated to one person and that only the allocated person can take actions on the case

## Rationale

- The product manager set a new requirement, quoted above: a case can only be allocated to one person, and only that person can take actions on it
- Today's Environment Agency spreadsheet trackers let a colleague change a row someone else is assessing. This is "prone to human error"
- With this rule, two people cannot work on or decide the same case

## What changes for users

- On a case they do not hold, users see a message instead of the action buttons. It says who holds the case, or that it is unassigned
- The user must assign a case to themselves before they can action it. To take a case someone else holds, they unassign it, then assign it to themselves
- After a final decision, no one holds the case. To cancel a granted registration or an accepted CSoC, someone must assign it to themselves first

## Impact

Knock-on changes based on the decision

| Change | Action |
|---|---|
| Hide the action buttons from anyone who does not hold the case. Show who holds it, or that it is unassigned. | |
| Make unassigned cases read only for everyone, including the admin user. | |
| The system unassigns a case once it is completed. A query is not completed, so the case keeps its holder. | |
| List completed cases by who actioned them, not by who holds them. | |
| Let the user assign completed cases from the Completed tab. | |
| Show completed cases that are assigned in the relevant column (assigned, or assigned to team) | |
| Store the last person who actioned a submission, so that re-submissions go to them | |
| Let only the person an approved people application is assigned to transfer the organisation to another regulator. | |

## Risk

| Risk | Follow-up |
|---|---|
| A case held by someone who is away cannot be actioned until it is unassigned. A re-submission from that producer still goes to them. | |
| If a case moves to someone else while a user has it open, their action is refused. Anything they typed, such as a reason, is lost. | |
| We need to define how we store historical decisions in the system, so that users can assign and cancel older submissions. Options are:<ul><li>All completed submissions in Completed tab - not recommended</li><li>Organisation view - recommended</li></ul> | |
| When a case has been unassigned, we don't have any mechanism to notify the original caseworker. | |
| If the system cannot do everything people do outside it today, users may have to use both. That can increase their workload. | |

## Open questions

| Open question | Answer |
|---|---|
| Do we need to assign users removing and nominating new approved people? It will rely on the case management system design. For now, every caseworker can nominate and remove. | |

## See the change in the prototype

The prototype asks for its password first.

- [Change record: what changed and why](https://regulator-responsibility-app-359d82a07820.herokuapp.com/changes/action-only-assigned-cases)
- [Registration, assigned to someone else (admin user)](https://regulator-responsibility-app-359d82a07820.herokuapp.com/v4/registration/registration-details?ref=R26EP3233343536&persona=admin-user)
- [Registration, unassigned (admin user)](https://regulator-responsibility-app-359d82a07820.herokuapp.com/v4/registration/registration-details?ref=R26EP4033701777&persona=admin-user)
- [Certificate, assigned to someone else (admin user)](https://regulator-responsibility-app-359d82a07820.herokuapp.com/v4/certificates-of-compliance/admin-user/certificate-details?orgId=116454&persona=admin-user)
- [Approved people, assigned to someone else (admin user)](https://regulator-responsibility-app-359d82a07820.herokuapp.com/v4/manage-organisation/organisation-details?id=242526&persona=admin-user)
- [Registration Completed tab, with Assign (admin user)](https://regulator-responsibility-app-359d82a07820.herokuapp.com/v4/registration?persona=admin-user&producer-type=large-producer&tab=completed)
