/*
 * Render + change-detection for auto-snapshot.
 *
 * Fetches a page from the running dev server, normalises out the parts that
 * change for reasons other than a design edit, hashes the result, and
 * compares it to the last hash we recorded for that URL. Only a genuine
 * difference (or a brand-new URL) counts as "changed".
 *
 * Critical normalisation: the live page embeds the "Page versions" variants
 * modal (app/views/v3/includes/variants-modal.njk), whose contents grow every
 * time we write a snapshot. If we hashed that in, every snapshot would change
 * the page and trigger another snapshot — an infinite loop. We strip it, using
 * the same region match scripts/snapshot-folder.js uses.
 */

const fs = require('fs')
const path = require('path')
const http = require('http')
const https = require('https')
const crypto = require('crypto')

const CACHE_PATH = path.join(__dirname, '.hash-cache.json')
const REPO_ROOT = path.resolve(__dirname, '..', '..')
// Frozen stylesheets live under app/assets, which the Prototype Kit serves at
// /public — so snapshots can link a dated copy that survives later CSS edits.
const FROZEN_CSS_DIR = path.join(REPO_ROOT, 'app', 'assets', 'snapshot-css')
const LIVE_CSS_HREF = '/public/stylesheets/application.css'
const LIVE_CSS_PATH = '/public/stylesheets/application.css'

function fetchHtml (fullUrl) {
  return new Promise(function (resolve, reject) {
    const client = fullUrl.indexOf('https://') === 0 ? https : http
    const req = client.get(fullUrl, function (res) {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', function (c) { body += c })
      res.on('end', function () { resolve({ status: res.statusCode, body: body }) })
    })
    req.on('error', reject)
    req.setTimeout(15000, function () {
      req.destroy(new Error('Timed out fetching ' + fullUrl))
    })
  })
}

function normalize (html) {
  return html
    // Any snapshot banner (page or folder style) — defensive, not usually present live.
    .replace(/<!-- snapshot-banner -->[\s\S]*?<!-- \/snapshot-banner -->/g, '')
    .replace(/<div class="snapshot-banner"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, '')
    // The variants modal — grows with every snapshot, so it must not affect the hash.
    .replace(/<div class="govuk-modal-overlay" id="variants-modal-overlay"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*/g, '')
    // CSRF / nonce values, if any.
    .replace(/name="_csrf"\s+value="[^"]*"/g, 'name="_csrf"')
    .replace(/nonce="[^"]*"/g, 'nonce=""')
    // Whitespace noise.
    .replace(/\s+/g, ' ')
    .trim()
}

function hashContent (html) {
  return crypto.createHash('md5').update(normalize(html)).digest('hex')
}

function loadCache () {
  try {
    return JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'))
  } catch (e) {
    return {}
  }
}

function saveCache (cache) {
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n')
}

// Fetch each URL and decide whether it changed vs the recorded hash.
// Returns [{ url, status, hash, changed, error }].
async function checkUrls (urls, serverUrl) {
  const base = (serverUrl || 'http://localhost:3000').replace(/\/+$/, '')
  const cache = loadCache()
  const results = []
  for (const url of urls) {
    try {
      const res = await fetchHtml(base + url)
      if (res.status !== 200) {
        results.push({ url: url, status: res.status, changed: false })
        continue
      }
      const hash = hashContent(res.body)
      results.push({
        url: url,
        status: 200,
        hash: hash,
        changed: cache[url] !== hash
      })
    } catch (err) {
      results.push({ url: url, status: 0, changed: false, error: err.message })
    }
  }
  return results
}

// Persist the new hashes for URLs we successfully snapshotted.
function commitHashes (entries) {
  const cache = loadCache()
  for (const e of entries) {
    if (e.hash) cache[e.url] = e.hash
  }
  saveCache(cache)
}

// ---- CSS freeze -------------------------------------------------------
// Snapshots normally link the live stylesheet, so they restyle whenever the
// CSS changes. To make a snapshot a true visual record we freeze the compiled
// CSS: write it once under a content-addressed name and repoint the bundle's
// stylesheet link at that frozen copy.

function fetchCss (serverUrl) {
  const base = (serverUrl || 'http://localhost:3000').replace(/\/+$/, '')
  return fetchHtml(base + LIVE_CSS_PATH).then(function (res) {
    return res.status === 200 ? res.body : null
  })
}

// Write the compiled CSS to app/assets/snapshot-css/app-<date>.css and return
// its /public href. One file per day, overwritten on later edits that day, so
// a day of styling tweaks leaves a single frozen stylesheet rather than one per
// distinct hash. (Falls back to a content-addressed name if no date is given.)
function writeFrozenCss (cssBody, date) {
  const fullHash = crypto.createHash('md5').update(cssBody).digest('hex')
  const fileName = date ? ('app-' + date + '.css') : ('app-' + fullHash.slice(0, 8) + '.css')
  const dest = path.join(FROZEN_CSS_DIR, fileName)
  fs.mkdirSync(FROZEN_CSS_DIR, { recursive: true })
  fs.writeFileSync(dest, cssBody)
  return { href: '/public/snapshot-css/' + fileName, hash: fullHash }
}

// Repoint every captured page in a bundle from the live stylesheet to a frozen one.
function relinkBundleCss (bundleDir, frozenHref) {
  let count = 0
  let files
  try {
    files = fs.readdirSync(bundleDir)
  } catch (e) {
    return 0
  }
  for (const f of files) {
    if (!f.endsWith('.html')) continue
    const full = path.join(bundleDir, f)
    const html = fs.readFileSync(full, 'utf8')
    if (html.indexOf(LIVE_CSS_HREF) === -1) continue
    fs.writeFileSync(full, html.split(LIVE_CSS_HREF).join(frozenHref))
    count++
  }
  return count
}

function cssHash (cssBody) {
  return crypto.createHash('md5').update(cssBody).digest('hex')
}

module.exports = {
  fetchHtml: fetchHtml,
  normalize: normalize,
  hashContent: hashContent,
  checkUrls: checkUrls,
  commitHashes: commitHashes,
  loadCache: loadCache,
  saveCache: saveCache,
  fetchCss: fetchCss,
  writeFrozenCss: writeFrozenCss,
  relinkBundleCss: relinkBundleCss,
  cssHash: cssHash,
  CACHE_PATH: CACHE_PATH
}
