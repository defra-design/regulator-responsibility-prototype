// ============================================
// COC-UTILS TEST SUITE
// ============================================

const {
  getObligationStatus,
  isAutoAcceptCandidate,
  getMaterialBreakdown
} = require('../../app/lib/coc-utils')

// ============================================
// getObligationStatus
// ============================================

describe('getObligationStatus', () => {
  test('returns "met" when all materials have acquiredTonnes >= obligationTonnes', () => {
    const materials = {
      paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 110 },
      glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 250 }
    }
    expect(getObligationStatus(materials)).toBe('met')
  })

  test('returns "met" when acquiredTonnes exactly equals obligationTonnes', () => {
    const materials = {
      paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 100 }
    }
    expect(getObligationStatus(materials)).toBe('met')
  })

  test('returns "not-met" when all materials have acquiredTonnes < obligationTonnes', () => {
    const materials = {
      paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 50 },
      glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 100 }
    }
    expect(getObligationStatus(materials)).toBe('not-met')
  })

  test('returns "not-met" when some materials are met and some are not', () => {
    const materials = {
      paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 110 },
      glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 100 }
    }
    expect(getObligationStatus(materials)).toBe('not-met')
  })

  test('returns "not-met" for empty materials object', () => {
    expect(getObligationStatus({})).toBe('not-met')
  })

  test('returns "not-met" for undefined materials', () => {
    expect(getObligationStatus(undefined)).toBe('not-met')
  })
})

// ============================================
// isAutoAcceptCandidate
// ============================================

describe('isAutoAcceptCandidate', () => {
  const allMetMaterials = {
    paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 110 },
    glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 250 }
  }

  const partialMaterials = {
    paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 110 },
    glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 100 }
  }

  test('returns true when obligation met, reviewStatus Pending, submissionStatus Submitted', () => {
    const cert = {
      materials: allMetMaterials,
      reviewStatus: 'Pending',
      submissionStatus: 'Submitted'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(true)
  })

  test('returns false when already reviewed (Accepted)', () => {
    const cert = {
      materials: allMetMaterials,
      reviewStatus: 'Accepted',
      submissionStatus: 'Submitted'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(false)
  })

  test('returns false for late submissions even when met', () => {
    const cert = {
      materials: allMetMaterials,
      reviewStatus: 'Pending',
      submissionStatus: 'Late'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(false)
  })

  test('returns false when obligation only partial', () => {
    const cert = {
      materials: partialMaterials,
      reviewStatus: 'Pending',
      submissionStatus: 'Submitted'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(false)
  })

  test('returns false when reviewStatus is Queried', () => {
    const cert = {
      materials: allMetMaterials,
      reviewStatus: 'Queried',
      submissionStatus: 'Submitted'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(false)
  })

  test('returns false when submissionStatus is Not submitted', () => {
    const cert = {
      materials: allMetMaterials,
      reviewStatus: 'Pending',
      submissionStatus: 'Not submitted'
    }
    expect(isAutoAcceptCandidate(cert)).toBe(false)
  })
})

// ============================================
// getMaterialBreakdown
// ============================================

describe('getMaterialBreakdown', () => {
  const materials = {
    glass: { material: 'Glass', obligationTonnes: 200, acquiredTonnes: 150 },
    paper: { material: 'Paper / Card', obligationTonnes: 100, acquiredTonnes: 110 },
    aluminium: { material: 'Aluminium', obligationTonnes: 50, acquiredTonnes: 50 }
  }

  test('returns every standard material in a fixed order', () => {
    const result = getMaterialBreakdown(materials)
    expect(result.map(m => m.materialKey)).toEqual(['aluminium', 'glass', 'paper', 'plastic', 'steel', 'wood'])
  })

  test('includes all required fields', () => {
    const result = getMaterialBreakdown(materials)
    const first = result[0]
    expect(first).toHaveProperty('materialKey')
    expect(first).toHaveProperty('materialLabel')
    expect(first).toHaveProperty('obligationTonnes')
    expect(first).toHaveProperty('acquiredTonnes')
    expect(first).toHaveProperty('status')
    expect(first).toHaveProperty('shortfall')
    expect(first).toHaveProperty('surplus')
  })

  test('calculates surplus when met (acquiredTonnes >= obligationTonnes)', () => {
    const result = getMaterialBreakdown(materials)
    const paper = result.find(m => m.materialKey === 'paper')
    expect(paper.status).toBe('met')
    expect(paper.surplus).toBe(10)
    expect(paper.shortfall).toBe(0)
  })

  test('calculates shortfall when not met (acquiredTonnes < obligationTonnes)', () => {
    const result = getMaterialBreakdown(materials)
    const glass = result.find(m => m.materialKey === 'glass')
    expect(glass.status).toBe('not-met')
    expect(glass.shortfall).toBe(50)
    expect(glass.surplus).toBe(0)
  })

  test('handles exact match (surplus = 0, shortfall = 0)', () => {
    const result = getMaterialBreakdown(materials)
    const aluminium = result.find(m => m.materialKey === 'aluminium')
    expect(aluminium.status).toBe('met')
    expect(aluminium.surplus).toBe(0)
    expect(aluminium.shortfall).toBe(0)
  })

  test('returns zero rows for every standard material when materials are empty or missing', () => {
    for (const input of [{}, undefined]) {
      const result = getMaterialBreakdown(input)
      expect(result).toHaveLength(6)
      expect(result.every(m => m.obligationTonnes === 0 && m.status === 'met')).toBe(true)
    }
  })
})
