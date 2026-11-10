# Status changes by case type

<!-- description: Every status a regulator case can be in, every way it changes, and every path from first submission onward, for approved and delegated people, registration, packaging data and certificates and statements of compliance. -->

Status models for the four regulator case types. Each section has a state diagram of every status change, a tree of every path (including changes after a decision, such as Pending > Queried > Granted > Cancelled), and the tables behind them. Every status and change cites its source. Anything without a source is marked **Assumption**.

Generated on 10 November 2026 by a workflow: one agent per case type read the regulations, the domain rules, team decisions and the prototype code, and a second agent tried to disprove every status change and add any that were missing. Nothing here is signed off.

Colours match the status tags in the prototype:

<ul class="govuk-list govuk-list--spaced">
<li><strong class="govuk-tag ">Pending</strong></li>
<li><strong class="govuk-tag govuk-tag--purple">Queried</strong></li>
<li><strong class="govuk-tag govuk-tag--green">Granted</strong> <strong class="govuk-tag govuk-tag--green">Accepted</strong></li>
<li><strong class="govuk-tag govuk-tag--red">Refused</strong> <strong class="govuk-tag govuk-tag--red">Rejected</strong></li>
<li><strong class="govuk-tag govuk-tag--yellow">Cancelled</strong></li>
<li><strong class="govuk-tag govuk-tag--grey">Not submitted</strong></li>
</ul>

A white box with a dashed border is an outcome or note, not a status. Select a diagram to open it full screen.

## Which statuses apply

| Case type | Accepted | Granted | Rejected | Refused | Cancelled | Queried |
|---|---|---|---|---|---|---|
| Approved and delegated people | Yes | No | Yes | No | No | No |
| Registration | Yes | Yes | Yes | Yes | Yes | Yes |
| Packaging data | Yes | No | Yes | No | No | Yes |
| Certificates and statements of compliance | Yes | No | No | No | Yes | No |

Pending applies to all four. Not submitted applies to registration and to certificates and statements of compliance, before anything has been submitted. Registration uses Granted, Refused and Cancelled for an original and Accepted and Rejected for a re-submission.

## Approved and delegated people

Approved and delegated person applications have three statuses: Pending, Accepted and Rejected. A regulator accepts each person's application after a yes or no confirmation, or rejects it with an optional reason. A delegated person cannot be decided while the approved person on the same request is still Pending. Accepted and Rejected are final for that application. Any later change is one of two things. Either a new application starts again at Pending as its own row, and the earlier one keeps its status. Or the person stops acting for the organisation: the regulator removes the approved person, the organisation notifies a change, or a delegation is withdrawn (Reg 134(5)) or revoked (Reg 134(7)). Removing a person is not a status tag. Granted, Refused, Queried, Cancelled and Not submitted never apply to this case type.

### All status changes

```mermaid
stateDiagram-v2
  direction LR
  state "Pending" as Pending
  state "Pending - held back" as HeldBack
  state "Accepted" as Accepted
  state "Rejected" as Rejected
  state "Removed - not a status tag" as Removed
  state "Nominated - shown as Pending" as Nominated
  state "Transferred to another regulator" as Transferred
  state "New application - Pending" as NewPending

  [*] --> Pending : Organisation applies
  [*] --> HeldBack : Delegated person applies with pending approved person
  HeldBack --> Pending : Approved person decided
  [*] --> Nominated : Regulator nominates
  Pending --> Accepted : Regulator accepts
  Pending --> Rejected : Regulator rejects
  Pending --> Transferred : Regulator transfers
  Accepted --> Removed : Regulator removes approved person
  Accepted --> Removed : Organisation notifies change
  Accepted --> Removed : Regulator withdraws delegation
  Accepted --> Removed : Approved person revokes delegation
  Accepted --> NewPending : Change request
  Removed --> Nominated : Regulator nominates replacement
  Removed --> NewPending : Organisation applies again
  Rejected --> Nominated : Regulator nominates
  Rejected --> NewPending : Organisation applies again
  Nominated --> NewPending : Nominee applies
  NewPending --> Accepted : Regulator accepts
  NewPending --> Rejected : Regulator rejects
  Rejected --> [*]
  Transferred --> [*]

  note right of NewPending : Its own row. The earlier application keeps its status. Can repeat.
  note right of Removed : Only regulator removal is built. Notify, withdraw and revoke are in the regulations.
  note left of Rejected : Delegated person can appeal under Reg 104 5 a, not modelled

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class Pending pending
    class HeldBack pending
    class Nominated pending
    class NewPending pending
    class Accepted yes
    class Rejected no
    class Removed other
    class Transferred other
```

### Every path

```mermaid
flowchart LR
  s1["Organisation applies"] --> p1["Pending"]
  p1 -->|Regulator accepts| p2["Accepted"]
  p2 -->|Rests| p3["Acts for organisation"]
  p2 -->|Regulator removes approved person| p4["Removed"]
  p4 -->|No replacement| p5["Removed - no approved person"]
  p4 -->|Regulator nominates replacement| p6["Nominated - shown as Pending"]
  p6 -->|Nominee applies| p7["New application - Pending"]
  p4 -->|Organisation applies again| p8["New application - Pending"]
  p2 -->|Organisation notifies change| p9["Removed"]
  p9 -->|Organisation applies again| p10["New application - Pending"]
  p2 -->|Regulator withdraws delegation| p11["Removed - delegated person"]
  p2 -->|Approved person revokes delegation| p12["Removed - delegated person"]
  p2 -->|Change request| p13["New application - Pending"]
  p1 -->|Regulator rejects| p14["Rejected"]
  p14 -->|Organisation applies again| p15["New application - Pending"]
  p14 -->|Regulator nominates| p16["Nominated - shown as Pending"]
  p16 -->|Nominee applies| p17["New application - Pending"]
  p1 -->|Regulator transfers| p18["Transferred to another regulator"]
  s2["Delegated person applies with pending approved person"] --> d1["Pending - held back"]
  d1 -->|Approved person decided| d2["Pending"]
  d2 -->|Regulator accepts| d3["Accepted"]
  d2 -->|Regulator rejects| d4["Rejected"]
  s3["Regulator nominates without removing"] --> n1["Nominated - shown as Pending"]
  n1 -->|Nominee applies| n2["New application - Pending"]
  r1["Every New application - Pending node repeats the tree from Pending as its own row"]

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class s1,p3,p4,p5,p9,p11,p12,p18,s3,r1 other
    class p1,p6,p7,p8,p10,p13,p15,p16,p17,s2,d1,d2,n1,n2 pending
    class p2,d3 yes
    class p14,d4 no
```

| Path | Note | Source |
|---|---|---|
| Pending &gt; Accepted | The usual resting state. The person acts for the organisation. Answering no on the accept confirmation leaves the application Pending. | app/lib/v4/allocation-workflows.js actions accept; cdp-migration.js POST accept-application |
| Pending &gt; Rejected | Final for this application. For an approved person, the organisation cannot submit data. For a delegated person, the approved person can appeal the refusal under Reg 104(5)(a). The appeal and what its outcome does to the status are not modelled. | cdp-migration.js POST reject-application; reg 104(5)(a) and reg 134(4)(b) epr-regs.md |
| Pending &gt; Rejected &gt; New application - Pending &gt; Accepted | Re-application. The first row stays Rejected and the new one is its own row. The loop (rejected, apply again) can repeat any number of times. | reg 132(2); manage-people-design-options.html; cdp-migration.js loadRequests() |
| Pending &gt; Rejected &gt; New application - Pending &gt; Rejected | Re-application rejected again. Can repeat. | reg 132(2); cdp-migration.js loadRequests() |
| Pending &gt; Rejected &gt; Nominated - shown as Pending &gt; New application - Pending &gt; Accepted or Rejected | Approved person only. The regulator nominates after the only approved person was rejected. | cdp-migration.js hasApprovedPerson and completeNomination(); the nominee applying is an Assumption |
| Pending &gt; Accepted &gt; Removed | Approved person removed and nobody nominated, so the organisation has no approved person. Rests until a nomination or a new application. | cdp-migration.js completeRemoval() (answer 'No' to nominating) |
| Pending &gt; Accepted &gt; Removed &gt; Nominated - shown as Pending &gt; New application - Pending &gt; Accepted or Rejected | Remove and replace in one journey. Repeats if the new approved person is later removed. | cdp-migration.js completeRemoval() calls recordNomination(); the nominee applying is an Assumption |
| Pending &gt; Accepted &gt; Removed &gt; New application - Pending &gt; Accepted or Rejected | The organisation notifies a change of approved person and applies for the new one itself. Not built. | Assumption (reg 132(2)(b) epr-regs.md) |
| Pending &gt; Accepted &gt; Removed | Delegated person. The regulator withdraws approval of the delegation, and the approved person can appeal under Reg 104(5)(b). Not built. | reg 134(5) and (6) epr-regs.md |
| Pending &gt; Accepted &gt; Removed | Delegated person. The approved person revokes the delegation, or the approved user withdraws the delegated user. Producer side. Not built. | reg 134(7) and (8) epr-regs.md; rpd_roles.md |
| Pending - held back &gt; Pending &gt; Accepted or Rejected | A delegated person on the same request as a pending approved person. They become decidable once the approved person is decided either way. | cdp-migration.js heldBack(); organisation-details.njk inset |
| Pending &gt; Transferred | End state for this regulator. The organisation leaves the list. Its status with the receiving regulator is not modelled. | cdp-migration.js POST transfer-organisation |
| Nominated - shown as Pending &gt; New application - Pending &gt; Accepted or Rejected | The regulator nominates without removing anyone. Offered only when there is no approved person, or only a rejected one. | cdp-migration.js completeNomination(); the nominee applying is an Assumption |
| Pending &gt; Accepted &gt; New application - Pending &gt; Accepted or Rejected | A change request from an already registered organisation. Whether accepting it replaces the earlier accepted person is unknown. | Assumption (cdp-migration.js requestType 'Change'; reg 132(2)(b)) |

### Statuses

| Status | Applies to | Meaning | End state | Source |
|---|---|---|---|---|
| Pending | all applications (approved person and delegated person, first application and any later one) | An approved or delegated person's application is waiting for a regulator to accept or reject it. Every application starts here. In the prototype data, a person with no applicationStatus is treated as Pending (283 Pending, 1241 Accepted and 2 Rejected applicationStatus values in app/data). | No | app/lib/v4/allocation-workflows.js tabs Pending, Accepted, Rejected (~line 965); app/routes/v4/cdp-migration.js withApplicationOverride() line 942; app/lib/state/decisions.js FIELDS.application |
| Pending - held back | delegated person only, on a request that also holds a pending approved person | A sub-condition of Pending, not a separate status. It applies to a delegated person whose request also holds an approved person who is still Pending. The page shows no Accept or Reject, and the accept and reject routes redirect without deciding. | No | app/routes/v4/cdp-migration.js heldBack() line 2165 and organisation page heldBack flag line ~2723; app/views/v4/manage-organisation/organisation-details.njk inset 'You must accept or reject the approved person first.' |
| Accepted | all applications | The regulator has accepted the application. The person is now an approved person or a delegated person for the organisation and can act for it. Nothing in the service moves an Accepted application to another status. It rests here until the person is removed, or the delegation is withdrawn or revoked. | No | app/lib/v4/allocation-workflows.js actions accept status 'Accepted'; reg 133(3) epr-regs.md (the regulation says 'grant'); app/docs/shared/guidance/rpd_roles.md 'Approve or reject an approved user' |
| Rejected | all applications | The regulator has rejected the application, with an optional reason that goes into an email to the applicant. This is final for that application. Any later attempt is a new application. | Yes | app/lib/v4/allocation-workflows.js actions reject status 'Rejected', optional: true; organisation-details.njk reject banner 'The organisation cannot submit data.'; reg 133(3) and reg 134(4)(b) epr-regs.md (the regulation says 'refuse') |
| Removed | Accepted only (or an approved person with no application in the data). In the prototype, approved person only. In the regulations, delegated person too. | Not a status tag. The person no longer acts for the organisation. In the prototype this happens only when a regulator removes an accepted approved person: the person drops off the organisation page for the session, and no status or history entry is recorded. The regulations also let the organisation notify a change of approved person, let the regulator withdraw a delegation and let the approved person revoke one. The prototype builds none of these. | No | app/routes/v4/cdp-migration.js completeRemoval(); organisation-details.njk canRemove only on the approved person tab and only when app.status == 'Accepted' or there is no application; reg 132(2)(b), reg 134(5), reg 134(7) epr-regs.md; rpd_roles.md 'Withdraw an existing delegated user' |
| Nominated - shown as Pending | approved person only, regulator nomination | A regulator has nominated a new approved person, either while removing one or when the organisation has no approved person. It shows on the approved person card with a Pending tag ('The nomination is awaiting verification.'), but it is not an application. It is not in the queue and has no Accept or Reject. | No | app/routes/v4/cdp-migration.js recordNomination() and completeNomination(); organisation-details.njk nomination card; app/docs/cdp-across-journeys/design-options/manage-people-design-options.html (open question 'Does a regulator nomination create an application that goes through the same accept or reject step, or is it accepted on entry?') |
| Transferred | pending requests in the service; this is the end state for this regulator only | Not a status. The regulator has transferred the organisation's applications to another environmental regulator, with a reason. The organisation leaves this regulator's list. Its status with the receiving regulator is not modelled. | Yes | app/routes/v4/cdp-migration.js POST /approved-persons/transfer-organisation and loadRequests() transfers filter; memory reference-rwd-dev9-live-service.md (live service: transfer from /enrolment-requests) |
| New application - Pending | re-application only | A later application by the same organisation, after a rejection, a removal, a nomination or a change. It goes through the same Pending, Accepted, Rejected lifecycle as its own row, and the earlier application keeps its status. It is shown as a separate state so the earlier and the new application never merge. | No | app/routes/v4/cdp-migration.js loadRequests() (pending people make the open request, decided people an earlier one); manage-people-design-options.html 'Every application an organisation has made, including rejected and earlier attempts, sits with that organisation'; reg 132(2) |

