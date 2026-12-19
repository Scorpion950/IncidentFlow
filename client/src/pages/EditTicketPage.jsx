import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import TicketForm from '../components/TicketForm'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { fetchTicketById, updateTicketRequest } from '../services/ticketService'
import {
  buildEditTicketPayload,
  canUserEditTicket,
  getChangedEditFieldKeys,
  getEditFormValuesFromTicket,
  validateTicketEditForm,
} from '../utils/ticketFormUtils'

const COMPARISON_FIELD_LABELS = [
  { key: 'title', label: 'Title' },
  { key: 'affectedModule', label: 'Affected module' },
  { key: 'description', label: 'Description' },
  { key: 'suspectedIssueCategory', label: 'Suspected issue category' },
  { key: 'environment', label: 'Environment' },
  { key: 'technicalErrorDetails', label: 'Technical error details' },
  { key: 'stepsToReproduce', label: 'Steps to reproduce' },
]

function normalizeComparisonValue(val) {
  const trimmed = String(val ?? '').trim()
  return trimmed || '—'
}

function getConflictDiffRows(draftValues, freshTicket, userRole) {
  const freshValues = getEditFormValuesFromTicket(freshTicket)
  const allowedKeys =
    userRole === 'developer' || userRole === 'admin'
      ? COMPARISON_FIELD_LABELS
      : COMPARISON_FIELD_LABELS.slice(0, 3)

  return allowedKeys
    .map(({ key, label }) => {
      const draftDisplay = normalizeComparisonValue(draftValues[key])
      const serverDisplay = normalizeComparisonValue(freshValues[key])
      return {
        key,
        label,
        draftDisplay,
        serverDisplay,
        differs: draftDisplay !== serverDisplay,
      }
    })
    .filter((row) => row.differs)
}

function getEditIneligibleReason(user, ticket) {
  if (!ticket) {
    return 'Ticket details could not be loaded.'
  }

  if (user.role === 'admin') {
    if (ticket.status === 'Closed') {
      return 'Closed incidents cannot be edited until an administrator reopens them.'
    }
    return 'This incident cannot be edited in its current state.'
  }

  const reporterId = String(ticket.reportedBy?.id ?? ticket.reportedBy ?? '')
  if (reporterId !== String(user.id)) {
    return 'You can only edit incidents that you reported.'
  }

  if (ticket.status !== 'Open') {
    return `Only Open incidents can be edited by the reporter. This incident is currently ${ticket.status}.`
  }

  if (ticket.assignedDeveloper) {
    return 'This incident already has an assigned developer and can no longer be edited here.'
  }

  return 'This incident cannot be edited in its current state.'
}

