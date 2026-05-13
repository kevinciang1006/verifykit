import { useState } from 'react'
import { useSubmitSelfie } from '../hooks/use-submit-selfie'
import { Button } from './primitives/button'
import { Card } from './primitives/card'
import styles from '../styles/components.module.css'
import type { SelfieResult } from '../types'

const FAKE_SELFIE = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iMTYwIj48Y2lyY2xlIGN4PSI4MCIgY3k9IjYwIiByPSIyOCIgZmlsbD0iIzllOWVhMyIvPjxyZWN0IHg9IjMyIiB5PSI5MCIgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijc4IiByeD0iMzkiIGZpbGw9IiM5ZTllYTMiLz48L3N2Zz4='

interface Props {
  sessionId: string
  onAdvance: (selfie: SelfieResult) => void
  onAudit: (type: 'selfie.captured' | 'selfie.retry', data: Record<string, unknown>) => void
}

export function SelfieStep({ sessionId, onAdvance, onAudit }: Props) {
  const [captured, setCaptured] = useState(false)
  const mutation = useSubmitSelfie(sessionId)

  const capture = () => {
    setCaptured(true)
    onAudit('selfie.captured', { method: 'mock' })
    mutation.mutate(
      { imageData: FAKE_SELFIE },
      { onSuccess: (selfie) => onAdvance(selfie) },
    )
  }

  const retry = () => {
    onAudit('selfie.retry', {})
    mutation.reset()
    capture()
  }

  return (
    <Card>
      <h2 className={styles.heading}>Take a selfie</h2>
      <p className={styles.subheading}>This demo uses a simulated camera. In a real deployment, this step requests webcam access.</p>
      <div style={{ background: 'var(--vk-color-surface)', padding: 24, borderRadius: 'var(--vk-radius-sm)', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
        {captured ? <img src={FAKE_SELFIE} alt="Simulated selfie" width={160} height={160} className={styles.preview} /> : <span aria-hidden="true">📷</span>}
      </div>
      {mutation.isError && (
        <div className={styles.error} role="alert">
          <strong>Capture failed</strong>
          <span>{mutation.error.message}</span>
          <Button onClick={retry}>Retry</Button>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <Button onClick={capture} disabled={mutation.isPending}>
          {mutation.isPending ? <><span className={styles.spinner} aria-hidden="true" />&nbsp;Verifying…</> : 'Capture'}
        </Button>
      </div>
    </Card>
  )
}
