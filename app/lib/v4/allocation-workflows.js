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

// Every word here comes from a words file (app/lib/page-content.js), read
// when a workflow is used, so an edit shows on the next page load. Words a
// page shows are read with pageContent(), as a template reads them, so edit
// mode can outline them on the page; a noun filled into other words is read
// with load(), so it carries no edit marks. The workflows no v4 route reads
// (registration, packagingData, approvedPersons and the three caseworking
// ones) take theirs from workflow-settings.content.md.
const pageContent = require('../page-content')

// The words of the settings no v4 page shows.
function settingsWords () {
  const wfWords = pageContent.pageContent('v4/includes/allocation/workflow-settings')
  return wfWords
}

// Each tab spec with its words (label, summaryText, captionText, emptyText)
// from a workflow's tabs group in workflow-settings.content.md, by id.
function withTabWords (words, specs) {
  return specs.map(function (spec) {
    if (!words || !words[spec.id]) throw new Error('v4/includes/allocation/workflow-settings.content.md: no tab words for ' + spec.id)
    return Object.assign({}, spec, words[spec.id])
  })
}

// --------------------------------------------
// Shared copy
// --------------------------------------------
// Wording that is genuinely the same everywhere lives here. A workflow
// overrides an entry only where its live copy differs today — each override is
// a piece of drift someone can decide to settle, not a design decision.
const DEFAULT_COPY = {
  assignBannerSuffix: '.',
  alreadyAssignedSuffix: '',
  selfAssignBannerLink: true
}

// mineUnassignLabel: the overrides' own, or the default words.
function copy (overrides) {
  const o = overrides || {}
  const wfWords = o.mineUnassignLabel ? null : settingsWords()
  return Object.assign({}, DEFAULT_COPY, { mineUnassignLabel: o.mineUnassignLabel || wfWords.defaults.mineUnassignLabel }, o)
}

// --------------------------------------------
// Column builders
// --------------------------------------------
// The columns every list has, so their markup and sort behaviour cannot drift.

