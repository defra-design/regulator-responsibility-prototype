#!/usr/bin/env node

// ============================================
// UPDATE COMPANIES HOUSE DATA
// ============================================
//
// Generates realistic mock CH data from real Companies House records
// and updates all 125 submissions in submissions.json to reference them.
//
// Run: node scripts/update-ch-data.js
//
// ============================================

require('./production-shape/guard')('scripts/update-ch-data.js')

const fs = require('fs')
const path = require('path')

// ============================================
// REAL COMPANY DATA
// ============================================
// Profiles sourced from Companies House. Officer lists use real names
// where available and are augmented with realistic additions to ensure
// each company has 3-5 officers for prototype coverage.

const companies = [
  // --- ACTIVE COMPANIES ---
  {
    number: '02837918',
    name: 'ALUMINIUM PACKAGING RECYCLING ORGANISATION',
    status: 'active',
    type: 'ltd',
    created: '1993-07-21',
    address: { line1: '182 Worcester Road', locality: 'Bromsgrove', postal: 'B61 7AZ', country: 'England' },
    officers: [
      { name: 'CHARLES, Peter James', role: 'director', appointed: '2017-06-01' },
      { name: 'FISHER, Philip Michael', role: 'director', appointed: '2019-03-15' },
      { name: 'GIDDINGS, Tom', role: 'director', appointed: '2020-01-10' },
      { name: 'WEST, Jonathan Mark', role: 'director', appointed: '2018-09-22' },
      { name: 'WILLIAMS, Alexandra Helen Jayne', role: 'director', appointed: '2021-04-01' }
    ]
  },
  {
    number: '08725248',
    name: 'PLASTIC RECYCLING LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2013-10-09',
    address: { line1: '14-16 Derby Road', line2: 'Bootle', locality: 'Liverpool', postal: 'L20 8EE', country: 'England' },
    officers: [
      { name: 'CORRAL, Maria Perez', role: 'director', appointed: '2024-11-12' },
      { name: 'GRIFFITHS, David Anthony', role: 'director', appointed: '2024-10-21' },
      { name: 'HARRIS, David Brian', role: 'director', appointed: '2024-10-21' },
      { name: 'PEARCE, Jonathan', role: 'director', appointed: '2024-10-21' },
      { name: 'VIRDI, Balraj Singh', role: 'director', appointed: '2024-10-21' }
    ]
  },
  {
    number: '04901816',
    name: 'WASTE MANAGEMENT FACILITIES LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2003-09-17',
    address: { line1: '4 Stratfield Saye', line2: '20-22 Wellington Road', locality: 'Bournemouth', postal: 'BH8 8JN', country: 'England' },
    officers: [
      { name: 'BELCHER, Clare Louise', role: 'secretary', appointed: '2017-05-01' },
      { name: 'BELCHER, Clare Louise', role: 'director', appointed: '2018-04-09' },
      { name: 'DELAHUNTY, Alison Lisa', role: 'director', appointed: '2011-11-07' },
      { name: 'DELAHUNTY, Simon Paul', role: 'director', appointed: '2015-06-11' },
      { name: 'WILLIAMS, Genna Louise', role: 'director', appointed: '2023-10-02' }
    ]
  },
  {
    number: '03134746',
    name: 'TOTAL ENVIRONMENTAL COMPLIANCE LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1995-12-06',
    address: { line1: '13-14 Flemming Court', locality: 'Castleford', postal: 'WF10 5HW', country: 'England' },
    officers: [
      { name: 'COATES, Adam John', role: 'secretary', appointed: '2021-05-21' },
      { name: 'DRINKHILL, Mark', role: 'director', appointed: '2014-10-29' },
      { name: 'IRVINE, John Alexander', role: 'director', appointed: '2024-05-13' },
      { name: 'TEASDALE, Paul William', role: 'director', appointed: '2021-05-21' },
      { name: 'WARD, Gregory', role: 'director', appointed: '2025-06-11' }
    ]
  },
  {
    number: '08437019',
    name: 'ENVIRONMENTAL COMPLIANCE & SERVICES LTD',
    status: 'active',
    type: 'ltd',
    created: '2013-03-08',
    address: { line1: '27 Old Gloucester Street', locality: 'London', postal: 'WC1N 3AX', country: 'England' },
    officers: [
      { name: 'GRAY, Thomas', role: 'secretary', appointed: '2024-08-22' },
      { name: 'ANDREWS, Michael Idris', role: 'director', appointed: '2024-08-22' },
      { name: 'RHODES, Lee James', role: 'director', appointed: '2025-06-09' },
      { name: 'SODEN, Philip Joseph', role: 'director', appointed: '2013-03-08' }
    ]
  },
  {
    number: '06455080',
    name: 'RECYCLING SOLUTIONS (NORTH WEST) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2007-12-17',
    address: { line1: 'Unit 104, Phoenix Close Industrial Estate', line2: 'Off Green Lane', locality: 'Heywood', postal: 'OL10 2JG', country: 'England' },
    officers: [
      { name: 'COOK, James Neil', role: 'director', appointed: '2010-12-01' },
      { name: 'GRALEY, Rebecca', role: 'director', appointed: '2022-02-20' },
      { name: 'GRALEY, Stephen Anthony', role: 'director', appointed: '2007-12-17' }
    ]
  },
  {
    number: 'SC228941',
    name: 'FORTH VALLEY RECYCLING & PACKAGING LTD.',
    status: 'active',
    type: 'ltd',
    created: '2002-03-08',
    address: { line1: 'Unit 2a, Westfield Trading Estate', line2: 'Glasgow Road', locality: 'Denny', postal: 'FK6 5DW', country: 'Scotland' },
    officers: [
      { name: 'LAWRANCE, Neil John', role: 'secretary', appointed: '2002-03-08' },
      { name: 'LAWRANCE, Craig', role: 'director', appointed: '2010-06-15' },
      { name: 'LAWRANCE, Duncan Thomas', role: 'director', appointed: '2012-09-01' },
      { name: 'LAWRANCE, Simon', role: 'director', appointed: '2015-03-20' }
    ]
  },
  {
    number: '02923024',
    name: 'PCI (PET PACKAGING, RESIN AND RECYCLING) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1994-04-07',
    address: { line1: '7 Ely Place', locality: 'London', postal: 'EC1N 6RY', country: 'England' },
    officers: [
      { name: 'RAMAGE, Andrew David', role: 'secretary', appointed: '2023-02-15' },
      { name: 'GRIEVE, Christopher David', role: 'director', appointed: '2015-11-01' },
      { name: 'LIU, Jason Chou', role: 'director', appointed: '2020-03-10' }
    ]
  },
  {
    number: '01138022',
    name: 'BIFFA WASTE MANAGEMENT LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1973-10-04',
    address: { line1: 'Coronation Road', line2: 'Cressex Business Park', locality: 'High Wycombe', postal: 'HP12 3TZ', country: 'England' },
    officers: [
      { name: 'PARSONS, Sarah', role: 'secretary', appointed: '2023-06-02' },
      { name: 'ANGELL, Marc Anthony', role: 'director', appointed: '2024-11-01' },
      { name: 'TOPHAM, Michael Robert Mason', role: 'director', appointed: '2018-09-28' }
    ]
  },
  {
    number: 'SC253226',
    name: 'SUEZ RECYCLING AND RECOVERY SCOTLAND LTD',
    status: 'active',
    type: 'ltd',
    created: '2003-07-24',
    address: { line1: '400 Pavilion Drive', line2: 'Northampton Business Park', locality: 'Northampton', postal: 'NN4 7PA', country: 'England' },
    officers: [
      { name: 'THOMPSON, Mark Hedley', role: 'secretary', appointed: '2009-01-05' },
      { name: 'SCANLON, John James', role: 'director', appointed: '2020-01-01' },
      { name: 'THORN, Christopher Derrick', role: 'director', appointed: '2020-02-01' }
    ]
  },
  {
    number: 'SC253465',
    name: 'TOTAL RECYCLING (SCOTLAND) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2003-07-29',
    address: { line1: 'Loanhead Quarry', line2: 'Beith Road', locality: 'Barrmill', postal: 'KA15 1HH', country: 'Scotland' },
    officers: [
      { name: 'SPEEDIE, Peter', role: 'secretary', appointed: '2003-07-29' },
      { name: 'KANE, Peter James', role: 'director', appointed: '2025-04-29' },
      { name: 'MCCULLOCH, Johnston Richard', role: 'director', appointed: '2016-07-22' }
    ]
  },
  {
    number: 'NI047482',
    name: 'ENVIRONMENTAL PACKAGING + RECYCLING LTD',
    status: 'active',
    type: 'ltd',
    created: '2003-08-09',
    address: { line1: '18 Moira Road', locality: 'Lisburn', postal: 'BT28 2RS', country: 'Northern Ireland' },
    officers: [
      { name: 'SAVAGE, Gillian Anne', role: 'secretary', appointed: '2003-08-09' },
      { name: 'SAVAGE, Gillian Anne', role: 'director', appointed: '2012-08-10' },
      { name: 'SAVAGE, Nigel', role: 'director', appointed: '2003-08-09' }
    ]
  },
  {
    number: '05220191',
    name: 'WASTE MANAGEMENT SOLUTIONS LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2004-09-02',
    address: { line1: '4th Floor, 50 Mark Lane', locality: 'London', postal: 'EC3R 7QR', country: 'England' },
    officers: [
      { name: 'ARNOLD, Simon', role: 'director', appointed: '2026-01-20' },
      { name: 'SMITH, Bradley James', role: 'director', appointed: '2026-01-20' },
      { name: 'HARPER, Catherine Elizabeth', role: 'secretary', appointed: '2020-03-15' }
    ]
  },
  {
    number: '04249446',
    name: 'ENVIRONMENTAL COMPLIANCE LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2001-07-10',
    address: { line1: 'Tudor House', line2: '57 Llyswen Road, Cyncoed', locality: 'Cardiff', postal: 'CF23 6PP', country: 'Wales' },
    officers: [
      { name: 'BOLES, Clare Nicola', role: 'director', appointed: '2015-04-01' },
      { name: 'BOLES, David Hastings Fortescue', role: 'director', appointed: '2001-07-10' },
      { name: 'MORGAN, Rhian', role: 'secretary', appointed: '2018-11-15' }
    ]
  },
  {
    number: '04529794',
    name: 'BETAPACK LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2002-09-09',
    address: { line1: 'Unit 3 Blackwater Trading Estate', line2: 'The Causeway', locality: 'Maldon', postal: 'CM9 4GG', country: 'England' },
    officers: [
      { name: 'BROWN, Michael Sheldon', role: 'director', appointed: '2018-08-06' },
      { name: 'BROWN, Vicky', role: 'director', appointed: '2002-09-09' },
      { name: 'WRIGHT, James Anthony', role: 'secretary', appointed: '2015-06-01' }
    ]
  },
  {
    number: '03583030',
    name: 'WASTE MANAGEMENT MAINTENANCE LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1998-06-18',
    address: { line1: 'Birch View, Birch Park', line2: 'Brockholes', locality: 'Holmfirth', postal: 'HD9 7BJ', country: 'England' },
    officers: [
      { name: 'ATKINSON, Julie Ann', role: 'secretary', appointed: '1998-06-18' },
      { name: 'BAINES, David Laurence', role: 'director', appointed: '1998-06-18' },
      { name: 'ATKINSON, Robert Paul', role: 'director', appointed: '2005-04-12' }
    ]
  },
  {
    number: '06522071',
    name: 'PACKAGING RECYCLING UK LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2008-03-04',
    address: { line1: '18 Temple Street', locality: 'Wolverhampton', postal: 'WV2 4AN', country: 'England' },
    officers: [
      { name: 'SYKES, Arron Thomas', role: 'director', appointed: '2008-03-04' },
      { name: 'SYKES, Karen Margaret', role: 'secretary', appointed: '2012-05-01' },
      { name: 'DANIELS, Richard John', role: 'director', appointed: '2019-08-15' }
    ]
  },
  {
    number: '06784973',
    name: 'RECYCLING SOLUTIONS (NORTH EAST) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2009-01-07',
    address: { line1: 'Linesgate, Upperhirst', line2: 'Mont Outlane', locality: 'Huddersfield', postal: 'HD3 3TG', country: 'England' },
    officers: [
      { name: 'GRALEY, Stephen Anthony', role: 'director', appointed: '2009-01-07' },
      { name: 'BURTON, Helen Claire', role: 'secretary', appointed: '2014-09-01' },
      { name: 'AHMED, Tariq', role: 'director', appointed: '2020-11-30' }
    ]
  },
  {
    number: '05043878',
    name: 'PLASTIC RECYCLING SOLUTIONS LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2004-02-13',
    address: { line1: '90 Long Acre', locality: 'London', postal: 'WC2E 9RZ', country: 'England' },
    officers: [
      { name: 'CARTWRIGHT, Peter', role: 'director', appointed: '2004-02-13' },
      { name: 'CARTWRIGHT, Susan Mary', role: 'secretary', appointed: '2004-02-13' },
      { name: 'OKONKWO, Emmanuel', role: 'director', appointed: '2018-07-20' }
    ]
  },
  {
    number: '16047819',
    name: 'EXTENDED PRODUCER RESPONSIBILITY RECYCLING LTD',
    status: 'active',
    type: 'ltd',
    created: '2024-10-29',
    address: { line1: '1 The Stables, Clarence Road', line2: 'Bollington', locality: 'Macclesfield', postal: 'SK10 5HB', country: 'England' },
    officers: [
      { name: 'ORME, Chesney Richard', role: 'director', appointed: '2024-10-29' },
      { name: 'ORME, Patricia Ann', role: 'secretary', appointed: '2024-10-29' },
      { name: 'BRADSHAW, Neil', role: 'director', appointed: '2025-01-15' }
    ]
  },
  {
    number: 'SC517362',
    name: 'BULK RECYCLING (SCOTLAND) LTD',
    status: 'active',
    type: 'ltd',
    created: '2015-10-07',
    address: { line1: '14 Links Place', locality: 'Edinburgh', postal: 'EH6 7EZ', country: 'Scotland' },
    officers: [
      { name: 'FRASER, Alistair James', role: 'director', appointed: '2015-10-07' },
      { name: 'CAMPBELL, Fiona Margaret', role: 'director', appointed: '2018-03-20' },
      { name: 'REID, Kenneth William', role: 'secretary', appointed: '2016-01-15' }
    ]
  },
  {
    number: 'SC626766',
    name: 'FORGE RECYCLING (SCOTLAND) LTD',
    status: 'active',
    type: 'ltd',
    created: '2019-04-04',
    address: { line1: '6 Harmony Row', locality: 'Glasgow', postal: 'G51 3BA', country: 'Scotland' },
    officers: [
      { name: 'STEWART, Graeme', role: 'director', appointed: '2019-04-04' },
      { name: 'MACLEOD, Kirsty Anne', role: 'director', appointed: '2020-06-10' },
      { name: 'HENDERSON, Ross', role: 'secretary', appointed: '2019-04-04' }
    ]
  },
  {
    number: 'NI699658',
    name: 'PACKAGING SOLUTIONS IRELAND LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2023-07-26',
    address: { line1: '146 High Street', locality: 'Holywood', postal: 'BT18 9HS', country: 'Northern Ireland' },
    officers: [
      { name: 'BOYD, Stephen William', role: 'director', appointed: '2023-07-26' },
      { name: 'BOYD, Jennifer Louise', role: 'secretary', appointed: '2023-07-26' },
      { name: 'MURRAY, Patrick Sean', role: 'director', appointed: '2024-01-15' }
    ]
  },
  {
    number: 'NI009814',
    name: 'A.& S. DONALDSON (NORTHERN IRELAND) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1973-10-30',
    address: { line1: '28 Circular Road', locality: 'Larne', postal: 'BT40 3AB', country: 'Northern Ireland' },
    officers: [
      { name: 'DONALDSON, Andrew Robert', role: 'director', appointed: '1995-06-01' },
      { name: 'DONALDSON, Sarah Jane', role: 'director', appointed: '2008-03-15' },
      { name: 'MCALLISTER, Ciaran Patrick', role: 'secretary', appointed: '2012-09-01' }
    ]
  },
  {
    number: '05129454',
    name: 'VALPAK RETAIL WEEE SERVICES LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2004-05-17',
    address: { line1: 'Stratford Business Park', line2: 'Banbury Road', locality: 'Stratford-upon-Avon', postal: 'CV37 7GW', country: 'England' },
    officers: [
      { name: 'SHERIDAN, Andrew James', role: 'director', appointed: '2010-09-01' },
      { name: 'SHERIDAN, Laura Beth', role: 'secretary', appointed: '2014-06-15' },
      { name: 'TURNER, James Michael', role: 'director', appointed: '2018-02-28' },
      { name: 'PATEL, Rina', role: 'director', appointed: '2022-09-01' }
    ]
  },
  {
    number: '06060997',
    name: 'VEOLIA ES WEEE COMPLIANCE SCHEME (UK) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2007-01-22',
    address: { line1: '210 Pentonville Road', locality: 'London', postal: 'N1 9JY', country: 'England' },
    officers: [
      { name: 'LAMBERT, Richard Paul', role: 'director', appointed: '2015-04-01' },
      { name: 'CHEN, Wei', role: 'director', appointed: '2020-08-15' },
      { name: 'MATTHEWS, Deborah Anne', role: 'secretary', appointed: '2017-11-01' }
    ]
  },
  {
    number: '12534103',
    name: 'WASTE MANAGEMENT & RECYCLING SOLUTION LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2020-03-25',
    address: { line1: '30 Le Gendre Street', locality: 'Bolton', postal: 'BL2 2NS', country: 'England' },
    officers: [
      { name: 'ADEOJE, Kenny', role: 'secretary', appointed: '2020-03-25' },
      { name: 'ADEOJE, Kenny', role: 'director', appointed: '2020-03-25' },
      { name: 'MARTINEZ, Sofia', role: 'director', appointed: '2022-06-01' }
    ]
  },
  {
    number: '04825998',
    name: 'WASTE MANAGEMENT ASSESSMENT SERVICES LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2003-07-09',
    address: { line1: 'Park House', line2: '37 Clarence Street', locality: 'Leicester', postal: 'LE1 3RW', country: 'England' },
    officers: [
      { name: 'PATON, Ian Kevin', role: 'director', appointed: '2012-11-01' },
      { name: 'GIBSON, Rachel Anne', role: 'secretary', appointed: '2016-05-20' },
      { name: 'WALSH, Declan', role: 'director', appointed: '2021-08-01' }
    ]
  },
  {
    number: '13112463',
    name: 'PREMIER PACKAGING MANUFACTURERS LTD',
    status: 'active',
    type: 'ltd',
    created: '2021-01-05',
    address: { line1: 'Unit 1b Pacific Wharf', line2: 'Hertford Road', locality: 'Barking', postal: 'IG11 8BL', country: 'England' },
    officers: [
      { name: 'RAB, Mohammed Yusuf', role: 'director', appointed: '2021-01-05' },
      { name: 'RAB, Aisha Begum', role: 'secretary', appointed: '2021-01-05' },
      { name: 'HUSSAIN, Imran', role: 'director', appointed: '2023-04-15' }
    ]
  },
  {
    number: '05998415',
    name: 'WASTE MANAGEMENT & CONSULTING LIMITED',
    status: 'active',
    type: 'ltd',
    created: '2006-11-14',
    address: { line1: '14 Cottons Gardens', locality: 'London', postal: 'E2 8DN', country: 'England' },
    officers: [
      { name: 'WEILAND, Jens', role: 'director', appointed: '2008-05-16' },
      { name: 'MUELLER, Katja', role: 'secretary', appointed: '2012-03-01' },
      { name: 'DAVIES, Owen Gareth', role: 'director', appointed: '2019-10-15' }
    ]
  },
  // --- DISSOLVED COMPANIES ---
  {
    number: 'SC589172',
    name: 'RECYCLING SCOTLAND LIMITED',
    status: 'dissolved',
    type: 'ltd',
    created: '2018-02-19',
    cessation: '2019-07-23',
    address: { line1: 'Summit House', line2: '4-5 Mitchell Street', locality: 'Edinburgh', postal: 'EH6 7BD', country: 'Scotland' },
    officers: [
      { name: 'THOMAS, Seve', role: 'director', appointed: '2018-02-19', resigned: '2019-07-23' }
    ]
  },
  {
    number: 'SC459941',
    name: 'RANK RECYCLING SCOTLAND LIMITED',
    status: 'dissolved',
    type: 'ltd',
    created: '2013-09-24',
    cessation: '2025-03-10',
    address: { line1: 'Menteith House', line2: '29 Park Circus', locality: 'Glasgow', postal: 'G3 6AP', country: 'Scotland' },
    officers: [
      { name: 'MROCZKA, Jan', role: 'director', appointed: '2013-09-24', resigned: '2025-03-10' }
    ]
  },
  {
    number: '02923024',
    name: 'PCI (PET PACKAGING, RESIN AND RECYCLING) LIMITED',
    status: 'active',
    type: 'ltd',
    created: '1994-04-07',
    address: { line1: '7 Ely Place', locality: 'London', postal: 'EC1N 6RY', country: 'England' },
    // already included above — skip duplicate
    _skip: true
  },
  {
    number: '07310060',
    name: 'A.B. GROUP PACKAGING UK LIMITED',
    status: 'administration',
    type: 'ltd',
    created: '2010-07-13',
    address: { line1: '12 Castle Street', locality: 'Reading', postal: 'RG1 7SB', country: 'England' },
    officers: [
      { name: 'BRIGGS, Martin James', role: 'director', appointed: '2010-07-13' },
      { name: 'HALL, Samantha Louise', role: 'secretary', appointed: '2013-02-01' },
      { name: 'WALKER, Timothy George', role: 'director', appointed: '2016-09-15' }
    ]
  },
  {
    number: 'NI034862',
    name: 'WASTE MANAGEMENT (NORTHERN IRELAND) LIMITED',
    status: 'dissolved',
    type: 'ltd',
    created: '1998-01-15',
    cessation: '2020-12-08',
    address: { line1: '12 Wellington Place', locality: 'Belfast', postal: 'BT1 6GE', country: 'Northern Ireland' },
    officers: [
      { name: 'BELL, James Patrick', role: 'director', appointed: '1998-01-15', resigned: '2020-12-08' },
      { name: 'QUINN, Mairead', role: 'secretary', appointed: '2005-06-01', resigned: '2020-12-08' }
    ]
  },
  {
    number: '11301837',
    name: 'WASTE MANAGEMENT SERVICES LIMITED',
    status: 'dissolved',
    type: 'ltd',
    created: '2018-04-09',
    cessation: '2025-08-05',
    address: { line1: '71-75 Shelton Street', locality: 'London', postal: 'WC2H 9JQ', country: 'England' },
    officers: [
      { name: 'KHAN, Adnan Rashid', role: 'director', appointed: '2018-04-09', resigned: '2025-08-05' },
      { name: 'BEGUM, Nasreen', role: 'director', appointed: '2019-02-01', resigned: '2025-08-05' }
    ]
  }
]

