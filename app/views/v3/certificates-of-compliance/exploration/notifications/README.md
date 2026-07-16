# Notifications — Bulk email and contacted tags

**Status:** Active (iteration 2 feature)

**Entry point:** `/v3/certificates-of-compliance/exploration/notifications/regulator-index`

**Route file:** `app/routes/v3/notifications.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index.njk` | Landing page for notifications features |
| `certificates--cards-overview.njk` | Overview with doughnut card progress |
| `certificates--cards-submissions.njk` | Submissions table with "Contacted" tag column |
| `certificate-details.njk` | Detail page showing contact history and contacted status |

## Features explored

- Bulk email sending to multiple organisations at once
- "Contacted" tag on submissions table rows showing outreach status
- Contact history on individual certificate detail pages
- Email scenario selection (which template to send)
