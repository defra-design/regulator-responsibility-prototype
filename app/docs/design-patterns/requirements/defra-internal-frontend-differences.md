# defra-internal-frontend: differences from the prototype

<!-- date: 2026-11-23 -->

<!-- description: Where the defra-internal-frontend package and the prototype differ, component by component, and what the prototype did about each difference. For the conversation with the front-end developer who owns the package. -->

The prototype now takes its components from the `defra-internal-frontend` package (`github:DEFRA/waste-regulator-components-fe`, commit `ca3e728`), so the prototype and production show the same thing. This page lists every place the two differ, by component.

Nothing here is signed off. Each difference was found by reading the package's templates in `node_modules/defra-internal-frontend/dist/wrc/components/` and comparing them with the prototype's templates on 23 November 2026. The decisions are the user's, made the same day, and are recorded in `briefs/2026-11-23-use-defra-internal-frontend-components.md`.

## Summary

| Component | In the prototype now | Main difference |
|---|---|---|
| Header (`wrcHeader`) | In use, every page with Defra chrome | Shows an account menu where the prototype showed the organisation |
| Service header (`wrcServiceHeader`) | In use on v3 and v4. Not on docs pages | Always shows a language bar |
| Footer (`wrcFooter`) | In use, every page with Defra chrome | None |
| Sub navigation (`wrcSubnavigation`) | In use on 11 templates. 19 v3 templates left | Plain text links only, and one fixed spacing |
| Submission status tag (`wrcSubmissionStatusTag`) | In use on certificate detail pages. v3 lists left | Four statuses only, one size |
| Status tag (`wrcStatusTag`) | In use on certificate detail pages | Smaller by default, and "No data" is plain text |
| Search (`wrcSearch`) | In use on 4 v4 searches. 2 v4 and 28 v3 left | Text button, GET only, no input attributes |
| Heading (`wrcHeading`) | In use on 9 v4 templates. 1 v4 and 62 v3 left | Fixed size and width, caption below the H1 |
| Tabs list (`wrcTabsList`) | The four v4 lists: CSoC, registration, packaging data, approved people | Tabs are links to separate pages |
| Sorting column header (`wrcSortingColumnHeader`) | The four v4 lists | Sorting reloads the page |
| Pagination | The four v4 lists | An include, not a macro, and the server does the paging |
| Organisation link (`wrcOrganisationLink`) | Not in use | Builds production URLs |
| Cookie banner, Google Analytics, CSRF field | Not in use | The prototype has no use for them |
| Sass-only styles | Header, service header, footer and sub navigation loaded | One rule changes every table |
| Setup | Works, with three local files | The package is not a Prototype Kit plugin |

## Setup

| What | Package | Prototype | What the prototype did |
|---|---|---|---|
| Prototype Kit plugin | No `govuk-prototype-kit.config.json`, so the Kit does not load its templates, macros or Sass | The Kit only loads plugins that have that file | Imports each macro by its file path, once, in `app/views/layouts/main.njk` |
| Wording | Templates call `t(locale, key)` and `localeUrl(path)`. The package ships no wording | No translation function | Added both in `app/lib/defra-internal-frontend.js`. `t()` returns the wording the prototype already showed |
| Sass: GOV.UK Frontend | Each file starts with `@use "govuk-frontend"` | The Kit's Sass compile only looks in the project root, so this does not resolve | Added `_govuk-frontend.scss` at the project root, which forwards GOV.UK Frontend's settings and helpers |
| Sass: colour variables | Header, service header and footer need `@use "variables"`. The package does not ship the file | Had the same variables in `app/assets/sass/_defra-internal.scss` | Added `_variables.scss` at the project root with the same values |
| Node version | Asks for Node 22 or later | Runs Node 20.19.5 | Installed anyway. npm only warns |
| Releases | No release tags, and not on the npm registry. The README's `npm install defra-internal-frontend` returns a 404 | Needs a fixed version | Installed from GitHub, pinned to a commit |

## Header

`wrcHeader`. In use from `app/views/layouts/main.njk`, the docs header, the four v3 error pages and the branding examples.

