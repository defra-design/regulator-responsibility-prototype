---
created: 2026-03-10T07:57:56.890Z
title: Add PRN obligation tracking and dashboard integration
area: ui
files:
  - app/views/v2/organisation.njk
  - app/routes/v2/
  - app/views/v2/dashboard.njk
---

## Problem

PRN (Packaging Recovery Note) obligations have been added as a sub-navigation point on the organisation page but lack fidelity. Regulators and team leads need visibility into which organisations are meeting their recycling obligations and which need chasing. Currently there is no way to surface PRN status on the dashboard, no timeline-based thresholds, and no task category for PRN follow-up.

## Solution

New milestone covering:

1. **Dashboard integration** — Surface PRN obligation status on the regulator/team lead dashboard so leads can see at a glance which organisations need attention
2. **PRN obligation thresholds** — Create timeline-based RAG (Red/Amber/Green) thresholds that flag organisations needing contact based on their obligation deadlines and evidence submission status
3. **Mock PRN data** — Build realistic PRN data based on the marketplace guidance at gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees (material types, tonnages, recycling evidence requirements)
4. **New task category** — Add a "Chase PRN evidence" task type that gets generated automatically based on the RAG status, appearing in the caseworker task list alongside existing registration/packaging data tasks

Reference: https://www.gov.uk/guidance/extended-producer-responsibility-for-packaging-recycling-obligations-and-waste-disposal-fees
