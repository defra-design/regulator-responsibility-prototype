// ============================================
// REGISTRATION SUBMISSIONS DATA - V1
// ============================================

/**
 * Sample registration submissions data
 * This data structure matches what the filtering and formatting functions expect
 */
const allSubmissions = [
  {
    name: "Acme Corporation Ltd",
    typeLabel: "Large Producer",
    type: ["large-producer"],
    orgId: "ORG-001",
    refNumber: "REF-2024-001",
    date: "15 Jan 2024",
    time: "14:30",
    year: "2024",
    status: "Pending",
    statusColour: "yellow",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Green Solutions Ltd",
    typeLabel: "Compliance Scheme",
    type: ["compliance-scheme"],
    orgId: "ORG-002",
    refNumber: "REF-2024-002",
    date: "12 Jan 2024",
    time: "10:15",
    year: "2024",
    status: "Granted",
    statusColour: "green",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Eco Products Inc",
    typeLabel: "Small Producer",
    type: ["small-producer"],
    orgId: "ORG-003",
    refNumber: "REF-2024-003",
    date: "10 Jan 2024",
    time: "16:45",
    year: "2024",
    status: "Queried",
    statusColour: "orange",
    resubmissionStatus: "Resubmitted",
    resubmissionStatusColour: "blue"
  },
  {
    name: "Sustainable Materials Co",
    typeLabel: "Large Producer",
    type: ["large-producer"],
    orgId: "ORG-004",
    refNumber: "REF-2023-045",
    date: "20 Dec 2023",
    time: "09:00",
    year: "2023",
    status: "Granted",
    statusColour: "green",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Waste Management Services",
    typeLabel: "Compliance Scheme",
    type: ["compliance-scheme"],
    orgId: "ORG-005",
    refNumber: "REF-2024-004",
    date: "08 Jan 2024",
    time: "11:20",
    year: "2024",
    status: "Pending",
    statusColour: "yellow",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Recycle Now Ltd",
    typeLabel: "Small Producer",
    type: ["small-producer"],
    orgId: "ORG-006",
    refNumber: "REF-2023-050",
    date: "15 Dec 2023",
    time: "14:00",
    year: "2023",
    status: "Refused",
    statusColour: "red",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Environmental Compliance Group",
    typeLabel: "Compliance Scheme",
    type: ["compliance-scheme"],
    orgId: "ORG-007",
    refNumber: "REF-2024-005",
    date: "05 Jan 2024",
    time: "13:30",
    year: "2024",
    status: "Updated",
    statusColour: "blue",
    resubmissionStatus: null,
    resubmissionStatusColour: null
  },
  {
    name: "Packaging Solutions Ltd",
    typeLabel: "Large Producer",
    type: ["large-producer"],
    orgId: "ORG-008",
    refNumber: "REF-2024-006",
    date: "03 Jan 2024",
    time: "15:45",
    year: "2024",
    status: "Pending",
    statusColour: "yellow",
    resubmissionStatus: "Resubmitted",
    resubmissionStatusColour: "blue"
  }
]

module.exports = allSubmissions

