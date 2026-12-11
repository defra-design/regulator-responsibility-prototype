/**
 * The content editor's fail-safe: is this request from someone at this
 * computer? If that is not certain, the answer is no.
 *
 * In development the kit puts a proxy in front of the prototype, so every
 * request reaches the routes looking local. The proxy runs in this same
 * process, and Node reports each request as it first arrives, before the proxy
 * hides who sent it. One that is local then gets a secret mark, which the proxy
 * passes on. Anything else, including a request hidden inside another one or one
 * that Node does not report, has no mark, so the editor is off for it.
 *
 * shortcut: a tunnel that forwards raw connections from this computer, such as
 * ssh -R, looks local to anyone who forges the Host header. Tunnels made for
 * websites (ngrok, cloudflared, Codespaces) are recognised.
 */
const crypto = require('crypto')
const diagnostics = require('diagnostics_channel')
// The port people open. Never the prototype's own one behind the proxy, where
// every request looks local
const { port } = require('govuk-prototype-kit/lib/config').getConfig()

const HERE = 'x-content-editor-here'
const SECRET = crypto.randomUUID()
const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']
const LOCALHOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/
// Added by tunnels and hosting services, never by the kit's own proxy
const FORWARDED = /^(forwarded|via|x-forwarded-.*|x-real-ip|x-original-host|cf-.*)$/

const isLocal = req => req.socket.localPort === port && LOOPBACK.includes(req.socket.remoteAddress) &&
  LOCALHOST.test(req.headers.host || '') && !Object.keys(req.headers).some(h => FORWARDED.test(h))

diagnostics.subscribe('http.server.request.start', ({ request }) => {
  if (isLocal(request)) request.headers[HERE] = SECRET
})

const atThisComputer = req => req.headers[HERE] === SECRET

module.exports = { atThisComputer }
