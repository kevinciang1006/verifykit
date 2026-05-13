import { describe, expect, it } from 'vitest'
import { calculateRisk, type RiskInput } from './risk-engine'
import type { DocumentResult, SelfieResult, AddressResult } from '../types'

function makeInput(overrides: Partial<{ document: Partial<DocumentResult>; selfie: Partial<SelfieResult>; address: Partial<AddressResult> }> = {}): RiskInput {
  const today = new Date('2026-05-12')
  const tenYearsAway = new Date(today)
  tenYearsAway.setFullYear(today.getFullYear() + 10)
  return {
    document: {
      firstName: 'Ada',
      lastName: 'Lovelace',
      dob: '1990-01-01',
      documentNumber: 'P1234567',
      expiryDate: tenYearsAway.toISOString().slice(0, 10),
      documentType: 'drivers_license',
      ...overrides.document,
    },
    selfie: { confidence: 0.95, capturedAt: today.toISOString(), ...overrides.selfie },
    address: { country: 'AU', line1: '1 George St', city: 'Sydney', postalCode: '2000', matches: true, ...overrides.address },
    now: today,
  }
}

describe('calculateRisk — document expiry rule', () => {
  it('rejects an expired document outright', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2020-01-01' } }))
    expect(result.outcome).toBe('rejected')
    expect(result.signals.find((s) => s.type === 'document.expired')).toBeDefined()
  })

  it('subtracts 20 when document expires in less than 6 months', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2026-08-01' } }))
    const signal = result.signals.find((s) => s.type === 'document.expiring_soon')
    expect(signal?.scoreImpact).toBe(-20)
  })

  it('no expiry penalty for documents expiring more than 6 months away', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2030-01-01' } }))
    expect(result.signals.find((s) => s.type === 'document.expiring_soon')).toBeUndefined()
    expect(result.signals.find((s) => s.type === 'document.expired')).toBeUndefined()
  })
})

describe('calculateRisk — selfie confidence rule', () => {
  it('forces manual review when confidence below 0.7', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.6 } }))
    expect(result.outcome).toBe('manual_review')
    expect(result.signals.find((s) => s.type === 'selfie.low_confidence')).toBeDefined()
  })

  it('subtracts 10 when confidence between 0.7 and 0.85 inclusive', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 } }))
    const signal = result.signals.find((s) => s.type === 'selfie.moderate_confidence')
    expect(signal?.scoreImpact).toBe(-10)
  })

  it('no penalty for confidence above 0.85', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.9 } }))
    expect(result.signals.find((s) => s.type === 'selfie.moderate_confidence')).toBeUndefined()
    expect(result.signals.find((s) => s.type === 'selfie.low_confidence')).toBeUndefined()
  })
})

describe('calculateRisk — address rule', () => {
  it('subtracts 15 when address does not match', () => {
    const result = calculateRisk(makeInput({ address: { matches: false } }))
    const signal = result.signals.find((s) => s.type === 'address.mismatch')
    expect(signal?.scoreImpact).toBe(-15)
  })

  it('no penalty when address matches', () => {
    const result = calculateRisk(makeInput({ address: { matches: true } }))
    expect(result.signals.find((s) => s.type === 'address.mismatch')).toBeUndefined()
  })
})

describe('calculateRisk — document type bonus', () => {
  it('adds 5 for passport', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'passport' } }))
    const signal = result.signals.find((s) => s.type === 'document.type_bonus')
    expect(signal?.scoreImpact).toBe(5)
  })

  it('no bonus for drivers_license', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'drivers_license' } }))
    expect(result.signals.find((s) => s.type === 'document.type_bonus')).toBeUndefined()
  })

  it('no bonus for national_id', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'national_id' } }))
    expect(result.signals.find((s) => s.type === 'document.type_bonus')).toBeUndefined()
  })
})

describe('calculateRisk — threshold transitions', () => {
  it('all clear → score 100 → approved', () => {
    const result = calculateRisk(makeInput())
    expect(result.score).toBe(100)
    expect(result.outcome).toBe('approved')
  })

  it('passport + clean → score 105', () => {
    const result = calculateRisk(makeInput({ document: { documentType: 'passport' } }))
    expect(result.score).toBe(105)
    expect(result.outcome).toBe('approved')
  })

  it('score >= 80 → approved', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, document: { documentType: 'passport' } }))
    // 100 - 10 (moderate selfie) + 5 (passport) = 95
    expect(result.score).toBe(95)
    expect(result.outcome).toBe('approved')
  })

  it('score 60–79 → manual_review', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false } }))
    // 100 - 10 - 15 = 75
    expect(result.score).toBe(75)
    expect(result.outcome).toBe('manual_review')
  })

  it('score < 60 → rejected', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { expiryDate: '2026-08-01' } }))
    // 100 - 10 - 15 - 20 = 55
    expect(result.score).toBe(55)
    expect(result.outcome).toBe('rejected')
  })

  it('boundary: exactly 80 → approved', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { documentType: 'passport' } }))
    // 100 - 10 - 15 + 5 = 80
    expect(result.score).toBe(80)
    expect(result.outcome).toBe('approved')
  })

  it('boundary: exactly 60 → manual_review', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.8 }, address: { matches: false }, document: { expiryDate: '2026-08-01', documentType: 'passport' } }))
    // 100 - 10 - 15 - 20 + 5 = 60
    expect(result.score).toBe(60)
    expect(result.outcome).toBe('manual_review')
  })
})

describe('calculateRisk — manual review takes precedence over rejected when selfie low', () => {
  it('low selfie confidence forces manual_review even with otherwise rejectable score', () => {
    const result = calculateRisk(makeInput({ selfie: { confidence: 0.5 }, address: { matches: false }, document: { expiryDate: '2026-08-01' } }))
    expect(result.outcome).toBe('manual_review')
  })

  it('expired document overrides low selfie (reject is hard fail)', () => {
    const result = calculateRisk(makeInput({ document: { expiryDate: '2020-01-01' }, selfie: { confidence: 0.5 } }))
    expect(result.outcome).toBe('rejected')
  })
})