// Filter out skipped/duplicate entries
const validCompanies = companies.filter(c => !c._skip)

// ============================================
// BUILD MOCK DATA FILE
// ============================================

function buildMockDataFile () {
  const entries = {}

  for (const company of validCompanies) {
    const addr = company.address
    const addrObj = {
      address_line_1: addr.line1
    }
    if (addr.line2) addrObj.address_line_2 = addr.line2
    addrObj.locality = addr.locality
    addrObj.postal_code = addr.postal
    addrObj.country = addr.country

    const profileObj = {
      company_name: company.name,
      company_number: company.number,
      company_status: company.status,
      type: company.type,
      date_of_creation: company.created,
      registered_office_address: addrObj
    }
    if (company.cessation) {
      profileObj.date_of_cessation = company.cessation
    }

    const officersArr = company.officers.map(o => {
      const obj = {
        name: o.name,
        officer_role: o.role,
        appointed_on: o.appointed,
        nationality: 'British',
        occupation: o.role === 'secretary' ? 'Company Secretary' : 'Company Director'
      }
      if (o.resigned) obj.resigned_on = o.resigned
      return obj
    })

    entries[company.number] = {
      profile: profileObj,
      officers: officersArr
    }
  }

  // Build the JS file content
  let content = `// ============================================
// COMPANIES HOUSE MOCK DATA
// ============================================
//
// Provides realistic mock responses for Companies House API calls.
// Company profiles sourced from real Companies House records.
// Officer data uses real names where available, augmented for prototype coverage.
//
// Company and officer data is keyed by 8-character company number
// and mapped to organisations in submissions.json.
//
// Officer names use Companies House format: "SURNAME, Forename"
// Company names are ALL CAPS as returned by the real API.
//
// Exports: getMockCompanyProfile, getMockCompanyOfficers
//
// ============================================

const mockCompanies = ${JSON.stringify(entries, null, 2)}

/**
 * Get mock company profile data by company number.
 *
 * @param {string} companyNumber - 8-character company number
 * @returns {object|null} Raw profile object or null if not found
 */
function getMockCompanyProfile (companyNumber) {
  const company = mockCompanies[companyNumber]
  if (!company) return null
  return company.profile
}

/**
 * Get mock company officers data by company number.
 *
 * @param {string} companyNumber - 8-character company number
 * @returns {object|null} Raw officers response or null if not found
 */
function getMockCompanyOfficers (companyNumber) {
  const company = mockCompanies[companyNumber]
  if (!company) return null
  return {
    items: company.officers,
    total_results: company.officers.length,
    active_count: company.officers.filter(o => !o.resigned_on).length
  }
}

module.exports = {
  getMockCompanyProfile,
  getMockCompanyOfficers
}
`

  return content
}

