import type { DocumentResult } from '../types'

export type EndpointName =
  | '/v1/verify/session'
  | '/v1/verify/document'
  | '/v1/verify/selfie'
  | '/v1/verify/address'
  | '/v1/verify/:id/decision'
  | '/v1/verify/:id/audit'

export type ScenarioName = 'happy' | 'expired' | 'low-selfie' | 'fail-once' | 'default'

export interface Scenario {
  name: ScenarioName
  documentOverrides?: Partial<DocumentResult>
  selfieConfidence?: number
  addressMatches?: boolean
  forceFailures?: Partial<Record<EndpointName, 'once' | 'always'>>
}

export const SCENARIOS: Record<ScenarioName, Scenario> = {
  happy: {
    name: 'happy',
    documentOverrides: { documentType: 'passport', expiryDate: '2030-12-31' },
    selfieConfidence: 0.95,
    addressMatches: true,
  },
  expired: {
    name: 'expired',
    documentOverrides: { expiryDate: '2020-01-15' },
  },
  'low-selfie': {
    name: 'low-selfie',
    selfieConfidence: 0.6,
  },
  'fail-once': {
    name: 'fail-once',
    forceFailures: { '/v1/verify/document': 'once' },
  },
  default: {
    name: 'default',
  },
}

function isScenarioName(value: string): value is ScenarioName {
  return value in SCENARIOS
}

export function getScenario(): Scenario {
  if (typeof window === 'undefined') return SCENARIOS.default
  // HashRouter puts query params inside the hash: /#/verify?seed=happy
  const hash = window.location.hash ?? ''
  const hashSearch = hash.includes('?') ? hash.slice(hash.indexOf('?')) : window.location.search
  const seed = new URLSearchParams(hashSearch).get('seed')
  if (seed && isScenarioName(seed)) {
    return SCENARIOS[seed]
  }
  return SCENARIOS.default
}
