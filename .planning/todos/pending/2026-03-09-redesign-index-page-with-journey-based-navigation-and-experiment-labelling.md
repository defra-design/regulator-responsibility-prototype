---
created: "2026-03-09T09:44:00.000Z"
title: Redesign index page with journey-based navigation and experiment labelling
area: ui
files:
  - app/views/index.njk
  - docs/USER-JOURNEYS.md
---

## Problem

The current index page (`app/views/index.njk`) organises the prototype by version and lists static page links. This doesn't reflect how the prototype is actually used:

1. **No journey context** — Pages are listed individually but users (designers, researchers, stakeholders) want to follow complete user journeys, not click random pages. A journey like "caseworker reviews approved person and approves" spans multiple pages but there's no way to see that flow.

2. **No experiment vs stable distinction** — Design exploration variants (e.g., `--sub-navigation_experiment`, `--tabbed_experiment`) sit alongside stable pages with no visual cue about which are experiments and which are the current working version.

3. **Hard to find work** — As the prototype grows with more variants and versions, the flat page list becomes unwieldy. Researchers and designers need to quickly find "the journey I want to test" or "the experiment I want to compare".

## Solution

Redesign the index page with two tabs:

### Tab 1: Pages
- Current page listing but with visual labels:
  - **Stable** pages (default, no label needed or subtle green tag)
  - **Experiment** pages (tagged with `govukTag` in yellow/orange, e.g., "Experiment")
  - Group by version (v2, v1, baseline) with v2 first

### Tab 2: Journeys
- List complete user journeys as clickable flows, e.g.:
  - "Caseworker reviews and approves a registration" → links to starting page with pre-set session data
  - "Team lead distributes tasks across team" → links to management entry point
  - "Caseworker self-assigns from unallocated pool" → links to dashboard
- Each journey shows:
  - Journey name (heading)
  - Brief description (1 line)
  - Steps as a visual flow (numbered list or breadcrumb-style)
  - Entry point link ("Start this journey")
  - Tags: which version, experiment/stable

### Visual style for journeys
- Consider bordered cards or summary list rows for each journey
- Step indicators (numbered circles or simple ordered list)
- Colour coding: stable journeys vs experimental explorations
- Could reference `docs/USER-JOURNEYS.md` for journey definitions if it exists

### Implementation notes
- Use `govukTabs` for Pages/Journeys split
- Journey data could be defined in a JSON file or inline in the template
- Experiment detection: pages with `--` in the filename are experiments
- Consider auto-discovery of experiment pages via route patterns
