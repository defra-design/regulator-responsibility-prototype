# W&CE Case Management \- Phase 1 \(CSoC Iteration 2\)\(Proposal\)

This document covers the confirmed requirements and proposed solution for [CSoC Iteration 2](https://eaflood.atlassian.net/wiki/spaces/EDIA/pages/6621564384/MOVED+TO+NEW+Case+History+and+Case+Notes) — the minimum viable case creation, assignment, and decision capability for W&CE Regulator Tooling.

**Read the solution overview first.**This document covers CSoC Iteration 2 — the first delivery in the W&CE Case Management programme. For context on the full platform, components, and architecture, read the [W&CE Case Management — Solution Overview](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/6632603904/W+CE+Case+Management+HL+Solution+Overview) first.

**This is the first step toward the full W&CE Case Management platform.**CSoC Iteration 2 is intentionally narrow — one source system, one state machine, manual assignment only. Its purpose is not just to deliver CSoC case management: it is to prove the backbone that every future iteration builds on. Get the source system contract right, the immutability model right, the callback right, and the nation-based routing right — and every subsequent source system onboards by configuration, not by rebuilding the platform.

## Current state

Today, caseworkers interact with source systems directly through the Regulator Frontend. There is no case layer in between — the frontend reads submissions from and patches decisions back to the Waste Obligations API. There is no shared queue, no case assignment, and no consistent audit trail across the programme.


*Current state. Regulator Frontend reads submissions and records decisions directly via Waste Obligations API. Source: *

# CSoC Iteration 2 - CONFIRMED REQUIREMENTS

### create, assign, add notes, accept or cancel. 

*Everything in this section is confirmed scope. Nothing here is conceptual.*

Iteration 2 integrates a single source system: Waste Packaging Obligations (Compliance Statement of Compliance). A CSoC submission is a point-in-time snapshot — it cannot be edited at source. If anything is wrong, the producer must resubmit, which creates a new submission with a new unique identifier.

|  |  |
| --- | --- |
| #### WHAT A CASEWORKER DOES - View a screen showing the CSoC submission details - Add notes against the case - Accept or cancel the submission | #### REQUIREMENTS - A CSoC submission creates a case - Case state machine: `SUBMITTED` → `ACCEPTED` or `CANCELLED` - A case can be assigned to a caseworker by a team leader - Cases are scoped by nation |

**Accept / cancel is the only outcome in It2.**There is no compliance workflow beyond notes and a decision. The load-bearing work in It2 is the backbone: source system contract, immutability, callback, and team lookup from Accounts.

# Proposed solution

In Iteration 2, the **Regulator Frontend** serves as the Case UI — where caseworkers review submissions and record decisions — and the dashboard where team leaders manage assignment. The **Accounts Service** is the source of truth for caseworker identity; the CM Backend calls it to validate assignments. *If the Entra ID migration is delivered before CM goes live, Entra ID replaces the Accounts Service in this role — see open question OQ-3.*

*Source: *

### Sequence diagrams

#### CASE CREATION — SUBMISSION EVENT TO CASE RECORD

A domain event arrives on the SQS queue. CIP treats it as a lean notification — it immediately calls WOA to fetch the full submission, then creates the case in CM Backend. If a case already exists for that source system ID, CIP discards the event.

### Case type configuration — `CaseModuleConfig`

When the CM Backend receives a case creation call, it reads the `caseType` field and looks up the corresponding `CaseModuleConfig` — a configuration entry stored in the database. This config defines the state machine for that case type: the valid states, which are terminal, the permitted transitions, and how outcomes map to the callback payload. The CM Backend enforces all transitions against the config; it rejects any state change that is not permitted.

For CSoC Iteration 2 the config is minimal — no task template, no approval rule. These are extended in the future architecture. In It2, the config is seeded directly into the database — no management UI or API is needed. In future, a lightweight admin API or frontend on top of the CM Backend can be introduced to manage configs at runtime without a deployment.

```
// CaseModuleConfig — CSoC { "caseType":  "CSoC", "displayName":  "CSoC", "states": [ { "id": "SUBMITTED",  "isTerminal": false }, { "id": "ACCEPTED",  "isTerminal": true }, { "id": "CANCELLED", "isTerminal": true } ], "transitions": [ { "from": "SUBMITTED", "action": "accept",  "to": "ACCEPTED"}, { "from": "SUBMITTED", "action": "cancel",  "to": "CANCELLED" } ], "callbackMappings": { "ACCEPTED": { "status": "Accepted", "user": { "id": "{{actor.id}}", "email": "{{actor.email}}", "name": "{{actor.name}}" } }, "CANCELLED": { "status": "Cancelled", "reason": "{{decision.reason}}",  // required when status = Cancelled "user": { "id": "{{actor.id}}", "email": "{{actor.email}}", "name": "{{actor.name}}" } } } }
```


**Callback payload — sourced from the repo.**The Waste Obligations API `PATCH` endpoint requires: `status`, a `user` object (`id`, `email`, `name` — all required), and `reason` which is required when status is `Cancelled`. The CM Backend interpolates actor identity from the audit record at callback time. An optional `notification.parameters` map can also be passed — required and non-empty when cancelling.

**Open question — who owns producer notifications after a regulatory decision?**

The Waste Obligations API's PATCH endpoint currently does two things in one call: it records the regulatory decision, and it triggers a GOV.UK Notify email to the producer. The email content varies by producer type — direct producers and compliance scheme members receive different guidance on what they must now do. To produce the right email, the API requires the caller to supply the variable content as a `notification.parameters` block in the callback payload.

This bundling is the source of the coupling problem: the CM Backend, whose design principle is to be agnostic to source systems, ends up needing to know the Waste Obligations API's email template structure in order to populate it correctly. That is not case management logic — it is communications logic that has leaked into the wrong place.

The contract can change. The question is where producer notifications should live:

- **Waste Obligations API owns it.**The PATCH carries only the decision — `status`, `user`, `reason`. The Waste Obligations API reacts to its own state change and sends the email itself, using data it already holds (producer type, contact details, obligation year). No notification content crosses the boundary. The CM Backend callback stays minimal and fully declarative.
- **Regulatory domain owns it.**A dedicated communications service is built within the regulatory platform. It subscribes to terminal case events from the CM Backend and sends the appropriate [GOV.UK](http://GOV.UK) Notify email based on the case outcome and producer details. The Waste Obligations API receives only the decision record and sends nothing. Notification logic — who gets told what, in what language, through what channel — lives in the regulatory domain where it can cover all future case types consistently.

Both options remove the `notification.parameters` coupling from the CM Backend callback entirely. The choice is an ownership question: is notifying producers of regulatory outcomes a function of the service that holds their data, or a function of the regulatory platform that made the decision?

In future, `CaseModuleConfig` will also define a task template — the compliance task IDs the CM Backend instantiates when a case is created — and an approval rule that gates terminal transitions on task completion. 

#### CASE CREATION PAYLOAD

```
// POST /cases { "sourceSystemId":  "csoc-2024-eng-00123",  // immutable reference to the submission"caseType":  "CSoC",  // determines state machine "callbackUrl":  "https://waste-obligations.api.gov.uk/organisations/{orgId}/compliance-declarations/{submissionId}",  // PATCH — CM Backend calls this on status change "nation":  "ENGLAND",  // scopes the case to a nation "orgId":  "ORG-00456",  // first-class — identifies the organisation "producerType":  "DIRECT_PRODUCER",  // DIRECT_PRODUCER | COMPLIANCE_SCHEME — first-class field "displayData": { "organisationName":  "Acme Packaging Ltd", "recyclingObligations":  "1200.50", "percentageMet":  "87.3", "dateSubmitted":  "2024-11-01T10:32:00Z" } }
```

`displayData`** is display-only.**The CM Backend makes no decisions based on its content. Each case type defines what fields it provides — the schema is an uninterpreted key-value map.


### Caseworker assignment

Cases are scoped by `nation` — a field stored on the case. There is no physical pool per nation and no teams concept in the CM Backend. The dashboard queries cases filtered by nation. Assignment works as follows:

1. Team leader views the dashboard, filtered by their nation — cases in any status are returned.
2. Team leader selects a caseworker. The Regulator Frontend fetches the caseworker list from the Accounts Service, filtered by nation.
3. The CM Backend is notified of the assignment with the caseworker ID. It validates the ID against the Accounts Service before accepting.
4. On successful validation, the CM Backend stores the caseworker ID against the case. The caseworker's dashboard query returns cases assigned to their ID.

The CM Backend does not manage user accounts or caseworker membership — that is owned entirely by the Accounts Service. All allocation in CSoC Iteration 2 is manual.


### Audit trail

#### AUDITED ACTIONS

| Action | Triggered by |
| --- | --- |
| `case-created` | CM Backend on receiving case creation call |
| `assigned` | Team leader assigns a caseworker |
| `note-added` | Caseworker or team leader |
| `state-changed` | Case transitions to ACCEPTED or CANCELLED |

#### DATA STRUCTURES

```
// Embedded in Case.timeline — caseworker UI TimelineEntry { id, action performedById  // snapshottedperformedByName  // snapshotted performedAt details } // Separate auditEvents collection — SNS outbox AuditEvent { eventId, sequence entity, entityId, operation, eventType actor, occurredAt, recordedAt before, after, schemaVersion dispatches  // delivery state per processor }
```

Actor identity is snapshotted at write time — unaffected by later renames or account removal. Both are written atomically with the state change. The timeline entry drives the caseworker UI; the AuditEvent drives the SNS outbox for the datawarehouse.

### Analytics events — ADR requirement

An approved [ADR](https://eaflood.atlassian.net/wiki/spaces/MWR/pages/6514315132/ADR-150+CDP+to+Azure+Ingestion+Pattern+amendment) requires all services in the programme to publish analytics events to a shared SNS topic so that the datawarehouse can consume them for cross-service reporting and oversight. The CM Backend must implement this.

The `AnalyticsEvent` schema published to SNS carries:

```
AnalyticsEvent { eventId, sequence entity, entityId  // e.g. "case", "case_<id>" operation  // created | updated | deleted eventType  // e.g. "case-created", "state-changed" actor occurredAt, recordedAt before, after  // entity snapshot before and after the change schemaVersion  // e.g. "case.v1.0" piiKeyRef  // reference to encryption key if payload contains PII }
```

Every state-changing action writes an `AuditEvent` document to a dedicated collection in the same MongoDB transaction as the case mutation. A background outbox processor queries that collection for undispatched events, publishes each one to SNS as an `AnalyticsEvent`, and marks it dispatched. The schema, outbox mechanics, and dispatch tracking follow the same pattern as the Waste Obligations API implementation of this ADR.

## Data Design

The CM Backend uses MongoDB with four collections: `cases`, `auditEvents`, `caseModuleConfig`, and `auditEventCounters`. The case timeline visible to caseworkers (notes, action history) is embedded inside each Case document. Audit events for SNS dispatch live in a separate collection — this is how the WOA implements the ADR requirement and the CM Backend must follow the same pattern.

**Two audit concerns, two different structures.**The embedded case timeline serves the caseworker UI — it is scoped to one case and read alongside the case. The `auditEvents` collection serves the outbox: a background processor queries it across all cases for events not yet dispatched to SNS, marks them dispatched, and retries on failure. These are different query patterns and cannot share the same storage. Embedding audit entries inside Case documents makes the outbox query — "find all undispatched events across all cases" — impossible to run efficiently.

#### CASE

Top-level case record. One document per case. All top-level fields are indexed; every query includes `nation` as the primary isolation scope.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | ULID | Surrogate primary key. ULID gives lexicographic ordering by creation time. |
| `nation` | string | `ENGLAND \| WALES \| SCOTLAND \| N_IRELAND`. Supplied at intake, stored top-level. Enforced on every query — the primary isolation mechanism scoping cases to the correct regulatory agency. |
| `orgId` | string | Producer organisation ID from the source system. First-class indexed field — enables filtering the case list by organisation and, in future, a cross-case producer view. |
| `caseType` | string | `CSoC` in Iteration 2. Determines which `CaseModuleConfig` the CM Backend loads to resolve state machine, transitions, and callback mapping. |
| `stateId` | string | Current case state. Valid values are defined by the `CaseModuleConfig` for this case type — the CM Backend core only distinguishes terminal from non-terminal. CSoC states: `SUBMITTED \| ACCEPTED \| CANCELLED`. |
| isTerminal | boolean | Written atomically with every state change, populated from CaseModuleConfig.states\[stateId\].isTerminal. Stored as a first-class field so the completed case view can be queried and indexed without the frontend needing to know which state IDs are terminal for a given case type. |
| `version` | int | Optimistic locking counter. Incremented on every write. Prevents concurrent updates from overwriting each other when multiple caseworkers or pods are active. |
| `sourceSystemId` | string | Immutable reference to the submission in the source system. Set at case creation, never updated. Used by the Regulator Frontend to fetch live submission data from the Waste Obligations API at case view time. The CM Backend holds a pointer, not a copy. |
| `callbackUrl` | string | The PATCH endpoint to call when the case reaches a terminal state. Supplied by CIP at case creation and stored unchanged. The CM Backend fires this on conclusion using the payload shape defined in `CaseModuleConfig.callbackMappings`. |
| `producerType` | string | `DIRECT_PRODUCER \| COMPLIANCE_SCHEME`. First-class field supplied by CIP at case creation. Determines the caseworker dashboard display and may determine notification content depending on how the producer notification ownership question is resolved. |
| `assignedToId` | string | Accounts Service user ID of the assigned caseworker. `null` when unallocated. |
| `assignedToName` | string | Display name of the assigned caseworker, snapshotted at assignment time. Unaffected by later renames or account removal in the Accounts Service. |
| `displayData` | object | Opaque key-value map supplied by CIP at case creation. Stored and returned by the CM Backend without interpretation. Carries the fields the caseworker dashboard needs to render the case list without calling back to the source system — organisation name, obligation figures, submission date. Schema is owned by CIP, not the CM Backend. |
| `decision` | object | Structured data captured at the terminal action — for CSoC, the reason provided by the caseworker when cancelling. Shape is defined by the case type module. Used by the CM Backend to populate the `callbackMappings` template at callback time. |
| `timeline` | array | Embedded array of TimelineEntry documents for the caseworker UI — notes and action history. Append-only. See below. |
| `createdAt` | datetime | Timestamp of case creation. |
| `updatedAt` | datetime | Timestamp of last state change. |

#### TimeLineEntry (Embedded IN Case)

Drives the case history view in the Regulator Frontend. Written atomically with the state change that triggered it. Includes both caseworker notes and system actions (assignment, state transitions, decisions). Append-only.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | ULID | Entry identifier. |
| `action` | string | `case-created \| assigned \| note-added \| state-changed`. Determines how the Regulator Frontend renders the entry. |
| `performedById` | string | Accounts Service user ID of the actor, snapshotted at write time. For system-initiated actions (e.g. case created by CIP), a synthetic service identity is used. |
| `performedByName` | string | Display name of the actor, snapshotted at write time. Unaffected by later renames or account removal. |
| `performedAt` | datetime | Timestamp of the action. |
| `details` | object | Action-specific display data. For state transitions: previous and new `stateId`. For notes: note text. For assignment: assignee name. |

#### AuditEvent (Separate Collection)

Separate collection — one document per event, following the same pattern as the Waste Obligations API. Written in the same MongoDB transaction as the Case mutation. A background outbox processor queries this collection for undispatched events, publishes them to SNS, and marks each one dispatched or failed. The `dispatches` field tracks delivery state per named processor — the same event can be consumed by multiple processors (e.g. SNS, a local dev queue) independently.

| Field | Type | Notes |
| --- | --- | --- |
| `eventId` | ULID | Primary key. Also used for deduplication by consumers — SNS delivery is at-least-once. |
| `sequence` | long | Monotonically increasing counter allocated from the `auditEventCounters` collection in the same transaction. The outbox processor sorts by sequence to dispatch events in order. |
| `entity` | string | Entity type — `"case"`. |
| `entityId` | string | Composite identifier: `"case_{id}"`. Matches the WOA convention of `"{entity}_{id}"`. |
| `operation` | string | `insert \| update \| delete`. |
| `eventType` | string | Machine-readable event name: `case-created \| state-changed \| assigned \| note-added`. |
| `actor` | string | User ID of the actor, snapshotted at write time. |
| `occurredAt` | datetime | When the action happened — the legally significant timestamp. |
| `recordedAt` | datetime | When the event was written to the database. |
| `before` | object | Snapshot of the relevant entity state before the change. |
| `after` | object | Snapshot of the relevant entity state after the change. |
| `schemaVersion` | string | e.g. `"case.v1.0"`. Consumers use this to handle schema evolution without breaking. |
| `dispatches` | object | Map of processor name → dispatch state (`status`, `attemptCount`, `nextAttemptAt`). The outbox queries for documents where the processor's key is absent (not yet attempted) or failed and due for retry. |

#### CaseModuleConfig (Separate Collection)

One document per case type. Seeded directly into the database for Iteration 2 — no management API or admin UI required. The CM Backend loads this at runtime to resolve the state machine, permitted transitions, and callback payload mapping for any given case type.

| Field | Type | Notes |
| --- | --- | --- |
| `caseType` | string | Primary key. Matches the `caseType` field on Case. |
| `displayName` | string | Human-readable name shown in the UI. |
| `states` | array | All valid states for this case type. Each entry carries `id` and `isTerminal`. The CM Backend uses `isTerminal` to determine when to fire the callback. |
| `transitions` | array | Permitted state transitions. Each entry carries `from`, `action`, `to`. The CM Backend rejects any state change not present in this list. |
| `callbackMappings` | object | Declarative template mapping each terminal state to the callback payload the source system expects. Field values can reference case data using `{{actor.field}}` and `{{decision.field}}` syntax. The CM Backend interpolates these at callback time. |


### Open questions

| # | Question | Why it matters | Owner | It2 approach |
| --- | --- | --- | --- | --- |
| 1 | Who owns producer notifications after a regulatory decision? | The Waste Obligations API currently sends the producer email as part of the PATCH callback, requiring the caller to supply email template content. This couples the CM Backend to the notification contract. The question is whether notifications stay with the Waste Obligations API (reacting to its own state change, no caller input needed) or move to a dedicated communications service in the regulatory domain. The decision determines whether the `notification.parameters` problem exists at all, and where that coupling lives. | @Usman Shabbir  To be agreed between W&CE Regulator Tooling and Recycling Obligations teams | **Deferred — pragmatic shortcut for It2.** CM Backend supplies `notification.parameters`directly, keyed on `producerType` (already a first-class case field). This adds a conditional mapper but unblocks delivery without a data model change. The ownership question is resolved and the mapper replaced immediately post-It2. |
| 2 | What happens to existing cases delivered by Iteration 1? | Iteration 1 cases were managed directly in source systems with no CM Backend. When CSoC Iteration 2 goes live, a decision is needed on whether existing cases are migrated into the CM system, closed off in the source system, or handled in parallel. | Regulator Tooling Product Owners | ***Resolved — one-off bulk load at go-live.** All existing CSoC submissions (open and decided) are seeded into CM Backend via a throwaway bulk load script before the* *system opens to caseworkers. The script lives in CIP, reusing its existing WOA API and CM Backend clients. Two optional fields are needed on the CM Backend case  creation endpoint: initialState (overrides the normal SUBMITTED start for already-decided cases) and createdAt (preserves the original submission timestamp for queue ordering). The script is deleted after the first successful run in production.* |
| 3 | Does the Entra ID migration land before CM goes live? | CM Backend currently depends on the Accounts Service as the source of truth for caseworker identity — to validate assignments and resolve nation membership. If the programme migrates to Entra ID before CM is delivered, the integration point changes: CM would need to resolve identity against Entra ID (or a thin wrapper over it) rather than the Accounts Service. The data contract for user lookups, nation membership, and team membership may differ. |  | **Open** |
