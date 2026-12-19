import { useEffect, useRef, useState } from 'react'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { validateNameField } from '../utils/authValidation'
import { formatLocalDateTime } from '../utils/dateUtils'
import {
  formatRoleLabel,
  getAccountStatusBadgeClass,
  getInitials,
  getRoleBadgeClass,
} from '../utils/userUtils'

function ProfileContent({ user, updateProfileName, handleSessionInvalidated }) {
  const [isEditing, setIsEditing] = useState(false)
  const [nameInput, setNameInput] = useState(user?.name || '')
  const [fieldError, setFieldError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const nameInputRef = useRef(null)
  const editButtonRef = useRef(null)
  const savingRef = useRef(false)

  const currentName = user?.name || ''
  const isDirty = isEditing && nameInput.trim() !== currentName.trim()

  useEffect(() => {
    if (!isDirty) return undefined

    const handleBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  const startEditing = () => {
    setNameInput(user?.name || '')
    setFieldError('')
    setSubmitError('')
    setSuccessMessage('')
    setConfirmDiscard(false)
    setIsEditing(true)
    window.setTimeout(() => {
      nameInputRef.current?.focus()
    }, 0)
  }

  const discardAndExitEdit = () => {
    setNameInput(user?.name || '')
    setFieldError('')
    setSubmitError('')
    setConfirmDiscard(false)
    setIsEditing(false)
    window.setTimeout(() => {
      editButtonRef.current?.focus()
    }, 0)
  }

  const handleCancelClick = () => {
    if (saving) return
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    discardAndExitEdit()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (savingRef.current) return

    setFieldError('')
    setSubmitError('')
    setSuccessMessage('')

    const error = validateNameField(nameInput)
    if (error) {
      setFieldError(error)
      return
    }

    const trimmed = nameInput.trim()
    if (trimmed === currentName.trim()) {
      setIsEditing(false)
      setConfirmDiscard(false)
      return
    }

    savingRef.current = true
    setSaving(true)

    try {
      const updatedUser = await updateProfileName(trimmed)
      setNameInput(updatedUser?.name || trimmed)
      setIsEditing(false)
      setConfirmDiscard(false)
      setSuccessMessage('Your display name has been updated.')
      window.setTimeout(() => {
        editButtonRef.current?.focus()
      }, 0)
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.kind === 'unauthorized' || err.kind === 'inactive')
      ) {
        handleSessionInvalidated(err)
        return
      }
      setSubmitError(
        err?.message || 'Unable to update your display name right now.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-[var(--color-emerald)]/35 bg-[var(--color-emerald)]/10 px-4 py-3 text-[13px] font-medium text-[var(--color-emerald)]"
        >
          {successMessage}
        </div>
      ) : null}

      {/* Account identity header card */}
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--color-plum)] font-[family-name:var(--font-mono)] text-[20px] font-bold text-[var(--color-cream)]"
            >
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
                SIGNED-IN ACCOUNT
              </p>
              <h2 className="mt-0.5 truncate text-[26px] font-medium leading-tight text-[var(--color-plum)]">
                {user?.name || 'Member'}
              </h2>
              <p className="mt-0.5 truncate text-[14px] text-[var(--color-plum-soft)]">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <span
              className={`inline-flex items-center rounded px-2.5 py-1 text-[12px] font-semibold ${getRoleBadgeClass(user?.role)}`}
            >
              {formatRoleLabel(user?.role)}
            </span>
            {typeof user?.isActive === 'boolean' ? (
              <span
                className={`inline-flex items-center rounded px-2.5 py-1 text-[12px] font-semibold ${getAccountStatusBadgeClass(user.isActive)}`}
              >
                {user.isActive ? 'Active' : 'Deactivated'}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editable display name */}
        <section
          aria-labelledby="profile-name-heading"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-6 shadow-xs lg:col-span-6"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
            <div>
              <h3
                id="profile-name-heading"
                className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
              >
                Display name
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
                Shown across ticket reports, comments, and workspace greetings.
              </p>
            </div>

            {!isEditing ? (
              <button
                ref={editButtonRef}
                type="button"
                onClick={startEditing}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[12px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter)]"
              >
                Edit name
              </button>
            ) : null}
          </div>

          {!isEditing ? (
            <div className="mt-4">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                Full name
              </p>
              <p className="mt-1 text-[16px] font-medium text-[var(--color-plum)]">
                {user?.name || '—'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
              {submitError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] font-medium text-[#7D1429]"
                >
                  {submitError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
                >
                  Full name
                </label>
                <input
                  ref={nameInputRef}
                  id="profile-display-name"
                  name="name"
                  type="text"
                  value={nameInput}
                  onChange={(event) => {
                    setNameInput(event.target.value)
                    setFieldError('')
                    setSubmitError('')
                    setConfirmDiscard(false)
                  }}
                  disabled={saving}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={
                    fieldError ? 'profile-name-error' : 'profile-name-helper'
                  }
                  className={`mt-1.5 h-11 w-full rounded-md border bg-white px-3.5 text-[15px] text-[var(--color-plum)] disabled:cursor-not-allowed disabled:opacity-60 ${
                    fieldError
                      ? 'border-[#9E1C35]'
                      : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
                  }`}
                />
                <p
                  id="profile-name-helper"
                  className="mt-1.5 text-[12px] text-[var(--color-plum-muted)]"
                >
                  Must be between 2 and 80 characters.
                </p>
                {fieldError ? (
                  <p
                    id="profile-name-error"
                    role="alert"
                    className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
                  >
                    {fieldError}
                  </p>
                ) : null}
              </div>

              {confirmDiscard ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-[#FFF9EC] px-3.5 py-2.5 text-[13px] text-[#7A4300]"
                >
                  <span>Discard your unsaved display name change?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(false)}
                      className="rounded border border-[var(--color-border-strong)] bg-white px-2.5 py-1 text-[12px] font-semibold text-[var(--color-plum)]"
                    >
                      Keep editing
                    </button>
                    <button
                      type="button"
                      onClick={discardAndExitEdit}
                      className="rounded bg-[#7A4300] px-2.5 py-1 text-[12px] font-semibold text-white"
                    >
                      Discard
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCancelClick}
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Read-only account metadata */}
        <section
          aria-labelledby="profile-details-heading"
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-6 shadow-xs lg:col-span-6"
        >
          <div className="border-b border-[var(--color-border)] pb-3">
            <h3
              id="profile-details-heading"
              className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
            >
              Account details
            </h3>
            <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
              Role, email, and access status are managed by your organization administrator.
            </p>
          </div>

          <dl className="mt-4 space-y-3.5 text-[14px]">
            <div className="flex flex-col justify-between gap-1 border-b border-[var(--color-border)] pb-3 sm:flex-row sm:items-center">
              <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                Email address
              </dt>
              <dd className="break-all font-medium text-[var(--color-plum)]">
                {user?.email || '—'}
              </dd>
            </div>

            <div className="flex flex-col justify-between gap-1 border-b border-[var(--color-border)] pb-3 sm:flex-row sm:items-center">
              <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                Role
              </dt>
              <dd className="font-medium text-[var(--color-plum)]">
                {formatRoleLabel(user?.role)}
              </dd>
            </div>

            {user?.role === 'developer' ? (
              <div className="flex flex-col justify-between gap-1 border-b border-[var(--color-border)] pb-3 sm:flex-row sm:items-center">
                <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                  Specialization
                </dt>
                <dd className="font-medium text-[var(--color-plum)]">
                  {user?.specialization || '—'}
                </dd>
              </div>
            ) : null}

            <div className="flex flex-col justify-between gap-1 border-b border-[var(--color-border)] pb-3 sm:flex-row sm:items-center">
              <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                Account status
              </dt>
              <dd className="font-medium text-[var(--color-plum)]">
                {user?.isActive === false ? 'Deactivated' : 'Active'}
              </dd>
            </div>

            {user?.createdAt ? (
              <div className="flex flex-col justify-between gap-1 border-b border-[var(--color-border)] pb-3 sm:flex-row sm:items-center">
                <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                  Account created
                </dt>
                <dd className="text-[var(--color-plum-soft)]">
                  {formatLocalDateTime(user.createdAt)}
                </dd>
              </div>
            ) : null}

            {user?.updatedAt ? (
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <dt className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                  Last updated
                </dt>
                <dd className="text-[var(--color-plum-soft)]">
                  {formatLocalDateTime(user.updatedAt)}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { user, updateProfileName, handleSessionInvalidated } = useAuth()

  return (
    <WorkspaceLayout
      title="Profile"
      subtitle="Review your account information and update your display name."
    >
      <ProfileContent
        key={user?.id || 'profile'}
        user={user}
        updateProfileName={updateProfileName}
        handleSessionInvalidated={handleSessionInvalidated}
      />
    </WorkspaceLayout>
  )
}
