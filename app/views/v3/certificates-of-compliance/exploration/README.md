# Exploration — Archived early-stage design variants

**Status:** Archived (superseded by main/ and dashboard/ implementations)

## What was archived (16 Oct 2026)

The early list variants and action pages (tabs, minimal filters, MoJ filters, top filters, task filters, unified status, receipt and decision, certificate details, accept, cancel, add note, contact producer, and the three email pages) are now static HTML snapshots in `app/views/v3/archive/`, served at `/v3/archive/<page>` by the `/archive/:page` route in `app/routes/v3/index.js`. Entry point: `/v3/archive/certificates-of-compliance`.

They are visual references only. The snapshots have no data or session behind them. The live templates, their includes and their routes were removed; `git log` has them.

`app/routes/v3/certificates-of-compliance.js` now only serves `/v3/certificates-of-compliance/main/certificates--task-filters`.

## Still live in this folder

| Folder | Route file |
|--------|-----------|
| `auto-accept/` | `app/routes/v3/auto-accept-coc.js` |
| `notifications/` | `app/routes/v3/notifications.js` |
