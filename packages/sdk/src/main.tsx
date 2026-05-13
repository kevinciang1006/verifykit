import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupVerifyKitMocks } from './api/browser'
import { VerifyKit } from './VerifyKit'

setupVerifyKitMocks().then(() => {
  const el = document.getElementById('root')
  if (el) {
    createRoot(el).render(
      <StrictMode>
        <VerifyKit apiKey="dev" workspaceId="dev-workspace" />
      </StrictMode>,
    )
  }
})
