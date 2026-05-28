// ============================================
// WORKSPACE GUI — routes
// ============================================
// A dev-only screen for managing iterations against main (the source of
// truth): a dashboard, a PR-style review, hunk-level push/pull, and a
// "new iteration" scaffold.
//
// An iteration is identified by its root path under certificates-of-compliance/:
//   - a flat capability folder (e.g. "allocation")            → root = capability
//   - a marker iteration sub-folder (e.g. "allocation/v2")    → root = capability/iteration
//
// All logic lives in app/lib/iterations.js; these routes only fetch data and
// render Nunjucks views (no HTML built in routes — house rule).

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()
const iterations = require('../lib/iterations')

function devOnly (req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('error', { error: 'Not found', message: 'The Workspace is a local development tool.' })
  }
  next()
}

function takeApplyResult (req) {
  const r = req.session.data['workspace-apply-result']
  if (r) delete req.session.data['workspace-apply-result']
  return r
}

function cleanList (val) {
  if (!val) return []
  if (!Array.isArray(val)) val = [val]
  return val.filter(function (v) { return v && v !== '_unchecked' })
}

function groupHunks (hunkTokens) {
  const byFile = {}
  hunkTokens.forEach(function (tok) {
    const sep = tok.lastIndexOf('::')
    if (sep === -1) return
    const rel = tok.slice(0, sep)
    if (!byFile[rel]) byFile[rel] = []
    byFile[rel].push(tok.slice(sep + 2))
  })
  return byFile
}

// Dashboard — main + every capability with its iterations and drift summary.
router.get('/workspace', devOnly, function (req, res) {
  res.render('workspace/dashboard', {
    main: iterations.mainSummary(),
    capabilities: iterations.listCapabilities()
  })
})

// New iteration — form.
router.get('/workspace/new', devOnly, function (req, res) {
  res.render('workspace/new', {
    capabilities: iterations.listCapabilities(),
    mainPages: iterations.listMainPages(),
    prefillCapability: req.query.capability || '',
    error: takeApplyResult(req)
  })
})

// New iteration — create.
router.post('/workspace/new', devOnly, function (req, res) {
  const capability = (req.body['capability-existing'] === '__new__'
    ? req.body['capability-new']
    : req.body['capability-existing'] || req.body['capability-new'] || '').trim()
  const iteration = (req.body.iteration || '').trim()
  const pages = cleanList(req.body.pages)
  try {
    const result = iterations.scaffoldIteration(capability, iteration, pages)
    req.session.data['workspace-apply-result'] = {
      ok: true,
      created: true,
      root: result.root,
      copied: result.copied
    }
    res.redirect('/workspace/review/' + encodeURIComponent(result.capability) + '/' + encodeURIComponent(result.iteration))
  } catch (err) {
    req.session.data['workspace-apply-result'] = { ok: false, message: err.message }
    res.redirect('/workspace/new?capability=' + encodeURIComponent(capability))
  }
})

// Review — shared renderer for flat and nested iterations.
function renderReview (req, res, capability, root) {
  const statuses = iterations.diffIteration(capability, root)
  if (statuses.length === 0 && root === capability) {
    return res.status(404).render('error', { error: 'Iteration not found', message: 'No folder "' + root + '" was found.' })
  }
  const files = statuses.map(function (f) {
    if (f.status === 'differs') return Object.assign({}, f, { segments: iterations.fileHunks(capability, f.rel, root) })
    return f
  })
  res.render('workspace/review', {
    capability: capability,
    root: root,
    files: files,
    summary: iterations.summarise(statuses),
    applyResult: takeApplyResult(req)
  })
}

router.get('/workspace/review/:capability/:iteration', devOnly, function (req, res) {
  renderReview(req, res, req.params.capability, req.params.capability + '/' + req.params.iteration)
})
router.get('/workspace/review/:capability', devOnly, function (req, res) {
  renderReview(req, res, req.params.capability, req.params.capability)
})

// Apply selected hunks (+ whole new files) in a direction. Two-step confirm.
router.post('/workspace/apply', devOnly, function (req, res) {
  const capability = req.body.capability
  const root = req.body.root || capability
  const direction = req.body.direction === 'pull' ? 'pull' : 'push'
  const hunkTokens = cleanList(req.body.hunk)
  const newFiles = cleanList(req.body.file)
  const byFile = groupHunks(hunkTokens)
  const fileWithHunks = Object.keys(byFile)
  const backUrl = '/workspace/review/' + root.split('/').map(encodeURIComponent).join('/')

  if (!capability || (hunkTokens.length === 0 && newFiles.length === 0)) {
    req.session.data['workspace-apply-result'] = { ok: false, message: 'Nothing was selected to apply.' }
    return res.redirect(backUrl)
  }

  if (!req.body.confirm) {
    return res.render('workspace/confirm', {
      capability: capability,
      root: root,
      direction: direction,
      hunkTokens: hunkTokens,
      newFiles: newFiles,
      filesSummary: fileWithHunks.map(function (rel) { return { rel: rel, hunks: byFile[rel].length } }),
      hunkCount: hunkTokens.length
    })
  }

  const results = []
  fileWithHunks.forEach(function (rel) {
    results.push(iterations.applyHunks(capability, rel, direction, byFile[rel], root))
  })
  newFiles.forEach(function (rel) {
    results.push(iterations.applyFiles(capability, [rel], direction, root)[0])
  })
  const applied = results.filter(function (r) { return r && r.ok })
  const failed = results.filter(function (r) { return r && !r.ok })
  req.session.data['workspace-apply-result'] = {
    ok: failed.length === 0,
    direction: direction,
    applied: applied.map(function (r) { return r.rel }),
    failed: failed
  }
  res.redirect(backUrl)
})

module.exports = router
