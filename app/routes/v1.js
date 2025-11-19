const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

const version = "v1";

// ============================================
// FILTERING EXAMPLE - Simple and clear
// ============================================

// Sample data - in a real service, this would come from a database
const allSubmissions = [
  { 
    name: 'Acme Recycling Ltd', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '123456',
    refNumber: 'R25EP1234567891',
    date: '15 Nov 2024',
    time: '14:32',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'Big Corp Manufacturing', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '234567',
    refNumber: 'R25EP9876543210',
    date: '14 Nov 2024',
    time: '09:15',
    year: '2025',
    status: 'Granted',
    statusColour: 'green',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Smith & Sons Ltd', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '345678',
    refNumber: 'R25EP4567823456',
    date: '13 Nov 2024',
    time: '16:20',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'Green Compliance Services', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '456789',
    refNumber: 'R25EP7654321098',
    date: '12 Nov 2024',
    time: '11:45',
    year: '2025',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Mega Industries plc', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '567890',
    refNumber: 'R25EP3210987654',
    date: '11 Nov 2024',
    time: '13:10',
    year: '2024',
    status: 'Refused',
    statusColour: 'red',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'Local Coffee Shop', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '678901',
    refNumber: 'R25EP8901234567',
    date: '10 Nov 2024',
    time: '10:30',
    year: '2025',
    status: 'Queried',
    statusColour: 'purple',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'National Waste Management', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '789012',
    refNumber: 'R25EP5432109876',
    date: '9 Nov 2024',
    time: '15:55',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Tech Startup Ltd', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '890123',
    refNumber: 'R25EP2109876543',
    date: '8 Nov 2024',
    time: '12:20',
    year: '2025',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'EcoManage Solutions', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '901234',
    refNumber: 'R25EP6789012345',
    date: '7 Nov 2024',
    time: '09:45',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Pacific Packaging Ltd', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '112233',
    refNumber: 'R25EP1122334455',
    date: '6 Nov 2024',
    time: '08:30',
    year: '2025',
    status: 'Updated',
    statusColour: 'yellow',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'WasteWise Consultancy', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '223344',
    refNumber: 'R25EP2233445566',
    date: '5 Nov 2024',
    time: '14:15',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'Urban Food Market', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '334455',
    refNumber: 'R25EP3344556677',
    date: '4 Nov 2024',
    time: '11:20',
    year: '2025',
    status: 'Granted',
    statusColour: 'green',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Premier Recycling Group', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '445566',
    refNumber: 'R25EP4455667788',
    date: '3 Nov 2024',
    time: '16:45',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'Global Beverages Co', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '556677',
    refNumber: 'R25EP5566778899',
    date: '2 Nov 2024',
    time: '10:00',
    year: '2025',
    status: 'Refused',
    statusColour: 'red',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'Corner Bakery Ltd', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '667788',
    refNumber: 'R25EP6677889900',
    date: '1 Nov 2024',
    time: '09:30',
    year: '2024',
    status: 'Cancelled',
    statusColour: 'black',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'EcoFirst Management', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '778899',
    refNumber: 'R25EP7788990011',
    date: '31 Oct 2024',
    time: '15:20',
    year: '2025',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Riverside Retail Park', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '889900',
    refNumber: 'R25EP8899001122',
    date: '30 Oct 2024',
    time: '13:45',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'Sustainable Solutions Ltd', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '990011',
    refNumber: 'R25EP9900112233',
    date: '29 Oct 2024',
    time: '12:10',
    year: '2025',
    status: 'Granted',
    statusColour: 'green',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Northern Manufacturing plc', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '101112',
    refNumber: 'R25EP1011121314',
    date: '28 Oct 2024',
    time: '08:50',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'City Centre Grocers', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '121314',
    refNumber: 'R25EP1213141516',
    date: '27 Oct 2024',
    time: '10:15',
    year: '2025',
    status: 'Queried',
    statusColour: 'purple',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'CleanStream Compliance', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '131415',
    refNumber: 'R25EP1314151617',
    date: '26 Oct 2024',
    time: '14:40',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Express Electronics Ltd', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '141516',
    refNumber: 'R25EP1415161718',
    date: '25 Oct 2024',
    time: '11:25',
    year: '2025',
    status: 'Refused',
    statusColour: 'red',
    resubmissionStatus: 'Rejected',
    resubmissionStatusColour: 'red'
  },
  { 
    name: 'Village Pharmacy', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '151617',
    refNumber: 'R25EP1516171819',
    date: '24 Oct 2024',
    time: '09:00',
    year: '2024',
    status: 'Updated',
    statusColour: 'yellow',
    resubmissionStatus: 'Pending',
    resubmissionStatusColour: 'blue'
  },
  { 
    name: 'RecycleRight Services', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '161718',
    refNumber: 'R25EP1617181920',
    date: '23 Oct 2024',
    time: '16:30',
    year: '2025',
    status: 'Pending',
    statusColour: 'blue',
    resubmissionStatus: 'Accepted',
    resubmissionStatusColour: 'green'
  },
  { 
    name: 'Coastal Packaging Solutions', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '171819',
    refNumber: 'R25EP1718192021',
    date: '22 Oct 2024',
    time: '13:15',
    year: '2024',
    status: 'Pending',
    statusColour: 'blue'
  },
  { 
    name: 'GreenPath Compliance', 
    type: ['compliance-scheme', 'large-producer'],
    typeLabel: 'Compliance Scheme: Large Producer', 
    orgId: '181920',
    refNumber: 'R25EP1819202122',
    date: '21 Oct 2024',
    time: '10:45',
    year: '2025',
    status: 'Granted',
    statusColour: 'green'
  },
  { 
    name: 'Metro Convenience Store', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '192021',
    refNumber: 'R25EP1920212223',
    date: '20 Oct 2024',
    time: '15:00',
    year: '2024',
    status: 'Cancelled',
    statusColour: 'black'
  },
  { 
    name: 'Horizon Waste Management', 
    type: ['compliance-scheme', 'small-producer'],
    typeLabel: 'Compliance Scheme: Small Producer', 
    orgId: '202122',
    refNumber: 'R25EP2021222324',
    date: '19 Oct 2024',
    time: '12:30',
    year: '2025',
    status: 'Pending',
    statusColour: 'blue'
  },
  { 
    name: 'Premium Foods Manufacturing', 
    type: ['large-producer'], 
    typeLabel: 'Large Producer', 
    orgId: '212223',
    refNumber: 'R25EP2122232425',
    date: '18 Oct 2024',
    time: '09:20',
    year: '2024',
    status: 'Refused',
    statusColour: 'red'
  },
  { 
    name: 'Garden Centre Supplies', 
    type: ['small-producer'], 
    typeLabel: 'Small Producer', 
    orgId: '222324',
    refNumber: 'R25EP2223242526',
    date: '17 Oct 2024',
    time: '14:10',
    year: '2025',
    status: 'Granted',
    statusColour: 'green'
  }
]

