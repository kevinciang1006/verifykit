import { Suspense } from 'react'
import { VerifyKit } from '../sdk-loader'
import { AuditLogPanel } from '../components/audit-log-panel'

export function VerifyPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <Suspense fallback={<div className="text-sm text-muted-foreground p-8">Loading verification SDK…</div>}>
            <VerifyKit
              apiKey="demo-key"
              workspaceId="ws_demo"
              config={{ steps: ['document', 'selfie', 'address', 'decision'], theme: 'light', locale: 'en' }}
              onComplete={(r) => console.log('VerifyKit complete:', r)}
              onError={(e) => console.error('VerifyKit error:', e)}
              onStepChange={(s) => console.log('VerifyKit step:', s)}
            />
          </Suspense>
        </div>
        <AuditLogPanel />
      </div>
    </div>
  )
}
