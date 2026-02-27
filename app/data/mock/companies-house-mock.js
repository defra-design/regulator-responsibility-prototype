// ============================================
// COMPANIES HOUSE MOCK DATA
// ============================================
//
// Provides realistic mock responses for Companies House API calls.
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
  '10234567': {
    profile: {
      company_name: 'ACME RECYCLING LTD',
      company_number: '10234567',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '2015-03-12',
      registered_office_address: {
        address_line_1: '52 Acme Recycling Street',
        locality: 'London',
        postal_code: 'SW1A 1AA',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'KING, Graham',
        officer_role: 'director',
        appointed_on: '2015-03-12',
        nationality: 'British',
        occupation: 'Company Director'
      },
      {
        name: 'EDWARDS, Rachel',
        officer_role: 'secretary',
        appointed_on: '2018-06-01',
        nationality: 'British',
        occupation: 'Company Secretary'
      },
      {
        name: 'WILLIAMS, Peter',
        officer_role: 'director',
        appointed_on: '2016-01-15',
        resigned_on: '2020-09-30',
        nationality: 'British',
        occupation: 'Finance Director'
      }
    ]
  },

  '20345678': {
    profile: {
      company_name: 'CLEANSTREAM COMPLIANCE LTD',
      company_number: '20345678',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '2018-07-22',
      registered_office_address: {
        address_line_1: '14 Compliance Way',
        address_line_2: 'Canary Wharf',
        locality: 'London',
        postal_code: 'E14 5AB',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'MARTIN, Neil',
        officer_role: 'director',
        appointed_on: '2018-07-22',
        nationality: 'British',
        occupation: 'Compliance Director'
      },
      {
        name: 'HARRIS, Faisal',
        officer_role: 'secretary',
        appointed_on: '2019-02-10',
        nationality: 'British',
        occupation: 'Environmental Officer'
      }
    ]
  },

  '30456789': {
    profile: {
      company_name: 'BIG CORP MANUFACTURING LTD',
      company_number: '30456789',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '2008-11-03',
      registered_office_address: {
        address_line_1: '100 Industrial Estate',
        address_line_2: 'Trafford Park',
        locality: 'Manchester',
        postal_code: 'M17 1HH',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'KING, David',
        officer_role: 'director',
        appointed_on: '2008-11-03',
        nationality: 'British',
        occupation: 'Managing Director'
      },
      {
        name: 'MITCHELL, Daniel',
        officer_role: 'director',
        appointed_on: '2012-04-18',
        nationality: 'British',
        occupation: 'Chief Executive'
      },
      {
        name: 'ANDERSON, Grace',
        officer_role: 'secretary',
        appointed_on: '2015-09-01',
        nationality: 'British',
        occupation: 'Sustainability Lead'
      }
    ]
  },

  '40567890': {
    profile: {
      company_name: 'SMITH & SONS LTD',
      company_number: '40567890',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '1995-06-14',
      registered_office_address: {
        address_line_1: '7 High Street',
        locality: 'Birmingham',
        postal_code: 'B1 2JR',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'KING, Brian',
        officer_role: 'director',
        appointed_on: '1995-06-14',
        nationality: 'British',
        occupation: 'Director'
      },
      {
        name: 'HARRIS, Nathan',
        officer_role: 'director',
        appointed_on: '2005-03-20',
        nationality: 'British',
        occupation: 'Managing Director'
      },
      {
        name: 'KHAN, Charlotte',
        officer_role: 'secretary',
        appointed_on: '2010-08-12',
        nationality: 'British',
        occupation: 'Company Secretary'
      }
    ]
  },

  '50678901': {
    profile: {
      company_name: 'MEGA INDUSTRIES PLC',
      company_number: '50678901',
      company_status: 'active',
      type: 'plc',
      date_of_creation: '2001-02-28',
      registered_office_address: {
        address_line_1: '250 Corporation Road',
        locality: 'Leeds',
        postal_code: 'LS1 4AP',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'DAVIS, Sarah',
        officer_role: 'director',
        appointed_on: '2001-02-28',
        nationality: 'British',
        occupation: 'Operations Director'
      },
      {
        name: 'PALMER, Samuel',
        officer_role: 'secretary',
        appointed_on: '2014-11-05',
        nationality: 'British',
        occupation: 'Company Secretary'
      },
      {
        name: 'OWEN, Faisal',
        officer_role: 'director',
        appointed_on: '2010-06-17',
        nationality: 'British',
        occupation: 'Environmental Officer'
      }
    ]
  },

  '60789012': {
    profile: {
      company_name: 'LOCAL COFFEE SHOP LTD',
      company_number: '60789012',
      company_status: 'active',
      type: 'ltd',
      date_of_creation: '2020-01-10',
      registered_office_address: {
        address_line_1: '3 Market Square',
        locality: 'Bristol',
        postal_code: 'BS1 3DG',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'RODRIGUEZ, Hannah',
        officer_role: 'director',
        appointed_on: '2020-01-10',
        nationality: 'British',
        occupation: 'Operations Manager'
      },
      {
        name: 'HARRIS, Olivia',
        officer_role: 'secretary',
        appointed_on: '2020-01-10',
        nationality: 'British',
        occupation: 'Company Secretary'
      }
    ]
  },

  '99999990': {
    profile: {
      company_name: 'DEFUNCT PACKAGING CO LTD',
      company_number: '99999990',
      company_status: 'dissolved',
      type: 'ltd',
      date_of_creation: '2010-05-20',
      date_of_cessation: '2023-11-15',
      registered_office_address: {
        address_line_1: '1 Old Factory Lane',
        locality: 'Sheffield',
        postal_code: 'S1 2AB',
        country: 'England'
      }
    },
    officers: [
      {
        name: 'JONES, Michael',
        officer_role: 'director',
        appointed_on: '2010-05-20',
        resigned_on: '2023-11-15',
        nationality: 'British',
        occupation: 'Director'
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