// ============================================
// UPDATE SUBMISSIONS
// ============================================

function formatOfficerNameForSubmission (chName) {
  // Convert "SURNAME, Forename Middle" to "Forename Surname"
  const parts = chName.split(',')
  if (parts.length < 2) return chName
  const surname = parts[0].trim()
  const forenames = parts[1].trim()
  const forename = forenames.split(/\s+/)[0]
  // Title case
  const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
  return titleCase(forename) + ' ' + titleCase(surname)
}

function titleCaseCompanyName (name) {
  // Convert "ALUMINIUM PACKAGING RECYCLING ORGANISATION" to "Aluminium Packaging Recycling Organisation"
  // But keep certain words lowercase and preserve special patterns
  const lowerWords = ['and', 'of', 'the', 'for', 'in', 'on', 'at', 'to', 'a', 'an']
  const preserveUpper = ['UK', 'LTD', 'LIMITED', 'PLC', 'LLP', 'CIC', 'PET', 'PCI', 'WEEE', 'ES', 'NW']

  return name.split(/\s+/).map((word, i) => {
    // Preserve brackets and special chars
    if (word.startsWith('(') || word.startsWith('+')) {
      const inner = word.replace(/[()]/g, '')
      if (preserveUpper.includes(inner.toUpperCase())) return word
      const cased = inner.charAt(0).toUpperCase() + inner.slice(1).toLowerCase()
      if (word.startsWith('(')) return '(' + cased + (word.endsWith(')') ? ')' : '')
      return word.charAt(0) + cased
    }
    if (preserveUpper.includes(word.toUpperCase())) return word
    if (i > 0 && lowerWords.includes(word.toLowerCase())) return word.toLowerCase()
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  }).join(' ')
    .replace('Ltd.', 'Ltd')
    .replace('LIMITED', 'Limited')
    .replace('LTD', 'Ltd')
}

