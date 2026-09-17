// ============================================
// ALLOCATION WORKFLOW CONFIGS
// ============================================
//
// Every v3 allocation journey — certificates of compliance, registration,
// packaging data, approved persons — renders the same shared components in
// app/views/v3/includes/allocation/. This file is the ONLY place their
// differences live: which columns the table shows, which tabs it has, what the
// list is called, which field identifies a case.
//
// If two workflows look different on screen and it is not declared here, that
// is drift, not design.
//
// Exports: registration, certificates, packagingData, approvedPersons, get
// ============================================

// --------------------------------------------
// Shared copy
// --------------------------------------------
// Wording that is genuinely the same everywhere lives here. A workflow
// overrides an entry only where its live copy differs today — each override is
// a piece of drift someone can decide to settle, not a design decision.
var DEFAULT_COPY = {
  assignBannerSuffix: '.',
  alreadyAssignedSuffix: '',
  selfAssignBannerLink: true,
  mineUnassignLabel: 'Unassign cases'
}

function copy (overrides) {
  return Object.assign({}, DEFAULT_COPY, overrides || {})
}

// --------------------------------------------
// Column builders
// --------------------------------------------
// The columns every list has, so their markup and sort behaviour cannot drift.

// Organisation or person name, linked to the detail page.
function nameColumn (opts) {
  var o = opts || {}
  return {
    key: 'name',
    kind: 'link',
    label: o.label || 'Organisation name',
    headerClasses: 'govuk-!-width-one-quarter',
    ariaSort: true,
    field: o.field || 'orgName',
    hrefField: o.hrefField,
    sortValue: { fallback: { field: o.field || 'orgName', filter: 'lower' } }
  }
}

// The tab's own status, shown only where a tab mixes statuses — the status
// tabs are already the status, so repeating it there says nothing.
function statusColumn (tabs) {
  return {
    key: 'status',
    kind: 'tag',
    label: 'Status',
    ariaSort: true,
    tabs: tabs || ['mine', 'to-action', 'completed'],
    field: 'displayStatus',
    classField: 'displayStatusClass',
    sortValue: { always: ['displayStatusSortKey'], fallback: { field: 'displayStatus' } }
  }
}

// Who is carrying the case. Hidden on own-work panels, where every row is the
// current user's and the column would say the same name all the way down.
function assignedToColumn () {
  return {
    key: 'assigned-to',
    kind: 'assigned-to',
    label: 'Assigned to',
    ariaSort: true,
    omitTabs: ['mine', 'to-action', 'completed'],
    sortValue: { whenActive: ['pendingSortKey'], fallback: { field: 'allocatedToName', or: '!' } }
  }
}

// The two own-work tabs a basic user sees. Their copy is the same in every
// workflow; only the tab labels differ, so those are passed in.
function ownWorkTabs (labels) {
  return [
    {
      id: 'to-action',
      label: labels.toAction,
      dataKey: 'mineTab',
      sortColumn: 'date',
      sortDir: 'ascending',
      summaryText: 'submission{n_s} to action',
      captionText: 'Active submissions',
      emptyText: 'You have no submissions to action.'
    },
    {
      id: 'completed',
      label: labels.completed,
      dataKey: 'mineCompletedTab',
      sortColumn: 'date',
      sortDir: 'descending',
      summaryText: 'completed submission{n_s}',
      captionText: 'Completed submissions',
      emptyText: 'No completed submissions.'
    }
  ]
}

var PRODUCER_TYPE_SUB_NAV = {
  ariaLabel: 'Filter by producer type',
  param: 'producer-type',
  items: [
    { value: 'direct-producer', label: 'Direct producers' },
    { value: 'compliance-scheme', label: 'Compliance schemes' }
  ]
}

