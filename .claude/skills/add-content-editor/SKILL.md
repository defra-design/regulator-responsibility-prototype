---
name: add-content-editor
description: >
  For GOV.UK Prototype Kit prototypes only. Add the content markdown editor to
  a prototype whose words already live in markdown or YAML files: a content
  designer selects words on the page, changes them in a side panel, and the
  change is saved to the file they came from. Checks first that the prototype
  is a content markdown prototype, then does the work of connecting every
  rendered page to the files behind it. Use when the user says "/add-content-editor",
  "add the content editor", "add the content markdown GUI", "edit content on
  the page", "edit the markdown from the browser", or "link the pages to
  their markdown files". Not for moving words out of templates into markdown.
---

# Add the content markdown editor

On the user's own computer, every page gets two links at the bottom:

- **Edit content markdown** outlines every piece of wording that comes from a
  markdown file. Select one to change it in a panel. Saving changes only those
  words in the file.
- **Content markdown** lists every markdown file the page used, its words, and
  the other pages that use the same file.

The editor is off on Heroku, and whenever `NODE_ENV` is set to anything but
`development`. `npm start` turns it off too, unless `NODE_ENV` is `development`. It
is on wherever `npm run dev` runs, so **never add it to a prototype that is hosted
with `npm run dev`**, or shared through a tunnel or Codespaces: anyone who can open
the prototype could change its files. Ask the user how the prototype is hosted
before step 2. If it is hosted that way, stop.

**Connecting the pages is most of the work, and it is your job.** Copying the
files in step 2 adds the two links but connects nothing: the editor cannot work
out from a URL which files a page uses. Every prototype reads its files in its
own way, so you must find that code and change it, in step 3. The skill is not
finished until step 4 shows every page connected. Do not stop after step 2, and
do not leave the connecting to the user.

In these steps, "markdown file" also means a `.yaml` or `.yml` file that holds
words a page shows, even if it holds settings too.

`<skill>` below means the folder this file is in, not a path in the prototype you
are changing<!-- repo-only -->. In `regulator-responsibility-prototype`, v4 already has its own version (`app/lib/words-edit.js`, `app/lib/content-view.js`, `app/lib/page-content.js`), which this one was made from: never install this one over it. The two are separate code, so a fix to one may be needed in the other<!-- /repo-only -->.

## First-time setup

Run these checks from the project root (the folder with `package.json`). The
checks change nothing. If something needs installing, ask first.

1. **It is a GOV.UK Prototype Kit.** `package.json` lists `govuk-prototype-kit`
   in `dependencies`. If not, stop: the editor uses the kit's routes, session and
   styles. The skill is tested on version 14. On an older version, say so and ask
   before going on.
2. **Git is set up.** `git status` works, so the user can undo any change. List
   the files with changes they have not committed, and leave those changes alone.
3. **The prototype is running** on this computer. Load `http://localhost:3000`,
   or the local address the user gives. If nothing answers, ask the user to run
   `npm run dev`. Never use this skill on a live service.
4. **The `yaml` package**, version 2, is in `dependencies`. If not, step 2
   installs it, after asking.
5. **Playwright**, for the checks in step 4, unless you have another browser tool.
   Check with `node -e "require.resolve('playwright')"`. If it fails, ask before
   installing, then run
   `npm install --save-dev playwright@1 && npx playwright install chromium`. Tell
   the user that this downloads a browser.

## 1. Check it is a content markdown prototype

Change nothing until all of these pass.

1. **The pages' words come from `.md`, `.yaml` or `.yml` files.** Find the
   files, then find the code that reads them: search `app/` for `.md`, `yaml`,
   `yml`, `gray-matter`, `marked` and `readFile`. Open one page's template and
   its markdown file, and confirm that the words on the page come from the file.
2. **The files are in a form the editor can read.** Each `.md`
   file is YAML front matter between `---` lines, text below it, or both. Each `.yaml` or `.yml` file is one YAML document.
3. **The prototype reads a changed file again without a restart.** If it keeps
   files in memory and never checks them, a saved change will not show. Tell the
   user, and ask before changing how it reads files.

**If the words are in the templates, stop.** Tell the user the editor has
nothing to edit, because it needs a prototype whose words are in markdown
files. Do not move any words yourself. If only some pages use markdown, name
them, and say the editor will work on those only.

## 2. Add the editor

Before you change anything, save the HTML of every page in a folder outside the
project. Step 4 compares against it.

1. Check that none of these exist: `app/lib/content-editor.js`,
   `app/assets/content-editor/`, `app/views/includes/content-editor/`. If one
   does, stop and ask: the editor may already be there.
2. Copy the files: `cp -R <skill>/files/app .`
3. The editor needs the `yaml` package. If `package.json` does not list it
   in `dependencies`, ask before running `npm install yaml@2`.
4. In `app/routes.js`, straight after `setupRouter()`, before every other route:

   ```js
   require('./lib/content-editor').routes(router)
   ```
5. If the project has a formatter or linter, run it on the copied files.
6. If the project has a script that takes screenshots of its pages, hide the two
   links in them. In Playwright, add
   `style: '.app-content-editor-bar { display: none }'` to `page.screenshot()`.

## 3. Link each page to its markdown files

This is the step that differs in every prototype.

### Find which files each page uses

Trace it in the code. Do not guess from matching names. Start from the URL and
follow it to the file:

1. **URL to template.** Is there a route for it in `app/routes.js` or a file it
   loads, or does the kit serve the template with the same path? One route with
   a parameter, such as `/:page`, can serve many pages.
