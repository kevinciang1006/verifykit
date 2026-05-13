import { Link } from 'react-router-dom'

const features = [
  { title: 'Module Federation', body: 'The SDK is delivered as a federated remote, loaded at runtime by the host shell via @module-federation/vite. No bundle coupling.' },
  { title: 'Risk Scoring', body: 'A pure rules engine runs in a Web Worker (Comlink). Deterministic, fully unit-tested, never blocks the main thread.' },
  { title: 'Playwright E2E', body: 'Six end-to-end specs cover the happy path, recovery, accessibility, and audit log ordering with seeded MSW scenarios.' },
]

export function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-16">
      <section className="text-center mb-16">
        <h1 className="text-4xl font-bold tracking-tight mb-4">VerifyKit</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          A demo identity verification SDK built as a federated micro-frontend. Embed it in any host shell, get a full KYC flow with audit log, risk scoring, and async UX patterns.
        </p>
        <Link to="/verify" className="inline-block bg-primary text-primary-foreground rounded-md px-6 py-3 text-sm font-medium hover:opacity-90">
          Try the demo
        </Link>
      </section>
      <section className="grid gap-6 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-lg border border-border p-6">
            <h3 className="font-semibold mb-2">{f.title}</h3>
            <p className="text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
      <section className="text-center mt-16 text-sm text-muted-foreground">
        <a href="https://github.com/kevinciang1006/verifykit" className="underline">View on GitHub</a>
      </section>
    </div>
  )
}
