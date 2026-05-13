import type { DocumentResult, SelfieResult, AddressResult, RiskSignal } from '../types'

export interface RiskInput {
  document: DocumentResult
  selfie: SelfieResult
  address: AddressResult
  now?: Date
}

export interface RiskResult {
  score: number
  outcome: 'approved' | 'manual_review' | 'rejected'
  signals: RiskSignal[]
}

export type RiskOutput = RiskResult

export function calculateRisk(input: RiskInput): RiskResult {
  const { document, selfie, address } = input
  const now = input.now ?? new Date()
  const signals: RiskSignal[] = []
  let score = 100
  let forceManualReview = false
  let forceRejected = false

  // Document expiry
  const expiryDate = new Date(document.expiryDate)
  if (expiryDate <= now) {
    signals.push({ type: 'document.expired', value: document.expiryDate, scoreImpact: 0, reason: 'Document has expired' })
    forceRejected = true
  } else {
    const sixMonthsFromNow = new Date(now)
    sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6)
    if (expiryDate < sixMonthsFromNow) {
      signals.push({ type: 'document.expiring_soon', value: document.expiryDate, scoreImpact: -20, reason: 'Document expires within 6 months' })
      score -= 20
    }
  }

  // Selfie confidence
  if (selfie.confidence < 0.7) {
    signals.push({ type: 'selfie.low_confidence', value: selfie.confidence, scoreImpact: 0, reason: 'Selfie confidence below threshold' })
    forceManualReview = true
  } else if (selfie.confidence <= 0.85) {
    signals.push({ type: 'selfie.moderate_confidence', value: selfie.confidence, scoreImpact: -10, reason: 'Selfie confidence is moderate' })
    score -= 10
  }

  // Address match
  if (!address.matches) {
    signals.push({ type: 'address.mismatch', value: false, scoreImpact: -15, reason: 'Address does not match records' })
    score -= 15
  }

  // Document type bonus
  if (document.documentType === 'passport') {
    signals.push({ type: 'document.type_bonus', value: document.documentType, scoreImpact: 5, reason: 'Passport provides stronger identity assurance' })
    score += 5
  }

  // Outcome determination — expired doc is a hard reject that overrides everything
  let outcome: RiskResult['outcome']
  if (forceRejected) {
    outcome = 'rejected'
  } else if (forceManualReview) {
    outcome = 'manual_review'
  } else if (score >= 80) {
    outcome = 'approved'
  } else if (score >= 60) {
    outcome = 'manual_review'
  } else {
    outcome = 'rejected'
  }

  return { score, outcome, signals }
}

