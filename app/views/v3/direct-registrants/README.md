# Direct registrants

New work to support all tasks related to the direct-registrant team.

Direct registrants are producers who register and manage their own packaging
data in the system, as opposed to compliance scheme members (whose scheme
operator does it all for them).

## Conventions

Follows the same structure as `app/views/v3/caseworking/`:

- Each piece of work lives in its own feature folder with a `README.md`.
- Pages are auto-served as GET at `/v3/direct-registrants/<feature>/<page>`.
- POST handlers and branching logic go in a route file under `app/routes/v3/`,
  registered in `app/routes/v3/index.js`.

## Features

- **`registration/`** — registration allocation and review, mirroring the
  CoC allocation working model (Admin user / Basic user personas, Team
  workload panel, status tabs, reduced MoJ filter). See its README.