| Difference | Package | Prototype before | What a regulator sees now |
|---|---|---|---|
| Right-hand side of the top bar | An account menu, from a `navigation` list | The regulator's organisation, from an `organisation` param | The signed-in name and Sign out are in the top bar |
| Sign out colour | Blue, the standard link colour | Green, because it sat in the navigation band | Sign out is blue |
| Crest | Drawn slightly differently | Local styles | A difference of a few pixels |

## Service header

`wrcServiceHeader`. In use from `app/views/layouts/main.njk` and two branding examples.

| Difference | Package | Prototype before | What the prototype did |
|---|---|---|---|
| Regulator's organisation | A `regulatorContext` slot at the end of the navigation band | Shown in the top bar | Moved the organisation to the band |
| Language bar | Always shown, under the navigation. There is no way to turn it off | A language selector above the page content, on v3 and v4 only | v3 and v4 show the package's bar and the old selector is deleted. Docs pages do not call `wrcServiceHeader`, because they have no language bar: they call GOV.UK's service navigation inside the package's wrapper class |
| Language bar label | Needs wording for its screen reader label | No such wording | Shows the placeholder `[Label]` until the wording is agreed |
| Service navigation outside the service header | Styles apply only inside the package's wrapper | Styled any service navigation on a Defra page | Kept one local rule in `_defra-internal.scss` for navigations called on their own. Producer view version 2 uses it |

One page lost something: `/v3/branding/regulator-index-gds` uses GOV.UK chrome with the v3 page furniture, so it now has no language selector and no language bar.

## Footer

`wrcFooter`. In use everywhere the local footer was. The markup is the same. The package adds params for the labels, and their defaults are the prototype's wording. Before and after screenshots of 18 pages match pixel for pixel.

## Sub navigation

`wrcSubnavigation`. In use on the 11 templates that called MoJ's `mojSubNavigation` macro (4 in v4, 7 in v3). The rendered markup differs only in whitespace.

| Difference | Package | MoJ's macro, used before | Effect |
|---|---|---|---|
| Link content | Plain text only | Text or HTML | A link cannot hold a count badge |
| Spacing | Fixed top and bottom margin classes | A `classes` param | Every sub navigation gets the same spacing |
| Current item | `current: true` | `active: true` | Renamed in each call |
| Screen reader label | `ariaLabel`, default "Sub navigation" | `label`, default "Secondary navigation region" | The prototype passes its existing labels |
| Item classes and attributes | None | Supported | Not used by the 11 templates |
| Styles | The package repeats MoJ's sub navigation styles | From MoJ Frontend | No visible change |

**Left as they are:** 19 v3 templates that build the sub navigation by hand. 8 show a count badge in a link, which the package cannot do. The other 11 have their own spacing or link classes, which would shift.

## Submission status tag

`wrcSubmissionStatusTag`. In use in `detail-status-block.njk` and `cancelled-submission-body.njk`, in v3 and v4.

| Difference | Package | Prototype | Effect |
|---|---|---|---|
| Statuses | Pending, Accepted, Cancelled, Not submitted. Anything else renders as a blue tag | Also has registration statuses, and in v3 "Submitted late", "Awaiting review" and "Not yet submitted" | Used for CSoC statuses only |
| Size | No size param | List pages use a smaller tag | Not used in lists |
| Extra wording | None | Some v3 tags add a figure, such as "Not met · 80%" | Not used for those |
| Pending tag class | Adds `govuk-tag--blue` | No colour class | No visible change: the default tag is already blue |

**Left as they are:** status tags in the v3 list pages.

## Status tag

`wrcStatusTag`, a green or red tag for a true or false value. In use for Met / Not met and Compliant / Not compliant on the certificate detail pages.

| Difference | Package | Prototype | What the prototype did |
|---|---|---|---|
| Size | Smaller by default (16px) | Standard size on detail pages | Passes the package's `fontSize` param to keep the standard size |
| No value | Shows "No data" as plain black text | Shows "No data" in grey hint text | Kept the local hint text for this case |

## Search

`wrcSearch`. In use on four v4 searches: registration, packaging data, approved people, and the shared CSoC list search.

