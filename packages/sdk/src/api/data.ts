import type { DocumentResult, SelfieResult, AddressResult } from '../types'

export const DEFAULT_DOCUMENT: DocumentResult = {
  firstName: 'Putri',
  lastName: 'Wijaya',
  dob: '1992-04-18',
  documentNumber: 'A1234567B',
  expiryDate: '2029-08-12',
  documentType: 'drivers_license',
}

export const DEFAULT_SELFIE: SelfieResult = {
  confidence: 0.92,
  capturedAt: new Date().toISOString(),
}

export const DEFAULT_ADDRESS: AddressResult = {
  country: 'ID',
  line1: 'Jl. Sudirman No. 28',
  city: 'Jakarta',
  postalCode: '12190',
  matches: true,
}

export const SAMPLE_ADDRESSES = [
  { country: 'ID', line1: 'Jl. Sudirman No. 28', city: 'Jakarta', postalCode: '12190' },
  { country: 'ID', line1: 'Jl. Diponegoro 14', city: 'Surabaya', postalCode: '60241' },
  { country: 'AU', line1: '1 Martin Place', city: 'Sydney', postalCode: '2000' },
  { country: 'AU', line1: '120 Collins St', city: 'Melbourne', postalCode: '3000' },
] as const

export function randomInRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function newSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 10)
  return `ses_${Date.now().toString(36)}_${rand}`
}

export function newAuditId(): string {
  return `evt_${Math.random().toString(36).slice(2, 12)}`
}
