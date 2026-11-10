// ============================================
// ALLOCATION WORKFLOW CONFIGS
// ============================================
//
// v4's own copy, forked from app/lib/allocation-workflows.js on 16 Oct 2026 so v4 can change
// allocation without touching v3. "v3" below means where this came from; the
// templates it names are v4's copies in app/views/v4/includes/allocation/.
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
function statusColumn (tabs, label) {
  return {
    key: 'status',
    kind: 'tag',
    label: label || 'Status',
    ariaSort: true,
    tabs: tabs || ['mine', 'to-action', 'completed'],
    field: 'displayStatus',
    classField: 'displayStatusClass',
    sortValue: { always: ['displayStatusSortKey'], fallback: { field: 'displayStatus' } }
  }
}

// Who is carrying the case. Hidden on own-work panels, where every row is the
// current user's and the column would say the same name all the way down.
function assignedToColumn (opts) {
  return {
    key: 'assigned-to',
    kind: 'assigned-to',
    label: 'Assigned to',
    ariaSort: true,
    omitTabs: (opts && opts.omitTabs) || ['mine', 'to-action', 'completed'],
    sortValue: { whenActive: ['pendingSortKey'], fallback: { field: 'allocatedToName', or: '!' } }
  }
}

// The two own-work tabs a basic user sees. Copy and labels are the same in
// every workflow — "To action" and "Completed", the certificates journey's
// labels, settled for every process on 13 October 2026.
function ownWorkTabs () {
  return [
    {
      id: 'to-action',
      label: 'To action',
      dataKey: 'mineTab',
      sortColumn: 'date',
      sortDir: 'ascending',
      summaryText: 'submission{n_s} to action',
      captionText: 'Active submissions',
      emptyText: 'You have no submissions to action.'
    },
    {
      id: 'completed',
      label: 'Completed',
      dataKey: 'mineCompletedTab',
      sortColumn: 'date',
      sortDir: 'descending',
      summaryText: 'completed submission{n_s}',
      captionText: 'Completed submissions',
      emptyText: 'No completed submissions.'
    }
  ]
}

