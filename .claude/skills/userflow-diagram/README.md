# Userflow diagram skill for Claude Code

Turns a journey in your GOV.UK Prototype Kit prototype into a userflow
diagram. Each scenario is a row of screenshots, with an arrow from the button
that was clicked to the screen it opens.

This skill is for GOV.UK Prototype Kit prototypes only. It relies on how the
kit serves pages and files, and on its GOV.UK Frontend styles, so it will not
work in other projects.

Each diagram is one HTML page served by your prototype. Every scenario has 2
buttons:

- **Download scenario as PNG**, for slides or Confluence
- **Copy to Mural**, which pastes into a Mural board as editable objects:
  screenshots, text, and arrows that stay attached to the screens when you
  move them, all inside one area
- **Copy to FigJam**, which pastes into a FigJam board as FigJam objects:
  screenshots, editable text, and connectors joined to the screens

## What you need

- Claude Code
- A GOV.UK Prototype Kit prototype
- Playwright in the prototype. From the prototype folder, run:

  ```
  npm install --save-dev playwright
  npx playwright install chromium
  ```

## Install

1. Install the `prototype-diagrams` plugin, which holds this skill and
   sitemap-diagram. Its README has the commands.
2. Start your prototype with `npm run dev`.
3. Start Claude Code from the prototype folder.

The first time you use it, Claude checks your prototype is set up (the
kit, Playwright, the prototype running) and helps you fix anything missing.

## Use it

Ask Claude something like:

- "Map the userflow for applying for a licence, starting at /start"
- "Show the userflow for the happy path and the error path of the payment
  journey"

Claude asks which journey and scenarios to show, writes a flow file, captures
the screens by clicking through your prototype, and builds the diagram. It
then gives you the link.

Diagrams are saved to `app/assets/flows/<name>.html` and served at
`http://localhost:3000/public/flows/<name>.html`. Commit the `.flow.json` and
`.html` files together.

### Record a flow by clicking through it

Ask Claude to "record a userflow starting at /start". A browser window opens
on your prototype with a "Record flow" bar at the bottom of every page:

1. Select **Record flow**.
2. Click through the journey, filling in forms with made-up answers.
3. Select **Stop and save** and give the flow a title.

Claude then captures the screens and builds the diagram. The bar is only in
that window, so nothing is added to your prototype.

Everything you type is saved in the flow file, which you commit, so use
only made-up answers. Passwords, files, card details and one-time codes are
never recorded.

To update a diagram after the prototype changes, ask Claude to "refresh the
<name> userflow". It captures the screens again and rebuilds the diagram only
if a page changed.

## Settings

Everything works without settings. To change where diagrams go, or the name
in the header:

1. Copy `userflow-diagram.config.example.json` into your prototype's root
   folder.
2. Rename it `userflow-diagram.config.json`.
3. Change the settings you need:

| Setting | Default | What it changes |
|---|---|---|
| `baseUrl` | `http://localhost:3000` | Where your prototype runs |
| `out` | `app/assets/flows/{slug}.html` | Where diagrams are saved |
| `url` | `/public/flows/{slug}.html` | The address they're served at |
| `images`, `imagesUrl` | `app/assets/images/docs/{slug}`, `/public/images/docs/{slug}` | Where screenshots are saved, and the address they're served at. Must include `{slug}` and stay inside your prototype. A rebuild deletes the screenshots in that folder the diagram no longer uses |
| `serviceName` | `Userflow diagrams` | The name in the diagram page header |
| `homeHref`, `homeLabel` | `/`, `Prototype` | Where the header, back and footer links go |
| `hostedPrototype` | none | Only if your prototype is hosted online: its address, like `"https://my-prototype.example.com"`. A capture clicks buttons and submits forms, so by default it only runs against a prototype on your computer |
| `mural` | empty | Mural IDs added to each paste, see below |

`out` and `url` can use `{slug}` and `{topic}` from the flow file.

## FigJam

Copy to FigJam writes Figma's own clipboard format, cloning objects from a
real FigJam copy kept in `figjam-client.js`. Nothing to set up: click Copy
to FigJam, then paste into any board you can edit. If a FigJam update
breaks it, `make-figjam-template.js` remakes the template from a fresh
copy: see SKILL.md.

## Mural

Copy to Mural works by writing Mural's own clipboard format. Mural does not
publish this format: it was worked out by copying objects out of Mural and
inspecting the clipboard, and has been tested by pasting into real boards.
If a Mural update breaks it, use `tools/clipboard-inspector.html` to capture
what Mural copies now, and compare it with what `doc-export-client.js` writes.

You don't need to set anything up for Mural: click Copy to Mural, then
paste into any board you can edit.

A copy made in Mural carries 3 IDs: an owner, a board ID and a board link.
Copy to Mural leaves them blank by default, and Mural accepts that. To
fill them in, ask Claude to "connect the userflow skill to my Mural". It
walks you through copying one empty sticky note out of your board with the
clipboard inspector, then adds the `mural` setting. Delete the file the
inspector saves once Claude has read it:

```json
"mural": { "owner": "<your user id>", "muralId": "<board id>", "canvasLink": "<board link>" }
```

Use empty strings, not `null`, for any you leave blank: `null` stops the
paste working. The IDs are built into every diagram page, which you commit
and may host online, so anyone who can see a diagram can read them. Blank
IDs work, so only add them if you're happy with that.

A copy that looks fine can still fail to paste. After changing anything
about the Mural copy, test it by pasting into a real board.

## Files

| File | What it does |
|---|---|
| `SKILL.md` | Instructions Claude follows |
| `capture-flow.js` | Clicks through the prototype and takes the screenshots |
| `build-flow-diagram.js` | Builds the diagram page |
| `refresh-flow.js` | Checks a diagram against the prototype and rebuilds it if a page changed |
| `project.js` | Finds your prototype and reads the settings |
| `doc-export-client.js` | Download as PNG and Copy to Mural, built into each diagram |
| `tools/` | Pages for inspecting and testing Mural's clipboard format |
