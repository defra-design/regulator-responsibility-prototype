// ============================================
// CDP MIGRATION — CERTIFICATES AND STATEMENTS OF COMPLIANCE
// ============================================
//
// Certificates of compliance worked through the shared allocation journey, so
// the cdp-migration section behaves like every other workflow in it: an admin
// user who allocates the queue, a basic user who reviews what they are given.
//
// There is no journey logic here. The pages come from
// app/views/v3/includes/allocation/, the routes from app/lib/allocation-journey.js
// and the list shape from app/lib/allocation-workflows.js — where this workflow
// shares the certificates column builders outright, so the two certificate
// lists cannot show different things.
//
// The standalone certificates journey at /v3/certificates-of-compliance/
// allocation/ keeps the extras this one does not carry: the cancellation email
// previews, the CSV export and the DP report.
//
// Data: app/data/certificates.json, read through app/lib/coc-utils.js for the
// obligation figures — the same helpers the standalone journey uses.
//
// Exports: registerCdpCertificatesRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var workflows = require('../../lib/allocation-workflows')
var journey = require('../../lib/allocation-journey')
var mainCoc = require('./main-coc')

var version = 'v3'
var WF = workflows.cdpCertificates
var BASE = '/' + version + '/cdp-migration/option-3/certificates-of-compliance'

// The status a regulator sees is the review status, except that a certificate
// which never arrived cannot be "pending review" — there is nothing to review.
// Matches the standalone journey's mapping.
function deriveDisplayStatus (cert) {
  if (cert.reviewStatus === 'Cancelled') return { displayStatus: 'Cancelled', displayStatusClass: 'govuk-tag--yellow' }
  if (cert.reviewStatus === 'Accepted') return { displayStatus: 'Accepted', displayStatusClass: 'govuk-tag--teal' }
  if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
    return { displayStatus: 'Not submitted', displayStatusClass: 'govuk-tag--grey' }
  }
  return { displayStatus: 'Pending', displayStatusClass: 'govuk-tag--blue' }
}

function loadRecords (overrides) {
  return Object.keys(certificatesData.certificates).map(function (orgId) {
    var cert = certificatesData.certificates[orgId]
    var override = overrides[orgId]
    var applied = override
      ? Object.assign({}, cert, { reviewStatus: override.status })
      : cert
    var display = deriveDisplayStatus(applied)

    // Obligation figures come from the same helpers the standalone journey
    // uses, so a certificate reads the same in both lists.
    var obligationStatus = cocUtils.getObligationStatus(cert.materials)
    var breakdown = cocUtils.getMaterialBreakdown(cert.materials)

    return Object.assign({}, applied, display, {
      status: display.displayStatus,
      subNavValue: cert.type,
      obligationStatus: obligationStatus,
      obligationPercent: cocUtils.getObligationPercent(breakdown, obligationStatus),
      dateText: cert.submissionDate || '',
      dateIso: journey.toIsoDate(cert.submissionDate),
      timeText: cert.submissionTime || '',
      actionedBy: (override && override.actionedBy) || cert.reviewedBy || null,
      actionDate: (override && override.actionDate) || null,
      actionTime: (override && override.actionTime) || null,
      actionReason: (override && override.actionReason) || cert.cancelReason || null
    })
  })
}

