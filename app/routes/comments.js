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

function sanitiseString (str, maxLength) {
  if (typeof str !== 'string') return ''
  return str
    .slice(0, maxLength || 1000)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// GET comments for a page
router.get('/', function (req, res) {
  var page = stripQuery(req.query.page)
  var all = readComments()
  res.json(all[page] || [])
})

// POST a new comment
router.post('/', function (req, res) {
  var page = stripQuery(req.body.page)
  var comment = {
    id: 'c_' + Date.now(),
    author: sanitiseString(req.body.author, 100) || 'Anonymous',
    text: sanitiseString(req.body.text, 2000),
    xPercent: Math.min(Math.max(parseFloat(req.body.xPercent) || 0, 0), 100),
    yPercent: Math.min(Math.max(parseFloat(req.body.yPercent) || 0, 0), 100),
    createdAt: new Date().toISOString()
  }

  var all = readComments()
  if (!all[page]) {
    all[page] = []
  }
  all[page].push(comment)
  writeComments(all)
  res.json(comment)
})

// DELETE a comment
router.delete('/:id', function (req, res) {
  var page = stripQuery(req.query.page)
  var all = readComments()

  if (all[page]) {
    all[page] = all[page].filter(function (c) { return c.id !== req.params.id })
    if (all[page].length === 0) {
      delete all[page]
    }
    writeComments(all)
  }

  res.json({ success: true })
})
