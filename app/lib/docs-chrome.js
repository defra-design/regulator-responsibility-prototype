'use strict'

/**
 * DOCS CHROME — the Defra header and footer for self-contained HTML artefacts.
 *
 * Most docs under app/docs/ are Markdown and render through views/docs.njk, so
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
 * views/includes/defra-chrome/docs-header.njk, docs-footer.njk and
 * docs-wip-tag.njk — the same files layouts/main.njk and views/docs.njk use for
 * the pages built in Nunjucks. One definition, two ways in, and no way for them
 * to disagree.
 *
 * Rendering goes through `res.render` rather than a Nunjucks environment of
 * this file's own, so the artefacts get the app's view paths, filters and
 * res.locals — including the `navigation` list that docsNavigationMiddleware
 * builds, which is what marks the current section in the green band.
 */

const HEADER_VIEW = 'includes/defra-chrome/docs-header.njk'
const FOOTER_VIEW = 'includes/defra-chrome/docs-footer.njk'
const WIP_VIEW = 'includes/defra-chrome/docs-wip-tag.njk'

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

/**
 * Add the typeface token to the artefact's <body>.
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
    if (!existing) return '<body' + attrs + ' class="defra-internal">'
    if (existing[1].split(/\s+/).indexOf('defra-internal') !== -1) return match
    return match.replace(existing[0], ' class="' + existing[1] + ' defra-internal"')
  })
  return before + after
}

/**
 * Add the "Work in progress" tag to an artefact's phase banner.
 *
 * Every chromed artefact opens with the same banner — a blue "Documentation"
 * tag, then a text span that may or may not carry a subtitle. The WIP tag goes
 * in beside the "Documentation" tag rather than in a strip of its own, so the
 * page gains a tag rather than a row, and the Markdown docs and the index can
 * render the identical markup from the same include.
 *
 * The match is on the phase-banner tag class, not on the word "Documentation":
 * the tag is what every one of these files has in common, and the class is
 * what makes it the banner's tag rather than a tag in the body. Only the first
 * occurrence is replaced — the banner is the first thing in the page, and a
 * tag further down belongs to the content.
 *
 * An artefact with no phase banner (a fragment, or a hand-rolled page) is
 * returned unchanged rather than guessed at.
 *
 * @param {string} html
 * @param {string} tag rendered markup from WIP_VIEW
 * @returns {string}
 */
function addWipTag (html, tag) {
  return html.replace(
    /<strong class="govuk-tag govuk-phase-banner__content__tag[^"]*">[\s\S]*?<\/strong>/,
    function (match) { return match + '\n        ' + tag.trim() }
  )
}

/**
 * Render the chrome and splice it into an artefact.
 *
 * `res.render` is callback-based, so this is too. The renders are nested rather
 * than run in parallel: there are three of them, they are cached by Nunjucks
 * after the first request, and sequencing them keeps the error path a single
 * branch.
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

      res.render(WIP_VIEW, {}, function (wipErr, wip) {
        let out = addBodyClass(html)
        out = out.replace(MARKER, header)
        // Before the closing </body>, which is where a footer goes and where
        // the artefacts' own footers used to sit.
        out = out.replace(/<\/body>/, footer + '\n</body>')
        // The tag is the one piece that can fail on its own without costing the
        // reader the page, so a render error here drops it and serves the doc.
        if (!wipErr) out = addWipTag(out, wip)
        callback(null, out)
      })
    })
  })
}

module.exports = { inject, wantsChrome, addBodyClass, addWipTag, MARKER }
