const http = require('http')
const net = require('net')
// The proxy the kit itself uses, through browser-sync
const httpProxy = require(require.resolve('http-proxy', { paths: [require.resolve('govuk-prototype-kit/package.json')] }))

const listen = server => new Promise(resolve => server.listen(0, '0.0.0.0', () => resolve(server)))
const portOf = server => server.address().port
// This computer's own address on the network: a request to it does not come from 127.0.0.1
const network = Object.values(require('os').networkInterfaces()).flat().find(a => a.family === 'IPv4' && !a.internal)

// The people's port is the proxy's, or the prototype's own when the proxy is off
describe.each([['straight to the prototype', false], ["through the kit's proxy", true]])('words edit, %s', (name, proxied) => {
  let app, proxy, front, atThisComputer, saved
  beforeAll(async () => {
    app = await listen(http.createServer((req, res) => {
      if (req.url === '/save' && atThisComputer(req)) saved = true
      res.end(String(atThisComputer(req)))
    }))
    proxy = httpProxy.createProxyServer({ target: 'http://127.0.0.1:' + portOf(app), changeOrigin: true, ws: true }).on('error', () => {})
    front = proxied ? await listen(http.createServer((req, res) => proxy.web(req, res)).on('upgrade', (...args) => proxy.ws(...args))) : app
    const before = process.env.PORT
    process.env.PORT = String(portOf(front))
    jest.isolateModules(() => { ({ atThisComputer } = require('../../app/lib/words-edit-local')) })
    if (before === undefined) delete process.env.PORT
    else process.env.PORT = before
  })
  beforeEach(() => { saved = false })
  afterAll(() => { proxy.close(); app.closeAllConnections(); app.close(); front.closeAllConnections(); front.close() })

  const ask = (headers = {}, host = '127.0.0.1', port = portOf(front)) => new Promise((resolve, reject) => {
    http.get({ host, port, headers: { host: 'localhost:' + port, ...headers } }, res => {
      let body = ''
      res.on('data', d => { body += d }).on('end', () => resolve(body))
    }).on('error', reject)
  })
  const raw = (lines, host = '127.0.0.1') => new Promise(resolve => {
    const socket = net.connect(portOf(front), host, () => socket.write(lines.join('\r\n')))
    let got = ''
    socket.on('data', d => { got += d }).on('error', () => {}).on('close', () => resolve(got))
    setTimeout(() => socket.destroy(), 500)
  })
  const local = () => 'Host: localhost:' + portOf(front)

  test('on for someone at this computer', async () => {
    expect(await ask()).toBe('true')
    expect(await ask({ host: '127.0.0.1:' + portOf(front) })).toBe('true')
    await raw(['POST /save HTTP/1.1', local(), 'Content-Length: 0', '', ''])
    expect(saved).toBe(true)
  })
  test.each([
    ['a tunnel with its own address', { host: 'abc.ngrok.app' }],
    ['a tunnel that rewrites the Host', { 'x-forwarded-for': '203.0.113.5' }],
    ['Codespaces', { 'x-forwarded-host': 'name-3000.app.github.dev' }],
    ['cloudflared', { 'cf-connecting-ip': '203.0.113.5' }],
    ['another website pointed at this computer', { host: 'evil.example' }],
    ['someone who guesses the mark', { host: 'evil.example', 'x-content-editor-here': '1' }]
  ])('off for %s', async (who, headers) => expect(await ask(headers)).toBe('false'))

  const NETWORK = network ? test : test.skip
  NETWORK('off for another computer on the network, even with a forged Host', async () => {
    expect(await ask({}, network.address)).toBe('false')
  })
  // The proxy sends the body of the first request on as a second request, which Node never reports as it arrives
  test.each(['OPTIONS', 'DELETE'])('off for a save hidden inside the body of a %s', async method => {
    const hidden = ['POST /save HTTP/1.1', local(), 'Content-Length: 0', '', ''].join('\r\n')
    await raw([method + ' /x HTTP/1.1', 'Host: abc.ngrok.app', 'X-Forwarded-For: 203.0.113.5', 'Transfer-Encoding: chunked', 'Connection: upgrade', '',
      hidden.length.toString(16), hidden, '0', '', ''])
    expect(saved).toBe(false)
  })
  // Node does not report a request to upgrade the connection
  test('off for a page asked for as a WebSocket', async () => {
    expect(await raw(['GET / HTTP/1.1', 'Host: abc.ngrok.app', 'Connection: Upgrade', 'Upgrade: websocket', '', ''])).not.toMatch(/true/)
  })
  if (proxied) test('off at the prototype\'s own port, behind the proxy', async () => expect(await ask({}, '127.0.0.1', portOf(app))).toBe('false'))
})

test('off when Node did not report the request', () => {
  const { atThisComputer } = require('../../app/lib/words-edit-local')
  expect(atThisComputer({ socket: { remoteAddress: '127.0.0.1' }, headers: { host: 'localhost:3000' } })).toBe(false)
})
