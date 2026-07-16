# Change records

One file per piece of work. A record is what a Business Analyst reads at
`/changes/<slug>` to understand what changed and why, without clicking through
the prototype — it does the job a pull request body would, except it is served
by the prototype itself, so it needs no GitHub access to the private repo.

Records are read from disk on every request by `app/utils/find-changes.js`, so
a new one is live as soon as it is saved. No build step, no restart.

## When you need one

For **user-facing design changes**. Not for docs edits, refactors with no
visual change, or data fixes — those still appear on the milestone cards via
their commit description, which is enough.

## Writing one

See `app/data/changes/changes-on-milestone-cards.json` for a real example, and
the "Recording changes" section of `CLAUDE.md` for the full process.

```json
{
  "slug": "unassign-from-admin-search",
  "title": "Admin users can unassign a case from search results",
  "date": "2026-07-16",
  "why": "Markdown. What problem this solves and why it was done this way.",
  "milestones": ["coc-iteration-2"],
  "needs": ["ALLOC-14"],
  "pages": [
    { "label": "Admin user search results", "url": "/v3/.../search" }
  ],
  "beforeAfter": [
    {
      "label": "Search results",
      "before": "changes/unassign-from-admin-search/before--search-results.png",
      "after": "changes/unassign-from-admin-search/after--search-results.png"
    }
  ]
}
```

| Field | Notes |
|---|---|
| `slug` | Must match the filename, and the `Change:` trailer on each commit in the piece of work. That trailer is what groups the commits together. |
| `title` | Plain sentence describing the outcome. Beats a commit subject — this is what shows on the card. |
| `date` | `YYYY-MM-DD`. Used for ordering. |
| `why` | Markdown, rendered through the `markdown` filter. The bit that matters — a BA can read the diff, they cannot read your reasoning. |
| `milestones` | Optional. Leave it out and the milestones are inferred from the folders the commits touched. Set it to override — useful when a shared include change touches three folders but is really about one. `[]` means the change belongs to no card and shows only at `/changes`. |
| `needs` | Optional. User-need IDs from `/docs/caseworking/research/regulator-user-needs`. Omit if the change meets none — don't invent one. |
| `pages` | Deep links to what changed, so a BA can go straight there. |
| `beforeAfter` | Paths relative to `app/assets/images`, produced by `npm run capture-change`. |

Files starting with `_` and anything that is not `.json` are ignored, so this
README is safe here.
