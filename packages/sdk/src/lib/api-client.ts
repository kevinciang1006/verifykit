import { VerifyKitError, type VerifyKitErrorCode } from '../types'

interface RequestOptions {
  body?: unknown
  signal?: AbortSignal
  errorCode?: VerifyKitErrorCode
}

export async function request<T>(method: 'GET' | 'POST', url: string, opts: RequestOptions = {}): Promise<T> {
  const errorCode = opts.errorCode ?? 'UPLOAD_FAILED'
  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : null,
      signal: opts.signal ?? null,
    })
  } catch (cause) {
    throw new VerifyKitError('NETWORK_ERROR', `Network request to ${url} failed`, cause)
  }

  if (!response.ok) {
    let detail: string
    try {
      const json = (await response.json()) as { error?: string }
      detail = json.error ?? `HTTP ${response.status}`
    } catch {
      detail = `HTTP ${response.status}`
    }
    throw new VerifyKitError(errorCode, `${method} ${url} failed: ${detail}`)
  }

  return (await response.json()) as T
}