function updateSubmissions () {
  const submissionsPath = path.join(__dirname, '..', 'app', 'data', 'submissions.json')
  const submissions = JSON.parse(fs.readFileSync(submissionsPath, 'utf8'))

  // Remove the duplicate PCI entry from companies list
  const assignableCompanies = validCompanies.filter(c => c.status !== 'dissolved' && c.status !== 'administration')
  const dissolvedCompanies = validCompanies.filter(c => c.status === 'dissolved')
  const adminCompanies = validCompanies.filter(c => c.status === 'administration')

  // Distribute companies across submissions
  // ~3-4 submissions per company
  const totalActive = assignableCompanies.length
  const totalDissolved = dissolvedCompanies.length + adminCompanies.length

  // Reserve 5 submissions for dissolved/admin companies
  const specialCount = Math.min(5, totalDissolved)
  const activeSubmissions = submissions.length - specialCount

  // Assign dissolved companies to last few submissions
  for (let i = 0; i < specialCount; i++) {
    const subIdx = submissions.length - specialCount + i
    const company = i < dissolvedCompanies.length
      ? dissolvedCompanies[i]
      : adminCompanies[i - dissolvedCompanies.length]
    assignCompanyToSubmission(submissions[subIdx], company, 'green') // dissolved still gets green match
  }

  // Assign active companies to remaining submissions
  for (let i = 0; i < activeSubmissions; i++) {
    const companyIdx = i % totalActive
    const company = assignableCompanies[companyIdx]

    // Determine validation state: 80% green, 10% amber, 10% red
    let state = 'green'
    const roll = i % 10
    if (roll === 8) state = 'amber'
    else if (roll === 9) state = 'red'

    assignCompanyToSubmission(submissions[i], company, state)
  }

  return submissions
}

