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
  }
}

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
