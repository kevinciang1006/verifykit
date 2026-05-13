import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type SelfieResult } from '../types'

export function useSubmitSelfie(sessionId: string) {
  return useMutation<SelfieResult, VerifyKitError, { imageData: string }>({
    mutationFn: ({ imageData }) =>
      request<SelfieResult>('POST', '/v1/verify/selfie', { body: { sessionId, imageData } }),
  })
}
