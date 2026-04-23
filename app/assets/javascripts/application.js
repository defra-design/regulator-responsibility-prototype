//
// For guidance on how to add JavaScript see:
// https://prototype-kit.service.gov.uk/docs/adding-css-javascript-and-images
//

window.GOVUKPrototypeKit.documentReady(() => {
  
  // ============================================
  // REUSABLE COMPONENTS - Used across multiple pages
  // ============================================

  // --------------------------------------------
  // Changelog Modal Component
  // REUSABLE: Works on any page that includes a changelog modal
  // Handles opening and closing of modal dialogs for page changes
  // --------------------------------------------
  function initChangelogModal(modalId) {
    const overlay = document.getElementById(modalId + '-overlay');
    const trigger = document.getElementById(modalId + '-trigger');
    const closeButton = document.getElementById(modalId + '-close');
    const closeButtonFooter = document.getElementById(modalId + '-close-button');
    
    if (!overlay) return;

    // Function to open modal
    function openModal() {
      overlay.removeAttribute('hidden');
      overlay.setAttribute('aria-hidden', 'false');
      // Focus management for accessibility
      const title = overlay.querySelector('.govuk-modal__title');
      if (title) {
        title.focus();
      }
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    // Function to close modal
    function closeModal() {
      overlay.setAttribute('hidden', '');
      overlay.setAttribute('aria-hidden', 'true');
      // Restore body scroll
      document.body.style.overflow = '';
      // Return focus to trigger if it exists
      if (trigger) {
        trigger.focus();
      }
    }

    // Event listeners
    if (trigger) {
      trigger.addEventListener('click', openModal);
    }

    if (closeButton) {
      closeButton.addEventListener('click', closeModal);
    }

    if (closeButtonFooter) {
      closeButtonFooter.addEventListener('click', closeModal);
    }

    // Close on overlay click (outside modal)
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) {
        closeModal();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && !overlay.hasAttribute('hidden')) {
        closeModal();
      }
    });
  }

  // Initialize all modals on the page
  const modals = document.querySelectorAll('[id$="-overlay"]');
  modals.forEach(function(overlay) {
    const modalId = overlay.id.replace('-overlay', '');
    initChangelogModal(modalId);
  });

  // Show ChangeLog button in phase banner only if modal exists
  const changelogModal = document.querySelector('[data-changelog-exists="true"]');
  const changelogTrigger = document.getElementById('changelog-modal-trigger');
  if (changelogModal && changelogTrigger) {
    changelogTrigger.style.display = 'inline';
  }

  // Show Iterations button in phase banner only if variants modal exists
  const variantsModal = document.querySelector('[data-variants-exists="true"]');
  const variantsTrigger = document.getElementById('variants-modal-trigger');
  if (variantsModal && variantsTrigger) {
    variantsTrigger.style.display = 'inline';
  }

  // --------------------------------------------
  // Scroll Position Management for Filter Forms
  // Only applies to filter interactions (forms containing filter elements)
  // Saves scroll position before filter form submit and restores it after page reload
  // --------------------------------------------
  
  // Helper function to check if a form is a filter form
  function isFilterForm(form) {
    // Check for filter-specific indicators:
    // 1. Form with id="filter-form"
    // 2. Form containing button with id="apply-filters"
    // 3. Form within an element with class "regulator-filter"
    return form.id === 'filter-form' ||
           form.querySelector('#apply-filters') !== null ||
           form.closest('.regulator-filter') !== null;
  }

  // Only attach scroll saving to filter forms
  const forms = document.querySelectorAll('form');
  forms.forEach(function(form) {
    form.addEventListener('submit', function () {
      // Only save scroll position for filter forms
      // Skip forms with data-scroll-to-top attribute (should scroll to top)
      if (isFilterForm(form) && !form.hasAttribute('data-scroll-to-top')) {
        sessionStorage.setItem('filterScrollPosition', window.scrollY);
        sessionStorage.setItem('scrollFromFilter', 'true');
      } else {
        // Clear any saved filter scroll position for non-filter forms
        sessionStorage.removeItem('filterScrollPosition');
        sessionStorage.removeItem('scrollFromFilter');
      }
    });
  });

  // Restore scroll position after page has fully loaded (only for filter interactions)
  function restoreScrollPosition() {
    // Check if page should scroll to top (e.g., accepted state indicator)
    const shouldScrollToTop = document.querySelector('[data-scroll-to-top-page]');
    if (shouldScrollToTop) {
      // Clear any saved scroll position and scroll to top
      sessionStorage.removeItem('filterScrollPosition');
      sessionStorage.removeItem('scrollFromFilter');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    // Only restore scroll if it was saved from a filter form
    const scrollFromFilter = sessionStorage.getItem('scrollFromFilter');
    const savedPosition = sessionStorage.getItem('filterScrollPosition');
    
    if (scrollFromFilter === 'true' && savedPosition !== null) {
      // Use multiple methods to ensure scroll happens after page is fully rendered
      // First try with requestAnimationFrame
      requestAnimationFrame(function() {
        // Then use setTimeout to ensure content is fully laid out
        setTimeout(function() {
          window.scrollTo({
            top: parseInt(savedPosition),
            behavior: 'instant'
          });
          // Clear the saved position after a short delay to ensure scroll completed
          setTimeout(function() {
            sessionStorage.removeItem('filterScrollPosition');
            sessionStorage.removeItem('scrollFromFilter');
          }, 100);
        }, 0);
      });
    }
  }

  // Restore after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', restoreScrollPosition);
  } else {
    restoreScrollPosition();
  }

  // Also restore after full page load (for slower loads or dynamic content)
  window.addEventListener('load', function() {
    // Small delay to ensure all content is rendered
    setTimeout(restoreScrollPosition, 50);
  });

  // ============================================
  // PAGE-SPECIFIC CODE - Only used on specific pages
  // ============================================

  // --------------------------------------------
  // Full Doughnut Chart — tooltip on hover, legend highlight on click/keyboard
  // Guarded by data-module="app-full-doughnut" so it only runs on pages with the chart.
  // Progressive enhancement — chart works without JS (static conic-gradient + legend).
  // --------------------------------------------
  var doughnutEl = document.querySelector('[data-module="app-full-doughnut"]')
  if (doughnutEl) {
    var slices = JSON.parse(doughnutEl.getAttribute('data-slices'))
    var total = parseInt(doughnutEl.getAttribute('data-total'), 10)
    var centreNumber = doughnutEl.querySelector('.v3-full-doughnut__centre-number')
    var centreLabel = doughnutEl.querySelector('.v3-full-doughnut__centre-label')
    var ring = doughnutEl.querySelector('.v3-full-doughnut__ring')
    var tooltip = doughnutEl.querySelector('.v3-full-doughnut__tooltip')
    var legendButtons = document.querySelectorAll('.v3-chart-legend__btn')
    var legendItems = document.querySelectorAll('.v3-chart-legend__item')

    // Read stop positions once
    var stop1 = parseFloat(ring.style.getPropertyValue('--stop1'))
    var stop2 = parseFloat(ring.style.getPropertyValue('--stop2'))
    var stop3 = parseFloat(ring.style.getPropertyValue('--stop3'))

    function getSliceAtAngle (x, y) {
      var angle = Math.atan2(x, -y) * (180 / Math.PI)
      if (angle < 0) angle += 360
      var pct = angle / 360 * 100

      if (pct < stop1) return slices[0]
      if (pct < stop2) return slices[1]
      if (pct < stop3) return slices[2]
      return slices[3]
    }

    function isInsideRing (x, y, radius) {
      // Check cursor is on the ring (not in the cutout hole or outside)
      var dist = Math.sqrt(x * x + y * y)
      var outerRadius = radius
      var innerRadius = radius * 0.68 // 170/250 = 0.68
      return dist >= innerRadius && dist <= outerRadius
    }

    function highlightLegend (slice) {
      legendItems.forEach(function (li) {
        var btn = li.querySelector('.v3-chart-legend__btn')
        var isActive = btn && btn.getAttribute('data-slice') === slice.label
        if (isActive) {
          li.classList.remove('v3-chart-legend__item--inactive')
          btn.setAttribute('aria-pressed', 'true')
        } else {
          li.classList.add('v3-chart-legend__item--inactive')
          if (btn) btn.setAttribute('aria-pressed', 'false')
        }
      })
    }

    function resetLegend () {
      legendItems.forEach(function (li) {
        li.classList.remove('v3-chart-legend__item--inactive')
        var btn = li.querySelector('.v3-chart-legend__btn')
        if (btn) btn.setAttribute('aria-pressed', 'false')
      })
    }

    var tooltipSwatch = tooltip.querySelector('.v3-full-doughnut__tooltip-swatch')
    var tooltipText = tooltip.querySelector('.v3-full-doughnut__tooltip-text')

    function showTooltip (slice, mouseX, mouseY) {
      tooltipSwatch.style.backgroundColor = slice.colour
      tooltipText.textContent = slice.label + ': ' + slice.count + ' (' + slice.pct + '%)'
      tooltip.removeAttribute('hidden')

      // Position relative to the doughnut container
      var containerRect = doughnutEl.getBoundingClientRect()
      var tipX = mouseX - containerRect.left
      var tipY = mouseY - containerRect.top
      tooltip.style.left = tipX + 'px'
      tooltip.style.top = tipY + 'px'
    }

    function hideTooltip () {
      tooltip.setAttribute('hidden', '')
    }

    // Hover on ring — show tooltip and highlight legend
    ring.addEventListener('mousemove', function (e) {
      var rect = ring.getBoundingClientRect()
      var x = e.clientX - rect.left - rect.width / 2
      var y = e.clientY - rect.top - rect.height / 2
      var radius = rect.width / 2

      if (isInsideRing(x, y, radius)) {
        var slice = getSliceAtAngle(x, y)
        showTooltip(slice, e.clientX, e.clientY)
        highlightLegend(slice)
        centreNumber.textContent = slice.count
        centreLabel.textContent = slice.label + ' (' + slice.pct + '%)'
      } else {
        hideTooltip()
        resetLegend()
        centreNumber.textContent = total
        centreLabel.textContent = 'organisations'
      }
    })

    // Keep tooltip visible when user hovers the tooltip itself (WCAG 1.4.13)
    tooltip.addEventListener('mouseleave', function () {
      hideTooltip()
      resetLegend()
      centreNumber.textContent = total
      centreLabel.textContent = 'organisations'
    })

    ring.addEventListener('mouseleave', function (e) {
      // Don't hide if the mouse moved onto the tooltip
      if (e.relatedTarget && e.relatedTarget.closest('.v3-full-doughnut__tooltip')) return
      hideTooltip()
      resetLegend()
      centreNumber.textContent = total
      centreLabel.textContent = 'organisations'
    })

    // Escape key dismisses tooltip (WCAG 1.4.13)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !tooltip.hasAttribute('hidden')) {
        hideTooltip()
        resetLegend()
        centreNumber.textContent = total
        centreLabel.textContent = 'organisations'
      }
    })

    // Legend buttons — click/keyboard to highlight a slice (keyboard equivalent for tooltip data)
    legendButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var label = btn.getAttribute('data-slice')
        for (var i = 0; i < slices.length; i++) {
          if (slices[i].label === label) {
            highlightLegend(slices[i])
            centreNumber.textContent = slices[i].count
            centreLabel.textContent = slices[i].label + ' (' + slices[i].pct + '%)'
            return
          }
        }
      })
    })

    // Click outside to reset legend highlight
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-module="app-full-doughnut"]') && !e.target.closest('.v3-chart-legend')) {
        resetLegend()
        centreNumber.textContent = total
        centreLabel.textContent = 'organisations'
      }
    })
  }

})