### Status changes

| From | To | Action | Who | Source |
|---|---|---|---|---|
| [start] | Pending | Organisation applies for an approved person or a delegated person (in RPD) | producer or scheme operator (the approved user nominates delegated people) | reg 132(2) and reg 134(1) epr-regs.md; rpd_roles.md 'Nominate a new delegated user for existing organisation' |
| [start] | Pending - held back | Delegated person applies on the same request as a pending approved person | system | app/routes/v4/cdp-migration.js heldBack() |
| Pending - held back | Pending | Approved person on the request is accepted or rejected, so the delegated person can now be decided | system | app/routes/v4/cdp-migration.js heldBack() checks only for a Pending approved person |
| [start] | Nominated - shown as Pending | Nominate a new approved person when nobody holds or is applying for the role | regulator | app/routes/v4/cdp-migration.js completeNomination(); canNominate = !hasApprovedPerson && !nomination |
| Pending | Accepted | Accept, then confirm yes | regulator | app/routes/v4/cdp-migration.js POST /approved-persons/accept-application (choice 'yes'); app/lib/v4/allocation-workflows.js actions accept |
| Pending | Rejected | Reject, with an optional reason that is emailed to the applicant | regulator | app/routes/v4/cdp-migration.js POST /approved-persons/reject-application; allocation-workflows.js actions reject optional: true |
| Pending | Transferred | Transfer to another environmental regulator, with a reason | regulator | app/routes/v4/cdp-migration.js POST /approved-persons/transfer-organisation |
| Accepted | Removed | Regulator removes the approved person, with or without nominating a replacement | regulator | app/routes/v4/cdp-migration.js completeRemoval(); app/views/v4/manage-organisation/confirm-remove.njk |
| Accepted | Removed | Organisation notifies a change of approved person (not built) | producer or scheme operator | Assumption (reg 132(2)(b) epr-regs.md requires written notice of any change to approved persons. That this ends the earlier person's role, and how RPD records it, is inferred.) |
| Accepted | Removed | Regulator withdraws approval of a delegation (not built) | regulator | reg 134(5) and (6) epr-regs.md |
| Accepted | Removed | Approved person revokes the delegation, or the approved user withdraws the delegated user (not built) | producer or scheme operator | reg 134(7) and (8) epr-regs.md; rpd_roles.md 'Withdraw an existing delegated user' |
| Accepted | New application - Pending | An already registered organisation changes its people (request type Change). Whether this replaces the accepted person is unknown. | producer or scheme operator | Assumption (app/routes/v4/cdp-migration.js requestType 'Change' only shows the organisation's registration is Granted. That an Accepted person comes before it is inferred. Reg 132(2)(b).) |
| Removed | Nominated - shown as Pending | Nominate a replacement as part of the remove journey | regulator | app/routes/v4/cdp-migration.js completeRemoval() calls recordNomination() |
| Removed | New application - Pending | Organisation applies for a new approved person or delegated person | producer or scheme operator | Assumption (reg 132(2)(b) epr-regs.md; not built) |
| Rejected | Nominated - shown as Pending | Nominate a new approved person after the only approved person was rejected | regulator | app/routes/v4/cdp-migration.js hasApprovedPerson ignores Rejected; manage-people-design-options.html 'for example straight after a rejection' |
| Rejected | New application - Pending | Organisation applies again for the same or a different person. The rejected application stays Rejected. | producer or scheme operator | reg 132(2) epr-regs.md; manage-people-design-options.html (every attempt kept with the organisation); app/routes/v4/cdp-migration.js loadRequests() open and decided buckets |
| Nominated - shown as Pending | New application - Pending | Nominee applies and verifies | producer or scheme operator (nominee) | Assumption (organisation-details.njk banner 'The nomination is awaiting verification.'; not built) |
| New application - Pending | Accepted | Same lifecycle as the first application (accept, confirm yes). Repeats. | regulator | app/lib/v4/allocation-workflows.js actions; cdp-migration.js POST accept-application |
| New application - Pending | Rejected | Same lifecycle as the first application (reject). Repeats. | regulator | app/lib/v4/allocation-workflows.js actions; cdp-migration.js POST reject-application |

### Rules that always hold

- Only three application statuses exist: Pending, Accepted and Rejected (allocation-workflows.js tabs; decisions.js FIELDS.application status = applicationStatus).
- Granted and Refused do not apply. They are registration-original statuses. The service uses Accept and Reject for people, although reg 133(3) says grant and refuse (CLAUDE-REFERENCE.md status vocabularies; allocation-workflows.js actions).
- Queried does not apply. The only actions on an application are accept, reject and transfer, and there is no query action (allocation-workflows.js actions; memory reference-rwd-dev9-live-service.md: the live applications journey has accept, reject with a reason, and transfer, but no query).
- Cancelled does not apply to approved or delegated person applications (CLAUDE-REFERENCE.md 'Cancelled does not apply to packaging data or approved/delegated person applications'). The nearest thing is removing, withdrawing or revoking an accepted person, and that is not a status.
- Not submitted does not apply. It is a CSoC status (CLAUDE-REFERENCE.md).
- These are called applications, never submissions (memory feedback-submissions-vs-applications.md).
- Every application is its own row. A later application never overwrites an earlier one, and a rejected or earlier attempt stays with the organisation (manage-people-design-options.html; cdp-migration.js loadRequests()).
- Accepted and Rejected are decided by a human regulator, never automatically (CLAUDE.md AI rule; decisions.js records actionedBy).
- Accept needs a yes or no confirmation, and answering no leaves the application Pending. Reject records an optional reason (cdp-migration.js accept and reject POSTs).
- A delegated person cannot be accepted or rejected while the approved person on the same request is Pending (cdp-migration.js heldBack()).
- A request's status comes from its people: Pending if anyone is Pending, otherwise Rejected if anyone is Rejected, otherwise Accepted (cdp-migration.js requestStatus()).
- Only an accepted approved person, or one with no application in the data, can be removed. Never one who is Pending or Rejected, and never a delegated person (organisation-details.njk canRemove).
- Nominate is offered only when the organisation has no approved person, or only a rejected one, and nobody has been nominated this session (cdp-migration.js canNominate).
- Allocation (Unassigned, Assigned) is separate from status. Only the admin user allocates, and a basic user never self-assigns (memory feedback-allocation-vs-status.md, project-allocation-workload-and-decided-cases.md).
- A regulator handles only its own nation's organisations. Transfer hands one to another regulator (cdp-migration.js inRegulatorPool and transfers).
- A delegation decision must be made within 28 days and served in writing. A refusal must give reasons and the right of appeal (reg 134(2) and (4) epr-regs.md).

### Where the prototype differs

- app/lib/v4/allocation-layer.js detailLocals() always returns canDecide: true (decided 22 Oct 2026). The comment in app/views/v4/manage-organisation/organisation-details.njk ('Only the admin user, or the basic user the request is assigned to') and app/views/v4/VERSION.md 'What allocation adds' ('Accept, Reject gated the same way') are out of date.
- app/lib/v4/allocation-workflows.js: actions accept has kind 'immediate', and the comment above it says 'Accepting posts straight from the detail page with no confirmation screen'. app/routes/v4/cdp-migration.js renderAccept() now asks yes or no first (4 Nov 2026). Memory project-enrolment-allocation.md says the same out-of-date thing, but it describes the v3 caseworking mirror.
- app/routes/v4/cdp-migration.js GET and POST /approved-persons/accept-application and reject-application check only heldBack() and cannotDecide(), never that the application is still Pending. Opening accept-application?id=&lt;a rejected person&gt; lets a regulator accept a Rejected application, or reject an Accepted one. The UI offers the buttons only on Pending.
- app/routes/v4/cdp-migration.js POST reject-application: an empty reason still rejects ('No validation, as in v1'). Reg 134(4)(b) requires a refusal notice to give reasons, and the banner says an email is sent with the reason for rejection.
- app/routes/v4/cdp-migration.js POST transfer-organisation does not check status, and the organisation page offers the transfer link whenever the organisation has any request (transferId = requests[0].id). An organisation whose applications are all Accepted or Rejected can be transferred, which drops its decided rows from the list. The live service transfers from enrolment requests (memory reference-rwd-dev9-live-service.md).
- app/routes/v4/cdp-migration.js recordNomination(): a regulator nomination shows a 'Pending' tag on the organisation page but is not an application. It never enters the queue and has no accept or reject, so it can never move to Accepted.
- app/routes/v4/cdp-migration.js completeRemoval(): removing an approved person only hides the person id for the session. Unlike accept and reject, no 'Removed' status, decision or history entry is written through app/lib/state/decisions.js.
- app/views/v4/manage-organisation/organisation-details.njk: only the approved person tab has canRemove. Neither withdrawing a delegated person (reg 134(5) by the regulator, reg 134(7) by the approved person; rpd_roles.md 'Withdraw an existing delegated user') nor an organisation's notice of a change of approved person (reg 132(2)(b)) is modelled.
- app/routes/v4/cdp-migration.js heldBack(): the hold checks only for a Pending approved person, so a delegated person can be accepted after their approved person was rejected.
- app/routes/v4/cdp-migration.js requestStatus(): a request with an Accepted approved person and a Rejected delegated person shows Rejected overall in the list, although the approved person was accepted.
- app/routes/v4/cdp-migration.js loadRequests() keeps only the 30 newest open requests (AP_PENDING_LIMIT), so older Pending applications in the data never appear in the queue. This trims the data. It is not a service rule.
- Reg 133(3) and reg 134 say grant and refuse for delegations, while the service and the prototype say Accepted and Rejected. The difference is only in the words (epr-regs.md compared with app/lib/v4/allocation-workflows.js).
- The 28-day determination deadline (reg 134(2)) and time-limited or conditional approvals (reg 134(3)) are not represented anywhere in v4 (app/routes/v4/cdp-migration.js).

### Open questions

- Does a regulator's nomination of a new approved person become an application that goes through accept or reject, or is it accepted on entry? (manage-people-design-options.html raises this. The prototype shows it as Pending with no actions.)
- When an approved person is rejected, can the delegated person on the same request still be accepted? The prototype allows it, because heldBack() checks only for a Pending approved person.
- What happens to accepted delegated persons when their approved person is removed or rejected?
- If a refused delegation is appealed under reg 104(5)(a) and the appeal succeeds, does the same application move from Rejected to Accepted, or is a new application made?
- Should the organisation's notice of a change of approved person (reg 132(2)(b)), the regulator's withdrawal of a delegation (reg 134(5)) and the approved person's revocation (reg 134(7)) be shown as statuses or as history on the person? Are any of them in scope?
- Can an approval be time-limited or conditional (reg 134(3))? If so, does an expiry change the status?
- When an already registered organisation makes a Change request for its approved person, does accepting the new person automatically remove the old one?
- What status does a transferred application take with the receiving regulator, and can it be transferred back?
- Can an organisation whose applications are all decided be transferred? The prototype allows it.
- Should a basic user be able to remove or nominate an approved person? Neither is allocated today (manage-people-design-options.html).
- Should delegated persons be removable by the regulator, as approved persons are? (manage-people-design-options.html)

### What the check changed

- Changed the held-back transition from 'Pending -&gt; Pending - held back' to '[start] -&gt; Pending - held back' to match the state diagram. A delegated person is held back from the moment they apply on a request with a pending approved person, because an approved person can only move away from Pending.
- Removed the 'Pending -&gt; Pending (accept, confirm no)' transition. It does not change status and was not drawn in either diagram. It is now a rule and a note on the Pending &gt; Accepted path.
- The transitions listed four Accepted -&gt; Removed actions, but the state diagram drew only two. The state diagram now draws all four (regulator removes, organisation notifies change, regulator withdraws delegation, approved person revokes delegation), and the flowchart now has an edge for each.
- Relabelled 'Organisation notifies change' (Accepted -&gt; Removed) as Assumption. Reg 132(2)(b) only requires notice of changes, so that the notice ends the earlier person's role is inferred.
- Relabelled 'Removed -&gt; New application - Pending' as Assumption, with reg 132(2)(b) as the basis. It is not built.
- Relabelled 'Accepted -&gt; New application - Pending (Change request)' as Assumption. requestType 'Change' only shows the organisation's registration is Granted, and an earlier Accepted person is inferred.
- Removed the flowchart node 'Appeal - outcome not modelled' and its edge. Appeal is not a state or a transition. The duplicate appeal path (Pending &gt; Rejected) is merged into the Pending &gt; Rejected path note.
- Added flowchart branch p2 -&gt; 'Organisation notifies change' -&gt; Removed -&gt; 'Organisation applies again', so the path 'Pending &gt; Accepted &gt; Removed &gt; New application' is drawn with its own removal mechanism. Split the merged 'withdrawn or revoked' edge into two edges. Renumbered the node ids p1-p18.
- Updated the Removed note in the state diagram to say only regulator removal is built.
- Corrected the Queried rule. Memory reference-rwd-dev9-live-service.md lists accept, reject and transfer on the live applications journey, not 'only reject and transfer'.
- Corrected the Transferred state's appliesTo to say transfer is for pending requests in the service. Added a prototype difference: the prototype lets an organisation whose applications are all decided be transferred, because the route never checks status. Added a matching open question.
- Added a prototype difference: allocation-workflows.js actions accept kind 'immediate' and its 'no confirmation screen' comment contradict the yes or no confirm page in cdp-migration.js renderAccept(). Merged the older memory-only item into it.
- Removed rule now says delegated persons can never be removed (canRemove false on the delegated tab). Cited the CLAUDE-REFERENCE.md wording, not a line number.
- Checked and confirmed against source: reg 132-134 and 104(5) wording, heldBack(), requestStatus(), loadRequests() with AP_PENDING_LIMIT 30, completeRemoval(), recordNomination(), canNominate and hasApprovedPerson, the canRemove condition, reject optional: true, the empty reason accepted, the design-options quotes, and the applicationStatus values in the data (Pending, Accepted, Rejected only).

## Registration

Registration has two sets of statuses. An original submission is Pending, Queried, Granted, Refused or Cancelled. A re-submission is Pending, Queried, Accepted or Rejected, and only follows a Granted or Refused original. Each submission is its own row with its own status, and a re-submission never changes the original's status: an Accepted re-submission becomes the current record, and a Rejected one leaves the original as current. Only a Granted original can be Cancelled, which is an end state with nothing after it; any later application is a new original record. "Not submitted" means no submission has arrived yet. The regulator never sets it.

### All status changes

```mermaid
stateDiagram-v2
    direction LR
    state "Not submitted" as NotSubmitted
    state "Pending (original)" as OPending
    state "Queried (original)" as OQueried
    state "Granted" as OGranted
    state "Refused" as ORefused
    state "Cancelled" as OCancelled
    state "Pending (re-submission)" as RPending
    state "Queried (re-submission)" as RQueried
    state "Accepted" as RAccepted
    state "Rejected" as RRejected

    [*] --> NotSubmitted : cycle opens
    [*] --> OPending : producer or scheme operator submits
    NotSubmitted --> OPending : submits in window or late
    OPending --> OQueried : regulator queries
    OQueried --> OQueried : regulator queries again
    OPending --> OGranted : regulator grants
    OQueried --> OGranted : regulator grants
    OPending --> ORefused : regulator refuses
    OQueried --> ORefused : regulator refuses
    OGranted --> OCancelled : regulator cancels
    OCancelled --> [*]
    OGranted --> [*] : registration year ends
    OGranted --> RPending : re-submits a change
    ORefused --> RPending : further application within 28 days
    RPending --> RQueried : regulator queries
    RQueried --> RQueried : regulator queries again
    RPending --> RAccepted : regulator accepts
    RQueried --> RAccepted : regulator accepts
    RPending --> RRejected : regulator rejects
    RQueried --> RRejected : regulator rejects
    RAccepted --> RPending : next re-submission as a new row
    RRejected --> RPending : next re-submission as a new row

    note right of RPending
        Each re-submission is its own row.
        The original keeps its own status.
        Query loops can repeat.
    end note
    note right of OCancelled
        Granted originals only.
        Nothing follows a Cancelled record.
        A new application is a separate original.
    end note
    note right of RRejected
        Never cancelled.
        Original stays the current record.
    end note

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class NotSubmitted notsubmitted
    class OPending pending
    class RPending pending
    class OQueried queried
    class RQueried queried
    class OGranted yes
    class RAccepted yes
    class ORefused no
    class RRejected no
    class OCancelled cancelled
```

### Every path

```mermaid
flowchart LR
    p0(["Start"]) -->|submits| p1["Pending"]
    p00(["Not submitted"]) -->|submits in window or late| p1
    p1 -->|query - can repeat| p2["Queried"]
    p2 -->|grant| p3["Granted"]
    p2 -->|refuse| p4["Refused"]
    p1 -->|grant| p5["Granted"]
    p1 -->|refuse| p6["Refused"]
    p5 -->|cancel| p7["Cancelled - end"]
    p5 -->|year ends| p31["Expires - not a status"]
    p3 -->|cancel| p8["Cancelled - end"]
    p3 -->|re-submit| p9["Same as Granted branch"]
    p4 -->|further application| p10["Same as Refused branch"]
    p5 -->|re-submit| p11["Re-submission Pending"]
    p11 -->|accept| p12["Accepted - becomes current record"]
    p11 -->|query - can repeat| p13["Re-submission Queried"]
    p13 -->|accept| p14["Accepted - becomes current record"]
    p13 -->|reject| p15["Rejected - original stays current"]
    p11 -->|reject| p16["Rejected - original stays current"]
    p11 -->|cancel original| p17["Original Cancelled - open question for the re-submission"]
    p12 -->|next re-submission| p18["New re-submission Pending - repeats"]
    p16 -->|next re-submission| p19["New re-submission Pending - repeats"]
    p12 -->|cancel original| p20["Original Cancelled - end"]
    p6 -->|further application within 28 days| p21["Re-submission Pending"]
    p21 -->|accept| p22["Accepted - producer registered"]
    p21 -->|query - can repeat| p23["Re-submission Queried"]
    p23 -->|accept| p24["Accepted - producer registered"]
    p23 -->|reject| p25["Rejected - still not registered"]
    p21 -->|reject| p26["Rejected - still not registered"]
    p26 -->|further application| p27["New re-submission Pending - repeats"]
    p22 -->|cancel| p28["Open question - original is Refused"]
    p6 -->|appeal Reg 104| p29["Appeal - not modelled"]
    p7 -.->|any new application| p30["Separate new original - Assumption"]

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class p0,p31,p9,p10,p28,p29,p30 other
    class p1,p11,p18,p19,p21,p27 pending
    class p00 notsubmitted
    class p2,p13,p23 queried
    class p3,p5,p12,p14,p22,p24 yes
    class p4,p6,p15,p16,p25,p26 no
    class p7,p8,p17,p20 cancelled
```

| Path | Note | Source |
|---|---|---|
| Pending &gt; Granted | Resting state. It can then be cancelled, re-submitted or expire at the end of the relevant year (Reg 30(2)(c)). | CLAUDE-REFERENCE.md; epr-regs.md Reg 30 |
| Pending &gt; Granted &gt; Cancelled | End state. | epr-regs.md Reg 32, 54; app/routes/v4/cdp-migration.js cancellable() |
| Pending &gt; Queried &gt; Granted | The query can repeat (Queried &gt; Queried). | CLAUDE-REFERENCE.md; Assumption for deciding straight from Queried |
| Pending &gt; Queried &gt; Granted &gt; Cancelled | This is how the user's example 'Pending &gt; Queried &gt; Accepted &gt; Cancelled' works for registration. An original is Granted, not Accepted, and an Accepted re-submission is never cancelled. | CLAUDE-REFERENCE.md; epr-regs.md Reg 32, 54 |
| Pending &gt; Refused | Resting state. The producer has 28 days to make a further application and can appeal under Reg 104(1)(a). Appeals are not modelled. | epr-regs.md Reg 30(3), 28(3)(b) |
| Pending &gt; Queried &gt; Refused | Then the same as the Refused branch. | epr-regs.md Reg 30(3); Assumption for deciding from Queried |
| Original Granted &gt; Re-submission Pending &gt; Re-submission Accepted | The re-submission becomes the current record. The original's own status stays Granted. | CLAUDE-REFERENCE.md; epr-regs.md Reg 31(c), 53(c) |
| Original Granted &gt; Re-submission Pending &gt; Re-submission Queried &gt; Re-submission Accepted | The query can repeat. | CLAUDE-REFERENCE.md; Assumption for deciding from Queried |
| Original Granted &gt; Re-submission Pending &gt; Re-submission Rejected | The original (Granted) stays the current record, and the producer stays registered. | CLAUDE-REFERENCE.md; memory project-resubmission-follows-decision.md |
| Original Granted &gt; Re-submission Pending &gt; Re-submission Queried &gt; Re-submission Rejected | The original stays current. | CLAUDE-REFERENCE.md; Assumption for deciding from Queried |
| Original Granted &gt; Re-submission Accepted &gt; Next re-submission Pending &gt; ... | Repeats once per change. Schemes re-submit roughly monthly. Each re-submission is a new row with its own status. The data has no second re-submission. | epr-regs.md Reg 31(c), 53(c); memory project-resubmission-follows-decision.md |
| Original Granted &gt; Re-submission Rejected &gt; Next re-submission Pending &gt; ... | Repeats. The original stays current until a re-submission is accepted. | Assumption |
| Original Granted &gt; Re-submission Accepted &gt; Original Cancelled | The cancellation is recorded on the original. The re-submission keeps its Accepted status as history. | app/routes/v4/cdp-migration.js cancellable(); CLAUDE-REFERENCE.md |
| Original Granted &gt; Re-submission Pending &gt; Original Cancelled | What happens to the open re-submission is not decided (open question). | app/routes/v4/cdp-migration.js cancellable() (no check on open re-submissions) |
| Original Refused &gt; Re-submission Pending &gt; Re-submission Accepted | The producer is now registered through the re-submission, which becomes the current record. The original stays Refused. The data has no example. | epr-regs.md Reg 28(3)(b); CLAUDE-REFERENCE.md |
| Original Refused &gt; Re-submission Pending &gt; Re-submission Queried &gt; Re-submission Accepted | The query can repeat. | CLAUDE-REFERENCE.md; Assumption for deciding from Queried |
| Original Refused &gt; Re-submission Pending &gt; Re-submission Rejected | The producer is still not registered. Another further application within 28 days repeats the branch (Assumption). | CLAUDE-REFERENCE.md; epr-regs.md Reg 28(3)(b) |
| Original Refused &gt; Re-submission Pending &gt; Re-submission Queried &gt; Re-submission Rejected | The same as above. | CLAUDE-REFERENCE.md; Assumption for deciding from Queried |
| Original Refused &gt; Re-submission Accepted &gt; Cancelled? | Open question. The rules let only an original be Cancelled, but this original is Refused, so the prototype offers no cancel. | Assumption; epr-regs.md Reg 32 (any registration can be cancelled) |
| Not submitted &gt; Pending &gt; ... | Submitted in its window, or late with the additional charge. It then follows the original paths. | epr-regs.md Reg 28(1), 29(3)(b) |
| Original Granted &gt; Cancelled &gt; (separate) New original Pending &gt; ... | This is not a transition. Nothing follows a Cancelled record. Any new application is a separate original record that starts its own path. | epr-regs.md Reg 28(3)(c)(i) (scheme members after a scheme cancellation), Reg 32(2)(b)(i) (producer joins a scheme); app/data/submissions.json (each Cancelled -Cn record has a live record with the same base reference); Assumption for direct producers |

### Statuses

| Status | Applies to | Meaning | End state | Source |
|---|---|---|---|---|
| Not submitted | before an original only | No registration has arrived for this cycle yet, for example a small producer before the 1 April window or a scheme size that has not filed. There is no submission, so it has no tab and is not work. | No | app/routes/v4/cdp-migration.js (REGISTRATION_TAG_CLASSES comment, REGISTRATION_TAB_STATUSES); app/data/submissions.json (36 nested scheme rows, 28 top-level Small producer records); epr-regs.md Reg 28(1) |
| Pending | original | Original submitted by the direct producer or the scheme operator and waiting for review. | No | CLAUDE-REFERENCE.md Status vocabularies; epr-regs.md Reg 28, 29, 44(1)(a) |
| Queried | original | The regulator has asked for more information on the original. It is still active work. | No | CLAUDE-REFERENCE.md Status vocabularies; app/routes/v4/cdp-migration.js POST /registration/query-registration; epr-regs.md Reg 29(1)(c), 31(b) |
| Granted | original | The original is granted and the producer or scheme is registered. It stays Granted and valid when a re-submission arrives. It is a resting state: later it can be cancelled, followed by re-submissions, or expire at the end of the relevant year. | No | CLAUDE-REFERENCE.md Status vocabularies; epr-regs.md Reg 30(1), 30(2); memory project-resubmission-follows-decision.md (22 Oct 2026 model) |
| Refused | original | The original is refused. The regulator serves notice with reasons and the right of appeal within 28 days. The producer must make a further application within 28 days, which is modelled as a re-submission. | No | CLAUDE-REFERENCE.md Status vocabularies; epr-regs.md Reg 30(1), 30(3), 28(3)(b), 104(1)(a) |
| Cancelled | original only | A Granted original has been cancelled. This removes the producer from the public register and the regime and cancels their obligations. No re-submission follows it. It is a historical record and is kept out of allocation families. | Yes | CLAUDE-REFERENCE.md Status vocabularies; memory project-registration-status-no-updated.md (reinstated 16 Sep 2026); memory project-resubmission-follows-decision.md; epr-regs.md Reg 32 (producer), Reg 54 (compliance scheme); memory project-v4-producer-level-allocation.md |
| Pending (re-submission) | re-submission | A re-submission that follows a Granted or Refused original, waiting for review. It is its own row and its own case, held by the same basic user as the producer's other submissions. | No | CLAUDE-REFERENCE.md Status vocabularies; memory project-resubmission-follows-decision.md; memory project-v4-producer-level-allocation.md |
| Queried (re-submission) | re-submission | The regulator has queried the re-submission. | No | CLAUDE-REFERENCE.md Status vocabularies; app/routes/v4/cdp-migration.js REGISTRATION_ACTIVITY_LABELS resubmission-queried |
| Accepted | re-submission only | The re-submission is accepted and becomes the producer's current record. The original keeps its own status. The row sits in the Granted tab but its tag says Accepted. | No | CLAUDE-REFERENCE.md Status vocabularies; app/lib/data/registrations.js (decisionStatusFor, tabStatusFor) |
| Rejected | re-submission only | The re-submission is rejected, which works the same way as a refusal. The current record falls back to the original, for example Granted. It is never cancelled. The row sits in the Refused tab but its tag says Rejected. | No | CLAUDE-REFERENCE.md Status vocabularies; memory project-resubmission-follows-decision.md; app/lib/data/registrations.js (tabStatusFor) |

### Status changes

| From | To | Action | Who | Source |
|---|---|---|---|---|
| [start] | Not submitted | The registration cycle opens and nothing has been submitted yet | system | app/routes/v4/cdp-migration.js REGISTRATION_TAG_CLASSES comment (Not submitted is the absence of a submission); epr-regs.md Reg 28(1) |
| [start] | Pending | Submits the registration application in its window (large producer by 1 October, small by 1 April). A scheme files one large and one small submission | producer or scheme operator | epr-regs.md Reg 28(1), 44(1)(a); memory project-compliance-scheme-model.md |
| Not submitted | Pending | Submits the application, either in its window or late with the additional charge | producer or scheme operator | epr-regs.md Reg 28(1), 29(3)(b); app/data/submissions.json (small producers Not submitted before the 1 April window) |
| Pending | Queried | Query registration, with a reason | regulator | CLAUDE-REFERENCE.md Status vocabularies; app/routes/v4/cdp-migration.js POST /registration/query-registration |
| Queried | Queried | Queries again (the Query button stays on a queried submission) | regulator | app/views/v4/registration/registration-details.njk lines 384-391 (Query shown unless Granted or Accepted) |
| Pending | Granted | Grant registration | regulator | epr-regs.md Reg 30(1), 30(2)(a); app/routes/v4/cdp-migration.js POST /registration/grant-registration |
| Queried | Granted | Grants once the query is resolved | regulator | Assumption. The rules give no 'query answered' status and no return to Pending. The prototype decides straight from Queried (app/views/v4/registration/registration-details.njk) |
| Pending | Refused | Refuse registration, with a reason, then serves notice within 28 days | regulator | epr-regs.md Reg 30(1), 30(3); app/routes/v4/cdp-migration.js POST /registration/refuse-registration |
| Queried | Refused | Refuses after the query | regulator | Assumption (as for Queried to Granted); app/views/v4/registration/registration-details.njk |
| Granted | Cancelled | Cancel registration, with a reason. For a producer, the regulator may cancel for a breach of conditions or false information, and must cancel when the producer is no longer obligated or has joined a scheme. For a scheme, it may cancel for a breach or false information, and must cancel when approval is withdrawn. Any Accepted re-submission keeps its Accepted status | regulator | epr-regs.md Reg 32(1)-(3), Reg 54(1)-(3); CLAUDE-REFERENCE.md; app/routes/v4/cdp-migration.js cancellable() and POST /registration/cancel-registration |
| Granted | Pending (re-submission) | Re-submits the registration files to report a material change, or for a scheme a membership change. Schemes do this roughly monthly. The original stays Granted | producer or scheme operator | epr-regs.md Reg 31(c) (producer), Reg 53(c), 53(d) (scheme); re-submitting in RPD is inferred (CLAUDE-REFERENCE.md); memory project-resubmission-follows-decision.md |
| Refused | Pending (re-submission) | Makes a further application within 28 days of the refusal notice and pays again | producer or scheme operator | epr-regs.md Reg 28(3)(b), Sch 1 para 1(3); CLAUDE-REFERENCE.md Status vocabularies |
| Pending (re-submission) | Queried (re-submission) | Query re-submission | regulator | CLAUDE-REFERENCE.md Status vocabularies; app/routes/v4/cdp-migration.js POST /registration/query-registration |
| Queried (re-submission) | Queried (re-submission) | Queries again | regulator | app/views/v4/registration/registration-details.njk |
| Pending (re-submission) | Accepted | Accept re-submission (the grant route records Accepted) | regulator | app/lib/data/registrations.js decisionStatusFor; app/routes/v4/cdp-migration.js applyStatusOverride; CLAUDE-REFERENCE.md |
| Queried (re-submission) | Accepted | Accepts after the query | regulator | Assumption (no query-answered status); app/views/v4/registration/registration-details.njk |
| Pending (re-submission) | Rejected | Reject re-submission, with a reason (the refuse route records Rejected) | regulator | app/lib/data/registrations.js decisionStatusFor; app/routes/v4/cdp-migration.js POST /registration/refuse-registration |
| Queried (re-submission) | Rejected | Rejects after the query | regulator | Assumption (no query-answered status); app/views/v4/registration/registration-details.njk |
| Accepted | Pending (re-submission) | Sends a further re-submission for the next change. This is a new row that still follows the same original, and the Accepted row stays | producer or scheme operator | epr-regs.md Reg 31(c), 53(c); memory project-resubmission-follows-decision.md (schemes re-submit roughly monthly). The data only has -R1, so a second re-submission is not shown in the data |
| Rejected | Pending (re-submission) | Re-submits again as a new row on the same original: after a Granted original to report a change, or after a Refused original as a further application | producer or scheme operator | Assumption, extended from epr-regs.md Reg 28(3)(b) and 31(c) |
| Granted | [end] | The registration expires at the end of the relevant year. Expiry is not a status | system | epr-regs.md Reg 30(2)(c) |

### Rules that always hold

- Originals use only Pending, Queried, Granted, Refused and Cancelled. Re-submissions use only Pending, Queried, Accepted and Rejected. The two sets never mix (CLAUDE-REFERENCE.md; memory project-resubmission-follows-decision.md).
- All six statuses the user listed apply to registration, each to one kind of submission only: Granted, Refused and Cancelled to originals, and Accepted and Rejected to re-submissions. Queried applies to both. 'Updated' is not a status (memory project-registration-status-no-updated.md).
- A re-submission follows only a Granted or Refused original. Nothing follows a Pending, Queried or Cancelled original (CLAUDE-REFERENCE.md).
- Only a Granted original can be Cancelled. A re-submission is never cancelled, only rejected (CLAUDE-REFERENCE.md; app/routes/v4/cdp-migration.js cancellable()).
- Cancelled is an end state. It removes the producer from the public register and the regime and cancels their obligations. Any later application is a new original record, not a step after Cancelled (CLAUDE-REFERENCE.md; epr-regs.md Reg 32, 54; memory project-resubmission-follows-decision.md: Cancelled -C records carry no re-submission).
- Every submission is its own row with its own status. A re-submission never changes the original's status, so a Granted original stays Granted while its re-submission is Pending, Queried, Accepted or Rejected (memory project-resubmission-follows-decision.md).
- The current record is the latest submission decided in the producer's favour. An Accepted re-submission becomes current, and a Rejected one leaves the original current (CLAUDE-REFERENCE.md).
- A compliance scheme's large and small submissions are separate submissions, each with its own reference, date and status. The scheme's top-level registrationStatus is not a status (CLAUDE-REFERENCE.md; memory project-compliance-scheme-model.md).
- Scheme members do nothing in the system. The scheme operator submits and re-submits for them, and notices go to the operator (memory project-compliance-scheme-model.md; epr-regs.md Reg 44(1), 54(4)).
- Grant, query, refuse and cancel are decisions made by a regulator, not automatically. Query, refuse, reject and cancel each need a reason (app/routes/v4/cdp-migration.js; CLAUDE.md AI rule).
- Every submission from one producer is held by the same basic user, so a queried or re-submitted case stays with its holder. Cancelled records are left out of the family (memory project-v4-producer-level-allocation.md; project-registration-allocation.md).
- Only the admin user allocates (CLAUDE.md).

### Where the prototype differs

- app/views/v4/registration/registration-details.njk (lines 375-398): Grant, Query and Refuse show for every status except Granted and Accepted, and canDecide is always true (app/lib/v4/allocation-layer.js detailLocals). So the prototype lets a regulator grant, query or refuse a Refused or Cancelled original, and accept or query a Rejected re-submission. The rules treat Refused as followed by a re-submission and Cancelled as an end state.
- app/routes/v4/cdp-migration.js (POST grant-registration, query-registration, refuse-registration, lines 2004-2072): these routes do not check the status on the server. Only cancel-registration checks it, through cancellable().
- app/routes/v4/cdp-migration.js cancellable() (line 2076): checks only that the original's own status is Granted. A Refused original whose re-submission was Accepted (so the producer is registered) cannot be cancelled. A Granted original can be cancelled while a re-submission is still Pending or Queried, and that re-submission can still be decided.
- app/routes/v4/cdp-migration.js (POST cancel-registration): cancellation takes effect at once. Reg 32(3) requires written notice first and an effective date no earlier than the appeal time limit (or 5 working days). Reg 54(3)(d) requires no earlier than when the notice is served for a scheme.
- app/routes/v4/cdp-migration.js (registration-details GET, comment around line 1801): says a re-submission replaces a submission that was refused 'or cancelled'. This contradicts the rule that nothing follows a Cancelled registration. Only the comment is wrong; the code reads the status from the data.
- app/routes/v4/cdp-migration.js (comment above REGISTRATION_TAG_CLASSES, line 100): lists the registration statuses as Pending, Queried, Granted and Refused and leaves out Cancelled. Only the comment is wrong.
- app/data/submissions.json: re-submissions exist only after a Granted Large producer original (3 Accepted, 2 Pending, all -R1, nested under resubmissions). There is no example of a re-submission after a Refused original, of a Queried or Rejected re-submission, of a second re-submission, or of any re-submission on a scheme's nested large or small submission.
- app/data/submissions.json: 5 compliance scheme top-level records still carry the old isResubmission: true and originalStatus: Granted, with status Pending (R25EP1314151617, R25EP6061626364, R25EP4243444546, R26EP7879808182, R26EP5455565758). A scheme's top-level status is not a status in its own right.
- app/data/submissions.json: each Cancelled record (R25EP9876543210-C1, R25EP1234567891-C3, R26EP7778798081-C4, R26EP5152535455-C6) has a live record for the same organisation with the base reference, which is Pending, or Granted for R26EP7778798081. So one registration reference shows as both Cancelled and Granted, which the rules do not explain.
- app/lib/data/registrations.js schemeSubmissions(): a Cancelled compliance scheme is listed as one top-level row in the large tab only, and its nested large and small submissions are dropped. Everywhere else a scheme's status lives on its nested submissions.
- app/views/v4/registration/includes/submissions-tabs.njk (comment around line 69): says 'A refusal or cancellation leaves the producer owing a new registration'. This conflicts with 'nothing follows a Cancelled registration' and with memory feedback-terminology-no-owed.md (do not say 'owes').

### Open questions

- How is a registration query answered? There is no 'query answered' status and no return to Pending, and nothing may follow a Queried original as a re-submission. Does the producer answer outside the system (Reg 31(b) gives 28 days for requested information), or by updating the same submission? The prototype decides straight from Queried. The packaging data process answers a query by re-submitting (memory project-v4-packaging-separate-process.md).
- Can a registration be cancelled when the original was Refused and a later re-submission was Accepted? The producer is registered, but the rule lets only an original be Cancelled and the prototype checks the original's own status.
- If a Granted original is cancelled while a re-submission is Pending or Queried, what happens to the re-submission: is it closed, rejected or left open?
- When a Granted original with an Accepted re-submission is cancelled, does the cancellation show on the original only, or also on the re-submission that is the current record?
- Should Cancelled carry an effective date or a pending period? For a producer, Reg 32(3) requires notice first and an effective date no earlier than the appeal time limit (or 5 working days under 32(2)(b)). For a scheme, Reg 54(3)(d) requires a date no earlier than when the notice is served.
- Appeals against a refusal or a cancellation under Reg 104: does a successful appeal change the status (for example Refused to Granted), or is it handled outside the service?
- Can a Refused original be granted later, on reconsideration or appeal, or must every further application be a re-submission? The prototype still shows Grant on a Refused original.
- After a Cancelled registration, is a new application a new original (as the data's -Cn records with live siblings suggest) or a re-submission? For direct producers this is Assumption. For scheme members it is Reg 28(3)(c)(i).
- When a compliance scheme is cancelled, is the cancellation on the scheme as a whole or on each of its large and small submissions? The data holds it on the top-level scheme record, which the rules say is not a status.
- Is there a limit or ordering rule for repeat re-submissions (-R2, -R3) on one original, given that schemes re-submit roughly monthly? The data only ever has -R1.
- Expiry at the end of the relevant year (Reg 30(2)(c)) is not a status. Confirm that nothing needs to show it.

### What the check changed

- Added the [start] to Not submitted transition. The state diagram drew it ('cycle opens') but the transitions list did not have it.
- Widened Not submitted to Pending from 'submits late' to 'submits in its window or late'. The source data has 28 small producers that are Not submitted before the 1 April window, and they submit on time, not late (Reg 28(1), 29(3)(b)).
- Removed the transition from 'Granted (with an Accepted re-submission)' to Cancelled. That from-state is not one of the states, and the move is the same as Granted to Cancelled, so the note that the re-submission stays Accepted now sits on that transition. The path is kept.
- Removed the transition from Cancelled to 'Pending (new original)'. Cancelled is an end state and nothing follows it (CLAUDE-REFERENCE.md; the memory says Cancelled -C records carry no re-submission). Reg 28(3)(c)(i) is about scheme members after a scheme's registration is cancelled, which means a different producer's new application. The path is kept as a separate new original record, the flowchart edge to p30 is now dashed and labelled 'Separate new original', and the Cancelled note in the state diagram says so.
- Added the compliance scheme regulations: Reg 53(c) and 53(d) (notify membership or material changes within 28 days) as a source for scheme re-submissions, and Reg 54 (cancelling a scheme's registration, with an effective date no earlier than when the notice is served) on Granted to Cancelled and in the effective-date open question. Before, the model cited only the producer regulations (31(c), 32).
- Added the expiry branch (p31) to the paths flowchart. The transitions and the state diagram had Granted to [end] at year end, but the flowchart did not.
- Marked the query loops in the flowchart as 'can repeat' on the query edges, instead of showing them only in path notes.
- Relabelled the sources of the queried-then-decided re-submission paths to include 'Assumption for deciding from Queried', to match their transitions.
- Fixed facts about the data: the cancelled references are -C1, -C3, -C4 and -C6, not '-C'. The 28 top-level Not submitted records are all Small producer (checked). Added that one cancelled record of each kind is a top-level compliance scheme record.
- Added an open question and a prototype difference: a cancelled compliance scheme's status is held on its top-level record, which the rules say is not a status (app/lib/data/registrations.js schemeSubmissions).
- Checked against the code and kept: grant, query and refuse on a re-submission record Accepted, Queried and Rejected through applyStatusOverride and decisionStatusFor. cancellable() refuses re-submissions and anything whose status is not Granted. The detail page hides Grant, Query and Refuse only when the status is Granted or Accepted. Each status in the vocabularies is used only by its own kind of submission.

## Packaging data

Since the team decision of 3 November 2026, v4 packaging data is its own process, separate from registration. Every submission, original or re-submission, is Pending, Queried, Accepted or Rejected. The regulator decides each one. The producer or scheme operator answers a query by re-submitting, and can re-submit only once a submission has been actioned (queried, accepted or rejected). An Accepted report can still be replaced by an amended report under Reg 39(3), which carries a resubmission charge. Each re-submission is its own row with its own status, and the newest supersedes the earlier ones, but what happens to the earlier row (SUB-04) has not been worked out yet. Allocation changes who holds a submission, never its status. Granted, Refused, Cancelled and Not submitted never apply to packaging data.

### All status changes

```mermaid
stateDiagram-v2
    state "Pending" as Pending
    state "Queried" as Queried
    state "Accepted" as Accepted
    state "Rejected" as Rejected
    state "Re-submission Pending" as RePending
    state "Re-submission Queried" as ReQueried
    state "Re-submission Accepted" as ReAccepted
    state "Re-submission Rejected" as ReRejected

    [*] --> Pending : producer or scheme submits
    Pending --> Queried : regulator queries
    Pending --> Accepted : regulator accepts
    Pending --> Rejected : regulator rejects

    Queried --> RePending : producer re-submits to answer
    Rejected --> RePending : producer re-submits
    Accepted --> RePending : amended report Reg 39 with charge

    RePending --> ReQueried : regulator queries
    RePending --> ReAccepted : regulator accepts
    RePending --> ReRejected : regulator rejects

    ReQueried --> RePending : producer re-submits again
    ReRejected --> RePending : producer re-submits again
    ReAccepted --> RePending : further amended report

    note right of RePending
        Each re-submission is its own row with hidden key R1 R2 and so on.
        The earlier row is kept and the newest supersedes it.
        The re-submit loop can repeat.
    end note
    note left of Pending
        No re-submission while Pending.
        Accepted and Rejected are resting states, not final.
        Granted Refused Cancelled and Not submitted never apply.
    end note

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class Pending pending
    class RePending pending
    class Queried queried
    class ReQueried queried
    class Accepted yes
    class ReAccepted yes
    class Rejected no
    class ReRejected no
```

### Every path

```mermaid
flowchart LR
    p0["Pending (first submission)"]
    p0 -->|Regulator accepts| a1["Accepted"]
    p0 -->|Regulator rejects| r1["Rejected"]
    p0 -->|Regulator queries| q1["Queried"]

    a1 -->|Amended report Reg 39 with charge| a2["Re-submission Pending"]
    a2 -->|Accept| a3["Re-submission Accepted"]
    a2 -->|Reject| a4["Re-submission Rejected"]
    a2 -->|Query| a5["Re-submission Queried"]
    a3 -->|Further amended report| a6["Next re-submission Pending (repeats)"]
    a4 -->|Re-submit| a7["Next re-submission Pending (repeats)"]
    a5 -->|Re-submit to answer| a8["Next re-submission Pending (repeats)"]

    r1 -->|Producer re-submits| r2["Re-submission Pending"]
    r2 -->|Accept| r3["Re-submission Accepted"]
    r2 -->|Reject| r4["Re-submission Rejected"]
    r2 -->|Query| r5["Re-submission Queried"]
    r3 -->|Further amended report| r6["Next re-submission Pending (repeats)"]
    r4 -->|Re-submit| r7["Next re-submission Pending (repeats)"]
    r5 -->|Re-submit to answer| r8["Next re-submission Pending (repeats)"]

    q1 -->|Producer re-submits to answer| q2["Re-submission Pending"]
    q2 -->|Accept| q3["Re-submission Accepted"]
    q2 -->|Reject| q4["Re-submission Rejected"]
    q2 -->|Query| q5["Re-submission Queried"]
    q3 -->|Further amended report| q6["Next re-submission Pending (repeats)"]
    q4 -->|Re-submit| q7["Next re-submission Pending (repeats)"]
    q5 -->|Re-submit to answer| q8["Next re-submission Pending (repeats)"]

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class p0,a2,a6,a7,a8,r2,r6,r7,r8,q2,q6,q7,q8 pending
    class a1,a3,r3,q3 yes
    class r1,a4,r4,q4 no
    class q1,a5,r5,q5 queried
```

| Path | Note | Source |
|---|---|---|
| Pending | Waiting for a decision. The producer cannot re-submit yet. | app/routes/v4/cdp-migration.js; memory project-v4-packaging-separate-process.md |
| Pending &gt; Accepted | Resting state and the most common one (357 rows across all nations, before the regulator-pool filter). | accept route (app/routes/v4/cdp-migration.js) |
| Pending &gt; Accepted &gt; Re-submission Pending &gt; Re-submission Accepted | Amended report with resubmission charge. Seeded case R25EP6263646566 rests at Re-submission Pending. | epr-regs.md Reg 39(3); accept route |
| Pending &gt; Accepted &gt; Re-submission Pending &gt; Re-submission Accepted &gt; Next re-submission Pending | A further amended report. Can repeat. | epr-regs.md Reg 39(3) |
| Pending &gt; Accepted &gt; Re-submission Pending &gt; Re-submission Rejected |  | epr-regs.md Reg 39(3); reject route |
| Pending &gt; Accepted &gt; Re-submission Pending &gt; Re-submission Rejected &gt; Next re-submission Pending | Can repeat. | epr-regs.md Reg 39(3); memory project-v4-packaging-separate-process.md |
| Pending &gt; Accepted &gt; Re-submission Pending &gt; Re-submission Queried &gt; Next re-submission Pending | Waits at Re-submission Queried until the producer re-submits. The query-and-re-submit loop can repeat. | epr-regs.md Reg 39(3); requirements log SUB-03 |
| Pending &gt; Rejected | Resting state, for example when 'resubmission required' is No. | reject route |
| Pending &gt; Rejected &gt; Re-submission Pending &gt; Re-submission Accepted | Seeded cases R26EP5657585960 and R26EP7576777879 rest at Re-submission Pending. | seeded case R26EP5556575859 |
| Pending &gt; Rejected &gt; Re-submission Pending &gt; Re-submission Accepted &gt; Next re-submission Pending | A further amended report. Can repeat. | epr-regs.md Reg 39(3) |
| Pending &gt; Rejected &gt; Re-submission Pending &gt; Re-submission Rejected |  | memory project-v4-packaging-separate-process.md; reject route |
| Pending &gt; Rejected &gt; Re-submission Pending &gt; Re-submission Rejected &gt; Next re-submission Pending | Can repeat. | memory project-v4-packaging-separate-process.md |
| Pending &gt; Rejected &gt; Re-submission Pending &gt; Re-submission Queried &gt; Next re-submission Pending | The loop can repeat. | requirements log SUB-03 |
| Pending &gt; Queried | Waiting for the producer to re-submit. Stays as active work with the holder. | seeded case R25EP6061626364 |
| Pending &gt; Queried &gt; Re-submission Pending &gt; Re-submission Accepted | Seeded case R26EP7845704704 rests at Re-submission Pending. | requirements log SUB-03; accept route |
| Pending &gt; Queried &gt; Re-submission Pending &gt; Re-submission Accepted &gt; Next re-submission Pending | A further amended report. Can repeat. | epr-regs.md Reg 39(3) |
| Pending &gt; Queried &gt; Re-submission Pending &gt; Re-submission Rejected |  | requirements log SUB-03; reject route |
| Pending &gt; Queried &gt; Re-submission Pending &gt; Re-submission Rejected &gt; Next re-submission Pending | Can repeat. | memory project-v4-packaging-separate-process.md |
| Pending &gt; Queried &gt; Re-submission Pending &gt; Re-submission Queried &gt; Next re-submission Pending | Repeats until accepted or rejected. | seeded case R25EP7071727374 (rests at Re-submission Queried) |

### Statuses

| Status | Applies to | Meaning | End state | Source |
|---|---|---|---|---|
| Pending (original) | original only | First packaging data submission for a producer and period, waiting for a regulator decision. If nobody holds the producer it sits in the unassigned pool for the admin user to allocate. The producer cannot re-submit while it is Pending. | No | app/lib/v4/packaging-submissions.js; memory project-v4-packaging-separate-process.md; app/routes/v4/cdp-migration.js (pdAllocation poolStatus 'Pending') |
| Queried (original) | original only | The regulator has queried the submission and recorded a reason, which is required. It stays as active work with whoever holds the producer. The producer answers by re-submitting. | No | Requirements log SUB-03 (app/docs/cdp-across-journeys/requirements/cdp-option-2-1-requirements-log.html); app/routes/v4/cdp-migration.js POST /packaging-data/query-submission; pdAllocation activeStatuses ['Pending','Queried'] |
| Accepted (original) | original only | The regulator has accepted the packaging data. A resting state, not final: the producer can still submit an amended report if the data was wrong (Reg 39(3)). The details page shows no decision buttons on an Accepted row. | Yes | app/routes/v4/cdp-migration.js POST /packaging-data/accept-submission; app/views/v4/packaging-data/submission-details.njk line 288; app/docs/shared/guidance/epr-regs.md Reg 39(3) |
| Rejected (original) | original only | The regulator has rejected the submission with a reason and an answer to whether a resubmission is required (yes or no). A resting state: the producer can re-submit. | Yes | app/routes/v4/cdp-migration.js POST /packaging-data/reject-submission; memory project-v4-packaging-separate-process.md |
| Pending (re-submission) | re-submission only | A later submission for the same producer and period: an answer to a query, a re-submission after a rejection, or an amended report after acceptance. Its own row, with a hidden reference made of the original's plus -R1, -R2 and so on. It takes the holder of the producer's other rows; only if nobody holds the producer does it sit in the unassigned pool. | No | app/lib/v4/packaging-submissions.js (build, -R suffix); app/lib/v4/allocation-layer.js allocations() ('A row with no entry yet (a new re-submission, say) takes its producer's holder'); memory project-v4-producer-level-allocation.md; requirements log SUB-02 |
| Queried (re-submission) | re-submission only | The regulator has queried the re-submission. The producer answers with a further re-submission. | No | app/lib/v4/packaging-submissions.js seeded case R25EP7071727374; requirements log SUB-03 |
| Accepted (re-submission) | re-submission only | The regulator has accepted the re-submission. A resting state; a further amended report is still possible under Reg 39(3). | Yes | app/lib/v4/packaging-submissions.js seeded case R26EP5556575859; epr-regs.md Reg 39(3) |
| Rejected (re-submission) | re-submission only | The regulator has rejected the re-submission. A resting state; the producer can re-submit again. | Yes | app/routes/v4/cdp-migration.js (one reject route serves every row); memory project-v4-packaging-separate-process.md |

### Status changes

| From | To | Action | Who | Source |
|---|---|---|---|---|
| [*] | Pending (original) | Submits packaging data for a period. Large producer: January to June is filed with registration, due 1 October; July to December is a standalone report, due 1 April. Small producer: the full year, due 1 April. | producer or scheme operator | memory project-pepr-submission-timeline.md; epr-regs.md Regs 35, 36 |
| Pending (original) | Queried (original) | Queries the submission with a reason (the reason is required) | regulator | app/routes/v4/cdp-migration.js POST /packaging-data/query-submission; requirements log SUB-03 |
| Pending (original) | Accepted (original) | Accepts the submission (confirms yes) | regulator | app/routes/v4/cdp-migration.js POST /packaging-data/accept-submission |
| Pending (original) | Rejected (original) | Rejects the submission with a reason and says whether a resubmission is required | regulator | app/routes/v4/cdp-migration.js POST /packaging-data/reject-submission |
| Queried (original) | Pending (re-submission) | Answers the query by re-submitting | producer or scheme operator | requirements log SUB-03; memory project-v4-packaging-separate-process.md; seeded case R26EP7845704704 |
| Rejected (original) | Pending (re-submission) | Re-submits after the rejection | producer or scheme operator | memory project-v4-packaging-separate-process.md; requirements log SUB-03; seeded cases R26EP5657585960, R26EP7576777879 |
| Accepted (original) | Pending (re-submission) | Submits an amended report after finding the accepted data wrong, and pays the resubmission charge (£714 per producer for a direct registrant, £430 per producer through a scheme) | producer or scheme operator | epr-regs.md Reg 39(3), Sch 1 paras 2(3), 3(3); CLAUDE-REFERENCE.md 'Status vocabularies'; requirements log SUB-03 (re-submit once accepted); seeded case R25EP6263646566 |
| Pending (re-submission) | Queried (re-submission) | Queries the re-submission with a reason | regulator | app/lib/v4/packaging-submissions.js seeded case R25EP7071727374; app/routes/v4/cdp-migration.js query route |
| Pending (re-submission) | Accepted (re-submission) | Accepts the re-submission | regulator | seeded case R26EP5556575859; app/routes/v4/cdp-migration.js accept route |
| Pending (re-submission) | Rejected (re-submission) | Rejects the re-submission with a reason and says whether a resubmission is required | regulator | app/routes/v4/cdp-migration.js reject route |
| Queried (re-submission) | Pending (re-submission) | Answers with a further re-submission (-R2 and so on). Can repeat. | producer or scheme operator | app/lib/v4/packaging-submissions.js (-R1, -R2 comment); requirements log SUB-03 |
| Rejected (re-submission) | Pending (re-submission) | Re-submits again. Can repeat. | producer or scheme operator | memory project-v4-packaging-separate-process.md; requirements log SUB-03 |
| Accepted (re-submission) | Pending (re-submission) | Submits a further amended report and pays the charge. Can repeat. | producer or scheme operator | epr-regs.md Reg 39(3); requirements log SUB-03 |

### Rules that always hold

- Every packaging data submission, original or re-submission, is Pending, Queried, Accepted or Rejected. Nothing else. (memory project-v4-packaging-separate-process.md; requirements log SUB-03)
- Granted and Refused do not apply. They are registration-original statuses only. (CLAUDE-REFERENCE.md 'Status vocabularies')
- Cancelled does not apply to packaging data, and v4 drops the cancelled-registration -C copies. (CLAUDE-REFERENCE.md 'Status vocabularies'; app/lib/v4/packaging-submissions.js)
- Not submitted does not apply. It is a CSoC status. (CLAUDE-REFERENCE.md 'Status vocabularies'.) That an unsubmitted period has no packaging row at all is an Assumption.
- Packaging data status is independent of the producer's registration status. (memory project-v4-packaging-separate-process.md; SUB-03)
- A query is answered by re-submitting. The producer never edits the queried submission. (SUB-03)
- A producer can re-submit only after the current submission has been actioned (queried, accepted or rejected), never while it is Pending. (memory project-v4-packaging-separate-process.md; SUB-03)
- Every re-submission is its own row with its own status. The earlier submission is kept as it was, and the newest for a period supersedes the rest. (SUB-02, SUB-04; CLAUDE.md 'Every submission is its own row')
- The re-submission reference is the original's plus -R1, -R2 and so on. It is a hidden key, never shown to users. (memory project-v4-packaging-separate-process.md; app/lib/v4/packaging-submissions.js)
- A wrong report already submitted must be replaced by an amended report, with a resubmission charge. (epr-regs.md Reg 39(3); Sch 1 paras 2(3), 3(3))
- Only the regulator queries, accepts or rejects. Only the admin user allocates. (CLAUDE.md)
- Allocation is by producer: January to June follows the registration holder and July to December is assigned separately. Queries and re-submissions stay with the producer's holder. Allocation never changes the status. (memory project-v4-producer-level-allocation.md; app/lib/v4/allocation-layer.js; memory feedback-allocation-vs-status)

### Where the prototype differs

- app/views/v4/packaging-data/submission-details.njk line 288 shows Accept, Query and Reject on a Queried submission, original or re-submission, so a regulator can decide or re-query it without a re-submission. Re-querying overwrites the stored reason (app/routes/v4/cdp-migration.js POST /packaging-data/query-submission). The rules (SUB-03) say the producer answers a query by re-submitting, and say nothing about deciding the queried submission directly.
- app/views/v4/packaging-data/submission-details.njk line 297 shows the warning '&lt;orgName&gt; cannot resubmit until this submission has been actioned.' on Queried submissions too. Under SUB-03 a query counts as an action, so the producer can already re-submit. Memory project-v4-packaging-separate-process.md says the warning itself stays by decision; showing it on Queried is the mismatch.
- app/routes/v4/cdp-migration.js POST /packaging-data/query-submission, accept-submission and reject-submission do not check the current status. Only the template hides the buttons on Accepted and Rejected rows, so a direct POST can re-decide them.
- app/lib/v4/packaging-submissions.js and withPackagingOverrides in app/routes/v4/cdp-migration.js leave the original's status as it was when a re-submission arrives. For example, seeded case R26EP7845704704 stays Queried and decidable while its -R1 is Pending, and nothing marks it superseded. SUB-04 is not built yet.
- app/routes/v4/cdp-migration.js pdListUrlFor (line 2443) sends any status other than Pending to '&tab=completed', Queried included. But pdAllocation activeStatuses keeps Queried in active work ('A queried submission stays work'), so 'Go back to all submissions' from a queried row opens the wrong tab.
- app/routes/v4/cdp-migration.js PACKAGING_ACTIVITY_LABELS (line 2448) has no 'queried' or 'resubmission-queried' entry, though registration's labels have both (lines 1973, 1978). Query actions may show without a label in the activity timeline.
- Stale comments and docs: app/routes/v4/cdp-migration.js line 2325 reads 'Packaging data — Pending / Accepted / Rejected', and REVIEW_WORKLOAD leaves out Queried, which is only added through workloadColumns. app/views/v4/VERSION.md line 96 lists the packaging tabs without Queried. Documentation drift only.
- app/lib/data/packaging.js statusOf falls back to the generic status field (packagingStatus \|\| status). Every built v4 row has packagingStatus today, so they all end in the four allowed statuses (all nations: Pending 103, Queried 3, Accepted 357, Rejected 20, plus 6 re-submissions: 4 Pending, 1 Queried, 1 Accepted). A row without it would pick up a registration status such as Granted or Refused (for example R26EP5556575859 has status 'Refused').
- The decisions store app/lib/state/decisions.js STORES.packaging is shared, and v3 writes to it too (app/routes/v3/manage-packaging-data-allocation.js line 139, app/routes/v3/cdp-migration.js lines 2131 and 2187). An accept or reject in v3 on a shared reference moves the v4 row. This is by design (v3 and v4 share decisions) and uses the same vocabulary.
- v3 caseworking packaging allocation (app/routes/v3/manage-packaging-data-allocation.js) has no Queried status or re-submission rows, and keeps the cancelled -C copies. That is v3 by design (the separate process is v4 only). Noted so the two are not compared.

### Open questions

- SUB-04: once a re-submission arrives, what happens to the original? Does its status change, can it still be decided, and how do the list and details page show it as superseded?
- Can a regulator accept, reject or re-query a Queried submission directly, without waiting for a re-submission? The prototype allows it.
- Does 'the newest supersedes' mean the newest submission whatever its status, or, as for registration, the latest one decided in the producer's favour (so a Rejected re-submission leaves an Accepted original as the current record)?
- Can a producer re-submit before a submission has been actioned? The team said it will come back to this (SUB-03). Reg 39(3) requires an amended report whenever a producer finds a submitted report wrong, and does not wait for a decision.
- After a rejection with 'resubmission required: No', can the producer still re-submit, and is that an amended report under Reg 39(3) with a charge?
- Does the Reg 39(3) charge apply to every re-submission (answering a query, after a rejection), or only to amended reports for data already accepted?
- When nobody holds the producer, does a re-submission go into the unassigned pool? The prototype does this (app/lib/v4/allocation-layer.js); the rules only say re-submissions stay with the holder.
- When a queried submission is answered by re-submission, does the query close, and should the queried row leave the active work tabs?

### What the check changed

- Removed the allocation self-loop 'Pending (original) → Pending (original)' from transitions. It changes the holder, not the status (memory feedback-allocation-vs-status), and it was not drawn. It stays as a rule.
- Removed the system 'superseded' transition. No status changes, it is not built (SUB-04 'To work out'), and it was not drawn. It is covered in rules, openQuestions and prototypeDifferences.
- Moved the prototype-only 'Queried → Accepted/Rejected/Queried' transition, its two paths and the dashed q9/q10 flowchart nodes out of the model and into prototypeDifferences and openQuestions. No service rule supports it, only the template, and a model of service rules should not draw it as a transition. Also noted that the same buttons show on a Queried re-submission.
- Removed the '[*]' end arrows from the state diagram so that it draws exactly the 13 transitions. Every resting state has an outgoing re-submit arrow, so none is truly final. A note now says Accepted and Rejected are resting states, not final.
- Rebuilt paths to match the flowchart tree exactly: 19 paths from the first submission, including the onward 'Next re-submission Pending' after Re-submission Accepted and Rejected in each branch. Dropped the two mid-flow paths that began at a re-submission state.
- Pending (re-submission): the holder rule is now sourced from app/lib/v4/allocation-layer.js (a new re-submission takes its producer's holder, and goes to the pool only if nobody holds the producer). The open question is narrowed to the no-holder case.
- Qualified the '357 rows' note to 'across all nations, before the regulator-pool filter'. Verified counts by running build() over lib/data/packaging rows.
- Added prototype differences: the decision POST routes do not check status; the shared decisions store is written by v3; R26EP5556575859 shows the Refused fallback risk. Added line numbers for the pdListUrlFor and activity-label claims (both checked).
- Added to the 'before actioned' open question: Reg 39(3) requires an amended report whenever a producer finds a report wrong, regardless of the decision (epr-regs.md line 616).
- Split the 'Not submitted' rule so that only the 'no row exists' part is marked Assumption.

## Certificates and statements of compliance

Each organisation owes one certificate (direct producer, Reg 41) or statement (scheme operator, Reg 56) per compliance year, due by 31 January the following year. It starts as Not submitted and becomes Pending when submitted. The regulator then either accepts it (whether obligations were met or not) or cancels it with a reason. Reject and cancel are the same action, and there is no query. A cancellation, from Pending or from Accepted, turns the submission into a historical record. Before 31 January it leaves the organisation owing a re-submission, which goes through the same Pending, Accepted and Cancelled cycle and can repeat. After 31 January nobody can submit, so a cancellation then, or having no submission at all, means not compliant. Of the six statuses asked about, only Accepted and Cancelled apply. Granted, Refused, Rejected and Queried do not.

### All status changes

```mermaid
stateDiagram-v2
    state "Not submitted" as NotSubmitted
    state "Pending" as Pending
    state "Accepted" as Accepted
    state "Cancelled" as Cancelled
    state "Re-submission not submitted" as ReNotSubmitted
    state "Re-submission pending" as RePending
    state "Re-submission accepted" as ReAccepted
    state "Re-submission cancelled" as ReCancelled
    state "Not compliant - deadline passed" as NotCompliant

    [*] --> NotSubmitted
    NotSubmitted --> Pending : producer or scheme submits by 31 January
    NotSubmitted --> NotCompliant : 31 January passes
    Pending --> Accepted : regulator accepts
    Pending --> Cancelled : regulator cancels with reason
    Accepted --> Cancelled : regulator cancels with reason
    Accepted --> [*] : rests as accepted
    Cancelled --> ReNotSubmitted : before 31 January re-submission due
    Cancelled --> NotCompliant : 31 January already passed
    ReNotSubmitted --> RePending : producer or scheme re-submits by 31 January
    ReNotSubmitted --> NotCompliant : 31 January passes
    RePending --> ReAccepted : regulator accepts
    RePending --> ReCancelled : regulator cancels with reason
    ReAccepted --> ReCancelled : regulator cancels with reason
    ReAccepted --> [*] : rests as accepted
    ReCancelled --> ReNotSubmitted : before 31 January another re-submission due
    ReCancelled --> NotCompliant : 31 January already passed
    NotCompliant --> [*]

    note right of ReCancelled
        Loop repeats for every cancellation before 31 January
        Reject and cancel are the same action
        No query step exists
    end note
    note left of NotCompliant
        Outcome not a status
        A cancel after 31 January is allowed but rare
        and no late re-submission is possible
    end note

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class NotSubmitted notsubmitted
    class ReNotSubmitted notsubmitted
    class Pending pending
    class RePending pending
    class Accepted yes
    class ReAccepted yes
    class Cancelled cancelled
    class ReCancelled cancelled
    class NotCompliant other
```

### Every path

```mermaid
flowchart LR
    p0["Not submitted"]
    p0 -->|31 January passes| p1["Not compliant"]
    p0 -->|producer or scheme submits| p2["Pending"]
    p2 -->|regulator accepts| p3["Accepted"]
    p2 -->|regulator cancels| p4["Cancelled"]
    p3 -->|rests| p5["Accepted - final"]
    p3 -->|regulator cancels| p6["Cancelled"]
    p4 -->|re-submission due| p7["Re-submission not submitted"]
    p4 -->|31 January already passed| p22["Not compliant"]
    p7 -->|31 January passes| p8["Not compliant"]
    p7 -->|re-submits| p9["Re-submission pending"]
    p9 -->|regulator accepts| p10["Re-submission accepted"]
    p9 -->|regulator cancels| p11["Re-submission cancelled - loop repeats"]
    p10 -->|rests| p12["Accepted - final"]
    p10 -->|regulator cancels| p13["Re-submission cancelled - loop repeats"]
    p6 -->|re-submission due| p14["Re-submission not submitted"]
    p6 -->|31 January already passed| p15["Not compliant"]
    p14 -->|31 January passes| p16["Not compliant"]
    p14 -->|re-submits| p17["Re-submission pending"]
    p17 -->|regulator accepts| p18["Re-submission accepted"]
    p17 -->|regulator cancels| p19["Re-submission cancelled - loop repeats"]
    p18 -->|rests| p20["Accepted - final"]
    p18 -->|regulator cancels| p21["Re-submission cancelled - loop repeats"]

    classDef pending fill:#bbd4ea,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
    classDef queried fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
    classDef yes fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
    classDef no fill:#f4cdc6,stroke:#2a0b06,color:#2a0b06,stroke-width:2px
    classDef cancelled fill:#fff7bf,stroke:#594d00,color:#594d00,stroke-width:2px
    classDef notsubmitted fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
    classDef other fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
    class p0,p7,p14 notsubmitted
    class p1,p22,p8,p15,p16 other
    class p2,p9,p17 pending
    class p3,p5,p10,p12,p18,p20 yes
    class p4,p6,p11,p13,p19,p21 cancelled
```

| Path | Note | Source |
|---|---|---|
| Not submitted &gt; Not compliant (31 January passes) | Never submitted. For a scheme, Reg 43 shows No data until the deadline, then Not compliant for that year. | Reg 41(2); Reg 56; csoc-states.model.json R16 |
| Not submitted &gt; Pending &gt; Accepted | Simplest path, met or not met. It rests at Accepted. A decision after 31 January is an Assumption. | ITERATION_1_REQUIREMENTS.html Req 16; csoc-states.model.json T1, T2 |
| Not submitted &gt; Pending &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Not compliant (31 January passes) |  | ITERATION_1_REQUIREMENTS.html BR 7; csoc-states.model.json T8; memory project-csoc-signing-deadline-decisions.md |
| Not submitted &gt; Pending &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Accepted (re-submission) |  | ITERATION_1_REQUIREMENTS.html Req 17, BR 7; csoc-states.model.json T5 |
| Not submitted &gt; Pending &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Cancelled (re-submission) &gt; [repeats or Not compliant after 31 January] | Loop shown once. It can repeat any number of times before 31 January, with one Cancelled tab row per cancellation. A cancellation after 31 January ends at Not compliant. | ITERATION_1_REQUIREMENTS.html Req 19, Req 22; csoc-states.model.json R15 |
| Not submitted &gt; Pending &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Accepted (re-submission) &gt; Cancelled (re-submission) &gt; [repeats or Not compliant after 31 January] | A re-submission that was accepted can still be cancelled. | ITERATION_1_REQUIREMENTS.html Req 24; app/data/certificates.json orgId 100167 (Cancelled, Accepted, Cancelled, now Pending) |
| Not submitted &gt; Pending &gt; Accepted &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Not compliant (31 January passes) |  | ITERATION_1_REQUIREMENTS.html Req 24; csoc-states.model.json T4, T8; memory project-csoc-signing-deadline-decisions.md |
| Not submitted &gt; Pending &gt; Accepted &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Accepted (re-submission) |  | ITERATION_1_REQUIREMENTS.html Req 17, Req 24, BR 7 |
| Not submitted &gt; Pending &gt; Accepted &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Cancelled (re-submission) &gt; [repeats or Not compliant after 31 January] | The loop repeats until 31 January. | ITERATION_1_REQUIREMENTS.html Req 22, Req 24 |
| Not submitted &gt; Pending &gt; Accepted &gt; Cancelled &gt; Not submitted (re-submission due) &gt; Pending (re-submission) &gt; Accepted (re-submission) &gt; Cancelled (re-submission) &gt; [repeats or Not compliant after 31 January] |  | ITERATION_1_REQUIREMENTS.html Req 24; app/data/certificates.json orgId 100167 |
| Not submitted &gt; Pending (still pending at 31 January) &gt; Cancelled (31 January already passed) &gt; Not compliant | Allowed but rare. No re-submission is possible after the deadline. The same applies to a pending re-submission cancelled after the deadline. | csoc-states.model.json T7, T8; memory project-csoc-signing-deadline-decisions.md |
| Not submitted &gt; Pending &gt; Accepted &gt; Cancelled (31 January already passed) &gt; Not compliant | Allowed but rare. The same applies to an accepted re-submission cancelled after the deadline. | ITERATION_1_REQUIREMENTS.html Req 24, BR 10; csoc-states.model.json T7, T8; memory project-csoc-signing-deadline-decisions.md |

### Statuses

| Status | Applies to | Meaning | End state | Source |
|---|---|---|---|---|
| Not submitted | original (first submission of the year) | No final certificate or statement exists for the year yet. Submission status and review status are both Not submitted. For a scheme, Reg 43 shows No data because nothing has been declared yet. | No | CLAUDE-REFERENCE.md Status vocabularies: CSoC; ITERATION_1_REQUIREMENTS.html Req 5; csoc-states.model.json rule R3; memory project-reg43-not-applicable-when-not-declared.md |
| Pending | original | Submitted (signed by an approved or delegated person) and waiting for a regulator decision. | No | ITERATION_1_REQUIREMENTS.html Req 5; Reg 41(1)-(4); Reg 56; memory project-csoc-signing-deadline-decisions.md (a delegated person can sign) |
| Accepted | original | Received and reviewed by the regulator. It is accepted whether or not obligations were met. The obligation status (met / not met) and, for schemes, Reg 43 are separate dimensions. This is a resting state, but it can still be cancelled later. | Yes | COC_OVERVIEW.html Regulator review process; ITERATION_1_REQUIREMENTS.html Req 16, Req 24; csoc-states.model.json T2 |
| Cancelled | original | Returned to the organisation with a reason (reject and cancel are the same action). It is a historical record that sits outside the status tabs. The record keeps reviewStatus Cancelled and its Reg 43 declaration. This is the end state for that submission, not for the organisation. | Yes | CLAUDE-REFERENCE.md Status vocabularies: CSoC; memory project-coc-reject-cancel.md; ITERATION_1_REQUIREMENTS.html Req 18-24, BR 6; app/lib/state/certificates.js cancel |
| Not submitted (re-submission due) | re-submission | After a cancellation before 31 January the organisation has no current submission. It is listed under Not submitted together with organisations that never submitted, and the two are deliberately not split. This is where the organisation sits in the lists, not a new reviewStatus on the cancelled record, which stays Cancelled. The Cancelled tab shows it as re-submission status Not submitted. | No | CLAUDE-REFERENCE.md CSoC (leave a re-submission in the pot); memory project-not-submitted-means-no-final-submission.md (buildListPageData puts Cancelled in the notSubmitted bucket); csoc-states.model.json R14; ITERATION_1_REQUIREMENTS.html BR 7 |
| Pending (re-submission) | re-submission | A re-submission made before 31 January, waiting for a decision. It is the current submission, and the cancelled one stays in history. It is fresh, unassigned work. | No | ITERATION_1_REQUIREMENTS.html Req 17, Req 22, BR 7; csoc-states.model.json T5, R9; app/lib/state/certificates.js releaseAllocations |
| Accepted (re-submission) | re-submission | The regulator accepted the re-submission. This is a resting state, but it can still be cancelled. | Yes | ITERATION_1_REQUIREMENTS.html Req 17, Req 24; app/data/certificates.json orgId 100167 history |
| Cancelled (re-submission) | re-submission | The re-submission was cancelled with a reason, either while pending or after acceptance. Before 31 January another re-submission is due, so the loop repeats. The Cancelled tab lists one row per cancellation. | Yes | ITERATION_1_REQUIREMENTS.html Req 19, Req 22, Req 24; csoc-states.model.json R14, R15; app/data/certificates.json orgId 100167 |
| Not compliant (deadline passed, outcome not a status) | all | 31 January has passed and there is no accepted submission (never submitted, or cancelled with no accepted re-submission). Late submission is not possible. This is an outcome derived for the year, not a reviewStatus value, and certificates.json has no field for it. For past years it shows as Not submitted / Not met, and for schemes Reg 43 Not compliant. | Yes | Reg 41(2); Reg 56; ITERATION_1_REQUIREMENTS.html BR 8 (unfinished, answered by team decision); memory project-csoc-signing-deadline-decisions.md; csoc-states.model.json T8, R16; memory project-reg43-not-applicable-when-not-declared.md |

### Status changes

| From | To | Action | Who | Source |
|---|---|---|---|---|
| Not submitted | Pending | Submits a certificate (direct producer) or statement (scheme operator) signed by an approved or delegated person, on or before 31 January | producer / scheme operator | Reg 41(1)-(4); Reg 56; csoc-states.model.json T1; memory project-csoc-signing-deadline-decisions.md |
| Not submitted | Not compliant (deadline passed, outcome not a status) | 31 January passes with nothing submitted | system | Reg 41(2); Reg 56; csoc-states.model.json R16; memory project-reg43-not-applicable-when-not-declared.md (past years) |
| Pending | Accepted | Accepts (confirm yes), whether obligations were met or not met. Choosing No leaves it Pending. Accepting after 31 January: Assumption (no rule found, and the accept handlers have no date check) | regulator | ITERATION_1_REQUIREMENTS.html Req 16; csoc-states.model.json T2; app/routes/v3/main-coc.js POST /main/accept-certificate canAccept; app/routes/v4/certificates-of-compliance.js canAccept (Pending only) |
| Pending | Cancelled | Cancels with a reason (reason, check answers, confirm and send email). This covers reject, and it covers a producer's own request (reason Producer requested to cancel). Allowed after 31 January but rare | regulator | ITERATION_1_REQUIREMENTS.html Req 18, 21, 23, BR 6, BR 10; memory project-coc-reject-cancel.md; memory project-csoc-signing-deadline-decisions.md; csoc-states.model.json T3, T7; app/lib/state/certificates.js cancel; app/lib/data/certificates.js CANCEL_REASON_TEMPLATES |
| Accepted | Cancelled | Cancels a certificate or statement it had already accepted, with a reason. Allowed after 31 January but rare | regulator | ITERATION_1_REQUIREMENTS.html Req 24, BR 10; csoc-states.model.json T4, T7; memory project-csoc-signing-deadline-decisions.md; canCancel (Pending or Accepted) in app/routes/v3/main-coc.js and app/routes/v4/certificates-of-compliance.js |
| Cancelled | Not submitted (re-submission due) | Before 31 January: the cancellation ends the current submission, the case is released from every allocation, and a re-submission is now due | system | CLAUDE-REFERENCE.md Status vocabularies: CSoC; ITERATION_1_REQUIREMENTS.html BR 7; app/lib/state/certificates.js releaseAllocations; memory project-not-submitted-means-no-final-submission.md |
| Cancelled | Not compliant (deadline passed, outcome not a status) | Cancelled after 31 January, so no re-submission is possible | system | csoc-states.model.json T7, T8; memory project-csoc-signing-deadline-decisions.md (cancelled and deadline passes means not compliant; no late submission) |
| Not submitted (re-submission due) | Pending (re-submission) | Re-submits before 31 January | producer / scheme operator | ITERATION_1_REQUIREMENTS.html BR 7; csoc-states.model.json T5, R9 |
| Not submitted (re-submission due) | Not compliant (deadline passed, outcome not a status) | 31 January passes after a cancellation with no re-submission | system | csoc-states.model.json T8; memory project-csoc-signing-deadline-decisions.md (answers ITERATION_1_REQUIREMENTS.html BR 8) |
| Pending (re-submission) | Accepted (re-submission) | Accepts the re-submission | regulator | ITERATION_1_REQUIREMENTS.html Req 17 |
| Pending (re-submission) | Cancelled (re-submission) | Cancels the re-submission with a reason | regulator | ITERATION_1_REQUIREMENTS.html Req 19, Req 22 |
| Accepted (re-submission) | Cancelled (re-submission) | Cancels an accepted re-submission with a reason | regulator | ITERATION_1_REQUIREMENTS.html Req 24; app/data/certificates.json orgId 100167 history Cancelled, Accepted, Cancelled |
| Cancelled (re-submission) | Not submitted (re-submission due) | Before 31 January another re-submission is due (the loop repeats) | system | ITERATION_1_REQUIREMENTS.html BR 7; csoc-states.model.json R14, R15; app/data/certificates.json orgId 100167 (now Pending again) |
| Cancelled (re-submission) | Not compliant (deadline passed, outcome not a status) | Cancelled after 31 January, so no re-submission is possible | system | csoc-states.model.json T7, T8; memory project-csoc-signing-deadline-decisions.md |

### Rules that always hold

- CSoC vocabulary only: review status is Pending, Accepted, Cancelled or Not submitted, and submission status is Submitted or Not submitted. Never Granted, Refused, Rejected, Queried or Late (CLAUDE-REFERENCE.md Status vocabularies; csoc-states.model.json R2; memory project-csoc-signing-deadline-decisions.md).
- Reject and cancel are the same action. There is no separate reject flow and no query or request-more-information action (memory project-coc-reject-cancel.md).
- Submission status is Not submitted if and only if review status is Not submitted (csoc-states.model.json R3).
- One certificate (direct producer) or statement (scheme operator) per organisation per compliance year, due on or before 31 January of the year after the compliance year. Nothing can be submitted after that date, and there is no Late status (Reg 41(2); R8; memory project-csoc-signing-deadline-decisions.md).
- A submission is signed by an approved or delegated person and names the signer (Reg 41(3)(b), (4)(b); R6, R7; memory project-csoc-signing-deadline-decisions.md for delegated).
- A submission is accepted whether its obligations are met or not met, and acceptance does not change the declared outcome (ITERATION_1_REQUIREMENTS.html Req 16 'compliance or non-compliance'; BR 9).
- Overall obligation Met means every material is Met, and Not met means at least one material is Not met (CLAUDE.md; R1).
- Accepted and Cancelled record who decided and when, and Cancelled always carries a reason (R4, R5; ITERATION_1_REQUIREMENTS.html BR 6; app/lib/state/certificates.js).
- Only Pending can be accepted, and only Pending or Accepted can be cancelled. Choosing No on the accept confirmation changes nothing (canAccept/canCancel in app/routes/v3/main-coc.js and app/routes/v4/certificates-of-compliance.js).
- A re-submission only ever follows a cancellation in the same year, made before 31 January (R9; ITERATION_1_REQUIREMENTS.html BR 7).
- A cancelled submission is a historical record outside the status tabs, and before the deadline it leaves the organisation under Not submitted, owing a re-submission. Never-submitted and cancelled are deliberately not split on that tab (CLAUDE-REFERENCE.md; memory project-not-submitted-means-no-final-submission.md).
- Cancelling releases the case from every allocation, so the re-submission is fresh, unassigned work (app/lib/state/certificates.js releaseAllocations).
- The Cancelled tab lists one row per cancellation, each with a re-submission status of Not submitted, Pending, Accepted or Cancelled (R14, R15).
- The Current year component shows only on the current submission (Not submitted, Pending or Accepted), never on a cancelled one (R13).
- Reg 43 applies to schemes only. It has no value until the statement is submitted (No data), it is Not compliant when the recycling obligation is not met, and it is Not compliant for a past year with no statement. A cancelled statement keeps its Reg 43 because it was declared (R10, R11, R12, R16, R17; memory project-reg43-not-applicable-when-not-declared.md).
- A cancellation after 31 January, or no submission by 31 January, means not compliant. Cancelling after 31 January is allowed but rare (memory project-csoc-signing-deadline-decisions.md, answering ITERATION_1_REQUIREMENTS.html BR 8, BR 10).
- A decision with legal effect (accept or cancel) is made by a human regulator (CLAUDE.md; app/docs/shared/guidance/ai-playbook.md).

### Where the prototype differs

- app/data/certificates.json orgId 100167 (HERO UK FOODS LIMITED) has submissionHistory Cancelled, Accepted, Cancelled and a current Pending submission, but no resubmission flag. app/lib/data/certificates.js line 216 (override.resubmission \|\| c.resubmission \|\| false) therefore treats its current submission as an original, although by rule it is a re-submission. The R9 check only tests the opposite direction.
- app/routes/v3/main-coc.js POST /main/advance-deadline (the time machine): the comment says original not-met Pending certificates are 'simulate cancelled and resubmitted', but the code only moves their submissionDate. No Cancelled entry or reason is recorded. The route also moves Not submitted organisations to Pending (system submits for them) and moves Pending met certificates to Accepted with demo reviewers, so the system makes regulator decisions (demo only).
- app/lib/data/certificates.js closeV2Period (line 452) accepts every Pending submission and spins most not-met acceptances to met (spinAcceptedObligations). This conflicts with two rules: acceptance does not change the declared obligation outcome, and a human makes every decision.
- app/views/v3/certificates-of-compliance/exploration/auto-accept/ (app/routes/v3/auto-accept-coc.js) treats every submitted certificate as Accepted automatically, with no Pending tab and only a Cancel action. This conflicts with the rule that a decision with legal effect stays with a human (app/docs/shared/guidance/ai-playbook.md). It is a throwaway exploration.
- app/lib/data/certificates.js synthesizeResubmissionStatus picks a cancelled certificate's re-submission status (pending / accepted / not-submitted) from a hash of orgId. It is not derived from the organisation's actual next submission and never yields Cancelled, though rule R14 allows Cancelled.
- Code still checks a 'Late' submission status in app/routes/v3/main-coc.js, app/routes/v4/certificates-of-compliance.js, app/lib/allocation-workflows.js, app/lib/v4/allocation-workflows.js, app/lib/coc-utils.js and others, and the Reg 43 guard pattern in memory project-reg43-not-applicable-when-not-declared.md does too. That code cannot be reached: the team ruled out a Late status on 1 Oct 2026.
- The cancel and accept handlers in app/routes/v3/main-coc.js and app/routes/v4/certificates-of-compliance.js have no date check, so after 31 January nothing stops an accept, and nothing marks a cancelled organisation as Not compliant (there is no outcome field).
- v4 (app/views/v4/certificates-of-compliance/) has had no Cancelled tab since commit e0a70bf1 ('certificates list tabs by who holds the work'). Cancelled rows sit in the Completed tab mixed with Accepted (app/routes/v4/certificates-of-compliance.js line 1809), which differs from CLAUDE-REFERENCE.md 'Cancelled certificates are historical records that sit outside the status tabs'. The open brief briefs/2026-11-09-v4-csoc-cancelled-submissions.md is restoring it for the admin user.
- app/docs/certificates-of-compliance/archive/COC_PROCESS_MAP.html (archived) models a three-way accept / query / cancel decision. It is out of date: there is no query for CSoC (memory project-coc-reject-cancel.md).
- ITERATION_1_REQUIREMENTS.html lists reject (Req 18-20) and cancel (Req 21-24) as separate actions. The prototype has only cancel, marked 'covered by cancel flow', which follows memory project-coc-reject-cancel.md, so it is not a defect, but the requirements wording differs.

### Open questions

- What should the cancel/reject action be called? The terminology is still to agree with stakeholders (memory project-coc-reject-cancel.md).
- Can a regulator still accept a submission that is pending after 31 January? No rule found. The prototype allows it, so it is marked Assumption.
- Can a producer or scheme replace or withdraw its own Pending or Accepted submission without the regulator cancelling it? No source found. The model assumes not: a producer request goes through the regulator's cancel with the reason Producer requested to cancel.
- What happens to a submission that is still Pending, never decided, long after 31 January? No source sets a time limit for the decision.
- The current year has no stored Not compliant outcome after the deadline (csoc-states.model.json T8: no outcome field). How should it show once 31 January passes?
- Requirement 29 asks for one report row per decision, but the prototype has one row per organisation. Which one the report is for is unresolved (ITERATION_1_REQUIREMENTS.html).
- When to update the public register on accept or cancel is out of scope for the prototype (Req 27).
- The research doc says 'Cancel: no scenario identified' and 'No known cases of cancellation after 31 January' (app/docs/certificates-of-compliance/research/atos_ur_doc.html). How often do the cancellation paths really happen?

### What the check changed

- Merged the duplicate transitions into the two cancel transitions and the accept transition: 'Pending to Cancelled at producer request', 'Accepted to Cancelled after 31 January', 'Pending to Cancelled after 31 January' and 'Pending to Accepted after 31 January'. Each repeated a from/to pair the model already had, and they differ only by reason or date. The diagrams could not draw them as separate arrows, so they broke the rule that every transition is drawn once. The producer-request reason applies to Accepted too, because canCancel allows both. The after-deadline accept keeps its Assumption label inside the action text.
- Added Cancelled to Not compliant and Cancelled (re-submission) to Not compliant, labelled '31 January already passed'. csoc-states.model.json T8 runs from Cancelled, and the earlier flowchart drew Pending to Not compliant and Accepted to Not compliant, which skipped the Cancelled step and matched no transition. The state diagram also had no arrow for a cancel after the deadline.
- Flowchart: moved the after-deadline edges from p2 and p3-branch (Pending, Accepted) to the Cancelled nodes p4 and p6, so every edge is now a modelled transition. The node count is unchanged at 23.
- State diagram: added the two after-deadline arrows from Cancelled and ReCancelled, and qualified the Cancelled and ReCancelled to ReNotSubmitted labels with 'before 31 January'. The labels contain no colons, quotes or brackets.
- Paths 11 and 12: changed the steps to Pending, Cancelled (31 January already passed), Not compliant, and Accepted, Cancelled (31 January already passed), Not compliant, so they follow the corrected transitions. Re-submission loop path endings now read '[repeats or Not compliant after 31 January]'.
- Sources: ITERATION_1_REQUIREMENTS.html BR 8 is unfinished ('and the deadline then passes...') and BR 10 is a question. The Not compliant and after-deadline cancel claims are now credited to the 1 Oct 2026 team decision memory (project-csoc-signing-deadline-decisions.md) that answers them.
- Sources: the statuses list is Req 5, not Req 4 (Req 5 lists pending, not submitted, accepted, cancelled). Removed citations I could not open or check, namely Reg 115(3)(c), Reg 116(i), Sch 14 para 3(d), COC_OVERVIEW step numbers, and case IDs C1-C30. I checked csoc-states.model.json T1-T9 and R1-R19, and the claims rest on those.
- 'Not submitted (re-submission due)' meaning: made it clear that this is where the organisation sits in the lists. The cancelled record keeps reviewStatus Cancelled (memory project-not-submitted-means-no-final-submission.md, buildListPageData), so it is not a new status value.
- Accepted (re-submission): dropped 'becomes the organisation's accepted record'. That current-record rule is written for registration in CLAUDE-REFERENCE.md, not for CSoC.
- Added a rule that choosing No on the accept confirmation changes nothing (POST /main/accept-certificate redirects with no state write). Added an open question on a Pending submission that is never decided after the deadline.
- Prototype differences: noted that advance-deadline also moves Not submitted organisations to Pending (system submits for them). Added that neither the accept nor the cancel handler has a date check. Widened the list of files that still check 'Late' to match a grep.
