# certificates-of-compliance

Part of the `cdp-migration/option-3/` end-to-end journey — see
`app/views/v3/cdp-migration/option-3/README.md`.

**Status:** Active.

**Entry points:**
- `/v3/cdp-migration/option-3/certificates-of-compliance/admin-user/certificates`
- `/v3/cdp-migration/option-3/certificates-of-compliance/basic-user/certificates`
- `/v3/cdp-migration/option-3/certificates-of-compliance/admin-user/scenario`

**Route file:** `app/routes/v3/cdp-certificates.js`

## What is in this folder

Almost nothing, and that is the point. The pages are
`app/views/v3/includes/allocation/` — the same components the registration,
packaging data and approved persons journeys render. These six files only name
the shared body and set the journey's own base path.

This workflow **shares the certificates column builders outright** with the
standalone journey (`columnsFor` / `searchColumnsFor` in
`app/lib/allocation-workflows.js`), so the two certificate lists cannot show
different things.

## How this differs from `certificates-of-compliance/allocation/`

Same records, same columns, same allocation model. This one exists so the
cdp-migration walkthrough has certificates in it and behaves like every other
workflow in that journey.

What it does **not** carry, because those pages are built around the standalone
journey and are linked to rather than copied:

- the cancellation email previews and the cancel check step
- the per-tab CSV export
- the DP report — the regulator index links straight to it at
  `/v3/certificates-of-compliance/allocation/admin-user/dp-report`
- the self-organising and pre-assigned persona explorations

## Data

`app/data/certificates.json`, with obligation figures from
`app/lib/coc-utils.js` — the same helpers the standalone journey uses.

**Statuses** are the CSoC vocabulary, kept distinct from the registration one:
Pending, Accepted, Cancelled, Not submitted. Only **Pending** is open to a
decision. A **cancelled** certificate is a historical record that sits outside
the status tabs and leaves a re-submission in the pot, so it has no tab of its
own — it shows on the basic user's completed list.

A certificate that was never submitted still counts as the basic user's
outstanding work (it has to be chased), but the headline "To assign" figure and
bulk assign cover the pending queue only: chasing a missing certificate is a
different job from reviewing one.

## Session keys

All `cdp-coc-*`, isolated from the standalone certificates journey's `m3-*`
keys, so accepting here does not change what that journey shows.
