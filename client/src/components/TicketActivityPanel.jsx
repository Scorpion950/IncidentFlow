import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { fetchTicketActivities } from '../services/ticketService'
import { formatLocalDateTime } from '../utils/dateUtils'
import {
  canAccessInternalNotes,
  filterVisibleActivitiesForViewer,
  formatActivityEvent,
} from '../utils/ticketTimelineUtils'

const ACTIVITY_PAGE_SIZE = 10

function ActivityFeedList({
  ticket,
  user,
  allowInternal,
  reloadKey,
  onSessionInvalidated,
  onPermissionLoss,
}) {
  const [page, setPage] = useState(1)
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [activities, setActivities] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: ACTIVITY_PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [errorInfo, setErrorInfo] = useState(null)
  const [manualTick, setManualTick] = useState(0)
  const requestIdRef = useRef(0)

  const effectiveVisibility = allowInternal ? visibilityFilter : 'all'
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
        const data = await fetchTicketActivities(
          ticketId,
          {
            page,
            limit: ACTIVITY_PAGE_SIZE,
            visibility: effectiveVisibility === 'all' ? '' : effectiveVisibility,
          },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return
        }

        const list = Array.isArray(data?.activities) ? data.activities : []
        const nextPagination = data?.pagination || {
          page,
          limit: ACTIVITY_PAGE_SIZE,
          total: list.length,
          totalPages: list.length > 0 ? 1 : 0,
        }

        setActivities(list)
        setPagination(nextPagination)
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
            setActivities([])
            setLoading(false)
            onPermissionLoss?.(err.message)
            return
          }

          setErrorInfo({
            message:
              err.kind === 'network'
                ? 'Unable to reach the server to load activity history.'
                : err.message || 'Unable to load activity history right now.',
          })
        } else {
          setErrorInfo({
            message: 'Unable to load activity history right now.',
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
    page,
    effectiveVisibility,
    reloadKey,
    manualTick,
    onSessionInvalidated,
    onPermissionLoss,
  ])

  const visibleActivities = filterVisibleActivitiesForViewer(
    activities,
    user,
    ticket,
  )
  const totalPages = Math.max(0, Number(pagination.totalPages) || 0)
  const currentPage = Math.max(1, Number(pagination.page) || page)
  const total = Math.max(0, Number(pagination.total) || 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-medium text-[var(--color-plum-soft)]">
            {total} {total === 1 ? 'event' : 'events'} · chronological order
          </span>
          {allowInternal ? (
            <div>
              <label htmlFor="activity-visibility-filter" className="sr-only">
                Filter activity visibility
              </label>
              <select
                id="activity-visibility-filter"
                value={effectiveVisibility}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value)
                  setPage(1)
                }}
                className="h-8 rounded-md border border-[var(--color-border-strong)] bg-white px-2 text-[12px] text-[var(--color-plum)]"
              >
                <option value="all">All events</option>
                <option value="public">Public events</option>
                <option value="internal">Internal events</option>
              </select>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setManualTick((n) => n + 1)}
          className="inline-flex h-8 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/60 px-4 py-4 text-[13px] text-[var(--color-plum-soft)]">
          Loading activity history...
        </p>
      ) : errorInfo ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9E1C35]/30 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
        >
          <span>{errorInfo.message}</span>
          <button
            type="button"
            onClick={() => setManualTick((n) => n + 1)}
            className="inline-flex h-8 items-center rounded-md border border-[#9E1C35]/40 bg-white px-3 text-[12px] font-semibold text-[#7D1429] hover:bg-[#FDECEF]"
          >
            Retry
          </button>
        </div>
      ) : visibleActivities.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
          No activity events available for this filter.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {visibleActivities.map((entry) => {
            const key = String(entry.id ?? entry._id)
            const formatted = formatActivityEvent(entry)

            return (
              <li
                key={key}
                className="rounded-lg border border-[var(--color-border)] bg-white px-3.5 py-3 text-[13px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--color-plum)]">
                      {formatted.label}
                    </span>
                    {formatted.isInternal ? (
                      <span className="inline-flex rounded bg-[var(--color-butter)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                        Internal
                      </span>
                    ) : null}
                  </div>
                  <time
                    dateTime={entry.createdAt || ''}
                    className="text-[12px] text-[var(--color-plum-muted)]"
                  >
                    {formatLocalDateTime(entry.createdAt)}
                  </time>
                </div>

                <p className="mt-1 break-words text-[var(--color-plum-soft)]">
                  {formatted.summary}
                </p>

                {entry.actor?.name ? (
                  <p className="mt-1 text-[12px] text-[var(--color-plum-muted)]">
                    By {entry.actor.name}
                    {entry.actor.role ? ` (${entry.actor.role})` : ''}
                  </p>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}

      {!loading && !errorInfo && totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[12px] text-[var(--color-plum-soft)]">
          <span>
            Page {currentPage} of {totalPages} ({total} events)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function TicketActivityPanel({
  ticket,
  user,
  reloadKey = 0,
  onSessionInvalidated,
  onAccessRevalidate,
}) {
  if (!ticket || !user) {
    return null
  }

  const allowInternal = canAccessInternalNotes(user, ticket)
  const accessScopeKey = `${ticket.id}:${user.id}:${user.role}:${
    allowInternal ? 'internal' : 'public'
  }`

  return (
    <section
      aria-labelledby="ticket-activity-heading"
      className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-[var(--color-border)] pb-3">
        <h3
          id="ticket-activity-heading"
          className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
        >
          Activity history
        </h3>
        <p className="mt-0.5 text-[13px] text-[var(--color-plum-soft)]">
          Server-recorded incident lifecycle, assignment, and discussion events.
        </p>
      </div>

      <ActivityFeedList
        key={accessScopeKey}
        ticket={ticket}
        user={user}
        allowInternal={allowInternal}
        reloadKey={reloadKey}
        onSessionInvalidated={onSessionInvalidated}
        onPermissionLoss={onAccessRevalidate}
      />
    </section>
  )
}

export default TicketActivityPanel