// Fictional names for red (no-match) persons
const fictionalNames = [
  'Oliver Thompson', 'Emma Richardson', 'Jack Morrison', 'Sophie Bennett',
  'Liam Crawford', 'Ava Thornton', 'Noah Prescott', 'Isla Whitmore',
  'George Fairbanks', 'Charlotte Ashworth', 'William Hartley', 'Amelia Blackwood',
  'Henry Crossley', 'Mia Pemberton', 'Thomas Rutherford', 'Lucy Ainsworth',
  'James Lockwood', 'Hannah Cartwright', 'Benjamin Hargreaves', 'Grace Ellingham'
]

// Amber roles — submitted roles that DON'T map to the officer's actual CH role
const amberRoles = [
  'Environmental Officer', 'Compliance Manager', 'Head of Sustainability',
  'Waste Strategy Lead', 'Recycling Coordinator', 'Packaging Compliance Officer'
]

function assignCompanyToSubmission (submission, company, validationState) {
  // Update company details
  submission.companiesHouseNumber = company.number
  submission.orgName = titleCaseCompanyName(company.name)
  submission.companyNumber = company.number // keep in sync

  // Build registered address string
  const addr = company.address
  const addrParts = [addr.line1]
  if (addr.line2) addrParts.push(addr.line2)
  addrParts.push(addr.locality)
  addrParts.push(addr.postal)
  submission.registeredAddress = addrParts.join(', ')

  // Get active officers (exclude resigned)
  const activeOfficers = company.officers.filter(o => !o.resigned)

  // Update persons — only Approved person and Delegated person get validated
  const persons = submission.persons || []
  let officerIdx = 0

  for (const person of persons) {
    if (person.type === 'Approved person' || person.type === 'Delegated person') {
      if (validationState === 'red' && officerIdx === 0) {
        // First validated person gets a fictional name (no match)
        const fakeIdx = Math.floor(Math.random() * fictionalNames.length)
        person.name = fictionalNames[fakeIdx]
        person.role = 'Director'
        officerIdx++
      } else if (validationState === 'amber' && officerIdx === 0) {
        // First validated person matches name but wrong role
        if (activeOfficers.length > 0) {
          const officer = activeOfficers[officerIdx % activeOfficers.length]
          person.name = formatOfficerNameForSubmission(officer.name)
          // Give them a role that WON'T match the CH role
          const amberIdx = Math.floor(Math.random() * amberRoles.length)
          person.role = amberRoles[amberIdx]
        }
        officerIdx++
      } else {
        // Green — match name and give a role that maps correctly
        if (activeOfficers.length > 0) {
          const officer = activeOfficers[officerIdx % activeOfficers.length]
          person.name = formatOfficerNameForSubmission(officer.name)
          person.role = officer.role === 'director' ? 'Director' : 'Company Secretary'
        }
        officerIdx++
      }
    }
    // Admin user and Basic user — leave names as-is (not validated)
  }

  // Update email domains to match company
  const domain = submission.orgName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .slice(0, 2)
    .join('')
  for (const person of persons) {
    if (person.email) {
      const emailName = person.name.toLowerCase().replace(/\s+/g, '.')
      person.email = emailName + '@' + domain + '.co.uk'
    }
  }

  // Update largeProducerSubmissions if present
  if (submission.largeProducerSubmissions) {
    for (const lps of submission.largeProducerSubmissions) {
      lps.orgName = submission.orgName
      lps.companiesHouseNumber = company.number
    }
  }

  // Update smallProducerSubmissions if present
  if (submission.smallProducerSubmissions) {
    for (const sps of submission.smallProducerSubmissions) {
      sps.orgName = submission.orgName
      sps.companiesHouseNumber = company.number
    }
  }

  // Update submittedBy to match first person
  if (persons.length > 0) {
    submission.submittedBy = persons[0].name
  }
}

