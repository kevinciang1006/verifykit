import { useEffect, useReducer, useRef, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createQueryClient } from './lib/query-client'
import { emitAudit, makeAuditEvent } from './lib/audit-log'
import { ErrorBoundary } from './components/error-boundary'
import { StepIndicator } from './components/step-indicator'
import { DocumentStep } from './components/document-step'
import { SelfieStep } from './components/selfie-step'
import { AddressStep } from './components/address-step'
import { DecisionStep } from './components/decision-step'
import { useVerificationSession } from './hooks/use-verification-session'
import type {
  VerifyKitProps,
  VerificationStep,
  VerificationResult,
  DocumentResult,
  SelfieResult,
  AddressResult,
  AuditEventType,
} from './types'
import './styles/theme.css'

const DEFAULT_STEPS: VerificationStep[] = ['document', 'selfie', 'address', 'decision']

type FlowState =
  | { step: 'document'; sessionId: string }
  | { step: 'selfie'; sessionId: string; document: DocumentResult }
  | { step: 'address'; sessionId: string; document: DocumentResult; selfie: SelfieResult }
  | { step: 'decision'; sessionId: string; document: DocumentResult; selfie: SelfieResult; address: AddressResult }
  | { step: 'complete'; sessionId: string; result: VerificationResult }

type FlowAction =
  | { type: 'SESSION'; sessionId: string }
  | { type: 'DOCUMENT'; document: DocumentResult }
  | { type: 'SELFIE'; selfie: SelfieResult }
  | { type: 'ADDRESS'; address: AddressResult }
  | { type: 'COMPLETE'; result: VerificationResult }

function reducer(state: FlowState | null, action: FlowAction): FlowState | null {
  switch (action.type) {
    case 'SESSION':
      return { step: 'document', sessionId: action.sessionId }
    case 'DOCUMENT':
      if (state?.step === 'document') return { step: 'selfie', sessionId: state.sessionId, document: action.document }
      return state
    case 'SELFIE':
      if (state?.step === 'selfie') return { step: 'address', sessionId: state.sessionId, document: state.document, selfie: action.selfie }
      return state
    case 'ADDRESS':
      if (state?.step === 'address') return { step: 'decision', sessionId: state.sessionId, document: state.document, selfie: state.selfie, address: action.address }
      return state
    case 'COMPLETE':
      if (state?.step === 'decision') return { step: 'complete', sessionId: state.sessionId, result: action.result }
      return state
    default:
      return state
  }
}

function InnerFlow(props: VerifyKitProps & { rootRef: React.RefObject<HTMLDivElement | null> }) {
  const { apiKey, workspaceId, onComplete, onStepChange, rootRef } = props
  const [state, dispatch] = useReducer(reducer, null)
  const session = useVerificationSession()
  const sessionStartedRef = useRef(false)

  useEffect(() => {
    if (sessionStartedRef.current) return
    sessionStartedRef.current = true
    session.mutate(
      { apiKey, workspaceId },
      {
        onSuccess: (data) => {
          dispatch({ type: 'SESSION', sessionId: data.sessionId })
          if (rootRef.current) emitAudit(rootRef.current, makeAuditEvent('session.created', { sessionId: data.sessionId, scenario: data.scenario }))
        },
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!state) return
    if (state.step !== 'complete') onStepChange?.(state.step)
  }, [state, onStepChange])

  const audit = (type: AuditEventType, data: Record<string, unknown>, step?: VerificationStep) => {
    if (rootRef.current) {
      emitAudit(rootRef.current, step !== undefined ? makeAuditEvent(type, data, step) : makeAuditEvent(type, data))
    }
  }

  if (session.isPending || !state) {
    return <div role="status" aria-live="polite">Initializing verification…</div>
  }

  if (session.isError) {
    return <div role="alert">Could not start verification: {session.error.message}</div>
  }

  if (state.step === 'document') {
    return <DocumentStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'document')} onAdvance={(doc) => dispatch({ type: 'DOCUMENT', document: doc })} />
  }
  if (state.step === 'selfie') {
    return <SelfieStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'selfie')} onAdvance={(sel) => dispatch({ type: 'SELFIE', selfie: sel })} />
  }
  if (state.step === 'address') {
    return <AddressStep sessionId={state.sessionId} onAudit={(t, d) => audit(t, d, 'address')} onAdvance={(addr) => dispatch({ type: 'ADDRESS', address: addr })} />
  }
  if (state.step === 'decision') {
    return (
      <DecisionStep
        sessionId={state.sessionId}
        document={state.document}
        selfie={state.selfie}
        address={state.address}
        onAudit={(t, d) => audit(t, d, 'decision')}
        onComplete={(result) => {
          dispatch({ type: 'COMPLETE', result })
          onComplete?.(result)
        }}
      />
    )
  }
  // state.step === 'complete' — DecisionStep keeps rendering its final view
  return null
}

export function VerifyKit(props: VerifyKitProps) {
  const queryClient = useState(() => createQueryClient())[0]
  const rootRef = useRef<HTMLDivElement | null>(null)
  const steps = props.config?.steps ?? DEFAULT_STEPS
  const theme = props.config?.theme ?? 'light'

  return (
    <div ref={rootRef} className="verifykit-root" data-theme={theme}>
      <ErrorBoundary onError={props.onError} fallbackLabel="Verification unavailable">
        <QueryClientProvider client={queryClient}>
          <div style={{ maxWidth: 560, margin: '0 auto', padding: 24 }}>
            <StepIndicatorWrapper steps={steps} />
            <ErrorBoundary onError={props.onError} fallbackLabel="Step failed">
              <InnerFlow {...props} rootRef={rootRef} />
            </ErrorBoundary>
          </div>
        </QueryClientProvider>
      </ErrorBoundary>
    </div>
  )
}

function StepIndicatorWrapper({ steps }: { steps: VerificationStep[] }) {
  const [current, setCurrent] = useState<VerificationStep | 'complete'>(steps[0] ?? 'document')
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ step?: VerificationStep; type: string }>).detail
      if (detail.step) setCurrent(detail.step)
      if (detail.type === 'decision.rendered') setCurrent('complete')
    }
    document.addEventListener('verifykit:audit', handler)
    return () => document.removeEventListener('verifykit:audit', handler)
  }, [])
  return <StepIndicator steps={steps} current={current} />
}
