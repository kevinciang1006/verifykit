import { useEffect, useState } from 'react'
import type { AuditEvent } from 'verifykit_sdk/types'

export function AuditLogPanel() {
  const [events, setEvents] = useState<AuditEvent[]>([])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AuditEvent>).detail
      setEvents((prev) => [...prev, detail])
    }
    document.addEventListener('verifykit:audit', handler)
    return () => document.removeEventListener('verifykit:audit', handler)
  }, [])

  return (
    <aside className="rounded-lg border border-border p-4 max-h-[600px] overflow-y-auto" aria-label="Audit log">
      <h2 className="font-semibold mb-3">Audit log</h2>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground">Events will appear here as the user progresses.</p>
      ) : (
        <ol data-testid="audit-log-list" className="space-y-2 text-xs font-mono">
          {events.map((evt) => (
            <li key={evt.id} data-testid="audit-log-row" className="border-l-2 border-primary pl-2">
              <div className="text-muted-foreground">{new Date(evt.timestamp).toLocaleTimeString()}</div>
              <div className="font-semibold">{evt.type}</div>
              {Object.keys(evt.data).length > 0 && (
                <div className="text-muted-foreground">{JSON.stringify(evt.data)}</div>
              )}
            </li>
          ))}
        </ol>
      )}
    </aside>
  )
}