// Organisation or person name, linked to the detail page.
function nameColumn (opts) {
  const o = opts || {}
  const wfWords = o.label ? null : settingsWords()
  return {
    key: 'name',
    kind: 'link',
    label: o.label || wfWords.defaults.nameColumn,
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
  const wfWords = label ? null : settingsWords()
  return {
    key: 'status',
    kind: 'tag',
    label: label || wfWords.defaults.statusColumn,
    ariaSort: true,
    tabs: tabs || ['mine', 'to-action', 'completed'],
    field: 'displayStatus',
    classField: 'displayStatusClass',
    sortValue: { always: ['displayStatusSortKey'], fallback: { field: 'displayStatus' } }
  }
}

// Who is carrying the case. Hidden on own-work panels, where every row is the
// current user's and the column would say the same name all the way down.
// opts.label: the list's own heading.
function assignedToColumn (opts) {
  const wfWords = opts && opts.label ? null : settingsWords()
  return {
    key: 'assigned-to',
    kind: 'assigned-to',
    label: (opts && opts.label) || wfWords.defaults.assignedTo,
    ariaSort: true,
    omitTabs: (opts && opts.omitTabs) || ['mine', 'to-action', 'completed'],
    sortValue: { whenActive: ['pendingSortKey'], fallback: { field: 'allocatedToName', or: '!' } }
  }
}

// A tab's words (label, summaryText, captionText, emptyText, buttonObject)
// from the shared tabs words file, with {noun} and {Noun} filled. Read on
// each call, so an edit shows on the next page load. No group: a tab both
// personas share (Completed).
function tabWords (group, id, noun) {
  const file = pageContent.pageContent('v4/includes/allocation/tabs-list')
  const words = (group ? file[group] : file)[id]
  if (!words) throw new Error('v4/includes/allocation/tabs-list.content.md: no words for ' + (group ? group + '.' : '') + id)
  const gaps = { noun, Noun: noun.charAt(0).toUpperCase() + noun.slice(1) }
  const out = {}
  Object.keys(words).forEach(function (k) { out[k] = pageContent.fill(words[k], gaps) })
  return out
}

// The two own-work tabs a basic user sees. Copy and labels are the same in
// every workflow — "To action" and "Completed", the certificates journey's
// labels, settled for every process on 13 October 2026. `noun` as adminTabs'.
function ownWorkTabs (noun) {
  const tabsWords = pageContent.load('v4/includes/allocation/tabs-list')
  const n = noun || tabsWords.noun
  return [
    Object.assign({ id: 'to-action', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending' }, tabWords('ownWorkTabs', 'to-action', n)),
    Object.assign({ id: 'completed', dataKey: 'mineCompletedTab', sortColumn: 'date', sortDir: 'descending' }, tabWords(null, 'completed', n))
  ]
}

// The admin user's tabs, by who holds the work: the one definition every v4
// list reads (certificates through `tabs` below, registration, packaging data
// and approved people through allocationListLocals), so their order, labels
// and copy change in one place. `noun` is what a case is called: 'submission'
// or 'application', or the tabs words file's own noun when none is given.
// `kind` says which actions the tab offers.
function adminTabs (noun) {
  const tabsWords = pageContent.load('v4/includes/allocation/tabs-list')
  const n = noun || tabsWords.noun
  return [
    Object.assign({ id: 'unassigned', kind: 'unassigned', dataKey: 'unassignedTab', sortColumn: 'date', sortDir: 'ascending', noUnassign: true, downloadable: true }, tabWords('adminTabs', 'unassigned', n)),
    Object.assign({ id: 'mine', kind: 'mine', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending' }, tabWords('adminTabs', 'mine', n)),
    // Every row here is held, so it goes back to the pot before anyone else
    // can take it: Unassign is the only action.
    Object.assign({ id: 'team', kind: 'team', dataKey: 'teamTab', sortColumn: 'date', sortDir: 'ascending', downloadable: true, unassignOnly: true }, tabWords('adminTabs', 'team', n)),
    // Decided work, tagged with its status, with whoever decided it. Held by
    // no one once decided, so Assign and Assign to me take a case to cancel
    // it (user, 2 Dec 2026).
    Object.assign({ id: 'completed', kind: 'completed', dataKey: 'completedTab', sortColumn: 'date', sortDir: 'descending', noUnassign: true, downloadable: true }, tabWords(null, 'completed', n))
  ]
}

// Words from the nav's words file, read on each use so an edit shows on the
// next page load.
const PRODUCER_TYPE_SUB_NAV = {
  param: 'producer-type',
  get ariaLabel () {
    return pageContent.pageContent('v4/certificates-of-compliance/includes/list-producer-type-nav').ariaLabel
  },
  get items () {
    const navWords = pageContent.pageContent('v4/certificates-of-compliance/includes/list-producer-type-nav')
    return [
      { value: 'direct-producer', label: navWords.items['direct-producer'] },
      { value: 'compliance-scheme', label: navWords.items['compliance-scheme'] }
    ]
  }
}

// The registration lanes: lib/data/registrations.js, shared with CDP
// migration option 2.
const REGISTRATION_LANES = require('../data/registrations').LANES
function registrationLaneSubNav () {
  const wfWords = settingsWords()
  return {
    ariaLabel: wfWords.caseworking.registrationLanes,
    param: 'producer-type',
    items: REGISTRATION_LANES.map(function (l) { return { value: l.value, label: l.label } })
  }
}

// ============================================
// REGISTRATION
// ============================================
// No v4 route reads this workflow: a function, so its words are read on use.
function registration () {
  const wfWords = settingsWords()
  return {
    key: 'registration',
    listPage: 'registrations',
    detailPage: 'registration-details',
    idField: 'orgId',
    idParam: 'orgId',
    rowLabelField: 'orgName',
    listHeading: wfWords.registration.listHeading,
    defaultTab: 'pending',
    searchParam: 'reg-search',
    searchLabel: wfWords.registration.searchLabel,
    searchNoResultsText: wfWords.registration.searchNoResultsText,
    subNav: PRODUCER_TYPE_SUB_NAV,
    copy: copy(),

    columns: [
      nameColumn(),
      { key: 'orgId', kind: 'text', label: wfWords.registration.columns.orgId, ariaSort: true, field: 'orgId' },
      {
        key: 'date',
        kind: 'date',
        label: wfWords.registration.columns.date,
        ariaSort: true,
        dataType: 'date',
        field: 'date',
        fallback: '—',
        sortValue: {
          whenActive: ['dateSortKey', 'grantedSortKey', 'queriedSortKey', 'refusedSortKey'],
          fallback: { field: 'submissionDateIso' }
        }
      },
      { key: 'year', kind: 'text', label: wfWords.registration.columns.year, ariaSort: true, field: 'year', sortValue: { fallback: { field: 'year' } } },
      statusColumn(),
      {
        key: 'resubmission',
        kind: 'tag-optional',
        label: wfWords.registration.columns.resubmission,
        ariaSort: true,
        field: 'resubmissionStatus',
        colourField: 'resubmissionStatusColour',
        sortValue: { fallback: { field: 'resubmissionStatus', or: '!' } }
      },
      assignedToColumn()
    ],

    searchColumns: [
      { key: 'name', kind: 'link', label: wfWords.registration.searchColumns.name, field: 'orgName' },
      { key: 'orgId', kind: 'text', label: wfWords.registration.searchColumns.orgId, field: 'orgId' },
      { key: 'status', kind: 'tag', label: wfWords.registration.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    // Every registration submission sits in exactly one status tab — Cancelled is
    // not a registration status (it belongs to the certificate process), so there
    // is no out-of-tabs bucket.
    tabs: withTabWords(wfWords.registration.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending' },
      { id: 'queried', dataKey: 'queriedTab', countKey: 'queriedCount', sortColumn: 'date', sortDir: 'descending' },
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', sortColumn: 'date', sortDir: 'ascending' },
      { id: 'granted', dataKey: 'grantedTab', countKey: 'grantedCount', sortColumn: 'date', sortDir: 'descending' },
      { id: 'refused', dataKey: 'refusedTab', countKey: 'refusedCount', sortColumn: 'date', sortDir: 'descending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.registration.headlineHeading,
    workloadColumns: [
      { key: 'queried', label: wfWords.registration.workloadColumns.queried, status: 'Queried' },
      { key: 'pending', label: wfWords.registration.workloadColumns.pending, status: 'Pending' },
      { key: 'granted', label: wfWords.registration.workloadColumns.granted, status: 'Granted' },
      { key: 'refused', label: wfWords.registration.workloadColumns.refused, status: 'Refused' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.registration.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: {
      submitted: wfWords.registration.activityLabels.submitted,
      unassigned: wfWords.registration.activityLabels.unassigned,
      granted: wfWords.registration.activityLabels.granted,
      refused: wfWords.registration.activityLabels.refused
    }
  }
}

// ============================================
// CERTIFICATES AND STATEMENTS OF COMPLIANCE
// ============================================
// The middle columns change with the producer type: a direct producer's
// certificate is measured on its recycling obligations, a compliance scheme's
// statement also has to declare Regulation 43. `columnsFor` gives the route the
// right set for the view it is rendering.
const certificates = {
  key: 'certificates',
  listPage: 'certificates',
  detailPage: 'certificate-details',
  idField: 'orgId',
  idParam: 'orgId',
  rowLabelField: 'orgName',
  rowIdAttr: true,
  // The list's heading, caption and search words, read on each use so an edit
  // shows on the next page load.
  get listHeading () { return pageContent.pageContent('v4/certificates-of-compliance/includes/list-content').heading },
  get listCaption () { return pageContent.pageContent('v4/certificates-of-compliance/includes/list-content').caption },
  defaultTab: 'pending',
  searchParam: 'mvp-coc-search',
  get searchLabel () { return pageContent.pageContent('v4/certificates-of-compliance/includes/list-search').searchLabel },
  get searchErrorText () { return pageContent.pageContent('v4/certificates-of-compliance/includes/list-search').searchError },
  get searchNoResultsText () { return pageContent.pageContent('v4/certificates-of-compliance/includes/list-search').noResults },
  searchTableCompact: true,
  subNav: PRODUCER_TYPE_SUB_NAV,
  // The Assigned to me tab's Unassign button: the same word as the list's
  // Unassign button, which list-tabs.njk matches to add its hidden text.
  get copy () {
    const listWords = pageContent.pageContent('v4/certificates-of-compliance/includes/list-content')
    return copy({
      assignBannerSuffix: '',
      alreadyAssignedSuffix: '.',
      selfAssignBannerLink: false,
      mineUnassignLabel: listWords.unassign
    })
  },

  // options.obligations — the basic user's own-work list keeps the figures
  // main shows: Recycling obligations and Percentage met for direct
  // producers, Regulation 43 for schemes. The admin list allocates and
  // leaves those figures to the submission page.
  columnsFor: function (producerType, options) {
    const cellWords = pageContent.pageContent('v4/certificates-of-compliance/includes/list-table-cells')
    const showObligations = !!(options || {}).obligations
    const obligationColumns = showObligations && producerType !== 'compliance-scheme'
      ? [
          {
            key: 'obligations',
            kind: 'binary-tag',
            label: cellWords.columns.recyclingObligations,
            ariaSort: true,
            field: 'obligationStatus',
            equals: 'met',
            trueLabel: cellWords.tags.met,
            falseLabel: cellWords.tags.notMet,
            sortValue: { binary: { field: 'obligationStatus', equals: 'met' } }
          },
          {
            key: 'percentage',
            kind: 'percent',
            label: cellWords.columns.percentageMet,
            ariaSort: true,
            field: 'obligationPercent',
            sortValue: { fallback: { field: 'obligationPercent' } }
          }
        ]
      : []
    const middle = showObligations && producerType === 'compliance-scheme'
      ? [
          {
            key: 'reg43',
            kind: 'binary-tag',
            label: cellWords.columns.regulation43,
            ariaSort: true,
            field: 'reg43Status',
            equals: 'compliant',
            trueLabel: cellWords.tags.compliant,
            falseLabel: cellWords.tags.notCompliant,
            // A statement that was never submitted has not declared Regulation 43,
            // so there is nothing to be compliant or non-compliant about.
            emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] },
            // A row waiting on a re-submission carries no declaration either.
            emptyWhenBlank: true,
            // Every row on Not submitted says No data, so nothing to sort there.
            noSortTabs: ['not-submitted'],
            emptyText: cellWords.noData,
            emptySortValue: '-1',
            sortValue: { binary: { field: 'reg43Status', equals: 'compliant' } }
          }
        ]
      : obligationColumns

    return [
      nameColumn({ label: cellWords.columns.organisationName, hrefField: 'viewUrl' }),
      { key: 'orgId', kind: 'text', label: cellWords.columns.organisationId, field: 'orgId' }
    ].concat(middle).concat([
      {
        key: 'date',
        kind: 'date',
        label: cellWords.columns.dateSubmitted,
        ariaSort: true,
        dataType: 'date',
        // The Not submitted tab is entirely rows with no submission date.
        omitTabs: ['not-submitted'],
        field: 'submissionDate',
        filter: 'displayDate',
        // A certificate not yet submitted will have a date, so No data, not
        // Not applicable (decision, 2 Nov 2026).
        emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] },
        emptyText: cellWords.noData,
        noDataText: cellWords.noData,
        sortValue: {
          always: ['dateSortKey'],
          whenActive: ['acceptedSortKey'],
          // Day and time, as the live service sorts on its created timestamp.
          fallback: { field: 'submittedAt' }
        }
      },
      // Named as in search (decision, 2 Nov 2026).
      statusColumn(['unassigned', 'team', 'mine', 'to-action', 'completed'], cellWords.columns.submissionStatus),
      // Completed keeps the column, headed for who decided it: open work is
      // assigned, accepted or cancelled work was actioned.
      assignedToColumn({ omitTabs: ['unassigned', 'mine', 'to-action', 'completed'], label: cellWords.columns.assignedTo }),
      Object.assign(assignedToColumn({ label: cellWords.columns.actionedBy }), { key: 'actioned-by', omitTabs: null, tabs: ['completed'] })
    ])
  },

  // options.obligations — as columnsFor: the figures show on the basic
  // user's search, not the admin's, so each matches its own list (schemes:
  // Regulation 43 only, decision 2 Nov 2026).
  searchColumnsFor: function (producerType, options) {
    const cellWords = pageContent.pageContent('v4/certificates-of-compliance/includes/list-table-cells')
    const middle = !(options || {}).obligations
      ? []
      : producerType === 'compliance-scheme'
        ? [
            { key: 'reg43', kind: 'binary-tag', label: cellWords.columns.regulation43, field: 'reg43Status', equals: 'compliant', trueLabel: cellWords.tags.compliant, falseLabel: cellWords.tags.notCompliant, emptyWhen: { field: 'submissionStatus', in: ['Not submitted', 'Late'] }, emptyText: cellWords.noData }
          ]
        : [
            { key: 'obligations', kind: 'binary-tag', label: cellWords.columns.recyclingObligations, field: 'obligationStatus', equals: 'met', trueLabel: cellWords.tags.met, falseLabel: cellWords.tags.notMet },
            { key: 'percentage', kind: 'percent', label: cellWords.columns.percentageMet, field: 'obligationPercent' }
          ]

    // The same columns, in the same order, as main's search results.
    return [
      { key: 'name', kind: 'link', label: cellWords.columns.organisationName, field: 'orgName', hrefField: 'viewUrl' },
      { key: 'orgId', kind: 'text', label: cellWords.columns.organisationId, field: 'orgId' },
      { key: 'status', kind: 'tag', label: cellWords.columns.submissionStatus, field: 'displayStatus', classField: 'displayStatusClass' }
    ].concat(middle).concat([
      // When THIS submission arrived. A Not submitted one never did.
      { key: 'submitted', kind: 'date', label: cellWords.columns.dateSubmitted, field: 'displaySubmittedDate', emptyWhen: { field: 'displayStatus', in: ['Not submitted'] }, emptyText: cellWords.noData, noDataText: cellWords.noData }
    ])
  },

  // The list is the pending work, split by who holds it, plus what is done.
  // Not submitted is not work anyone holds, so it has no tab. Getters, so
  // the tab words are read on each use. No noun: the tabs words file's own
  // (submission), as every other CSoC words file falls back to.
  get tabs () { return adminTabs() },

  get ownWorkTabs () { return ownWorkTabs() },

  get headlineHeading () { return pageContent.pageContent('v4/includes/allocation/panel').certificates.headlineHeading },
  // A certificate's figure is not a single status: it is read from the
  // submission and the review together, so each column carries its own test.
  // These mirror the tab definitions, so the per-person figures reconcile with
  // the Pending / Accepted tab counts above them. Not submitted is not work
  // anyone holds, so it has no column.
  get workloadColumns () {
    const panelWords = pageContent.pageContent('v4/includes/allocation/panel')
    return [
      {
        key: 'pending',
        label: panelWords.certificates.workloadColumns.pending,
        predicate: function (c) {
          return c.submissionStatus !== 'Not submitted' &&
                 c.submissionStatus !== 'Late' &&
                 c.reviewStatus === 'Pending'
        }
      },
      {
        key: 'accepted',
        label: panelWords.certificates.workloadColumns.accepted,
        predicate: function (c) { return c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled' }
      }
    ]
  },
  // The active caseload behind the heaviest-first sort: a certificate awaiting
  // review, but not one that was never submitted.
  workloadActivePredicate: function (c) {
    return c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted'
  },
  workloadRowAction: true,
  get workloadCaption () { return pageContent.pageContent('v4/includes/allocation/panel').certificates.workloadCaption },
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
// registration one. No v4 route reads this workflow: a function, so its
// words are read on use.
function packagingData () {
  const wfWords = settingsWords()
  return {
    key: 'packaging-data',
    listPage: 'submissions',
    detailPage: 'submission-details',
    idField: 'refNumber',
    idParam: 'id',
    rowLabelField: 'orgName',
    listHeading: wfWords.packagingData.listHeading,
    defaultTab: 'pending',
    searchParam: 'pd-search',
    searchLabel: wfWords.packagingData.searchLabel,
    searchNoResultsText: wfWords.packagingData.searchNoResultsText,
    subNav: PRODUCER_TYPE_SUB_NAV,
    copy: copy(),
    statusRank: { Pending: 1, Accepted: 2, Rejected: 3 },
    // Only a pending submission is still open to a decision.
    decidableStatuses: ['Pending'],
    backToListText: wfWords.packagingData.backToListText,

    columns: [
      nameColumn(),
      { key: 'orgId', kind: 'text', label: wfWords.packagingData.columns.orgId, ariaSort: true, field: 'orgId' },
      {
        key: 'date',
        kind: 'date',
        label: wfWords.packagingData.columns.date,
        ariaSort: true,
        dataType: 'date',
        field: 'dateText',
        fallback: '—',
        sortValue: { whenActive: ['dateSortKey'], fallback: { field: 'dateIso' } }
      },
      {
        key: 'period',
        kind: 'text',
        label: wfWords.packagingData.columns.period,
        ariaSort: true,
        field: 'submissionPeriod',
        sortValue: { fallback: { field: 'submissionPeriod' } }
      },
      statusColumn(),
      assignedToColumn()
    ],

    searchColumns: [
      { key: 'name', kind: 'link', label: wfWords.packagingData.searchColumns.name, field: 'orgName' },
      { key: 'orgId', kind: 'text', label: wfWords.packagingData.searchColumns.orgId, field: 'orgId' },
      { key: 'status', kind: 'tag', label: wfWords.packagingData.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    tabs: withTabWords(wfWords.packagingData.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending' },
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending' },
      { id: 'accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending' },
      { id: 'rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.packagingData.headlineHeading,
    workloadColumns: [
      { key: 'pending', label: wfWords.packagingData.workloadColumns.pending, status: 'Pending' },
      { key: 'accepted', label: wfWords.packagingData.workloadColumns.accepted, status: 'Accepted' },
      { key: 'rejected', label: wfWords.packagingData.workloadColumns.rejected, status: 'Rejected' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.packagingData.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: {
      submitted: wfWords.packagingData.activityLabels.submitted,
      unassigned: wfWords.packagingData.activityLabels.unassigned,
      accepted: wfWords.packagingData.activityLabels.accepted,
      rejected: wfWords.packagingData.activityLabels.rejected
    }
  }
}

// ============================================
// APPROVED AND DELEGATED PEOPLE
// ============================================
// One row per application, not per organisation: a producer can have several
// people waiting on a decision at once. Keyed by the person's id, and the
// sub-nav splits the two kinds of application rather than the producer type.
// Of this workflow, v4 shows only the history's event words, on the
// organisation details page (approvedPersonsActivityLabels).
function approvedPersons () {
  const wfWords = settingsWords()
  return {
  // What a case is called in the hidden text on the list's buttons.
    caseNoun: wfWords.approvedPersons.caseNoun,
    key: 'approved-persons',
    listPage: 'applications',
    detailPage: 'application-details',
    idField: 'id',
    idParam: 'id',
    rowLabelField: 'name',
    nameLabel: wfWords.approvedPersons.nameLabel,
    idLabel: wfWords.approvedPersons.idLabel,
    listHeading: wfWords.approvedPersons.listHeading,
    defaultTab: 'pending',
    searchParam: 'ap-search',
    searchLabel: wfWords.approvedPersons.searchLabel,
    searchNoResultsText: wfWords.approvedPersons.searchNoResultsText,
    subNav: {
      ariaLabel: wfWords.approvedPersons.subNav.ariaLabel,
      param: 'application-type',
      items: [
        { value: 'approved-person', label: wfWords.approvedPersons.subNav['approved-person'] },
        { value: 'delegated-person', label: wfWords.approvedPersons.subNav['delegated-person'] }
      ]
    },
    copy: copy(),
    statusRank: { Pending: 1, Accepted: 2, Rejected: 3 },
    decidableStatuses: ['Pending'],
    backToListText: wfWords.approvedPersons.backToListText,

    columns: [
      nameColumn({ label: wfWords.approvedPersons.columns.name, field: 'name' }),
      { key: 'organisation', kind: 'text', label: wfWords.approvedPersons.columns.organisation, ariaSort: true, field: 'orgName', sortValue: { fallback: { field: 'orgName', filter: 'lower' } } },
      { key: 'companyRole', kind: 'text', label: wfWords.approvedPersons.columns.companyRole, ariaSort: true, field: 'companyRole', fallback: '—', sortValue: { fallback: { field: 'companyRole', or: '!' } } },
      {
        key: 'date',
        kind: 'date',
        label: wfWords.approvedPersons.columns.date,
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
      { key: 'name', kind: 'link', label: wfWords.approvedPersons.searchColumns.name, field: 'name' },
      { key: 'organisation', kind: 'text', label: wfWords.approvedPersons.searchColumns.organisation, field: 'orgName' },
      { key: 'status', kind: 'tag', label: wfWords.approvedPersons.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    tabs: withTabWords(wfWords.approvedPersons.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'date', sortDir: 'ascending' },
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortColumn: 'date', sortDir: 'ascending' },
      { id: 'accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'descending' },
      { id: 'rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'descending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.approvedPersons.headlineHeading,
    workloadColumns: [
      { key: 'pending', label: wfWords.approvedPersons.workloadColumns.pending, status: 'Pending' },
      { key: 'accepted', label: wfWords.approvedPersons.workloadColumns.accepted, status: 'Accepted' },
      { key: 'rejected', label: wfWords.approvedPersons.workloadColumns.rejected, status: 'Rejected' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.approvedPersons.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: approvedPersonsActivityLabels()
  }
}

// The approved people history's bold lead for each event, shown on the
// organisation details page: a copy, so a caller can add to it.
function approvedPersonsActivityLabels () {
  const activityWords = pageContent.pageContent('v4/includes/allocation/activity')
  return {
    submitted: activityWords.approvedPeopleEvents.submitted,
    unassigned: activityWords.approvedPeopleEvents.unassigned,
    accepted: activityWords.approvedPeopleEvents.accepted,
    rejected: activityWords.approvedPeopleEvents.rejected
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
function caseworkingCopy () {
  const wfWords = settingsWords()
  return copy({
    assignBannerSuffix: '',
    alreadyAssignedSuffix: '.',
    selfAssignBannerLink: false,
    mineUnassignLabel: wfWords.caseworking.mineUnassignLabel
  })
}

// The status column appears only where a tab mixes statuses. Registration and
// packaging data show it on every own-work tab; enrolment shows it on
// "Assigned to me" alone, as it always has.
const CASEWORKING_STATUS_TABS = ['mine', 'to-action', 'completed']

// --------------------------------------------
// CASEWORKING — REGISTRATION
// --------------------------------------------
// No v4 route reads the caseworking workflows: functions, so their words are
// read on use.
function caseworkingRegistration () {
  const wfWords = settingsWords()
  return {
    key: 'caseworking-registration',
    listPage: 'registrations',
    detailPage: 'registration-details',
    idField: 'refNumber',
    idParam: 'ref',
    rowLabelField: 'orgName',
    listHeading: wfWords.caseworkingRegistration.listHeading,
    defaultTab: 'pending',
    searchParam: 'reg-search',
    searchLabel: wfWords.caseworkingRegistration.searchLabel,
    searchNoResultsText: wfWords.caseworkingRegistration.searchNoResultsText,
    // One row per submission: a scheme's large and small registrations are
    // separate submissions in separate windows, so four lanes, as option 2.
    subNav: registrationLaneSubNav(),
    copy: caseworkingCopy(),
    statusRank: { Pending: 1, Queried: 2, Granted: 3, Refused: 4, Cancelled: 5 },
    // Everything but a settled Granted registration is still open to a decision.
    // A granted one re-opens when its re-submission is anything but Granted —
    // the adapter sets `forceDecidable` on those.
    decidableStatuses: ['Pending', 'Queried', 'Refused', 'Cancelled'],
    backToListText: wfWords.caseworkingRegistration.backToListText,

    // Registration type is the split the sub-nav already makes on the compliance
    // scheme view, so it only earns a column on the direct producer list.
    columnsFor: function (producerType) {
      const cols = [
        nameColumn(),
        { key: 'orgId', kind: 'text', label: wfWords.caseworkingRegistration.columns.orgId, ariaSort: true, field: 'orgId' },
        { key: 'refNumber', kind: 'text', label: wfWords.caseworkingRegistration.columns.refNumber, ariaSort: true, field: 'refNumber' }
      ]

      if (String(producerType).indexOf('compliance-scheme') !== 0) {
        cols.push({
          key: 'registrationType',
          kind: 'text',
          label: wfWords.caseworkingRegistration.columns.registrationType,
          ariaSort: true,
          field: 'typeLabel',
          sortValue: { fallback: { field: 'typeLabel' } }
        })
      }

      cols.push({
        key: 'date',
        kind: 'date',
        label: wfWords.caseworkingRegistration.columns.date,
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
      { key: 'name', kind: 'link', label: wfWords.caseworkingRegistration.searchColumns.name, field: 'orgName' },
      { key: 'orgId', kind: 'text', label: wfWords.caseworkingRegistration.searchColumns.orgId, field: 'orgId' },
      { key: 'refNumber', kind: 'text', label: wfWords.caseworkingRegistration.searchColumns.refNumber, field: 'refNumber' },
      { key: 'status', kind: 'tag', label: wfWords.caseworkingRegistration.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    tabs: withTabWords(wfWords.caseworkingRegistration.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending' },
      { id: 'queried', dataKey: 'queriedTab', countKey: 'queriedCount', statuses: ['Queried'], sortColumn: 'date', sortDir: 'ascending' },
      // Unassigned first, so the work nobody is carrying is what the admin user
      // sees at the top of the queue they allocate from.
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending' },
      { id: 'granted', dataKey: 'grantedTab', countKey: 'grantedCount', statuses: ['Granted'], sortColumn: 'date', sortDir: 'ascending' },
      { id: 'refused', dataKey: 'refusedTab', countKey: 'refusedCount', statuses: ['Refused'], sortColumn: 'date', sortDir: 'ascending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.caseworkingRegistration.headlineHeading,
    workloadColumns: [
      { key: 'queried', label: wfWords.caseworkingRegistration.workloadColumns.queried, status: 'Queried' },
      { key: 'pending', label: wfWords.caseworkingRegistration.workloadColumns.pending, status: 'Pending' },
      { key: 'granted', label: wfWords.caseworkingRegistration.workloadColumns.granted, status: 'Granted' },
      { key: 'refused', label: wfWords.caseworkingRegistration.workloadColumns.refused, status: 'Refused' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.caseworkingRegistration.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: {
      submitted: wfWords.caseworkingRegistration.activityLabels.submitted,
      unassigned: wfWords.caseworkingRegistration.activityLabels.unassigned,
      granted: wfWords.caseworkingRegistration.activityLabels.granted,
      refused: wfWords.caseworkingRegistration.activityLabels.refused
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
        errorText: wfWords.caseworkingRegistration.grant.errorText,
        copy: {
          pageTitle: wfWords.caseworkingRegistration.grant.pageTitle,
          legend: wfWords.caseworkingRegistration.grant.legend,
          buttonLabel: wfWords.caseworkingRegistration.grant.buttonLabel,
          successTitle: wfWords.caseworkingRegistration.grant.successTitle,
          successHeading: wfWords.caseworkingRegistration.grant.successHeading
        }
      },
      {
        key: 'query',
        kind: 'inert',
        copy: {
          buttonLabel: wfWords.caseworkingRegistration.query.buttonLabel,
          buttonClasses: 'govuk-button--secondary'
        }
      },
      {
        key: 'refuse',
        path: 'refuse-registration',
        kind: 'reason',
        field: 'refuse-reason',
        status: 'Refused',
        errorText: wfWords.caseworkingRegistration.refuse.errorText,
        copy: {
          pageTitle: wfWords.caseworkingRegistration.refuse.pageTitle,
          legend: wfWords.caseworkingRegistration.refuse.legend,
          hint: wfWords.caseworkingRegistration.refuse.hint,
          submitLabel: wfWords.caseworkingRegistration.refuse.submitLabel,
          buttonLabel: wfWords.caseworkingRegistration.refuse.buttonLabel,
          successTitle: wfWords.caseworkingRegistration.refuse.successTitle,
          successHeading: wfWords.caseworkingRegistration.refuse.successHeading
        }
      }
    ]
  }
}

// --------------------------------------------
// CASEWORKING — PACKAGING DATA
// --------------------------------------------
function caseworkingPackagingData () {
  const wfWords = settingsWords()
  return {
    key: 'caseworking-packaging-data',
    listPage: 'submissions',
    detailPage: 'submission-details',
    idField: 'refNumber',
    idParam: 'ref',
    rowLabelField: 'orgName',
    listHeading: wfWords.caseworkingPackagingData.listHeading,
    defaultTab: 'pending',
    searchParam: 'reg-search',
    searchLabel: wfWords.caseworkingPackagingData.searchLabel,
    searchNoResultsText: wfWords.caseworkingPackagingData.searchNoResultsText,
    subNav: PRODUCER_TYPE_SUB_NAV,
    copy: caseworkingCopy(),
    statusRank: { Pending: 1, Accepted: 2, Rejected: 3 },
    decidableStatuses: ['Pending'],
    backToListText: wfWords.caseworkingPackagingData.backToListText,

    columnsFor: function (producerType) {
      const cols = [
        nameColumn(),
        { key: 'orgId', kind: 'text', label: wfWords.caseworkingPackagingData.columns.orgId, ariaSort: true, field: 'orgId' }
      ]

      if (producerType !== 'compliance-scheme') {
        cols.push({
          key: 'organisationType',
          kind: 'text',
          label: wfWords.caseworkingPackagingData.columns.organisationType,
          ariaSort: true,
          field: 'typeLabel',
          sortValue: { fallback: { field: 'typeLabel' } }
        })
      }

      cols.push({
        key: 'date',
        kind: 'date',
        label: wfWords.caseworkingPackagingData.columns.date,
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
        label: wfWords.caseworkingPackagingData.columns.period,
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
      { key: 'name', kind: 'link', label: wfWords.caseworkingPackagingData.searchColumns.name, field: 'orgName' },
      { key: 'orgId', kind: 'text', label: wfWords.caseworkingPackagingData.searchColumns.orgId, field: 'orgId' },
      { key: 'status', kind: 'tag', label: wfWords.caseworkingPackagingData.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    tabs: withTabWords(wfWords.caseworkingPackagingData.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending' },
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending' },
      { id: 'accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'ascending' },
      { id: 'rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'ascending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.caseworkingPackagingData.headlineHeading,
    workloadColumns: [
      { key: 'pending', label: wfWords.caseworkingPackagingData.workloadColumns.pending, status: 'Pending' },
      { key: 'accepted', label: wfWords.caseworkingPackagingData.workloadColumns.accepted, status: 'Accepted' },
      { key: 'rejected', label: wfWords.caseworkingPackagingData.workloadColumns.rejected, status: 'Rejected' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.caseworkingPackagingData.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: {
      submitted: wfWords.caseworkingPackagingData.activityLabels.submitted,
      unassigned: wfWords.caseworkingPackagingData.activityLabels.unassigned,
      accepted: wfWords.caseworkingPackagingData.activityLabels.accepted,
      rejected: wfWords.caseworkingPackagingData.activityLabels.rejected
    },

    actions: [
      {
        key: 'accept',
        path: 'accept-submission',
        kind: 'confirm',
        field: 'confirm-accept',
        status: 'Accepted',
        errorText: wfWords.caseworkingPackagingData.accept.errorText,
        copy: {
          pageTitle: wfWords.caseworkingPackagingData.accept.pageTitle,
          legend: wfWords.caseworkingPackagingData.accept.legend,
          buttonLabel: wfWords.caseworkingPackagingData.accept.buttonLabel,
          successTitle: wfWords.caseworkingPackagingData.accept.successTitle,
          successHeading: wfWords.caseworkingPackagingData.accept.successHeading
        }
      },
      {
        key: 'reject',
        path: 'reject-submission',
        kind: 'reason',
        field: 'reject-reason',
        status: 'Rejected',
        errorText: wfWords.caseworkingPackagingData.reject.errorText,
        copy: {
          pageTitle: wfWords.caseworkingPackagingData.reject.pageTitle,
          legend: wfWords.caseworkingPackagingData.reject.legend,
          hint: wfWords.caseworkingPackagingData.reject.hint,
          submitLabel: wfWords.caseworkingPackagingData.reject.submitLabel,
          buttonLabel: wfWords.caseworkingPackagingData.reject.buttonLabel,
          buttonClasses: 'govuk-button--warning',
          successTitle: wfWords.caseworkingPackagingData.reject.successTitle,
          successHeading: wfWords.caseworkingPackagingData.reject.successHeading
        }
      }
    ]
  }
}

// --------------------------------------------
// CASEWORKING — ENROLMENT
// --------------------------------------------
// One row per person application. The columns are the v1 approved-person list's
// own — organisation, application date and the kind of person applying — and
// the status column appears on "Assigned to me" alone, as it always has here.
function caseworkingEnrolment () {
  const wfWords = settingsWords()
  return {
  // What a case is called in the hidden text on the list's buttons.
    caseNoun: wfWords.caseworkingEnrolment.caseNoun,
    key: 'caseworking-enrolment',
    listPage: 'applications',
    detailPage: 'application-details',
    idField: 'id',
    idParam: 'id',
    rowLabelField: 'name',
    nameLabel: wfWords.caseworkingEnrolment.nameLabel,
    idLabel: wfWords.caseworkingEnrolment.idLabel,
    listHeading: wfWords.caseworkingEnrolment.listHeading,
    listCaption: wfWords.caseworkingEnrolment.listCaption,
    defaultTab: 'pending',
    searchParam: 'reg-search',
    searchLabel: wfWords.caseworkingEnrolment.searchLabel,
    searchNoResultsText: wfWords.caseworkingEnrolment.searchNoResultsText,
    subNav: {
      ariaLabel: wfWords.caseworkingEnrolment.subNav.ariaLabel,
      param: 'application-type',
      items: [
        { value: 'approved-person', label: wfWords.caseworkingEnrolment.subNav['approved-person'] },
        { value: 'delegated-person', label: wfWords.caseworkingEnrolment.subNav['delegated-person'] }
      ]
    },
    copy: caseworkingCopy(),
    statusRank: { Pending: 1, Accepted: 2, Rejected: 3 },
    decidableStatuses: ['Pending'],
    backToListText: wfWords.caseworkingEnrolment.backToListText,
    activityHeading: wfWords.caseworkingEnrolment.activityHeading,

    columns: [
      nameColumn({ label: wfWords.caseworkingEnrolment.columns.name }),
      {
        key: 'date',
        kind: 'date',
        label: wfWords.caseworkingEnrolment.columns.date,
        ariaSort: true,
        dataType: 'date',
        field: 'applicationDate',
        fallback: '—',
        sortValue: {
          whenActive: ['dateSortKey', 'acceptedSortKey', 'rejectedSortKey'],
          fallback: { field: 'applicationDateIso' }
        }
      },
      { key: 'type', kind: 'text', label: wfWords.caseworkingEnrolment.columns.type, ariaSort: true, field: 'type', sortValue: { fallback: { field: 'type' } } },
      statusColumn(['mine']),
      assignedToColumn()
    ],

    searchColumns: [
      { key: 'name', kind: 'link', label: wfWords.caseworkingEnrolment.searchColumns.name, field: 'orgName' },
      { key: 'orgId', kind: 'text', label: wfWords.caseworkingEnrolment.searchColumns.orgId, field: 'orgId' },
      { key: 'status', kind: 'tag', label: wfWords.caseworkingEnrolment.searchColumns.status, field: 'displayStatus', classField: 'displayStatusClass' }
    ],

    tabs: withTabWords(wfWords.caseworkingEnrolment.tabs, [
      { id: 'mine', dataKey: 'mineTab', sortColumn: 'status', sortDir: 'ascending' },
      { id: 'pending', dataKey: 'pendingTab', countKey: 'pendingCount', statuses: ['Pending'], sortField: 'allocation', sortColumn: 'assigned-to', sortDir: 'ascending' },
      { id: 'accepted', dataKey: 'acceptedTab', countKey: 'acceptedCount', statuses: ['Accepted'], sortColumn: 'date', sortDir: 'ascending' },
      { id: 'rejected', dataKey: 'rejectedTab', countKey: 'rejectedCount', statuses: ['Rejected'], sortColumn: 'date', sortDir: 'ascending' }
    ]),

    ownWorkTabs: ownWorkTabs(),

    headlineHeading: wfWords.caseworkingEnrolment.headlineHeading,
    workloadColumns: [
      { key: 'pending', label: wfWords.caseworkingEnrolment.workloadColumns.pending, status: 'Pending' },
      { key: 'accepted', label: wfWords.caseworkingEnrolment.workloadColumns.accepted, status: 'Accepted' },
      { key: 'rejected', label: wfWords.caseworkingEnrolment.workloadColumns.rejected, status: 'Rejected' }
    ],
    workloadRowAction: true,
    workloadCaption: wfWords.caseworkingEnrolment.workloadCaption,
    distributeHref: function (base) { return base + '/distribute-settings' },

    activityLabels: {
      submitted: wfWords.caseworkingEnrolment.activityLabels.submitted,
      unassigned: wfWords.caseworkingEnrolment.activityLabels.unassigned,
      accepted: wfWords.caseworkingEnrolment.activityLabels.accepted,
      rejected: wfWords.caseworkingEnrolment.activityLabels.rejected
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
          buttonLabel: wfWords.caseworkingEnrolment.accept.buttonLabel,
          successTitle: wfWords.caseworkingEnrolment.accept.successTitle,
          successHeading: wfWords.caseworkingEnrolment.accept.successHeading
        }
      },
      {
        key: 'reject',
        path: 'reject-application',
        kind: 'reason',
        field: 'reasonForRejection',
        status: 'Rejected',
        errorText: wfWords.caseworkingEnrolment.reject.errorText,
        copy: {
          pageTitle: wfWords.caseworkingEnrolment.reject.pageTitle,
          legend: wfWords.caseworkingEnrolment.reject.legend,
          hint: wfWords.caseworkingEnrolment.reject.hint,
          maxlength: 200,
          rows: 5,
          optional: true,
          cancelAsLink: true,
          submitLabel: wfWords.caseworkingEnrolment.reject.submitLabel,
          buttonLabel: wfWords.caseworkingEnrolment.reject.buttonLabel,
          buttonClasses: 'govuk-button--warning',
          successTitle: wfWords.caseworkingEnrolment.reject.successTitle,
          successHeading: wfWords.caseworkingEnrolment.reject.successHeading
        }
      }
    ]
  }
}

// The workflows built from words are getters, so their words are read on
// each use, as `certificates` reads its own.
module.exports = {
  get registration () { return registration() },
  certificates,
  get packagingData () { return packagingData() },
  get approvedPersons () { return approvedPersons() },
  approvedPersonsActivityLabels,
  get caseworkingRegistration () { return caseworkingRegistration() },
  get caseworkingPackagingData () { return caseworkingPackagingData() },
  get caseworkingEnrolment () { return caseworkingEnrolment() },
  nameColumn,
  statusColumn,
  assignedToColumn,
  ownWorkTabs,
  adminTabs,
  copy,
  PRODUCER_TYPE_SUB_NAV
}
