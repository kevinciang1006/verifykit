import styles from '../../styles/components.module.css'
import type { VerificationOutcome } from '../../types'

export function OutcomeBadge({ outcome }: { outcome: VerificationOutcome }) {
  const cls =
    outcome === 'approved' ? styles.badgeApproved :
    outcome === 'manual_review' ? styles.badgeManualReview : styles.badgeRejected
  const label =
    outcome === 'approved' ? 'Approved' :
    outcome === 'manual_review' ? 'Manual review' : 'Rejected'
  return <span data-testid="vk-outcome-badge" className={[styles.badge, cls].join(' ')} role="status">{label}</span>
}
