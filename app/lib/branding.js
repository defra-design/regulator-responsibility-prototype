// ============================================
// BRANDING — folder-level chrome switching
// ============================================
//
// Maps a URL prefix to a brand. The Prototype Kit auto-routes /a/b/c to the view
// a/b/c, so for almost every page a URL prefix IS a view folder.
//
// TO BRAND A FOLDER: add one line to BRANDED_PATHS below. To unbrand: delete it.
// Longest prefix wins, so a subtree can opt back out with `null`.
//
//   ['/v3',            'defra-internal'],   // the whole version
//   ['/v3/main',       null],               // ...except this subtree
//   ['/v3/allocation', 'defra-internal'],   // or just one folder
//
// A brand name must be handled in layouts/main.njk, which renders that brand's
// header, the service navigation next to it, and its footer. `bodyClasses`
// carries the typeface token and also restyles the service navigation.

// Known brands. Guards against a typo in BRANDED_PATHS half-branding a folder —
// body class applied, but no matching branch in the layout.
//
// `defra-internal-docs` is a VARIANT of `defra-internal`, not a second brand:
// the same two components, the same typeface, the same body class. It differs
// only in the data the chrome is given — nobody is signed in to a documentation
// page, and the places to go are the prototype's own sections rather than a
// regulator's work. That data is built in lib/navigation.js.
const BRANDS = {
  'defra-internal': { bodyClasses: 'defra-internal' },
  'defra-internal-docs': { bodyClasses: 'defra-internal' }
}

const BRANDED_PATHS = [
  // The prototype shell — the homepage, /docs and /changes. Claimed with the
  // everything-prefix rather than listed one by one, so a new top-level page is
  // branded the day it is added rather than the day someone remembers.
  ['/', 'defra-internal-docs'],

  // v3 is the active version and the one the Defra chrome is being designed
  // for. v0, v1 and v2 stay on GDS chrome: they are finished work and a record
  // of what was built at the time, so rebranding them would rewrite it.
  ['/v0', null],
  ['/v1', null],
  ['/v2', null],
  ['/v3', 'defra-internal'],
  // v4, the CDP migration, carries the same chrome as v3.
  ['/v4', 'defra-internal'],
  // ...except the current service's approved people pages, which copy live's
  // own GOV.UK chrome and font for the first CDP release (briefs/2026-12-07-approved-people-three-pages.md).
  ['/v4/current-service', null],
  // Scratch pages built from Figma before they have a home in a version.
  ['/test', 'defra-internal'],

  // ...except the deliberate GDS comparison page. It exists to show the same
  // page in standard GOV.UK chrome next to the Defra one, so branding it would
  // delete the comparison. Its sibling regulator-index-defra is covered by /v3.
  ['/v3/branding/regulator-index-gds', null]
]

/**
 * Resolve the brand for a URL path, longest matching prefix wins.
 * @param {string} urlPath e.g. "/v3/allocation/certificates"
 * @returns {string|null} brand name, or null for standard GDS chrome
 */
function resolveBrand (urlPath) {
  let match = null

  for (const [prefix, brand] of BRANDED_PATHS) {
    // '/' is the everything-prefix — length 1, so any other entry outranks it
    // and can carve a version or folder back out.
    const hit = prefix === '/' || urlPath === prefix || urlPath.startsWith(prefix + '/')
    if (hit && (!match || prefix.length > match[0].length)) {
      match = [prefix, brand]
    }
  }

  const brand = match ? match[1] : null
  return Object.prototype.hasOwnProperty.call(BRANDS, brand) ? brand : null
}

/**
 * The name in the prototype shell's service navigation. Set here rather than
 * hard-coded in the header include so a page can override it — the homepage
 * calls itself the prototype, while the notes library and the change log are
 * not prototypes and keep the plain capability name.
 *
 * It has to be defined for every request: the include reads it directly, and
 * leaving it undefined there hangs the response rather than falling back.
 */
const CHROME_SERVICE_NAME = 'pEPR: Regulator capability'

/**
 * Express middleware exposing `brand` and `brandClasses` to every template.
 */
function brandingMiddleware (req, res, next) {
  const brand = resolveBrand(req.path)
  res.locals.brand = brand
  res.locals.brandClasses = brand ? BRANDS[brand].bodyClasses : ''
  res.locals.chromeServiceName = CHROME_SERVICE_NAME
  next()
}

module.exports = { brandingMiddleware, resolveBrand, BRANDS, CHROME_SERVICE_NAME }