// ============================================
// REGISTRATION
// ============================================
var registration = {
  key: 'registration',
  listPage: 'registrations',
  detailPage: 'registration-details',
  idField: 'orgId',
  idParam: 'orgId',
  rowLabelField: 'orgName',
  listHeading: 'Manage registration submissions',
  defaultTab: 'pending',
  searchParam: 'reg-search',
  searchLabel: 'Search by organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  subNav: PRODUCER_TYPE_SUB_NAV,
  copy: copy(),

  columns: [
    nameColumn(),
    { key: 'orgId', kind: 'text', label: 'Organisation ID', ariaSort: true, field: 'orgId' },
    {
      key: 'date',
      kind: 'date',
      label: 'Date submitted',
      ariaSort: true,
      dataType: 'date',
      field: 'date',
      fallback: '—',
      sortValue: {
        whenActive: ['dateSortKey', 'grantedSortKey', 'queriedSortKey', 'refusedSortKey'],
        fallback: { field: 'submissionDateIso' }
      }
    },
    { key: 'year', kind: 'text', label: 'Relevant year', ariaSort: true, field: 'year', sortValue: { fallback: { field: 'year' } } },
    statusColumn(),
    {
      key: 'resubmission',
      kind: 'tag-optional',
      label: 'Resubmission status',
      ariaSort: true,
      field: 'resubmissionStatus',
      colourField: 'resubmissionStatusColour',
      sortValue: { fallback: { field: 'resubmissionStatus', or: '!' } }
    },
    assignedToColumn()
  ],

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName' },
    { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
    { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  // Every registration submission sits in exactly one status tab — Cancelled is
  // not a registration status (it belongs to the certificate process), so there
  // is no out-of-tabs bucket.
  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'case{n_s} assigned to you', captionText: 'Cases assigned to you', emptyText: 'You have no cases assigned to you. Claim work from the Pending tab.' },
    { id: 'queried', label: 'Queried', dataKey: 'queriedTab', countKey: 'queriedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'queried submission{n_s}', captionText: 'Queried submissions', emptyText: 'No queried submissions.' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'granted', label: 'Granted', dataKey: 'grantedTab', countKey: 'grantedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'granted submission{n_s}', captionText: 'Granted submissions', emptyText: 'No granted submissions.' },
    { id: 'refused', label: 'Refused', dataKey: 'refusedTab', countKey: 'refusedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'refused submission{n_s}', captionText: 'Refused submissions', emptyText: 'No refused submissions.' }
  ],

  ownWorkTabs: ownWorkTabs({ toAction: 'Submissions to action', completed: 'Completed submissions' }),

  headlineHeading: 'Pending submissions',
  workloadColumns: [
    { key: 'queried', label: 'Queried', status: 'Queried' },
    { key: 'pending', label: 'Pending', status: 'Pending' },
    { key: 'granted', label: 'Granted', status: 'Granted' },
    { key: 'refused', label: 'Refused', status: 'Refused' }
  ],
  workloadRowAction: true,
  workloadCaption: 'Caseload by basic user and submission status',
  distributeHref: function (base) { return base + '/distribute-settings' },

  activityLabels: {
    submitted: 'Registration submitted',
    unassigned: 'Unassigned',
    granted: 'Granted registration',
    refused: 'Refused registration'
  }
}

// ============================================
// CERTIFICATES AND STATEMENTS OF COMPLIANCE
// ============================================
// The middle columns change with the producer type: a direct producer's
// certificate is measured on its recycling obligations, a compliance scheme's
// statement also has to declare Regulation 43. `columnsFor` gives the route the
// right set for the view it is rendering.
var certificates = {
  key: 'certificates',
  listPage: 'certificates',
  detailPage: 'certificate-details',
  idField: 'orgId',
  idParam: 'orgId',
  rowLabelField: 'orgName',
  rowIdAttr: true,
  listHeading: 'Certificates and statements of compliance',
  listCaption: '2026 relevant year',
  defaultTab: 'pending',
  searchParam: 'mvp-coc-search',
  searchLabel: 'Search by organisation name or ID',
  searchErrorText: 'Enter an organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  searchTableCompact: true,
  hasViewParam: true,
  subNav: PRODUCER_TYPE_SUB_NAV,
  copy: copy({
    assignBannerSuffix: '',
    alreadyAssignedSuffix: '.',
    selfAssignBannerLink: false,
    mineUnassignLabel: 'Unassign'
  }),

  columnsFor: function (producerType) {
    var middle = producerType === 'compliance-scheme'
      ? [
        {
          key: 'reg43',
          kind: 'binary-tag',
          label: 'Regulation 43',
          ariaSort: true,
          field: 'reg43Status',
          equals: 'compliant',
          trueLabel: 'Compliant',
          falseLabel: 'Not compliant',
          // A statement that was never submitted has not declared Regulation 43,
          // so there is nothing to be compliant or non-compliant about.
          emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] },
          emptyText: 'No data',
          emptySortValue: '-1',
          sortValue: { binary: { field: 'reg43Status', equals: 'compliant' } }
        },
        {
          key: 'obligations',
          kind: 'binary-tag',
          label: 'Recycling obligations',
          ariaSort: true,
          field: 'obligationStatus',
          equals: 'met',
          trueLabel: 'Met',
          falseLabel: 'Not met',
          sortValue: { binary: { field: 'obligationStatus', equals: 'met' } }
        }
      ]
      : [
        {
          key: 'obligations',
          kind: 'binary-tag',
          label: 'Recycling obligations',
          ariaSort: true,
          field: 'obligationStatus',
          equals: 'met',
          trueLabel: 'Met',
          falseLabel: 'Not met',
          sortValue: { binary: { field: 'obligationStatus', equals: 'met' } }
        },
        {
          key: 'percentage',
          kind: 'percent',
          label: 'Percentage met',
          ariaSort: true,
          field: 'obligationPercent',
          sortValue: { whenActive: ['notSubmittedSortKey'], fallback: { field: 'obligationPercent' } }
        }
      ]

    return [
      nameColumn({ hrefField: 'viewUrl' }),
      { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' }
    ].concat(middle).concat([
      {
        key: 'date',
        kind: 'date',
        label: 'Date submitted',
        ariaSort: true,
        dataType: 'date',
        // The Not submitted tab is entirely rows with no submission date.
        omitTabs: ['not-submitted'],
        field: 'submissionDate',
        filter: 'displayDate',
        emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] },
        emptyText: 'Not applicable',
        noDataText: 'No data',
        sortValue: {
          always: ['dateSortKey'],
          whenActive: ['acceptedSortKey'],
          fallback: { field: 'submissionDate', filter: 'isoDate' }
        }
      },
      statusColumn(),
      assignedToColumn()
    ])
  },

  searchColumnsFor: function (producerType) {
    var middle = producerType === 'compliance-scheme'
      ? [
        { key: 'reg43', kind: 'binary-tag', label: 'Regulation 43', field: 'reg43Status', equals: 'compliant', trueLabel: 'Compliant', falseLabel: 'Not compliant', emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] }, emptyText: 'No data' },
        { key: 'obligations', kind: 'binary-tag', label: 'Recycling obligations', field: 'obligationStatus', equals: 'met', trueLabel: 'Met', falseLabel: 'Not met' }
      ]
      : [
        { key: 'obligations', kind: 'binary-tag', label: 'Recycling obligations', field: 'obligationStatus', equals: 'met', trueLabel: 'Met', falseLabel: 'Not met' }
      ]

    return [
      { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName', hrefField: 'viewUrl' },
      { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
      { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
    ].concat(middle)
  },

  // Cancelled certificates are historical records that sit outside the status
  // tabs and leave a re-submission in the pot, so they have no tab of their own.
  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'not-submitted', label: 'Not submitted', dataKey: 'notSubmittedTab', countKey: 'notSubmittedCount', sortColumn: 'percentage', sortDir: 'ascending', summaryText: 'not submitted', captionText: 'Not submitted', emptyText: 'All submitted.', downloadable: true },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', sortColumn: 'assigned-to', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.', downloadable: true },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', sortColumn: 'date', sortDir: 'ascending', summaryText: 'accepted submission{n_s}', captionText: 'Accepted submissions', emptyText: 'No accepted submissions.', downloadable: true }
  ],

  ownWorkTabs: ownWorkTabs({ toAction: 'To action', completed: 'Completed' }),

  headlineHeading: 'Pending submissions',
  workloadColumns: [
    { key: 'notSubmitted', label: 'Not submitted' },
    { key: 'pending', label: 'Pending' },
    { key: 'accepted', label: 'Accepted' }
  ],
  workloadRowAction: false,
  workloadCaption: 'Caseload by caseworker and submission status',
  distributeHref: function (base, subNavValue) {
    return base + '/distribute-settings?producer-type=' + subNavValue
  }
}


