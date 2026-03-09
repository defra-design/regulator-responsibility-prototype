---
created: "2026-03-09T10:15:00.000Z"
title: Create sitemap page for technical architects
area: ui
files:
  - app/views/index.njk
---

## Problem

The prototype auto-generates a full page listing on the index page. This is useful for technical architects and developers who need to see every route/template, but it clutters the index page for researchers and stakeholders who don't need it.

With the index page being redesigned to focus on entry points and experiments, the full page listing needs a new home.

## Solution

Create a dedicated sitemap page (e.g., `/sitemap`) that lists all pages in the prototype grouped by version. This gives technical architects a complete reference view without cluttering the main index page.

- Auto-discover all `.njk` files grouped by version
- Show route paths alongside template names
- Could include the existing Prototype Kit auto-discovery logic
- Link to it from the index page footer or a subtle "View all pages" link
