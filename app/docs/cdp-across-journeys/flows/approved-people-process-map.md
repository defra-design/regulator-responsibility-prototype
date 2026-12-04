# Approved and delegated people: process map

<!-- date: 2026-12-03 -->

<!-- description: One process map of how approved and delegated person applications are checked and decided in v4: the Companies House check for each company type, auto-approval, the manual review, and the change of approved person process. Who does each step, and what the system does by itself. -->

How an application for an approved or delegated person moves through v4, from the producer's side to the regulator's decision. It covers new applications for each company type, changes of approved person and delegated people. It is drawn from the team's decisions of 3 December 2026 (brief `2026-12-03-approved-people-companies-house-verification`) and the EA enrolment tracker. Nothing here is signed off.

**Volumes:** about 120 new applications a year, and 4 to 5 changes of approved person a day (user, 3 Dec 2026). Most of the work is changes, and every change is reviewed by a person.

## Key

<ul class="govuk-list govuk-list--spaced">
<li><strong class="govuk-tag govuk-tag--purple">Producer</strong> what the organisation or its approved person does</li>
<li><strong class="govuk-tag govuk-tag--light-blue">System</strong> what the service does by itself: a check, a trigger or a status change</li>
<li><strong class="govuk-tag govuk-tag--green">Regulator</strong> a step a regulator has to do</li>
<li><strong class="govuk-tag govuk-tag--grey">Outcome</strong> where an application ends up</li>
</ul>

The three ways in are at the top. Each one ends in one of the two grey boxes: auto approved by the system, or reviewed by a regulator. A diamond is a decision; a dotted line is optional or a loop. Select the diagram to open it full screen.

```mermaid
flowchart TD
  subgraph NEW["New application"]
    direction TB
    P1(["Organisation enrols and names an approved person"]) --> S1{"Company type?"}
    S1 -->|"Companies House company, including LLPs and FC or BR overseas companies"| S2{"Companies House API available?"}
    S2 -->|Yes| S3["System looks up the company. The applicant picks their name from its officers"]
    S3 --> S4{"Company active, and the person is a Director, Company secretary, Partner or Member?"}
    S4 -->|No: company not active| X1["Applicant cannot continue"]
    S2 -->|No, API down| S6["Details entered by hand. Needs review"]
    S1 -->|Sole trader, partnership, overseas with no UK number, mutual society, joint venture| S7["Not on Companies House. Needs review"]
  end

  subgraph CHG["Change of approved person"]
    direction TB
    P2(["Organisation emails the regulator"]) --> R5["Regulator removes the current approved person. Delegated people become basic users"]
    R5 --> R6["Regulator nominates the new approved person"]
    R6 --> P4(["Nominee completes the application"])
    P4 --> S8["Arrives as a Change"]
  end

  subgraph DEL["Delegated person"]
    direction TB
    P3(["Approved person adds a delegated person: an employee or a consultant"]) --> S10["Arrives as a Change"]
    S10 --> S11{"Approved person still pending?"}
    S11 -->|Yes| S12["Held back until the approved person is decided"]
  end

  subgraph AUTO["Auto accepted"]
    direction TB
    S5["Status Auto accepted. Actioned by: Not applicable. No email: the producer's screen says it"] --> O1["Completed tab"]
    O1 -.->|Regulator spots a problem| R7["Regulator removes the approved person and gives a reason"]
    R7 --> S17["Applicant notified. Delegated people become basic users. Status Removed"]
  end

  subgraph REV["Manual review"]
    direction TB
    Q1["Row arrives in the Unassigned tab"] --> R1["Admin user assigns it"]
    R1 --> R2["Assigned regulator checks within 28 days: Companies House website or FAME. Other company types: ask for evidence by email"]
    R2 --> R3{"Accept or reject?"}
    R3 -->|Accept| S9["Status Accepted. Applicant notified"]
    R3 -->|Reject| R4["Choose 1 of 8 reasons, or Other with text"]
    R4 --> S14["Status Rejected. Applicant notified"]
    S14 --> S15{"Accepted approved person left?"}
    S15 -->|No| S16["Delegated people become basic users"]
  end

  S4 -->|Yes| S5
  S6 --> Q1
  S7 --> Q1
  S8 --> Q1
  S11 -->|No| Q1
  S12 -.-> S11

  classDef producer fill:#dbd5e9,stroke:#3d2375,color:#3d2375,stroke-width:2px
  classDef system fill:#d2e2f1,stroke:#0c2d4a,color:#0c2d4a,stroke-width:2px
  classDef regulator fill:#cce2d8,stroke:#005a30,color:#005a30,stroke-width:2px
  classDef outcome fill:#e5e6e7,stroke:#282d30,color:#282d30,stroke-width:2px
  classDef stop fill:#ffffff,stroke:#505a5f,color:#0b0c0c,stroke-dasharray:4 3
  class P1,P2,P3,P4 producer
  class S1,S2,S3,S4,S5,S6,S7,S8,S10,S11,S12,S9,S14,S15,S16,S17,Q1 system
  class R1,R2,R3,R4,R5,R6,R7 regulator
  class O1 outcome
  class X1 stop
  style NEW fill:#ffffff,stroke:#b1b4b6
  style CHG fill:#ffffff,stroke:#b1b4b6
  style DEL fill:#ffffff,stroke:#b1b4b6
  style AUTO fill:#f3f2f1,stroke:#b1b4b6
  style REV fill:#f3f2f1,stroke:#b1b4b6
```

