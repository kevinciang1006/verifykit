import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Nav } from './components/nav'
import { HomePage } from './pages/home'
import { VerifyPage } from './pages/verify'
import { DocsPage } from './pages/docs'

export function App() {
  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col">
        <Nav />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}
