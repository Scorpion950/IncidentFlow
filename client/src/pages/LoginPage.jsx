import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import PasswordField from '../components/PasswordField'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { validateLoginForm } from '../utils/authValidation'
import { getSafeReturnPath } from '../utils/redirectUtils'

export default function LoginPage() {
  const {
    login,
    status,
    bootstrapError,
    sessionNotice,
    restoreSession,
    clearSessionNotice,
  } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submittingRef = useRef(false)

  const noticeText = sessionNotice || location.state?.notice || null

  const submitLogin = async () => {
    if (submittingRef.current) return

    clearSessionNotice()
    setFormError(null)

    const errors = validateLoginForm({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)

    try {
      await login({ email, password })
      const target = getSafeReturnPath(location.state?.from)
      navigate(target, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.kind === 'inactive') {
          setFormError({
            kind: 'inactive',
            message:
              'This account has been deactivated. Contact an administrator to restore access.',
          })
        } else if (error.kind === 'forbidden') {
          setFormError({
            kind: 'forbidden',
            message:
              error.message ||
              'You do not have permission to sign in with this request.',
          })
        } else if (error.kind === 'rate_limit') {
          setFormError({
            kind: 'rate_limit',
            message:
              error.message ||
              'Too many login attempts. Please wait a few minutes and try again.',
          })
        } else if (error.kind === 'network') {
          setFormError({
            kind: 'network',
            message: error.message,
          })
        } else if (error.kind === 'server') {
          setFormError({
            kind: 'server',
            message:
              error.message || 'Server error while signing in. Please try again.',
          })
        } else {
          setFormError({
            kind: error.kind,
            message: error.message || 'Invalid email or password.',
          })
        }
      } else {
        setFormError({
          kind: 'server',
          message: 'Unable to sign in right now. Please try again.',
        })
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitLogin()
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-cream)] text-[var(--color-plum)]">
      <Navbar />

      <main className="if-container flex flex-1 items-center justify-center py-12 sm:py-16">
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-7 shadow-xs sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
              ACCOUNT ACCESS
            </p>
            <Link
              to="/"
              className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum)] underline underline-offset-4 hover:opacity-75"
            >
              Back to home
            </Link>
          </div>

          <h1 className="mt-3 text-[38px] font-medium leading-tight text-[var(--color-plum)]">
            Sign in
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
            Sign in with your email and password to access your IncidentFlow
            workspace.
          </p>

          {status === 'error' && bootstrapError && !formError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#9E1C35]/30 bg-[var(--color-blush)] p-3.5 text-[14px] text-[var(--color-plum)]"
            >
              <p>{bootstrapError}</p>
              <button
                type="button"
                onClick={restoreSession}
                className="mt-2 font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-emerald)] underline underline-offset-4"
              >
                Retry connection
              </button>
            </div>
          )}

          {noticeText && !formError && (
            <div
              role="status"
              className="mt-5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-butter)]/55 p-3.5 text-[14px] text-[var(--color-plum)]"
            >
              {noticeText}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#9E1C35]/35 bg-[var(--color-blush)] p-3.5 text-[14px] text-[#7D1429]"
            >
              <p className="font-medium">{formError.message}</p>
              {(formError.kind === 'network' || formError.kind === 'server') && (
                <button
                  type="button"
                  onClick={submitLogin}
                  disabled={isSubmitting}
                  className="mt-2 inline-flex items-center rounded bg-white px-3 py-1 font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum)] shadow-xs hover:bg-[var(--color-cream)]"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
              >
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }))
                  }
                }}
                autoComplete="email"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? 'login-email-error' : undefined
                }
                placeholder="you@example.com"
                className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[15px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/60 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldErrors.email
                    ? 'border-[#9E1C35]'
                    : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
                }`}
              />
              {fieldErrors.email && (
                <p
                  id="login-email-error"
                  role="alert"
                  className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <PasswordField
              id="login-password"
              name="password"
              label="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }
              }}
              autoComplete="current-password"
              disabled={isSubmitting}
              error={fieldErrors.password}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-md bg-[var(--color-emerald)] px-6 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 border-t border-[var(--color-border)] pt-5 text-center text-[14px] text-[var(--color-plum-soft)]">
            New to IncidentFlow?{' '}
            <Link
              to="/register"
              className="font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:opacity-80"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}
