// ============================================
// SCENARIOS SCAFFOLDER
// ============================================
// Walks each CoC feature folder under app/views/v3/certificates-of-compliance/
// and makes sure every page .njk file has a stub entry in that feature's
// scenarios.json. Never overwrites existing content. Flags entries for
// pages that no longer exist on disk with "_status": "page-removed".
//
// Runs on require() from app/routes/v3/scenarios.js at server boot, and is
// also callable directly: `node scripts/scaffold-scenarios.js`.
// ============================================

const fs = require('fs')
const path = require('path')

const COC_ROOT = path.join(__dirname, '..', 'app', 'views', 'v3', 'certificates-of-compliance')
const CASEWORKING_ROOT = path.join(__dirname, '..', 'app', 'views', 'v3', 'caseworking')

// Features that physically live under v3/caseworking/ but still use the
// scenario system (moved out of certificates-of-compliance/). Only these
// caseworking folders are scaffolded — the rest of caseworking/ never used
// scenario docs.
const CASEWORKING_FEATURES = new Set(['dashboard', 'branding', 'historical-certificates'])

// Folders under the CoC root we don't scaffold scenario docs for.
const SKIP_FEATURES = new Set(['exploration'])

// .njk files we don't create page entries for.
function shouldScaffoldFile (filename) {
  if (!filename.endsWith('.njk')) return false
  if (filename === 'scenario.njk') return false
  if (filename.startsWith('email-')) return false
  return true
}

function emptyFeatureDoc () {
  return {
    journey: {
      title: '',
      scenarios: [],
      userNeed: '',
      inScope: [],
      outOfScope: [],
      additionalConsiderations: [],
      continueHref: ''
    },
    pages: {}
  }
}

function emptyPageEntry () {
  return { title: '', purpose: '', requirements: [] }
}

function pageKeysOnDisk (featureDir) {
  const keys = []
  for (const entry of fs.readdirSync(featureDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    if (!shouldScaffoldFile(entry.name)) continue
    keys.push(entry.name.replace(/\.njk$/, ''))
  }
  return keys
}

// Scaffold a single feature folder. Pushes the feature name to `scaffolded`
// when the file changed, or an error to `errors` on a broken JSON file.
function scaffoldFeature (featureDir, featureName, scaffolded, errors) {
  const jsonPath = path.join(featureDir, 'scenarios.json')

  let doc
  if (fs.existsSync(jsonPath)) {
    try {
      doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
    } catch (e) {
      errors.push({ feature: featureName, error: e.message })
      return // never clobber a broken file
    }
  } else {
    doc = emptyFeatureDoc()
  }

  doc.pages = doc.pages || {}

  const liveKeys = pageKeysOnDisk(featureDir)
  let changed = !fs.existsSync(jsonPath) // new file → must write

  // Add missing stubs.
  for (const key of liveKeys) {
    if (!(key in doc.pages)) {
      doc.pages[key] = emptyPageEntry()
      changed = true
    } else if (doc.pages[key]._status === 'page-removed') {
      // File came back — clear the removed flag but keep any content.
      delete doc.pages[key]._status
      changed = true
    }
  }

  // Flag orphans.
  for (const key of Object.keys(doc.pages)) {
    if (!liveKeys.includes(key) && doc.pages[key]._status !== 'page-removed') {
      doc.pages[key]._status = 'page-removed'
      changed = true
    }
  }

  if (changed) {
    fs.writeFileSync(jsonPath, JSON.stringify(doc, null, 2) + '\n')
    scaffolded.push(featureName)
  }
}

function scaffold () {
  const scaffolded = []
  const errors = []

  // CoC root: every feature folder (minus skips).
  if (fs.existsSync(COC_ROOT)) {
    for (const feature of fs.readdirSync(COC_ROOT, { withFileTypes: true })) {
      if (!feature.isDirectory()) continue
      if (SKIP_FEATURES.has(feature.name)) continue
      scaffoldFeature(path.join(COC_ROOT, feature.name), feature.name, scaffolded, errors)
    }
  }

  // Caseworking root: only the named features that use scenario docs.
  for (const feature of CASEWORKING_FEATURES) {
    const featureDir = path.join(CASEWORKING_ROOT, feature)
    if (fs.existsSync(featureDir)) {
      scaffoldFeature(featureDir, feature, scaffolded, errors)
    }
  }

  return { scaffolded, errors }
}

// If called directly: report results to stdout.
if (require.main === module) {
  const { scaffolded, errors } = scaffold()
  if (scaffolded.length) console.log('[scenarios] scaffolded:', scaffolded.join(', '))
  if (errors.length) {
    console.warn('[scenarios] parse errors:')
    for (const e of errors) console.warn('  -', e.feature, '→', e.error)
    process.exitCode = 1
  }
  if (!scaffolded.length && !errors.length) console.log('[scenarios] no changes')
}

module.exports = { scaffold, COC_ROOT, CASEWORKING_ROOT, CASEWORKING_FEATURES }
