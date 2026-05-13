import type { AuditEvent, AuditEventType, VerificationStep } from '../types'
import { newAuditId } from '../api/data'

export function makeAuditEvent(
  type: AuditEventType,
  data: Record<string, unknown> = {},
  step?: VerificationStep,
): AuditEvent {
  return step !== undefined
    ? { id: newAuditId(), timestamp: new Date().toISOString(), type, step, data }
    : { id: newAuditId(), timestamp: new Date().toISOString(), type, data }
}

export function emitAudit(rootEl: HTMLElement, event: AuditEvent): void {
  rootEl.dispatchEvent(new CustomEvent('verifykit:audit', { detail: event, bubbles: true }))
}
