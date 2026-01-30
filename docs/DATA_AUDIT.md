# Data Audit: submissions.json Field Usage Across Application Pages

This document maps all data fields from `app/data/submissions.json` to their usage across the v1 application pages, including the UI labels displayed to users.

---

## 1. Manage Registration

### 1.1 Manage Registration List (`manage-registration.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Registration" column |
| `Compliance scheme` | "Registration" column |
| `123456` | "Organisation ID and reference number" column |
| `R25EP1234567891` | "Organisation ID and reference number" column |
| `15 Nov 2025` | "Submission date and time" column |
| `14:32:00` | "Submission date and time" column |
| `2025` | "Relevant year" column |
| `Pending` | "Submission status" column |
| `blue` | Status tag colour |
| `Accepted` | "Resubmission status" column |
| `green` | Resubmission status tag colour |

---

### 1.2 Organisation Registration Details (`org-registration-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Registration type" / Fee section description |
| `123456` | "Organisation ID" |
| `R25EP1234567891` | "Application reference" |
| `52 Acme Recycling Street, London, SW1A 1AA` | "Registered address" |
| `64794792` | "Companies House number" |
| `Pending` | "Status" |
| `blue` | Status tag colour |
| `15 Nov 2025` | "Time and date of submission" |
| `14:32:00` | "Time and date of submission" |
| `Graham King` | "Submitted by" / "Declared by" |
| `Approved Person` | "Account role" |
| `07400123456` | "Telephone" |
| `contact@acmerecycling.com` | "Email" |
| `organisation-details.csv` | "Organisation details" (Download) |
| `brand-details.csv` | "Brand details" (Download) |
| `partner-details.csv` | "Partner details" (Download) |
| `Accepted` | "Resubmission status" |
| `green` | Resubmission status tag colour |
| `53 Large producers` | Fee line item label |
| `89305` | Fee line item amount |
| `103109` | "Application fees" / "Subtotal" / "Total outstanding" |
| `0` | Number of late fees / "Late fees" total |

---

## 2. Manage Organisation Details

### 2.1 Organisation Submissions List (`manage-organisation-submissions.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `Compliance scheme` | "Organisation" column |
| `123456` | "Organisation ID" column |
| `15 Nov 2025` | "Submission date and time" column |
| `14:32:00` | "Submission date and time" column |
| `January to June 2025` | "Submission period" column |
| `Pending` | "Status" column |
| `blue` | Status tag colour |

---

### 2.2 Organisation Details Page (`manage-organisation-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Organisation type" |
| `123456` | "Organisation ID" |
| `52 Acme Recycling Street, London, SW1A 1AA` | "Registered address" |
| `64794792` | "Companies House number" |
| `Pending` | "Status" |
| `blue` | Status tag colour |
| `January to June 2025` | Card title suffix |
| `15 Nov 2025` | "Time and date of submission" |
| `14:32:00` | "Time and date of submission" |
| `Graham King` | "Submitted by" / "Declared by" |
| `Approved Person` | "Account role" |
| `07400123456` | "Telephone" |
| `contact@acmerecycling.com` | "Email" |
| `organisation-details.csv` | "Organisation details" (Download) |
| `brand-details.csv` | "Brand details" (Download) |
| `partner-details.csv` | "Partner details" (Download) |

---

## 3. Packaging Data

### 3.1 Packaging Data Submissions List (`packaging-data-submissions.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `Compliance scheme` | "Organisation" column |
| `123456` | "Organisation ID" column |
| `15 Nov 2025` | "Submission date and time" column |
| `14:32:00` | "Submission date and time" column |
| `January to June 2025` | "Submission period" column |
| `Pending` | "Status" column |
| `blue` | Status tag colour |

---

### 3.2 Packaging Data Details (`packaging-data-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Organisation type" |
| `123456` | "Organisation ID" |
| `Pending` | "Status" |
| `blue` | Status tag colour |
| `January to June 2025` | Card title suffix |
| `15 Nov 2025` | "Time and date of submission" |
| `14:32:00` | "Time and date of submission" |
| `Graham King` | "Submitted by" |
| `Approved Person` | "Account role" |
| `07400123456` | "Telephone" |
| `contact@acmerecycling.com` | "Email" |
| `packaging-data.csv` | "Packaging data" (Download) |

---

## 4. Approved Person Applications

### 4.1 Approved Person Submissions List (`approved-person-submissions.njk`)

*Uses nested `persons` array from submissions*

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `15 Nov 2025` | "Application date" column |
| `Approved person` | "Type" column |

---

### 4.2 Approved Person Details (`approved-person-details.njk`)

