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

  // A tab's hash in the URL (?tab=pending#pending) makes the browser jump to
  // that tab's panel on load, past the heading and panel above it. On a slow
  // host (Heroku) the jump lands after the page has drawn. The hash is only
  // there to pick the tab, so open the page at the top instead.
  var hashTarget = window.location.hash && document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  if (hashTarget && hashTarget.classList.contains('govuk-tabs__panel') && sessionStorage.getItem('scrollFromFilter') !== 'true') {
    var toTop = function () { setTimeout(function () { window.scrollTo({ top: 0, behavior: 'instant' }); }, 0); };
    if (document.readyState === 'complete') toTop(); else window.addEventListener('load', toTop);
  }

  // --------------------------------------------
  // Table "select all" checkbox (v3 allocation)
  // A header checkbox (.v3-table-select-all) toggles every row checkbox in
  // the same table, and reflects checked / indeterminate state as individual
  // rows change. Wired here because MoJ's multi-select module doesn't reliably
  // inject its own toggle when combined with moj-sortable-table on the same
  // table. Operates on every row in the table (all pagination pages), so a
  // checked-but-hidden row still submits with the bulk action.
  // --------------------------------------------
  document.querySelectorAll('.v3-table-select-all, .v4-table-select-all').forEach(function (selectAll) {
    var table = selectAll.closest('table');
    if (!table) return;
    var tbody = table.querySelector('tbody');
    if (!tbody) return;

    function rowBoxes () {
      return Array.from(tbody.querySelectorAll('input.govuk-checkboxes__input'));
    }

    function syncHeader () {
      var boxes = rowBoxes();
      var checked = boxes.filter(function (cb) { return cb.checked; }).length;
      selectAll.checked = boxes.length > 0 && checked === boxes.length;
      selectAll.indeterminate = checked > 0 && checked < boxes.length;
    }

    selectAll.addEventListener('change', function () {
      rowBoxes().forEach(function (cb) { cb.checked = selectAll.checked; });
      selectAll.indeterminate = false;
    });

    // Delegate row changes so the handler survives pagination re-rendering rows.
    tbody.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('govuk-checkboxes__input')) {
        syncHeader();
      }
    });

    syncHeader();
  });

  // --------------------------------------------
  // Compare submissions (single producer view)
  // The "Compare submissions" button needs at least two ticked rows, or a
  // single resubmitted row (which compares against the version it replaced).
  // Disable it until the selection is valid; the cross-process reconcile button
  // stays enabled. The server route is tolerant, so this is purely a usability
  // enhancement and degrades gracefully without JS.
  // --------------------------------------------
  document.querySelectorAll('form[data-compare-form]').forEach(function (form) {
    var submit = form.querySelector('[data-compare-submit]');
    if (!submit) return;

    function rowBoxes () {
      return Array.from(form.querySelectorAll('tbody input[name="refs"]'));
    }

    function sync () {
      var checked = rowBoxes().filter(function (cb) { return cb.checked; });
      var ok = checked.length >= 2 ||
        (checked.length === 1 && checked[0].getAttribute('data-resubmission') === 'true');
      submit.disabled = !ok;
      submit.setAttribute('aria-disabled', ok ? 'false' : 'true');
    }

    // Delegated: fires for both row checkboxes and the header "select all".
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('govuk-checkboxes__input')) {
        sync();
      }
    });

    sync();
  });

  // --------------------------------------------
  // Sortable table: first direction and tiebreak
  // REUSABLE: opt in on any moj-sortable-table.
  //   <th data-sort-first="descending">  first click on the column sorts descending
  //   <table data-sort-tiebreak="0">     tied rows A–Z by that column's text
  //
  // Why: MoJ always starts a column ascending and leaves tied rows in their
  // previous order. The live CoC list starts Date submitted newest first and
  // breaks every tie by organisation name. This runs in the capture phase, so
  // it goes before MoJ's own click handler; MoJ's stable sort then keeps the
  // A–Z order within ties, whichever direction it sorts.
  // --------------------------------------------
  document.addEventListener('click', function (e) {
    var button = e.target.closest('table[data-module="moj-sortable-table"] thead th > button')
    if (!button) return
    var heading = button.parentElement
    var table = heading.closest('table')

    // MoJ sorts a 'none' or 'descending' column ascending, so marking it
    // ascending makes this click sort it descending.
    if (heading.getAttribute('data-sort-first') === 'descending' && heading.getAttribute('aria-sort') === 'none') {
      heading.setAttribute('aria-sort', 'ascending')
    }

    var column = table.getAttribute('data-sort-tiebreak')
    if (column === null) return
    var tbody = table.querySelector('tbody')
    var text = function (row) { return (row.cells[column] ? row.cells[column].textContent : '').trim() }
    Array.from(tbody.rows)
      .sort(function (a, b) { return text(a).localeCompare(text(b)) })
      .forEach(function (row) { tbody.appendChild(row) })
  }, true)

  // Previous submission rows (tr.app-tree-child) stay under their
  // re-submission, newest first (brief 2026-11-11-v4-resubmission-tree-rows),
  // whenever MoJ sorts the table: on load as well as on a click.
  // They are also taken out for the length of a click's sort, because MoJ
  // reads every row's cells and theirs are fewer (colspans).
  function regroupTreeRows (tbody) {
    var children = Array.from(tbody.querySelectorAll('tr.app-tree-child'))
    if (!children.length) return
    var groups = {}
    children.forEach(function (row) {
      var id = row.getAttribute('data-tree-parent')
      ;(groups[id] = groups[id] || []).push(row)
    })
    Object.keys(groups).forEach(function (id) {
      var parent = document.getElementById(id)
      if (!parent) return
      var rows = groups[id].sort(function (x, y) {
        return Number(x.getAttribute('data-tree-order')) - Number(y.getAttribute('data-tree-order'))
      })
      // Only move rows that are out of place, so the observer below settles.
      var anchor = parent
      rows.forEach(function (row) {
        if (anchor.nextElementSibling !== row) anchor.insertAdjacentElement('afterend', row)
        anchor = row
      })
    })
  }
  document.querySelectorAll('table[data-module="moj-sortable-table"] tbody').forEach(function (tbody) {
    if (!tbody.querySelector('tr.app-tree-child')) return
    regroupTreeRows(tbody)
    new MutationObserver(function () { regroupTreeRows(tbody) }).observe(tbody, { childList: true })
  })
  var detachedTreeRows = null
  document.addEventListener('click', function (e) {
    var button = e.target.closest('table[data-module="moj-sortable-table"] thead th > button')
    if (!button) return
    var tbody = button.closest('table').querySelector('tbody')
    var children = Array.from(tbody.querySelectorAll('tr.app-tree-child'))
    if (!children.length) return
    children.forEach(function (row) { row.remove() })
    detachedTreeRows = { tbody: tbody, rows: children }
  }, true)
  document.addEventListener('click', function () {
    if (!detachedTreeRows) return
    var held = detachedTreeRows
    detachedTreeRows = null
    held.rows.forEach(function (row) { held.tbody.appendChild(row) })
    regroupTreeRows(held.tbody)
  })

  // Remember each table's sort for the browser session, as the live CoC list
  // does per tab and producer type. Opt in: <table data-sort-remember="<key>">.
  // Bubble phase, so MoJ has already set the new aria-sort.
  function sortStorageKey (table) {
    return 'sort:' + window.location.pathname + ':' + table.getAttribute('data-sort-remember')
  }
  document.addEventListener('click', function (e) {
    var button = e.target.closest('table[data-sort-remember] thead th > button')
    if (!button) return
    var heading = button.parentElement
    try {
      window.sessionStorage.setItem(sortStorageKey(heading.closest('table')), heading.cellIndex + ':' + heading.getAttribute('aria-sort'))
    } catch (err) {}
  })
  document.querySelectorAll('table[data-sort-remember]').forEach(function (table) {
    var saved
    try { saved = window.sessionStorage.getItem(sortStorageKey(table)) } catch (err) {}
    if (!saved || !table.tHead) return
    var parts = saved.split(':')
    var heading = table.tHead.rows[0].cells[parts[0]]
    var button = heading && heading.querySelector('button')
    // At most two clicks reach either direction.
    for (var i = 0; button && i < 2 && heading.getAttribute('aria-sort') !== parts[1]; i++) button.click()
  })

  // --------------------------------------------
  // Paginated Sortable Table
  // Adds visual pagination on top of MoJ's sortable-table component.
  //
  // Why: MoJ sortable-table sorts only the rows in the DOM. Combining it
  // with server-side pagination (50 rows per page) means sort only sees the
  // visible page — broken UX. This module keeps all rows in the DOM so MoJ
  // can sort the entire dataset, then hides rows outside the current page
  // and renders govuk-pagination controls. After MoJ resorts, a
  // MutationObserver resets pagination to page 1 so the user lands on the
  // top of the newly-sorted dataset.
  //
  // Opt-in: <table data-module="moj-sortable-table" data-paginate-rows="50">
  // --------------------------------------------
  document.querySelectorAll('table[data-paginate-rows]').forEach(function (table) {
    var pageSize = parseInt(table.getAttribute('data-paginate-rows'), 10) || 50
    var tbody = table.querySelector('tbody')
    if (!tbody) return

    // Previous submission rows (tr.app-tree-child) are not counted: each one
    // shows and hides with the re-submission above it.
    var allRows = Array.from(tbody.querySelectorAll('tr:not(.app-tree-child)'))
    var currentPage = 1

    var nav = document.createElement('nav')
    nav.className = 'govuk-pagination'
    nav.setAttribute('aria-label', 'Results pages')
    table.insertAdjacentElement('afterend', nav)

    function totalPages () {
      return Math.max(1, Math.ceil(allRows.length / pageSize))
    }

    function applyPagination () {
      var start = (currentPage - 1) * pageSize
      var end = start + pageSize
      var i = -1
      var shown = ''
      Array.from(tbody.rows).forEach(function (row) {
        if (!row.classList.contains('app-tree-child')) {
          i++
          shown = (i >= start && i < end) ? '' : 'none'
        }
        row.style.display = shown
      })
      renderControls()
    }

    // Every page number, or with data-paginate-ellipsis the live CoC list's
    // rule (waste-packaging-regulators-fe pagination/template.njk): from 7
    // pages, the first, the last and the current page's neighbours, with an
    // ellipsis (null) for each gap.
    function pageNumbers (total) {
      var pages = []
      var i
      if (!table.hasAttribute('data-paginate-ellipsis') || total < 7) {
        for (i = 1; i <= total; i++) pages.push(i)
        return pages
      }
      pages.push(1)
      pages.push(currentPage < 5 ? 2 : null)
      for (i = currentPage - 1; i <= currentPage + 1; i++) {
        if (i > 2 && i < total) pages.push(i)
      }
      if (currentPage < total - 2) pages.push(currentPage === total - 3 ? total - 1 : null)
      pages.push(total)
      return pages
    }

    function renderControls () {
      var total = totalPages()
      if (total <= 1) {
        nav.innerHTML = ''
        return
      }
      var html = ''

      if (currentPage > 1) {
        html +=
          '<div class="govuk-pagination__prev">' +
          '<a class="govuk-link govuk-pagination__link" href="#" rel="prev" data-page="' + (currentPage - 1) + '">' +
          '<svg class="govuk-pagination__icon govuk-pagination__icon--prev" xmlns="http://www.w3.org/2000/svg" height="13" width="15" aria-hidden="true" focusable="false" viewBox="0 0 15 13"><path d="m6.5938-0.0078125-6.7266 6.7266 6.7441 6.4062 1.377-1.449-4.1856-3.9768h12.896v-2h-12.984l4.2931-4.293-1.414-1.414z"></path></svg>' +
          '<span class="govuk-pagination__link-title">Previous</span></a>' +
          '</div>'
      }

      html += '<ul class="govuk-pagination__list">'
      pageNumbers(total).forEach(function (i) {
        if (i === null) {
          html += '<li class="govuk-pagination__item govuk-pagination__item--ellipsis">&ctdot;</li>'
          return
        }
        var isCurrent = (i === currentPage)
        html +=
          '<li class="govuk-pagination__item' + (isCurrent ? ' govuk-pagination__item--current' : '') + '">' +
          '<a class="govuk-link govuk-pagination__link" href="#" data-page="' + i + '"' +
          (isCurrent ? ' aria-current="page"' : '') +
          ' aria-label="Page ' + i + '">' +
          i +
          '</a></li>'
      })
      html += '</ul>'

      if (currentPage < total) {
        html +=
          '<div class="govuk-pagination__next">' +
          '<a class="govuk-link govuk-pagination__link" href="#" rel="next" data-page="' + (currentPage + 1) + '">' +
          '<span class="govuk-pagination__link-title">Next</span>' +
          '<svg class="govuk-pagination__icon govuk-pagination__icon--next" xmlns="http://www.w3.org/2000/svg" height="13" width="15" aria-hidden="true" focusable="false" viewBox="0 0 15 13"><path d="m8.107-0.0078125-1.4136 1.414 4.2926 4.293h-12.986v2h12.896l-4.1855 3.9766 1.377 1.4492 6.7441-6.4062-6.7246-6.7266z"></path></svg></a>' +
          '</div>'
      }

      nav.innerHTML = html
    }

    nav.addEventListener('click', function (e) {
      var link = e.target.closest('a[data-page]')
      if (!link) return
      e.preventDefault()
      var page = parseInt(link.getAttribute('data-page'), 10)
      if (page && page >= 1 && page <= totalPages()) {
        currentPage = page
        applyPagination()
        table.scrollIntoView({ behavior: 'smooth', block: 'start' })
        // The clicked link was rebuilt away, so take focus to the table rather
        // than let it fall back to the top of the page (WCAG 2.4.3).
        table.setAttribute('tabindex', '-1')
        table.focus({ preventScroll: true })
      }
    })

    // After MoJ sortable-table reorders rows, refresh our row reference and
    // reset to page 1 so the user lands at the top of the new sort order.
    var observer = new MutationObserver(function () {
      allRows = Array.from(tbody.querySelectorAll('tr:not(.app-tree-child)'))
      currentPage = 1
      applyPagination()
    })
    observer.observe(tbody, { childList: true })

    applyPagination()
  })

  // --------------------------------------------
  // "Download list (CSV)" — carry the table's current sort into the file
  // REUSABLE: any link marked data-module="app-table-download" sitting in a
  // tab panel alongside a paginated sortable table.
  //
  // Why: the export route builds the file from the server's default order, but
  // the table is sortable client-side, so what the user is looking at is often
  // a different order. The pagination module above is what makes this
  // solvable — it keeps every row in the DOM and hides rows outside the
  // current page, so the DOM always holds the full dataset in the user's
  // order, not just the visible 50.
  //
  // Progressive enhancement: the link is a working GET on its own. This
  // upgrades the click to a POST carrying the row order. The server stays the
  // sole author of the CSV either way, so the two paths cannot drift on
  // columns, escaping, title or filename.
  // --------------------------------------------
  document.querySelectorAll('a[data-module="app-table-download"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var panel = link.closest('.govuk-tabs__panel')
      var table = panel && panel.querySelector('table[data-paginate-rows]')
      if (!table) return

      var ids = Array.from(table.querySelectorAll('tbody tr[data-org-id]'))
        .map(function (row) { return row.getAttribute('data-org-id') })
      // Nothing to say about the order — let the plain GET through.
      if (!ids.length) return

      e.preventDefault()

      // The tabs sit inside the assign form, and a nested form is invalid
      // HTML — so this one is appended to the body, submitted, and removed.
      var form = document.createElement('form')
      form.method = 'post'
      form.action = link.getAttribute('href')

      var input = document.createElement('input')
      input.type = 'hidden'
      // Leading underscore: prototype-kit's autoStoreData skips these, so the
      // row order never lands in session data.
      input.name = '_row-order'
      input.value = ids.join(',')
      form.appendChild(input)

      document.body.appendChild(form)
      form.submit()
      form.remove()
    })
  })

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

  // --------------------------------------------
  // Report summary ring — highlight a segment from the chart or the legend.
  //
  // Guarded by data-module="app-report-donut". Progressive enhancement: the
  // chart is drawn server-side and every legend row is a real link to that
  // segment's list, so without JS the only thing lost is the highlight.
  //
  // Figures are read out of the legend rather than repeated in a data
  // attribute — one source on the page, so the two cannot drift apart.
  // --------------------------------------------
  // Every ring on the page, wired independently — the report draws two, and
  // hovering one must not disturb the other.
  document.querySelectorAll('[data-module="app-report-donut"]').forEach(function (donutEl) {
    var donutNumber = donutEl.querySelector('[data-donut-number]')
    var donutLabel = donutEl.querySelector('[data-donut-label]')
    var restNumber = donutNumber ? donutNumber.textContent : ''
    var restLabel = donutLabel ? donutLabel.textContent : ''

    var segmentEls = donutEl.querySelectorAll('[data-segment]')

    // One entry per segment row of the figures table: the status cell, which
    // carries the key and the tab stop, and the row it sits in, which is what
    // the highlight fills.
    var rows = [].map.call(donutEl.querySelectorAll('[data-segment-item]'), function (cell) {
      return { key: cell.getAttribute('data-segment-item'), cell: cell, row: cell.closest('tr') }
    })

    // The count and the percentage are read out of the row's own cells rather
    // than repeated in a data attribute — one source on the page, so the ring
    // and the table cannot drift apart.
    var cellText = function (row, index) {
      var cells = row ? row.querySelectorAll('.govuk-table__cell') : []
      return cells[index] ? cells[index].textContent.trim() : ''
    }

    var focusSegment = function (key) {
      segmentEls.forEach(function (el) {
        el.classList.toggle('app-report-donut__segment--active', el.getAttribute('data-segment') === key)
      })
      rows.forEach(function (entry) {
        var isMatch = entry.key === key
        // Filled, not faded. Every other row stays at full contrast.
        if (entry.row) entry.row.classList.toggle('app-report-chart-table__row--active', isMatch)
        if (!isMatch) return
        if (donutNumber) donutNumber.textContent = cellText(entry.row, 0)
        if (donutLabel) donutLabel.textContent = cellText(entry.row, 1)
      })
    }

    var clearSegment = function () {
      segmentEls.forEach(function (el) { el.classList.remove('app-report-donut__segment--active') })
      rows.forEach(function (entry) {
        if (entry.row) entry.row.classList.remove('app-report-chart-table__row--active')
      })
      if (donutNumber) donutNumber.textContent = restNumber
      if (donutLabel) donutLabel.textContent = restLabel
    }

    segmentEls.forEach(function (el) {
      var key = el.getAttribute('data-segment')
      el.addEventListener('mouseenter', function () { focusSegment(key) })
      el.addEventListener('mouseleave', clearSegment)
    })

    // Both directions, and by keyboard as well as by pointer: the status cell
    // is a tab stop, so focus lights the same row and the same arc.
    rows.forEach(function (entry) {
      var target = entry.row || entry.cell
      target.addEventListener('mouseenter', function () { focusSegment(entry.key) })
      target.addEventListener('mouseleave', clearSegment)
      entry.cell.addEventListener('focus', function () { focusSegment(entry.key) })
      entry.cell.addEventListener('blur', clearSegment)
    })
  })

  // --------------------------------------------
  // V3 search — incremental client-side substring filter
  //
  // Opt-in via data-module="v3-search" on a wrapper that contains:
  //   - the search <input> (looked up by id from data-input-id)
  //   - a <script type="application/json" id="..."> with [{orgId, orgName, type, displayStatus, displayStatusClass, obligationStatus}]
  //   - a results container (data-results) that the JS updates
  //
  // Behaviour:
  //   - Triggers as soon as the input has 1+ characters
  //   - Plain case-insensitive substring match against orgName and orgId,
  //     ranked by match position (earlier match = higher rank)
  //   - Keeps the no-JS form submit path intact — this just layers
  //     live filtering on top
  // --------------------------------------------
  document.querySelectorAll('[data-module="v3-search"], [data-module="v4-search"]').forEach(function (wrapper) {
    var inputId = wrapper.getAttribute('data-input-id')
    var dataId = wrapper.getAttribute('data-source-id')
    var detailBase = wrapper.getAttribute('data-detail-base')
    var input = inputId ? document.getElementById(inputId) : null
    var dataEl = dataId ? document.getElementById(dataId) : null
    var resultsEl = wrapper.querySelector('[data-results]')
    if (!input || !dataEl || !resultsEl) return

    var rows = []
    try { rows = JSON.parse(dataEl.textContent || '[]') } catch (e) { rows = [] }

    function score (query, target) {
      query = (query || '').toLowerCase()
      target = (target || '').toLowerCase()
      if (!query) return 0
      var idx = target.indexOf(query)
      if (idx !== -1) return 1000 - idx
      return 0
    }

    function escapeHtml (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
    }

    function render (query, matches) {
      if (!query || query.length < 1) {
        resultsEl.innerHTML = ''
        return
      }
      if (matches.length === 0) {
        resultsEl.innerHTML =
          '<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">' +
          '0 results for "<strong>' + escapeHtml(query) + '</strong>".' +
          '</p>'
        return
      }

      var rowsHtml = matches.map(function (cert) {
        var obligationTag = cert.obligationStatus === 'met'
          ? '<strong class="govuk-tag govuk-tag--green govuk-!-font-size-16">Met</strong>'
          : '<strong class="govuk-tag govuk-tag--red govuk-!-font-size-16">Not met</strong>'
        var statusTag = '<strong class="govuk-tag ' + escapeHtml(cert.displayStatusClass || '') + ' govuk-!-font-size-16">' + escapeHtml(cert.displayStatus || '') + '</strong>'
        var percentCell = (cert.obligationPercent == null ? '' : escapeHtml(cert.obligationPercent) + '%')
        return '<tr class="govuk-table__row">' +
          '<td class="govuk-table__cell"><a href="' + escapeHtml(detailBase) + '?orgId=' + encodeURIComponent(cert.orgId) + '" class="govuk-link govuk-link--no-visited-state">' + escapeHtml(cert.orgName) + '</a></td>' +
          '<td class="govuk-table__cell">' + escapeHtml(cert.orgId) + '</td>' +
          '<td class="govuk-table__cell">' + statusTag + '</td>' +
          '<td class="govuk-table__cell">' + obligationTag + '</td>' +
          '<td class="govuk-table__cell">' + percentCell + '</td>' +
          '</tr>'
      }).join('')

      resultsEl.innerHTML =
        '<p class="govuk-body govuk-!-margin-top-3 govuk-!-margin-bottom-0">' +
        '<strong>' + matches.length + '</strong> result' + (matches.length === 1 ? '' : 's') + ' for "<strong>' + escapeHtml(query) + '</strong>".' +
        '</p>' +
        '<div class="moj-scrollable-pane" role="region" tabindex="0">' +
        '<table class="govuk-table v3-compact-table v4-compact-table govuk-!-margin-top-3 govuk-!-margin-bottom-0">' +
        '<caption class="govuk-table__caption govuk-visually-hidden">' + matches.length + ' result' + (matches.length === 1 ? '' : 's') + ' for "' + escapeHtml(query) + '"</caption>' +
        '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
        '<th class="govuk-table__header" scope="col">Organisation name</th>' +
        '<th class="govuk-table__header" scope="col">Organisation ID</th>' +
        '<th class="govuk-table__header" scope="col">Submission status</th>' +
        '<th class="govuk-table__header" scope="col">Obligation status</th>' +
        '<th class="govuk-table__header" scope="col">Percentage met</th>' +
        '</tr></thead>' +
        '<tbody class="govuk-table__body">' + rowsHtml + '</tbody>' +
        '</table>' +
        '</div>'
    }

    var filterTimer = null
    function runFilter () {
      var query = (input.value || '').trim()
      if (query.length < 1) {
        render('', [])
        return
      }
      var scored = []
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i]
        var s = Math.max(score(query, r.orgName), score(query, r.orgId))
        if (s > 0) scored.push({ row: r, score: s })
      }
      scored.sort(function (a, b) { return b.score - a.score })
      // Cap at 50 to keep DOM light — the no-JS form path still returns full results
      var top = scored.slice(0, 50).map(function (x) { return x.row })
      render(query, top)
    }

    input.addEventListener('input', function () {
      clearTimeout(filterTimer)
      filterTimer = setTimeout(runFilter, 120)
    })

    // If the page loaded with a server-side searchTerm in the input,
    // immediately replace the server-rendered table with live results.
    if ((input.value || '').trim().length >= 1) {
      runFilter()
    }
  })

  // --------------------------------------------
  // Case-note "Show more" truncation (allocation activity timeline)
  //
  // Long case notes are collapsed to a few lines with a "Show more" /
  // "Show less" toggle. Progressive enhancement: without JS the full note
  // shows and no button appears. The toggle is only injected for notes that
  // actually overflow the collapsed height, so short notes are left untouched.
  // Opt-in via data-module="v3-note-truncate" on the note text element.
  // --------------------------------------------
  var NOTE_MAX_LINES = 4
  document.querySelectorAll('[data-module="v3-note-truncate"], [data-module="v4-note-truncate"]').forEach(function (note, i) {
    var lineHeight = parseFloat(window.getComputedStyle(note).lineHeight)
    if (!lineHeight || isNaN(lineHeight)) lineHeight = 24
    var collapsedHeight = lineHeight * NOTE_MAX_LINES

    // Only enhance notes that overflow the collapsed height. The small slack
    // stops a note that's a hair over the limit getting a pointless toggle.
    if (note.scrollHeight <= collapsedHeight + 4) return

    if (!note.id) note.id = 'v3-note-text-' + i

    var collapsed = true

    function applyState () {
      note.style.overflow = collapsed ? 'hidden' : ''
      note.style.maxHeight = collapsed ? collapsedHeight + 'px' : ''
    }

    var toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.className = 'v3-note-toggle v4-note-toggle'
    toggle.setAttribute('aria-controls', note.id)

    function syncToggle () {
      toggle.textContent = collapsed ? 'Show more' : 'Show less'
      toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true')
    }

    toggle.addEventListener('click', function () {
      collapsed = !collapsed
      applyState()
      syncToggle()
    })

    applyState()
    syncToggle()
    note.insertAdjacentElement('afterend', toggle)
  })

  // --------------------------------------------
  // Accessible name for scrollable panes
  //
  // Every table sits in the MoJ Frontend scrollable pane, which carries
  // role='region' and tabindex='0' in the markup so a keyboard can reach the
  // columns past its edge. MoJ Frontend requires the pane to be named as
  // well. The name is the table's own caption where it has one, referenced
  // rather than copied so the two cannot drift apart, and the heading above
  // the pane where it has none.
  // --------------------------------------------
  document.querySelectorAll('.moj-scrollable-pane').forEach(function (pane, index) {
    if (pane.hasAttribute('aria-labelledby') || pane.hasAttribute('aria-label')) return

    var caption = pane.querySelector('.govuk-table__caption')
    var label = caption || pane.previousElementSibling

    // Only a heading qualifies as the fallback. The element before a pane is
    // often a paragraph or a rule, which names nothing.
    if (!caption && (!label || !/^H[1-6]$/.test(label.tagName))) label = null

    if (!label) {
      pane.setAttribute('aria-label', 'Table')
      return
    }
    if (!label.id) label.id = 'scrollable-pane-label-' + index
    pane.setAttribute('aria-labelledby', label.id)
  })

  // --------------------------------------------
  // Links that act on the page and come back to it (v4 Assign to me,
  // Unassign) replace the history entry, so browser Back leaves the page
  // in one press. Without JavaScript they are ordinary links.
  // --------------------------------------------
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-replace-history]')
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    window.location.replace(link.href)
  })

})
