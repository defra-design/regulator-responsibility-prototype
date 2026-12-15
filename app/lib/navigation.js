// ============================================
// NAVIGATION — the lists the chrome renders
// ============================================
//
// Mirrors the real service. In waste-packaging-regulators-fe the navigation is
// built upstream and injected into every template, never assembled in the
// template itself:
//
//   src/config/nunjucks/context/build-navigation.js  one builder per list
//   src/config/nunjucks/context/context.js           puts them on the context
//   src/server/common/templates/layouts/page.njk     passes them to components
//
// This file is that first step, and `navigationMiddleware` is the second. The
// point is that a page never writes a navigation array by hand, so the shape
// engineers build against is the shape this prototype demonstrates.
//
// THERE ARE TWO LISTS, AND THEY ARE NOT INTERCHANGEABLE:
//
//   navigation         places to go   -> govukServiceNavigation's own list
//   accountNavigation  who you are    -> govukServiceNavigation's `end` slot
//
// `navigation` is currently empty for the service — see buildNavigation below.
//
// Both go to the green band, at opposite ends of it, and both use the item
// shape govuk-frontend's service navigation defines — { text, href, current } —
// because a list of links is a list of links, and one shape means a service
// builds a second array rather than learning a second param. The distinction
// lives in the variable names at the call site, which is where a reader can see
// both at once.
//
// Neither goes to `defraHeader`. That bar names two organisations — the
// department and the regulator the signed-in person works for — and takes the
// regulator as a plain string, not a list.

const pageContent = require('./page-content')

/**
 * The service links — the green band under the Defra bar.
 *
 * DELIBERATELY EMPTY. The band carried Search and Manage account; both have
 * gone, and neither is coming back until it has been designed:
 *
 *   Search          never went anywhere. It was a "#" placeholder standing in
 *                   for a service-wide search that has not been worked through.
 *   Manage account  went to a real page, but a link in the chrome puts account
 *                   admin beside the work rather than among the tasks. It is a
 *                   task, so it sits on the index pages with the rest of them.
 *
 * The service navigation renders with no links for an empty list — the service
 * name and the account menu still show. Keeping the builder rather than the
 * array means the day either link is designed, it is one entry back in here and
 * every branded page picks it up.
 *
 * `current` is exact-match on the request path, which is how the real service
 * derives it (`request?.path === '/about'`), and how any entry added here
 * should compute it.
 *
 * Match on `originalUrl`, NOT `req.path`. This middleware runs inside the
 * router that `setupRouter("/v3")` mounts at /v3, and Express strips a mount
 * prefix from `req.path` — so a page at /v3/manage-account/manage-account sees
 * only /manage-account/manage-account, and never matches an href that has to
 * carry the prefix to be a working link. `originalUrl` keeps the whole path.
 *
 * @param {object} req Express request
 * @param {string} version the version prefix, from res.locals.version
 * @returns {Array<{text: string, href: string, current: boolean}>}
 */
function buildNavigation (req, version) { // eslint-disable-line no-unused-vars
  return []
}

/**
 * The account menu — the signed-in person and the way out, at the right-hand
 * end of the green band.
 *
 * The name has no `href`, so it renders as plain text rather than a link.
 * `visuallyHiddenText` is the only key beyond the real service's shape: without
 * it a screen reader hears "Syed Raza" with nothing to say it is the person
 * signed in. A plain { text, href, current } array simply omits it.
 *
 * Signing out sits here rather than among the service links: it is not a place
 * to go, and a person who is signed in always has a way out.
 *
 * The real service would return [] when nobody is signed in — the layout
 * renders no account menu for an empty list. This keeps the demo name so every
 * branded page has someone in the band, the same fallback the layout used to
 * carry.
 *
 * @param {object} currentUser res.locals.currentUser, set by the v3 router
 * @returns {Array<object>} account items in service-navigation item shape
 */
