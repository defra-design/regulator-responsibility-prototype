---
created: "2026-03-09T12:52:09.944Z"
title: Add stakeholder feedback commenting system to prototype
area: ui
files:
  - app/views/ (all version templates)
  - app/routes/ (new feedback routes)
  - app/data/ (comment storage)
---

## Problem

Stakeholders reviewing the prototype have no way to leave contextual feedback on specific pages or design variants. Currently feedback is captured through separate channels (email, Slack, meetings) which loses the connection between the comment and the specific UI being reviewed. This is especially valuable during design exploration when multiple variants exist (e.g., `--tabbed`, `--sidenav` layouts).

## Solution

Add an in-page commenting/feedback overlay that lets stakeholders:
1. Click on an area of a page to anchor a comment
2. Type feedback text and save
3. View all comments left by themselves and others on that page
4. Clear/manage comments when no longer needed

### Key considerations

- **Open-source tool**: Find an existing lightweight annotation/commenting library rather than building from scratch. Candidates to research: Feedback.js, Marker.io (has open-source components), annotator.js, or similar click-to-comment overlays.
- **Data storage**: Comments need to persist across sessions. Options:
  - JSON file on disk (consistent with prototype's existing data patterns)
  - Session-based (would lose data on restart — probably not suitable)
  - LocalStorage (client-side only, no sharing between users)
- **Comment clearing**: Need a route or admin action to clear all comments per page or globally (e.g., after a design round is complete)
- **Page identification**: Comments should be keyed to a specific page path (e.g., `/v2/organisation--tabbed`) so feedback maps to the right variant
- **Non-intrusive**: The commenting UI must not interfere with the prototype's GOV.UK styling or confuse stakeholders into thinking it's part of the service design
- **Multi-user**: Ideally capture who left the comment (could use a simple name prompt or the existing v2 role-select identity)
