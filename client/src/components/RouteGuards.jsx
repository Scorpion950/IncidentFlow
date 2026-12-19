import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { getSafeReturnPath } from '../utils/redirectUtils'
import BrandLogo from './BrandLogo'

function SessionLoadingView() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-cream)] px-4 text-[var(--color-plum)]">
      <div className="text-center">
        <BrandLogo size="md" className="justify-center" />
        <p className="mt-3 font-[family-name:var(--font-mono)] text-[12px] uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
          Checking session...
        </p>
      </div>
    </div>
  )
}

function ServerUnreachableView({ error, onRetry }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-cream)] px-4 text-[var(--color-plum)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-8 text-center shadow-xs">
        <div className="flex justify-center">
          <BrandLogo size="sm" />
        </div>
        <p className="mt-4 font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
          CONNECTION ISSUE
        </p>
        <h1 className="mt-2 text-[32px] font-medium text-[var(--color-plum)]">
          Server unreachable
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
          {error ||
            'Unable to reach the IncidentFlow API. Check that the backend server is running and try again.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
          >
            Retry
          </button>
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}

export function HomeOrWorkspaceRoute({ children }) {
  const { status } = useAuth()

  if (status === 'loading') {
    return <SessionLoadingView />
  }

  if (status === 'authenticated') {
    return <Navigate to="/app" replace />
  }

  return children
}

export function GuestOnlyRoute({ children }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <SessionLoadingView />
  }

  if (status === 'authenticated') {
    const target = getSafeReturnPath(location.state?.from)
    return <Navigate to={target} replace />
  }

  return children
}

export function ProtectedRoute({ children }) {
  const { status, bootstrapError, sessionNotice, restoreSession } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <SessionLoadingView />
  }

  if (status === 'error') {
    return (
      <ServerUnreachableView
        error={bootstrapError}
        onRetry={restoreSession}
      />
    )
  }

  if (status === 'unauthenticated') {
    const currentPath = `${location.pathname}${location.search}${location.hash}`
    const safeReturn = getSafeReturnPath(currentPath)

    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: safeReturn,
          notice:
            sessionNotice || 'Please sign in to access your IncidentFlow workspace.',
        }}
      />
    )
  }

  return children
}

export function RoleProtectedRoute({ allowedRoles = [], children }) {
  const { user, status, bootstrapError, sessionNotice, restoreSession } =
    useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <SessionLoadingView />
  }

  if (status === 'error') {
    return (
      <ServerUnreachableView
        error={bootstrapError}
        onRetry={restoreSession}
      />
    )
  }

  if (status === 'unauthenticated') {
    const currentPath = `${location.pathname}${location.search}${location.hash}`
    const safeReturn = getSafeReturnPath(currentPath)

    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: safeReturn,
          notice:
            sessionNotice || 'Please sign in to access your IncidentFlow workspace.',
        }}
      />
    )
  }

  if (!allowedRoles.includes(user?.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-cream)] px-4 text-[var(--color-plum)]">
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-8 text-center shadow-xs">
          <div className="flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <p className="mt-4 font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[#7D1429]">
            403 • ACCESS RESTRICTED
          </p>
          <h1 className="mt-2 text-[32px] font-medium text-[var(--color-plum)]">
            Administrator access required
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
            Your current account role does not permit access to Team management.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/app"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
            >
              Back to dashboard
            </Link>
            <Link
              to="/app/tickets"
              className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-5 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
            >
              Browse tickets
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children
}