| Difference | Package | Prototype before | Effect |
|---|---|---|---|
| Button | A text button, "Search" | v4 used MoJ's icon button | v4 shows a text button |
| Input attributes | No param for them | `spellcheck="false"` and `autocomplete="off"` | Both are lost on the four searches |
| Form method | Always GET | One v4 search posts | `v4/explorations/regulator-index/dashboard.njk` is not converted |
| Filtering without a form | Always renders a form | One v4 search filters a list on the page | `v4/includes/allocation/people-search.njk` is not converted |
| Hidden fields | A `hiddenFields` object. A field with no value is skipped | Hand-written hidden inputs | Works. A field name that is only known at run time cannot be passed, so the shared search names its two possible fields |
| Wrapper | Its own `div` with the class `v3-search-panel` | `v4-search-panel` in v4 | The v4 pages have both. Neither class has styles |
| Label | Always bold | One search has a regular weight label | No change on the four converted searches |

**Left as they are:** the two v4 searches above, and all 28 v3 searches.

## Heading

`wrcHeading`. In use on the 9 v4 templates that had an H1 with a caption: the CSoC list, certificate details, cancelled submission and producer certificate pages, registration details, packaging data submission details, submission history, and the two organisation view comparison pages.

| Difference | Package | Prototype before | What a regulator sees now |
|---|---|---|---|
| Caption position | Below the H1 | Above the H1 | The caption is below the H1 |
| H1 size | Always extra large | Extra large on 7 of the 9, large on the two comparison pages | Those two H1s are bigger |
| Caption size | Always medium | Large or extra large | The caption is smaller |
| Width | Held to two-thirds of the row | Set by each page | A long heading wraps sooner. On the comparison page, where the heading already sits in a two-thirds column, it is narrower again |
| Spacing | Fixed | Set by each page | Small shifts under the heading |
| Missing data | Text is passed in as one value, so a missing part must be guarded | Missing parts rendered as nothing | The prototype guards each part |

The words in every heading and caption are unchanged.

**Left as they are:**
- `v4/registration/cancel-registration.njk`: its H1 is the label of the question, and `wrcHeading` only renders its own H1.
- The 62 v3 templates with a caption.
- H1s with no caption.

## Tabs, sorting and pagination

These three components change how a list works, not only how it looks. The server now does what the browser did. They are in use on the four v4 lists: CSoC, registration, packaging data and approved people. They were piloted on the approved people list first. Every v3 list works as before.

What the prototype added to make them work: `app/lib/v4/server-list.js`, which reads the sort and page from the URL, sorts the tab on screen and returns one page of 20 rows. The registration, packaging data and approved people routes call it. The CSoC routes call it through `sortAndPageTab` in `app/lib/v4/allocation-list-view.js`, which sorts on the same values the browser's sortable table used.

### Tabs list

`wrcTabsList`.

| Difference | Package | Prototype before | What a regulator sees |
|---|---|---|---|
| What a tab does | Links to a separate page. The server renders one panel | Every panel was on the page, and the tab switched between them in the browser | The page reloads on a tab click. Back and Forward move between tabs |
| Ticked rows | Lost when the regulator changes tab | Kept, because one form wrapped every panel | Ticks clear on a tab change. Accepted by the user on 23 November 2026 |
| Tab label | Plain text | Built by hand, so it could hold HTML | No change: the labels are text and a count |
| GOV.UK tabs script | Not used | Used | No change in how the tabs look |

### Sorting column header

`wrcSortingColumnHeader`.

| Difference | Package | Prototype before | What a regulator sees |
|---|---|---|---|
| How sorting works | A link reloads the page with `&sort=column[direction]`. The server sorts | MoJ's sortable table sorted in the browser | The page reloads on a column click |
| The header | A blue link with an arrow icon | MoJ's button with its arrows | The column headings are links |
| The link | Added to a `baseUrl` with `&`, so `baseUrl` must already contain a `?` | Not needed | None. The route always passes the tab in `baseUrl` |
| Remembered sort | Held in the URL only | Remembered per list and tab in the browser | The sort is lost on a tab change and after an assign or unassign |
| Ties | The server must apply the tie rule | A `data-sort-tiebreak` attribute | No change: ties go A to Z by organisation name |
| Screen reader text | The icon has none | MoJ's button announces the sort | Only `aria-sort` on the column says how it is sorted |
| Select all | Can only cover the rows on the page | Covered every page | Select all ticks the 20 rows on screen |

