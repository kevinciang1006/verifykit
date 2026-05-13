import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadAndStartMocks } from './sdk-loader'
import { App } from './App'
import './styles/globals.css'

async function bootstrap() {
  await loadAndStartMocks()
  const container = document.getElementById('root')
  if (!container) throw new Error('No #root element')
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

bootstrap().catch((err) => {
  console.error('Failed to bootstrap host:', err)
})
