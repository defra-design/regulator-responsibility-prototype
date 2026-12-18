# CDP migration (v4)

v4 is the source of truth for the CDP migration: the regulator index, every
workflow's list and detail pages, and allocation across them. All new CDP
migration and allocation work goes here.

It started as Option 2.1 (Option 2 with allocation), which lived at
`app/views/v3/cdp-migration__allocation/` until 16 Oct 2026. The folder was
flattened as it moved: `/v3/cdp-migration__allocation/x` is now `/v4/x`, and
the old URLs redirect.

v3 stays as it is. It is the source of truth for certificates of compliance
(`v3/certificates-of-compliance/main/`), and Option 2
(`v3/cdp-migration/`) is frozen there as the agreed design v4 was built from.
Changes to Option 2 are no longer ported here, and changes here are not
ported back.

**Entry points:** `/v4/regulator-index?persona=all-users&view=first-release` and
`?persona=basic-user`. The Option 2.1 card at
`/?tab=caseworking&section=cdp-migration` splits them by release (3 Nov
2026): the first release gives everyone the same functionality, as the
`all-users` persona (the admin user's person and rights, 9 Dec 2026); a future iteration
adds the basic user, and its admin user link opens with `?view=future`. `/v4` redirects to the regulator
index.

**Milestone:** `cdp-migration-option-2-1` in `app/data/milestones.json`.

**Reference when building a section:** the regulators' pain points with RPD,
`/docs/cdp-across-journeys/research/rpd-regulators-pain-points` (from the
spreadsheet "Painpoints consolidated - RPD Regulators"), each matched to the
user needs log.

## Release work and explorations (13 Nov 2026)

Everything at the v4 root is release work: the regulator index, every
workflow's list and detail pages, and the first-release feature flags on the
home page's Caseworking in CDP card. Design explorations live apart, under
`app/views/v4/explorations/` (URLs `/v4/explorations/…`), so it is clear what
is ready for release and what is not:

| Exploration | Views | Route |
|-------------|-------|-------|
| Regulator index options A–D (service links, MoJ cards, search and cards, task dashboard) | `explorations/regulator-index/` | Option D's in `app/routes/v4/cdp-migration.js`, as it reads that file's loaders; the others are auto-served |
| Organisation view | `explorations/organisation-view/` | `app/routes/v4/explorations/organisation-view.js` |

Explorations share v4's chrome, data, decisions and allocation, but no
release page links to them. The old paths (`/v4/regulator-index--*`,
`/v4/organisation-view/…`) redirect. Brief:
`briefs/2026-11-13-v4-explorations-folder.md`.

## Stable versions for build (14 Dec 2026)

The home page's Caseworking in CDP card lists stable iterations for each
journey, above the design exploration. Only CSoC has one so far: Iteration 2,
at `/v4/certificates-of-compliance/iteration-2/certificates`. It is the all
users CSoC, mounted a second time by `csocMount(…, 'iteration-2', …, true)` in
`cdp-migration.js` with `stable: true`. It shares the all users session, data,
words and route code, so fixes and wording changes reach it; new features do
not. It leaves out assign to others (those addresses and `producer-certificate`
are not found), Previous years and activity on certificate details (empty
blocks in `iteration-2/certificate-details.njk`), and every home page feature
flag (`res.locals.ignoreFlags`). Its own templates are in
`certificates-of-compliance/iteration-2/`. The details page extends the shared
`certificate-details.njk`, so a new feature added there must sit in a named
block that `iteration-2/certificate-details.njk` empties, or it reaches
Iteration 2. Test: `tests/routes/v4-csoc-iteration-2.test.js`.
Brief: `briefs/2026-12-14-stable-iterations.md`.

**Iteration links (18 Dec 2026).** Approved people's Iteration 1 and 2 have no
folder: each is a link, `/v4/approved-persons/iteration/<1|2>`, that clears this
session's approved people work (the shared application decisions included), sets
the Approved people column of the feature flag grid and opens the regulator
index as all users. Add one as a line in `iterations` in
`app/data/v4-feature-flags.json` and a link in `stableVersions` in
`app/views/index.njk`; a new workflow also needs its own clean start route.

**Application history (18 Dec 2026).** Historical submissions on for approved
people adds a row to the organisation page, linking to
`/v4/manage-organisation/application-history?id=…`: the people who can act for
the organisation now, then every application, newest first. An organisation has
a second approved person application only with that cell on: Morgan & Rees
(900188, rejected then a new one) and Hartley & Shaw (900190, accepted, removed,
then a new one), from `laterApplication` in `app/data/enrolments.json`. Off,
both have one, as before. Brief: `briefs/2026-12-18-iteration-links.md`.

## What v4 owns, and what it shares with v3

v4 runs without any v3 route, template, style or allocation code. Editing
anything in the left column changes v4 only.

| v4's own | Where |
|----------|-------|
| Pages | `app/views/v4/` |
| Layout and chrome includes. `before-content`, `footer` and `changelog-modal` stay at the root of `includes/`, as every version's layout finds them at `version ~ "/includes/…"` | `app/views/layouts/v4.njk`, `app/views/v4/includes/` |
| Chrome words read by the layout and `app/lib` (service name and footer, `defra-internal-frontend` components, personas) | `app/views/v4/includes/chrome/` |
| Search: the hand-built search box's icon button and the search too short error | `app/views/v4/includes/search/` |
| Shared allocation components (panel, messages, activity, assign and distribute screens, Filter by area) | `app/views/v4/includes/allocation/` |
| Certificates and statements of compliance: includes and macros only those pages use, named after the page they serve (`details-…`, `list-…`). The details page (`certificate-details.njk`, both personas) lists its sections as macros; the cancelled submission (`/cancelled-submission`) is the same page in a cancelled state (`cancelledSnapshot`), not a page of its own. Each page has one words file with a group per section; words the same element repeats across pages live once in `includes/common.content.md` | `app/views/v4/certificates-of-compliance/includes/`, `app/views/v4/certificates-of-compliance/macros/` |
| Submission history page, used by registration and packaging data, with its table macro | `app/views/v4/submission-history/` |
| Includes or macros shared by more than one area | `app/views/v4/includes/`, `app/views/v4/macros/` (none yet) |
| Styles | `app/assets/sass/_v4.scss`, scoped to `.v4` |
| Router | `app/routes/v4/index.js` |
| Routes for every section | `app/routes/v4/cdp-migration.js` |
| Certificates and statements of compliance | `app/routes/v4/certificates-of-compliance.js` |
| Allocation logic | `app/lib/v4/` (`allocation-layer`, `allocation-workflows`, `allocation-workload`, `allocation-list-view`) |
| The current service's approved people pages, copied from live for the first CDP release (short-term: delete once the migration is done; `briefs/2026-12-07-approved-people-three-pages.md`) | `app/views/v4/current-service/`, `app/views/layouts/v4-current-service.njk`, `app/routes/v4/current-service.js`, `app/assets/sass/_live-service.scss` (scoped to `.app-live-service`, unbranded in `app/lib/branding.js`) |

**Naming and folders (8 Dec 2026).** So anyone can find a file from its name
(`briefs/2026-12-08-tidy-v4-and-tools-file-names.md`):

- Plain words, not abbreviations: `certificates-of-compliance` or
  `details-…`, never `coc`. Names tied to a URL (`approved-persons`,
  `new-ap-*`) stay until a redirect is agreed.
- A file one area uses lives in that area's `includes/` or `macros/`. A file
  two or more areas use lives in `v4/includes/` or `v4/macros/`. A page two
  areas render gets its own folder, like `submission-history/`.
- Every allocation part lives in `includes/allocation/`.
- A `--suffix` name is only for a variant of a file that exists.
- A words file keeps its template's name: `panel.njk`, `panel.content.md`.
- Every word a v4 page shows lives in a words file, never in a template or
  in `app/routes/v4/` or `app/lib/v4/`. Data values (names, statuses, types,
  periods, nations) stay as data, and so does the CSoC Excel export.
  `tests/lib/v4-words-only.test.js` enforces it; each exception names its
  file and reason (`briefs/2026-12-08-all-v4-words-in-words-files.md`).

Shared with v3 on purpose, so both show the same organisations and the same
decisions:

| Shared | Where | Why |
|--------|-------|-----|
| Data | `app/data/`, `app/lib/data/` | One data set across the prototype |
| Decisions | `app/lib/state/` | A grant, accept or cancel in v4 shows in v3's journeys, and the reverse |
| CSoC helpers | `app/lib/coc-utils.js`, `app/lib/coc-report.js`, `app/utils/date-utils.js` | Obligation and report maths, not design |
| Chrome plumbing | `app/lib/branding.js`, `app/lib/navigation.js`, `app/lib/rbac.js` | Defra header, account menu, team lookup |

The certificate report download (Excel), the cancelled-submission snapshot,
the producer's certificate for a previous year and the cancellation email are
v4's own copies of main's (CSOC-01 and CSOC-02, 18 Nov 2026), under each
persona's journey. Still v3: the footer's
"Advance past deadline" tool, which points at
`/v3/certificates-of-compliance/main/` explicitly.

## Who you are

The whole folder runs as one of two people, held in the session, except where the path sets the persona (CSoC, registration, packaging data and approved people, below). Add
`?persona=admin-user` or `?persona=basic-user` to any page to switch. Without
it, the last choice stands, and all-users (first release) is the default.

| Persona | Person | What they see |
|---------|--------|---------------|
| Admin user | Rachel Adams | Every case. The allocation panel, Team workload, "Assigned to me" and option 2's status tabs, with assign controls |
| Basic user | Sarah Sheridan | Only their own cases, as "To action" and "Completed". A case opened by its address still opens, but only the person it is assigned to can action it (user, 2 Dec 2026; replaces the 21 Oct 2026 decision) |

They are the same two people v3's registration, packaging data and enrolment
allocation explorations use, from the compliance-schemes team in
`app/data/team-config.json`.

The basic users work can go to are v4's own roster of 90,
`app/data/v4-basic-users.json`, one for every section and both certificates
lanes (team-config.json stays as v2 and v3 read it). Its order matters: the
first is the basic user persona, and the seed hands work out in that order.
Bulk assign and Assign to others list the admin user first, then everyone A
to Z by first name, with a search that narrows the people on the page
(`includes/allocation/people-search.njk`). Bulk assign hands the selected
cases out oldest first. Brief: `briefs/2026-11-17-v4-people-picker.md`.

## Each regulator's own nation

Since 21 Oct 2026 every v4 pool holds only the producers in the signed-in
regulator's nation: the Environment Agency works England, and so on. Both
personas are Environment Agency, so every list, count, search and assignment
in registration, packaging data, approved people and certificates leaves out
Scottish, Welsh and Northern Irish producers. The data has no nation field;
`app/lib/v4/regulator-nation.js` works it out from the company number and the
registered address's postcode. Detail pages still open by address.

## What allocation adds

| Section | Admin user list | Basic user list | Detail page |
|---------|-----------------|-----------------|-------------|
| Registration | Unassigned, Assigned to me, Assigned to others (Pending, Queried), Completed (Granted, Refused, Cancelled; Accepted and Rejected re-submissions) | To action (Pending, Queried), Completed | Only the person it is assigned to decides (`canDecide`); anyone else sees a message (`includes/allocation/holder-message.njk`). Grant, Query, Refuse only while Pending or Queried; Cancel only a Granted original with no open re-submission |
| Packaging data | Unassigned, Assigned to me, Assigned to others (Pending, Queried), Completed (Accepted, Rejected; a Queried row a re-submission has answered) | To action (Pending, Queried), Completed | Accept, Query, Reject only while Pending or an unanswered Query |
| Approved and delegated people | Unassigned, Assigned to me, Assigned to others (Pending), Completed (Accepted, Rejected, and auto-approved) | To action (Pending), Completed (own decisions and every auto-approved application) | Accept, Reject (a reason is required); Remove, with a reason for an auto-approved person |

A details page's back link returns to the lane and the tab the row now sits in for the signed-in user (`tabFor` in `app/lib/v4/allocation-layer.js`).

Packaging data's sub-navigation has three lanes since 3 Nov 2026: Direct producers: Large, Direct producers: Small (registration's labels, `PD_LANES` in `app/routes/v4/cdp-migration.js`) and Compliance schemes, one lane because a scheme's packaging data is one submission. The list has no Organisation type column; `?producer-type=direct-producer` opens the Large lane.

