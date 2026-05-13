import { useEffect, useMemo } from 'react'
import { useDecision } from '../hooks/use-decision'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import { OutcomeBadge } from './primitives/badge'
import styles from '../styles/components.module.css'
import type { DocumentResult, SelfieResult, AddressResult, VerificationResult } from '../types'

interface Props {
  sessionId: string
  document: DocumentResult
  selfie: SelfieResult
  address: AddressResult
  onComplete: (result: VerificationResult) => void
  onAudit: (type: 'risk.calculated' | 'decision.rendered', data: Record<string, unknown>) => void
}

export function DecisionStep({ sessionId, document, selfie, address, onComplete, onAudit }: Props) {
  const input = useMemo(() => ({ document, selfie, address }), [document, selfie, address])
  const { state, retry } = useDecision(input)

  useEffect(() => {
    if (state.status === 'success') {
      onAudit('risk.calculated', { score: state.data.score, outcome: state.data.outcome })
      const result: VerificationResult = {
        sessionId,
        outcome: state.data.outcome,
        score: state.data.score,
        signals: state.data.signals,
        completedAt: new Date().toISOString(),
      }
      onAudit('decision.rendered', { outcome: result.outcome })
      onComplete(result)
    }
  }, [state, onAudit, onComplete, sessionId])

  if (state.status === 'idle' || state.status === 'loading') {
    return (
      <Card>
        <h2 className={styles.heading}>Calculating risk score…</h2>
        <p className={styles.subheading}><span className={styles.spinner} aria-hidden="true" />&nbsp;Running rules engine</p>
      </Card>
    )
  }

  if (state.status === 'error') {
    return (
      <Card>
        <div className={styles.error} role="alert">
          <strong>Risk calculation failed</strong>
          <span>{state.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <h2 className={styles.heading}>Verification result</h2>
      <p className={styles.scoreBig}>{state.data.score}</p>
      <OutcomeBadge outcome={state.data.outcome} />
      <div className={styles.signalList}>
        {state.data.signals.map((sig) => (
          <div key={`${sig.type}-${String(sig.value)}`} className={styles.signalRow}>
            <span>{sig.reason}</span>
            <span className={styles.signalImpact}>{sig.scoreImpact >= 0 ? '+' : ''}{sig.scoreImpact}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}
