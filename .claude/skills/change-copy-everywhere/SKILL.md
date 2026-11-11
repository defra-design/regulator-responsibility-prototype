---
name: change-copy-everywhere
description: >
  For GOV.UK Prototype Kit prototypes only. Change a piece of wording, or
  mirror a feature's copy, everywhere it should change and nowhere else. It
  finds every copy of the old wording and asks the user how far the change
  reaches: just this folder, this version, or everywhere. It sorts each copy
  into stale or deliberately different, and changes only the agreed copies.
  Then it proves nothing in that area was missed, and opens every page that
  shows the change. It always asks what to change, how wide, and which
  copies before it edits anything. Use when the user asks to "rename",
  "reword", "change the wording", "change this heading / label / column /
  button", "mirror this to", "port this copy", "apply across folders", "make
  these match", or reports wording that differs between pages.
---

# Change copy everywhere

Copy is duplicated across a prototype: the same heading in several journeys,
the same column in several tables, the same label in each version. A change
made in one place silently misses the others, and the prototype ends up
contradicting itself. The opposite mistake is just as bad: "fixing" a copy
that was deliberately different.

This skill makes a wording change complete **inside an agreed area**, and
leaves everything outside it alone. The area is called the **radius**. It is
always the user's decision, and it is a hard ring-fence.
<!-- repo-only -->
Real examples it exists for: "Regulation 43 requirements" → "Regulation 43"
missed three files for two months; "Obligation status" → "Recycling
obligations" reached `main/` but not the allocation pages.
<!-- /repo-only -->

## Three questions before any edit

Always ask all three, in order, and get an answer to each, before changing
any file. This holds for a one-word change, and when the user named a single
file.

1. **What changes** — the old wording, the new wording, and where the change
   starts (step 1).
2. **How wide** — the radius: which folders the change reaches (step 4).
3. **Which copies** — every copy inside the radius, where it is and which
   pages show it, and for each one whether it will change or stay (step 5).

Use `AskUserQuestion` for questions 2 and 3. An answer to one question is
not an answer to the next: agreeing the radius is not agreeing the list of
copies. If the user says "just do it", still show the list of copies in
question 3 and get a yes to it.

`<skill>` below means this skill's folder<!-- repo-only --> — `.claude/skills/change-copy-everywhere` in this repo<!-- /repo-only -->.

## First-time setup: connect the skill to the project

Run these checks at the start of every use, from the project root (the
folder with `package.json`).

1. **It is a GOV.UK Prototype Kit.** `package.json` lists
   `govuk-prototype-kit` in `dependencies`, and there is an `app/views/`
   folder. If not, stop: this skill reads the kit's views and works out page
   addresses the way the kit serves them.
2. **Git is set up.** `git log` works in the project. Without it, step 3
   cannot tell which wording is newest; say so and carry on.
3. **The prototype is running** for step 8 only. Only open pages on the
   user's own prototype on this computer, never a live service, and never
   submit a form to set up a page's state. Load `http://localhost:3000`
   (or the local address the user gives, passed as `PROTOTYPE_URL`). If
   nothing answers, ask the user to run `npm run dev`.

`find-copy.js` only reads project files. The only files this skill changes are the
ones the user agrees to in step 5.

## 1. Pin down the change

This is question 1. Confirm all three with the user before searching, even
when the request seems clear. Restate them back in one line, for example:
"Change "[old wording]" to "[new wording]", starting from
`[starting file]`?", and wait for a yes.

- **The old wording**, exactly as it appears. Use the shortest string that
  identifies it ("Your details", not the whole heading tag).
- **The new wording**, exactly. If the user hasn't given it, ask. Never
  invent copy. If they ask you to rewrite it, run `content-designer` (GOV.UK
  style guide), show its suggestion, and use only the wording they confirm.
- **Where the change starts**: the file or page the user is looking at.

If the user asked to mirror a feature from one folder to another, the source
folder is where the change starts. Carry every piece of copy in it across
verbatim, character for character. Never retype it from memory. Mirroring
still goes through questions 2 and 3: every line that would change is in the
table, and needs the user's yes.
<!-- repo-only -->
Here `main/` is the canonical source for CoC work: mirror from it.
<!-- /repo-only -->

## 2. Find every copy

```bash
node <skill>/find-copy.js "<old wording>" --from <starting file> --new "<new wording>"
```

Leave out anything that must never change with `--exclude <path>`
(repeatable), such as a finished version kept as a record.
<!-- repo-only -->
Here, always exclude the completed versions and the change log, which are
historical records:
`--exclude app/views/v0 --exclude app/views/v1 --exclude app/views/v2 --exclude app/data/changes --exclude app/data/changelog.json`.
Only include v0–v2 if the user chooses "everywhere, including finished
versions" in step 4.
<!-- /repo-only -->

The output groups matches into **rings**: the starting folder, each folder
above it, then matches outside the views. Outside means code (download and
CSV headings), data and documents. Each view match lists the pages that show
it, including pages that only show it through an include. Template comments
are marked "(comment)".

It also lists matches that differ only in capitals. These are often the same
copy, written as a heading in one place and mid-sentence in another.

