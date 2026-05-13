import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document === 'undefined') return 'light'
    return (document.documentElement.dataset.theme as 'light' | 'dark') ?? 'light'
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <button
      type="button"
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      className={cn('rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted')}
    >
      {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
    </button>
  )
}