Organisation details submissions were removed from v4 on 23 Oct 2026: regulators no longer review them, and the journey had no dataset. The organisation page under Manage organisation keeps its `organisation-details` name and is unrelated.

On the admin user's list: the allocation panel (To assign, Assigned, the
Assign button and Team workload) sits under the sub-navigation, followed by an
"All submissions" heading. Not in the first release (2 Nov 2026), on any
section: the admin user assigns from the list itself. Selecting rows and
pressing Assign goes into bulk assign, with the pool scoped to the
selection, so the admin user says how many of them each basic user gets,
reviews the split and confirms. The panel is the future option, shown with
`?view=future` on an admin list and hidden again with `?view=first-release`;
one view for every section, held in the session until the regulator index
is visited. The Option 2.1 card on the home page has a details per section
linking to both.
The whole-lane Download report (CSV) is the admin user's only, except on
certificates, where the basic user has it too. On every section (certificates
2 Nov 2026, the others 3 Nov 2026) the admin user's tabs follow who holds the
work: Unassigned offers Assign and Assign to me, Assigned to others and
Assigned to me offer Unassign only, and Completed lists every decided case nobody holds,
with whoever decided each row in Actioned by (Assigned to on the other tabs).
A decided case is held by no one, so Completed offers Assign and Assign to me:
whoever cancels a case takes it there first (user, 2 Dec 2026, brief
`briefs/2026-12-02-action-only-assigned-cases.md`). While someone holds a
decided case it moves to Assigned to me or Assigned to others (a basic
user's To action), where it can be unassigned like any other (user, 3 Dec 2026),
and leaves Completed: a submission is in one tab at a time (user, 11 Dec 2026).
On certificates and registration, search and the details page then name who
holds it (user, 11 Dec 2026; replaces the 9 Dec 2026 decision that a decided
case shows no Assigned to row). An accepted certificate's details page has
Assign to me and Unassign, as a pending one does, so it can be found by search
and taken to cancel (user, 14 Dec 2026). So does a granted original
registration while it can be cancelled (no open re-submission); other decided
registrations do not. Registration's Completed follows the same rule (brief
`briefs/2026-12-09-reopen-closed-case.md`, 14 Dec 2026): only such a granted
original, nobody holds, has a checkbox, and an assign posted for any other
decided case changes nothing. A decided registration someone holds stays in
Completed, naming its holder, as on CSoC's all users pages; its details page
offers Unassign, and says so when it can no longer be cancelled. The
allocation layer's `takeable` and `decidedStayInCompleted` options carry this;
packaging data and approved people pass neither, so they keep the rule above.
After a cancel, the submission history keeps the grant it follows.
Packaging data's details page does not: an
accepted submission cannot be cancelled (user, 11 Dec 2026). A basic user's Completed holds only what
they decided. Every tab has a Submission status column. A queried
registration is still work, held by whoever queried it. Registration's
Completed keeps the Re-submission status column the old Refused and
Cancelled tabs had, for both personas. Search shows Assigned to but no
allocation actions, and a basic user's search finds only their own cases.