// ============================================
// PACKAGING DATA
// ============================================
// The same organisations as the registration list, judged on a different
// submission: the packaging data they report for a reporting period. Statuses
// are the packaging vocabulary — Pending, Accepted, Rejected — not the
// registration one.
var packagingData = {
  key: 'packaging-data',
  listPage: 'submissions',
  detailPage: 'submission-details',
  idField: 'refNumber',
  idParam: 'id',
  rowLabelField: 'orgName',
  listHeading: 'Manage packaging data submissions',
  defaultTab: 'pending',
  searchParam: 'pd-search',
  searchLabel: 'Search by organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  subNav: PRODUCER_TYPE_SUB_NAV,
  copy: copy(),
  statusRank: { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 },
  // Only a pending submission is still open to a decision.
  decidableStatuses: ['Pending'],
  backToListText: 'Go back to all submissions',

  columns: [
    nameColumn(),
    { key: 'orgId', kind: 'text', label: 'Organisation ID', ariaSort: true, field: 'orgId' },
    {
      key: 'date',
      kind: 'date',
      label: 'Date submitted',
      ariaSort: true,
      dataType: 'date',
      field: 'dateText',
      fallback: '—',
      sortValue: { whenActive: ['dateSortKey'], fallback: { field: 'dateIso' } }
    },
    {
      key: 'period',
      kind: 'text',
      label: 'Submission period',
      ariaSort: true,
      field: 'submissionPeriod',
      sortValue: { fallback: { field: 'submissionPeriod' } }
    },
    statusColumn(),
    assignedToColumn()
  ],

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName' },
    { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
    { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'case{n_s} assigned to you', captionText: 'Cases assigned to you', emptyText: 'You have no cases assigned to you. Claim work from the Pending tab.' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending', summaryText: 'accepted submission{n_s}', captionText: 'Accepted submissions', emptyText: 'No accepted submissions.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending', summaryText: 'rejected submission{n_s}', captionText: 'Rejected submissions', emptyText: 'No rejected submissions.' }
  ],

  ownWorkTabs: ownWorkTabs({ toAction: 'Submissions to action', completed: 'Completed submissions' }),

  headlineHeading: 'Pending submissions',
  workloadColumns: [
    { key: 'pending', label: 'Pending', status: 'Pending' },
    { key: 'accepted', label: 'Accepted', status: 'Accepted' },
    { key: 'rejected', label: 'Rejected', status: 'Rejected' }
  ],
  workloadRowAction: true,
  workloadCaption: 'Caseload by basic user and submission status',
  distributeHref: function (base) { return base + '/distribute-settings' },

  activityLabels: {
    submitted: 'Packaging data submitted',
    unassigned: 'Unassigned',
    accepted: 'Accepted submission',
    rejected: 'Rejected submission'
  }
}

// ============================================
// APPROVED AND DELEGATED PEOPLE
// ============================================
// One row per application, not per organisation: a producer can have several
// people waiting on a decision at once. Keyed by the person's id, and the
// sub-nav splits the two kinds of application rather than the producer type.
var approvedPersons = {
  key: 'approved-persons',
  listPage: 'applications',
  detailPage: 'application-details',
  idField: 'id',
  idParam: 'id',
  rowLabelField: 'name',
  nameLabel: 'Name',
  idLabel: 'Application ID',
  listHeading: 'Applications for approved and delegated people',
  defaultTab: 'pending',
  searchParam: 'ap-search',
  searchLabel: 'Search by name or organisation',
  searchNoResultsText: 'Check the spelling, or search for part of the name or organisation.',
  subNav: {
    ariaLabel: 'Filter by application type',
    param: 'application-type',
    items: [
      { value: 'approved-person', label: 'Approved people' },
      { value: 'delegated-person', label: 'Delegated people' }
    ]
  },
  copy: copy(),
  statusRank: { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 },
  decidableStatuses: ['Pending'],
  backToListText: 'Go back to all applications',

  columns: [
    nameColumn({ label: 'Name', field: 'name' }),
    { key: 'organisation', kind: 'text', label: 'Organisation', ariaSort: true, field: 'orgName', sortValue: { fallback: { field: 'orgName', filter: 'lower' } } },
    { key: 'companyRole', kind: 'text', label: 'Company role', ariaSort: true, field: 'companyRole', fallback: '—', sortValue: { fallback: { field: 'companyRole', or: '!' } } },
    {
      key: 'date',
      kind: 'date',
      label: 'Application date',
      ariaSort: true,
      dataType: 'date',
      field: 'dateText',
      fallback: '—',
      sortValue: { whenActive: ['dateSortKey'], fallback: { field: 'dateIso' } }
    },
    statusColumn(),
    assignedToColumn()
  ],

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Name', field: 'name' },
    { key: 'organisation', kind: 'text', label: 'Organisation', field: 'orgName' },
    { key: 'status', kind: 'tag', label: 'Application status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'case{n_s} assigned to you', captionText: 'Cases assigned to you', emptyText: 'You have no cases assigned to you. Claim work from the Pending tab.' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending application{n_s}', captionText: 'Pending applications', emptyText: 'No pending applications.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending', summaryText: 'accepted application{n_s}', captionText: 'Accepted applications', emptyText: 'No accepted applications.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending', summaryText: 'rejected application{n_s}', captionText: 'Rejected applications', emptyText: 'No rejected applications.' }
  ],

  ownWorkTabs: ownWorkTabs({ toAction: 'Applications to action', completed: 'Completed applications' }),

  headlineHeading: 'Pending applications',
  workloadColumns: [
    { key: 'pending', label: 'Pending', status: 'Pending' },
    { key: 'accepted', label: 'Accepted', status: 'Accepted' },
    { key: 'rejected', label: 'Rejected', status: 'Rejected' }
  ],
  workloadRowAction: true,
  workloadCaption: 'Caseload by basic user and application status',
  distributeHref: function (base) { return base + '/distribute-settings' },

  activityLabels: {
    submitted: 'Application submitted',
    unassigned: 'Unassigned',
    accepted: 'Accepted application',
    rejected: 'Rejected application'
  }
}


