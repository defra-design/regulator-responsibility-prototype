'use strict'

/**
 * DOCS CHROME — the Defra header and footer for self-contained HTML artefacts.
 *
 * Most docs under app/docs/ are Markdown and render through views/tools/docs/page.njk, so
 * they get the layout's chrome for free. The rest are hand-authored `.html`
 * artefacts served raw, with no layout to inherit from — flow maps, journey
 * maps, design-option comparisons, audits.
 *
 * Those 72 files each carried their own copy of the header and footer markup.
 * It worked, and it meant every chrome change was a 72-file sweep in which the
 * two implementations drifted the moment one file was missed. So the artefacts
 * now carry a `<!-- docs-chrome -->` marker instead, and this injects the real
 * thing at request time.
 *
 * WHAT IT RENDERS IS NOT DEFINED HERE. It renders
 * views/includes/defra-chrome/docs-header.njk and docs-footer.njk — the same
 * two files layouts/main.njk includes for the pages built in Nunjucks. One
 * definition, two ways in, and no way for them to disagree.
 *
 * Rendering goes through `res.render` rather than a Nunjucks environment of
 * this file's own, so the artefacts get the app's view paths, filters and
 * res.locals — including the `navigation` list that docsNavigationMiddleware
 * builds, which is what marks the current section in the green band.
 */

const HEADER_VIEW = 'includes/defra-chrome/docs-header.njk'
const FOOTER_VIEW = 'includes/defra-chrome/docs-footer.njk'
const BREADCRUMBS_VIEW = 'includes/defra-chrome/docs-breadcrumbs.njk'

// Where the header goes. An explicit marker rather than "after the skip link"
// or "before the first <div>", so an author can see in the file that the chrome
// is coming and where. app/docs/_template.html carries it, so a new artefact
// copied from the template gets the chrome without knowing this file exists.
const MARKER = '<!-- docs-chrome -->'

/**
 * Does this artefact want the shared chrome?
 *
 * Two files under app/docs/ are fragments rather than pages — a diagram partial
 * and an archived header sample — with no <body> of their own. They have no
 * marker, so they are left exactly as they are.
 *
 * @param {string} html raw file contents
 * @returns {boolean}
 */
function wantsChrome (html) {
  return html.indexOf(MARKER) !== -1
}

// `defra-internal` points $govuk-font-family at the Defra typeface. `docs-page`
// is the docs-only hook for rules that must not reach the prototype, which
// wears `defra-internal` too — see the `.docs-page` block in _docs.scss.
const BODY_CLASSES = ['defra-internal', 'docs-page']

/**
 * Add the typeface and docs tokens to the artefact's <body>.
 *
 * The chrome renders in Arial and the page it sits on would not, because
 * `.defra-internal` is what points $govuk-font-family at the Defra typeface.
 *
 * The search starts after </head>, not at the top of the file. Nine artefacts
 * have a stylesheet comment that mentions "<body>" in prose, and matching the
 * first occurrence anywhere rewrote the comment and left the real tag alone —
 * chrome in Arial on a page still in GDS Transport, with nothing in the markup
 * to show why.
 *
 * @param {string} html
 * @returns {string}
 */
function addBodyClass (html) {
  const headEnd = html.search(/<\/head\s*>/i)
  if (headEnd === -1) return html

  const before = html.slice(0, headEnd)
  const after = html.slice(headEnd).replace(/<body([^>]*)>/, function (match, attrs) {
    const existing = attrs.match(/\sclass="([^"]*)"/)
    if (!existing) return '<body' + attrs + ' class="' + BODY_CLASSES.join(' ') + '">'
    const has = existing[1].split(/\s+/)
    const add = BODY_CLASSES.filter(function (c) { return has.indexOf(c) === -1 })
    if (!add.length) return match
    return match.replace(existing[0], ' class="' + existing[1] + ' ' + add.join(' ') + '"')
  })
  return before + after
}

/**
 * Render the chrome and splice it into an artefact.
 *
 * `res.render` is callback-based, so this is too. The two renders are nested
 * rather than run in parallel: there are two of them, they are cached by
 * Nunjucks after the first request, and sequencing them keeps the error path a
 * single branch.
 *
 * On a render failure the artefact is returned unchanged rather than 500ing.
 * A doc with no header still reads; a doc that will not load does not.
 *
 * @param {object} res Express response, for its view engine and res.locals
 * @param {string} html raw file contents
 * @param {function(Error, string)} callback receives the finished html
 */
function inject (res, html, callback) {
  if (!wantsChrome(html)) return callback(null, html)

  res.render(HEADER_VIEW, {}, function (headerErr, header) {
    if (headerErr) return callback(null, html)

    res.render(FOOTER_VIEW, {}, function (footerErr, footer) {
      if (footerErr) return callback(null, html)

      let out = addBodyClass(html)
      out = out.replace(MARKER, header)
      // Before the closing </body>, which is where a footer goes and where the
      // artefacts' own footers used to sit.
      out = out.replace(/<\/body>/, footer + '\n</body>')

      if (!res.locals.docBreadcrumbs) return callback(null, out)
      res.render(BREADCRUMBS_VIEW, {}, function (crumbErr, crumbs) {
        if (crumbErr) return callback(null, out)
        callback(null, placeBreadcrumbs(out, crumbs))
      })
    })
  })
}

/**
 * Put the breadcrumbs where the artefact's back link was.
 *
 * Every artefact's back link goes to the docs index ("All notes and thinking",
 * "All docs", and other wordings of it), which the breadcrumbs now say better,
 * and GOV.UK pages never carry both. The file keeps its link; only the served
 * page swaps it. An artefact with no back link gets the breadcrumbs just
 * before <main>.
 *
 * @param {string} html artefact with chrome already injected
 * @param {string} crumbs rendered breadcrumbs
 * @returns {string}
 */
function placeBreadcrumbs (html, crumbs) {
  const backLink = /<a\b[^>]*\bgovuk-back-link\b[^>]*>[\s\S]*?<\/a>/
  if (backLink.test(html)) return html.replace(backLink, crumbs)
  const main = html.search(/<main\b/)
  if (main === -1) return html
  return html.slice(0, main) + crumbs + '\n' + html.slice(main)
}

module.exports = { inject, wantsChrome, addBodyClass, placeBreadcrumbs, MARKER }
