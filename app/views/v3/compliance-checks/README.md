# Compliance checks

**Status:** Active exploration.

**Entry points:**
- `/v3/compliance-checks/registration-details--tabs?orgId=212223` — option 1, sub-navigation splitting submission details, compliance checks, payment details and submission history.
- `/v3/compliance-checks/registration-details--task-list?orgId=212223` — option 2, the compliance checklist as a task list.
- `/v3/compliance-checks/registration-check?orgId=212223&task=companies-house-checks` — one check from that list.

**Route files:** `app/routes/v3/registration-details-tabs.js`,
`app/routes/v3/registration-details-tasklist.js` (names kept from before the
move).

## Why it is its own root folder

These pages started inside the registration journey, as an alternative to its
long-scroll details page. They are **future facing** — how compliance checks
might be surfaced in RPD — so they no longer sit inside `cdp-migration/`,
which holds the like-for-like migration of what exists today.

They still read the registration journey's data and hand work back to it:
the same `submissions.json` record and the same `dr3-*` session keys, so a
grant, refuse or case note made here shows on the canonical page and vice
versa. In the route files that split is explicit — `BASE` is this folder,
`JOURNEY` is the registration journey the pages act on.

## Includes

`includes/tabs-*` and `includes/tasklist-*` moved with the pages.
`activity.njk`, `detail-action-buttons.njk` and `payment-details-list.njk`
are **copies** of the registration journey's includes, so this folder can be
demoed and changed on its own. Change one and the other does not follow —
check both if the change should apply to each.

## Old URLs

Both the `/v3/registration/admin-user/…` and
`/v3/cdp-migration/registration/admin-user/…` spellings of these three pages
301 to here, keeping their query string.
