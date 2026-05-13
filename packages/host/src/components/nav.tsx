import { Link, NavLink } from 'react-router-dom'
import { ThemeToggle } from './theme-toggle'
import { cn } from '../lib/cn'

export function Nav() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn('px-3 py-1.5 rounded-md text-sm', isActive ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')
  return (
    <header className="border-b border-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-semibold tracking-tight">VerifyKit</Link>
        <nav className="flex items-center gap-2">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/verify" className={linkClass}>Try the demo</NavLink>
          <NavLink to="/docs" className={linkClass}>Docs</NavLink>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