## Application types

The five types of application, and where each one is in the prototype. [Approved people user flows](/docs/cdp-across-journeys/flows/approved-people-user-flows) shows each one as a lane of screens.

| Type | Check | Example in the prototype | Lane |
|---|---|---|---|
| New approved person, Companies House company, verified | Verified via the front end: auto accepted | HAPPY PLANTS LIMITED (900143), in Completed | New approved person verified on Companies House: auto accepted |
| New approved person, Companies House company, not verified | Not verified, needs assessing: details entered by hand | Brightwater Bottling Ltd (900186), in Unassigned | New approved person on Companies House that couldn't be verified |
| New approved person, not on Companies House | Not verified, needs assessing | Fenwick & Dale, a partnership (900182), in Unassigned; 4 more types beside it | New approved person, not on Companies House |
| Change of approved person | Not verified, needs assessing | DISTRIBUTION SUPPLIES LTD (353637), in Unassigned | Change of approved person |
| Delegated person | Not verified, needs assessing. Listed as a Change (user, 4 Dec 2026) | Excel ManufacturingLimited (585960), a consultant, in Unassigned | Delegated person |

## The paths, in short

| Application | Company type and check | What the system does | What the regulator does |
|---|---|---|---|
| New | Companies House company, API up, company active, person is an officer | Auto approves it. Status Auto accepted, no email | Nothing. Can remove it later with a reason |
| New | Companies House company, API down | Sends it for review | Assign, check by hand, accept or reject |
| New | Not on Companies House (sole trader, partnership, overseas company with no UK number, mutual society, joint venture) | Sends it for review | Assign, ask for evidence, accept or reject |
| Change of approved person | Not checked by the system | Lists it as a Change | Remove the old person and nominate the new one first, then assign, check, accept or reject |
| Delegated person | Not checked by the system | Lists it as a Change. Holds it back while the approved person is pending | Assign, check, accept or reject |

## Rules the map relies on

- **Verified at Companies House** means the company is active and the person is a Director, Company secretary, Partner or Member there. It is checked once, at submission, and the date is shown (user, 3 Dec 2026).
- **A "no match" cannot happen.** The producer can only pick a name that is on Companies House (user, 3 Dec 2026).
- **Only verified new applications are auto approved.** Changes, delegated people, other company types and entries made by hand are always reviewed by a person (user, 3 Dec 2026).
- **A new application comes from an organisation that has enrolled but not submitted anything yet.** An organisation with submissions already has an approved person, so its next one is a change (user, 3 Dec 2026).
- **LLPs and overseas companies with an FC or BR number are Companies House companies** (user, 3 Dec 2026).
- **A delegated person can be a consultant.** The live service records whether they are an employee of the organisation (`epr-regulator-service` `_EnrolmentRequestDelegatedUser.cshtml`).
- **One approved person per organisation.** The change process removes the old one before the new one comes in (user, 3 Dec 2026).
- **Only the admin user assigns, and only the person a case is assigned to can accept or reject it** (brief `2026-12-02-action-only-assigned-cases`).
- **Rejecting needs a reason:** one of the EA tracker's 8 fixed reasons, or Other with text (user, 3 Dec 2026; `app/assets/spreadsheets/Grey IT spreadsheets/EA/(Template) Enrolment Tracker.xlsx`, Reference tab).
- **Rejecting the approved person** stops the organisation submitting data, and for a compliance scheme in several nations can lead to the organisation being deleted. The page asks the regulator to tell the other nations first (existing warning, `app/views/v4/manage-organisation/organisation-details.njk`).

## Sources

- Team decisions: brief `briefs/2026-12-03-approved-people-companies-house-verification.md`, 3 December 2026.
- Manual checks on the Companies House website or in FAME, decided within 28 days: [Regulator teams research, Enrolments](/docs/caseworking/reference/CW_REGULATOR_TEAMS).
- Evidence for sole traders, partnerships and overseas companies with the form legal created: EA enrolment tracker, Queries and Decisions Log tab.
- Organisation type values (Companies House Company, Sole Trader): the live service's enrolment request page, `epr-regulator-service` `Views/Applications/EnrolmentRequests.cshtml`, and `app/data/submissions.json`.

## Assumptions and open questions

- **Assumption:** an applicant whose company is not active cannot continue. The user said a company "has to be active to be valid"; what the producer's screen does is not designed yet.
- **Assumption:** when the Companies House API is down, the applicant types the details and the application continues. Only one such case is expected (user, 3 Dec 2026).
- **Open:** the EA tracker sends holding responses and queries by email (for example for joint ventures and unclear legal entities). v4 has no query step for people applications, so these stay outside the service.
- **Open:** in V1 a change of approved person starts by email, outside the service. Whether the producer can start it in the service later is not decided.