*Uses nested `persons` array from submissions*

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Organisation type" |
| `52 Acme Recycling Street, London, SW1A 1AA` | "Registered address" |
| `64794792` | "Companies House number" |
| `England` | "Registered nation" |
| `Graham King` | Card title (H2) |
| `Approved person` | "Application type" / "Type" column |
| `Director` | "Company role" |
| `0300 023 456` | "Telephone" |
| `graham.king@acmerecycling.com` | "Email" |
| `Accepted` or `Rejected` | "Status" |

---

## 5. Data Structure Reference

### 5.1 Main Submission Object

Core fields used across all submission types:

```json
{
  "orgName": "Acme Recycling Ltd",
  "type": ["compliance-scheme"],
  "typeLabel": "Compliance scheme",
  "orgId": "123456",
  "refNumber": "R25EP1234567891",
  "date": "15 Nov 2025",
  "time": "14:32:00",
  "year": "2025",
  "status": "Pending",
  "statusColour": "blue",
  "SubmissionPeriod": "January to June 2025",
  "registeredAddress": "52 Acme Recycling Street, London, SW1A 1AA",
  "companiesHouseNumber": "64794792",
  "telephone": "07400123456",
  "email": "contact@acmerecycling.com",
  "submittedBy": "Graham King",
  "accountRole": "Approved Person"
}
```

### 5.2 Registration-Specific Fields

```json
{
  "registrationStatus": "Pending",
  "registrationStatusColour": "blue",
  "resubmissionStatus": "Accepted",
  "resubmissionStatusColour": "green",
  "organisationDetailsFile": "organisation-details.csv",
  "brandDetailsFile": "brand-details.csv",
  "partnerDetailsFile": "partner-details.csv",
  "registrationFees": {
    "applicationFee": {
      "description": "Compliance scheme",
      "breakdown": [
        { "label": "Compliance scheme", "amount": 13804 },
        { "label": "53 Large producers", "amount": 89305 }
      ],
      "total": 103109
    },
    "lateFees": { "count": 0, "total": 0 },
    "subTotal": 103109,
    "totalOutstanding": 103109
  }
}
```

### 5.3 Packaging Data-Specific Fields

```json
{
  "packagingStatus": "Pending",
  "packagingStatusColour": "blue",
  "packagingDataFile": "packaging-data.csv"
}
```

### 5.4 Person Applications (Nested Array)

```json
{
  "persons": [
    {
      "id": "app-1000",
      "name": "Graham King",
      "type": "Approved person",
      "role": "Director",
      "telephone": "0300 023 456",
      "email": "graham.king@acmerecycling.com",
      "applicationDate": "15 Nov 2025"
    }
  ]
}
```

### 5.5 Organisation Details Fields

Used specifically for organisation details submissions (same as main submission object but focuses on organisational changes rather than registration or packaging):

```json
{
  "organisationDetailsFile": "organisation-details.csv",
  "brandDetailsFile": "brand-details.csv",
  "partnerDetailsFile": "partner-details.csv"
}
```

---

## 6. Additional Notes

### 6.1 Computed/Formatted Fields

Some pages use computed or formatted versions of data fields:

- **formattedTime**: Converted from 24-hour (14:32:00) to 12-hour format (2:32pm)
- **submissionDateFormatted**: Pre-formatted combination of time and date
- **formattedAmount**: Currency amounts formatted with commas (e.g., 103,109)

### 6.2 Fallback Values

Common fallback patterns when data is missing:

- Text fields: `"Not provided"` or `"Not listed"`
- Status: `"Pending"` (default status)
- Colour: `"blue"` (default tag colour)
- Person lookup: Falls back to parent submission data when `persons[]` array is empty

### 6.3 Data Sources

- **Primary source**: `app/data/submissions.json`
- **Data loader**: `app/data/data-loader.js` flattens compliance scheme nested submissions
- **Session data**: Temporary status overrides (e.g., "just accepted/rejected") stored in session

---

## 7. Summary Statistics

### Fields Usage Count

| Field | Usage Count | Pages |
|-------|-------------|-------|
| `orgName` | 8 | All pages |
| `typeLabel` | 7 | All submission lists + details |
| `orgId` | 7 | All pages |
| `status` variants | 7 | All pages |
| `date` | 6 | All submission lists + details |
| `time` | 6 | All submission lists + details |
| `refNumber` | 5 | Registration + Org Details |
| `registeredAddress` | 4 | Registration + Org Details + Approved Persons |
| `companiesHouseNumber` | 4 | Registration + Org Details + Approved Persons |
| `SubmissionPeriod` | 4 | Org Details + Packaging Data |
| `submittedBy` | 4 | All details pages |
| `accountRole` | 4 | All details pages |
| `telephone` | 5 | All details pages + Approved Persons |
| `email` | 5 | All details pages + Approved Persons |

---

*Document generated: 2026-01-30*
