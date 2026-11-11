# Status changes by case type

<!-- date: 2026-11-10 -->

<!-- description: Every status a regulator case can be in, every way it changes, and every path from first submission onward, for approved and delegated people, registration, packaging data and certificates and statements of compliance. -->

How the status of each regulator case type changes. For each one: a diagram of every status change, then a tree of every path from first submission, including changes after a decision such as Pending > Queried > Granted > Cancelled. Built from the regulations, domain rules and team decisions. Nothing here is signed off.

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

### How each status changes

| From | To | What happens | Who |
|---|---|---|---|
| Start | Pending | Organisation applies for an approved person or a delegated person (in RPD) | producer or scheme operator (the approved user nominates delegated people) |
| Start | Pending - held back | Delegated person applies on the same request as a pending approved person | system |
| Pending - held back | Pending | Approved person on the request is accepted or rejected, so the delegated person can now be decided | system |
| Start | Nominated - shown as Pending | Nominate a new approved person when nobody holds or is applying for the role | regulator |
| Pending | Accepted | Accept, then confirm yes | regulator |
| Pending | Rejected | Reject, with an optional reason that is emailed to the applicant | regulator |
| Pending | Transferred | Transfer to another environmental regulator, with a reason | regulator |
| Accepted | Removed | Regulator removes the approved person, with or without nominating a replacement | regulator |
| Accepted | Removed | Organisation notifies a change of approved person (not built) | producer or scheme operator |
| Accepted | Removed | Regulator withdraws approval of a delegation (not built) | regulator |
| Accepted | Removed | Approved person revokes the delegation, or the approved user withdraws the delegated user (not built) | producer or scheme operator |
| Accepted | New application - Pending | An already registered organisation changes its people (request type Change). Whether this replaces the accepted person is unknown. | producer or scheme operator |
| Removed | Nominated - shown as Pending | Nominate a replacement as part of the remove journey | regulator |
| Removed | New application - Pending | Organisation applies for a new approved person or delegated person | producer or scheme operator |
| Rejected | Nominated - shown as Pending | Nominate a new approved person after the only approved person was rejected | regulator |
| Rejected | New application - Pending | Organisation applies again for the same or a different person. The rejected application stays Rejected. | producer or scheme operator |
| Nominated - shown as Pending | New application - Pending | Nominee applies and verifies | producer or scheme operator (nominee) |
| New application - Pending | Accepted | Same lifecycle as the first application (accept, confirm yes). Repeats. | regulator |
| New application - Pending | Rejected | Same lifecycle as the first application (reject). Repeats. | regulator |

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

### How each status changes

| From | To | What happens | Who |
|---|---|---|---|
| Start | Not submitted | The registration cycle opens and nothing has been submitted yet | system |
| Start | Pending | Submits the registration application in its window (large producer by 1 October, small by 1 April). A scheme files one large and one small submission | producer or scheme operator |
| Not submitted | Pending | Submits the application, either in its window or late with the additional charge | producer or scheme operator |
| Pending | Queried | Query registration, with a reason | regulator |
| Queried | Queried | Queries again (the Query button stays on a queried submission) | regulator |
| Pending | Granted | Grant registration | regulator |
| Queried | Granted | Grants once the query is resolved | regulator |
| Pending | Refused | Refuse registration, with a reason, then serves notice within 28 days | regulator |
| Queried | Refused | Refuses after the query | regulator |
| Granted | Cancelled | Cancel registration, with a reason. For a producer, the regulator may cancel for a breach of conditions or false information, and must cancel when the producer is no longer obligated or has joined a scheme. For a scheme, it may cancel for a breach or false information, and must cancel when approval is withdrawn. Any Accepted re-submission keeps its Accepted status | regulator |
| Granted | Pending (re-submission) | Re-submits the registration files to report a material change, or for a scheme a membership change. Schemes do this roughly monthly. The original stays Granted | producer or scheme operator |
| Refused | Pending (re-submission) | Makes a further application within 28 days of the refusal notice and pays again | producer or scheme operator |
| Pending (re-submission) | Queried (re-submission) | Query re-submission | regulator |
| Queried (re-submission) | Queried (re-submission) | Queries again | regulator |
| Pending (re-submission) | Accepted | Accept re-submission | regulator |
| Queried (re-submission) | Accepted | Accepts after the query | regulator |
| Pending (re-submission) | Rejected | Reject re-submission, with a reason | regulator |
| Queried (re-submission) | Rejected | Rejects after the query | regulator |
| Accepted | Pending (re-submission) | Sends a further re-submission for the next change. This is a new row that still follows the same original, and the Accepted row stays | producer or scheme operator |
| Rejected | Pending (re-submission) | Re-submits again as a new row on the same original: after a Granted original to report a change, or after a Refused original as a further application | producer or scheme operator |
| Granted | End | The registration expires at the end of the relevant year. Expiry is not a status | system |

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
        Each re-submission is its own row.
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