**Feature flag grid on the home page (16 Dec 2026).** On the Caseworking in
CDP card, a table with a row per feature and a column per workflow (CSoC,
registration, packaging data, approved people). Each tick is its own session
key, `ff-<row>-<workflow>`, `on` or `off`; missing is off, so a fresh session
has every feature off and assign to me only. The rows, and the workflows each
is built on, are in `app/data/v4-feature-flags.json`; `app/lib/v4/feature-flags.js`
reads a cell (`isOn`, and `ffOn(row, workflow)` in templates), saves the form
(`POST /v4/feature-flags`, every cell written) and maps the old URL switches,
which still work and set every workflow their row reaches:
`?a21-previous-submissions=on|off` (history and historical submissions),
`?resubmissions=tree|column` (tree view),
`?a21-area-filter`, `?a21-transfer`, and `?view=future` (assign to others and
Team workload on everywhere; `?view=first-release` changes nothing). A grid key
in the same URL wins. Rows: assign to others (the Assign button, the people
picker, bulk assign and assign by count; off, those addresses go back to the
list), Team workload (the panel), area filter, application or submission
history (`activity.njk`, case notes included; approved people's Application
history too), historical submissions (the Submission history row; its page
still opens by URL), tree view, transfer. The chosen area
`a21-area` is shared by registration and packaging data and forgotten only
when both are off. Copy link builds a home page URL with every cell and the
page width. `a21-page-width` (`wide` puts every v4 page, chrome included, at
1280 pixels through `app-page--wide` in `layouts/v4.njk`; off, 960) stays one
setting for all of v4. CSoC Iteration 2 ignores the grid, and the CSoC
exploration's admin user keeps `?view=future`. Brief:
`briefs/2026-12-15-feature-flag-grid.md`.
Auto accept is a grid row for approved people only (`ff-auto-accept-approved-persons`;
the old switch `?a21-auto-accept=on|off` still works). It is iteration 2's
auto-accept (Confluence v26 BR-13). Off is iteration 1, what
developers build: every new application is decided by a person, the 20 newest
verified applications at organisations with no delegated people
(`pendingWhenAutoAcceptOff` in `app/data/v4-companies-house-checks.json`) wait
in Unassigned, and the other verified ones were accepted by a caseworker. On:
verified applications are Auto accepted, as before. One flag per iteration 2
item, not one iteration switch, in case delivery plans change (user, 16 Dec
2026). Brief: `briefs/2026-12-16-approved-people-auto-accept-flag.md`.

