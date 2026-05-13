import { http, HttpResponse, delay as mswDelay } from 'msw'
import { getScenario } from './scenarios'
import {
  DEFAULT_DOCUMENT,
  DEFAULT_SELFIE,
  DEFAULT_ADDRESS,
  delay as wait,
  newSessionId,
  randomInRange,
} from './data'
import type { DocumentResult, SelfieResult, AddressResult } from '../types'

const failOnceState: Record<string, boolean> = {}

function shouldFail(endpoint: string, baselineFailureRate: number): boolean {
  const scenario = getScenario()
  const force = scenario.forceFailures?.[endpoint as keyof NonNullable<typeof scenario.forceFailures>]
  if (force === 'always') return true
  if (force === 'once') {
    const key = `${scenario.name}:${endpoint}`
    if (!failOnceState[key]) {
      failOnceState[key] = true
      return true
    }
    return false
  }
  return Math.random() < baselineFailureRate
}

export const handlers = [
  http.post('/v1/verify/session', async () => {
    await wait(randomInRange(200, 400))
    return HttpResponse.json({ sessionId: newSessionId(), scenario: getScenario().name })
  }),

  http.post('/v1/verify/document', async () => {
    await wait(randomInRange(800, 2000))
    if (shouldFail('/v1/verify/document', 0.1)) {
      return new HttpResponse(JSON.stringify({ error: 'Document upload failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    const scenario = getScenario()
    const document: DocumentResult = { ...DEFAULT_DOCUMENT, ...scenario.documentOverrides }
    return HttpResponse.json(document)
  }),

  http.post('/v1/verify/selfie', async () => {
    await wait(randomInRange(600, 1200))
    if (shouldFail('/v1/verify/selfie', 0.05)) {
      return new HttpResponse(JSON.stringify({ error: 'Selfie verification failed' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    const scenario = getScenario()
    const selfie: SelfieResult = {
      ...DEFAULT_SELFIE,
      confidence: scenario.selfieConfidence ?? DEFAULT_SELFIE.confidence,
      capturedAt: new Date().toISOString(),
    }
    return HttpResponse.json(selfie)
  }),

  http.post('/v1/verify/address', async ({ request }) => {
    await wait(randomInRange(300, 700))
    const body = (await request.json()) as Partial<AddressResult>
    const scenario = getScenario()
    const matches = scenario.addressMatches ?? true
    const address: AddressResult = {
      country: body.country ?? DEFAULT_ADDRESS.country,
      line1: body.line1 ?? DEFAULT_ADDRESS.line1,
      city: body.city ?? DEFAULT_ADDRESS.city,
      postalCode: body.postalCode ?? DEFAULT_ADDRESS.postalCode,
      matches,
    }
    return HttpResponse.json(address)
  }),

  http.get('/v1/verify/:id/decision', async ({ params }) => {
    await mswDelay(randomInRange(400, 800))
    return HttpResponse.json({ sessionId: params.id, note: 'Decision is computed client-side by the SDK worker; this endpoint exists for completeness.' })
  }),

  http.get('/v1/verify/:id/audit', async ({ params }) => {
    await mswDelay(randomInRange(200, 400))
    return HttpResponse.json({ sessionId: params.id, events: [] })
  }),
]
