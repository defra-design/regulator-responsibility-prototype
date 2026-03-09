---
created: "2026-03-09T09:44:00.000Z"
title: Redesign index page with journey-based navigation and experiment labelling
area: ui
files:
  - app/views/index.njk
  - app/data/journeys.json
  - docs/USER-JOURNEYS.md
---

## Problem

The current index page (`app/views/index.njk`) has a main v2 section that lists every page with Stable/Experimental tabs. This doesn't reflect how the prototype is actually used:

1. **No user context** — Researchers and stakeholders need to enter the prototype as a specific user (caseworker or team lead) with a specific system state (allocated or unallocated work). Currently they have to navigate through the role selector first.

2. **No experiment discovery** — The "Experimental" tab just lists page names with no context about what's being explored or why.

3. **Too much noise** — A full page listing in the "Stable" tab is overwhelming for researchers and stakeholders who just want to get into the prototype.

## Scope

**Only the main v2 section** (the current version block with Stable/Experimental tabs) is being redesigned. The previous version accordions below it remain unchanged — they'll be simplified in a separate piece of work (see todo: simplify previous version accordions).

## Solution

Replace the current version's Stable/Experimental tabs with a curated two-tab layout:

### Tab 1: Entry points (default)
Four "front door" cards, each representing a different user context:

1. **Caseworker — unallocated view** — No work distributed yet, sees unallocated task pool
2. **Team lead — unallocated view** — No work distributed, ready to allocate
3. **Caseworker — allocated view** — Work distributed, sees personal workqueue
4. **Team lead — allocated view** — Work distributed, sees current allocations

Each entry point pre-sets session data (role, team, allocation state) and drops the user straight onto the dashboard. No role selector detour.

### Tab 2: Experiments
Auto-detected experiment files (pages with `--` in filename). Each experiment shows:
- Page name / link
- Description extracted from the comment block at the top of the file (the `Design variant:` / `Exploration rationale:` block)
- Version tag

This is the "what are we exploring" view for stakeholders and researchers.

### What's NOT changing
- Previous version accordions stay as-is (separate todo for simplification)
- Footer links (docs, clear session data) stay
- Phase banner stays

### Implementation
- **`app/data/journeys.json`** — four entry point definitions (label, description, role, team, session keys to pre-set)
- **`docs/USER-JOURNEYS.md`** — human-readable documentation of entry points
- **Custom `app/views/index.njk`** — replace current version block with two tabs (Entry points / Experiments)
- **Route handler** — entry point links hit a route that sets session data and redirects to dashboard
- **Experiment detection** — auto-detect `--` files, parse comment block for description