2. **Template to words.** Where does each piece of wording come from: a function
   the template calls, a value the route passes to `res.render`, or an engine
   that builds the page? Follow its layouts, includes and macros too.
3. **Words to file.** Which function reads the file, how does it build the file's
   path, and does it keep the result in memory?

Write down a table with a row for every page of the service, and keep it for step
4. Leave out pages only the team uses, such as a list of screens or a comparison
tool, and tell the user you did.

| Page | Served by | Code that hands over the words | Markdown files |
|---|---|---|---|

Then list every markdown file in the prototype's content folders. Each one is
in the table, or you can say why not, such as a README or a file nothing uses.

If you cannot tell where a page's words come from, ask the user. Do not link it
to a file that only looks right: a save would change the wrong words.

### Link the words

The editor gives you one function. Call it wherever the prototype hands words to
a page. Use the fewest places that cover every row of the table:

```js
const { link } = require('./content-editor')

link(file, words)                                  // every string in the front matter
link(file, option.label, ['options', 0, 'label'])  // one value, and the keys that lead to it
link(file, html, [])                               // the text below the front matter
```

A `.yaml` or `.yml` file is all front matter, so use the first two only.

`file` is the markdown file's path, from the project root or in full. `link`
returns the same words, with invisible marks when editing is on.

Choose the place by how the prototype reads its files:

- **Templates ask for a words file**, such as `{{ words("apply/start").title }}`.
  Link the whole front matter in that function, on the way out:
  `return link(file, load(name))`.
- **A route passes the words to the page.** Link them in the route:
  `res.render('apply/start', { content: link(file, content) })`.
- **The words are read once, when the prototype starts.** Keep that, and link
  them where each request uses them, not where they are read.
- **An engine builds the page from the markdown file.** Link each piece where
  the engine builds what it gives the template, after it has filled in data and
  turned markdown into HTML:

  ```js
  const md = (words, ...keys) => link(page.file, words, keys)

  heading: md(heading),          // written as "# Heading" below the front matter
  hint: md(hint, 'hint'),
  html: md(html),
  items: options.map((o, i) => ({ text: md(o.label, 'options', i, 'label'), value: o.value }))
  ```

Rules:

- **Link only words the page shows.** Never link a setting, such as `type`, an
  option's `value` or a page name. Never link words that code compares, saves in
  session data or writes to a file. The marks would change them.
- **Link words to the file and key they are written in.** A page can show words
  from another page's file, such as an option's label on a check your answers
  page. A heading can fall back to `title`. Link to where the words came from
  this time.
- **Never link a frozen copy.** If the prototype keeps old versions of pages, a
  save from one would change today's file.
- **Link on every request, even when the words come from a cache.** Never store what `link` returns. A
  page whose words were linked once, when the prototype started, has no link.
- **Link a string, not a Nunjucks safe string.** Mark it safe afterwards.
- **Keep the keys as they are in the file.** If the engine drops or sorts list
  items before it shows them, use the item's place in the file.

## 4. Prove every page is linked

1. Start the prototype and open every page that uses markdown. Check the words
   in shared layouts, headers and footers too. For each one, open
   `/content-markdown/<page path>` and compare its list with the page's row in
   the table from step 3. A file missing from the list is not linked: go back
   and link it. Where a page shows different words for different answers or
   users, open it each way. If a page sends you elsewhere until earlier
   questions are answered, answer them first, or use the prototype's own preview
   address.
2. Turn on **Edit content markdown**. Every piece of wording from a markdown
   file should have a dashed outline. For any that does not, add the missing
   `link`.
3. Read the prototype's log. `Content editor: <file> has no words at "<keys>"`
   means one of two things. Either the keys are wrong, so fix them. Or the words
   are a default in the code, not in the file, so leave them and tell the user.
4. Copy the markdown files you are about to test somewhere safe. Change one
   value, one list item and one piece of text below the front matter in the
   browser. Compare each file with its copy: only those words differ. Then put
   the copies back. Do not retype the old words, because the editor may add
   quote marks the file did not have, and do not use `git checkout`, which loses any change the user had not
   committed.
5. Turn editing off. Check that each page's HTML matches what you saved in step
   2, apart from the two links, and that the prototype's own tests pass.

Then give the user a table of every page, its markdown files, and anything on it
that cannot be edited and why.

## What it does not do

Tell the user about any of these that affect their prototype:

- Pages shown straight after a form is submitted, without a redirect, have no
  editor. Error messages are often shown this way. Change those words in the file.
- While editing is on, selecting outlined words opens the panel, even in a link,
  button or radio label. Select **Close editor** to use the page as normal.
- "Other pages that will change" finds pages whose templates ask for the file by
  name. For an engine, it lists only the pages opened since the prototype
  started, so more pages may change than it shows.
- Words saved as blank are no longer on the page to select. Put them back in the
  file.
- A page shown inside another page, in an iframe, has no editor.
- All the text below the front matter is one piece, edited as markdown.
- A YAML value that other values copy (`&name` and `*name`) cannot be changed
  from the page. A `.yaml` file that holds more than one document cannot either.
- It does not commit or push. Saved words are ordinary changes in git.
- Someone on the same network can open the prototype, as with any kit prototype,
  and if they write the save request by hand could change words in a linked file.
  To stop the change, add `"useBrowserSync": false` to `app/config.json`. Pages
  then do not reload by themselves when a file changes.
- The editor changes only `.md`, `.yaml` and `.yml` files inside the project, saved
  as UTF-8. Text below the front matter over about 25KB can be too long to save.

## Test

`test/smoke.js` runs the whole thing in a brand-new kit: see the top of the file.