// The admin user's tabs, by who holds the work: the one definition every v4
// list reads (certificates through `tabs` below, registration, packaging data
// and approved people through allocationListLocals), so their order, labels
// and copy change in one place. `noun` is what a case is called: 'submission'
// or 'application'. `kind` says which actions the tab offers.
function adminTabs (noun) {
  var n = noun || 'submission'
  var N = n.charAt(0).toUpperCase() + n.slice(1)
  return [
    { id: 'unassigned', kind: 'unassigned', label: 'Unassigned', dataKey: 'unassignedTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'unassigned ' + n + '{n_s}', captionText: 'Unassigned ' + n + 's', emptyText: 'No unassigned ' + n + 's.', noUnassign: true, downloadable: true },
    { id: 'mine', kind: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: 'You have no ' + n + 's assigned to you.' },
    // Every row here is held, so it goes back to the pot before anyone else
    // can take it: Unassign is the only action.
    { id: 'team', kind: 'team', label: 'Assigned to team', dataKey: 'teamTab', sortColumn: 'date', sortDir: 'ascending', summaryText: n + '{n_s} assigned to the team', captionText: N + 's assigned to the team', buttonObject: n + 's assigned to the team', emptyText: 'No ' + n + 's assigned to the team.', downloadable: true, unassignOnly: true },
    // Decided work, tagged with its status, with whoever decided it.
    { id: 'completed', kind: 'completed', label: 'Completed', dataKey: 'completedTab', sortColumn: 'date', sortDir: 'descending', summaryText: 'completed ' + n + '{n_s}', captionText: 'Completed ' + n + 's', emptyText: 'No completed ' + n + 's.', readOnly: true, downloadable: true }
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

// The registration lanes: lib/data/registrations.js, shared with CDP
// migration option 2.
var REGISTRATION_LANE_SUB_NAV = {
  ariaLabel: 'Filter by producer type',
  param: 'producer-type',
  items: require('../data/registrations').LANES.map(function (l) { return { value: l.value, label: l.label } })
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
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'queried', label: 'Queried', dataKey: 'queriedTab', countKey: 'queriedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'queried submission{n_s}', captionText: 'Queried submissions', emptyText: 'No queried submissions.' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'granted', label: 'Granted', dataKey: 'grantedTab', countKey: 'grantedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'granted submission{n_s}', captionText: 'Granted submissions', emptyText: 'No granted submissions.' },
    { id: 'refused', label: 'Refused', dataKey: 'refusedTab', countKey: 'refusedCount', sortColumn: 'date', sortDir: 'descending', summaryText: 'refused submission{n_s}', captionText: 'Refused submissions', emptyText: 'No refused submissions.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
// options.cancellations — the admin user's Completed tab: what happened to each
// cancelled submission, so a team lead can chase from the list (brief
// 2026-11-09-v4-csoc-cancelled-submissions). An accepted row has none of it,
// so Not applicable, sorted after the real values on the first click.
var cancellationColumns = [
  {
    key: 'date-cancelled',
    kind: 'date',
    label: 'Date cancelled',
    ariaSort: true,
    dataType: 'date',
    tabs: ['completed'],
    field: 'cancelledDate',
    noDataText: 'Not applicable',
    sortValue: { fallback: { field: 'cancelledDateIso', or: '9999' } }
  },
  {
    key: 'cancel-reason',
    kind: 'text',
    label: 'Reason',
    ariaSort: true,
    tabs: ['completed'],
    field: 'cancelReason',
    noDataText: 'Not applicable',
    sortValue: { fallback: { field: 'cancelReason', or: 'zzzz' } }
  },
  {
    key: 'resubmission-status',
    kind: 'tag',
    label: 'Re-submission status',
    ariaSort: true,
    tabs: ['completed'],
    field: 'resubmissionStatus',
    classField: 'resubmissionStatusClass',
    noDataText: 'Not applicable',
    sortValue: { fallback: { field: 'resubmissionSortKey', or: '5' } }
  }
]

var certificates = {
  key: 'certificates',
  listPage: 'certificates',
  detailPage: 'certificate-details',
  idField: 'orgId',
  idParam: 'orgId',
  rowLabelField: 'orgName',
  rowIdAttr: true,
  listHeading: 'View certificates and statements of compliance',
  listCaption: '2026 relevant year',
  defaultTab: 'pending',
  searchParam: 'mvp-coc-search',
  searchLabel: 'Search by organisation name or ID',
  searchErrorText: 'Enter an organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  searchTableCompact: true,
  subNav: PRODUCER_TYPE_SUB_NAV,
  copy: copy({
    assignBannerSuffix: '',
    alreadyAssignedSuffix: '.',
    selfAssignBannerLink: false,
    mineUnassignLabel: 'Unassign'
  }),

  // options.obligations — the basic user's own-work list keeps the figures
  // main shows: Recycling obligations and Percentage met for direct
  // producers, Regulation 43 for schemes. The admin list allocates and
  // leaves those figures to the submission page.
  columnsFor: function (producerType, options) {
    var showObligations = !!(options || {}).obligations
    var obligationColumns = showObligations && producerType !== 'compliance-scheme'
      ? [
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
          sortValue: { fallback: { field: 'obligationPercent' } }
        }
      ]
      : []
    var middle = showObligations && producerType === 'compliance-scheme'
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
          // A row waiting on a re-submission carries no declaration either.
          emptyWhenBlank: true,
          // Every row on Not submitted says No data, so nothing to sort there.
          noSortTabs: ['not-submitted'],
          emptyText: 'No data',
          emptySortValue: '-1',
          sortValue: { binary: { field: 'reg43Status', equals: 'compliant' } }
        }
      ]
      : obligationColumns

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
        // A certificate not yet submitted will have a date, so No data, not
        // Not applicable (decision, 2 Nov 2026).
        emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] },
        emptyText: 'No data',
        noDataText: 'No data',
        sortValue: {
          always: ['dateSortKey'],
          whenActive: ['acceptedSortKey'],
          // Day and time, as the live service sorts on its created timestamp.
          fallback: { field: 'submittedAt' }
        }
      },
      // Named as in search (decision, 2 Nov 2026).
      statusColumn(['unassigned', 'team', 'mine', 'to-action', 'completed'], 'Submission status')
    ]).concat((options || {}).cancellations ? cancellationColumns : []).concat([
      // Completed keeps the column: a finished submission sits with whoever
      // decided it.
      assignedToColumn({ omitTabs: ['unassigned', 'mine', 'to-action'] })
    ])
  },

  // options.obligations — as columnsFor: the figures show on the basic
  // user's search, not the admin's, so each matches its own list (schemes:
  // Regulation 43 only, decision 2 Nov 2026).
  searchColumnsFor: function (producerType, options) {
    var middle = !(options || {}).obligations ? [] : producerType === 'compliance-scheme'
      ? [
        { key: 'reg43', kind: 'binary-tag', label: 'Regulation 43', field: 'reg43Status', equals: 'compliant', trueLabel: 'Compliant', falseLabel: 'Not compliant', emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] }, emptyText: 'No data' }
      ]
      : [
        { key: 'obligations', kind: 'binary-tag', label: 'Recycling obligations', field: 'obligationStatus', equals: 'met', trueLabel: 'Met', falseLabel: 'Not met' },
        { key: 'percentage', kind: 'percent', label: 'Percentage met', field: 'obligationPercent' }
      ]

    // The same columns, in the same order, as main's search results.
    return [
      { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName', hrefField: 'viewUrl' },
      { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
      { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
    ].concat(middle).concat([
      // When THIS submission arrived. A Not submitted one never did.
      { key: 'submitted', kind: 'date', label: 'Date submitted', field: 'displaySubmittedDate', emptyWhen: { field: 'displayStatus', in: ['Not submitted'] }, emptyText: 'No data', noDataText: 'No data' }
    ])
  },

  // The list is the pending work, split by who holds it, plus what is done.
  // Not submitted is not work anyone holds, so it has no tab.
  tabs: adminTabs('submission'),

  ownWorkTabs: ownWorkTabs(),

  headlineHeading: 'Pending submissions',
  // A certificate's figure is not a single status: it is read from the
  // submission and the review together, so each column carries its own test.
  // These mirror the tab definitions, so the per-person figures reconcile with
  // the Pending / Accepted tab counts above them. Not submitted is not work
  // anyone holds, so it has no column.
  workloadColumns: [
    {
      key: 'pending',
      label: 'Assigned',
      predicate: function (c) {
        return c.submissionStatus !== 'Not submitted' &&
               c.submissionStatus !== 'Late' &&
               c.reviewStatus === 'Pending'
      }
    },
    {
      key: 'accepted',
      label: 'Completed',
      predicate: function (c) { return c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled' }
    }
  ],
  // The active caseload behind the heaviest-first sort: a certificate awaiting
  // review, but not one that was never submitted.
  workloadActivePredicate: function (c) {
    return c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted'
  },
  workloadRowAction: true,
  workloadCaption: 'Caseload by basic user and submission status',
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
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending', summaryText: 'accepted submission{n_s}', captionText: 'Accepted submissions', emptyText: 'No accepted submissions.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending', summaryText: 'rejected submission{n_s}', captionText: 'Rejected submissions', emptyText: 'No rejected submissions.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
  // What a case is called in the hidden text on the list's buttons.
  caseNoun: 'applications',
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
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'pending application{n_s}', captionText: 'Pending applications', emptyText: 'No pending applications.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending', summaryText: 'accepted application{n_s}', captionText: 'Accepted applications', emptyText: 'No accepted applications.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending', summaryText: 'rejected application{n_s}', captionText: 'Rejected applications', emptyText: 'No rejected applications.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
// CASEWORKING JOURNEYS
// ============================================
// The three caseworking allocation journeys — registration, packaging data and
// enrolment — worked through the same shared components as everything above.
//
// They are separate configs rather than reuses of the four above because they
// are the same processes seen through a different lens: the caseworking
// registration list is keyed by refNumber (one case per submission) where the
// old cdp-migration one was keyed by orgId (one case per organisation), and each
// shows the columns its own list has always shown.
//
// Their banner wording follows the certificates journey, so all four lists say
// the same thing: "3 submissions assigned to Rachel Adams".
var CASEWORKING_COPY = copy({
  assignBannerSuffix: '',
  alreadyAssignedSuffix: '.',
  selfAssignBannerLink: false,
  mineUnassignLabel: 'Unassign'
})

// The status column appears only where a tab mixes statuses. Registration and
// packaging data show it on every own-work tab; enrolment shows it on
// "Assigned to me" alone, as it always has.
var CASEWORKING_STATUS_TABS = ['mine', 'to-action', 'completed']

// --------------------------------------------
// CASEWORKING — REGISTRATION
// --------------------------------------------
var caseworkingRegistration = {
  key: 'caseworking-registration',
  listPage: 'registrations',
  detailPage: 'registration-details',
  idField: 'refNumber',
  idParam: 'ref',
  rowLabelField: 'orgName',
  listHeading: 'Manage registration submissions',
  defaultTab: 'pending',
  searchParam: 'reg-search',
  searchLabel: 'Search by organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  // One row per submission: a scheme's large and small registrations are
  // separate submissions in separate windows, so four lanes, as option 2.
  subNav: REGISTRATION_LANE_SUB_NAV,
  copy: CASEWORKING_COPY,
  statusRank: { 'Pending': 1, 'Queried': 2, 'Granted': 3, 'Refused': 4, 'Cancelled': 5 },
  // Everything but a settled Granted registration is still open to a decision.
  // A granted one re-opens when its re-submission is anything but Granted —
  // the adapter sets `forceDecidable` on those.
  decidableStatuses: ['Pending', 'Queried', 'Refused', 'Cancelled'],
  backToListText: 'Go back to all submissions',

  // Registration type is the split the sub-nav already makes on the compliance
  // scheme view, so it only earns a column on the direct producer list.
  columnsFor: function (producerType) {
    var cols = [
      nameColumn(),
      { key: 'orgId', kind: 'text', label: 'Organisation ID', ariaSort: true, field: 'orgId' },
      { key: 'refNumber', kind: 'text', label: 'Reference number', ariaSort: true, field: 'refNumber' }
    ]

    if (String(producerType).indexOf('compliance-scheme') !== 0) {
      cols.push({
        key: 'registrationType',
        kind: 'text',
        label: 'Registration type',
        ariaSort: true,
        field: 'typeLabel',
        sortValue: { fallback: { field: 'typeLabel' } }
      })
    }

    cols.push({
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
    })
    cols.push(statusColumn(CASEWORKING_STATUS_TABS))
    cols.push(assignedToColumn())
    return cols
  },

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName' },
    { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
    { key: 'refNumber', kind: 'text', label: 'Reference number', field: 'refNumber' },
    { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'queried', label: 'Queried', dataKey: 'queriedTab', countKey: 'queriedCount', statuses: ['Queried'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'queried submission{n_s}', captionText: 'Queried submissions', emptyText: 'No queried submissions.' },
    // Unassigned first, so the work nobody is carrying is what the admin user
    // sees at the top of the queue they allocate from.
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'granted', label: 'Granted', dataKey: 'grantedTab', countKey: 'grantedCount', statuses: ['Granted'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'granted submission{n_s}', captionText: 'Granted submissions', emptyText: 'No granted submissions.' },
    { id: 'refused', label: 'Refused', dataKey: 'refusedTab', countKey: 'refusedCount', statuses: ['Refused'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'refused submission{n_s}', captionText: 'Refused submissions', emptyText: 'No refused submissions.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
  },

  // Querying a registration has a button but no journey behind it yet, so it
  // sits between the two decisions as an inert action — exactly where it is on
  // screen today.
  //
  // The refuse banner's "registrationsubmission" is the wording that is live
  // today, carried across as-is rather than quietly corrected.
  actions: [
    {
      key: 'grant',
      path: 'grant-registration',
      kind: 'confirm',
      field: 'confirm-grant',
      status: 'Granted',
      errorText: 'Select yes or no',
      copy: {
        pageTitle: 'Grant registration',
        legend: 'Are you sure you want to grant this registration?',
        buttonLabel: 'Grant registration',
        successTitle: 'Submission has been granted',
        successHeading: "'s submission has been granted"
      }
    },
    {
      key: 'query',
      kind: 'inert',
      copy: {
        buttonLabel: 'Query registration',
        buttonClasses: 'govuk-button--secondary'
      }
    },
    {
      key: 'refuse',
      path: 'refuse-registration',
      kind: 'reason',
      field: 'refuse-reason',
      status: 'Refused',
      errorText: 'Enter why you are refusing this registration',
      copy: {
        pageTitle: 'Refuse registration',
        legend: 'Why are you refusing this registration submission?',
        hint: 'If you refuse this submission, the organisation will need to re-submit their application and pay any associated fee.',
        submitLabel: 'Refuse registration',
        buttonLabel: 'Refuse registration',
        successTitle: 'Submission has been refused',
        successHeading: "'s registrationsubmission has been refused"
      }
    }
  ]
}

// --------------------------------------------
// CASEWORKING — PACKAGING DATA
// --------------------------------------------
var caseworkingPackagingData = {
  key: 'caseworking-packaging-data',
  listPage: 'submissions',
  detailPage: 'submission-details',
  idField: 'refNumber',
  idParam: 'ref',
  rowLabelField: 'orgName',
  listHeading: 'Manage packaging data submissions',
  defaultTab: 'pending',
  searchParam: 'reg-search',
  searchLabel: 'Search by organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  subNav: PRODUCER_TYPE_SUB_NAV,
  copy: CASEWORKING_COPY,
  statusRank: { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 },
  decidableStatuses: ['Pending'],
  backToListText: 'Go back to all submissions',

  columnsFor: function (producerType) {
    var cols = [
      nameColumn(),
      { key: 'orgId', kind: 'text', label: 'Organisation ID', ariaSort: true, field: 'orgId' }
    ]

    if (producerType !== 'compliance-scheme') {
      cols.push({
        key: 'organisationType',
        kind: 'text',
        label: 'Organisation type',
        ariaSort: true,
        field: 'typeLabel',
        sortValue: { fallback: { field: 'typeLabel' } }
      })
    }

    cols.push({
      key: 'date',
      kind: 'date',
      label: 'Date submitted',
      ariaSort: true,
      dataType: 'date',
      field: 'date',
      fallback: '—',
      sortValue: {
        whenActive: ['dateSortKey', 'acceptedSortKey', 'rejectedSortKey'],
        fallback: { field: 'submissionDateIso' }
      }
    })
    cols.push({
      key: 'period',
      kind: 'text',
      label: 'Submission period',
      ariaSort: true,
      field: 'SubmissionPeriod',
      fallback: '—',
      sortValue: { fallback: { field: 'SubmissionPeriod' } }
    })
    cols.push(statusColumn(CASEWORKING_STATUS_TABS))
    cols.push(assignedToColumn())
    return cols
  },

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Organisation name', field: 'orgName' },
    { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
    { key: 'status', kind: 'tag', label: 'Submission status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending', summaryText: 'pending submission{n_s}', captionText: 'Pending submissions', emptyText: 'No pending submissions.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'accepted submission{n_s}', captionText: 'Accepted submissions', emptyText: 'No accepted submissions.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'rejected submission{n_s}', captionText: 'Rejected submissions', emptyText: 'No rejected submissions.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
  },

  actions: [
    {
      key: 'accept',
      path: 'accept-submission',
      kind: 'confirm',
      field: 'confirm-accept',
      status: 'Accepted',
      errorText: 'Select yes or no',
      copy: {
        pageTitle: 'Accept submission',
        legend: 'Are you sure you want to accept this submission?',
        buttonLabel: 'Accept',
        successTitle: 'Submission has been accepted',
        successHeading: "'s packaging submission has been accepted"
      }
    },
    {
      key: 'reject',
      path: 'reject-submission',
      kind: 'reason',
      field: 'reject-reason',
      status: 'Rejected',
      errorText: 'Enter why you are rejecting this submission',
      copy: {
        pageTitle: 'Reject submission',
        legend: 'Why are you rejecting this submission?',
        hint: "We'll use this information in an email to {name} and add it to the submission details.",
        submitLabel: 'Reject submission',
        buttonLabel: 'Reject',
        buttonClasses: 'govuk-button--warning',
        successTitle: 'Submission has been rejected',
        successHeading: "'s packaging data submission has been rejected"
      }
    }
  ]
}

// --------------------------------------------
// CASEWORKING — ENROLMENT
// --------------------------------------------
// One row per person application. The columns are the v1 approved-person list's
// own — organisation, application date and the kind of person applying — and
// the status column appears on "Assigned to me" alone, as it always has here.
var caseworkingEnrolment = {
  // What a case is called in the hidden text on the list's buttons.
  caseNoun: 'applications',
  key: 'caseworking-enrolment',
  listPage: 'applications',
  detailPage: 'application-details',
  idField: 'id',
  idParam: 'id',
  rowLabelField: 'name',
  nameLabel: 'Organisation',
  idLabel: 'Type',
  listHeading: 'Applications for approved and delegated people',
  listCaption: 'Environment Agency',
  defaultTab: 'pending',
  searchParam: 'reg-search',
  searchLabel: 'Search by organisation name or ID',
  searchNoResultsText: 'Check the spelling, or search for part of the organisation name or ID.',
  subNav: {
    ariaLabel: 'Filter by application type',
    param: 'application-type',
    items: [
      { value: 'approved-person', label: 'Approved people' },
      { value: 'delegated-person', label: 'Delegated people' }
    ]
  },
  copy: CASEWORKING_COPY,
  statusRank: { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 },
  decidableStatuses: ['Pending'],
  backToListText: 'Go back to all applications',
  activityHeading: 'Application history',

  columns: [
    nameColumn({ label: 'Organisation' }),
    {
      key: 'date',
      kind: 'date',
      label: 'Application date',
      ariaSort: true,
      dataType: 'date',
      field: 'applicationDate',
      fallback: '—',
      sortValue: {
        whenActive: ['dateSortKey', 'acceptedSortKey', 'rejectedSortKey'],
        fallback: { field: 'applicationDateIso' }
      }
    },
    { key: 'type', kind: 'text', label: 'Type', ariaSort: true, field: 'type', sortValue: { fallback: { field: 'type' } } },
    statusColumn(['mine']),
    assignedToColumn()
  ],

  searchColumns: [
    { key: 'name', kind: 'link', label: 'Organisation', field: 'orgName' },
    { key: 'orgId', kind: 'text', label: 'Organisation ID', field: 'orgId' },
    { key: 'status', kind: 'tag', label: 'Application status', field: 'displayStatus', classField: 'displayStatusClass' }
  ],

  tabs: [
    { id: 'mine', label: 'Assigned to me', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending', summaryText: 'assigned to you', captionText: 'Assigned to you', emptyText: ' ' },
    { id: 'pending', label: 'Pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending', summaryText: 'pending application{n_s}', captionText: 'Pending applications', emptyText: 'No pending applications.' },
    { id: 'accepted', label: 'Accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'accepted application{n_s}', captionText: 'Accepted applications', emptyText: 'No accepted applications.' },
    { id: 'rejected', label: 'Rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'ascending', summaryText: 'rejected application{n_s}', captionText: 'Rejected applications', emptyText: 'No rejected applications.' }
  ],

  ownWorkTabs: ownWorkTabs(),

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
  },

  // Accepting posts straight from the detail page with no confirmation screen,
  // and the rejection reason is optional — both as the v1 approved-person pages
  // have always worked.
  actions: [
    {
      key: 'accept',
      path: 'accept-application',
      kind: 'immediate',
      status: 'Accepted',
      copy: {
        buttonLabel: 'Accept',
        successTitle: 'Application has been accepted',
        successHeading: ' is now an approved person'
      }
    },
    {
      key: 'reject',
      path: 'reject-application',
      kind: 'reason',
      field: 'reasonForRejection',
      status: 'Rejected',
      errorText: 'Enter why you are rejecting this application',
      copy: {
        pageTitle: 'Reject application',
        legend: 'Why are you rejecting {name}?',
        hint: 'We use this information in an email to {name}',
        maxlength: 200,
        rows: 5,
        optional: true,
        cancelAsLink: true,
        submitLabel: 'Reject application',
        buttonLabel: 'Reject',
        buttonClasses: 'govuk-button--warning',
        successTitle: 'Application has been rejected',
        successHeading: ' has been rejected'
      }
    }
  ]
}

module.exports = {
  registration: registration,
  certificates: certificates,
  packagingData: packagingData,
  approvedPersons: approvedPersons,
  caseworkingRegistration: caseworkingRegistration,
  caseworkingPackagingData: caseworkingPackagingData,
  caseworkingEnrolment: caseworkingEnrolment,
  nameColumn: nameColumn,
  statusColumn: statusColumn,
  assignedToColumn: assignedToColumn,
  ownWorkTabs: ownWorkTabs,
  adminTabs: adminTabs,
  copy: copy,
  PRODUCER_TYPE_SUB_NAV: PRODUCER_TYPE_SUB_NAV
}
