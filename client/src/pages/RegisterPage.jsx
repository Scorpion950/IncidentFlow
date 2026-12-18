import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import PasswordField from '../components/PasswordField'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { validateRegisterForm } from '../utils/authValidation'
import { getSafeReturnPath } from '../utils/redirectUtils'

export default function RegisterPage() {
  const { register, status, bootstrapError, restoreSession } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submittingRef = useRef(false)

  const submitRegistration = async () => {
    if (submittingRef.current) return

    setFormError(null)

    const errors = validateRegisterForm({ name, email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)

    try {
      await register({ name, email, password })
      const target = getSafeReturnPath(location.state?.from)
      navigate(target, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.kind === 'duplicate') {
          setFieldErrors((prev) => ({
            ...prev,
            email: error.message || 'An account with this email already exists',
          }))
          setFormError({
            kind: 'duplicate',
            message:
              'An account with this email already exists. Sign in instead.',
          })
        } else if (error.kind === 'rate_limit') {
          setFormError({
            kind: 'rate_limit',
            message:
              error.message ||
              'Too many requests. Please wait a few minutes and try again.',
          })
        } else if (error.kind === 'network') {
          setFormError({
            kind: 'network',
            message: error.message,
          })
        } else {
          setFormError({
            kind: error.kind,
            message:
              error.message || 'Could not create your account. Check your inputs.',
          })
        }
      } else {
        setFormError({
          kind: 'server',
          message: 'Unable to create your account right now. Please try again.',
        })
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitRegistration()
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-cream)] text-[var(--color-plum)]">
      <Navbar />

      <main className="if-container flex flex-1 items-center justify-center py-12 sm:py-16">
        <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-7 shadow-xs sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
              REPORTER SIGN UP
            </p>
            <Link
              to="/"
              className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum)] underline underline-offset-4 hover:opacity-75"
            >
              Back to home
            </Link>
          </div>

          <h1 className="mt-3 text-[38px] font-medium leading-tight text-[var(--color-plum)]">
            Create account
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
            Register a reporter account to submit incidents and follow public
            resolution updates.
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

          {formError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#9E1C35]/35 bg-[var(--color-blush)] p-3.5 text-[14px] text-[#7D1429]"
            >
              <p className="font-medium">{formError.message}</p>
              {formError.kind === 'duplicate' && (
                <Link
                  to="/login"
                  className="mt-2 inline-block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-emerald)] underline underline-offset-4"
                >
                  Go to sign in
                </Link>
              )}
              {formError.kind === 'network' && (
                <button
                  type="button"
                  onClick={submitRegistration}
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
                htmlFor="register-name"
                className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
              >
                Full name
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: undefined }))
                  }
                }}
                autoComplete="name"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? 'register-name-error' : 'register-name-help'
                }
                placeholder="Aarav Sharma"
                className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[15px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/60 disabled:cursor-not-allowed disabled:opacity-60 ${
                  fieldErrors.name
                    ? 'border-[#9E1C35]'
                    : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
                }`}
              />
              <p
                id="register-name-help"
                className="mt-1.5 text-[12px] text-[var(--color-plum-muted)]"
              >
                Between 2 and 80 characters.
              </p>
              {fieldErrors.name && (
                <p
                  id="register-name-error"
                  role="alert"
                  className="mt-1 text-[13px] font-medium text-[#9E1C35]"
                >
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
              >
                Email
              </label>
              <input
                id="register-email"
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
                  fieldErrors.email ? 'register-email-error' : undefined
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
                  id="register-email-error"
                  role="alert"
                  className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <PasswordField
              id="register-password"
              name="password"
              label="Password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }))
                }
              }}
              autoComplete="new-password"
              disabled={isSubmitting}
              helperText="Minimum 8 characters, maximum 72 UTF-8 bytes."
              error={fieldErrors.password}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-md bg-[var(--color-emerald)] px-6 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 border-t border-[var(--color-border)] pt-5 text-center text-[14px] text-[var(--color-plum-soft)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:opacity-80"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}
