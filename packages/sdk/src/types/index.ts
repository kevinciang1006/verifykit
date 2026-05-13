export type VerificationStep = 'document' | 'selfie' | 'address' | 'decision'
export type VerificationOutcome = 'approved' | 'manual_review' | 'rejected'

export interface DocumentResult {
  firstName: string
  lastName: string
  dob: string
  documentNumber: string
  expiryDate: string
  documentType: 'passport' | 'drivers_license' | 'national_id'
}

export interface SelfieResult {
  confidence: number
  capturedAt: string
}

export interface AddressResult {
  country: string
  line1: string
  city: string
  postalCode: string
  matches: boolean
}

export interface RiskSignal {
  type: string
  value: string | number | boolean
  scoreImpact: number
  reason: string
}

export interface VerificationResult {
  sessionId: string
  outcome: VerificationOutcome
  score: number
  signals: RiskSignal[]
  completedAt: string
}

export interface VerifyKitConfig {
  steps?: VerificationStep[] | undefined
  theme?: 'light' | 'dark' | undefined
  locale?: 'en' | 'id' | undefined
}

export type VerifyKitErrorCode =
  | 'SESSION_FAILED'
  | 'UPLOAD_FAILED'
  | 'NETWORK_ERROR'
  | 'WORKER_FAILED'
  | 'INVALID_CONFIG'
  | 'UNKNOWN'

export class VerifyKitError extends Error {
  public override readonly name = 'VerifyKitError'
  constructor(
    public readonly code: VerifyKitErrorCode,
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message)
  }
}

export interface VerifyKitProps {
  apiKey: string
  workspaceId: string
  config?: VerifyKitConfig | undefined
  onComplete?: ((result: VerificationResult) => void) | undefined
  onError?: ((error: VerifyKitError) => void) | undefined
  onStepChange?: ((step: VerificationStep) => void) | undefined
}

export type AuditEventType =
  | 'session.created'
  | 'document.uploaded'
  | 'document.verified'
  | 'document.retry'
  | 'selfie.captured'
  | 'selfie.retry'
  | 'address.submitted'
  | 'address.retry'
  | 'risk.calculated'
  | 'decision.rendered'

export interface AuditEvent {
  id: string
  timestamp: string
  type: AuditEventType
  step?: VerificationStep
  data: Record<string, unknown>
}