### Where the four lists differ

| List | Difference | What a regulator sees |
|---|---|---|
| CSoC, Cancelled tab feature flag on | The Assigned tab holds two tables, Assigned to me and Assigned to others | Each table follows the sort. Neither is paged: every row shows |
| CSoC, Cancelled tab feature flag on | The Cancelled tab's own table | Still sorted and paged in the browser, 50 a page |
| CSoC, basic user | "To action" and "Completed" are links to their own pages | Before, both were on one page |

### Pagination

`pagination/template.njk`.

| Difference | Package | Prototype before | What a regulator sees |
|---|---|---|---|
| How it is called | An include that reads a `pagination` variable. There is no macro | The browser paged the rows | No difference |
| Who does the paging | The server slices the rows | The browser hid rows | The page reloads on a page link |
| Wording | From `t()` | "Previous", "Next", "Results pages" | No change |
| After an action | Not covered | The browser kept the page | After an assign or unassign, the list opens on page 1 |
| Download list (CSV) | Not covered | The download took its row order from the page | The registration and packaging data reports follow the sort on screen: the report link carries the sort. A report with no sort keeps its own order, newest first. The CSoC report (Excel) keeps its own order. The approved people list has no download |

## Organisation link

`wrcOrganisationLink`. Not in use. It builds a link from production URL parts (a route prefix, organisation type, compliance year and tab). The prototype's links have a different shape.

## Cookie banner, Google Analytics and CSRF field

Not in use. The prototype has no cookies page, analytics or CSRF tokens. The cookie banner also imports the CSRF field by a template path (`wrc/components/...`) that the Kit cannot find.

## Sass-only styles

| File | What it does | In the prototype |
|---|---|---|
| `tab-panel` | Sets compact tables to 16px, and sets the row header of every table to normal weight | Not loaded. The user decided on 23 November 2026 to keep row headers bold, so an override goes in with it |
| `moj-scrollable-pane` | Lets table cells wrap | Not loaded. The prototype has the same rule for v3 and v4 |
| `notification-banner` | A grey "cancelled" banner | Not loaded. The prototype has no such banner |
| `button-group` | Lines up a form inside a button group | Not loaded |
| `cookie-banner` | A background colour | Not loaded |
| `sorting-column-header` | Lays out the sort link and icon | Not loaded |
| `heading` | Layout for `wrcHeading` | Not loaded |

## What was lost

Things the prototype did before that it does not do now, because the package has no way to do them.

| Lost | Where | Why |
|---|---|---|
| `spellcheck="false"` and `autocomplete="off"` on the search input | The four converted v4 searches: registration, packaging data, approved people and the CSoC lists | `wrcSearch` has no param for input attributes. The search rule in `CLAUDE.md` and `CLAUDE-REFERENCE.md` now describes this |
| The icon search button | The same four searches | `wrcSearch` has a text button only |
| The language selector | `/v3/branding/regulator-index-gds` | The selector moved into the package's service header, and this page uses GOV.UK chrome |
| Large H1s and large captions | The 9 converted v4 headings | `wrcHeading` has one size for each |
| The regulator's organisation in the top bar | Every v3 and v4 page | `wrcHeader` has no place for it. It moved to the navigation band |

## What to raise with the front-end developer

| Ask | Why |
|---|---|
| Add a `govuk-prototype-kit.config.json` | The Kit would then load the templates, macros and Sass with no local wiring |
| Make the Sass resolve `govuk-frontend` and `variables` in a Kit build, and ship the variables | The prototype needs two files at its project root to make it compile |
| Scope the `tab-panel` row header rule to compact tables | It changes every table on every page |
| Sub navigation: allow HTML in a link, and a `classes` param | Count badges and page-specific spacing |
| Search: an `attributes` param, a `method` param and a way to choose the button | `spellcheck`, POST searches and the icon button |
| Service header: a way to leave out the language bar | Pages with one language |
| Status tags: a size param on the submission status tag, and hint text for "No data" | List pages and empty states |
| Heading: params for size and width | Pages with a large H1 or a heading inside a column |
| Release tags, and Node 20 support | A fixed version to install, without a warning |