## 3. Work out which wording is current

`find-copy.js` prints the last commits that added or removed each wording
(`git log -S`). **The newest deliberate change wins**, not the most common
spelling. If the old wording was itself replaced recently somewhere else,
say so: the user may be about to undo a decision.

## 4. Agree the radius — the ring-fence

This is question 2. Ask with `AskUserQuestion`, using the real counts from
step 2. One option per ring, smallest first, each naming the folder and how
many matches it holds, for example:

- **Just `apply-for-a-licence/your-details/`** — 1 match
- **All of `apply-for-a-licence/`** — 5 matches
- **All of `version-2/`** — 22 matches
- **All of `app/views/`** — 37 matches
<!-- repo-only -->
Here, for example: just `allocation/admin-user/`, all of `allocation/`, all
of `certificates-of-compliance/`, all of `v3/`.
<!-- /repo-only -->

Leave out rings that add no matches. Then ask, as a separate multi-select
question, whether anything **outside the views** is in scope: code (download
and CSV headings), data, documents. Default to none of them. Data can drive
logic (a status label compared in a route), so changing it needs a check of
everything that reads it.

The answer is a hard boundary for the rest of the task:

- Never change a match outside the radius, even one that looks stale.
  List it in the final report under **Outside the radius, not changed**, so
  the user can widen the radius later.
- If the user widens or narrows it later, re-run step 2 and ask again.
- State the radius in every later message, so it stays visible.

## 5. Sort each match inside the radius

Put every match inside the radius into one of these, with `file:line`:

| Sort | Means | Action |
|---|---|---|
| **Stale** | the same copy, missed by an earlier change | change it |
| **Deliberate** | a real design difference, or a different meaning that happens to share the words | leave it, and record why |
| **Shared include** | the same block of copy duplicated in several files | change it now, and suggest extracting a shared include so it cannot drift again. Never extract it without a separate yes |
| **Not copy** | an ID, a data key, a code value or a comment | leave it |

Measure before claiming: name the files and lines, don't say "these look
similar".

This is question 3. Show the user where every copy is, in a table:

| File and line | Page it shows on | Current text | Sort | Will it change? |
|---|---|---|---|---|

Mark any copy you cannot sort as **Not sure**. For each **Deliberate** copy,
the table says a comment will be added beside it (step 6), so that edit is
agreed too. Under the table, list the
copies outside the radius in one line each, headed **Outside the radius,
not changing**.

Then ask with `AskUserQuestion`: change the copies marked "Yes", or adjust
the list. For each **Not sure** copy, ask whether it is stale or deliberate.
Never decide that alone.

Only a clear yes to this list is permission to edit, and only for **exactly
those lines**. If the user changes the list, show it again and ask again.
<!-- repo-only -->
When the change is finished, offer a change record with `record-a-change`.
<!-- /repo-only -->

## 6. Make the change

- Change only the agreed lines, and only the old wording on each line.
  Leave the rest of the line, and the rest of the file, alone.
- Copy the new wording character for character. Keep the case the place
  needs: a heading starts with a capital, a mid-sentence use may not.
- For each **Deliberate** match, add a short template comment saying why it
  differs, for example `{# Deliberately "[old wording]": [reason] #}`. This
  stops someone "fixing" it later. Ask the user for the reason; don't invent
  one.

## 7. Prove nothing was missed

Re-run step 2 with the same `--from`, `--new` and `--exclude` flags. Keep
`--new`: when one wording contains the other, it stops the new wording being
counted as the old. Inside the
radius, the only matches for the old wording must be the Deliberate and Not
copy ones from step 5. Any other match is a miss. Show it to the user with its file, line and page,
and ask before fixing it. Then run again.
Report the counts: old wording before and after, new wording before and
after.

## 8. Show the result

List the pages that show each changed file:

```bash
node <skill>/find-copy.js --pages <changed file> [<changed file>...]
```

Then open every page in the browser. Land on the state that shows the
change: the right tab (`#tab-id`) or record (`?id=…`). Read the routes to
find the query string a page needs. If a page only shows the change after
answers are in the session, say so in the table rather than submitting
forms. Print a
table in the reply:

| Folder | Page | What changed | Address |
|---|---|---|---|

Finish with three short lists: **Changed**, **Left as deliberate** (with
reasons), and **Outside the radius, not changed**.
<!-- repo-only -->
If anything in `main/` changed, also run the `cross-folder-consistency-checker`
agent.
<!-- /repo-only -->

## Guardrails

- **Three answers before any edit**: what changes, how wide, and which
  copies. No file changes until all three are answered.
- **The radius is a ring-fence.** Nothing outside it changes, however stale
  it looks.
- **Only the agreed lines change.** A request to change wording is not
  permission to tidy nearby copy.
- **Never invent wording.** The new wording comes from the user, and so does
  the reason for any deliberate difference.
- **Never change history.** Leave change logs, release notes and recorded
  decisions as they were written.
- **Ask, don't guess, on stale versus deliberate.** Guessing either way is
  costly: unifying a deliberate difference destroys a design decision, and
  leaving drift means the prototype contradicts itself.
