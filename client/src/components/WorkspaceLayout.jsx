import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { formatRoleLabel } from '../utils/userUtils'
import BrandLogo from './BrandLogo'

function getWorkspaceNavItems(role) {
  if (role === 'admin') {
    return [
      { id: 'dashboard', label: 'Dashboard', to: '/app' },
      { id: 'tickets', label: 'All tickets', to: '/app/tickets' },
      { id: 'report-incident', label: 'Report incident', to: '/app/tickets/new' },
      { id: 'team', label: 'Team', to: '/app/team' },
      { id: 'profile', label: 'Profile', to: '/app/profile' },
    ]
  }

  if (role === 'developer') {
    return [
      { id: 'dashboard', label: 'Dashboard', to: '/app' },
      {
        id: 'assigned-to-me',
        label: 'Assigned to me',
        to: '/app/tickets?view=assigned',
      },
      {
        id: 'reported-by-me',
        label: 'Reported by me',
        to: '/app/tickets?view=reported',
      },
      { id: 'report-incident', label: 'Report incident', to: '/app/tickets/new' },
      { id: 'profile', label: 'Profile', to: '/app/profile' },
    ]
  }

  return [
    { id: 'dashboard', label: 'Dashboard', to: '/app' },
    { id: 'my-tickets', label: 'My tickets', to: '/app/tickets' },
    { id: 'report-incident', label: 'Report incident', to: '/app/tickets/new' },
    { id: 'profile', label: 'Profile', to: '/app/profile' },
  ]
}

