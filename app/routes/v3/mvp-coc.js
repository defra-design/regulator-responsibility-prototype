// ============================================
// MVP CERTIFICATES OF COMPLIANCE ROUTES
// ============================================
// Handles the MVP certificate of compliance pages.
// Isolated from exploration prototype routes with
// mvp-coc- prefixed session keys.
// ============================================

const certificatesData = require('../../data/certificates.json')
const { getObligationStatus, getMaterialBreakdown } = require('../../lib/coc-utils')

const version = 'v3'

// Session key constants — all prefixed mvp-coc- to prevent
// state leaking to/from exploration prototype
const SESSION_KEYS = {
  SORT_BY: 'mvp-coc-sort-by',
  SUCCESS_BANNER: 'mvp-coc-success-banner'
}

function registerMvpCocRoutes (router) {

  // ----------------------------------------
  // Certificate list
  // ----------------------------------------
  router.get('/mvp/coc/certificates', function (req, res) {
    const certificates = Object.values(certificatesData.certificates).map(function (cert) {
      return Object.assign({}, cert, {
        obligationStatus: getObligationStatus(cert.materials)
      })
    })

    res.render(version + '/mvp/coc/certificates', {
      certificates: certificates
    })
  })

}

module.exports = { registerMvpCocRoutes }
