/**
 * The content editor's fail-safe: is this request from someone at this
 * computer? If that is not certain, the answer is no.
 *
 * In development the kit puts a proxy in front of the prototype, so every
 * request reaches the routes looking local. The proxy runs in this same
 * process, and Node reports each request as it first arrives, before the proxy
 * hides who sent it. One that is not local then gets a header, which the proxy
 * passes on. Someone else can only add that header, which turns the editor off.
 *
 * shortcut: a tunnel that forwards raw connections from this computer, such as
 * ssh -R, looks local to anyone who forges the Host header. Tunnels made for
 * websites (ngrok, cloudflared, Codespaces) are recognised.
 */
const diagnostics = require('diagnostics_channel')

const AWAY = 'x-content-editor-away'
const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
const LOCALHOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/
// Added by tunnels and hosting services, never by the kit's own proxy
const FORWARDED = /^(forwarded|via|x-forwarded-.*|x-real-ip|x-original-host|cf-.*)$/
const seen = new WeakSet()

const isAway = req => !LOOPBACK.includes(req.socket.remoteAddress) || !LOCALHOST.test(req.headers.host || '') ||
  Object.keys(req.headers).some(h => h === AWAY || FORWARDED.test(h))

diagnostics.subscribe('http.server.request.start', function ({ request }) {
  seen.add(request)
  if (isAway(request)) request.headers[AWAY] = '1'
})

// No if Node never reported the request, so a change in Node turns the editor
// off, not on
const atThisComputer = req => seen.has(req) && !isAway(req)

module.exports = { atThisComputer }
