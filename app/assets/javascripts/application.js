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
  // Scroll Position Management
  // REUSABLE: Works on any page with forms
  // Saves scroll position before form submit and restores it after page reload
  // --------------------------------------------
  const forms = document.querySelectorAll('form');
  forms.forEach(function(form) {
    form.addEventListener('submit', function () {
      // Save current scroll position to sessionStorage
      sessionStorage.setItem('scrollPosition', window.scrollY);
    });
  });

  // Restore scroll position after page has fully loaded
  function restoreScrollPosition() {
    const savedPosition = sessionStorage.getItem('scrollPosition');
    if (savedPosition !== null) {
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
            sessionStorage.removeItem('scrollPosition');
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
  // Filter Version Toggle
  // PAGE-SPECIFIC: Only used on /v1/manage-registration/manage-registration
  // Handles switching between R17 and future improvements filter versions
  // Requires: filter-version-toggle, filter-new-container, filter-old-container
  // --------------------------------------------
  const filterToggle = document.getElementById('filter-version-toggle');
  const newFilterContainer = document.getElementById('filter-new-container');
  const oldFilterContainer = document.getElementById('filter-old-container');

  if (filterToggle && newFilterContainer && oldFilterContainer) {
    // Restore saved preference or default to 'old' (shows first)
    const savedFilterVersion = localStorage.getItem('filterVersion') || 'old';

    // Set the toggle state: false (left) = old filter, true (right) = new filter
    const isNewFilter = savedFilterVersion === 'new';
    filterToggle.setAttribute('aria-checked', isNewFilter ? 'true' : 'false');

    // Show the correct filter based on saved preference
    if (isNewFilter) {
      oldFilterContainer.style.display = 'none';
      newFilterContainer.style.display = 'block';
    } else {
      oldFilterContainer.style.display = 'block';
      newFilterContainer.style.display = 'none';
    }

    // Handle toggle click
    filterToggle.addEventListener('click', function () {
      const isCurrentlyNew = this.getAttribute('aria-checked') === 'true';
      const newState = !isCurrentlyNew;

      this.setAttribute('aria-checked', newState ? 'true' : 'false');

      if (newState) {
        // Toggle is ON (right) - show new filter
        oldFilterContainer.style.display = 'none';
        newFilterContainer.style.display = 'block';
        localStorage.setItem('filterVersion', 'new');
      } else {
        // Toggle is OFF (left) - show old filter
        oldFilterContainer.style.display = 'block';
        newFilterContainer.style.display = 'none';
        localStorage.setItem('filterVersion', 'old');
      }
    });

    // Handle keyboard interaction (Space and Enter)
    filterToggle.addEventListener('keydown', function (event) {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        this.click();
      }
    });
  }
})
