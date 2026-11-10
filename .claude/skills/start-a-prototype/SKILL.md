---
name: start-a-prototype
description: >
  For GOV.UK Prototype Kit prototypes only. Set up a new GOV.UK Prototype Kit
  prototype for someone who does not code: check the computer is ready,
  create the kit, ask about the project and its users, add a CLAUDE.md that
  keeps Claude to GOV.UK Design System components and review agents that
  check each change, start it in a preview, save versions so any change can be
  undone, check Figma is connected, and build a first clickable journey from
  a sentence or a Figma frame. Use when the user says "start a prototype",
  "set up a prototype", "new prototype", "create a GOV.UK prototype", "I want
  to make a clickable prototype", or "set up the prototype kit".
---

# Start a prototype

The person using this skill is probably a designer who does not code. Talk
to them in plain English. Do not show them commands unless they ask. Explain
anything that goes wrong in one or two sentences, with what to do next.

Do the steps in order. Each step says what to check before moving on.

## First-time setup

Run these checks before anything else.

1. **Is there a prototype here already?** If the folder Claude is working in
   has a `package.json` that lists `govuk-prototype-kit`, a prototype exists.
   If its `CLAUDE.md` has no "About this prototype" section, ask the
   questions in step 2. Then skip to step 4 and only add what is missing.
2. **Node.js 22 or later.** Run `node --version`. The kit needs Node.js 22
   or later. If Node.js is missing or older, stop and tell the person:
   - download the "LTS" installer (the version recommended for most
     people) from https://nodejs.org and run it
   - on a work laptop, they may need to ask IT to install it
   - when it's installed, close and reopen Claude, then say "start a
     prototype" again

   Do not try to install Node.js yourself. It needs admin rights.
3. **Git.** Run `git --version`. If it's missing, tell them: "I can build
   the prototype, but I cannot save versions, so 'undo that' will not work.
   Install Git from https://git-scm.com to get it." On a Mac, running `git`
   offers to install it. Then carry on, and skip step 6.

## 1. Ask what they're making

Ask two questions in one message:

- What is the service called? For example, "Apply for a fishing licence".
- In a sentence, what should the first journey do?

Make a folder name from the service name, for example
`apply-for-a-fishing-licence`. Keep only the letters a to z, the digits 0 to
9 and single hyphens between words. Drop every other character, and trim
hyphens from the start and end. If that leaves nothing, use `prototype`. If
a folder with that name exists, add `-2`, `-3` and so on until the name is
free. Never put the service name itself in a command.

## 2. Ask about the project

Tell them a few answers help Claude build the right thing, and that they can
skip any question and add it later. The answers are saved in the prototype
and may be shared online, so they shouldn't include anything confidential or
not yet public. Ask in one message:

- Who will use the service, and what do they need to do?
- What problem is the prototype for, and what decision should it help
  your team make?
- What phase is it in, such as discovery, alpha or beta?
- Are there rules to follow, such as a department design system,
  legislation, or wording that can't change?
- Where do the research and requirements live? A link, a file name or a
  short description such as "the team's research folder". Don't paste in
  research notes, quotes or anything about real people.

Keep the answers for step 4. Use their words and don't add to them. Save
links without anything after a `?` or `#`. If an answer includes real
people's names or contact details, research notes, or anything confidential,
leave that part out and tell them why.

## 3. Create the prototype

From the folder Claude is working in, run:

```
npx --yes govuk-prototype-kit@latest create <folder-name>
```

It takes a minute or two. Tell the person it's downloading the GOV.UK
Prototype Kit. It creates a `<folder-name>` folder, installs what it needs,
and saves a first version with git, if git is installed.

If it fails, read the error and explain it. Common causes:

- a block by their work network: ask IT to allow `registry.npmjs.org`
- not enough permission to write to the folder: choose a folder in Documents

Then set the service name. In `<folder-name>/app/config.json`, set
`serviceName` to the name the person gave, exactly as they typed it.

## 4. Add the files that help Claude

Copy these from this skill's `templates/` folder. Never overwrite a file
that already exists.

| From | To | What it does |
|---|---|---|
| `templates/CLAUDE.md` | `<folder-name>/CLAUDE.md` | Rules Claude reads every time: use GOV.UK components, explain in plain English, save versions, made-up data only |
| `templates/launch.json` | `<folder-name>/.claude/launch.json` | Lets the Claude desktop app start and preview the prototype |
| `templates/agents/*.md` | `<folder-name>/.claude/agents/` | Review agents Claude runs after a change: `design-reviewer`, `content-designer`, `front-end-engineer` and `route-checker` |

