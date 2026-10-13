# CDP migration: allocation (Option 2.1)

Option 2, the agreed CDP design in `../cdp-migration/`, with allocation added.
Option 2 is the source of truth for every word and every list. This folder is a
copy of it, and the only intended differences are what allocation adds.

**Entry points:** `/v3/cdp-migration__allocation/regulator-index?persona=admin-user`
and `?persona=basic-user`. Both are on the Option 2.1 card at
`/?tab=caseworking&section=cdp-migration`.

**Milestone:** `cdp-migration-option-2-1` in `app/data/milestones.json`.

## Who you are

The whole folder runs as one of two people, held in the session. Add
`?persona=admin-user` or `?persona=basic-user` to any page to switch. Without
it, the last choice stands, and the admin user is the default.

| Persona | Person | What they see |
|---------|--------|---------------|
| Admin user | Rachel Adams | Every case. The allocation panel, Team workload, "Assigned to me" and option 2's status tabs, with assign controls |
| Basic user | Sarah Sheridan | Only their own cases, as "To action" and "Completed". They can decide a case only when it is assigned to them |

They are the same two people the registration, packaging data and enrolment
allocation explorations use, from the compliance-schemes team in
`app/data/team-config.json`.

## What allocation adds

| Section | Admin user list | Basic user list | Detail page |
|---------|-----------------|-----------------|-------------|
| Registration | "Assigned to me", then Pending, Queried, Granted, Refused, Cancelled | To action (Pending, Queried), Completed | Grant, Query, Refuse only for the admin user or the assigned basic user |
| Packaging data | "Assigned to me", then Pending, Accepted, Rejected | To action (Pending), Completed | Accept, Reject gated the same way |
| Approved and delegated people | "Assigned to me", then Pending, Accepted, Rejected | To action (Pending), Completed | Accept, Reject gated the same way |
| Organisation details | As packaging data. Renders empty, as in option 2: there is no dataset | As packaging data | Gated the same way |

On the admin user's list: the allocation panel (To assign, Assigned, the
Assign button and Team workload) sits under the sub-navigation, followed by an
"All submissions" heading. Each status tab gains a checkbox column, an
"Assigned to" column and the Assign, Assign to me and Unassign buttons.
"Assigned to me" carries a Status column and Unassign. Registration's
Cancelled tab is a record of cancellations, so it has no allocation controls.
The whole-lane Download report (CSV) is the admin user's only.

Everything else on each page is option 2's: the standing Power BI paragraph,
the search, the sub-navigation lanes, the columns, the sort and the Cancelled
tab.

Not carried across from the allocation explorations: the activity timeline
and case notes on detail pages, and the Compare data button.

## Certificates and statements of compliance

Option 2's certificates list is main's list, and main with allocation already
exists as the CSoC allocation journey. So 2.1 runs its own instance of that
journey's code, `createCsocAllocation()` in `app/routes/v3/allocation.js`,
under this folder's URLs and with its own session keys (`a21-csoc-*`). It
renders the same templates and shared components. Only the admin user and
basic user journeys and bulk distribute are registered.

| Persona | List |
|---------|------|
| Admin user | `/v3/cdp-migration__allocation/certificates-of-compliance/admin-user/certificates` |
| Basic user | `/v3/cdp-migration__allocation/certificates-of-compliance/basic-user/certificates` |

The pages in `certificates-of-compliance/` here are thin wrappers that extend
or include the CSoC allocation journey's pages. The list pages carry option
2's "Back to home" link to this folder's regulator index; the detail pages
link back to 2.1's lists. These pages carry the persona in their path, so the
path sets 2.1's persona. The CSoC report download, the cancelled-submission
snapshot and the cancellation email still open main's pages, as they do from
the CSoC allocation journey.

## Manage your account and Manage organisation

Copied from option 2 unchanged. Neither is a work queue, so neither is
allocated.

## Where the code is

| What | Where |
|------|-------|
| Routes | `app/routes/v3/cdp-migration-allocation.js`, a copy of option 2's `cdp-migration.js` with allocation wired in |
| Certificates | `createCsocAllocation()` in `app/routes/v3/allocation.js`, the CSoC allocation journey's own code, run as a second instance |
| Allocation, once for every other section | `app/lib/cdp-allocation-layer.js`: persona switch, seeded allocations, panel figures, own-work tabs, and the assign, assign to me, unassign, assign by count and distribute routes |
| What allocation adds to a table | `includes/allocation-cells.njk`: the checkbox, Assigned to and Status cells, and the buttons |
| Panel and messages | `includes/allocation-panel.njk` and `includes/allocation-messages.njk`, wrapping the shared allocation panel and banners in `app/views/v3/includes/allocation/` |
| Assign, assign by count, distribute screens | The shared ones in `app/views/v3/includes/allocation/` |

Session keys are `a21*-`, so a decision or an assignment here never moves a row
in option 2 or in the allocation explorations.

## Keeping in step with option 2

When option 2 changes, port the change here by hand. Copy the page, then:

```
perl -pi -e 's#cdp-migration/#cdp-migration__allocation/#g; s/\bo2(r|a|p|od|acc|org)-/a21\1-/g' <files>
```

Then put back the allocation pieces on any list or detail page you replaced:
the `allocation-messages`, `allocation-panel` and form on the list page, the
`alloc.*` calls in the tabs include, and the `allocation.canDecide` guard on the
detail page.
