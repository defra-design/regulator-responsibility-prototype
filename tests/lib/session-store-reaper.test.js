const fs = require('fs')
const os = require('os')
const path = require('path')
const FileStore = require('govuk-prototype-kit/lib/session-file-store')
require('../../app/lib/session-store-reaper')

// The patched set must write what the kit's get reads back, or every request
// garbles the session (kit 14.0.4 base64-encodes strings on disk).
test('a saved session reads back unchanged', done => {
  const store = new FileStore({ path: fs.mkdtempSync(path.join(os.tmpdir(), 'sessions-')) })
  const session = { cookie: { expires: '2099-01-01T00:00:00.000Z' }, data: { currentUser: { id: 'cs-tl-01' }, 'm3-allocations': { 636465: 'cs-tl-01' } } }
  store.set('x', session, err => {
    expect(err).toBeFalsy()
    store.get('x', (err2, read) => {
      expect(err2).toBeFalsy()
      expect(read).toEqual(session)
      done()
    })
  })
})
