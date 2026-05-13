import styles from '../styles/components.module.css'
import type { VerificationStep } from '../types'

const STEP_LABELS: Record<VerificationStep, string> = {
  document: 'Document',
  selfie: 'Selfie',
  address: 'Address',
  decision: 'Decision',
}

export function StepIndicator({ steps, current }: { steps: VerificationStep[]; current: VerificationStep | 'complete' }) {
  const currentIndex = current === 'complete' ? steps.length : steps.indexOf(current)
  return (
    <nav aria-label="Verification progress" className={styles.stepIndicator}>
      {steps.map((step, idx) => {
        const status = idx < currentIndex ? 'complete' : idx === currentIndex ? 'active' : 'pending'
        const dotCls =
          status === 'complete' ? `${styles.stepDot} ${styles.stepDotComplete}` :
          status === 'active' ? `${styles.stepDot} ${styles.stepDotActive}` :
          styles.stepDot
        return (
          <span key={step} style={{ display: 'flex', alignItems: 'center', gap: 8, flex: idx === steps.length - 1 ? 0 : 1 }}>
            <span className={dotCls} aria-current={status === 'active' ? 'step' : undefined} aria-label={`${STEP_LABELS[step]} ${status}`}>
              {status === 'complete' ? '✓' : idx + 1}
            </span>
            {idx < steps.length - 1 && (
              <span className={`${styles.stepConnector} ${status === 'complete' ? styles.stepConnectorComplete : ''}`} aria-hidden="true" />
            )}
          </span>
        )
      })}
    </nav>
  )
}
