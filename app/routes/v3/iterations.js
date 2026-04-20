// ============================================
// ITERATION HISTORY ROUTES
// ============================================
// Serves the design iteration timeline page,
// static HTML snapshots, and screenshot images
// for GDS assessment evidence.
// ============================================

var path = require('path')
var version = 'v3'

function registerIterationRoutes (router) {

  // ------------------------------------------
  // GET /iterations — Timeline page
  // ------------------------------------------
  router.get('/iterations', function (req, res) {
    var manifestPath = path.join(__dirname, '..', '..', 'views', 'v3', 'iterations', 'manifest.json')
    delete require.cache[require.resolve(manifestPath)]
    var manifest = require(manifestPath)

    var iterations = (manifest.iterations || []).slice().reverse()

    res.render(version + '/iterations/timeline', {
      iterations: iterations,
      version: version
    })
  })

  // ------------------------------------------
  // GET /iterations/:folder/screenshots/:file — Serve screenshot PNG
  // ------------------------------------------
  router.get('/iterations/:folder/screenshots/:file', function (req, res) {
    var filePath = path.join(__dirname, '..', '..', 'views', 'v3', 'iterations',
      req.params.folder, 'screenshots', req.params.file)
    res.sendFile(filePath, function (err) {
      if (err) {
        res.status(404).send('Screenshot not found')
      }
    })
  })

  // ------------------------------------------
  // GET /iterations/:folder/:page — Serve static HTML snapshot
  // ------------------------------------------
  router.get('/iterations/:folder/:page', function (req, res) {
    var filePath = path.join(__dirname, '..', '..', 'views', 'v3', 'iterations',
      req.params.folder, req.params.page + '.html')
    res.sendFile(filePath, function (err) {
      if (err) {
        res.status(404).send('Archived page not found')
      }
    })
  })
}

module.exports = { registerIterationRoutes }
