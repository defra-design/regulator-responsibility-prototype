// The kit's file session store reads every session file on every save to find
// expired ones. Crawlers and scripts make a new session per request, so on a
// long-running dyno that is tens of thousands of files read per page. This
// keeps the kit's store but clears expired sessions in the background, at most
// every 10 minutes. Patched from app code so it survives npm installs.
const fs = require('fs/promises')
const path = require('path')
const FileStore = require('govuk-prototype-kit/lib/session-file-store')

const REAP_EVERY_MS = 10 * 60 * 1000
let lastReap = 0

// Kit 14.0.4 stores every string in a session file as base64 and decodes on
// read, so this patched set must encode the same way or each read garbles it.
const encode = (key, value) => typeof value === 'string' ? Buffer.from(value).toString('base64') : value
const decode = (key, value) => typeof value === 'string' ? Buffer.from(value, 'base64').toString() : value

async function reap (dir) {
  let files
  try { files = await fs.readdir(dir) } catch (err) { return }
  const now = Date.now()
  for (const file of files) {
    const filename = path.join(dir, file)
    try {
      const session = JSON.parse(await fs.readFile(filename, 'utf8'), decode)
      const expires = session && session.cookie && session.cookie.expires
      if (expires && new Date(expires).valueOf() < now) await fs.rm(filename, { force: true })
    } catch (err) {
      await fs.rm(filename, { force: true }) // broken session, as the kit does
    }
  }
}

FileStore.prototype.set = async function (sessionId, session, callback = () => {}) {
  if (Date.now() - lastReap > REAP_EVERY_MS) {
    lastReap = Date.now()
    reap(this.path)
  }
  try {
    await fs.mkdir(this.path, { recursive: true })
    await fs.writeFile(path.join(this.path, sessionId + '.json'), JSON.stringify(session, encode))
    callback()
  } catch (err) {
    callback(err)
  }
}
