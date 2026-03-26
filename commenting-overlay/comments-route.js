// Commenting overlay — API route
// Copy to: app/routes/comments.js
// Then add to app/routes.js: require("./routes/comments")

const govukPrototypeKit = require('govuk-prototype-kit')
const router = govukPrototypeKit.requests.setupRouter('/api/comments')
const fs = require('fs')
const path = require('path')

const COMMENTS_FILE = path.join(__dirname, '..', 'data', 'comments.json')

function readComments () {
  try {
    return JSON.parse(fs.readFileSync(COMMENTS_FILE, 'utf8'))
  } catch (e) {
    return {}
  }
}

function writeComments (data) {
  fs.writeFileSync(COMMENTS_FILE, JSON.stringify(data, null, 2) + '\n')
}

function stripQuery (url) {
  return (url || '').split('?')[0].replace(/\/$/, '') || '/'
}

router.get('/', function (req, res) {
  var page = stripQuery(req.query.page)
  var all = readComments()
  res.json(all[page] || [])
})

router.post('/', function (req, res) {
  var page = stripQuery(req.body.page)
  var comment = {
    id: req.body.id || 'c_' + Date.now(),
    author: req.body.author || 'Anonymous',
    text: req.body.text || '',
    xPercent: parseFloat(req.body.xPercent) || 0,
    yPercent: parseFloat(req.body.yPercent) || 0,
    createdAt: new Date().toISOString()
  }
  var all = readComments()
  if (!all[page]) all[page] = []
  all[page].push(comment)
  writeComments(all)
  res.json(comment)
})

router.delete('/:id', function (req, res) {
  var page = stripQuery(req.query.page)
  var all = readComments()
  if (all[page]) {
    all[page] = all[page].filter(function (c) { return c.id !== req.params.id })
    if (all[page].length === 0) delete all[page]
    writeComments(all)
  }
  res.json({ success: true })
})
