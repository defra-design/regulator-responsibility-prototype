// Registration, packaging data and approved people: first release at their own
// addresses, as all-users; the admin user and basic user as an exploration at
// /v4/explorations/<area>/<persona>/… (briefs/2026-12-09-v4-reg-packaging-all-users.md).
//
// The exploration has no routes of its own. This layer serves its addresses
// from the first release routes, and maps the first release links in what they
// send back (redirects and rendered HTML) to the same exploration, so a reader
// of a route sees /v4/registration/… while the exploration page links to
// /v4/explorations/registration/basic-user/…. The persona is set from the
// original path by personaMiddleware (allocation-layer.js), before this runs.
// manage-organisation stays all-users and is never mapped (user, 9 Dec 2026).

var AREAS = ['registration', 'packaging-data', 'approved-persons']
var ROLES = ['admin-user', 'basic-user']
var IN_EXPLORATION = new RegExp('^/explorations/(' + AREAS.join('|') + ')/(' + ROLES.join('|') + ')(?=/|\\?|$)')
var FIRST_RELEASE = new RegExp('^/(' + AREAS.join('|') + ')(/|$)')

// A first release link to one of the areas, not part of a longer path
// (/words/v4/registration/… or http://host/v4/… are left alone)
function mapper (version, persona) {
  var link = new RegExp('(?<![\\w/.-])/' + version + '/(' + AREAS.join('|') + ')(?=[/?#"\'&]|$)', 'g')
  return function (text) {
    return text.replace(link, '/' + version + '/explorations/$1/' + persona)
  }
}

function explorationAreas (version) {
  return function (req, res, next) {
    var hit = req.url.match(IN_EXPLORATION)
    if (!hit) {
      // An old link asking for a role on a first release page opens that
      // role's exploration page (GET only: a form still posts as all-users)
      var role = req.query.persona
      if (req.method === 'GET' && ROLES.indexOf(role) !== -1 && FIRST_RELEASE.test(req.path)) {
        var url = new URL(req.originalUrl, 'http://localhost')
        url.searchParams.delete('persona')
        return res.redirect(301, url.pathname.replace('/' + version + '/', '/' + version + '/explorations/')
          .replace(new RegExp('^(/' + version + '/explorations/[^/]+)'), '$1/' + role) + url.search)
      }
      return next()
    }

    var map = mapper(version, hit[2])
    req.url = '/' + hit[1] + req.url.slice(hit[0].length)

    var redirect = res.redirect
    res.redirect = function (status, to) {
      if (typeof status === 'string') return redirect.call(res, map(status))
      return redirect.call(res, status, map(to))
    }
    var render = res.render
    res.render = function (view, options, callback) {
      if (typeof options === 'function') { callback = options; options = undefined }
      if (callback) return render.call(res, view, options, callback)
      render.call(res, view, options, function (err, html) {
        if (err) return req.next(err)
        res.send(map(html))
      })
    }
    next()
  }
}

module.exports = { explorationAreas, AREAS, mapper }
