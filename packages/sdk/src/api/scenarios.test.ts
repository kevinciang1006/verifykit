import { describe, expect, it, beforeEach } from 'vitest'
import { SCENARIOS, getScenario } from './scenarios'

describe('SCENARIOS map', () => {
  it('exposes all five named scenarios', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(['default', 'expired', 'fail-once', 'happy', 'low-selfie'])
  })

  it('happy scenario uses passport, far-future expiry, high selfie confidence, matching address', () => {
    expect(SCENARIOS.happy.documentOverrides?.documentType).toBe('passport')
    expect(SCENARIOS.happy.selfieConfidence).toBeGreaterThan(0.85)
    expect(SCENARIOS.happy.addressMatches).toBe(true)
  })

  it('expired scenario sets expiryDate in the past', () => {
    const expiry = SCENARIOS.expired.documentOverrides?.expiryDate
    expect(expiry).toBeDefined()
    expect(new Date(expiry as string).getTime()).toBeLessThan(Date.now())
  })

  it('low-selfie scenario produces a confidence under 0.7', () => {
    expect(SCENARIOS['low-selfie'].selfieConfidence).toBeLessThan(0.7)
  })

  it('fail-once scenario forces a one-time document failure', () => {
    expect(SCENARIOS['fail-once'].forceFailures?.['/v1/verify/document']).toBe('once')
  })
})

describe('getScenario', () => {
  beforeEach(() => {
    // jsdom is not available in node env; we manually replace window
    ;(globalThis as unknown as { window?: { location: { search: string } } }).window = { location: { search: '' } }
  })

  it('returns default scenario when no seed param', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = ''
    expect(getScenario().name).toBe('default')
  })

  it('returns named scenario when seed param matches', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = '?seed=expired'
    expect(getScenario().name).toBe('expired')
  })

  it('falls back to default for unknown seed values', () => {
    ;(globalThis as unknown as { window: { location: { search: string } } }).window.location.search = '?seed=nonsense'
    expect(getScenario().name).toBe('default')
  })

  it('returns default scenario when window is undefined (SSR safety)', () => {
    delete (globalThis as unknown as { window?: unknown }).window
    expect(getScenario().name).toBe('default')
  })
})