// ============================================
// CERTIFICATES — cdp-migration journey
// ============================================
// The same records and the same columns as the certificates journey above, run
// through the shared allocation model so the cdp-migration section behaves like
// every other workflow in it. The column builders are literally the same
// functions, so the two lists cannot show different things.
//
// The extras the standalone journey carries — the cancellation email previews,
// the CSV export and the DP report — stay where they are and are linked to.
var cdpCertificates = Object.assign({}, certificates, {
  key: 'cdp-certificates',
  // Pending first, because that is the everyday work; a certificate that was
  // never submitted is chased, not reviewed.
  statusRank: { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 },
  // Only a pending certificate is open to a decision. A cancelled one is a
  // historical record that leaves a re-submission in the pot.
  decidableStatuses: ['Pending'],
  backToListText: 'Go back to all submissions',

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: 'You have no cases assigned to you. Claim work from the Pending tab.' },
    // No date column on this tab — none of these rows has a submission date —
    // so it reads in organisation order.
    { id: 'not-submitted', label: 'Not submitted', dataKey: 'notSubmittedTab', countKey: 'notSubmittedCount', statuses: ['Not submitted'], sortKeyName: 'notSubmittedSortKey', sortField: 'name', sortColumn: 'name', sortDir: 'ascending', summaryText: 'not submitted', captionText: 'Not submitted', emptyText: 'All submitted.' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'date', sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortField: 'date', sortColumn: 'date', sortDir: 'descending', summaryText: 'accepted submission{n_s}', captionText: 'Accepted submissions', emptyText: 'No accepted submissions.' }
  ],

  workloadColumns: [
    { key: 'notSubmitted', label: 'Not submitted', status: 'Not submitted' },
    { key: 'pending', label: 'Pending', status: 'Pending' },
    { key: 'accepted', label: 'Accepted', status: 'Accepted' }
  ],
  workloadRowAction: true,
  distributeHref: function (base) { return base + '/distribute-settings' },

  activityLabels: {
    submitted: 'Certificate of compliance submitted',
    unassigned: 'Unassigned',
    accepted: 'Accepted certificate',
    cancelled: 'Cancelled certificate'
  }
})

module.exports = {
  registration: registration,
  certificates: certificates,
  cdpCertificates: cdpCertificates,
  packagingData: packagingData,
  approvedPersons: approvedPersons,
  nameColumn: nameColumn,
  statusColumn: statusColumn,
  assignedToColumn: assignedToColumn,
  ownWorkTabs: ownWorkTabs,
  copy: copy,
  PRODUCER_TYPE_SUB_NAV: PRODUCER_TYPE_SUB_NAV
}
