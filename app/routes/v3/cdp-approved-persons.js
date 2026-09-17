// ============================================
// CDP MIGRATION — APPROVED AND DELEGATED PEOPLE
// ============================================
//
// Applications to be an approved or delegated person for an organisation,
// worked through the shared allocation journey: an admin user who allocates the
// queue, a basic user who reviews what they are given.
//
// There is no journey logic here. The pages come from
// app/views/v3/includes/allocation/, the routes from app/lib/allocation-journey.js
// and the list shape from app/lib/allocation-workflows.js. This file is the
// data adapter and the wording — what an application IS.
//
// Data: the persons[] on each record in app/data/submissions.json, the same
// population the v1 approved-person list flattens. A case here is one PERSON's
// application, not one organisation: a producer can have several people waiting
// on a decision at once.
//
// Admin user and Basic user account records are not in this pool — they are
// account roles the organisation sets up for itself, not applications a
// regulator decides.
//
// Exports: registerCdpApprovedPersonsRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var allSubmissions = require('../../data/submissions.json')
var workflows = require('../../lib/allocation-workflows')
var journey = require('../../lib/allocation-journey')

var version = 'v3'
var WF = workflows.approvedPersons
var BASE = '/' + version + '/cdp-migration/option-3/approved-persons'

var APPLICATION_TYPES = {
  'Approved person': 'approved-person',
  'Delegated person': 'delegated-person'
}

var STATUS_TAG_CLASSES = {
  Pending: 'govuk-tag--blue',
  Accepted: 'govuk-tag--green',
  Rejected: 'govuk-tag--red'
}

// One row per application, carrying enough of the organisation with it that the
// detail page can be read without going back to the producer record.
function loadRecords (overrides) {
  var records = []
  allSubmissions.forEach(function (submission) {
    ;(submission.persons || []).forEach(function (person) {
      var applicationType = APPLICATION_TYPES[person.type]
      if (!applicationType) return

      var override = overrides[person.id]
      var status = (override && override.status) || person.applicationStatus || 'Pending'

      records.push({
        id: person.id,
        name: person.name,
        type: person.type,
        companyRole: person.role || '',
        telephone: person.telephone || '',
        email: person.email || '',
        orgName: submission.orgName,
        orgId: submission.orgId,
        organisationType: submission.organisationType || submission.typeLabel || '',
        registeredAddress: submission.registeredAddress || '',
        companiesHouseNumber: submission.companiesHouseNumber || '',
        registeredNation: submission.registeredNation || '',
        subNavValue: applicationType,
        status: status,
        displayStatus: status,
        displayStatusClass: STATUS_TAG_CLASSES[status] || 'govuk-tag--blue',
        dateText: person.applicationDate || submission.date || '',
        dateIso: journey.toIsoDate(person.applicationDate || submission.date),
        timeText: '',
        // The list search matches the person, the organisation or the case id.
        searchExtra: submission.orgId,
        actionedBy: (override && override.actionedBy) || null,
        actionDate: (override && override.actionDate) || null,
        actionTime: (override && override.actionTime) || null,
        actionReason: (override && override.actionReason) || null
      })
    })
  })
  return records
}

function registerCdpApprovedPersonsRoutes (router) {
  journey.registerAllocationJourney(router, {
    wf: WF,
    base: BASE,
    routeBase: '/cdp-migration/option-3/approved-persons',
    viewPath: version + '/cdp-migration/option-3/approved-persons',
    sessionPrefix: 'cdp-ap',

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
        { key: 'Organisation', text: record.orgName },
        { key: 'Organisation type', text: record.organisationType },
        { key: 'Registered address', text: record.registeredAddress },
        { key: 'Companies House number', kind: 'companiesHouse', number: record.companiesHouseNumber },
        { key: 'Registered nation', text: record.registeredNation }
      ]

      var application = [
        { key: 'Status', kind: 'tag', text: record.displayStatus, classes: record.displayStatusClass },
        { key: 'Application type', text: record.type },
        { key: 'Application date', text: record.dateText },
        { key: 'Company role', text: record.companyRole },
        { key: 'Telephone', text: record.telephone },
        { key: 'Email', text: record.email }
      ]

      if (record.actionedBy) {
        application.push({ key: record.status + ' by', text: record.actionedBy })
        if (record.actionReason) {
          application.push({ key: 'Reason for rejection', text: record.actionReason })
        }
      }

      return {
        detailCaption: WF.listHeading,
        detailTitle: record.name,
        detailSections: [
          { rows: organisation },
          { heading: 'Application details', rows: application }
        ],
        // Rejecting an approved person can leave the organisation unable to
        // submit data at all, so the consequence is stated before the decision.
        detailWarning: (record.status === 'Pending' && record.type === 'Approved person')
          ? 'Sometimes rejecting an approved person can delete the organisation. Check with other nation regulators first.'
          : null
      }
    },

    activeStatuses: ['Pending'],
    seedStatuses: { seed: ['Pending'], alwaysAssigned: ['Accepted', 'Rejected'] },

    actions: [
      {
        key: 'accept',
        path: 'accept-application',
        kind: 'confirm',
        field: 'confirm-accept',
        status: 'Accepted',
        errorText: 'Select yes or no',
        copy: {
          pageTitle: 'Accept application',
          legend: 'Are you sure you want to accept this application?',
          buttonLabel: 'Accept application',
          successTitle: 'Application has been accepted',
          successHeading: "'s application has been accepted"
        }
      },
      {
        key: 'reject',
        path: 'reject-application',
        kind: 'reason',
        field: 'reject-reason',
        status: 'Rejected',
        errorText: 'Enter why you are rejecting this application',
        copy: {
          pageTitle: 'Reject application',
          legend: 'Why are you rejecting this application?',
          hint: 'An email will be sent to the applicant with the reason for rejection.',
          submitLabel: 'Reject application',
          buttonLabel: 'Reject application',
          successTitle: 'Application has been rejected',
          successHeading: "'s application has been rejected"
        }
      }
    ]
  })
}

module.exports = { registerCdpApprovedPersonsRoutes }
