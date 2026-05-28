// ============================================
// WORKSPACE GUI — routes (read-only, Phase 1)
// ============================================
// A dev-only screen for managing iterations against main (the source of
// truth). Read-only for now: it shows the dashboard and PR-style review.
// Apply actions (push/pull/new/retire) come in a later phase.
//
// All logic lives in app/lib/iterations.js; these routes only fetch data
// and render Nunjucks views (no HTML built in routes — house rule).

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter()
const iterations = require('../lib/iterations')

// Dev-tooling only — never expose on a hosted/production build.
function devOnly (req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('error', {
      error: 'Not found',
      message: 'The Workspace is a local development tool.'
    })
  }
  next()
}

// Dashboard — main + every capability with its iterations and drift summary.
router.get('/workspace', devOnly, function (req, res) {
  res.render('workspace/dashboard', {
    main: iterations.mainSummary(),
    capabilities: iterations.listCapabilities()
  })
})

// Review — PR-style before/after for one iteration's files vs main.
router.get('/workspace/review/:capability', devOnly, function (req, res) {
  const capability = req.params.capability
  const statuses = iterations.diffIteration(capability)
  if (statuses.length === 0) {
    return res.status(404).render('error', {
      error: 'Iteration not found',
      message: 'No capability folder named "' + capability + '" was found.'
    })
  }

  // Attach a line diff to each differing file so the template can render it.
  const files = statuses.map(function (f) {
    if (f.status === 'differs') {
      return Object.assign({}, f, { diff: iterations.fileDiff(capability, f.rel) })
    }
    return f
  })

  res.render('workspace/review', {
    capability: capability,
    files: files,
    summary: iterations.summarise(statuses)
  })
})

module.exports = router