**Each producer's own files (19 Nov 2026).** The Download links on
registration and packaging data details, and on every Submission history row,
give that producer's own file, built on request by
`app/lib/generated-submissions.js`. It also decides which previous years a
producer has: from registration 2024, small producers from 2025 (before, five
made-up years). A record that is not a producer gets the published example
file. Brief: `briefs/2026-11-19-generated-submission-files.md`.

**Submission history page (14 Nov 2026).** With `a21-previous-submissions`
on ("Showing previous submissions on the current submission" in the home
page's feature flags), registration and packaging data details show a
"Submission history" row in Submission details. Its link opens
`/v4/registration/historical-submissions` or
`/v4/packaging-data/historical-submissions` (same `ref`, and `size` for
registration) in a new tab: the organisation summary without its Power BI
row, then the submission's other submissions in `v4/submission-history/macros/history-table`.
The page template is `submission-history/historical-submissions.njk`; each section's summary is
its `includes/organisation-summary.njk`, shared with the details page; the
routes share `registrationCase` and `packagingCase` with the details routes.
The section that sat on the details pages is gone. Brief:
`briefs/2026-11-13-v4-historical-submissions-page.md`.

**Previous submissions in the lists (feature toggle, 11 Nov 2026).** Off by
default. `?resubmissions=tree` switches it on for the session and
`?resubmissions=column` off. On registration and packaging data, every tab
and search, each re-submission shows "Re-submission" under its name and its
previous submissions beneath it on a tree line, newest first, in place of the
Submission type column (and registration Completed's Re-submission status
column). Markup: each list's own `includes/previous-submissions.njk`; chains:
`withPreviousSubmissions` in `app/routes/v4/cdp-migration.js`; rows kept
together through sorting and paging in `application.js`. Brief:
`briefs/2026-11-11-v4-resubmission-tree-rows.md`. Packaging, toggle or not:
a Queried submission answered by a re-submission moves to Completed, still
tagged Queried.
Only the admin user can reach the allocation routes. Registration is
allocated by producer; packaging data January to June follows the
registration, and July to December is assigned on its own (3 Nov 2026). On
certificates, a cancellation leads to a new certificate, allocated from
Unassigned when it arrives. The basic user's certificates
list also keeps main's figures: Recycling obligations and Percentage met for
direct producers, Regulation 43 for schemes. The admin list dropped them on
23 Oct and 2 Nov 2026.

Everything else on each page is option 2's: the standing Power BI paragraph,
the search, the sub-navigation lanes, the columns and the sort.

Not carried across from the allocation explorations: the activity timeline
and case notes on the registration and packaging data pages, and the Compare
data button. Certificate details show the activity timeline, and since 3 Dec
2026 so does the organisation page for approved people ("Application history").

## Certificates and statements of compliance

The certificates lists come from `createCsocAllocation()` in
`app/routes/v4/certificates-of-compliance.js`. It started as a copy of the CSoC
allocation journey's code (`app/routes/v3/allocation.js`), and is now v4's own.
v4 registers only the admin user and basic user journeys and bulk distribute,
under its own session keys (`a21-csoc-*`).

## One allocation for every list (3 Nov 2026)

Allocation is built once and every list uses it, so a change is made in one
place:

| What | Where |
|------|-------|
| The admin user's tabs: order, labels, summary, caption and empty text | `adminTabs()` in `app/lib/v4/allocation-workflows.js` (the basic user's: `ownWorkTabs()`) |
| Who holds what (Unassigned, Assigned to me, Assigned to others) | `byHolder()` in `app/lib/v4/allocation-layer.js` |
| Assign, Assign to me, Unassign, assign by count, bulk assign and their errors | `register()` in `app/lib/v4/allocation-layer.js` |
| Buttons, checkboxes and columns per tab | `app/views/v4/includes/allocation/table-cells.njk` (registration, packaging data, approved people) and `app/views/v4/certificates-of-compliance/includes/list-tabs.njk` and `list-table-cells.njk` (certificates) |

