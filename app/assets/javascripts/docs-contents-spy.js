//
// Active-section highlighting for a documentation page's contents rail.
//
// A long doc has a sticky contents rail down the left. Without this the rail
// tells you where you can go but never where you are, and on a page of forty
// findings that is most of its value.
//
// Loaded from includes/defra-chrome/docs-footer.njk, beside docs-code-copy.js,
// which is the single definition of the bottom of a docs page and is rendered
// both ways a docs page is built. One script tag, every docs page, nothing to
// keep in step. See the note in that file.
//
// IN-PAGE RAILS ONLY. The design-patterns library uses the same MoJ side
// navigation to move between docs — those links go to other pages, and marking
// one "the section you are in" would be a lie. A rail is only taken over if its
// links are page fragments.
//
// PROGRESSIVE ENHANCEMENT. Every link is a working anchor with or without this.
// All it does is move a class, so a page with no JS loses the highlight and
// nothing else.
//
// It sets the MoJ component's own `--active` modifier rather than a class of
// its own, so the rail looks the same here as it does when a page marks the
// active item in its markup.
//

;(function () {
  'use strict'

  // How far down the viewport a heading counts as "the section you are in".
  // Roughly the sticky rail's own top offset plus a line, so the highlight
  // changes as a heading settles into reading position rather than the instant
  // it appears at the very bottom of the screen.
  var BAND = 120

  var ACTIVE = 'moj-side-navigation__item--active'

  var links = Array.prototype.slice.call(
    document.querySelectorAll('.moj-side-navigation__list a[href^="#"]')
  )
  if (!links.length) return

  var targets = links
    .map(function (link) {
      var id = link.getAttribute('href').slice(1)
      return { link: link, item: link.parentElement, el: document.getElementById(id) }
    })
    // A link to an id that is not on the page cannot be spied on. Leave it be:
    // it is still a link, and it is the page's problem, not this script's.
    .filter(function (target) { return target.el })

  if (!targets.length) return

  var active = null

  function update () {
    // The last heading to have passed the band is the one being read.
    var found = targets[0]
    for (var i = 0; i < targets.length; i++) {
      if (targets[i].el.getBoundingClientRect().top <= BAND) found = targets[i]
    }

    // The last section of a page is often shorter than a screen, so its heading
    // never reaches the band and it would never light up. At the bottom of the
    // page it is the section you are in, whatever the geometry says.
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
      found = targets[targets.length - 1]
    }

    if (found === active) return

    targets.forEach(function (target) {
      target.item.classList.remove(ACTIVE)
      target.link.removeAttribute('aria-current')
    })
    found.item.classList.add(ACTIVE)
    found.link.setAttribute('aria-current', 'location')
    active = found
  }

  // Scroll fires far faster than the page can be repainted. Coalesce to one
  // measurement per frame, and never read layout inside the scroll handler.
  var queued = false
  function onScroll () {
    if (queued) return
    queued = true
    window.requestAnimationFrame(function () {
      queued = false
      update()
    })
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  update()
})()