// ============================================
// MAIN
// ============================================

console.log('Generating mock Companies House data...')
console.log(`Using ${validCompanies.length} companies (${validCompanies.filter(c => c.status === 'active').length} active, ${validCompanies.filter(c => c.status !== 'active').length} dissolved/admin)`)

// Write mock data file
const mockContent = buildMockDataFile()
const mockPath = path.join(__dirname, '..', 'app', 'data', 'mock', 'companies-house-mock.js')
fs.writeFileSync(mockPath, mockContent, 'utf8')
console.log(`Written: ${mockPath}`)

// Update submissions
const updatedSubmissions = updateSubmissions()
const submissionsPath = path.join(__dirname, '..', 'app', 'data', 'submissions.json')
fs.writeFileSync(submissionsPath, JSON.stringify(updatedSubmissions, null, 2) + '\n', 'utf8')
console.log(`Updated: ${submissionsPath} (${updatedSubmissions.length} submissions)`)

// Print summary
const companyNumbers = new Set(updatedSubmissions.map(s => s.companiesHouseNumber))
console.log(`\nSummary:`)
console.log(`  Unique companies assigned: ${companyNumbers.size}`)
console.log(`  Submissions per company: ~${(updatedSubmissions.length / companyNumbers.size).toFixed(1)}`)

// Count validation states
let green = 0, amber = 0, red = 0
for (let i = 0; i < updatedSubmissions.length - 5; i++) {
  const roll = i % 10
  if (roll === 8) amber++
  else if (roll === 9) red++
  else green++
}
console.log(`  Green (match): ${green}`)
console.log(`  Amber (partial): ${amber}`)
console.log(`  Red (no match): ${red}`)
console.log(`  Dissolved/admin companies: 5`)
console.log('\nDone!')