// GET - Show submissions list with filters
router.get('/manage-registration/manage-registration-v2', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // Get selected filters from session (if any)
  const selectedTypes = req.session.data['organisation-type'] || []
  const selectedStatuses = req.session.data['submission-status'] || []
  const selectedYears = req.session.data['relevant-year'] || []
  const selectedResubmissionStatuses = req.session.data['resubmission-status'] || []
  const searchName = req.session.data['organisation-name'] || ''
  const searchIdRef = req.session.data['organisation-id-ref'] || ''
  
  // Filter the submissions based on selected filters
  let filtered = allSubmissions
  
  // Filter by organisation name (text search - case insensitive, partial match)
  if (searchName && searchName.trim() !== '') {
    const searchTerm = searchName.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.name.toLowerCase().includes(searchTerm)
    })
  }
  
  // Filter by Organisation ID or Reference number (text search - case insensitive, partial match)
  if (searchIdRef && searchIdRef.trim() !== '') {
    const searchTerm = searchIdRef.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.orgId.toLowerCase().includes(searchTerm) || 
             submission.refNumber.toLowerCase().includes(searchTerm)
    })
  }
  
  // Filter by organisation type (AND logic - must match ALL selected types)
  if (selectedTypes && selectedTypes.length > 0) {
    // Convert to array if it's a single string
    const selectedTypesArray = Array.isArray(selectedTypes) ? selectedTypes : [selectedTypes]
    
    // Filter to only show submissions where ALL selected types are present
    filtered = filtered.filter(submission => {
      return selectedTypesArray.every(selectedType => submission.type.includes(selectedType))
    })
  }
  
  // Filter by submission status (OR logic - can match ANY selected status)
  if (selectedStatuses && selectedStatuses.length > 0) {
    // Convert to array if it's a single string
    const selectedStatusesArray = Array.isArray(selectedStatuses) ? selectedStatuses : [selectedStatuses]
    
    // Filter to only show submissions that match ANY of the selected statuses
    filtered = filtered.filter(submission => {
      return selectedStatusesArray.includes(submission.status)
    })
  }
  
  // Filter by relevant year (OR logic - can match ANY selected year)
  if (selectedYears && selectedYears.length > 0) {
    // Convert to array if it's a single string
    const selectedYearsArray = Array.isArray(selectedYears) ? selectedYears : [selectedYears]
    
    // Filter to only show submissions that match ANY of the selected years
    filtered = filtered.filter(submission => {
      return selectedYearsArray.includes(submission.year)
    })
  }

    // Filter by re-submission status (OR logic - can match ANY selected status)
  if (selectedResubmissionStatuses && selectedResubmissionStatuses.length > 0) {
    // Convert to array if it's a single string
    const selectedResubmissionStatusesArray = Array.isArray(selectedResubmissionStatuses) ? selectedResubmissionStatuses : [selectedResubmissionStatuses]
    
    // Filter to only show submissions that have a re-submission status AND match ANY of the selected statuses
    filtered = filtered.filter(submission => {
      return submission.resubmissionStatus && selectedResubmissionStatusesArray.includes(submission.resubmissionStatus)
    })
  }
  
  // Convert to table format for GOV.UK table component
  const filteredSubmissions = filtered.map(submission => [
    { html: `<a href="/${version}/manage-registration/manage-registration-v2" class="govuk-link">${submission.name}</a><br>${submission.typeLabel}` },
    { html: `${submission.orgId}<br>${submission.refNumber}` },
    { text: `${submission.date}, ${submission.time}` },
    { text: submission.year },
    { html: `<strong class="govuk-tag govuk-tag--${submission.statusColour}">${submission.status}</strong>` },
    { html: submission.resubmissionStatus ? `<strong class="govuk-tag govuk-tag--${submission.resubmissionStatusColour}">${submission.resubmissionStatus}</strong>` : '' }
  ])
  
  res.render(`${version}/manage-registration/manage-registration-v2`, {
    version: version,
    filteredSubmissions: filteredSubmissions
  })
})

// POST - Apply filters (form submission)
router.post('/manage-registration/manage-registration-v2', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  
  res.redirect(`/${version}/manage-registration/manage-registration-v2`)
})

// Clear filters
router.get('/manage-registration/manage-registration-v2-clear', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // Clear all filters from session data
  delete req.session.data['organisation-type']
  delete req.session.data['submission-status']
  delete req.session.data['relevant-year']
  delete req.session.data['resubmission-status']
  delete req.session.data['organisation-name']
  delete req.session.data['organisation-id-ref']
  
  res.redirect(`/${version}/manage-registration/manage-registration-v2`)
})

// Submission details page (placeholder)
router.get('/submission-details', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  res.render(`${version}/submission-details`)
})

// Example: adding a new page
router.get('/question', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  res.render(`${version}/question`)
})

// Example POST route with branching logic
router.post('/answer', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  const answer = req.session.data['your-question']
  
  // Example branching
  if (answer === 'yes') {
    res.redirect(`/${version}/yes-page`)
  } else {
    res.redirect(`/${version}/no-page`)
  }
})

// Add your routes here
// Remember: they're automatically prefixed with your version path

module.exports = router

