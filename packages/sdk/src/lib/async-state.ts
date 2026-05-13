import type { UseMutationResult } from '@tanstack/react-query'
import type { VerifyKitError } from '../types'

export type AsyncState<T, E = VerifyKitError> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: E }

export function toAsyncState<T>(mutation: UseMutationResult<T, VerifyKitError, unknown>): AsyncState<T> {
  if (mutation.isPending) return { status: 'loading' }
  if (mutation.isSuccess && mutation.data !== undefined) return { status: 'success', data: mutation.data }
  if (mutation.isError && mutation.error !== undefined) return { status: 'error', error: mutation.error }
  return { status: 'idle' }
}
