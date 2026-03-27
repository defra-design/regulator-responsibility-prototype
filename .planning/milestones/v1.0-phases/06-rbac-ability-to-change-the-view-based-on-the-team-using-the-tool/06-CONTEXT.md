# Phase 6: RBAC - Ability to Change the View Based on the Team Using the Tool - Context

**Gathered:** 2026-02-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement role-based access control so the dashboard, org view, and task detail pages adapt based on the user's team and role. Three teams (Compliance Schemes, Direct Producers, Enrolment) each with two seniority levels (Caseworker, Team Lead). Caseworkers see a streamlined view of their allocated work within their domain. Team Leads see everything and manage allocation. This phase builds on Phase 5's allocation foundation by adding team/role filtering and a team lead management view.

</domain>

<decisions>
## Implementation Decisions

### Team structure
- Three teams: **Compliance Schemes**, **Direct Producers**, **Enrolment**
- Two roles per team: **Caseworker** and **Team Lead**
- Compliance Schemes team handles registrations and packaging data from compliance scheme organisations only
- Direct Producers team handles registrations and packaging data from direct producer organisations only
- Enrolment team handles approved person applications and changes to organisation user details
- Task type labels stay generic ("Registrations", "Packaging data") — filtering is by org type behind the scenes

### View switching mechanism
- Simple role selector on a landing page before the dashboard — pick team then role
- No quick-switch or header toggle — return to landing page to change role
- User's team and role displayed next to their name in the UI header
- Session-based: selection stored in session data

### Caseworker view
- Dashboard shows only task groups relevant to their team's domain (hide irrelevant groups entirely)
- Org view shows only task types within their domain when viewing an organisation
- Search defaults to own domain only, with a toggle to search across all teams
- When searching across all teams and finding a task outside their domain: can view details and request allocation (team lead approves)
- No visibility into teammates' tasks or workloads

### Team Lead view
- Separate management view (not just the standard dashboard with extras)
- Management view focuses equally on: task allocation AND team workload distribution
- Can see all tasks across all three workstreams
- Can act on tasks themselves (grant/refuse/etc) — they are senior caseworkers
- Allocate tasks to caseworkers within own team directly
- Cross-team allocation via request to the other team's lead
- Notification queue for incoming cross-team allocation requests from other leads
- Team Lead is the highest role — no super admin above

### Design exploration
- Implementation should support creating multiple pages exploring different design concepts for the same feature
- Build for rapid iteration — different layout options, search toggle approaches, management view structures

### Claude's Discretion
- Landing page layout and styling for role selector
- Management view layout and information architecture
- Notification queue design pattern
- How the search domain toggle is presented (filter chip, radio, checkbox, etc.)
- How cross-team allocation requests are submitted and displayed

</decisions>

<specifics>
## Specific Ideas

- "The goal is to ensure the dashboard is streamlined to the person's main work but has flexibility to accept new intake if needed"
- Team leads need to be flexible and may work across workstreams — their view should reflect this cross-cutting capability
- When building, create multiple pages exploring different design concepts so different approaches can be tested in user research

</specifics>

<deferred>
## Deferred Ideas

- Service Manager role (cross-team super admin with override capabilities) — potential future phase if needed
- Caseworker team transparency (seeing teammates' workloads for self-organising) — could revisit based on user research findings

</deferred>

---

*Phase: 06-rbac-ability-to-change-the-view-based-on-the-team-using-the-tool*
*Context gathered: 2026-02-25*
