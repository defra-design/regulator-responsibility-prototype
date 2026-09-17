// ============================================
// CDP MIGRATION — PACKAGING DATA
// ============================================
//
// The packaging data a producer reports for a reporting period, worked through
// the shared allocation journey: an admin user who allocates the queue, a basic
// user who reviews what they are given.
//
// There is no journey logic here. The pages come from
// app/views/v3/includes/allocation/, the routes from app/lib/allocation-journey.js
// and the list shape from app/lib/allocation-workflows.js. This file is the
// data adapter and the wording — what a packaging-data submission IS.
//
// Data: app/data/submissions.json, the same records the v1 packaging-data list
// shows, read through their packaging fields (packagingStatus, SubmissionPeriod)
// rather than their registration ones.
//
// Exports: registerCdpPackagingDataRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var allSubmissions = require('../../data/submissions.json')
var workflows = require('../../lib/allocation-workflows')
var journey = require('../../lib/allocation-journey')

var version = 'v3'
var WF = workflows.packagingData
var BASE = '/' + version + '/cdp-migration/option-3/packaging-data'

// Packaging data is only ever submitted by an organisation classified as a
// small producer, large producer or compliance scheme. A record carrying a
// registration-stage org type ("Companies House Company", "Sole Trader")
// describes how the organisation was identified at registration, not a
// packaging-data classification, so it is not in this pool.
var PRODUCER_TYPE_LABELS = ['Compliance scheme', 'Large producer', 'Small producer']

var STATUS_TAG_CLASSES = {
  Pending: 'govuk-tag--blue',
  Accepted: 'govuk-tag--green',
  Rejected: 'govuk-tag--red'
}

function producerTypeOf (sub) {
  var types = Array.isArray(sub.type) ? sub.type : [sub.type]
  return types.indexOf('compliance-scheme') !== -1 ? 'compliance-scheme' : 'direct-producer'
}

// One row per packaging-data submission, normalised to the fields the shared
// journey and list components read.
function loadRecords (overrides) {
  return allSubmissions
    .filter(function (s) {
      return s.refNumber && PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1
    })
    .map(function (s) {
      var override = overrides[s.refNumber]
      var status = (override && override.status) || s.packagingStatus || 'Pending'
      return Object.assign({}, s, {
        status: status,
        displayStatus: status,
        displayStatusClass: STATUS_TAG_CLASSES[status] || 'govuk-tag--blue',
        subNavValue: producerTypeOf(s),
        submissionPeriod: s.SubmissionPeriod || '',
        dateText: s.date || '',
        dateIso: journey.toIsoDate(s.date),
        timeText: s.time || '',
        packagingDataFile: s.packagingDataFile ||
          ('PackagingData_' + s.orgId + '_' + String(s.SubmissionPeriod || '').replace(/\s+/g, '-').toLowerCase() + '.csv'),
        actionedBy: (override && override.actionedBy) || null,
        actionDate: (override && override.actionDate) || null,
        actionTime: (override && override.actionTime) || null,
        actionReason: (override && override.actionReason) || null
      })
    })
}

function registerCdpPackagingDataRoutes (router) {
  journey.registerAllocationJourney(router, {
    wf: WF,
    base: BASE,
    routeBase: '/cdp-migration/option-3/packaging-data',
    viewPath: version + '/cdp-migration/option-3/packaging-data',
    sessionPrefix: 'cdp-pd',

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

    // The detail page is the shared one; this is the content that goes in it.
    // Rows are data, not markup — the template decides how each kind renders.
    detailLocals: function (req, record) {
      var organisation = [
        { key: 'Organisation type', text: record.typeLabel },
        { key: 'Organisation ID', text: record.orgId },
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
        { key: 'Submission period', text: record.submissionPeriod },
        { key: 'Submitted', kind: 'datetime', date: record.dateText, time: record.timeText },
        { key: 'Submitted by', text: record.submittedBy },
        { key: 'Account role', text: record.accountRole },
        { key: 'Telephone', text: record.telephone },
        { key: 'Email', text: record.email },
        {
          key: 'Packaging data',
          kind: 'file',
          name: record.packagingDataFile,
          downloadHref: '/' + version + '/cdp-migration/option-3/registration/file-download?file=packaging-data',
          hiddenText: 'packaging data file'
        }
      ]

      // Who decided it, and why, once a decision has been made.
      if (record.actionedBy) {
        submission.push({ key: record.status + ' by', text: record.actionedBy })
        if (record.actionReason) {
          submission.push({ key: 'Reason for rejection', text: record.actionReason })
        }
      }

      return {
        detailCaption: WF.listHeading,
        detailTitle: record.orgName,
        detailSections: [
          { rows: organisation },
          { heading: 'Submission details', rows: submission }
        ],
        detailWarning: record.status === 'Pending'
          ? record.orgName + ' cannot resubmit until this submission has been actioned.'
          : null
      }
    },

    // Pending is the only state that is still work: an accepted or rejected
    // submission has been decided.
    activeStatuses: ['Pending'],
    seedStatuses: { seed: ['Pending'], alwaysAssigned: ['Accepted', 'Rejected'] },

    actions: [
      {
        key: 'accept',
        path: 'accept-submission',
        kind: 'confirm',
        field: 'confirm-accept',
        status: 'Accepted',
        errorText: 'Select yes or no',
        copy: {
          pageTitle: 'Accept packaging data submission',
          legend: 'Are you sure you want to accept this packaging data submission?',
          buttonLabel: 'Accept submission',
          successTitle: 'Submission has been accepted',
          successHeading: "'s packaging data submission has been accepted"
        }
      },
      {
        key: 'reject',
        path: 'reject-submission',
        kind: 'reason',
        field: 'reject-reason',
        status: 'Rejected',
        errorText: 'Enter why you are rejecting this packaging data submission',
        copy: {
          pageTitle: 'Reject packaging data submission',
          legend: 'Why are you rejecting this packaging data submission?',
          hint: 'If you reject this submission, the organisation will need to submit their packaging data again.',
          submitLabel: 'Reject submission',
          buttonLabel: 'Reject submission',
          successTitle: 'Submission has been rejected',
          successHeading: "'s packaging data submission has been rejected"
        }
      }
    ]
  })
}

module.exports = { registerCdpPackagingDataRoutes }
