// Spatial commenting overlay
(function () {
  'use strict'

  var pagePath = window.location.pathname.replace(/\/$/, '') || '/'
  var comments = []
  var commentingMode = false
  var activeCommentId = null
  var previewPin = null

  // DOM elements
  var toggle = document.getElementById('comments-toggle')
  var toggleLabel = document.getElementById('comments-toggle-label')
  var countBadge = document.getElementById('comments-count')
  var captureOverlay = document.getElementById('comments-capture-overlay')
  var pinContainer = document.getElementById('comments-pin-container')
  var formPanel = document.getElementById('comments-form-panel')
  var detailPanel = document.getElementById('comments-detail-panel')
  var authorInput = document.getElementById('comment-author')
  var textInput = document.getElementById('comment-text')
  var xInput = document.getElementById('comment-x')
  var yInput = document.getElementById('comment-y')

  if (!toggle) return

  // Restore author name from localStorage
  var savedAuthor = localStorage.getItem('comments-author')
  if (savedAuthor) {
    authorInput.value = savedAuthor
  }

  // Load comments for this page
  function loadComments () {
    fetch('/api/comments?page=' + encodeURIComponent(pagePath))
      .then(function (r) { return r.json() })
      .then(function (data) {
        comments = data
        updateCount()
        renderPins()
      })
      .catch(function () { comments = [] })
  }

  // Update the count badge
  function updateCount () {
    if (comments.length > 0) {
      countBadge.textContent = comments.length
      countBadge.style.display = ''
    } else {
      countBadge.style.display = 'none'
    }
  }

  // Render all pins
  function renderPins () {
    pinContainer.innerHTML = ''
    comments.forEach(function (comment, index) {
      var pin = document.createElement('button')
      pin.className = 'comments-pin'
      pin.type = 'button'
      pin.textContent = index + 1
      pin.style.left = (comment.xPercent / 100) * document.documentElement.scrollWidth + 'px'
      pin.style.top = (comment.yPercent / 100) * document.documentElement.scrollHeight + 'px'
      pin.setAttribute('aria-label', 'Comment ' + (index + 1) + ' by ' + comment.author)
      pin.dataset.id = comment.id
      pin.addEventListener('click', function (e) {
        e.stopPropagation()
        showDetail(comment)
      })
      pinContainer.appendChild(pin)
    })
  }

  // Toggle commenting mode
  function toggleMode () {
    commentingMode = !commentingMode
    document.body.classList.toggle('comments-mode-active', commentingMode)
    toggle.classList.toggle('comments-toggle--active', commentingMode)
    toggle.setAttribute('aria-pressed', commentingMode.toString())
    toggleLabel.textContent = commentingMode ? 'Exit comments' : 'Comments'

    if (!commentingMode) {
      closeAllPanels()
      removePreviewPin()
    }
  }

  // Close all panels
  function closeAllPanels () {
    formPanel.classList.remove('comments-panel--open')
    detailPanel.classList.remove('comments-panel--open')
    activeCommentId = null
  }

  // Remove preview pin
  function removePreviewPin () {
    if (previewPin && previewPin.parentNode) {
      previewPin.parentNode.removeChild(previewPin)
    }
    previewPin = null
  }

  // Show the add-comment form
  function showForm (xPercent, yPercent) {
    closeAllPanels()

    // Place a preview pin
    removePreviewPin()
    previewPin = document.createElement('div')
    previewPin.className = 'comments-pin comments-pin--preview'
    previewPin.style.left = (xPercent / 100) * document.documentElement.scrollWidth + 'px'
    previewPin.style.top = (yPercent / 100) * document.documentElement.scrollHeight + 'px'
    previewPin.textContent = '?'
    pinContainer.appendChild(previewPin)

    xInput.value = xPercent
    yInput.value = yPercent
    textInput.value = ''
    formPanel.classList.add('comments-panel--open')
    textInput.focus()
  }

  // Show comment detail
  function showDetail (comment) {
    closeAllPanels()
    activeCommentId = comment.id

    var date = new Date(comment.createdAt)
    var dateStr = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    var timeStr = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

    document.getElementById('comments-detail-meta').textContent = comment.author + ' — ' + dateStr + ' at ' + timeStr
    document.getElementById('comments-detail-text').textContent = comment.text
    detailPanel.classList.add('comments-panel--open')
  }

  // Save a new comment
  function saveComment () {
    var author = authorInput.value.trim() || 'Anonymous'
    var text = textInput.value.trim()
    if (!text) return

    localStorage.setItem('comments-author', author)

    var body = {
      page: pagePath,
      id: 'c_' + Date.now(),
      author: author,
      text: text,
      xPercent: parseFloat(xInput.value),
      yPercent: parseFloat(yInput.value)
    }

    fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (r) { return r.json() })
      .then(function (saved) {
        comments.push(saved)
        updateCount()
        renderPins()
        closeAllPanels()
        removePreviewPin()
      })
  }

  // Delete a comment
  function deleteComment () {
    if (!activeCommentId) return

    fetch('/api/comments/' + activeCommentId + '?page=' + encodeURIComponent(pagePath), {
      method: 'DELETE'
    })
      .then(function (r) { return r.json() })
      .then(function () {
        comments = comments.filter(function (c) { return c.id !== activeCommentId })
        updateCount()
        renderPins()
        closeAllPanels()
      })
  }

  // Capture overlay click — place a comment
  captureOverlay.addEventListener('click', function (e) {
    var scrollX = window.pageXOffset
    var scrollY = window.pageYOffset
    var pageX = e.clientX + scrollX
    var pageY = e.clientY + scrollY
    var totalWidth = document.documentElement.scrollWidth
    var totalHeight = document.documentElement.scrollHeight
    var xPercent = Math.round((pageX / totalWidth) * 10000) / 100
    var yPercent = Math.round((pageY / totalHeight) * 10000) / 100

    showForm(xPercent, yPercent)
  })

  // Event listeners
  toggle.addEventListener('click', toggleMode)
  document.getElementById('comments-save').addEventListener('click', saveComment)
  document.getElementById('comments-delete').addEventListener('click', deleteComment)
  document.getElementById('comments-form-close').addEventListener('click', function () {
    closeAllPanels()
    removePreviewPin()
  })
  document.getElementById('comments-form-cancel').addEventListener('click', function () {
    closeAllPanels()
    removePreviewPin()
  })
  document.getElementById('comments-detail-close').addEventListener('click', closeAllPanels)

  // Escape key closes panels
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (formPanel.classList.contains('comments-panel--open') || detailPanel.classList.contains('comments-panel--open')) {
        closeAllPanels()
        removePreviewPin()
      } else if (commentingMode) {
        toggleMode()
      }
    }
  })

  // Load comments on page ready
  loadComments()
})()
