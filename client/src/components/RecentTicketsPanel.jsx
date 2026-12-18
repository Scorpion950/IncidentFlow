import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { fetchRecentTickets } from '../services/ticketService'
import { formatReadableDate } from '../utils/dateUtils'
import {
  getPriorityBadgeClass,
  getStatusBadgeClass,
} from '../utils/ticketConstants'

const DEVELOPER_TABS = [
  { id: 'reported', label: 'Reported by me', param: 'reportedByMe' },
  { id: 'assigned', label: 'Assigned to me', param: 'assignedToMe' },
]

function getSectionHeading(role) {
  if (role === 'admin') return 'Recent incidents'
  if (role === 'developer') return 'My incidents'
  return 'My reports'
}

function getEmptyMessage(role, activeTab) {
  if (role === 'developer') {
    return activeTab === 'assigned'
      ? 'No incidents are currently assigned to you.'
      : 'You have not reported any incidents yet.'
  }
  if (role === 'admin') {
    return 'No incidents have been reported yet.'
  }
  return 'You have not reported any incidents yet.'
}

export default function RecentTicketsPanel() {
  const { user, handleSessionInvalidated } = useAuth()
  const role = user?.role
  const userId = user?.id

  const [activeTab, setActiveTab] = useState('reported')
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(Boolean(userId && role))
  const [error, setError] = useState(null)

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef(null)
  const tabRefs = useRef({})

  const runFetch = useCallback(
    async (tab) => {
      if (!userId || !role) {
        return
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      const controller = new AbortController()
      abortControllerRef.current = controller
      const requestId = ++requestIdRef.current

      try {
        const query = {
          sort: 'newest',
          limit: 5,
          signal: controller.signal,
        }

        if (role === 'developer') {
          if (tab === 'assigned') {
            query.assignedToMe = true
          } else {
            query.reportedByMe = true
          }
        }

        const data = await fetchRecentTickets(query)
        if (requestId !== requestIdRef.current) return

        setTickets(Array.isArray(data?.tickets) ? data.tickets : [])
        setError(null)
        setLoading(false)
      } catch (err) {
        if (err?.name === 'AbortError' || requestId !== requestIdRef.current) {
          return
        }

        if (
          err instanceof ApiError &&
          (err.kind === 'unauthorized' || err.kind === 'inactive')
        ) {
          handleSessionInvalidated(err.message)
          return
        }

        setTickets([])
        setError(
          err?.message || 'Unable to load recent incidents. Please try again.',
        )
        setLoading(false)
      }
    },
    [userId, role, handleSessionInvalidated],
  )

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      runFetch(activeTab)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      requestIdRef.current += 1
    }
  }, [runFetch, activeTab])

  const triggerManualRefresh = (tabToLoad) => {
    setTickets([])
    setError(null)
    setLoading(true)
    runFetch(tabToLoad)
  }

  const handleTabChange = (nextTab) => {
    if (nextTab === activeTab) return
    setTickets([])
    setError(null)
    setLoading(true)
    setActiveTab(nextTab)
  }

  const handleTabKeyDown = (event, index) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return
    }
    event.preventDefault()
    const nextIndex =
      event.key === 'ArrowRight'
        ? (index + 1) % DEVELOPER_TABS.length
        : (index - 1 + DEVELOPER_TABS.length) % DEVELOPER_TABS.length
    const nextTabId = DEVELOPER_TABS[nextIndex].id
    handleTabChange(nextTabId)
    tabRefs.current[nextTabId]?.focus()
  }

  const heading = getSectionHeading(role)
  const isDeveloper = role === 'developer'
  const ticketsListLink =
    isDeveloper && activeTab === 'assigned'
      ? '/app/tickets?view=assigned'
      : '/app/tickets'

  return (
    <section
      aria-labelledby="recent-tickets-heading"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-4 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="recent-tickets-heading"
            className="font-[family-name:var(--font-sans)] text-[18px] font-semibold text-[var(--color-plum)] sm:text-[20px]"
          >
            {heading}
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--color-plum-muted)]">
            Showing up to 5 newest incidents accessible to your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/tickets/new"
            state={{ backTo: '/app' }}
            className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
          >
            Report incident
          </Link>
          <Link
            to={ticketsListLink}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
          >
            View all tickets
          </Link>
          <button
            type="button"
            onClick={() => triggerManualRefresh(activeTab)}
            disabled={loading}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {isDeveloper && (
        <div
          role="tablist"
          aria-label="Developer incident views"
          className="mt-4 flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3"
        >
          {DEVELOPER_TABS.map((tab, index) => {
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el
                }}
                id={`dev-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="recent-tickets-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => handleTabChange(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`rounded-md px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                  selected
                    ? 'bg-[var(--color-plum)] text-[var(--color-cream)]'
                    : 'border border-[var(--color-border)] bg-white text-[var(--color-plum-soft)] hover:text-[var(--color-plum)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      )}

      <div
        id="recent-tickets-panel"
        role={isDeveloper ? 'tabpanel' : undefined}
        aria-labelledby={isDeveloper ? `dev-tab-${activeTab}` : undefined}
        aria-busy={loading}
        className="mt-4"
      >
        {loading && (
          <div className="space-y-2.5 py-2" aria-label="Loading incidents">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-12 rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/80"
              />
            ))}
            <p className="pt-1 text-[13px] text-[var(--color-plum-muted)]">
              Loading recent incidents...
            </p>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-lg border border-[#9E1C35]/30 bg-[var(--color-blush)] p-4 text-[14px] text-[#7D1429]"
          >
            <p className="font-medium">{error}</p>
            <button
              type="button"
              onClick={() => triggerManualRefresh(activeTab)}
              className="mt-2.5 inline-flex h-8 items-center rounded bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] shadow-xs hover:bg-[var(--color-cream)]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && tickets.length === 0 && (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-8 text-center">
            <p className="text-[15px] font-medium text-[var(--color-plum)]">
              {getEmptyMessage(role, activeTab)}
            </p>
            <p className="mt-1 text-[13px] text-[var(--color-plum-muted)]">
              New incidents matching this view will appear here automatically.
            </p>
          </div>
        )}

        {!loading && !error && tickets.length > 0 && (
          <>
            {/* Compact desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                    <th scope="col" className="py-2.5 pr-4">
                      Reference
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Title
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Priority
                    </th>
                    <th scope="col" className="py-2.5 pr-4">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 text-right">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {tickets.map((ticket) => {
                    const detailPath = `/app/tickets/${ticket.id}`
                    return (
                      <tr
                        key={ticket.id}
                        className="hover:bg-[var(--color-cream)]/60"
                      >
                        <td className="whitespace-nowrap py-3 pr-4 font-[family-name:var(--font-mono)] text-[12px] font-bold">
                          <Link
                            to={detailPath}
                            state={{ backTo: ticketsListLink }}
                            className="text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                          >
                            {ticket.reference}
                          </Link>
                        </td>
                        <td className="max-w-md py-3 pr-4 font-medium text-[var(--color-plum)]">
                          <Link
                            to={detailPath}
                            state={{ backTo: ticketsListLink }}
                            className="line-clamp-1 text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                          >
                            {ticket.title}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-[12px] font-semibold ${getPriorityBadgeClass(
                              ticket.priority,
                            )}`}
                          >
                            {ticket.priority}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-[12px] font-semibold ${getStatusBadgeClass(
                              ticket.status,
                            )}`}
                          >
                            {ticket.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 text-right text-[13px] text-[var(--color-plum-muted)]">
                          <time dateTime={ticket.createdAt}>
                            {formatReadableDate(ticket.createdAt)}
                          </time>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Stacked mobile rows */}
            <ul className="space-y-3 md:hidden">
              {tickets.map((ticket) => {
                const detailPath = `/app/tickets/${ticket.id}`
                return (
                  <li
                    key={ticket.id}
                    className="rounded-lg border border-[var(--color-border)] bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={detailPath}
                        state={{ backTo: ticketsListLink }}
                        className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.reference}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                            ticket.priority,
                          )}`}
                        >
                          {ticket.priority}
                        </span>
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                            ticket.status,
                          )}`}
                        >
                          {ticket.status}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-[14px] font-medium leading-snug text-[var(--color-plum)]">
                      <Link
                        to={detailPath}
                        state={{ backTo: ticketsListLink }}
                        className="text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </p>
                    <p className="mt-2 text-[12px] text-[var(--color-plum-muted)]">
                      <time dateTime={ticket.createdAt}>
                        {formatReadableDate(ticket.createdAt)}
                      </time>
                    </p>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
