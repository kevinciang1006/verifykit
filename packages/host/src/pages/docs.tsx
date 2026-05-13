import { CodeBlock } from '../components/code-block'

const EXAMPLE = `import { VerifyKit } from '@verifykit/sdk'

<VerifyKit
  apiKey="your-api-key"
  workspaceId="ws_123"
  config={{ steps: ['document', 'selfie', 'address'], theme: 'light' }}
  onComplete={(result) => console.log(result)}
  onError={(error) => console.error(error)}
  onStepChange={(step) => console.log('Now on:', step)}
/>`

export function DocsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-4">SDK API</h1>
      <p className="text-muted-foreground mb-8">VerifyKit ships a single React component with a typed prop interface and three event callbacks.</p>
      <h2 className="text-lg font-semibold mb-2">Example</h2>
      <CodeBlock>{EXAMPLE}</CodeBlock>
      <h2 className="text-lg font-semibold mt-8 mb-2">Props</h2>
      <ul className="text-sm space-y-2">
        <li><code className="text-xs bg-muted px-1 rounded">apiKey: string</code> — Required. Identifies your tenant.</li>
        <li><code className="text-xs bg-muted px-1 rounded">workspaceId: string</code> — Required. Workspace context.</li>
        <li><code className="text-xs bg-muted px-1 rounded">config</code> — Optional. Steps array, theme (light/dark), locale (en/id).</li>
        <li><code className="text-xs bg-muted px-1 rounded">onComplete</code> — Optional. Fires with the final VerificationResult.</li>
        <li><code className="text-xs bg-muted px-1 rounded">onError</code> — Optional. Fires when the SDK encounters a VerifyKitError.</li>
        <li><code className="text-xs bg-muted px-1 rounded">onStepChange</code> — Optional. Fires on each step transition.</li>
      </ul>
    </div>
  )
}
