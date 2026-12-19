import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../services/apiClient'
import { fetchUserDetails, updateManagedUser } from '../../services/userService'
import { formatLocalDateTime } from '../../utils/dateUtils'
import {
  DEVELOPER_SPECIALIZATIONS,
  formatRoleLabel,
  getAccountStatusBadgeClass,
  getAdminAccountManagementState,
  getInitials,
  getRoleBadgeClass,
} from '../../utils/userUtils'

export default function AccountManageModal({
  userId,
  initialUser,
  actorUser,
  onClose,
  onUpdated,
  onSessionInvalidated,
  returnFocusRef,
}) {
  const [account, setAccount] = useState(initialUser || null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedSpec, setSelectedSpec] = useState(
    initialUser?.specialization || '',
  )
  const [confirmToggle, setConfirmToggle] = useState(false)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const [blockedAssignmentHint, setBlockedAssignmentHint] = useState(false)

  const closeButtonRef = useRef(null)
  const abortControllerRef = useRef(null)
  const requestIdRef = useRef(0)
  const savingRef = useRef(false)

  const loadAccount = useCallback(async () => {
    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller
    const requestId = ++requestIdRef.current

    setLoading(true)
    setLoadError('')

    try {
      const response = await fetchUserDetails(userId, {
        signal: controller.signal,
      })
      if (requestId !== requestIdRef.current) return

      if (response?.user) {
        setAccount(response.user)
        setSelectedSpec(response.user.specialization || '')
      }
    } catch (error) {
      if (error?.name === 'AbortError' || requestId !== requestIdRef.current) {
        return
      }
      if (
        error instanceof ApiError &&
        (error.kind === 'unauthorized' || error.kind === 'inactive')
      ) {
        onSessionInvalidated(error)
        return
      }
      setLoadError(
        error?.message || 'Unable to load latest account details right now.',
      )
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [onSessionInvalidated, userId])

  useEffect(() => {
    closeButtonRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTarget = returnFocusRef?.current

    const timer = window.setTimeout(() => {
      void loadAccount()
    }, 0)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !savingRef.current) {
        event.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(timer)
      abortControllerRef.current?.abort()
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      focusTarget?.focus?.()
    }
  }, [loadAccount, onClose, returnFocusRef])

  const management = getAdminAccountManagementState(actorUser, account)
  const specUnchanged =
    !account || selectedSpec === (account.specialization || '')

  const handleSaveSpecialization = async (event) => {
    event.preventDefault()
    if (savingRef.current || !management.canEditSpecialization || specUnchanged) {
      return
    }

    savingRef.current = true
    setSaving(true)
    setActionError('')
    setActionNotice('')

    try {
      const response = await updateManagedUser(account.id, {
        specialization: selectedSpec,
      })

      if (response?.user) {
        const merged = {
          ...account,
          ...response.user,
          activeTicketCount: account.activeTicketCount,
        }
        setAccount(merged)
        setSelectedSpec(merged.specialization || '')
        setActionNotice(
          `Specialization updated to ${merged.specialization}. Existing assigned incidents remain unchanged.`,
        )
        onUpdated(merged)
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.kind === 'unauthorized' || error.kind === 'inactive')
      ) {
        onSessionInvalidated(error)
        return
      }
      setActionError(
        error?.message || 'Unable to update specialization right now.',
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const handleToggleAccountStatus = async () => {
    if (savingRef.current || !account || !management.canToggleStatus) {
      return
    }

    const nextActiveState = !account.isActive
    savingRef.current = true
    setSaving(true)
    setActionError('')
    setActionNotice('')
    setBlockedAssignmentHint(false)

    try {
      const response = await updateManagedUser(account.id, {
        isActive: nextActiveState,
      })

      if (response?.user) {
        const merged = {
          ...account,
          ...response.user,
          activeTicketCount: account.activeTicketCount,
        }
        setAccount(merged)
        setConfirmToggle(false)
        setActionNotice(
          nextActiveState
            ? `${merged.name}'s account is active again and can sign in.`
            : `${merged.name}'s account has been deactivated and active sessions have been revoked.`,
        )
        onUpdated(merged)
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.kind === 'unauthorized' || error.kind === 'inactive')
      ) {
        onSessionInvalidated(error)
        return
      }

      if (error instanceof ApiError && error.status === 409) {
        setBlockedAssignmentHint(true)
        setConfirmToggle(false)
        setActionError(
          error.message ||
            'Cannot deactivate developer while active incidents remain assigned.',
        )
        void loadAccount()
      } else {
        setActionError(
          error?.message || 'Unable to update account status right now.',
        )
      }
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const assignedTicketsActiveUrl = account
    ? `/app/tickets?assignedDeveloper=${encodeURIComponent(account.id)}&activeOnly=true`
    : '/app/tickets'
  const assignedTicketsAllUrl = account
    ? `/app/tickets?assignedDeveloper=${encodeURIComponent(account.id)}`
    : '/app/tickets'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={() => {
          if (!saving) onClose()
        }}
        className="fixed inset-0 bg-[var(--color-plum)]/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-account-title"
        className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-header)] p-6 shadow-xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-plum)] font-[family-name:var(--font-mono)] text-[14px] font-bold text-[var(--color-cream)]"
            >
              {getInitials(account?.name)}
            </div>
            <div className="min-w-0">
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
                ACCOUNT DETAILS
              </p>
              <h2
                id="manage-account-title"
                className="mt-0.5 truncate text-[22px] font-medium text-[var(--color-plum)]"
              >
                {account?.name || 'Team member'}
              </h2>
              <p className="truncate text-[13px] text-[var(--color-plum-soft)]">
                {account?.email}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close account details"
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

        <div className="mt-5 space-y-5">
          {loadError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadAccount}
                className="rounded bg-white px-3 py-1 text-[12px] font-semibold text-[var(--color-plum)] shadow-xs"
              >
                Retry
              </button>
            </div>
          ) : null}

          {actionNotice ? (
            <div
              role="status"
              className="rounded-lg border border-[var(--color-emerald)]/35 bg-[var(--color-emerald)]/10 px-4 py-3 text-[13px] font-medium text-[var(--color-emerald)]"
            >
              {actionNotice}
            </div>
          ) : null}

          {actionError ? (
            <div
              role="alert"
              className="space-y-2 rounded-lg border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
            >
              <p className="font-medium">{actionError}</p>
              {blockedAssignmentHint && account?.role === 'developer' ? (
                <div>
                  <Link
                    to={assignedTicketsActiveUrl}
                    className="inline-flex items-center font-semibold text-[var(--color-emerald)] underline underline-offset-2 hover:text-[var(--color-emerald-hover)]"
                  >
                    Open assigned active tickets to reassign
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          {account ? (
            <>
              <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/80 p-4 sm:grid-cols-2">
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                    Role
                  </dt>
                  <dd className="mt-1">
                    <span
                      className={`inline-flex items-center rounded px-2.5 py-0.5 text-[12px] font-semibold ${getRoleBadgeClass(account.role)}`}
                    >
                      {formatRoleLabel(account.role)}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                    Account status
                  </dt>
                  <dd className="mt-1">
                    <span
                      className={`inline-flex items-center rounded px-2.5 py-0.5 text-[12px] font-semibold ${getAccountStatusBadgeClass(account.isActive)}`}
                    >
                      {account.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                    Created
                  </dt>
                  <dd className="mt-1 text-[13px] text-[var(--color-plum)]">
                    {formatLocalDateTime(account.createdAt)}
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                    Last updated
                  </dt>
                  <dd className="mt-1 text-[13px] text-[var(--color-plum)]">
                    {formatLocalDateTime(account.updatedAt)}
                  </dd>
                </div>
              </dl>

              {account.role === 'developer' ? (
                <section className="rounded-xl border border-[var(--color-border)] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                        ASSIGNED WORKLOAD
                      </p>
                      <p className="mt-1 text-[15px] font-semibold text-[var(--color-plum)]">
                        {loading
                          ? 'Checking active incidents...'
                          : `${Number(account.activeTicketCount) || 0} active assigned ${
                              (Number(account.activeTicketCount) || 0) === 1
                                ? 'incident'
                                : 'incidents'
                            }`}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={assignedTicketsActiveUrl}
                        className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-cream)] px-3 text-[12px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter)]"
                      >
                        Active tickets
                      </Link>
                      <Link
                        to={assignedTicketsAllUrl}
                        className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-emerald)] transition-colors hover:bg-[var(--color-peach)]/35"
                      >
                        All assigned
                      </Link>
                    </div>
                  </div>
                </section>
              ) : null}

              {management.canEditSpecialization ? (
                <form
                  onSubmit={handleSaveSpecialization}
                  className="space-y-3 rounded-xl border border-[var(--color-border)] bg-white p-4"
                >
                  <div>
                    <label
                      htmlFor="manage-dev-specialization"
                      className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
                    >
                      Developer specialization
                    </label>
                    <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
                      Guides future assignment recommendations and does not reassign existing incidents.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <select
                      id="manage-dev-specialization"
                      value={selectedSpec}
                      onChange={(event) => {
                        setSelectedSpec(event.target.value)
                        setActionError('')
                        setActionNotice('')
                      }}
                      disabled={saving}
                      className="h-10 flex-1 rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[14px] text-[var(--color-plum)] disabled:opacity-60"
                    >
                      {DEVELOPER_SPECIALIZATIONS.map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      disabled={saving || specUnchanged}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {saving ? 'Saving...' : 'Save specialization'}
                    </button>
                  </div>
                </form>
              ) : null}

              <section className="rounded-xl border border-[var(--color-border)] bg-white p-4">
                <h3 className="font-[family-name:var(--font-sans)] text-[14px] font-semibold text-[var(--color-plum)]">
                  Account access
                </h3>

                {management.isSelf || management.targetIsAdmin ? (
                  <p className="mt-1.5 text-[13px] text-[var(--color-plum-soft)]">
                    {management.restrictionReason}
                  </p>
                ) : management.deactivationBlockedByWorkload ? (
                  <div className="mt-2 space-y-2.5 rounded-lg border border-amber-300 bg-[#FFF9EC] p-3.5 text-[13px] text-[#7A4300]">
                    <p>{management.restrictionReason}</p>
                    <Link
                      to={assignedTicketsActiveUrl}
                      className="inline-flex items-center font-semibold text-[var(--color-emerald)] underline underline-offset-2 hover:text-[var(--color-emerald-hover)]"
                    >
                      Open assigned active tickets to reassign
                    </Link>
                  </div>
                ) : (
                  <div className="mt-2 space-y-3">
                    <p className="text-[13px] text-[var(--color-plum-soft)]">
                      {account.isActive
                        ? 'Deactivating revokes active sessions and prevents login while preserving incident history.'
                        : 'Reactivating restores login eligibility. The user will need to sign in again.'}
                    </p>

                    {!confirmToggle ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmToggle(true)
                          setActionError('')
                          setActionNotice('')
                        }}
                        disabled={saving || loading}
                        className={`inline-flex h-10 items-center justify-center rounded-md px-4 text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                          account.isActive
                            ? 'border border-[#9E1C35]/40 bg-[#FFF5F6] text-[#7D1429] hover:bg-[#F6D5D9]/50'
                            : 'bg-[var(--color-emerald)] text-white hover:bg-[var(--color-emerald-hover)]'
                        }`}
                      >
                        {account.isActive
                          ? 'Deactivate account'
                          : 'Reactivate account'}
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-cream)] p-3">
                        <span className="text-[13px] font-medium text-[var(--color-plum)]">
                          {account.isActive
                            ? `Deactivate ${account.name}?`
                            : `Reactivate ${account.name}?`}
                        </span>
                        <div className="ml-auto flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmToggle(false)}
                            disabled={saving}
                            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/35 disabled:opacity-60"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleToggleAccountStatus}
                            disabled={saving}
                            className={`inline-flex h-9 items-center justify-center rounded-md px-3.5 text-[12px] font-semibold text-white disabled:opacity-60 ${
                              account.isActive
                                ? 'bg-[#9E1C35] hover:bg-[#7D1429]'
                                : 'bg-[var(--color-emerald)] hover:bg-[var(--color-emerald-hover)]'
                            }`}
                          >
                            {saving
                              ? 'Updating...'
                              : account.isActive
                                ? 'Confirm deactivation'
                                : 'Confirm reactivation'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