function EditTicketShell({ ticketId, user, onSessionInvalidated }) {
  const navigate = useNavigate()
  const location = useLocation()
  const backToList =
    typeof location.state?.backTo === 'string' && location.state.backTo.startsWith('/app/tickets')
      ? location.state.backTo
      : '/app/tickets'
  const detailPath = `/app/tickets/${encodeURIComponent(ticketId)}`

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  const [baselineTicket, setBaselineTicket] = useState(null)
  const [values, setValues] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitNotice, setSubmitNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submitInFlightRef = useRef(false)

  const [conflictState, setConflictState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const timerId = window.setTimeout(async () => {
      setLoading(true)
      setLoadError(null)

      try {
        const data = await fetchTicketById(ticketId, { signal: controller.signal })
        if (!active || controller.signal.aborted) {
          return
        }

        const loadedTicket = data?.ticket || null
        setBaselineTicket(loadedTicket)
        setValues(getEditFormValuesFromTicket(loadedTicket))
        setLoading(false)
      } catch (err) {
        if (!active || err?.name === 'AbortError') {
          return
        }

        if (err instanceof ApiError) {
          if (err.kind === 'unauthorized') {
            onSessionInvalidated()
            return
          }

          setLoadError({
            status: err.status,
            kind: err.kind,
            message: err.message || 'Unable to load this incident for editing.',
          })
        } else {
          setLoadError({
            status: 0,
            kind: 'unknown',
            message: 'Unable to load this incident for editing.',
          })
        }

        setLoading(false)
      }
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timerId)
      controller.abort()
    }
  }, [onSessionInvalidated, reloadTick, ticketId])

  function handleChangeField(fieldName, fieldValue) {
    setValues((prev) => ({
      ...prev,
      [fieldName]: fieldValue,
    }))

    if (errors[fieldName]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[fieldName]
        return next
      })
    }

    if (submitError) {
      setSubmitError('')
    }

    if (submitNotice) {
      setSubmitNotice('')
    }
  }

  async function submitAgainstTicket(targetTicket) {
    if (submitInFlightRef.current || !targetTicket || !values) {
      return
    }

    const validationErrors = validateTicketEditForm(values, user.role)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please review the highlighted fields before saving.')
      return
    }

    const payload = buildEditTicketPayload(values, targetTicket, user.role)
    const changedKeys = getChangedEditFieldKeys(payload)

    if (changedKeys.length === 0) {
      setSubmitNotice(
        conflictState
          ? 'Your draft already matches the latest saved incident values.'
          : 'No changes detected to save.',
      )
      return
    }

    submitInFlightRef.current = true
    setSubmitting(true)
    setSubmitError('')
    setSubmitNotice('')

    try {
      const response = await updateTicketRequest(targetTicket.id, payload)
      const updatedId = response?.ticket?.id || targetTicket.id

      navigate(`/app/tickets/${encodeURIComponent(updatedId)}`, {
        state: { backTo: backToList },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.kind === 'unauthorized') {
          onSessionInvalidated()
          return
        }

        if (err.status === 409) {
          let freshTicket = null
          let refreshFailedMessage = ''

          try {
            const latestData = await fetchTicketById(targetTicket.id)
            freshTicket = latestData?.ticket || null
          } catch (fetchErr) {
            if (fetchErr instanceof ApiError && fetchErr.kind === 'unauthorized') {
              onSessionInvalidated()
              return
            }
            refreshFailedMessage =
              fetchErr?.message || 'Unable to fetch the latest server copy right now.'
          }

          setConflictState({
            message:
              err.message ||
              'This incident was modified by someone else after you opened it.',
            freshTicket,
            refreshFailedMessage,
          })
          submitInFlightRef.current = false
          setSubmitting(false)
          return
        }

        if (err.kind === 'network') {
          setSubmitError(
            'Unable to confirm whether your changes were saved because the server could not be reached. Reload the ticket detail before trying again.',
          )
        } else {
          setSubmitError(err.message || 'Unable to save changes right now.')
        }
      } else {
        setSubmitError('An unexpected error occurred while saving changes.')
      }

      submitInFlightRef.current = false
      setSubmitting(false)
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault()

    if (conflictState) {
      setSubmitError(
        'Resolve the version conflict above by choosing whether to apply your draft over the latest version or discard your draft.',
      )
      return
    }

    submitAgainstTicket(baselineTicket)
  }

  async function handleRetryConflictRefresh() {
    if (!baselineTicket) {
      return
    }

    try {
      const latestData = await fetchTicketById(baselineTicket.id)
      setConflictState((prev) =>
        prev
          ? {
              ...prev,
              freshTicket: latestData?.ticket || null,
              refreshFailedMessage: '',
            }
          : null,
      )
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'unauthorized') {
        onSessionInvalidated()
        return
      }
      setConflictState((prev) =>
        prev
          ? {
              ...prev,
              refreshFailedMessage:
                err?.message || 'Unable to fetch the latest server copy right now.',
            }
          : null,
      )
    }
  }

  function handleDiscardDraftAndLoadLatest() {
    if (!conflictState?.freshTicket) {
      return
    }

    const fresh = conflictState.freshTicket
    setBaselineTicket(fresh)
    setValues(getEditFormValuesFromTicket(fresh))
    setErrors({})
    setSubmitError('')
    setSubmitNotice(`Reloaded latest incident details (v${fresh.version ?? 0}).`)
    setConflictState(null)
  }

  function handleConfirmOverwriteFresh() {
    if (!conflictState?.freshTicket || !canUserEditTicket(user, conflictState.freshTicket)) {
      return
    }

    submitAgainstTicket(conflictState.freshTicket)
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--color-border)] bg-white p-6">
        <p className="text-[14px] text-[var(--color-plum-soft)]">Loading incident details...</p>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <div role="alert" className="space-y-1">
          <h2 className="text-[18px] font-semibold text-[var(--color-plum)]">
            {loadError.status === 404
              ? 'Incident not found'
              : loadError.status === 403
                ? 'Access denied'
                : loadError.status === 400
                  ? 'Invalid incident identifier'
                  : 'Unable to load incident'}
          </h2>
          <p className="text-[14px] text-[var(--color-plum-soft)]">{loadError.message}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {loadError.kind === 'network' || loadError.kind === 'server' ? (
            <button
              type="button"
              onClick={() => setReloadTick((n) => n + 1)}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)]"
            >
              Retry
            </button>
          ) : null}
          <Link
            to={backToList}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40"
          >
            Back to tickets
          </Link>
        </div>
      </div>
    )
  }

  if (!baselineTicket || !values || !canUserEditTicket(user, baselineTicket)) {
    return (
      <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <div className="space-y-1">
          <h2 className="text-[18px] font-semibold text-[var(--color-plum)]">
            Editing is not permitted
          </h2>
          <p className="text-[14px] text-[var(--color-plum-soft)]">
            {getEditIneligibleReason(user, baselineTicket)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={detailPath}
            state={{ backTo: backToList }}
            className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)]"
          >
            View incident {baselineTicket?.reference || ''}
          </Link>
          <Link
            to={backToList}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40"
          >
            Back to tickets
          </Link>
        </div>
      </div>
    )
  }

  const freshTicket = conflictState?.freshTicket || null
  const freshStillEditable = freshTicket ? canUserEditTicket(user, freshTicket) : false
  const diffRows = freshTicket ? getConflictDiffRows(values, freshTicket, user.role) : []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={detailPath}
            state={{ backTo: backToList }}
            className="inline-flex items-center text-[13px] font-medium text-[var(--color-emerald)] underline underline-offset-4 hover:text-[var(--color-emerald-hover)]"
          >
            Back to {baselineTicket.reference}
          </Link>
          <p className="mt-1.5 text-[14px] text-[var(--color-plum-soft)]">
            Editing <span className="font-mono font-semibold">{baselineTicket.reference}</span> ·
            Status: {baselineTicket.status} · Version v{baselineTicket.version ?? 0}
          </p>
        </div>
      </div>

      {conflictState ? (
        <section
          role="alert"
          aria-labelledby="edit-conflict-heading"
          className="space-y-4 rounded-xl border border-[#9E1C35]/40 bg-[#FFF5F6] p-5 text-[14px] text-[#7D1429]"
        >
          <div className="space-y-1">
            <h2 id="edit-conflict-heading" className="text-[16px] font-semibold">
              Version conflict detected — your draft is preserved
            </h2>
            <p>{conflictState.message}</p>
          </div>

          {conflictState.refreshFailedMessage ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9E1C35]/30 bg-white px-4 py-3 text-[13px]">
              <span>{conflictState.refreshFailedMessage}</span>
              <button
                type="button"
                onClick={handleRetryConflictRefresh}
                className="inline-flex h-8 items-center justify-center rounded-md border border-[#9E1C35]/40 bg-white px-3 text-[12px] font-semibold text-[#7D1429] hover:bg-[#FDECEF]"
              >
                Load latest copy
              </button>
            </div>
          ) : freshTicket ? (
            <div className="space-y-3 rounded-lg border border-[#9E1C35]/25 bg-white p-4 text-[var(--color-plum)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2 text-[13px]">
                <span className="font-semibold">
                  Latest server copy: v{freshTicket.version ?? 0} ({freshTicket.status}
                  {freshTicket.assignedDeveloper?.name
                    ? `, assigned to ${freshTicket.assignedDeveloper.name}`
                    : ''}
                  )
                </span>
                <Link
                  to={detailPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] font-medium text-[var(--color-emerald)] underline underline-offset-2"
                >
                  Open full detail in new tab
                </Link>
              </div>

              {diffRows.length === 0 ? (
                <p className="text-[13px] text-[var(--color-plum-soft)]">
                  No differences remain between your draft fields and the latest server copy (only
                  non-form metadata or version changed).
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-[12px] text-[var(--color-plum-soft)]">
                    Compare the differing fields before choosing how to proceed:
                  </p>
                  {diffRows.map((row) => (
                    <div
                      key={row.key}
                      className="rounded-md border border-[var(--color-border)] bg-[var(--color-cream)]/60 p-3"
                    >
                      <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--color-plum-soft)]">
                        {row.label}
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div>
                          <div className="text-[11px] font-semibold text-[var(--color-plum-soft)]">
                            Latest saved (v{freshTicket.version ?? 0})
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words rounded border border-[var(--color-border)] bg-white p-2 text-[13px]">
                            {row.serverDisplay}
                          </p>
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold text-[var(--color-emerald)]">
                            Your preserved draft
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words rounded border border-[var(--color-emerald)]/35 bg-white p-2 text-[13px]">
                            {row.draftDisplay}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!freshStillEditable ? (
                <p className="rounded-md border border-[#9E1C35]/30 bg-[#FFF5F6] px-3 py-2 text-[13px] text-[#7D1429]">
                  {getEditIneligibleReason(user, freshTicket)} Resubmitting is no longer available.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {freshStillEditable ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmOverwriteFresh}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting
                      ? 'Submitting...'
                      : `Resubmit my draft over v${freshTicket.version ?? 0}`}
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDiscardDraftAndLoadLatest}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Discard my draft &amp; load latest
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {submitNotice ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--color-emerald)]/35 bg-[var(--color-emerald)]/10 px-4 py-3 text-[14px] text-[var(--color-plum)]"
        >
          {submitNotice}
        </div>
      ) : null}

      <TicketForm
        mode="edit"
        categoryLocked={(freshTicket ?? baselineTicket).status === 'Resolved'}
        userRole={user.role}
        values={values}
        onChangeField={handleChangeField}
        errors={errors}
        submitError={submitError}
        submitting={submitting}
        onSubmit={handleFormSubmit}
        submitLabel="Save changes"
        cancelTo={detailPath}
        cancelLabel="Cancel"
      />
    </div>
  )
}

function EditTicketPage() {
  const { id } = useParams()
  const { user, handleSessionInvalidated } = useAuth()

  if (!user || !id) {
    return null
  }

  return (
    <WorkspaceLayout
      title="Edit incident"
      subtitle="Update permitted incident details with optimistic version protection."
    >
      <EditTicketShell
        key={`${id}:${user.id}:${user.role}`}
        ticketId={id}
        user={user}
        onSessionInvalidated={handleSessionInvalidated}
      />
    </WorkspaceLayout>
  )
}

export default EditTicketPage
