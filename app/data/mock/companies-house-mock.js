// ============================================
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
// app/data/companies-house.json (fetched from the live API by
// scripts/sync-companies-house.js) is read first; the entries below are used
// only for numbers it does not hold.
//
// Exports: getMockCompanyProfile, getMockCompanyOfficers
//
// ============================================

const mockCompanies = {
  "11301837": {
    "profile": {
      "company_name": "WASTE MANAGEMENT SERVICES LIMITED",
      "company_number": "11301837",
      "company_status": "dissolved",
      "type": "ltd",
      "date_of_creation": "2018-04-09",
      "registered_office_address": {
        "address_line_1": "71-75 Shelton Street",
        "locality": "London",
        "postal_code": "WC2H 9JQ",
        "country": "England"
      },
      "date_of_cessation": "2025-08-05"
    },
    "officers": [
      {
        "name": "KHAN, Adnan Rashid",
        "officer_role": "director",
        "appointed_on": "2018-04-09",
        "nationality": "British",
        "occupation": "Company Director",
        "resigned_on": "2025-08-05"
      },
      {
        "name": "BEGUM, Nasreen",
        "officer_role": "director",
        "appointed_on": "2019-02-01",
        "nationality": "British",
        "occupation": "Company Director",
        "resigned_on": "2025-08-05"
      }
    ]
  },
  "12534103": {
    "profile": {
      "company_name": "WASTE MANAGEMENT & RECYCLING SOLUTION LIMITED",
      "company_number": "12534103",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2020-03-25",
      "registered_office_address": {
        "address_line_1": "30 Le Gendre Street",
        "locality": "Bolton",
        "postal_code": "BL2 2NS",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ADEOJE, Kenny",
        "officer_role": "secretary",
        "appointed_on": "2020-03-25",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "ADEOJE, Kenny",
        "officer_role": "director",
        "appointed_on": "2020-03-25",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MARTINEZ, Sofia",
        "officer_role": "director",
        "appointed_on": "2022-06-01",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "13112463": {
    "profile": {
      "company_name": "PREMIER PACKAGING MANUFACTURERS LTD",
      "company_number": "13112463",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2021-01-05",
      "registered_office_address": {
        "address_line_1": "Unit 1b Pacific Wharf",
        "address_line_2": "Hertford Road",
        "locality": "Barking",
        "postal_code": "IG11 8BL",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "RAB, Mohammed Yusuf",
        "officer_role": "director",
        "appointed_on": "2021-01-05",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "RAB, Aisha Begum",
        "officer_role": "secretary",
        "appointed_on": "2021-01-05",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "HUSSAIN, Imran",
        "officer_role": "director",
        "appointed_on": "2023-04-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "16047819": {
    "profile": {
      "company_name": "EXTENDED PRODUCER RESPONSIBILITY RECYCLING LTD",
      "company_number": "16047819",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2024-10-29",
      "registered_office_address": {
        "address_line_1": "1 The Stables, Clarence Road",
        "address_line_2": "Bollington",
        "locality": "Macclesfield",
        "postal_code": "SK10 5HB",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ORME, Chesney Richard",
        "officer_role": "director",
        "appointed_on": "2024-10-29",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "ORME, Patricia Ann",
        "officer_role": "secretary",
        "appointed_on": "2024-10-29",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "BRADSHAW, Neil",
        "officer_role": "director",
        "appointed_on": "2025-01-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "02837918": {
    "profile": {
      "company_name": "ALUMINIUM PACKAGING RECYCLING ORGANISATION",
      "company_number": "02837918",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1993-07-21",
      "registered_office_address": {
        "address_line_1": "182 Worcester Road",
        "locality": "Bromsgrove",
        "postal_code": "B61 7AZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "CHARLES, Peter James",
        "officer_role": "director",
        "appointed_on": "2017-06-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "FISHER, Philip Michael",
        "officer_role": "director",
        "appointed_on": "2019-03-15",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GIDDINGS, Tom",
        "officer_role": "director",
        "appointed_on": "2020-01-10",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "WEST, Jonathan Mark",
        "officer_role": "director",
        "appointed_on": "2018-09-22",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "WILLIAMS, Alexandra Helen Jayne",
        "officer_role": "director",
        "appointed_on": "2021-04-01",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "08725248": {
    "profile": {
      "company_name": "PLASTIC RECYCLING LIMITED",
      "company_number": "08725248",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2013-10-09",
      "registered_office_address": {
        "address_line_1": "14-16 Derby Road",
        "address_line_2": "Bootle",
        "locality": "Liverpool",
        "postal_code": "L20 8EE",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "CORRAL, Maria Perez",
        "officer_role": "director",
        "appointed_on": "2024-11-12",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GRIFFITHS, David Anthony",
        "officer_role": "director",
        "appointed_on": "2024-10-21",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "HARRIS, David Brian",
        "officer_role": "director",
        "appointed_on": "2024-10-21",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "PEARCE, Jonathan",
        "officer_role": "director",
        "appointed_on": "2024-10-21",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "VIRDI, Balraj Singh",
        "officer_role": "director",
        "appointed_on": "2024-10-21",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "04901816": {
    "profile": {
      "company_name": "WASTE MANAGEMENT FACILITIES LIMITED",
      "company_number": "04901816",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-09-17",
      "registered_office_address": {
        "address_line_1": "4 Stratfield Saye",
        "address_line_2": "20-22 Wellington Road",
        "locality": "Bournemouth",
        "postal_code": "BH8 8JN",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BELCHER, Clare Louise",
        "officer_role": "secretary",
        "appointed_on": "2017-05-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "BELCHER, Clare Louise",
        "officer_role": "director",
        "appointed_on": "2018-04-09",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "DELAHUNTY, Alison Lisa",
        "officer_role": "director",
        "appointed_on": "2011-11-07",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "DELAHUNTY, Simon Paul",
        "officer_role": "director",
        "appointed_on": "2015-06-11",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "WILLIAMS, Genna Louise",
        "officer_role": "director",
        "appointed_on": "2023-10-02",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "03134746": {
    "profile": {
      "company_name": "TOTAL ENVIRONMENTAL COMPLIANCE LIMITED",
      "company_number": "03134746",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1995-12-06",
      "registered_office_address": {
        "address_line_1": "13-14 Flemming Court",
        "locality": "Castleford",
        "postal_code": "WF10 5HW",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "COATES, Adam John",
        "officer_role": "secretary",
        "appointed_on": "2021-05-21",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "DRINKHILL, Mark",
        "officer_role": "director",
        "appointed_on": "2014-10-29",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "IRVINE, John Alexander",
        "officer_role": "director",
        "appointed_on": "2024-05-13",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "TEASDALE, Paul William",
        "officer_role": "director",
        "appointed_on": "2021-05-21",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "WARD, Gregory",
        "officer_role": "director",
        "appointed_on": "2025-06-11",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "08437019": {
    "profile": {
      "company_name": "ENVIRONMENTAL COMPLIANCE & SERVICES LTD",
      "company_number": "08437019",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2013-03-08",
      "registered_office_address": {
        "address_line_1": "27 Old Gloucester Street",
        "locality": "London",
        "postal_code": "WC1N 3AX",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "GRAY, Thomas",
        "officer_role": "secretary",
        "appointed_on": "2024-08-22",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "ANDREWS, Michael Idris",
        "officer_role": "director",
        "appointed_on": "2024-08-22",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "RHODES, Lee James",
        "officer_role": "director",
        "appointed_on": "2025-06-09",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "SODEN, Philip Joseph",
        "officer_role": "director",
        "appointed_on": "2013-03-08",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "06455080": {
    "profile": {
      "company_name": "RECYCLING SOLUTIONS (NORTH WEST) LIMITED",
      "company_number": "06455080",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2007-12-17",
      "registered_office_address": {
        "address_line_1": "Unit 104, Phoenix Close Industrial Estate",
        "address_line_2": "Off Green Lane",
        "locality": "Heywood",
        "postal_code": "OL10 2JG",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "COOK, James Neil",
        "officer_role": "director",
        "appointed_on": "2010-12-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GRALEY, Rebecca",
        "officer_role": "director",
        "appointed_on": "2022-02-20",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GRALEY, Stephen Anthony",
        "officer_role": "director",
        "appointed_on": "2007-12-17",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "SC228941": {
    "profile": {
      "company_name": "FORTH VALLEY RECYCLING & PACKAGING LTD.",
      "company_number": "SC228941",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2002-03-08",
      "registered_office_address": {
        "address_line_1": "Unit 2a, Westfield Trading Estate",
        "address_line_2": "Glasgow Road",
        "locality": "Denny",
        "postal_code": "FK6 5DW",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "LAWRANCE, Neil John",
        "officer_role": "secretary",
        "appointed_on": "2002-03-08",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "LAWRANCE, Craig",
        "officer_role": "director",
        "appointed_on": "2010-06-15",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "LAWRANCE, Duncan Thomas",
        "officer_role": "director",
        "appointed_on": "2012-09-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "LAWRANCE, Simon",
        "officer_role": "director",
        "appointed_on": "2015-03-20",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "02923024": {
    "profile": {
      "company_name": "PCI (PET PACKAGING, RESIN AND RECYCLING) LIMITED",
      "company_number": "02923024",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1994-04-07",
      "registered_office_address": {
        "address_line_1": "7 Ely Place",
        "locality": "London",
        "postal_code": "EC1N 6RY",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "RAMAGE, Andrew David",
        "officer_role": "secretary",
        "appointed_on": "2023-02-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "GRIEVE, Christopher David",
        "officer_role": "director",
        "appointed_on": "2015-11-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "LIU, Jason Chou",
        "officer_role": "director",
        "appointed_on": "2020-03-10",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "01138022": {
    "profile": {
      "company_name": "BIFFA WASTE MANAGEMENT LIMITED",
      "company_number": "01138022",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1973-10-04",
      "registered_office_address": {
        "address_line_1": "Coronation Road",
        "address_line_2": "Cressex Business Park",
        "locality": "High Wycombe",
        "postal_code": "HP12 3TZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "PARSONS, Sarah",
        "officer_role": "secretary",
        "appointed_on": "2023-06-02",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "ANGELL, Marc Anthony",
        "officer_role": "director",
        "appointed_on": "2024-11-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "TOPHAM, Michael Robert Mason",
        "officer_role": "director",
        "appointed_on": "2018-09-28",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "SC253226": {
    "profile": {
      "company_name": "SUEZ RECYCLING AND RECOVERY SCOTLAND LTD",
      "company_number": "SC253226",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-07-24",
      "registered_office_address": {
        "address_line_1": "400 Pavilion Drive",
        "address_line_2": "Northampton Business Park",
        "locality": "Northampton",
        "postal_code": "NN4 7PA",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "THOMPSON, Mark Hedley",
        "officer_role": "secretary",
        "appointed_on": "2009-01-05",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "SCANLON, John James",
        "officer_role": "director",
        "appointed_on": "2020-01-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "THORN, Christopher Derrick",
        "officer_role": "director",
        "appointed_on": "2020-02-01",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "SC253465": {
    "profile": {
      "company_name": "TOTAL RECYCLING (SCOTLAND) LIMITED",
      "company_number": "SC253465",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-07-29",
      "registered_office_address": {
        "address_line_1": "Loanhead Quarry",
        "address_line_2": "Beith Road",
        "locality": "Barrmill",
        "postal_code": "KA15 1HH",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "SPEEDIE, Peter",
        "officer_role": "secretary",
        "appointed_on": "2003-07-29",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "KANE, Peter James",
        "officer_role": "director",
        "appointed_on": "2025-04-29",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MCCULLOCH, Johnston Richard",
        "officer_role": "director",
        "appointed_on": "2016-07-22",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "NI047482": {
    "profile": {
      "company_name": "ENVIRONMENTAL PACKAGING + RECYCLING LTD",
      "company_number": "NI047482",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-08-09",
      "registered_office_address": {
        "address_line_1": "18 Moira Road",
        "locality": "Lisburn",
        "postal_code": "BT28 2RS",
        "country": "Northern Ireland"
      }
    },
    "officers": [
      {
        "name": "SAVAGE, Gillian Anne",
        "officer_role": "secretary",
        "appointed_on": "2003-08-09",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "SAVAGE, Gillian Anne",
        "officer_role": "director",
        "appointed_on": "2012-08-10",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "SAVAGE, Nigel",
        "officer_role": "director",
        "appointed_on": "2003-08-09",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "05220191": {
    "profile": {
      "company_name": "WASTE MANAGEMENT SOLUTIONS LIMITED",
      "company_number": "05220191",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2004-09-02",
      "registered_office_address": {
        "address_line_1": "4th Floor, 50 Mark Lane",
        "locality": "London",
        "postal_code": "EC3R 7QR",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ARNOLD, Simon",
        "officer_role": "director",
        "appointed_on": "2026-01-20",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "SMITH, Bradley James",
        "officer_role": "director",
        "appointed_on": "2026-01-20",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "HARPER, Catherine Elizabeth",
        "officer_role": "secretary",
        "appointed_on": "2020-03-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "04249446": {
    "profile": {
      "company_name": "ENVIRONMENTAL COMPLIANCE LIMITED",
      "company_number": "04249446",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2001-07-10",
      "registered_office_address": {
        "address_line_1": "Tudor House",
        "address_line_2": "57 Llyswen Road, Cyncoed",
        "locality": "Cardiff",
        "postal_code": "CF23 6PP",
        "country": "Wales"
      }
    },
    "officers": [
      {
        "name": "BOLES, Clare Nicola",
        "officer_role": "director",
        "appointed_on": "2015-04-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "BOLES, David Hastings Fortescue",
        "officer_role": "director",
        "appointed_on": "2001-07-10",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MORGAN, Rhian",
        "officer_role": "secretary",
        "appointed_on": "2018-11-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "04529794": {
    "profile": {
      "company_name": "BETAPACK LIMITED",
      "company_number": "04529794",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2002-09-09",
      "registered_office_address": {
        "address_line_1": "Unit 3 Blackwater Trading Estate",
        "address_line_2": "The Causeway",
        "locality": "Maldon",
        "postal_code": "CM9 4GG",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BROWN, Michael Sheldon",
        "officer_role": "director",
        "appointed_on": "2018-08-06",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "BROWN, Vicky",
        "officer_role": "director",
        "appointed_on": "2002-09-09",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "WRIGHT, James Anthony",
        "officer_role": "secretary",
        "appointed_on": "2015-06-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "03583030": {
    "profile": {
      "company_name": "WASTE MANAGEMENT MAINTENANCE LIMITED",
      "company_number": "03583030",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1998-06-18",
      "registered_office_address": {
        "address_line_1": "Birch View, Birch Park",
        "address_line_2": "Brockholes",
        "locality": "Holmfirth",
        "postal_code": "HD9 7BJ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ATKINSON, Julie Ann",
        "officer_role": "secretary",
        "appointed_on": "1998-06-18",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "BAINES, David Laurence",
        "officer_role": "director",
        "appointed_on": "1998-06-18",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "ATKINSON, Robert Paul",
        "officer_role": "director",
        "appointed_on": "2005-04-12",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "06522071": {
    "profile": {
      "company_name": "PACKAGING RECYCLING UK LIMITED",
      "company_number": "06522071",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2008-03-04",
      "registered_office_address": {
        "address_line_1": "18 Temple Street",
        "locality": "Wolverhampton",
        "postal_code": "WV2 4AN",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "SYKES, Arron Thomas",
        "officer_role": "director",
        "appointed_on": "2008-03-04",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "SYKES, Karen Margaret",
        "officer_role": "secretary",
        "appointed_on": "2012-05-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "DANIELS, Richard John",
        "officer_role": "director",
        "appointed_on": "2019-08-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "06784973": {
    "profile": {
      "company_name": "RECYCLING SOLUTIONS (NORTH EAST) LIMITED",
      "company_number": "06784973",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2009-01-07",
      "registered_office_address": {
        "address_line_1": "Linesgate, Upperhirst",
        "address_line_2": "Mont Outlane",
        "locality": "Huddersfield",
        "postal_code": "HD3 3TG",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "GRALEY, Stephen Anthony",
        "officer_role": "director",
        "appointed_on": "2009-01-07",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "BURTON, Helen Claire",
        "officer_role": "secretary",
        "appointed_on": "2014-09-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "AHMED, Tariq",
        "officer_role": "director",
        "appointed_on": "2020-11-30",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "05043878": {
    "profile": {
      "company_name": "PLASTIC RECYCLING SOLUTIONS LIMITED",
      "company_number": "05043878",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2004-02-13",
      "registered_office_address": {
        "address_line_1": "90 Long Acre",
        "locality": "London",
        "postal_code": "WC2E 9RZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "CARTWRIGHT, Peter",
        "officer_role": "director",
        "appointed_on": "2004-02-13",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "CARTWRIGHT, Susan Mary",
        "officer_role": "secretary",
        "appointed_on": "2004-02-13",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "OKONKWO, Emmanuel",
        "officer_role": "director",
        "appointed_on": "2018-07-20",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "SC517362": {
    "profile": {
      "company_name": "BULK RECYCLING (SCOTLAND) LTD",
      "company_number": "SC517362",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2015-10-07",
      "registered_office_address": {
        "address_line_1": "14 Links Place",
        "locality": "Edinburgh",
        "postal_code": "EH6 7EZ",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "FRASER, Alistair James",
        "officer_role": "director",
        "appointed_on": "2015-10-07",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "CAMPBELL, Fiona Margaret",
        "officer_role": "director",
        "appointed_on": "2018-03-20",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "REID, Kenneth William",
        "officer_role": "secretary",
        "appointed_on": "2016-01-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "SC626766": {
    "profile": {
      "company_name": "FORGE RECYCLING (SCOTLAND) LTD",
      "company_number": "SC626766",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2019-04-04",
      "registered_office_address": {
        "address_line_1": "6 Harmony Row",
        "locality": "Glasgow",
        "postal_code": "G51 3BA",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "STEWART, Graeme",
        "officer_role": "director",
        "appointed_on": "2019-04-04",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MACLEOD, Kirsty Anne",
        "officer_role": "director",
        "appointed_on": "2020-06-10",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "HENDERSON, Ross",
        "officer_role": "secretary",
        "appointed_on": "2019-04-04",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "NI699658": {
    "profile": {
      "company_name": "PACKAGING SOLUTIONS IRELAND LIMITED",
      "company_number": "NI699658",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2023-07-26",
      "registered_office_address": {
        "address_line_1": "146 High Street",
        "locality": "Holywood",
        "postal_code": "BT18 9HS",
        "country": "Northern Ireland"
      }
    },
    "officers": [
      {
        "name": "BOYD, Stephen William",
        "officer_role": "director",
        "appointed_on": "2023-07-26",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "BOYD, Jennifer Louise",
        "officer_role": "secretary",
        "appointed_on": "2023-07-26",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "MURRAY, Patrick Sean",
        "officer_role": "director",
        "appointed_on": "2024-01-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "NI009814": {
    "profile": {
      "company_name": "A.& S. DONALDSON (NORTHERN IRELAND) LIMITED",
      "company_number": "NI009814",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "1973-10-30",
      "registered_office_address": {
        "address_line_1": "28 Circular Road",
        "locality": "Larne",
        "postal_code": "BT40 3AB",
        "country": "Northern Ireland"
      }
    },
    "officers": [
      {
        "name": "DONALDSON, Andrew Robert",
        "officer_role": "director",
        "appointed_on": "1995-06-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "DONALDSON, Sarah Jane",
        "officer_role": "director",
        "appointed_on": "2008-03-15",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MCALLISTER, Ciaran Patrick",
        "officer_role": "secretary",
        "appointed_on": "2012-09-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "05129454": {
    "profile": {
      "company_name": "VALPAK RETAIL WEEE SERVICES LIMITED",
      "company_number": "05129454",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2004-05-17",
      "registered_office_address": {
        "address_line_1": "Stratford Business Park",
        "address_line_2": "Banbury Road",
        "locality": "Stratford-upon-Avon",
        "postal_code": "CV37 7GW",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "SHERIDAN, Andrew James",
        "officer_role": "director",
        "appointed_on": "2010-09-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "SHERIDAN, Laura Beth",
        "officer_role": "secretary",
        "appointed_on": "2014-06-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "TURNER, James Michael",
        "officer_role": "director",
        "appointed_on": "2018-02-28",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "PATEL, Rina",
        "officer_role": "director",
        "appointed_on": "2022-09-01",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "06060997": {
    "profile": {
      "company_name": "VEOLIA ES WEEE COMPLIANCE SCHEME (UK) LIMITED",
      "company_number": "06060997",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2007-01-22",
      "registered_office_address": {
        "address_line_1": "210 Pentonville Road",
        "locality": "London",
        "postal_code": "N1 9JY",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "LAMBERT, Richard Paul",
        "officer_role": "director",
        "appointed_on": "2015-04-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "CHEN, Wei",
        "officer_role": "director",
        "appointed_on": "2020-08-15",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MATTHEWS, Deborah Anne",
        "officer_role": "secretary",
        "appointed_on": "2017-11-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },
  "04825998": {
    "profile": {
      "company_name": "WASTE MANAGEMENT ASSESSMENT SERVICES LIMITED",
      "company_number": "04825998",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-07-09",
      "registered_office_address": {
        "address_line_1": "Park House",
        "address_line_2": "37 Clarence Street",
        "locality": "Leicester",
        "postal_code": "LE1 3RW",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "PATON, Ian Kevin",
        "officer_role": "director",
        "appointed_on": "2012-11-01",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GIBSON, Rachel Anne",
        "officer_role": "secretary",
        "appointed_on": "2016-05-20",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "WALSH, Declan",
        "officer_role": "director",
        "appointed_on": "2021-08-01",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "05998415": {
    "profile": {
      "company_name": "WASTE MANAGEMENT & CONSULTING LIMITED",
      "company_number": "05998415",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2006-11-14",
      "registered_office_address": {
        "address_line_1": "14 Cottons Gardens",
        "locality": "London",
        "postal_code": "E2 8DN",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "WEILAND, Jens",
        "officer_role": "director",
        "appointed_on": "2008-05-16",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "MUELLER, Katja",
        "officer_role": "secretary",
        "appointed_on": "2012-03-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "DAVIES, Owen Gareth",
        "officer_role": "director",
        "appointed_on": "2019-10-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "SC589172": {
    "profile": {
      "company_name": "RECYCLING SCOTLAND LIMITED",
      "company_number": "SC589172",
      "company_status": "dissolved",
      "type": "ltd",
      "date_of_creation": "2018-02-19",
      "registered_office_address": {
        "address_line_1": "Summit House",
        "address_line_2": "4-5 Mitchell Street",
        "locality": "Edinburgh",
        "postal_code": "EH6 7BD",
        "country": "Scotland"
      },
      "date_of_cessation": "2019-07-23"
    },
    "officers": [
      {
        "name": "THOMAS, Seve",
        "officer_role": "director",
        "appointed_on": "2018-02-19",
        "nationality": "British",
        "occupation": "Company Director",
        "resigned_on": "2019-07-23"
      }
    ]
  },
  "SC459941": {
    "profile": {
      "company_name": "RANK RECYCLING SCOTLAND LIMITED",
      "company_number": "SC459941",
      "company_status": "dissolved",
      "type": "ltd",
      "date_of_creation": "2013-09-24",
      "registered_office_address": {
        "address_line_1": "Menteith House",
        "address_line_2": "29 Park Circus",
        "locality": "Glasgow",
        "postal_code": "G3 6AP",
        "country": "Scotland"
      },
      "date_of_cessation": "2025-03-10"
    },
    "officers": [
      {
        "name": "MROCZKA, Jan",
        "officer_role": "director",
        "appointed_on": "2013-09-24",
        "nationality": "British",
        "occupation": "Company Director",
        "resigned_on": "2025-03-10"
      }
    ]
  },
  "07310060": {
    "profile": {
      "company_name": "A.B. GROUP PACKAGING UK LIMITED",
      "company_number": "07310060",
      "company_status": "administration",
      "type": "ltd",
      "date_of_creation": "2010-07-13",
      "registered_office_address": {
        "address_line_1": "12 Castle Street",
        "locality": "Reading",
        "postal_code": "RG1 7SB",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BRIGGS, Martin James",
        "officer_role": "director",
        "appointed_on": "2010-07-13",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "HALL, Samantha Louise",
        "officer_role": "secretary",
        "appointed_on": "2013-02-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "WALKER, Timothy George",
        "officer_role": "director",
        "appointed_on": "2016-09-15",
        "nationality": "British",
        "occupation": "Company Director"
      }
    ]
  },
  "NI034862": {
    "profile": {
      "company_name": "WASTE MANAGEMENT (NORTHERN IRELAND) LIMITED",
      "company_number": "NI034862",
      "company_status": "dissolved",
      "type": "ltd",
      "date_of_creation": "1998-01-15",
      "registered_office_address": {
        "address_line_1": "12 Wellington Place",
        "locality": "Belfast",
        "postal_code": "BT1 6GE",
        "country": "Northern Ireland"
      },
      "date_of_cessation": "2020-12-08"
    },
    "officers": [
      {
        "name": "BELL, James Patrick",
        "officer_role": "director",
        "appointed_on": "1998-01-15",
        "nationality": "British",
        "occupation": "Company Director",
        "resigned_on": "2020-12-08"
      },
      {
        "name": "QUINN, Mairead",
        "officer_role": "secretary",
        "appointed_on": "2005-06-01",
        "nationality": "British",
        "occupation": "Company Secretary",
        "resigned_on": "2020-12-08"
      }
    ]
  },

  // ============================================
  // CERTIFICATE OF COMPLIANCE ORG MOCK DATA
  // ============================================

  // 1. Greenfield Packaging Solutions Ltd — GREEN match (Tom Fletcher, Director)
  "09283746": {
    "profile": {
      "company_name": "GREENFIELD PACKAGING SOLUTIONS LIMITED",
      "company_number": "09283746",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2014-06-18",
      "registered_office_address": {
        "address_line_1": "Unit 4 Greenfield Business Park",
        "address_line_2": "Whitchurch Road",
        "locality": "Chester",
        "postal_code": "CH3 5QL",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "FLETCHER, Tom",
        "officer_role": "director",
        "appointed_on": "2014-06-18",
        "nationality": "British",
        "occupation": "Company Director"
      },
      {
        "name": "GREENWOOD, Patricia Anne",
        "officer_role": "director",
        "appointed_on": "2016-03-01",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "HALL, Stephen James",
        "officer_role": "director",
        "appointed_on": "2019-09-12",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "BARLOW, Christine",
        "officer_role": "secretary",
        "appointed_on": "2014-06-18",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 2. Riverside Bottling Company — AMBER (Claire Barton signed as Company Secretary, but is a Director on CH)
  "07564823": {
    "profile": {
      "company_name": "RIVERSIDE BOTTLING COMPANY LIMITED",
      "company_number": "07564823",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2011-02-07",
      "registered_office_address": {
        "address_line_1": "Riverside Industrial Estate",
        "address_line_2": "Mill Lane",
        "locality": "Tewkesbury",
        "postal_code": "GL20 8ND",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BARTON, Claire",
        "officer_role": "director",
        "appointed_on": "2011-02-07",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "POWELL, Richard Graham",
        "officer_role": "director",
        "appointed_on": "2013-05-14",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "NORRIS, Angela",
        "officer_role": "director",
        "appointed_on": "2018-08-20",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "MORRISON, Keith David",
        "officer_role": "secretary",
        "appointed_on": "2015-01-06",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 3. Highland Foods & Beverages Ltd — GREEN match (Andrew McKenzie, Director)
  "06389201": {
    "profile": {
      "company_name": "HIGHLAND FOODS & BEVERAGES LIMITED",
      "company_number": "06389201",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2007-09-03",
      "registered_office_address": {
        "address_line_1": "14 Inverness Retail Park",
        "address_line_2": "Millburn Road",
        "locality": "Inverness",
        "postal_code": "IV2 3TR",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "MCKENZIE, Andrew",
        "officer_role": "director",
        "appointed_on": "2007-09-03",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "FRASER, Catriona Margaret",
        "officer_role": "director",
        "appointed_on": "2010-04-19",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "CAMPBELL, Douglas Alistair",
        "officer_role": "director",
        "appointed_on": "2015-11-02",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "GRANT, Fiona",
        "officer_role": "secretary",
        "appointed_on": "2009-07-14",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 4. Premier Packaging Compliance — GREEN match (James Thornton, Director)
  "05172839": {
    "profile": {
      "company_name": "PREMIER PACKAGING COMPLIANCE LIMITED",
      "company_number": "05172839",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2004-07-21",
      "registered_office_address": {
        "address_line_1": "Premier House",
        "address_line_2": "12 Barnfield Crescent",
        "locality": "Exeter",
        "postal_code": "EX1 1QT",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "THORNTON, James",
        "officer_role": "director",
        "appointed_on": "2004-07-21",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "BRADLEY, Susan Elizabeth",
        "officer_role": "director",
        "appointed_on": "2008-02-12",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "HEWITT, Martin Paul",
        "officer_role": "director",
        "appointed_on": "2016-06-30",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "THORNTON, Jane",
        "officer_role": "secretary",
        "appointed_on": "2004-07-21",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 5. Coastal Brewing Company Ltd — GREEN match (Mark Stevens, Director)
  "08456123": {
    "profile": {
      "company_name": "COASTAL BREWING COMPANY LIMITED",
      "company_number": "08456123",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2013-04-16",
      "registered_office_address": {
        "address_line_1": "Brewery Yard",
        "address_line_2": "Harbour Road",
        "locality": "Falmouth",
        "postal_code": "TR11 2LZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "STEVENS, Mark",
        "officer_role": "director",
        "appointed_on": "2013-04-16",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "PEARCE, Helen Louise",
        "officer_role": "director",
        "appointed_on": "2015-08-03",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "ROGERS, Daniel John",
        "officer_role": "director",
        "appointed_on": "2018-01-22",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "TREVITHICK, Sarah",
        "officer_role": "secretary",
        "appointed_on": "2013-04-16",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 6. Northern Paper Mills Ltd — GREEN match (Lisa Chen, Director)
  "07890123": {
    "profile": {
      "company_name": "NORTHERN PAPER MILLS LIMITED",
      "company_number": "07890123",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2011-11-28",
      "registered_office_address": {
        "address_line_1": "Mill Lane Industrial Estate",
        "address_line_2": "Sowerby Bridge",
        "locality": "Halifax",
        "postal_code": "HX6 3DL",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "CHEN, Lisa",
        "officer_role": "director",
        "appointed_on": "2011-11-28",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "ATKINSON, Robert William",
        "officer_role": "director",
        "appointed_on": "2014-03-10",
        "nationality": "British",
        "occupation": "Production Director"
      },
      {
        "name": "THORNLEY, Margaret",
        "officer_role": "director",
        "appointed_on": "2017-07-05",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "HADFIELD, Gary",
        "officer_role": "secretary",
        "appointed_on": "2013-02-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 7. Midlands Container Group — AMBER (Robert Patel signed as Company Secretary, but is a Director on CH)
  "06234567": {
    "profile": {
      "company_name": "MIDLANDS CONTAINER GROUP LIMITED",
      "company_number": "06234567",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2007-03-14",
      "registered_office_address": {
        "address_line_1": "Kingfisher Business Park",
        "address_line_2": "Arthur Street",
        "locality": "Birmingham",
        "postal_code": "B70 0DS",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "PATEL, Robert",
        "officer_role": "director",
        "appointed_on": "2007-03-14",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "WOOD, Karen Louise",
        "officer_role": "director",
        "appointed_on": "2010-09-08",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "HUSSAIN, Tariq",
        "officer_role": "director",
        "appointed_on": "2014-05-19",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "PERKINS, Joanne",
        "officer_role": "secretary",
        "appointed_on": "2009-01-12",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 8. Welsh Glassworks International — GREEN match (Gareth Hughes, Director)
  "05678901": {
    "profile": {
      "company_name": "WELSH GLASSWORKS INTERNATIONAL LIMITED",
      "company_number": "05678901",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2005-08-22",
      "registered_office_address": {
        "address_line_1": "Glassworks Industrial Park",
        "address_line_2": "Neath Road",
        "locality": "Swansea",
        "postal_code": "SA1 8NB",
        "country": "Wales"
      }
    },
    "officers": [
      {
        "name": "HUGHES, Gareth",
        "officer_role": "director",
        "appointed_on": "2005-08-22",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "JONES, Rhiannon Mair",
        "officer_role": "director",
        "appointed_on": "2009-02-14",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "THOMAS, Iwan Geraint",
        "officer_role": "director",
        "appointed_on": "2013-06-30",
        "nationality": "British",
        "occupation": "Production Director"
      },
      {
        "name": "MORGAN, Catrin",
        "officer_role": "secretary",
        "appointed_on": "2007-11-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 9. Summit Drinks Distribution Ltd — GREEN match (Daniel Wright, Director)
  "09012345": {
    "profile": {
      "company_name": "SUMMIT DRINKS DISTRIBUTION LIMITED",
      "company_number": "09012345",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2014-01-06",
      "registered_office_address": {
        "address_line_1": "Summit House",
        "address_line_2": "Peregrine Road",
        "locality": "Chesterfield",
        "postal_code": "S41 9RG",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "WRIGHT, Daniel",
        "officer_role": "director",
        "appointed_on": "2014-01-06",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "CLARKSON, Beverley Anne",
        "officer_role": "director",
        "appointed_on": "2016-04-18",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "OGDEN, Peter James",
        "officer_role": "director",
        "appointed_on": "2019-10-07",
        "nationality": "British",
        "occupation": "Logistics Director"
      },
      {
        "name": "WRIGHT, Sophie",
        "officer_role": "secretary",
        "appointed_on": "2014-01-06",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 10. Central Packaging Alliance — GREEN match (Victoria Dunn, Chief Executive — CH role: chief-executive-officer)
  "04234567": {
    "profile": {
      "company_name": "CENTRAL PACKAGING ALLIANCE LIMITED",
      "company_number": "04234567",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2001-05-30",
      "registered_office_address": {
        "address_line_1": "Central House",
        "address_line_2": "50 Cheapside",
        "locality": "London",
        "postal_code": "EC2V 6AR",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "DUNN, Victoria",
        "officer_role": "chief-executive-officer",
        "appointed_on": "2001-05-30",
        "nationality": "British",
        "occupation": "Chief Executive Officer"
      },
      {
        "name": "DAVIDSON, Michael Andrew",
        "officer_role": "director",
        "appointed_on": "2005-08-01",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "SHERWOOD, Catherine",
        "officer_role": "director",
        "appointed_on": "2011-03-14",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "COOPER, Nigel",
        "officer_role": "secretary",
        "appointed_on": "2003-07-21",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 11. South West Metals Recycling Ltd — GREEN match (Ian Blackwood, Director)
  "07456789": {
    "profile": {
      "company_name": "SOUTH WEST METALS RECYCLING LIMITED",
      "company_number": "07456789",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2010-10-04",
      "registered_office_address": {
        "address_line_1": "Metals House",
        "address_line_2": "Portbury Dock",
        "locality": "Bristol",
        "postal_code": "BS20 7XJ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BLACKWOOD, Ian",
        "officer_role": "director",
        "appointed_on": "2010-10-04",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "KEMP, Alison Ruth",
        "officer_role": "director",
        "appointed_on": "2013-06-17",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "MARSHALL, Craig Douglas",
        "officer_role": "director",
        "appointed_on": "2017-02-28",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "PRICE, Helen",
        "officer_role": "secretary",
        "appointed_on": "2010-10-04",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 12. Anglia Food Packaging Group — GREEN match (Deborah Watts, Company Secretary — CH role: secretary)
  "08567890": {
    "profile": {
      "company_name": "ANGLIA FOOD PACKAGING GROUP LIMITED",
      "company_number": "08567890",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2013-08-12",
      "registered_office_address": {
        "address_line_1": "Anglia Business Centre",
        "address_line_2": "Newmarket Road",
        "locality": "Norwich",
        "postal_code": "NR4 6AP",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "WATTS, Deborah",
        "officer_role": "secretary",
        "appointed_on": "2013-08-12",
        "nationality": "British",
        "occupation": "Company Secretary"
      },
      {
        "name": "WARD, Timothy George",
        "officer_role": "director",
        "appointed_on": "2013-08-12",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "COLE, Joanna",
        "officer_role": "director",
        "appointed_on": "2015-11-09",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "BINGHAM, Scott",
        "officer_role": "director",
        "appointed_on": "2019-04-01",
        "nationality": "British",
        "occupation": "Operations Director"
      }
    ]
  },

  // 13. Sterling Packaging Group Ltd — GREEN match (Margaret Ellis, Director)
  "05823491": {
    "profile": {
      "company_name": "STERLING PACKAGING GROUP LIMITED",
      "company_number": "05823491",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2006-03-08",
      "registered_office_address": {
        "address_line_1": "Sterling House",
        "address_line_2": "Orton Southgate",
        "locality": "Peterborough",
        "postal_code": "PE2 6GZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ELLIS, Margaret",
        "officer_role": "director",
        "appointed_on": "2006-03-08",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "FARROW, Anthony Michael",
        "officer_role": "director",
        "appointed_on": "2009-07-22",
        "nationality": "British",
        "occupation": "Sales Director"
      },
      {
        "name": "SINGH, Parminder",
        "officer_role": "director",
        "appointed_on": "2014-01-15",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "CROSS, Elaine",
        "officer_role": "secretary",
        "appointed_on": "2006-03-08",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 14. Beacon Consumer Products Ltd — GREEN match (David Hargreaves, Director)
  "07291834": {
    "profile": {
      "company_name": "BEACON CONSUMER PRODUCTS LIMITED",
      "company_number": "07291834",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2010-06-29",
      "registered_office_address": {
        "address_line_1": "Beacon Business Park",
        "address_line_2": "Stafford Road",
        "locality": "Wolverhampton",
        "postal_code": "WV10 7EL",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "HARGREAVES, David",
        "officer_role": "director",
        "appointed_on": "2010-06-29",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "LAWSON, Kate",
        "officer_role": "director",
        "appointed_on": "2013-09-16",
        "nationality": "British",
        "occupation": "Marketing Director"
      },
      {
        "name": "IBRAHIM, Zaid",
        "officer_role": "director",
        "appointed_on": "2018-03-05",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "HARGREAVES, Louise",
        "officer_role": "secretary",
        "appointed_on": "2010-06-29",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 15. Harrowgate Drinks Company — RED (name mismatch — Sarah Whitfield not present, all officers use different names)
  "08134672": {
    "profile": {
      "company_name": "HARROWGATE DRINKS COMPANY LIMITED",
      "company_number": "08134672",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2012-07-17",
      "registered_office_address": {
        "address_line_1": "Harrowgate Park",
        "address_line_2": "Knaresborough Road",
        "locality": "Harrogate",
        "postal_code": "HG2 7NG",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "ALDERTON, Gregory Paul",
        "officer_role": "director",
        "appointed_on": "2012-07-17",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "BROOKES, Nicola Jane",
        "officer_role": "director",
        "appointed_on": "2014-11-03",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "PENNINGTON, Oliver",
        "officer_role": "director",
        "appointed_on": "2018-05-21",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "MCALLISTER, Fiona",
        "officer_role": "secretary",
        "appointed_on": "2013-04-08",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 16. Yorkshire Dairy Cooperative — GREEN match (Colin Bramley, Director)
  "06482915": {
    "profile": {
      "company_name": "YORKSHIRE DAIRY COOPERATIVE LIMITED",
      "company_number": "06482915",
      "company_status": "active",
      "type": "private-limited-guarant-nsc",
      "date_of_creation": "2008-01-24",
      "registered_office_address": {
        "address_line_1": "Dairy House",
        "address_line_2": "Wharfedale Road",
        "locality": "Wetherby",
        "postal_code": "LS22 7DN",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BRAMLEY, Colin",
        "officer_role": "director",
        "appointed_on": "2008-01-24",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "EARNSHAW, Patricia",
        "officer_role": "director",
        "appointed_on": "2011-06-13",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "SHAW, Bernard",
        "officer_role": "director",
        "appointed_on": "2015-09-07",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "LOCKWOOD, Diane",
        "officer_role": "secretary",
        "appointed_on": "2010-03-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 17. Mersey Compliance Solutions — RED (no match — Angela Frost not present, all officers use different names)
  "04917263": {
    "profile": {
      "company_name": "MERSEY COMPLIANCE SOLUTIONS LIMITED",
      "company_number": "04917263",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2003-10-09",
      "registered_office_address": {
        "address_line_1": "Exchange Flags",
        "address_line_2": "4 Water Street",
        "locality": "Liverpool",
        "postal_code": "L2 8UL",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "CUNNINGHAM, Barry",
        "officer_role": "chief-executive-officer",
        "appointed_on": "2003-10-09",
        "nationality": "British",
        "occupation": "Chief Executive Officer"
      },
      {
        "name": "DOHERTY, Siobhan",
        "officer_role": "director",
        "appointed_on": "2007-04-22",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "NOLAN, Stephen",
        "officer_role": "director",
        "appointed_on": "2012-08-15",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "QUIRKE, Orla",
        "officer_role": "secretary",
        "appointed_on": "2005-02-28",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 18. Cambridge Biotech Packaging Ltd — GREEN match (Dr Rachel Okonkwo, Director — CH name: "OKONKWO, Rachel")
  "09374128": {
    "profile": {
      "company_name": "CAMBRIDGE BIOTECH PACKAGING LIMITED",
      "company_number": "09374128",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2015-02-11",
      "registered_office_address": {
        "address_line_1": "Biotech House",
        "address_line_2": "Cowley Road",
        "locality": "Cambridge",
        "postal_code": "CB4 0WS",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "OKONKWO, Rachel",
        "officer_role": "director",
        "appointed_on": "2015-02-11",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "KAPOOR, Priya",
        "officer_role": "director",
        "appointed_on": "2017-06-05",
        "nationality": "British",
        "occupation": "Science Director"
      },
      {
        "name": "WHITTLE, James",
        "officer_role": "director",
        "appointed_on": "2019-11-18",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "HENDERSON, Claire",
        "officer_role": "secretary",
        "appointed_on": "2015-02-11",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 19. Bristol Channel Foods PLC — GREEN match (Timothy Marsh, Director)
  "07653214": {
    "profile": {
      "company_name": "BRISTOL CHANNEL FOODS PLC",
      "company_number": "07653214",
      "company_status": "active",
      "type": "plc",
      "date_of_creation": "2011-05-03",
      "registered_office_address": {
        "address_line_1": "Channel House",
        "address_line_2": "Avonmouth Way",
        "locality": "Bristol",
        "postal_code": "BS11 8DD",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "MARSH, Timothy",
        "officer_role": "director",
        "appointed_on": "2011-05-03",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "FELLOWES, Annette",
        "officer_role": "director",
        "appointed_on": "2014-02-24",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "DRAPER, Christopher John",
        "officer_role": "director",
        "appointed_on": "2016-10-11",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "ASHWORTH, Helen",
        "officer_role": "director",
        "appointed_on": "2020-07-01",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "SIMMONS, Tracey",
        "officer_role": "secretary",
        "appointed_on": "2011-05-03",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 20. Severn Valley Packaging Collective — GREEN match (Jonathan Reeves, Director)
  "05291847": {
    "profile": {
      "company_name": "SEVERN VALLEY PACKAGING COLLECTIVE LIMITED",
      "company_number": "05291847",
      "company_status": "active",
      "type": "private-limited-guarant-nsc",
      "date_of_creation": "2005-01-17",
      "registered_office_address": {
        "address_line_1": "Severn House",
        "address_line_2": "Foregate Street",
        "locality": "Worcester",
        "postal_code": "WR1 1EE",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "REEVES, Jonathan",
        "officer_role": "director",
        "appointed_on": "2005-01-17",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "SIDWELL, Andrea",
        "officer_role": "director",
        "appointed_on": "2008-08-19",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "PROCTOR, Neil Graham",
        "officer_role": "director",
        "appointed_on": "2012-04-30",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "REEVES, Carol",
        "officer_role": "secretary",
        "appointed_on": "2007-03-12",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 21. Thames Valley Packaging Cooperative — no signer (profile/officers for future use)
  "04567890": {
    "profile": {
      "company_name": "THAMES VALLEY PACKAGING COOPERATIVE LIMITED",
      "company_number": "04567890",
      "company_status": "active",
      "type": "private-limited-guarant-nsc",
      "date_of_creation": "2002-09-05",
      "registered_office_address": {
        "address_line_1": "Thames House",
        "address_line_2": "Richfield Avenue",
        "locality": "Reading",
        "postal_code": "RG1 8EQ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "LAMBERT, Geoffrey",
        "officer_role": "director",
        "appointed_on": "2002-09-05",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "PAYNE, Rachel Susan",
        "officer_role": "director",
        "appointed_on": "2006-05-11",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "HUNT, Michael David",
        "officer_role": "director",
        "appointed_on": "2011-10-24",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "LONG, Caroline",
        "officer_role": "secretary",
        "appointed_on": "2004-01-09",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 22. Pennine Industrial Supplies Ltd — no signer
  "08345612": {
    "profile": {
      "company_name": "PENNINE INDUSTRIAL SUPPLIES LIMITED",
      "company_number": "08345612",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2013-01-21",
      "registered_office_address": {
        "address_line_1": "Pennine Industrial Park",
        "address_line_2": "Bradford Road",
        "locality": "Keighley",
        "postal_code": "BD21 3AZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "BOOTH, Graham Arthur",
        "officer_role": "director",
        "appointed_on": "2013-01-21",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "FIRTH, Amanda",
        "officer_role": "director",
        "appointed_on": "2015-06-08",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "EASTWOOD, Peter",
        "officer_role": "director",
        "appointed_on": "2018-11-14",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "BOOTH, Susan",
        "officer_role": "secretary",
        "appointed_on": "2013-01-21",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 23. Eastern Counties Timber Products — no signer
  "07123456": {
    "profile": {
      "company_name": "EASTERN COUNTIES TIMBER PRODUCTS LIMITED",
      "company_number": "07123456",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2010-03-15",
      "registered_office_address": {
        "address_line_1": "Timber Yard",
        "address_line_2": "Yarmouth Road",
        "locality": "Norwich",
        "postal_code": "NR7 0JA",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "NICHOLSON, Alan",
        "officer_role": "director",
        "appointed_on": "2010-03-15",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "SAUNDERS, Diane",
        "officer_role": "director",
        "appointed_on": "2012-09-02",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "TOVEY, Christopher",
        "officer_role": "director",
        "appointed_on": "2016-04-18",
        "nationality": "British",
        "occupation": "Production Director"
      },
      {
        "name": "NICHOLSON, Wendy",
        "officer_role": "secretary",
        "appointed_on": "2010-03-15",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 24. North Coast Packaging Ltd — no signer
  "08192837": {
    "profile": {
      "company_name": "NORTH COAST PACKAGING LIMITED",
      "company_number": "08192837",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2012-10-08",
      "registered_office_address": {
        "address_line_1": "Coastal Business Park",
        "address_line_2": "Shore Road",
        "locality": "Whitley Bay",
        "postal_code": "NE26 3NJ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "MCNEIL, Alastair",
        "officer_role": "director",
        "appointed_on": "2012-10-08",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "BELL, Josephine",
        "officer_role": "director",
        "appointed_on": "2015-03-25",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "ROBSON, Steven Paul",
        "officer_role": "director",
        "appointed_on": "2019-08-12",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "TAYLOR, Kathryn",
        "officer_role": "secretary",
        "appointed_on": "2013-02-01",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 25. Lakeside Consumer Goods PLC — no signer
  "06789012": {
    "profile": {
      "company_name": "LAKESIDE CONSUMER GOODS PLC",
      "company_number": "06789012",
      "company_status": "active",
      "type": "plc",
      "date_of_creation": "2008-06-16",
      "registered_office_address": {
        "address_line_1": "Lakeside Tower",
        "address_line_2": "Windermere Road",
        "locality": "Kendal",
        "postal_code": "LA9 4DZ",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "GARSIDE, Jonathan",
        "officer_role": "director",
        "appointed_on": "2008-06-16",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "WHITEHEAD, Julia Clare",
        "officer_role": "director",
        "appointed_on": "2011-01-10",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "HARTLEY, Graham",
        "officer_role": "director",
        "appointed_on": "2014-07-22",
        "nationality": "British",
        "occupation": "Commercial Director"
      },
      {
        "name": "NELSON, Rosemary",
        "officer_role": "director",
        "appointed_on": "2018-11-05",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "FORSYTH, Malcolm",
        "officer_role": "secretary",
        "appointed_on": "2009-04-14",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 26. Caledonian Compliance Services — no signer
  "05901234": {
    "profile": {
      "company_name": "CALEDONIAN COMPLIANCE SERVICES LIMITED",
      "company_number": "05901234",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2006-08-29",
      "registered_office_address": {
        "address_line_1": "Caledonian House",
        "address_line_2": "11 Union Street",
        "locality": "Glasgow",
        "postal_code": "G1 3RB",
        "country": "Scotland"
      }
    },
    "officers": [
      {
        "name": "MCDONALD, Angus",
        "officer_role": "director",
        "appointed_on": "2006-08-29",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "GILLIES, Morag",
        "officer_role": "director",
        "appointed_on": "2009-12-07",
        "nationality": "British",
        "occupation": "Compliance Director"
      },
      {
        "name": "KENNEDY, Sean Patrick",
        "officer_role": "director",
        "appointed_on": "2015-03-18",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "MACLEOD, Ishbel",
        "officer_role": "secretary",
        "appointed_on": "2008-02-04",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  },

  // 27. Devon Craft Spirits Ltd — no signer
  "09345678": {
    "profile": {
      "company_name": "DEVON CRAFT SPIRITS LIMITED",
      "company_number": "09345678",
      "company_status": "active",
      "type": "ltd",
      "date_of_creation": "2015-04-20",
      "registered_office_address": {
        "address_line_1": "Dartmoor Distillery",
        "address_line_2": "Station Road",
        "locality": "Okehampton",
        "postal_code": "EX20 1JB",
        "country": "England"
      }
    },
    "officers": [
      {
        "name": "WESTON, Oliver",
        "officer_role": "director",
        "appointed_on": "2015-04-20",
        "nationality": "British",
        "occupation": "Managing Director"
      },
      {
        "name": "TUCKER, Emma",
        "officer_role": "director",
        "appointed_on": "2017-09-11",
        "nationality": "British",
        "occupation": "Finance Director"
      },
      {
        "name": "PASSMORE, Jack",
        "officer_role": "director",
        "appointed_on": "2020-02-03",
        "nationality": "British",
        "occupation": "Operations Director"
      },
      {
        "name": "WESTON, Charlotte",
        "officer_role": "secretary",
        "appointed_on": "2015-04-20",
        "nationality": "British",
        "occupation": "Company Secretary"
      }
    ]
  }
}

/**
 * Get mock company profile data by company number.
 *
 * @param {string} companyNumber - 8-character company number
 * @returns {object|null} Raw profile object or null if not found
 */
// The central file from the live API comes first; mockCompanies fills the gaps.
const central = require('../companies-house.json').companies
const lookUp = number => (central[number] && !central[number].notFound ? central[number] : mockCompanies[number])

function getMockCompanyProfile (companyNumber) {
  const company = lookUp(companyNumber)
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
  const company = lookUp(companyNumber)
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
