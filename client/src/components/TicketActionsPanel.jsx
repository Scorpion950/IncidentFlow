import { useEffect, useMemo, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { searchActiveDevelopers } from '../services/ticketService'
import {
  buildStatusTransitionPayload,
  canManageAdminTicketControls,
  canUnassignTicket,
  getAvailableStatusTransitions,
  getLifecycleStatusNote,
  getTicketAssigneeId,
  validateAssignmentChoice,
  validateCategoryChoice,
  validatePriorityChoice,
  validateStatusTransitionFields,
} from '../utils/ticketActionUtils'
import {
  ISSUE_CATEGORIES,
  TICKET_FIELD_LIMITS,
  TICKET_PRIORITIES,
} from '../utils/ticketConstants'

function getTransitionButtonClass(tone) {
  if (tone === 'plum') {
    return 'bg-[var(--color-plum)] text-[var(--color-cream)] hover:bg-[var(--color-plum-soft)]'
  }
  if (tone === 'secondary') {
    return 'border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40'
  }
  return 'bg-[var(--color-emerald)] text-white hover:bg-[var(--color-emerald-hover)]'
}

function ManualActiveDeveloperChooser({
  ticket,
  actionPending,
  onConfirmSelect,
  onSessionInvalidated,
}) {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [developers, setDevelopers] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 1,
  })
  const [selectedDev, setSelectedDev] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const requestIdRef = useRef(0)

  const currentAssigneeId = getTicketAssigneeId(ticket)
  const reporterId = ticket?.reportedBy
    ? String(
        ticket.reportedBy.id ?? ticket.reportedBy._id ?? ticket.reportedBy,
      )
    : null

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 250)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setErrorMsg('')

      try {
        const data = await searchActiveDevelopers(
          { search: debouncedSearch, page, limit: 6 },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return
        }

        const list = Array.isArray(data?.users) ? data.users : []
        setDevelopers(list)
        setPagination(
          data?.pagination || {
            page,
            limit: 6,
            total: list.length,
            totalPages: 1,
          },
        )
        setLoading(false)
      } catch (err) {
        if (err?.name === 'AbortError' || requestIdRef.current !== requestId) {
          return
        }

        if (err instanceof ApiError) {
          if (err.kind === 'unauthorized' || err.kind === 'inactive') {
            onSessionInvalidated?.(err.message)
            return
          }
          setErrorMsg(err.message || 'Unable to load active developers.')
        } else {
          setErrorMsg('Unable to load active developers.')
        }
        setLoading(false)
      }
    }, 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [debouncedSearch, page, reloadTick, onSessionInvalidated])

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1)
  const currentPage = Math.min(Math.max(1, Number(pagination.page) || page), totalPages)
  const selectedId = selectedDev ? String(selectedDev.id) : ''
  const isDuplicateSelection = Boolean(selectedId && selectedId === currentAssigneeId)

  return (
    <div className="mt-3 space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/60 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="manual-dev-search" className="sr-only">
          Search active developers by name or email
        </label>
        <input
          id="manual-dev-search"
          type="search"
          disabled={actionPending}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search active developers..."
          className="h-9 min-w-[180px] flex-1 rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[13px] text-[var(--color-plum)]"
        />
        {searchInput ? (
          <button
            type="button"
            disabled={actionPending}
            onClick={() => setSearchInput('')}
            className="inline-flex h-9 items-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40"
          >
            Clear
          </button>
        ) : null}
      </div>

      {loading ? (
        <p className="text-[13px] text-[var(--color-plum-soft)]">
          Loading active developers...
        </p>
      ) : errorMsg ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#9E1C35]/30 bg-[#FFF5F6] px-3 py-2 text-[12px] text-[#7D1429]"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="rounded border border-[#9E1C35]/40 bg-white px-2.5 py-1 font-semibold"
          >
            Retry
          </button>
        </div>
      ) : developers.length === 0 ? (
        <p className="text-[13px] text-[var(--color-plum-soft)]">
          No active developers match this search.
        </p>
      ) : (
        <ul className="space-y-1.5" role="radiogroup" aria-label="Manual active developer choice">
          {developers.map((dev) => {
            const devId = String(dev.id)
            const isCurrent = devId === currentAssigneeId
            const isChosen = devId === selectedId
            const isReporter = devId === reporterId
            const activeCount = Number(dev.activeTicketCount ?? 0)

            return (
              <li key={devId}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isChosen}
                  disabled={actionPending || isCurrent}
                  onClick={() => setSelectedDev(dev)}
                  className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                    isChosen
                      ? 'border-[var(--color-emerald)] bg-[var(--color-emerald)]/10 text-[var(--color-plum)]'
                      : 'border-[var(--color-border)] bg-white text-[var(--color-plum)] hover:bg-[var(--color-cream)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <span>{dev.name}</span>
                      {isReporter ? (
                        <span className="rounded border border-[var(--color-border)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--color-plum-soft)]">
                          Reporter
                        </span>
                      ) : null}
                      {isCurrent ? (
                        <span className="rounded bg-[var(--color-cream)] px-1.5 py-0.2 text-[10px] font-semibold text-[var(--color-plum-muted)]">
                          Current assignee
                        </span>
                      ) : null}
                    </div>
                    <div className="truncate text-[12px] text-[var(--color-plum-soft)]">
                      {dev.specialization} · {dev.email}
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--color-butter)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                    {activeCount} active
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {!loading && !errorMsg && totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2 text-[12px] text-[var(--color-plum-soft)]">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={actionPending || currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-7 items-center rounded border border-[var(--color-border-strong)] bg-white px-2.5 font-medium text-[var(--color-plum)] disabled:opacity-50"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={actionPending || currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-7 items-center rounded border border-[var(--color-border-strong)] bg-white px-2.5 font-medium text-[var(--color-plum)] disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5">
        <span className="text-[12px] text-[var(--color-plum-soft)]">
          {selectedDev
            ? `Selected: ${selectedDev.name} (${selectedDev.specialization})`
            : 'Choose an active developer above.'}
        </span>
        <button
          type="button"
          disabled={actionPending || !selectedDev || isDuplicateSelection}
          onClick={(e) => onConfirmSelect(selectedDev, e.currentTarget)}
          className="inline-flex h-8 items-center justify-center rounded-md bg-[var(--color-emerald)] px-3 text-[12px] font-semibold text-white hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {currentAssigneeId ? 'Reassign selected' : 'Assign selected'}
        </button>
      </div>
    </div>
  )
}

function TicketActionsPanel({
  user,
  ticket,
  actionPending,
  externalAssignIntent,
  onClearExternalAssignIntent,
  onAssignDeveloper,
  onChangePriority,
  onChangeCategory,
  onTransitionStatus,
  onSessionInvalidated,
}) {
  const [selectedPriority, setSelectedPriority] = useState(
    () => ticket?.priority || 'Medium',
  )
  const [selectedCategory, setSelectedCategory] = useState(
    () => ticket?.suspectedIssueCategory || '',
  )
  const [manualChooserOpen, setManualChooserOpen] = useState(false)
  const [localValidationError, setLocalValidationError] = useState('')

  const [pendingAction, setPendingAction] = useState(null)
  const [rootCause, setRootCause] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [reopenReason, setReopenReason] = useState('')
  const [modalErrors, setModalErrors] = useState({})

  const triggerElementRef = useRef(null)
  const dialogHeadingRef = useRef(null)

  const activeConfirmation = useMemo(
    () =>
      externalAssignIntent
        ? {
            kind: 'assign',
            developer: externalAssignIntent.developer,
            triggerEl: externalAssignIntent.triggerEl,
          }
        : pendingAction,
    [externalAssignIntent, pendingAction],
  )

  useEffect(() => {
    if (!activeConfirmation) {
      return undefined
    }

    if (activeConfirmation.triggerEl) {
      triggerElementRef.current = activeConfirmation.triggerEl
    }

    const focusTimer = window.setTimeout(() => {
      dialogHeadingRef.current?.focus()
    }, 0)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !actionPending) {
        event.preventDefault()
        if (externalAssignIntent) {
          onClearExternalAssignIntent?.()
        } else {
          setPendingAction(null)
        }
        setModalErrors({})
        const target = triggerElementRef.current
        if (target?.isConnected) {
          target.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeConfirmation, actionPending, externalAssignIntent, onClearExternalAssignIntent])

  if (!user || !ticket || user.role === 'user') {
    return null
  }

  const isAdmin = user.role === 'admin'
  const canManageAdmin = canManageAdminTicketControls(user, ticket)
  const canUnassign = canUnassignTicket(user, ticket)
  const statusActions = getAvailableStatusTransitions(user, ticket)
  const lifecycleNote = getLifecycleStatusNote(user, ticket)
  const currentAssigneeId = getTicketAssigneeId(ticket)

  function openActionConfirmation(actionConfig, triggerEl) {
    setLocalValidationError('')
    setModalErrors({})
    setRootCause('')
    setResolutionNotes('')
    setReopenReason('')
    triggerElementRef.current = triggerEl || document.activeElement
    setPendingAction(actionConfig)
  }

  function closeConfirmation({ restoreFocus = true } = {}) {
    if (actionPending) {
      return
    }
    if (externalAssignIntent) {
      onClearExternalAssignIntent?.()
    }
    setPendingAction(null)
    setModalErrors({})
    if (restoreFocus && triggerElementRef.current?.isConnected) {
      triggerElementRef.current.focus()
    }
  }

  async function handleConfirmSubmit(event) {
    event.preventDefault()
    if (!activeConfirmation || actionPending) {
      return
    }

    if (activeConfirmation.kind === 'assign') {
      const targetId = activeConfirmation.developer
        ? String(activeConfirmation.developer.id)
        : null
      const validationMsg = validateAssignmentChoice({
        targetDeveloperId: targetId,
        ticket,
        user,
      })
      if (validationMsg) {
        setModalErrors({ form: validationMsg })
        return
      }
      await onAssignDeveloper(targetId)
      return
    }

    if (activeConfirmation.kind === 'priority') {
      const validationMsg = validatePriorityChoice({
        nextPriority: activeConfirmation.nextPriority,
        ticket,
        user,
      })
      if (validationMsg) {
        setModalErrors({ form: validationMsg })
        return
      }
      await onChangePriority(activeConfirmation.nextPriority)
      return
    }

    if (activeConfirmation.kind === 'category') {
      const validationMsg = validateCategoryChoice({
        nextCategory: activeConfirmation.nextCategory,
        ticket,
        user,
      })
      if (validationMsg) {
        setModalErrors({ form: validationMsg })
        return
      }
      await onChangeCategory(activeConfirmation.nextCategory)
      return
    }

    if (activeConfirmation.kind === 'status') {
      const transition = activeConfirmation.transition
      const fieldErrors = validateStatusTransitionFields(
        transition.targetStatus,
        {
          rootCause,
          resolutionNotes,
          reason: reopenReason,
        },
      )
      if (Object.keys(fieldErrors).length > 0) {
        setModalErrors(fieldErrors)
        return
      }

      const payload = buildStatusTransitionPayload(
        transition.targetStatus,
        ticket.version ?? 0,
        {
          rootCause,
          resolutionNotes,
          reason: reopenReason,
        },
      )
      await onTransitionStatus(payload)
    }
  }

  function handlePriorityTrigger(event) {
    const err = validatePriorityChoice({
      nextPriority: selectedPriority,
      ticket,
      user,
    })
    if (err) {
      setLocalValidationError(err)
      return
    }

    openActionConfirmation(
      {
        kind: 'priority',
        nextPriority: selectedPriority,
        title: `Change priority to ${selectedPriority}?`,
        body: `Priority changes from ${ticket.priority} to ${selectedPriority}. The SLA deadline will be recalculated from the original creation time without restarting the SLA clock.`,
      },
      event.currentTarget,
    )
  }

  function handleCategoryTrigger(event) {
    const err = validateCategoryChoice({
      nextCategory: selectedCategory,
      ticket,
      user,
    })
    if (err) {
      setLocalValidationError(err)
      return
    }

    openActionConfirmation(
      {
        kind: 'category',
        nextCategory: selectedCategory,
        title: `Change suspected category to ${selectedCategory}?`,
        body: `Updates the suspected technical area from ${ticket.suspectedIssueCategory || 'Unspecified'} to ${selectedCategory} and records this in internal activity history.`,
      },
      event.currentTarget,
    )
  }

  function handleUnassignTrigger(event) {
    const err = validateAssignmentChoice({
      targetDeveloperId: null,
      ticket,
      user,
    })
    if (err) {
      setLocalValidationError(err)
      return
    }

    openActionConfirmation(
      {
        kind: 'assign',
        developer: null,
        title: 'Remove developer assignment?',
        body: `Unassigns ${ticket.assignedDeveloper?.name || 'the current developer'} while this incident remains Open.`,
      },
      event.currentTarget,
    )
  }

  const confirmationTitle =
    activeConfirmation?.kind === 'assign'
      ? activeConfirmation.developer
        ? currentAssigneeId
          ? `Reassign to ${activeConfirmation.developer.name}?`
          : `Assign to ${activeConfirmation.developer.name}?`
        : activeConfirmation.title || 'Remove assignment?'
      : activeConfirmation?.kind === 'status'
        ? activeConfirmation.transition.confirmTitle
        : activeConfirmation?.title || 'Confirm action'

  const confirmationDescription =
    activeConfirmation?.kind === 'assign'
      ? activeConfirmation.developer
        ? currentAssigneeId
          ? `Reassign this incident from ${ticket.assignedDeveloper?.name || 'current developer'} to ${activeConfirmation.developer.name} (${activeConfirmation.developer.specialization}). Investigation history will be preserved.`
          : `Assign this incident to ${activeConfirmation.developer.name} (${activeConfirmation.developer.specialization}) and record the assignment timestamp.`
        : activeConfirmation.body
      : activeConfirmation?.kind === 'status'
        ? activeConfirmation.transition.confirmMessage
        : activeConfirmation?.body || ''

  return (
    <section
      aria-labelledby="ticket-workflow-actions-heading"
      className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <div>
          <h3
            id="ticket-workflow-actions-heading"
            className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
          >
            Workflow &amp; triage actions
          </h3>
          <p className="mt-0.5 text-[13px] text-[var(--color-plum-soft)]">
            Actions below enforce current status transitions and revision v
            {ticket.version ?? 0}.
          </p>
        </div>
      </div>

      {localValidationError ? (
        <div
          role="alert"
          className="rounded-lg border border-[#9E1C35]/30 bg-[#FFF5F6] px-4 py-2.5 text-[13px] text-[#7D1429]"
        >
          {localValidationError}
        </div>
      ) : null}

      {/* Accessible confirmation panel */}
      {activeConfirmation ? (
        <form
          onSubmit={handleConfirmSubmit}
          role="region"
          aria-labelledby="confirm-action-dialog-heading"
          className="space-y-4 rounded-xl border-2 border-[var(--color-emerald)] bg-[var(--color-cream)] p-4 sm:p-5"
        >
          <div>
            <h4
              id="confirm-action-dialog-heading"
              ref={dialogHeadingRef}
              tabIndex={-1}
              className="text-[15px] font-semibold text-[var(--color-plum)] focus:outline-none"
            >
              {confirmationTitle}
            </h4>
            <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
              {confirmationDescription}
            </p>
          </div>

          {modalErrors.form ? (
            <p
              role="alert"
              className="rounded border border-[#9E1C35]/30 bg-[#FFF5F6] px-3 py-2 text-[13px] font-medium text-[#7D1429]"
            >
              {modalErrors.form}
            </p>
          ) : null}

          {activeConfirmation.kind === 'status' &&
          activeConfirmation.transition.inputs.includes('rootCause') ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="resolve-root-cause"
                  className="block text-[13px] font-semibold text-[var(--color-plum)]"
                >
                  Root cause <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="resolve-root-cause"
                  rows={3}
                  maxLength={TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX}
                  disabled={actionPending}
                  value={rootCause}
                  onChange={(e) => {
                    setRootCause(e.target.value)
                    if (modalErrors.rootCause) {
                      setModalErrors((prev) => ({ ...prev, rootCause: '' }))
                    }
                  }}
                  aria-invalid={Boolean(modalErrors.rootCause)}
                  placeholder="Summarize the confirmed underlying cause (3–2000 characters)."
                  className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-[13px] text-[var(--color-plum)]"
                />
                {modalErrors.rootCause ? (
                  <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
                    {modalErrors.rootCause}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="resolve-notes"
                  className="block text-[13px] font-semibold text-[var(--color-plum)]"
                >
                  Resolution notes <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="resolve-notes"
                  rows={3}
                  maxLength={TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX}
                  disabled={actionPending}
                  value={resolutionNotes}
                  onChange={(e) => {
                    setResolutionNotes(e.target.value)
                    if (modalErrors.resolutionNotes) {
                      setModalErrors((prev) => ({
                        ...prev,
                        resolutionNotes: '',
                      }))
                    }
                  }}
                  aria-invalid={Boolean(modalErrors.resolutionNotes)}
                  placeholder="Describe the fix applied and how it was verified (3–3000 characters)."
                  className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-[13px] text-[var(--color-plum)]"
                />
                {modalErrors.resolutionNotes ? (
                  <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
                    {modalErrors.resolutionNotes}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {activeConfirmation.kind === 'status' &&
          activeConfirmation.transition.inputs.includes('reason') ? (
            <div className="space-y-1">
              <label
                htmlFor="reopen-reason-input"
                className="block text-[13px] font-semibold text-[var(--color-plum)]"
              >
                Reopening reason <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="reopen-reason-input"
                rows={3}
                maxLength={TICKET_FIELD_LIMITS.REOPEN_REASON_MAX}
                disabled={actionPending}
                value={reopenReason}
                onChange={(e) => {
                  setReopenReason(e.target.value)
                  if (modalErrors.reason) {
                    setModalErrors((prev) => ({ ...prev, reason: '' }))
                  }
                }}
                aria-invalid={Boolean(modalErrors.reason)}
                placeholder="Explain why this incident needs to be reopened (3–1000 characters)."
                className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-[13px] text-[var(--color-plum)]"
              />
              {modalErrors.reason ? (
                <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
                  {modalErrors.reason}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={actionPending}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {actionPending ? 'Saving...' : 'Confirm action'}
            </button>
            <button
              type="button"
              disabled={actionPending}
              onClick={() => closeConfirmation({ restoreFocus: true })}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Lifecycle status transitions */}
      <div className="space-y-2.5">
        <h4 className="text-[13px] font-semibold text-[var(--color-plum)]">
          Status transitions
        </h4>

        {statusActions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {statusActions.map((transition) => (
              <button
                key={transition.targetStatus}
                type="button"
                disabled={actionPending}
                onClick={(e) =>
                  openActionConfirmation(
                    { kind: 'status', transition },
                    e.currentTarget,
                  )
                }
                className={`inline-flex h-9 items-center justify-center rounded-md px-4 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${getTransitionButtonClass(transition.tone)}`}
              >
                {transition.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-[var(--color-plum-soft)]">
            {lifecycleNote || 'No status transitions are available right now.'}
          </p>
        )}
      </div>

      {/* Admin triage & assignment controls */}
      {isAdmin ? (
        <div className="space-y-4 border-t border-[var(--color-border)] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-[var(--color-plum)]">
              Administrator triage &amp; assignment
            </h4>
            {!canManageAdmin ? (
              <span className="text-[12px] text-[var(--color-plum-muted)]">
                Locked while {ticket.status}; reopen first to modify.
              </span>
            ) : null}
          </div>

          {canManageAdmin ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Priority form */}
              <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-white p-3.5">
                <label
                  htmlFor="action-priority-select"
                  className="block text-[13px] font-semibold text-[var(--color-plum)]"
                >
                  Official priority
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    id="action-priority-select"
                    disabled={actionPending}
                    value={selectedPriority}
                    onChange={(e) => {
                      setSelectedPriority(e.target.value)
                      setLocalValidationError('')
                    }}
                    className="h-9 min-w-[140px] flex-1 rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
                  >
                    {TICKET_PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={actionPending || selectedPriority === ticket.priority}
                    onClick={handlePriorityTrigger}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-cream)] px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/45 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Update priority
                  </button>
                </div>
                <p className="text-[12px] text-[var(--color-plum-soft)]">
                  Recalculates the target deadline from original creation time.
                </p>
              </div>

              {/* Suspected category form */}
              <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-white p-3.5">
                <label
                  htmlFor="action-category-select"
                  className="block text-[13px] font-semibold text-[var(--color-plum)]"
                >
                  Suspected issue category
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    id="action-category-select"
                    disabled={actionPending}
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value)
                      setLocalValidationError('')
                    }}
                    className="h-9 min-w-[160px] flex-1 rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
                  >
                    <option value="">Select category</option>
                    {ISSUE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={
                      actionPending ||
                      !selectedCategory ||
                      selectedCategory === ticket.suspectedIssueCategory
                    }
                    onClick={handleCategoryTrigger}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-cream)] px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/45 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Update category
                  </button>
                </div>
                <p className="text-[12px] text-[var(--color-plum-soft)]">
                  Guides developer recommendations separately from affected module.
                </p>
              </div>

              {/* Manual assignment & unassignment */}
              <div className="space-y-2.5 rounded-lg border border-[var(--color-border)] bg-white p-3.5 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[13px] text-[var(--color-plum)]">
                    <span className="font-semibold">Manual assignment: </span>
                    <span>
                      {ticket.assignedDeveloper?.name
                        ? `Currently assigned to ${ticket.assignedDeveloper.name}${
                            ticket.assignedDeveloper.specialization
                              ? ` (${ticket.assignedDeveloper.specialization})`
                              : ''
                          }`
                        : 'Currently Unassigned'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canUnassign ? (
                      <button
                        type="button"
                        disabled={actionPending}
                        onClick={handleUnassignTrigger}
                        className="inline-flex h-8 items-center justify-center rounded-md border border-[#9E1C35]/40 bg-white px-3 text-[12px] font-semibold text-[#7D1429] hover:bg-[#FFF5F6] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Unassign developer
                      </button>
                    ) : null}

                    <button
                      type="button"
                      aria-expanded={manualChooserOpen}
                      disabled={actionPending}
                      onClick={() => setManualChooserOpen((open) => !open)}
                      className="inline-flex h-8 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-cream)] px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/45 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {manualChooserOpen
                        ? 'Hide developer list'
                        : 'Choose active developer'}
                    </button>
                  </div>
                </div>

                {ticket.status !== 'Open' && currentAssigneeId ? (
                  <p className="text-[12px] text-[var(--color-plum-soft)]">
                    Assignments can only be removed while Open; you can reassign to another active
                    developer.
                  </p>
                ) : null}

                {manualChooserOpen ? (
                  <ManualActiveDeveloperChooser
                    ticket={ticket}
                    actionPending={actionPending}
                    onSessionInvalidated={onSessionInvalidated}
                    onConfirmSelect={(dev, triggerEl) =>
                      openActionConfirmation(
                        { kind: 'assign', developer: dev },
                        triggerEl,
                      )
                    }
                  />
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export default TicketActionsPanel
