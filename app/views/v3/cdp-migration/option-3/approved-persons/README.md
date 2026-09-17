# approved-persons

Part of the `cdp-migration/option-3/` end-to-end journey — see
`app/views/v3/cdp-migration/option-3/README.md`.

**Status:** Active.

**Entry points:**
- `/v3/cdp-migration/option-3/approved-persons/admin-user/applications` — admin list:
  allocation-first overview, search, application-type sub-nav, status tabs with
  multi-select assign.
- `/v3/cdp-migration/option-3/approved-persons/basic-user/applications` — basic user
  "Your tasks": their own caseload split into to-action and completed.
- `/v3/cdp-migration/option-3/approved-persons/admin-user/scenario` — what each role can do.

**Route file:** `app/routes/v3/cdp-approved-persons.js`

## What is in this folder

Almost nothing, and that is the point. The pages are
`app/views/v3/includes/allocation/` — the same components every other v3
allocation journey renders. These four files only name the shared body and set
the journey's own base path.

| Where | What it holds |
|-------|---------------|
| `app/lib/allocation-workflows.js` (`approvedPersons`) | columns, tabs, headings, status vocabulary |
| `app/lib/allocation-journey.js` | the allocation model and every route |
| `app/routes/v3/cdp-approved-persons.js` | the data adapter and this workflow's wording |

## Data

The `persons[]` on each record in `app/data/submissions.json` — the same
population the v1 approved-person list flattens.

**A case is one person's application, not one organisation.** A producer can
have several people waiting on a decision at once, so the list is keyed by the
person's id and the organisation is a column.

Admin user and Basic user records are **not** in this pool: those are account
roles an organisation sets up for itself, not applications a regulator decides.
That leaves the two application types the sub-nav splits — Approved person and
Delegated person.

**Statuses:** Pending, Accepted, Rejected. Only Pending is open to a decision.

## Session keys

All `cdp-ap-*`, isolated from every other allocation feature — including the
earlier enrolment exploration under `caseworking/manage-enrolment/`, which keeps
its own `ap3-*` keys and is untouched.