### How each status changes

| From | To | What happens | Who |
|---|---|---|---|
| Start | Pending (original) | Submits packaging data for a period. Large producer: January to June is filed with registration, due 1 October; July to December is a standalone report, due 1 April. Small producer: the full year, due 1 April. | producer or scheme operator |
| Pending (original) | Queried (original) | Queries the submission with a reason (the reason is required) | regulator |
| Pending (original) | Accepted (original) | Accepts the submission (confirms yes) | regulator |
| Pending (original) | Rejected (original) | Rejects the submission with a reason and says whether a resubmission is required | regulator |
| Queried (original) | Pending (re-submission) | Answers the query by re-submitting | producer or scheme operator |
| Rejected (original) | Pending (re-submission) | Re-submits after the rejection | producer or scheme operator |
| Accepted (original) | Pending (re-submission) | Submits an amended report after finding the accepted data wrong, and pays the resubmission charge (£714 per producer for a direct registrant, £430 per producer through a scheme) | producer or scheme operator |
| Pending (re-submission) | Queried (re-submission) | Queries the re-submission with a reason | regulator |
| Pending (re-submission) | Accepted (re-submission) | Accepts the re-submission | regulator |
| Pending (re-submission) | Rejected (re-submission) | Rejects the re-submission with a reason and says whether a resubmission is required | regulator |
| Queried (re-submission) | Pending (re-submission) | Answers with a further re-submission. Can repeat. | producer or scheme operator |
| Rejected (re-submission) | Pending (re-submission) | Re-submits again. Can repeat. | producer or scheme operator |
| Accepted (re-submission) | Pending (re-submission) | Submits a further amended report and pays the charge. Can repeat. | producer or scheme operator |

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

### How each status changes

| From | To | What happens | Who |
|---|---|---|---|
| Not submitted | Pending | Submits a certificate (direct producer) or statement (scheme operator) signed by an approved or delegated person, on or before 31 January | producer / scheme operator |
| Not submitted | Not compliant (deadline passed, outcome not a status) | 31 January passes with nothing submitted | system |
| Pending | Accepted | Accepts (confirm yes), whether obligations were met or not met. Choosing No leaves it Pending. Accepting after 31 January: Assumption (no rule found, and the accept handlers have no date check) | regulator |
| Pending | Cancelled | Cancels with a reason (reason, check answers, confirm and send email). This covers reject, and it covers a producer's own request (reason Producer requested to cancel). Allowed after 31 January but rare | regulator |
| Accepted | Cancelled | Cancels a certificate or statement it had already accepted, with a reason. Allowed after 31 January but rare | regulator |
| Cancelled | Not submitted (re-submission due) | Before 31 January: the cancellation ends the current submission, the case is released from every allocation, and a re-submission is now due | system |
| Cancelled | Not compliant (deadline passed, outcome not a status) | Cancelled after 31 January, so no re-submission is possible | system |
| Not submitted (re-submission due) | Pending (re-submission) | Re-submits before 31 January | producer / scheme operator |
| Not submitted (re-submission due) | Not compliant (deadline passed, outcome not a status) | 31 January passes after a cancellation with no re-submission | system |
| Pending (re-submission) | Accepted (re-submission) | Accepts the re-submission | regulator |
| Pending (re-submission) | Cancelled (re-submission) | Cancels the re-submission with a reason | regulator |
| Accepted (re-submission) | Cancelled (re-submission) | Cancels an accepted re-submission with a reason | regulator |
| Cancelled (re-submission) | Not submitted (re-submission due) | Before 31 January another re-submission is due (the loop repeats) | system |
| Cancelled (re-submission) | Not compliant (deadline passed, outcome not a status) | Cancelled after 31 January, so no re-submission is possible | system |
