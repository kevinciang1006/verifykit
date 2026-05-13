import { useMutation } from '@tanstack/react-query'
import { request } from '../lib/api-client'
import { VerifyKitError, type AddressResult } from '../types'

export interface AddressInput {
  country: string
  line1: string
  city: string
  postalCode: string
}

export function useSubmitAddress(sessionId: string) {
  return useMutation<AddressResult, VerifyKitError, AddressInput>({
    mutationFn: (input) =>
      request<AddressResult>('POST', '/v1/verify/address', { body: { sessionId, ...input } }),
  })
}
