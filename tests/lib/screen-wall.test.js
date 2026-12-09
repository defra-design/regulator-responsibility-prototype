// The screen wall (app/lib/screen-wall.js, briefs/2026-12-08-screen-wall.md):
// a card never changes a stored session (S1, S10), the error-key rule (S12),
// "Changed since handoff" (S22) and marking refused while dirty (S19).
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFileSync } = require('child_process')
const kit = require.resolve('govuk-prototype-kit')
const express = require(require.resolve('express', { paths: [kit] }))
const session = require(require.resolve('express-session', { paths: [kit] }))
const FileStore = require('govuk-prototype-kit/lib/session-file-store')
const { autoStoreData } = require('govuk-prototype-kit/lib/session')
const { sandbox, errorKeysOf, dirty, changedSince, withFlag } = require('../../app/lib/screen-wall')

describe('card sandbox', () => {
  let server, base, dir
  beforeAll(done => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wall-sessions-'))
    const app = express()
    app.use(session({ secret: 't', resave: false, saveUninitialized: false, store: new FileStore({ path: dir }) }))
    app.use(autoStoreData)
    app.use(sandbox)
    app.get('/set', (req, res) => { req.session.data.who = 'viewer'; res.send('ok') })
    app.get('/card', (req, res) => { req.session.data.who = 'card'; res.send(JSON.stringify(res.locals.data)) })
    app.get('/go', (req, res) => res.redirect('/card'))
    server = app.listen(0, () => { base = 'http://127.0.0.1:' + server.address().port; done() })
  })
  afterAll(done => { server.close(done); fs.rmSync(dir, { recursive: true, force: true }) })

  const files = () => fs.readdirSync(dir).sort()
  const hash = () => files().map(f => crypto.createHash('sha1').update(fs.readFileSync(path.join(dir, f))).digest('hex')).join()

  test('a card request runs on its own query and never changes the stored session', async () => {
    const first = await fetch(base + '/set?words-edit=on')
    const cookie = first.headers.get('set-cookie').split(';')[0]
    await new Promise(resolve => setTimeout(resolve, 50))
    const before = hash()
    expect(files()).toHaveLength(1)

    const card = await fetch(base + '/card?_wall=1&tab=team', { headers: { cookie } })
    // The viewer's words-edit and who are not on the card; its own query is
    const locals = JSON.parse(await card.text())
    expect(locals).toEqual({ tab: 'team' })
    const go = await fetch(base + '/go?_wall=1', { headers: { cookie }, redirect: 'manual' })
    expect(go.headers.get('location')).toBe('/card?_wall=1')
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(hash()).toBe(before)

    // Control: the same request without the flag is saved
    await fetch(base + '/card', { headers: { cookie } })
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(hash()).not.toBe(before)
  })

  test('withFlag keeps the hash and never adds the flag twice', () => {
    expect(withFlag('/a?b=1#c')).toBe('/a?b=1&_wall=1#c')
    expect(withFlag('/a?_wall=1')).toBe('/a?_wall=1')
  })
})

describe('error keys', () => {
  test('keys named error, errors or *Error*, never a section or errorPrefix', () => {
    const words = { section: 'x', errors: { required: 'a' }, searchError: 'b', errorPrefix: 'c', errorSummaryTitle: 'd', note: { error: 'e' }, heading: 'f' }
    expect(errorKeysOf('v4/x/page', words).map(e => e.key)).toEqual(['v4/x/page#errors.required', 'v4/x/page#searchError', 'v4/x/page#note.error'])
  })
  test('every key in a words file named for errors', () => {
    expect(errorKeysOf('v4/x/assign-error-text', { section: 'x', empty: { one: 'a' }, many: 'b' }).map(e => e.key))
      .toEqual(['v4/x/assign-error-text#empty.one', 'v4/x/assign-error-text#many'])
  })
})

describe('ready marks', () => {
  let repo
  const git = (...args) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: repo }).toString().trim()
  beforeAll(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), 'wall-git-'))
    git('init', '-q')
    fs.writeFileSync(path.join(repo, 'a.content.md'), 'one\n')
    fs.writeFileSync(path.join(repo, 'b.content.md'), 'one\n')
    git('add', '.')
    git('commit', '-qm', 'one')
  })
  afterAll(() => fs.rmSync(repo, { recursive: true, force: true }))

  test('marking is refused while a words file has uncommitted changes (S19)', async () => {
    expect(await dirty(['a.content.md'], repo)).toBe(false)
    fs.writeFileSync(path.join(repo, 'a.content.md'), 'two\n')
    expect(await dirty(['a.content.md'], repo)).toBe(true)
    expect(await dirty(['b.content.md'], repo)).toBe(false)
    git('checkout', '--', 'a.content.md')
  })

  test('changed since handoff: any words file different from the marked commit (S22)', async () => {
    const marked = git('rev-parse', 'HEAD')
    expect(await changedSince(marked, ['a.content.md', 'b.content.md'], repo)).toBe(false)
    fs.writeFileSync(path.join(repo, 'b.content.md'), 'two\n')
    expect(await changedSince(marked, ['a.content.md', 'b.content.md'], repo)).toBe(true)
    git('commit', '-qam', 'two')
    expect(await changedSince(marked, ['b.content.md'], repo)).toBe(true)
    expect(await changedSince(marked, ['a.content.md'], repo)).toBe(false)
    expect(await changedSince(git('rev-parse', 'HEAD'), ['b.content.md'], repo)).toBe(false)
    expect(await changedSince('0000000000000000000000000000000000000000', ['a.content.md'], repo)).toBe(true)
  })
})