Then fill in the "About this prototype" section of `<folder-name>/CLAUDE.md`
with the answers from step 2. Replace each placeholder with the answer. For
a question they skipped, leave the placeholder. If `CLAUDE.md` already
exists, add the "About this prototype" section from the template to the end
of it. Add the "Checks" section too, if it's missing. Don't replace the
file.

The desktop app only finds `launch.json` in the folder the session was
opened on. If that's the parent folder, also write
`.claude/launch.json` there, with `"cwd": "<folder-name>"` added to the
configuration, so the preview works in this session. If that file already
exists, add a new configuration named after the folder. Don't replace it.

## 5. Start it and show it

- **Claude desktop app:** start the `prototype` server from `launch.json`
  and open it in the Browser pane.
- **Terminal:** run `npm run dev` in `<folder-name>` in the background.

Wait until the kit says "The Prototype Kit is now running at", then give
the person the address, usually http://localhost:3000. If that address is
taken, the desktop app uses another one. Give them only the address. In a
terminal, set `PORT` to a free port.

Check the home page loads and shows the service name before moving on.

## 6. Save a version

In a prototype that already existed, run `git status` first. Save only the
files you added: `git add CLAUDE.md .claude/launch.json` and each agent
file you added, such as `.claude/agents/design-reviewer.md`. If other changes
are waiting, they may be someone else's work, so ask before saving them.

In a new prototype, save the setup as a version in `<folder-name>`:

```
git add -A
git commit -m "Add Claude setup"
```

If git says it doesn't know who you are, set a name for this prototype
only: `git config user.name "Prototype"` and
`git config user.email "prototype@example.com"`. Never ask the person for
their name or email.

Tell them: "I'll save a version after every change that works. If you don't
like a change, say 'undo that' and I'll go back to the last version."

## 7. Check Figma is connected

This step is optional. Ask if they'll be working from Figma designs. If not,
skip it.

If Figma tools are available (for example `whoami` from the Figma MCP
server), call it and say Figma is connected. Do not repeat back their email
address.

If not, explain how to connect it, then carry on without it:

- **Claude desktop app:** select Customize in the sidebar, then
  Connectors. On claude.ai, select Settings, then Connectors. Find Figma and
  select Connect. Sign in to Figma in the browser and select
  Allow.
- **Terminal, and only if they use one:** give them this command:
  `claude mcp add --scope user --transport http figma https://mcp.figma.com/mcp`,
  then type `/mcp`, choose figma and sign in.

They need a Figma Dev or Full seat for regular use. Other seats get a small
number of requests each month. If Figma says no, a missing Dev or Full seat
is the likely cause.
Their Figma admin can change it.

## 8. Build the first journey

Build what the person described in step 1, from their sentence or a Figma
frame link. Follow `<folder-name>/CLAUDE.md`. Keep the first journey to
3 pages or fewer, then ask what to add.

- Put pages in `app/views/`, as `.html` files that extend
  `layouts/main.html`.
- Link the first page from `app/views/index.html`.
- Use GOV.UK Frontend macros, such as `govukInput`, `govukRadios` and
  `govukButton`. They work in the kit without an import.
- For questions, use a form with `method="post"` and `action` set to the
  next page. The prototype remembers each answer under the field's `name`, so a later
  page can show it with `{{ data['field-name'] }}`.
- Use the wording the person gave you. Where they didn't give any, use
  bracketed placeholders such as `[Heading]` or `[Hint]`, and tell them
  which ones to fill in.
- From a Figma link: use the Figma design as a guide to which GOV.UK
  components and layout to use. Build the page with GOV.UK macros. Never
  copy React, Tailwind or raw HTML from Figma. If a Figma component has no
  GOV.UK match, ask what to use.
- If a Figma frame shows what look like real names, emails or reference
  numbers, use made-up ones instead and say so.

Open each page in the preview to check it works, and click through the
journey. Run the review agents as the "Checks" section of `CLAUDE.md` says.
Then save a version.

## 9. Show them how to carry on

Finish with a short message:

- the link to the first page of their journey
- things they can say next: "add a page that asks for…", "change the
  heading on…", "if they answer no, go to…", "undo that", "start the
  prototype"
- next time, open the `<folder-name>` folder in Claude, so Claude follows
  the same rules
- to add or change what Claude knows about the project, say "update the
  project details"
- never put real people's details, research notes or anything sensitive in
  the prototype
- before sharing it online, read
  https://prototype-kit.service.gov.uk/docs/publishing. The prototype needs a
  password first. Claude can help set it up, but the person sets the
  password themselves on the hosting service. Never ask for it, type it,
  store it or print it.
