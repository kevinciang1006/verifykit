import { lazy } from 'react'
import type { ComponentType } from 'react'
import type { VerifyKitProps } from 'verifykit_sdk/types'

interface SdkMocks {
  setupVerifyKitMocks(): Promise<void>
}

interface SdkRoot {
  VerifyKit: ComponentType<VerifyKitProps>
}

export const VerifyKit = lazy(async () => {
  const mod = (await import('verifykit_sdk/VerifyKit')) as SdkRoot
  return { default: mod.VerifyKit }
})

export async function loadAndStartMocks(): Promise<void> {
  const mocks = (await import('verifykit_sdk/mocks')) as SdkMocks
  await mocks.setupVerifyKitMocks()
}
