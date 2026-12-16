// ============================================
// V4 ROUTING LOGIC - Main Entry Point
// ============================================
// v4 is the CDP migration: the regulator index, every workflow's list and
// detail pages, and allocation across them. It runs on its own, without any
// v3 route, template or allocation code. What it still shares with v3 is the
// data and the decisions (app/data, app/lib/data, app/lib/state), so a grant
// or cancel in v4 shows in v3's journeys and the reverse.
//
// See app/views/v4/VERSION.md.
// ============================================

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter('/v4')

const { findMemberById, organisationForRegion } = require('../../lib/rbac')
const { navigationMiddleware } = require('../../lib/navigation')

const { registerCdpMigrationRoutes } = require('./cdp-migration')

// A signed-in user for every v4 page, in the shape templates expect. The
// persona switch (?persona=admin-user|basic-user) replaces it; see
// app/lib/v4/allocation-layer.js.
router.use(function (req, res, next) {
  // Pages come from the session, so the browser's Back must fetch them again
  // rather than show a stale copy (assign, then Back, showed the old list).
  res.set('Cache-Control', 'no-store')
  if (!req.session.data['currentUser']) {
    req.session.data['currentUser'] = {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes'
    }
  }

  // The Defra-branded header reads `currentUser` from res.locals, with the
  // organisation derived from the region.
  const sessionUser = req.session.data['currentUser']
  const member = findMemberById(sessionUser.id)
  const region = sessionUser.region || (member ? member.region : null)

  res.locals.currentUser = Object.assign({}, sessionUser, {
    userName: sessionUser.name,
    region: region,
    organisation: organisationForRegion(region)
  })

  next()
})

// Certificates that moved onto an organisation's registered orgId keep their
// old orgId as an alias in certificates.json. Send a link that still uses an
// old orgId to the same page with the new one.
const certificateAliases = require('../../lib/data/current-shape').certificates.aliases || {}
router.use(function (req, res, next) {
  const id = req.query && req.query.orgId
  if (req.method !== 'GET' || !id || !certificateAliases[id]) return next()
  const url = new URL(req.originalUrl, 'http://localhost')
  url.searchParams.set('orgId', certificateAliases[id])
  res.redirect(301, url.pathname + url.search)
})

// The chrome's navigation lists. Reads `currentUser`, so it sits after the
// middleware above. See lib/navigation.js.
router.use(navigationMiddleware)

registerCdpMigrationRoutes(router)

// v4 has no index page of its own: the regulator index is its home.
router.get(['/', '/index'], function (req, res) {
  res.redirect('/v4/regulator-index' + urlSuffix(req))
})

function urlSuffix (req) {
  const q = req.originalUrl.indexOf('?')
  return q === -1 ? '' : req.originalUrl.slice(q)
}

module.exports = router
