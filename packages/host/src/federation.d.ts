declare module 'verifykit_sdk/VerifyKit' {
  export { VerifyKit } from '@verifykit/sdk'
}

declare module 'verifykit_sdk/types' {
  export * from '@verifykit/sdk'
}

declare module 'verifykit_sdk/mocks' {
  export function setupVerifyKitMocks(): Promise<void>
}
