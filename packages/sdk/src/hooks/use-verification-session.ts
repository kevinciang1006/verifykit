import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError } from '../types'

export interface SessionResponse {
  sessionId: string
  scenario: string
}

export function useVerificationSession() {
  return useMutation<SessionResponse, VerifyKitError, { apiKey: string; workspaceId: string }>({
    mutationFn: ({ apiKey, workspaceId }) =>
      request<SessionResponse>('POST', '/v1/verify/session', { body: { apiKey, workspaceId }, errorCode: 'SESSION_FAILED' }),
  })
}
