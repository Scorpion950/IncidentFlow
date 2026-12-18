import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { fetchTicketRecommendations } from '../services/ticketService'
import { getTicketAssigneeId } from '../utils/ticketActionUtils'

function formatActiveCountLabel(count) {
  const safeCount = Math.max(0, Number(count) || 0)
  return `${safeCount} active ${safeCount === 1 ? 'ticket' : 'tickets'}`
}

function AdminRecommendationsPanel({
  ticket,
  reloadKey = 0,
  canAssign = false,
  actionPending = false,
  onRequestAssign,
  onSessionInvalidated,
  onPermissionDenied,
}) {
  const [loading, setLoading] = useState(true)
  const [errorInfo, setErrorInfo] = useState(null)
  const [data, setData] = useState(null)
  const [manualTick, setManualTick] = useState(0)
  const requestIdRef = useRef(0)

  const ticketId = ticket?.id

  useEffect(() => {
    if (!ticketId) {
      return undefined
    }

    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    const controller = new AbortController()

    const timerId = window.setTimeout(async () => {
      setLoading(true)
      setErrorInfo(null)

      try {
        const result = await fetchTicketRecommendations(ticketId, {
          signal: controller.signal,
        })

        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return
        }

        setData(result)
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

          if (err.status === 403) {
            setData(null)
            setErrorInfo(null)
            setLoading(false)
            onPermissionDenied?.(err.message)
            return
          }

          setErrorInfo({
            message:
              err.kind === 'network'
                ? 'Unable to reach the server for recommendations.'
                : err.message || 'Unable to load developer recommendations.',
          })
        } else {
          setErrorInfo({
            message: 'Unable to load developer recommendations.',
          })
        }

        setLoading(false)
      }
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      controller.abort()
    }
  }, [
    ticketId,
    reloadKey,
    manualTick,
    onSessionInvalidated,
    onPermissionDenied,
  ])

  const category =
    data?.ticket?.suspectedIssueCategory ?? ticket?.suspectedIssueCategory ?? null
  const recommendations = Array.isArray(data?.recommendations)
    ? data.recommendations
    : []
  const currentAssigneeId = getTicketAssigneeId(ticket)
  const currentAssigneeName = ticket?.assignedDeveloper?.name || null
  const reporterId = ticket?.reportedBy
    ? String(
        ticket.reportedBy.id ??
          ticket.reportedBy._id ??
          ticket.reportedBy,
      )
    : null

  return (
    <section
      aria-labelledby="admin-recommendations-heading"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
        <div>
          <h3
            id="admin-recommendations-heading"
            className="font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]"
          >
            Developer recommendations (Admin advisory)
          </h3>
          <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
            {category
              ? `Advisory ranking for suspected category ${category}: matching specialists with the lowest active workload are listed first, followed by other active developers by lowest workload. Assignment stays your decision.`
              : 'No suspected issue category is set yet, so active developers are ordered strictly from lowest to highest active ticket workload. Assignment stays your decision.'}
          </p>
        </div>
        <button
          type="button"
          disabled={loading || actionPending}
          onClick={() => setManualTick((n) => n + 1)}
          className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Loading...' : 'Refresh list'}
        </button>
      </div>

      <div className="mt-3 text-[13px] text-[var(--color-plum)]">
        <span className="font-semibold">Current assignee: </span>
        <span>
          {currentAssigneeName
            ? `${currentAssigneeName}${
                ticket?.assignedDeveloper?.specialization
                  ? ` (${ticket.assignedDeveloper.specialization})`
                  : ''
              }`
            : 'Unassigned'}
        </span>
      </div>

      {loading ? (
        <p className="mt-4 rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/60 px-4 py-3 text-[13px] text-[var(--color-plum-soft)]">
          Loading active developer recommendations...
        </p>
      ) : errorInfo ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9E1C35]/30 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
        >
          <span>{errorInfo.message} Ticket details remain unaffected.</span>
          <button
            type="button"
            disabled={actionPending}
            onClick={() => setManualTick((n) => n + 1)}
            className="inline-flex h-8 items-center justify-center rounded-md border border-[#9E1C35]/40 bg-white px-3 text-[12px] font-semibold text-[#7D1429] hover:bg-[#FDECEF] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retry recommendations
          </button>
        </div>
      ) : recommendations.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-3 text-[13px] text-[var(--color-plum-soft)]">
          No active developer accounts are currently available for recommendation.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {recommendations.map((dev, index) => {
            const devId = String(dev.id)
            const isCurrentAssignee = currentAssigneeId === devId
            const isTicketReporter = reporterId === devId
            const activeCount = Number(dev.activeTicketCount ?? 0)

            return (
              <li
                key={devId}
                className={`flex flex-col gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  isCurrentAssignee
                    ? 'border-[var(--color-emerald)] bg-[var(--color-emerald)]/5'
                    : 'border-[var(--color-border)] bg-white'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold text-[var(--color-plum-muted)]">
                      #{index + 1}
                    </span>
                    <span className="font-semibold text-[14px] text-[var(--color-plum)]">
                      {dev.name}
                    </span>
                    <span className="rounded bg-[var(--color-cream)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-plum-soft)]">
                      {dev.specialization}
                    </span>
                    {category ? (
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          dev.specializationMatch
                            ? 'bg-[var(--color-emerald)]/12 text-[var(--color-emerald)]'
                            : 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum-soft)]'
                        }`}
                      >
                        {dev.specializationMatch
                          ? 'Matches category'
                          : 'Non-matching category'}
                      </span>
                    ) : null}
                    <span className="rounded-full bg-[var(--color-butter)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                      {formatActiveCountLabel(activeCount)}
                    </span>
                    {isTicketReporter ? (
                      <span className="rounded border border-[var(--color-border-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-plum-soft)]">
                        Ticket reporter
                      </span>
                    ) : null}
                    {isCurrentAssignee ? (
                      <span className="rounded bg-[var(--color-emerald)] px-2 py-0.5 text-[11px] font-semibold text-white">
                        Current assignee
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[12px] text-[var(--color-plum-soft)]">
                    {dev.reason ||
                      (dev.specializationMatch
                        ? `Matches ${category} with ${formatActiveCountLabel(activeCount)}.`
                        : `${dev.specialization} specialist with ${formatActiveCountLabel(activeCount)}.`)}
                  </p>
                </div>

                {canAssign ? (
                  <button
                    type="button"
                    disabled={actionPending || isCurrentAssignee}
                    onClick={(e) => onRequestAssign?.(dev, e.currentTarget)}
                    className={`inline-flex h-8 shrink-0 items-center justify-center rounded-md px-3 text-[12px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                      isCurrentAssignee
                        ? 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum-muted)]'
                        : 'bg-[var(--color-emerald)] text-white hover:bg-[var(--color-emerald-hover)]'
                    }`}
                  >
                    {isCurrentAssignee
                      ? 'Assigned'
                      : currentAssigneeId
                        ? 'Reassign'
                        : 'Assign'}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default AdminRecommendationsPanel
