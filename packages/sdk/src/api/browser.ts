import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

let started = false

export async function setupVerifyKitMocks(): Promise<void> {
  if (started || typeof window === 'undefined') return
  const worker = setupWorker(...handlers)
  await worker.start({
    serviceWorker: { url: '/verifykit/mockServiceWorker.js' },
    onUnhandledRequest: 'bypass',
  })
  started = true
}
