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
 * Add the "Work in progress" tag above an artefact's heading caption.
 *
 * A line of its own, immediately above the caption where the page has one and
 * above the <h1> where it does not — the same place views/docs.njk and
 * views/docs-index.njk put it, so the tag lands in one spot across the whole
 * library whether or not a given page captions its heading.
 *
 * The caption is matched only where it sits immediately before the first <h1>,
 * so a caption used lower down as a section label is left alone. An artefact
 * with no <h1> is returned unchanged rather than guessed at.
 *
 * @param {string} html
 * @param {string} tag rendered markup from WIP_VIEW
 * @returns {string}
 */
function addWipTag (html, tag) {
  const headingAt = html.search(/<h1[\s>]/i)
  if (headingAt === -1) return html

  const before = html.slice(0, headingAt)
  const after = html.slice(headingAt)
  const trimmed = tag.trim()

  // Anchored to the end of `before`, i.e. to the h1 itself, give or take the
  // whitespace between the two.
  const caption = /<span class="govuk-caption-[a-z]+"[^>]*>[\s\S]*?<\/span>(\s*)$/

  const match = before.match(caption)
  if (match) {
    const at = before.length - match[0].length
    return before.slice(0, at) + trimmed + '\n          ' + before.slice(at) + after
  }

  return before + trimmed + '\n          ' + after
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
