import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import BrandLogo from './BrandLogo'

export default function Navbar() {
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 h-[76px] border-b border-[var(--color-border)] bg-[var(--color-header)]">
      <div className="if-container flex h-full items-center">
        <Link
          to={isAuthenticated ? '/app' : '/'}
          className="inline-flex items-center no-underline"
          aria-label={isAuthenticated ? 'IncidentFlow dashboard' : 'IncidentFlow home'}
        >
          <BrandLogo size="md" />
        </Link>
      </div>
    </header>
  )
}
