import { useEffect, useState } from 'react'
import * as Comlink from 'comlink'
import type { RiskInput, RiskOutput } from '../workers/risk-engine'
import { VerifyKitError } from '../types'

export interface DecisionHookState {
  state:
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; data: RiskOutput }
    | { status: 'error'; error: VerifyKitError }
  retry: () => void
}

type WorkerApi = { calculateRisk(input: RiskInput): RiskOutput }

const WORKER_TIMEOUT_MS = 2000

export function useDecision(input: RiskInput | null): DecisionHookState {
  const [state, setState] = useState<DecisionHookState['state']>({ status: 'idle' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!input) return
    let cancelled = false
    const worker = new Worker(new URL('../workers/risk-engine-worker.ts', import.meta.url), { type: 'module' })
    const api = Comlink.wrap<WorkerApi>(worker)
    setState({ status: 'loading' })

    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new VerifyKitError('WORKER_FAILED', 'Risk worker timed out')), WORKER_TIMEOUT_MS),
    )

    Promise.race([api.calculateRisk(input), timeout])
      .then((output) => {
        if (!cancelled) setState({ status: 'success', data: output })
      })
      .catch((err) => {
        if (cancelled) return
        const error = err instanceof VerifyKitError ? err : new VerifyKitError('WORKER_FAILED', 'Risk worker failed', err)
        setState({ status: 'error', error })
      })
      .finally(() => worker.terminate())

    return () => {
      cancelled = true
      worker.terminate()
    }
  }, [input, attempt])

  return { state, retry: () => setAttempt((a) => a + 1) }
}