export default function WorkspaceLayout({
  title,
  subtitle,
  children,
}) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  const menuButtonRef = useRef(null)
  const drawerRef = useRef(null)
  const closeButtonRef = useRef(null)
  const wasDrawerOpenRef = useRef(false)
  const logoutInFlightRef = useRef(false)

  const navItems = getWorkspaceNavItems(user?.role)
  const currentSearchParams = new URLSearchParams(location.search)
  const currentTicketView = currentSearchParams.get('view') || ''
  const backToState =
    typeof location.state?.backTo === 'string' ? location.state.backTo : ''
  const backToQuery = backToState.includes('?') ? backToState.split('?')[1] : ''
  const backToView = backToQuery
    ? new URLSearchParams(backToQuery).get('view') || ''
    : ''

  useEffect(() => {
    if (drawerOpen) {
      wasDrawerOpenRef.current = true
      closeButtonRef.current?.focus()
    } else if (wasDrawerOpenRef.current) {
      wasDrawerOpenRef.current = false
      menuButtonRef.current?.focus()
    }
  }, [drawerOpen])

  useEffect(() => {
    if (!drawerOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDrawerOpen(false)
        return
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return

        const first = focusables[0]
        const last = focusables[focusables.length - 1]

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [drawerOpen])

  const handleSignOut = async () => {
    if (logoutInFlightRef.current) return

    logoutInFlightRef.current = true
    setIsLoggingOut(true)
    setLogoutError(null)

    try {
      await logout()
      setDrawerOpen(false)
      navigate('/', { replace: true })
    } catch (error) {
      setLogoutError(
        error?.message ||
          'Could not clear your session with the server. Please try again.',
      )
    } finally {
      logoutInFlightRef.current = false
      setIsLoggingOut(false)
    }
  }

  const renderSidebarContent = ({ onNavigate } = {}) => (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <Link
          to="/app"
          onClick={onNavigate}
          className="inline-flex items-center no-underline"
          aria-label="IncidentFlow workspace overview"
        >
          <BrandLogo size="sm" />
        </Link>

        <nav aria-label="Workspace navigation" className="mt-6 space-y-1">
          {navItems.map((item) => {
            let isActive = false
            if (item.to === '/app') {
              isActive = location.pathname === '/app'
            } else if (item.to === '/app/tickets/new') {
              isActive = location.pathname === '/app/tickets/new'
            } else if (item.to === '/app/tickets?view=assigned') {
              isActive =
                (location.pathname === '/app/tickets' &&
                  currentTicketView === 'assigned') ||
                (location.pathname.startsWith('/app/tickets/') &&
                  location.pathname !== '/app/tickets/new' &&
                  backToView === 'assigned')
            } else if (item.to === '/app/tickets?view=reported') {
              isActive =
                (location.pathname === '/app/tickets' &&
                  currentTicketView !== 'assigned') ||
                (location.pathname.startsWith('/app/tickets/') &&
                  location.pathname !== '/app/tickets/new' &&
                  backToView !== 'assigned')
            } else if (item.to === '/app/tickets') {
              isActive =
                location.pathname === '/app/tickets' ||
                (location.pathname.startsWith('/app/tickets/') &&
                  location.pathname !== '/app/tickets/new')
            } else {
              isActive =
                location.pathname === item.to ||
                location.pathname.startsWith(`${item.to}/`)
            }
            return (
              <Link
                key={item.id}
                to={item.to}
                onClick={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-[14px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--color-butter)] font-semibold text-[var(--color-plum)]'
                    : 'text-[var(--color-plum-soft)] hover:bg-[var(--color-peach)]/40 hover:text-[var(--color-plum)]'
                }`}
              >
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--color-border)] pt-4">
        <div className="rounded-lg bg-[var(--color-cream)] p-3">
          <p className="truncate text-[14px] font-semibold text-[var(--color-plum)]">
            {user?.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded bg-[var(--color-emerald)] px-2 py-0.5 text-[11px] font-semibold text-white">
              {formatRoleLabel(user?.role)}
            </span>
            {user?.specialization && (
              <span className="truncate text-[12px] text-[var(--color-plum-muted)]">
                {user.specialization}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={isLoggingOut}
          className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/45 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoggingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--color-cream)] text-[var(--color-plum)] md:flex">
      {/* Compact desktop navigation sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className="hidden w-60 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-header)] p-5 md:sticky md:top-0 md:flex md:h-screen md:flex-col"
      >
        {renderSidebarContent()}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact mobile sticky top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-header)] px-4 md:hidden">
          <Link
            to="/app"
            className="inline-flex min-w-0 items-center no-underline"
            aria-label="IncidentFlow workspace overview"
          >
            <BrandLogo size="sm" />
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="workspace-mobile-drawer"
            aria-label="Open workspace navigation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)]"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3 5.5H17M3 10H17M3 14.5H17"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        {/* Mobile navigation drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[var(--color-plum)]/35"
            />
            <div
              id="workspace-mobile-drawer"
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Workspace navigation"
              className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-lg"
            >
              <div className="mb-3 flex justify-end">
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close workspace navigation"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)]"
                >
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M5 5L15 15M15 5L5 15"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {renderSidebarContent({
                  onNavigate: () => setDrawerOpen(false),
                })}
              </div>
            </div>
          </div>
        )}

        {/* Main workspace content */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[28px] font-medium leading-tight text-[var(--color-plum)] sm:text-[34px]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-[14px] text-[var(--color-plum-soft)] sm:text-[15px]">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[13px] md:hidden">
              <span className="font-medium text-[var(--color-plum)]">
                {user?.name}
              </span>
              <span className="rounded bg-[var(--color-emerald)] px-2 py-0.5 text-[11px] font-semibold text-white">
                {formatRoleLabel(user?.role)}
              </span>
            </div>
          </div>

          {logoutError && (
            <div
              role="alert"
              className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9E1C35]/35 bg-[var(--color-blush)] p-3.5 text-[14px] text-[#7D1429]"
            >
              <p className="font-medium">{logoutError}</p>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isLoggingOut}
                className="rounded bg-white px-3 py-1 text-[12px] font-semibold text-[var(--color-plum)] shadow-xs"
              >
                Retry sign out
              </button>
            </div>
          )}

          <div className="mt-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
