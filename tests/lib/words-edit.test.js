const fs = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const { setValue, save, isLocal, finish } = require('../../app/lib/words-edit')
const pageContent = require('../../app/lib/page-content')

const FILE = `---
# A comment at the top
section: Cancel reasons
legend: "Why are you cancelling {orgName}'s {document}?"
hint: ""
options:
  # The first reason
  incorrect-signer:
    label: Not signed by correct person
    hint: Name entered is not an approved or delegated person
  submitted-early:
    label: "{Producer} can meet recycling obligations"
submissionStatus:
  Not submitted: Not submitted
  "Late": Late
body: |-
  Line one
  Line two
# After the body
last: End
---
Notes below the words stay too.
`
const read = text => yaml.load(/^---\n([\s\S]*?)\n---/.exec(text)[1], { schema: yaml.FAILSAFE_SCHEMA })

describe('words edit: setValue', () => {
  test.each([
    [['section'], 'Why you are cancelling'],
    [['options', 'incorrect-signer', 'label'], 'Wrong person signed'],
    [['options', 'submitted-early', 'label'], '{Producer} can: meet "obligations" # now'],
    [['submissionStatus', 'Not submitted'], 'Not sent'],
    [['submissionStatus', 'Late'], 'Late'],
    [['body'], 'One line now'],
    [['last'], 'Two\nlines'],
    [['hint'], '']
  ])('%j becomes %j and nothing else changes', (keys, value) => {
    const next = setValue(FILE, keys, value)
    const expected = read(FILE)
    keys.slice(0, -1).reduce((o, k) => o[k], expected)[keys[keys.length - 1]] = value
    expect(read(next)).toEqual(expected)
    // Comments and the notes below the words are kept
    for (const kept of ['# A comment at the top', '  # The first reason', '# After the body', 'Notes below the words stay too.']) {
      expect(next).toContain(kept)
    }
  })

  test('a key that is not there is refused', () => {
    expect(() => setValue(FILE, ['options', 'nope', 'label'], 'x')).toThrow('No key')
    expect(() => setValue(FILE, ['label'], 'x')).toThrow('No key')
  })
})

describe('words edit: save', () => {
  const name = 'v4/zz-words-edit-test'
  const file = pageContent.fileFor(name)
  beforeEach(() => fs.writeFileSync(file, FILE))
  afterAll(() => fs.rmSync(file, { force: true }))

  test('writes the value into a copy of a words file', () => {
    save(name, ['options', 'incorrect-signer', 'label'], 'Signed by: "someone else"')
    expect(read(fs.readFileSync(file, 'utf8')).options['incorrect-signer'].label).toBe('Signed by: "someone else"')
  })

  test('refuses a group, a missing key, and anything outside v4 words files', () => {
    expect(() => save(name, ['options'], 'x')).toThrow()
    expect(() => save(name, ['missing'], 'x')).toThrow()
    expect(() => save('v4/../../routes', ['x'], 'x')).toThrow('Not a v4 words file')
    expect(() => save('v3/anything', ['x'], 'x')).toThrow('Not a v4 words file')
    expect(fs.readFileSync(file, 'utf8')).toBe(FILE)
  })
})

describe('words edit: only from this computer', () => {
  const req = (remoteAddress, host, origin) => ({ socket: { remoteAddress }, headers: { host, origin } })
  test.each([
    [req('127.0.0.1', 'localhost:3000', 'http://localhost:3000'), true],
    [req('::1', 'localhost:3000', 'http://localhost:3000'), true],
    [req('127.0.0.1', 'localhost:2950', 'http://localhost:3000'), true],
    [req('127.0.0.1', 'localhost:3000', 'http://localhost.evil.example'), false],
    [req('127.0.0.1', 'localhost:3000', 'https://localhost:3000'), false],
    [req('10.0.0.5', 'localhost:3000', 'http://localhost:3000'), false],
    [req('127.0.0.1', 'localhost:3000', 'http://evil.example'), false],
    [req('127.0.0.1', 'localhost:3000', undefined), false],
    [req('127.0.0.1', 'defra-regulator-tooling.herokuapp.com', 'http://defra-regulator-tooling.herokuapp.com'), false]
  ])('request %#', (r, ok) => expect(isLocal(r)).toBe(ok))
})

describe('words edit: marks on the page', () => {
  test('are taken out of attributes and the title, and each marked value is described', () => {
    const name = 'v4/certificates-of-compliance/includes/status-tags'
    let html
    pageContent.middleware({ path: '/v4/x' }, {}, () => {
      pageContent.store().editing = true
      const words = pageContent.pageContent(name).submissionStatus.Pending
      html = `<html><head><title>${words}</title></head><body><a aria-label="${words}">${words}</a></body></html>`
    })
    const out = finish(html, { [name]: ['v4/a', 'v4/b'] })
    expect(out).toContain('<title>Pending</title>')
    expect(out).toContain('aria-label="Pending"')
    const data = JSON.parse(/<script type="application\/json" id="app-words-edit-data">(.*?)<\/script>/.exec(out)[1])
    expect(Object.values(data)).toEqual([{ name, keys: ['submissionStatus', 'Pending'], file: name + '.content.md', words: 'Pending', usedOn: ['/v4/a', '/v4/b'] }])
  })

  test('are never added outside edit mode, nor to empty words', () => {
    pageContent.middleware({ path: '/v4/x' }, {}, () => {
      expect(pageContent.pageContent('v4/certificates-of-compliance/includes/status-tags').submissionStatus.Pending).toBe('Pending')
      pageContent.store().editing = true
      expect(pageContent.pageContent('v4/certificates-of-compliance/cancel-certificate').hint).toBe('')
    })
  })
})

describe('words edit: never on Heroku', () => {
  test('no routes, no switch and no marks when DYNO is set', () => {
    const { routes, middleware } = require('../../app/lib/words-edit')
    process.env.DYNO = 'web.1'
    try {
      const registered = []
      routes({ post: p => registered.push(p) })
      expect(registered).toEqual([])
      const res = { locals: {} }
      let called = false
      middleware({ method: 'GET', path: '/v4/x', session: { data: { 'words-edit': 'on' } } }, res, () => { called = true })
      expect(called).toBe(true)
      expect(res.locals.wordsEdit).toBeUndefined()
    } finally {
      delete process.env.DYNO
    }
  })
})
