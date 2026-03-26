# Commenting overlay for GOV.UK Prototype Kit

Drop-in spatial commenting for any GOV.UK Prototype Kit v13+ project. Stakeholders click anywhere on a page to leave pinned comments.

## Setup (5 minutes)

### 1. Copy files

Copy these into your prototype:

```
commenting-overlay/comments-overlay.njk  →  app/views/includes/comments-overlay.njk
commenting-overlay/comments-route.js     →  app/routes/comments.js
```

Create an empty comments data file:

```
echo '{}' > app/data/comments.json
```

### 2. Register the route

In `app/routes.js`, add this line near your other `require` statements:

```javascript
require("./routes/comments");
```

### 3. Add to your layouts

In each layout file (e.g. `app/views/layouts/main.njk`, version layouts), add:

```nunjucks
{% block bodyEnd %}
  {{ super() }}
  {% include "includes/comments-overlay.njk" %}
{% endblock %}
```

### Done

Run `npm run dev` and you'll see a "Comments" button in the bottom-right corner of every page.

## How it works

- Click **Comments** to enter commenting mode
- Click anywhere on the page to place a pin and type a comment
- Click a pin to view or delete the comment
- Click **Exit comments** to return to normal browsing
- Press **Escape** to close panels or exit commenting mode

Comments are stored in `app/data/comments.json`, keyed by page path. Your name is remembered in the browser via localStorage.

## Files

| File | What it does |
|---|---|
| `comments-overlay.njk` | Self-contained template with inline CSS and JS |
| `comments-route.js` | Express API endpoints (GET/POST/DELETE) |
| `comments.json` | Data storage (create as `{}`) |

## Notes

- No external dependencies — just the Prototype Kit
- Comments persist on disk but Heroku's ephemeral filesystem will reset them on deploy/restart
- No authentication — comments are identified by the name the user types
