// ============================================
// NOTES ROUTE HANDLERS
// ============================================
//
// Provides the add-note page for v2 case management.
//
// Exports: registerNotesRoutes(router)
//
// ============================================

function registerNotesRoutes (router) {

  // Store orgId in session at page load
  router.get('/notes/add', function (req, res) {
    if (req.query.orgId) {
      req.session.data['note-orgId'] = req.query.orgId
    }
    res.render('v2/notes/add')
  })

  // Submit: create note object, store in session, redirect with banner
  router.post('/notes/add', function (req, res) {
    var orgId = req.session.data['note-orgId']
    var now = new Date()
    var note = {
      id: 'note-' + Date.now(),
      orgId: orgId,
      date: now.toISOString().split('T')[0],
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }),
      subject: req.session.data['note-subject'],
      author: (req.session.data['currentUser'] && req.session.data['currentUser'].name) || 'Current user',
      body: req.session.data['note-body'],
      sentToProducer: req.session.data['note-send-to-producer'] === 'yes'
    }

    // Store in session array
    var sessionNotes = req.session.data['v2-session-notes'] || []
    sessionNotes.push(note)
    req.session.data['v2-session-notes'] = sessionNotes

    // Set success banner flag
    req.session.data['v2-note-banner'] = true

    // Clear form data
    delete req.session.data['note-subject']
    delete req.session.data['note-body']
    delete req.session.data['note-send-to-producer']
    delete req.session.data['note-orgId']

    res.redirect('/v2/organisation--sub-navigation_experiment?orgId=' + orgId + '&section=notes')
  })
}

module.exports = { registerNotesRoutes }
