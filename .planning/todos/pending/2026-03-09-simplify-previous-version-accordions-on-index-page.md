---
created: "2026-03-09T10:20:00.000Z"
title: Simplify previous version accordions on index page
area: ui
files:
  - app/views/index.njk
---

## Problem

Previous version accordions on the index page list every single page for each version (v1, baseline). This creates cognitive load — lots of links that nobody clicks through individually. Previous versions are reference points, not active workspaces.

## Solution

Simplify each previous version accordion section to show:
- Version name and description
- A simple CTA button/link to the version's start page (e.g., "View v1 prototype")
- Remove the full page listing

Keep it lightweight — one accordion section per version, one action per section. Users who need the full page reference can use the sitemap (see todo: create sitemap page).
