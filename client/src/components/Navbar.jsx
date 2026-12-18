import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function IncidentFlowMark() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M16 4C9.373 4 4 9.373 4 16C4 22.627 9.373 28 16 28C21.5 28 26.134 24.298 27.552 19.25"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M11.5 16.2L14.8 19.5L22.5 11.2"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="9" r="2.2" fill="currentColor" />
    </svg>
  )
}

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const routeKey = `${location.pathname}${location.hash}`
  const [openRouteKey, setOpenRouteKey] = useState(null)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const menuOpen = openRouteKey === routeKey

  useEffect(() => {
    if (!menuOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenRouteKey(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const handleSignOut = async () => {
    if (isLoggingOut) return
    setIsLoggingOut(true)
    try {
      await logout()
      setOpenRouteKey(null)
      navigate('/', { replace: true })
    } catch {
      // Failed logout keeps session intact; workspace view surfaces retry.
    } finally {
      setIsLoggingOut(false)
    }
  }

  const navLinkClass =
    'font-[family-name:var(--font-mono)] text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum)] transition-opacity hover:opacity-70'

  return (
    <header className="sticky top-0 z-40 h-[76px] border-b border-[var(--color-border)] bg-[var(--color-header)]">
      <div className="if-container flex h-full items-center justify-between gap-4">
        <Link
          to={isAuthenticated ? '/app' : '/'}
          className="inline-flex items-center gap-2.5 text-[var(--color-plum)] no-underline"
          aria-label="IncidentFlow home"
        >
          <IncidentFlowMark />
          <span className="font-[family-name:var(--font-display)] text-[22px] font-bold tracking-tight">
            IncidentFlow
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 md:flex"
        >
          {isAuthenticated ? (
            <>
              <Link to="/app" className={navLinkClass}>
                Workspace
              </Link>
              <span className="font-[family-name:var(--font-mono)] text-[12px] uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                {user?.name} ({user?.role})
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isLoggingOut}
                className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-butter)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter-hover)] disabled:opacity-60"
              >
                {isLoggingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </>
          ) : (
            <>
              <a href="/#how-it-works" className={navLinkClass}>
                How it works
              </a>
              <a href="/#faq" className={navLinkClass}>
                FAQ
              </a>
              <Link to="/login" className={navLinkClass}>
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-butter)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter-hover)]"
              >
                Create account
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] text-[var(--color-plum)] md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() =>
            setOpenRouteKey((prev) => (prev === routeKey ? null : routeKey))
          }
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            {menuOpen ? (
              <path
                d="M5 5L15 15M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M3 5.5H17M3 10H17M3 14.5H17"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-primary-menu"
          className="border-b border-[var(--color-border)] bg-[var(--color-header)] shadow-sm md:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="if-container flex flex-col gap-3 py-5"
          >
            {isAuthenticated ? (
              <>
                <Link
                  to="/app"
                  onClick={() => setOpenRouteKey(null)}
                  className={`${navLinkClass} py-2`}
                >
                  Workspace ({user?.role})
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isLoggingOut}
                  className="mt-1 inline-flex h-11 items-center justify-center rounded-md bg-[var(--color-butter)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] disabled:opacity-60"
                >
                  {isLoggingOut ? 'Signing out...' : 'Sign out'}
                </button>
              </>
            ) : (
              <>
                <a
                  href="/#how-it-works"
                  onClick={() => setOpenRouteKey(null)}
                  className={`${navLinkClass} py-2`}
                >
                  How it works
                </a>
                <a
                  href="/#faq"
                  onClick={() => setOpenRouteKey(null)}
                  className={`${navLinkClass} py-2`}
                >
                  FAQ
                </a>
                <Link
                  to="/login"
                  onClick={() => setOpenRouteKey(null)}
                  className={`${navLinkClass} py-2`}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpenRouteKey(null)}
                  className="mt-1 inline-flex h-11 items-center justify-center rounded-md bg-[var(--color-butter)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
