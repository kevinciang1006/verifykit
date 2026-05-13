import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type DocumentResult } from '../types'

export function useSubmitDocument(sessionId: string) {
  return useMutation<DocumentResult, VerifyKitError, { fileName: string }>({
    mutationFn: ({ fileName }) =>
      request<DocumentResult>('POST', '/v1/verify/document', { body: { sessionId, fileName } }),
  })
}
