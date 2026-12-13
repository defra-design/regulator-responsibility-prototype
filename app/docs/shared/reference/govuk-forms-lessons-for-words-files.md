# What GOV.UK Forms can teach our words files and content editor

<!-- date: 2026-12-13 -->

<!-- description: How GOV.UK Forms builds question pages, writes markdown and previews content, and which of its ideas fit our v4 words files and the two content editors. -->

GOV.UK Forms lets civil servants build online forms. Most of its pages are question and answer pages. This note compares how it builds them with how v4 keeps its words in `.content.md` files and edits them on the page. It is research only. Nothing here is agreed or planned.

**Sources.** The [features page](https://www.forms.service.gov.uk/about/features), four pages it links to, and the public repositories in the [govuk-forms organisation](https://github.com/govuk-forms), read on 12 December 2026: `forms` (decision records and research notes), `forms-admin` (the form builder), `forms-runner` (the form people fill in), `govuk-forms-markdown`, and `forms-prototypes` (their Prototype Kit prototype). Inferences are marked **Inference**.

## In short

- GOV.UK Forms stores each question as data. One template renders every question page, and a component for each answer type draws the control.
- The engine applies the content rules: when the question is the H1, the "(optional)" suffix, and the error messages. Form creators do not write those.
- It allows only a small set of markdown, checks it, and shows a preview from the same renderer as the live form.
- Our v4 words files already match it on the main points. The cheapest gains are in the v4 editor's save checks and one more test.
- A shared question page macro is the biggest idea. It is a restructure of 19 pages and would need a brief.

## Who this is for

- The **v4 editor**: `app/lib/page-content.js`, `app/lib/words-edit.js` and `app/assets/javascripts/words-edit.js`.
- The **skill editor**: the `add-content-editor` skill (`.claude/skills/add-content-editor/`), for other prototypes.

The two are separate code, so each idea below says which one it fits.

## How GOV.UK Forms builds a question page

**A question is data.** Each page holds `question_text`, `hint_text`, `answer_type`, `is_optional`, `answer_settings`, `page_heading` and `guidance_markdown`. Routes are separate records that point from one page to another. Sources: [ADR044](https://github.com/govuk-forms/forms/blob/main/ADR/ADR044-translate-api-response-at-request-time.md), [ADR014](https://github.com/govuk-forms/forms/blob/main/ADR/ADR014-add-conditions-to-pages.md), [ADR051](https://github.com/govuk-forms/forms/blob/main/ADR/ADR051-add-exit-page-model.md).

**One template for every question.** [`forms/step/show.html.erb`](https://github.com/govuk-forms/forms-runner/blob/main/app/views/forms/step/show.html.erb) renders the guidance, then picks the component for the answer type by its name. There are 11 answer types: address, date, email, file, name, National Insurance number, number, organisation name, phone number, selection and text ([`app/models/question`](https://github.com/govuk-forms/forms-runner/tree/main/app/models/question)).

**The engine applies the heading rule.** If a page has no heading and guidance of its own, the question is the H1, at large size. If it has both, the page heading is the H1 and the question becomes a medium label. Sources: [`question/base.rb`](https://github.com/govuk-forms/forms-runner/blob/main/app/components/question/base.rb), [`guidance_component/view.rb`](https://github.com/govuk-forms/forms-runner/blob/main/app/components/guidance_component/view.rb). The engine also adds the "(optional)" suffix itself.

**Error messages come from one file.** They are keyed by answer type, field and rule, for example `question/address` → `postcode` → `invalid_postcode` ([`config/locales/en.yml`](https://github.com/govuk-forms/forms-runner/blob/main/config/locales/en.yml)). Form creators never write them.

**Their Prototype Kit prototype works the same way.** In `forms-prototypes`, one Nunjucks template, [`form-designer/preview/page.html`](https://github.com/govuk-forms/forms-prototypes/blob/main/app/views/form-designer/preview/page.html), renders any question from session data. It shows placeholder text where a field is empty. So the approach works in the Kit, not only in Rails.

## How GOV.UK Forms handles markdown

**A small set, checked.** [`govuk-forms-markdown`](https://github.com/govuk-forms/govuk-forms-markdown) allows level 2 and 3 headings, paragraphs, links, and bulleted and numbered lists. It adds the GOV.UK classes. Anything else, such as bold, quotes, code or a level 1 heading, still shows as plain text, and the checker names the problem: `used_emphasis`, `heading_levels`, `too_long` and so on. Sources: [`renderer.rb`](https://github.com/govuk-forms/govuk-forms-markdown/blob/main/lib/govuk-forms-markdown/renderer.rb), [`validator.rb`](https://github.com/govuk-forms/govuk-forms-markdown/blob/main/lib/govuk-forms-markdown/validator.rb). Some fields turn headings off.

**One renderer everywhere.** The builder's preview calls the same renderer as the live form, so the preview cannot differ from the real page (for example [`exit_pages_controller.rb`](https://github.com/govuk-forms/forms-admin/blob/main/app/controllers/pages/exit_pages_controller.rb)). There are separate renderers for email and plain text.

**The editor.** [`markdown_editor_component`](https://github.com/govuk-forms/forms-admin/blob/main/app/components/markdown_editor_component/view.html.erb) has:

- Write and Preview tabs
- a toolbar for headings, links and lists
- formatting help in a details component, with an example for each format
- a preview button that works without JavaScript, by submitting the form
- a live preview, updated a second after typing stops, with a live region and a retry if it fails ([`ajax-markdown-preview`](https://github.com/govuk-forms/forms-admin/blob/main/app/frontend/javascript/ajax-markdown-preview/index.js))
- the checker's errors shown on the field while the person types
- text pasted from Word or a web page turned into markdown, using `turndown` ([`paste-html-to-markdown`](https://github.com/govuk-forms/forms-admin/blob/main/app/frontend/javascript/paste-html-to-markdown/html-to-markdown.js))

**Words-file tests.** Both apps fail the build on missing keys, unused keys, files not in a standard order, and gaps that differ between English and Welsh ([`spec/i18n_spec.rb`](https://github.com/govuk-forms/forms-runner/blob/main/spec/i18n_spec.rb)).

## What their research found

These are the headlines from their research notes. The full reports are in Google Drive and were not read.

- **Markdown is trial and error.** "Formatting using Markdown was very much trial and error. All participants completed some formatting and used the preview to verify this." (5 civil servants, August 2023, [research note](https://github.com/govuk-forms/forms/blob/main/research/2023-08-30_Detailed_Guidance_Usability_Testing.md))
- **The toolbar failed screen reader users.** "The 'detailed guidance' formatting buttons did not work well for screen reader users. But the guidance and typed markdown did." Previewing was also hard for screen reader users. (6 people with access needs, November 2023, [research note](https://github.com/govuk-forms/forms/blob/main/research/2023-11-17-Accessibility_Testing_Detailed_Guidance_and_Routing.md))
- **Seeing the question helped.** "'Check your question' was used well." It is not in today's builder, and "question preview" is on their [forthcoming features](https://www.forms.service.gov.uk/about/forthcoming-features) list for later.

## Where we already match it

- **Words live outside the templates.** v4 pages read their words with `pageContent()` and fill gaps with `fill`. A test fails if a v4 template holds words (`tests/lib/v4-words-only.test.js`).
- **No missing keys, no unfilled gaps.** Tests check that every key a template asks for is in its file, and that every `{gap}` is filled (`tests/lib/page-content.test.js`, `tests/lib/v4-words-only.test.js`).
- **The real page is the preview.** The v4 editor saves, then reloads the page. GOV.UK Forms previews markdown in a box, not the page itself.
- **Safe saving.** A save changes one key's lines, keeps every comment, and writes only if the file reads back the same apart from that value (`app/lib/words-edit.js`). GOV.UK Forms has no equivalent, because it keeps content in a database.

## Ideas worth taking

### Small, and cheap to try

| Idea | Fits | What happens today | What GOV.UK Forms does |
|---|---|---|---|
| Show the real reason a save failed | v4 editor | The server sends the reason, but the panel sends it to the browser console and shows a general error | Shows the checker's exact error on the field |
| Check `{gaps}` when saving | v4 editor | A value that drops `{orgName}` saves. `npm test` catches it later | Checks before saving |
| Test for unused keys | v4 | Missing keys and unfilled gaps are tested. Unused keys are not | Fails the build on unused keys |

**Watch out:** `includes/allocation/workflow-settings.content.md` holds words on purpose that no v4 page shows, so an unused-keys test would need an exception for it.

### For markdown text only

v4 words files hold front matter only, and no v4 template renders markdown. These fit the skill editor, which can edit the text below the front matter.

| Idea | Cost | Note |
|---|---|---|
| Allow only a small set of markdown, and name what breaks it | About 50 lines with `marked`, which the prototype already has (**Inference**) | Matches what GOV.UK pages use |
| Write and Preview tabs, with formatting help in a details component | Small | Their research says preview and help work for screen reader users |
| Formatting toolbar | Medium | Build last, if at all: it failed screen reader users |
| Turn pasted Word text into markdown | Adds `turndown`. Their version is about 360 lines with rules | Only worth it if people paste a lot |

### Bigger: one question page macro

v4 has 19 pages that ask one question, where the control's label or legend is the H1. Each one has a words file. They come in three shapes:

- radios: 9 pages
- a text input: 4 pages
- a long text box with a character count: 4 pages
- radios and a long text box together: 2 pages

Each page wires its controls by hand. On some, one option is split across two files. On `certificates-of-compliance/cancel-certificate`, for example, the option values are in the `.njk` file and the labels are in the `.content.md` file, so the two can drift apart.

A macro in the GOV.UK Forms style could:

- draw the options from the words file
- apply the heading rule
- take each error message from a key named for its rule

**Cost.** It changes 19 pages and their snapshots, so it would need a brief. v3 would not change. The skill already describes this set-up in its "engine" section, so the skill editor would work with it. **Inference:** the count of shapes comes from the controls each template uses, not from opening every page.

## Not relevant here

- Fixed versions of each published form ([ADR048](https://github.com/govuk-forms/forms/blob/main/ADR/ADR048-immutable-form-versioning.md)): git already keeps every version of a words file.
- How Welsh text is stored.
- Payments, GOV.UK One Login, S3 delivery and metrics.

## Not checked

- None of the GOV.UK Forms code was run.
- The research reports and playbacks in Google Drive were not opened.
- The support and accessibility pages on forms.service.gov.uk were not read.
