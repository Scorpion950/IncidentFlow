import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../services/apiClient'
import { createDeveloperAccount } from '../../services/userService'
import {
  DEVELOPER_SPECIALIZATIONS,
  validateAddDeveloperForm,
} from '../../utils/userUtils'
import PasswordField from '../PasswordField'

export default function AddDeveloperModal({
  onClose,
  onCreated,
  onSessionInvalidated,
  returnFocusRef,
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nameInputRef = useRef(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    nameInputRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTarget = returnFocusRef?.current

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submittingRef.current) {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      focusTarget?.focus?.()
    }
  }, [onClose, returnFocusRef])

  const clearFieldError = (field) => {
    if (!fieldErrors[field]) return
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submittingRef.current) return

    setFormError('')

    const errors = validateAddDeveloperForm({
      name,
      email,
      password,
      confirmPassword,
      specialization,
    })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      return
    }

    submittingRef.current = true
    setSubmitting(true)

    try {
      const response = await createDeveloperAccount({
        name,
        email,
        password,
        specialization,
      })

      setPassword('')
      setConfirmPassword('')
      onCreated(response?.user)
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.kind === 'unauthorized' || error.kind === 'inactive')
      ) {
        setPassword('')
        setConfirmPassword('')
        onSessionInvalidated(error)
        return
      }

      if (error instanceof ApiError && error.kind === 'duplicate') {
        const message =
          error.message || 'An account with this email already exists'
        setFieldErrors((prev) => ({ ...prev, email: message }))
        setFormError(message)
      } else {
        setFormError(
          error?.message ||
            'Unable to create developer account. Check your inputs and try again.',
        )
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={() => {
          if (!submitting) onClose()
        }}
        className="fixed inset-0 bg-[var(--color-plum)]/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-developer-title"
        className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
              TEAM PROVISIONING
            </p>
            <h2
              id="add-developer-title"
              className="mt-1 text-[24px] font-medium text-[var(--color-plum)]"
            >
              Add developer
            </h2>
            <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
              Create a developer account ready to investigate and resolve assigned incidents.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close add developer dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:opacity-50"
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

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] font-medium text-[#7D1429]"
            >
              {formError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="dev-name"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Full name
            </label>
            <input
              ref={nameInputRef}
              id="dev-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                clearFieldError('name')
              }}
              autoComplete="name"
              placeholder="e.g. Priya Nair"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'dev-name-error' : undefined}
              className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[15px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/70 disabled:cursor-not-allowed disabled:opacity-60 ${
                fieldErrors.name
                  ? 'border-[#9E1C35]'
                  : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
              }`}
            />
            {fieldErrors.name ? (
              <p
                id="dev-name-error"
                role="alert"
                className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
              >
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="dev-email"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Email address
            </label>
            <input
              id="dev-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                clearFieldError('email')
              }}
              autoComplete="off"
              placeholder="developer@company.com"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'dev-email-error' : undefined}
              className={`mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-[15px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/70 disabled:cursor-not-allowed disabled:opacity-60 ${
                fieldErrors.email
                  ? 'border-[#9E1C35]'
                  : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
              }`}
            />
            {fieldErrors.email ? (
              <p
                id="dev-email-error"
                role="alert"
                className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
              >
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="dev-specialization"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Specialization
            </label>
            <select
              id="dev-specialization"
              name="specialization"
              value={specialization}
              onChange={(event) => {
                setSpecialization(event.target.value)
                clearFieldError('specialization')
              }}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.specialization)}
              aria-describedby={
                fieldErrors.specialization
                  ? 'dev-specialization-error'
                  : undefined
              }
              className={`mt-1.5 h-11 w-full rounded-md border bg-white px-3.5 text-[15px] text-[var(--color-plum)] disabled:cursor-not-allowed disabled:opacity-60 ${
                fieldErrors.specialization
                  ? 'border-[#9E1C35]'
                  : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
              }`}
            >
              <option value="">Select specialization...</option>
              {DEVELOPER_SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
            {fieldErrors.specialization ? (
              <p
                id="dev-specialization-error"
                role="alert"
                className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
              >
                {fieldErrors.specialization}
              </p>
            ) : null}
          </div>

          <PasswordField
            id="dev-password"
            name="password"
            label="Initial password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              clearFieldError('password')
              if (
                fieldErrors.confirmPassword &&
                event.target.value === confirmPassword
              ) {
                clearFieldError('confirmPassword')
              }
            }}
            autoComplete="new-password"
            helperText="At least 8 characters and no more than 72 UTF-8 bytes."
            error={fieldErrors.password}
            disabled={submitting}
          />

          <PasswordField
            id="dev-confirm-password"
            name="confirmPassword"
            label="Confirm password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              clearFieldError('confirmPassword')
            }}
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
            disabled={submitting}
          />

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--color-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Creating developer...' : 'Create developer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
