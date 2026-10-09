/*
 * lib-local.js — keeps every capture on the user's own prototype, and every
 * file it writes outside the project.
 *
 *   const { BASE, ORIGIN } = require('./lib-local.js')(process.env.PROTOTYPE_URL)
 *   await require('./lib-local.js').stayLocal(context, ORIGIN, onBlocked)
 *   require('./lib-local.js').outsideProject(outPath, 'the screenshots')
 *
 * The address must be localhost or 127.0.0.1 with no sign-in details. A
 * browser context given to stayLocal stops a page, link or form submission
 * that would leave the prototype before it is sent. A redirect from the
 * prototype is caught as the browser follows it: the capture fails and
 * nothing is screenshotted.
 */
const fs = require('fs')
const path = require('path')

function fail (msg) { console.error('Error: ' + msg); process.exit(1) }

function local (given) {
  const BASE = (given || 'http://localhost:3000').replace(/\/$/, '')
  let u
  try { u = new URL(BASE) } catch (e) { fail('PROTOTYPE_URL must be a web address, such as http://localhost:3000') }
  if (!/^https?:$/.test(u.protocol)) fail('PROTOTYPE_URL must start http:// or https://')
  if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) fail('Capture works only on this computer. Use localhost or 127.0.0.1, not ' + u.hostname)
  if (u.username || u.password) fail('PROTOTYPE_URL must not carry a username or password')
  if (u.search || u.hash) fail('PROTOTYPE_URL must not include anything after the address, such as ? or #')
  return { BASE: u.origin, ORIGIN: u.origin }
}

function originOf (u, base) {
  try { return new URL(u, base).origin } catch (e) { return null }
}

// A main-frame navigation to another origin is stopped before it is sent: a
// page address, a link, a form posting elsewhere, or a script changing the
// address. The browser follows a redirect from the prototype on its own
// without asking, so that one request has gone by the time it is seen, with
// whatever the redirect address carries; the page (or new tab) is then sent
// to about:blank, the caller is told, and nothing is screenshotted. A link that opens a new tab navigates before its frame
// exists and req.frame() throws: that counts as a main-frame navigation too.
// The kit's live-reload client is dropped as well: a screenshot does not want
// it, and it would reload the page mid-capture whenever a file changes.
async function stayLocal (context, ORIGIN, onBlocked) {
  const seen = []
  const blocked = function (origin) {
    const o = origin || 'an unreadable address'
    if (seen.includes(o)) return
    seen.push(o)
    if (onBlocked) onBlocked(o)
  }
  const mainFrame = function (req) {
    let is = true
    try { is = req.frame() === req.frame().page().mainFrame() } catch (e) {}
    return req.isNavigationRequest() && is
  }
  await context.route('**/*', function (route) {
    const req = route.request()
    if (/\/browser-sync\//.test(req.url())) return route.abort('blockedbyclient')
    if (mainFrame(req) && originOf(req.url()) !== ORIGIN) { blocked(originOf(req.url())); return route.abort('blockedbyclient') }
    return route.continue()
  })
  context.on('request', function (req) {
    if (!req.redirectedFrom() || !mainFrame(req) || originOf(req.url()) === ORIGIN) return
    blocked(originOf(req.url()))
    try { req.frame().page().goto('about:blank').catch(function () {}) } catch (e) {}
  })
  // A new tab is not a page yet when its first request is seen, so it is
  // checked once it has committed its address
  context.on('page', function (p) {
    p.waitForLoadState('commit').then(function () {
      const o = originOf(p.url())
      if (p.url() !== 'about:blank' && o !== ORIGIN) { blocked(o); return p.goto('about:blank') }
    }).catch(function () {})
  })
}

// Files a capture makes are for sharing, so they are written outside the
// project (the current folder). Paths are compared with symbolic links
// resolved, and the nearest existing folder stands in for one not made yet.
function outsideProject (p, what) {
  let dir = path.resolve(p)
  const rest = []
  while (!fs.existsSync(dir)) { rest.unshift(path.basename(dir)); dir = path.dirname(dir) }
  const real = path.join.apply(path, [fs.realpathSync(dir)].concat(rest))
  const project = fs.realpathSync(process.cwd())
  if (real === project || real.startsWith(project + path.sep)) fail('write ' + what + ' outside the project, not ' + p)
}

module.exports = local
module.exports.stayLocal = stayLocal
module.exports.outsideProject = outsideProject
module.exports.fail = fail