function buildAccountNavigation (currentUser) {
  const name = (currentUser && currentUser.userName) || 'Syed Raza'
  // v4 reads its words from v4/includes/chrome/chrome.content.md, on each request;
  // v3 keeps the words written here.
  const v4 = pageContent.isV4() && pageContent.pageContent('v4/includes/chrome/chrome').accountNavigation

  return [
    { text: name, visuallyHiddenText: v4 ? v4.signedInAs : 'Signed in as ' },
    { text: v4 ? v4.signOut : 'Sign out', href: '#' }
  ]
}

/**
 * The prototype shell's own links — the green band on the homepage, the
 * documentation library and the change log.
 *
 * These pages are not the service. Nobody is signed in to them, and the places
 * to go are the prototype's own sections rather than a regulator's work. So
 * they get their own pair of lists, and `buildAccountNavigation` has no part in
 * it: an account menu on a documentation page would name a person who is not
 * there.
 *
 * `current` is prefix-match rather than the exact match the service links use,
 * because these sections have children — /docs/<topic>/<type>/<file> is still
 * Notes and thinking, and the band should say so.
 *
 * @param {object} req Express request
 * @returns {Array<{text: string, href: string, current: boolean}>}
 */
function buildDocsNavigation (req) {
  const path = (req && req.path) || '/'

  function within (section) {
    return path === section || path.indexOf(section + '/') === 0
  }

  // A build guide lives in the docs tree (/docs/<topic>/requirements/
  // <feature>-build-guide) but is listed under Build guides, so it marks that
  // section rather than Notes and thinking.
  const isBuildGuide = /^\/docs\/[^/]+\/requirements\/[^/]+-build-guide$/.test(path)
  // The patterns page lives in the docs tree too, but has its own nav item.
  const isPatterns = within('/docs/design-patterns/patterns')

  // The change log replaced Bugs here (15 Oct 2026). It is also reached
  // from the footer, and from the Latest changes on each milestone card.
  return [
    { text: 'Prototype', href: '/', current: path === '/' },
    { text: 'Notes and thinking', href: '/docs', current: within('/docs') && !isBuildGuide && !isPatterns },
    { text: 'Change log', href: '/changes', current: within('/changes') },
    { text: 'Build guides', href: '/build-guides', current: within('/build-guides') || isBuildGuide },
    { text: 'Assessments', href: '/assessments', current: within('/assessments') },
    { text: 'Skills', href: '/skills', current: within('/skills') },
    { text: 'Patterns', href: '/docs/design-patterns/patterns/patterns', current: isPatterns }
  ]
}

/**
 * Express middleware for the documentation variant of the Defra chrome.
 *
 * MOUNTED GLOBALLY in app/routes.js, beside brandingMiddleware — the opposite
 * of `navigationMiddleware` below, and for the opposite reason: this one reads
 * nothing but the request, so it has nothing to wait for.
 *
 * It only writes the lists when the brand asks for them, so it cannot reach a
 * service page and overwrite what the v3 router sets there later.
 */
function docsNavigationMiddleware (req, res, next) {
  if (res.locals.brand === 'defra-internal-docs') {
    res.locals.navigation = buildDocsNavigation(req)
    // Explicitly empty, not absent: no account menu renders for an empty list,
    // and saying so here is what makes "nobody is signed in to the
    // documentation" a decision rather than an omission.
    res.locals.accountNavigation = []
  }
  next()
}

/**
 * Express middleware exposing both lists to every template.
 *
 * MOUNTED IN app/routes/v3/index.js, NOT IN app/routes.js — deliberately.
 * `res.locals.currentUser` is set by the v3 router, which is required near the
 * foot of routes.js, long after the global middleware runs. Mounted globally
 * this would read `currentUser` before it exists and every branded page would
 * fall back to the demo name. It sits with the thing it reads.
 *
 * The real service can mount its equivalent globally because its user is on the
 * context from the start; that is the one place this mirror bends.
 */
function navigationMiddleware (req, res, next) {
  res.locals.navigation = buildNavigation(req, res.locals.version)
  res.locals.accountNavigation = buildAccountNavigation(res.locals.currentUser)
  next()
}

module.exports = {
  navigationMiddleware,
  docsNavigationMiddleware,
  buildNavigation,
  buildAccountNavigation,
  buildDocsNavigation
}