function registerCdpCertificatesRoutes (router) {
  journey.registerAllocationJourney(router, {
    wf: WF,
    base: BASE,
    routeBase: '/cdp-migration/option-3/certificates-of-compliance',
    viewPath: version + '/cdp-migration/option-3/certificates-of-compliance',
    sessionPrefix: 'cdp-coc',

    // The Cancelled tab and the report download, matching main. The rows come
    // from main's builder, so a producer's cancellations read the same here as
    // in every other journey, and the links point at main's cancelled-
    // submission page exactly as the standalone allocation journey's do —
    // this option carries no copy of that page.
    //
    // Admin users only: a basic user's list is their own caseload, not a
    // population to report on.
    listLocals: function (req, ctx) {
      if (ctx.personaKey !== 'admin-user') return {}
      return {
        cancellationsTab: mainCoc.helpers.buildCancellationsTab(req, ctx.subNavValue),
        reportDownloadHref: '/' + version +
          '/certificates-of-compliance/main/export-all?producer-type=' + ctx.subNavValue
      }
    },

    personas: {
      'admin-user': {
        currentUser: {
          id: 'cs-tl-01',
          name: 'Rachel Adams',
          role: 'team-lead',
          team: 'compliance-schemes',
          teamLabel: 'Environment Agency',
          roleLabel: 'Admin user'
        }
      },
      'basic-user': {
        currentUser: {
          id: 'cs-cw-01',
          name: 'Sarah Sheridan',
          role: 'caseworker',
          team: 'compliance-schemes',
          teamLabel: 'Environment Agency',
          roleLabel: 'Basic user'
        }
      }
    },

    teamMembers: function () {
      return teamConfig.teams['compliance-schemes'].members.caseworker
    },
    allTeamMembers: function () {
      var members = teamConfig.teams['compliance-schemes'].members
      return (members.caseworker || []).concat(members['team-lead'] || [])
    },

    loadRecords: loadRecords,

    detailLocals: function (req, record) {
      var isScheme = record.type === 'compliance-scheme'
      var docType = isScheme ? 'Statement' : 'Certificate'

      var organisation = [
        { key: 'Organisation ID', text: record.orgId },
        { key: 'Producer type', text: record.typeLabel },
        { key: 'Compliance year', text: record.complianceYear },
        { key: 'Companies House number', kind: 'companiesHouse', number: record.companyNumber },
        {
          key: 'Organisation record',
          kind: 'link',
          before: "To see the organisation's history, people and submissions,",
          href: '/' + version + '/caseworking/producer-view/version-2',
          text: 'view the organisation'
        }
      ]

      var submission = [
        { key: 'Status', kind: 'tag', text: record.displayStatus, classes: record.displayStatusClass },
        { key: 'Submitted', kind: 'datetime', date: record.submissionDate, time: record.submissionTime },
        { key: 'Signed by', text: record.signer && record.signer.name },
        { key: 'Signatory role', text: record.signer && record.signer.role },
        { key: 'Person type', text: record.signer && record.signer.personType },
        {
          key: 'Recycling obligations',
          kind: 'tag',
          text: record.obligationStatus === 'met' ? 'Met' : 'Not met',
          classes: record.obligationStatus === 'met' ? 'govuk-tag--green' : 'govuk-tag--red'
        },
        { key: 'Percentage met', text: record.obligationPercent + '%' }
      ]

      // A compliance scheme also has to declare Regulation 43. A statement that
      // never arrived has declared nothing, so there is nothing to show.
      if (isScheme && record.submissionStatus !== 'Not submitted') {
        submission.splice(6, 0, {
          key: 'Regulation 43',
          kind: 'tag',
          text: record.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant',
          classes: record.reg43Status === 'compliant' ? 'govuk-tag--green' : 'govuk-tag--red'
        })
      }

      if (record.actionedBy) {
        submission.push({ key: record.status + ' by', text: record.actionedBy })
        if (record.actionReason) {
          submission.push({ key: 'Reason for cancellation', text: record.actionReason })
        }
      }

      return {
        detailCaption: WF.listHeading,
        detailTitle: record.orgName,
        detailSections: [
          { rows: organisation },
          { heading: docType + ' details', rows: submission }
        ],
        detailWarning: null
      }
    },

    // A certificate that never arrived is still work — it has to be chased —
    // so it counts as the basic user's outstanding caseload.
    activeStatuses: ['Pending', 'Not submitted'],
    // But bulk assign and the headline figures cover the pending queue only:
    // chasing a missing certificate is a different job from reviewing one.
    headlineStatuses: ['Pending'],
    seedStatuses: { seed: ['Pending'], alwaysAssigned: ['Accepted', 'Cancelled'] },

    actions: [
      {
        key: 'accept',
        path: 'accept-certificate',
        kind: 'confirm',
        field: 'confirm-accept',
        status: 'Accepted',
        errorText: 'Select yes or no',
        copy: {
          pageTitle: 'Accept certificate of compliance',
          legend: 'Are you sure you want to accept this certificate of compliance?',
          buttonLabel: 'Accept certificate',
          successTitle: 'Certificate has been accepted',
          successHeading: "'s certificate of compliance has been accepted"
        }
      },
      {
        key: 'cancel',
        path: 'cancel-certificate',
        kind: 'reason',
        field: 'cancel-reason',
        status: 'Cancelled',
        errorText: 'Enter why you are cancelling this certificate of compliance',
        copy: {
          pageTitle: 'Cancel certificate of compliance',
          legend: 'Why are you cancelling this certificate of compliance?',
          hint: 'If you cancel this certificate, the producer will need to submit a new one.',
          submitLabel: 'Cancel certificate',
          buttonLabel: 'Cancel certificate',
          successTitle: 'Certificate has been cancelled',
          successHeading: "'s certificate of compliance has been cancelled"
        }
      }
    ]
  })
}

module.exports = { registerCdpCertificatesRoutes }
