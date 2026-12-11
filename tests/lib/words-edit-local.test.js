const http = require('http')
const { atThisComputer } = require('../../app/lib/words-edit-local')

// The prototype, and the kit's proxy in front of it, which sends every header
// on but changes the Host to the prototype's own
const listen = handler => new Promise(resolve => { const s = http.createServer(handler).listen(0, '0.0.0.0', () => resolve(s)) })
let app, proxy
beforeAll(async () => {
  app = await listen((req, res) => res.end(String(atThisComputer(req))))
  proxy = await listen((req, res) => {
    const headers = { ...req.headers, host: 'localhost:' + app.address().port }
    http.get({ port: app.address().port, headers }, r => r.pipe(res))
  })
})
afterAll(() => { app.close(); proxy.close() })

const ask = (server, headers = {}, host = '127.0.0.1') => new Promise((resolve, reject) => {
  const port = server().address().port
  http.get({ host, port, headers: { host: 'localhost:' + port, ...headers } }, res => {
    let body = ''
    res.on('data', d => { body += d }).on('end', () => resolve(body))
  }).on('error', reject)
})
// This computer's own address on the network: a request to it does not come from 127.0.0.1
const network = Object.values(require('os').networkInterfaces()).flat().find(a => a.family === 'IPv4' && !a.internal)

describe.each([['straight to the prototype', () => app], ["through the kit's proxy", () => proxy]])('words edit, %s', (name, server) => {
  test('on for someone at this computer', async () => expect(await ask(server)).toBe('true'))
  test.each([
    ['a tunnel with its own address', { host: 'abc.ngrok.app' }],
    ['a tunnel that rewrites the Host', { 'x-forwarded-for': '203.0.113.5' }],
    ['Codespaces', { 'x-forwarded-host': 'name-3000.app.github.dev' }],
    ['cloudflared', { 'cf-connecting-ip': '203.0.113.5' }],
    ['another website pointed at this computer', { host: 'evil.example' }],
    ['someone who sends the header themselves', { 'x-content-editor-away': '' }]
  ])('off for %s', async (who, headers) => expect(await ask(server, headers)).toBe('false'))
  ;(network ? test : test.skip)('off for another computer on the network, even with a forged Host', async () => {
    expect(await ask(server, {}, network.address)).toBe('false')
  })
})

test('off when Node did not report the request', () => {
  expect(atThisComputer({ socket: { remoteAddress: '127.0.0.1' }, headers: { host: 'localhost:3000' } })).toBe(false)
})
