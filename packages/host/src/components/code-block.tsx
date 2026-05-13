export function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto border border-border">
      <code>{children}</code>
    </pre>
  )
}
