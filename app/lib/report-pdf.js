// ============================================
// COC PERIOD REPORT — PDF
// ============================================
//
// Renders a report page to a PDF so the whole period can be sent to someone
// who will never open the prototype. A CSV cannot carry the charts — it is one
// plain-text table, no images and no second sheet — and the charts are most of
// what a stakeholder is being shown. So the artefact that gets shared is the
// page itself.
//
// The page is fetched over HTTP from this same server rather than rendered
// again here, so the PDF can never drift from what is on screen: it IS what is
// on screen. The session cookie is forwarded, so a reader who has accepted or
// cancelled something in their session gets a PDF of their figures.
//
// Playwright is a devDependency, installed for the screenshot scripts. It is
// required lazily so the rest of the prototype still boots where it is absent
// — a deploy without devDependencies serves every other page and fails only
// this download, with a message saying why.
//
// Exports: renderReportPdf
//
// ============================================

// Print adjustments, injected rather than added to the stylesheet — they are
// true only of the PDF and would otherwise be one more thing to keep in step
// with the page.
//
// The tabs are the reason this is needed. On screen only one panel shows at a
// time; a PDF has no tabs to click, so every list has to be visible and the tab
// strip itself is meaningless. Every panel is already in the DOM (see
// "Tabbed list pages" in CLAUDE.md), so this only has to unhide them.
const PRINT_CSS = `
  .govuk-tabs__list,
  .govuk-tabs__title,
  .govuk-back-link,
  .govuk-skip-link,
  .govuk-footer,
  [data-module="app-table-download"],
  .app-report-download {
    display: none !important;
  }

  .govuk-tabs__panel--hidden {
    display: block !important;
  }

  /* Each list gets its caption back as a real heading — with the tab strip
     gone, nothing else says which list a table is. */
  .govuk-tabs__panel > .v3-table-scroll .govuk-table__caption {
    position: static !important;
    width: auto !important;
    height: auto !important;
    margin: 0 0 15px !important;
    overflow: visible !important;
    clip: auto !important;
    clip-path: none !important;
    white-space: normal !important;
    font-weight: bold;
    font-size: 24px;
    text-align: left;
  }

  .govuk-tabs__panel {
    page-break-before: always;
  }

  .govuk-tabs__panel:first-of-type {
    page-break-before: auto;
  }

  /* The sortable-table script appends "(column headers with buttons are
     sortable)" to every caption. Visually hidden on screen, and nonsense in a
     PDF where nothing is clickable. */
  .govuk-table__caption .govuk-visually-hidden {
    display: none !important;
  }

  /* Pagination is a screen affordance. The PDF carries every row, so the
     control goes and the rows it hid come back — they are hidden with an inline
     style, which only !important can beat. */
  .govuk-pagination {
    display: none !important;
  }

  .govuk-tabs__panel .govuk-table__body .govuk-table__row {
    display: table-row !important;
  }
`

/**
 * Render one of the report pages to a PDF buffer.
 *
 * @param {Object} opts
 * @param {string} opts.url - absolute URL of the page to render
 * @param {string} [opts.cookie] - the caller's Cookie header, forwarded so the
 *   PDF shows the same session data the caller sees
 * @returns {Promise<Buffer>} the PDF
 */
async function renderReportPdf (opts) {
  const options = opts || {}
  const { chromium } = require('playwright')

  const browser = await chromium.launch()
  try {
    const context = await browser.newContext()

    if (options.cookie) {
      const target = new URL(options.url)
      const cookies = options.cookie.split(';').map(function (pair) {
        const at = pair.indexOf('=')
        return {
          name: pair.slice(0, at).trim(),
          value: pair.slice(at + 1).trim(),
          domain: target.hostname,
          path: '/'
        }
      }).filter(function (c) { return c.name })
      await context.addCookies(cookies)
    }

    const page = await context.newPage()
    // networkidle rather than load: the tables paginate and sort client-side,
    // and a PDF taken mid-script catches a half-built page.
    await page.goto(options.url, { waitUntil: 'networkidle' })
    await page.addStyleTag({ content: PRINT_CSS })

    // The tab panels are toggled by JS with an inline style as well as the
    // class, which a stylesheet cannot beat.
    await page.evaluate(function () {
      document.querySelectorAll('.govuk-tabs__panel').forEach(function (panel) {
        panel.style.display = 'block'
      })
    })

    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '16mm', bottom: '16mm', left: '12mm', right: '12mm' }
    })
  } finally {
    await browser.close()
  }
}

module.exports = { renderReportPdf }