Each section passes only what is its own: its rows, what counts as active
work, its team (certificates' compliance schemes have their own four), its
seed and, on certificates, the activity timeline entry an assign records.
Bulk assign lets the admin user take a share themselves on every list.

| Persona | List |
|---------|------|
| All users (first release) | `/v4/certificates-of-compliance/all-users/certificates` |
| Admin user (exploration) | `/v4/explorations/certificates-of-compliance/admin-user/certificates` |
| Basic user (exploration) | `/v4/explorations/certificates-of-compliance/basic-user/certificates` |

These pages carry the persona in their path, so the path sets v4's persona.
One set of CSoC routes is mounted twice on the same session state: first
release, and the future role split as an exploration. Both render the
templates in `certificates-of-compliance/`; only the basic user's list sits in
`explorations/certificates-of-compliance/basic-user/`. Old `/admin-user/`
addresses redirect to `/all-users/`, old `/basic-user/` ones to the
exploration (briefs/2026-12-09-v4-csoc-all-users.md).

Registration, packaging data and approved people work the same way, at their
own addresses (briefs/2026-12-09-v4-reg-packaging-all-users.md):

| Persona | Lists |
|---------|-------|
| All users (first release) | `/v4/registration/index`, `/v4/packaging-data/index`, `/v4/approved-persons/index` |
| Admin user, basic user (exploration) | `/v4/explorations/{registration,packaging-data,approved-persons}/{admin-user,basic-user}/index` |

The first release addresses, and approved people's details in
`manage-organisation/`, always run as all-users. The exploration has no
routes or templates of its own: `app/lib/v4/exploration-areas.js` serves its
addresses from the first release routes, and rewrites the first release links
in the redirects and HTML it sends back to the same exploration. So a route
says `/v4/registration/…` while the exploration page links to
`/v4/explorations/registration/basic-user/…`. Approved people's details stay
on `manage-organisation/`, as all-users. `?persona=admin-user` or
`?persona=basic-user` on a first release GET redirects to the exploration.

## Approved and delegated people: one link

Since 19 Oct 2026 (design option B in
`/docs/cdp-across-journeys/design-options/manage-people-design-options`) approving,
removing and nominating sit behind one index link, to the applications list.
Its search finds every organisation. The queue and the search open one
organisation page, `manage-organisation/organisation-details`, where pending
applications are accepted or rejected, the approved person removed, and a new
one nominated (`manage-organisation/nominate`) when nobody holds the role.
`approved-persons/application-details` now redirects there. The old
`manage-organisation/index` search still works for the regulator index design
options that use it.

Since 3 Dec 2026 (brief `2026-12-03-approved-people-companies-house-verification`):

- **One row per application**, not per request. An organisation's approved
  person and delegated person are two rows, allocated and decided apart. A
  delegated person still waits while the organisation's approved person is
  pending (`apHeldBack`, across rows).
- **Companies House check.** `app/data/v4-companies-house-checks.json` lists
  the new approved person applications and their check, made once at
  submission: verified (auto-approved: Accepted, no person as the decider,
  shown in Completed), not on Companies House (with the kind of
  organisation), or entered by hand. Any other approved person application is
  a change; changes and delegated people always need review. Only the check
  result is kept apart; everything else is in the central data, and tests
  check the two agree. The list has no Companies House column: an
  auto-approved row's status says Auto accepted, and so does its card. Type
  is New or Change; a delegated person is a Change.
- **Enrolment-only organisations.** A pending new application comes from an
  organisation that has enrolled but not submitted: made up, in
  `organisations.json` (900181 to 900188) with their people in
  `app/data/enrolments.json`. v4 reads them through
  `applications.getApplicants(..., { withEnrolments: true })`; v3 does not.
- **Pending is recent** (user, 4 Dec 2026). Regulators decide within 28
  days, so v4 moves every pending application into the last 28 days, relative
  to today (`getApplicants(..., { recentPending: true })`). Each person keeps
  the same offset, so the list order is stable. The date in the data is kept
  as `originalApplicationDate`, and the 55-row cap is chosen on it. Decided
  applications keep their dates. After assigning to the team, the admin user
  lands back on Unassigned (`afterAssignTab`, approved people only).
- **Decided in the data.** `person.decision` (by, date, time, reason) and
  `person.removal` in `submissions.json` or `enrolments.json` are read as a
  session decision is: card, list, history, and the delegated people become
  basic users. Half the delegated people are consultants (Employee of
  organisation No).
- **Rejecting** needs one of the EA tracker's 8 fixed reasons or Other.
  Application history shows the decision once, with no separate notified row
  (user, 16 Dec 2026). Rejecting or
  removing the approved person makes the organisation's delegated people basic
  users. Removing an auto-approved person asks why.
- **Search** (user, 11 Dec 2026). The list's search works as certificates'
  does, over the applications on this page: part of the name or ID, every tab,
  an error when empty or under 3 characters. It replaces the 7 Dec "no
  search", and does not find other organisations.
- Labels the content designer has not written yet show as placeholders
  (`[Body]`, `[Label]`).

## Manage your account and Manage organisation

Copied from option 2 unchanged. Neither is a work queue, so neither is
allocated.

## Session keys

Allocation keys are `a21*-`, so an assignment here never moves a row in the v3
allocation explorations. Decisions are shared with v3 through `app/lib/state/`.
