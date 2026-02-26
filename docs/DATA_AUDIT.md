# Data audit: submissions.json field usage across application pages

This document maps all data fields from `app/data/submissions.json` to their usage across the v1 application pages, including the UI labels displayed to users.

---

## 1. Manage registration

### 1.1 Manage registration list (`manage-registration.njk`)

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
| `Accepted` | "Resubmission status" column |

---

### 1.2 Organisation registration details (`org-registration-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Registration type" / Fee section description |
| `123456` | "Organisation ID" |
| `R25EP1234567891` | "Application reference" |
| `52 Acme Recycling Street, London, SW1A 1AA` | "Registered address" |
| `64794792` | "Companies House number" |
| `Pending` | "Status" |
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
| `53 Large producers` | Fee line item label |
| `89305` | Fee line item amount |
| `103109` | "Application fees" / "Subtotal" / "Total outstanding" |
| `0` | Number of late fees / "Late fees" total |

---

## 2. Manage organisation details

### 2.1 Organisation submissions list (`manage-organisation-submissions.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `Compliance scheme` | "Organisation" column |
| `123456` | "Organisation ID" column |
| `15 Nov 2025` | "Submission date and time" column |
| `14:32:00` | "Submission date and time" column |
| `January to June 2025` | "Submission period" column |
| `Pending` | "Status" column |

---

### 2.2 Organisation details page (`manage-organisation-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Organisation type" |
| `123456` | "Organisation ID" |
| `52 Acme Recycling Street, London, SW1A 1AA` | "Registered address" |
| `64794792` | "Companies House number" |
| `Pending` | "Status" |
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

## 3. Packaging data

### 3.1 Packaging data submissions list (`packaging-data-submissions.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `Compliance scheme` | "Organisation" column |
| `123456` | "Organisation ID" column |
| `15 Nov 2025` | "Submission date and time" column |
| `14:32:00` | "Submission date and time" column |
| `January to June 2025` | "Submission period" column |
| `Pending` | "Status" column |

---

### 3.2 Packaging data details (`packaging-data-details.njk`)

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | Page heading (H1) |
| `Compliance scheme` | "Organisation type" |
| `123456` | "Organisation ID" |
| `Pending` | "Status" |
| `January to June 2025` | Card title suffix |
| `15 Nov 2025` | "Time and date of submission" |
| `14:32:00` | "Time and date of submission" |
| `Graham King` | "Submitted by" |
| `Approved Person` | "Account role" |
| `07400123456` | "Telephone" |
| `contact@acmerecycling.com` | "Email" |
| `packaging-data.csv` | "Packaging data" (Download) |

---

## 4. Approved person applications

### 4.1 Approved person submissions list (`approved-person-submissions.njk`)

*Uses nested `persons` array from submissions*

| Example | UI Label |
|---------|----------|
| `Acme Recycling Ltd` | "Organisation" column |
| `15 Nov 2025` | "Application date" column |
| `Approved person` | "Type" column |

---

### 4.2 Approved person details (`approved-person-details.njk`)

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

## 5. Data structure reference

### 5.1 Main submission object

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
  "SubmissionPeriod": "January to June 2025",
  "registeredAddress": "52 Acme Recycling Street, London, SW1A 1AA",
  "companiesHouseNumber": "64794792",
  "telephone": "07400123456",
  "email": "contact@acmerecycling.com",
  "submittedBy": "Graham King",
  "accountRole": "Approved Person"
}
```

### 5.2 Registration-specific fields

```json
{
  "registrationStatus": "Pending",
  "resubmissionStatus": "Accepted",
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

### 5.3 Packaging data-specific fields

```json
{
  "packagingStatus": "Pending",
  "packagingDataFile": "packaging-data.csv"
}
```

### 5.4 Person applications (nested array)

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

### 5.5 Organisation details fields

Used specifically for organisation details submissions (same as main submission object but focuses on organisational changes rather than registration or packaging):

```json
{
  "organisationDetailsFile": "organisation-details.csv",
  "brandDetailsFile": "brand-details.csv",
  "partnerDetailsFile": "partner-details.csv"
}
```

---

## 6. Additional notes

### 6.1 Computed/formatted fields

Some pages use computed or formatted versions of data fields:

- **formattedTime**: Converted from 24-hour (14:32:00) to 12-hour format (2:32pm)
- **submissionDateFormatted**: Pre-formatted combination of time and date
- **formattedAmount**: Currency amounts formatted with commas (e.g., 103,109)

### 6.2 Fallback values

Common fallback patterns when data is missing:

- Text fields: `"Not provided"` or `"Not listed"`
- Status: `"Pending"` (default status)
- Person lookup: Falls back to parent submission data when `persons[]` array is empty

### 6.3 Data sources

- **Primary source**: `app/data/submissions.json`
- **Data loader**: `app/data/data-loader.js` flattens compliance scheme nested submissions
- **Session data**: Temporary status overrides (e.g., "just accepted/rejected") stored in session

---

## 7. Summary statistics

### Fields usage count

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
