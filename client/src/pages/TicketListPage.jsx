import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import {
  fetchDeveloperOptions,
  fetchTickets,
} from '../services/ticketService'
import { formatLocalDateTime, formatReadableDate } from '../utils/dateUtils'
import {
  computeLiveSlaDisplay,
  isTicketCompleted,
} from '../utils/slaFormatUtils'
import {
  ASSIGNMENT_STATUS_OPTIONS,
  getPriorityBadgeClass,
  getSlaBadgeClass,
  getStatusBadgeClass,
  SLA_STATES,
  TICKET_MODULES,
  TICKET_PRIORITIES,
  TICKET_SORT_OPTIONS,
  TICKET_STATUSES,
} from '../utils/ticketConstants'
import {
  buildApiQueryFromFilters,
  buildUrlSearchParamsFromFilters,
  getDefaultTicketFilters,
  hasActiveTicketFilters,
  parseTicketFiltersFromSearchParams,
} from '../utils/ticketQueryUtils'

const DEVELOPER_TABS = [
  { id: 'reported', label: 'Reported by me' },
  { id: 'assigned', label: 'Assigned to me' },
]

const SEARCH_DEBOUNCE_MS = 300
const SLA_REFRESH_INTERVAL_MS = 30_000

function getListSubtitle(role) {
  if (role === 'admin') {
    return 'Search, filter, and monitor all reported incidents across the organization.'
  }
  if (role === 'developer') {
    return 'Switch between incidents you reported and incidents assigned to you.'
  }
  return 'Browse and filter incidents you have reported.'
}

function TicketListContent({ userRole, userId }) {
  const { handleSessionInvalidated } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  const filters = useMemo(
    () => parseTicketFiltersFromSearchParams(searchParams, userRole),
    [searchParams, userRole],
  )

  const [prevUrlSearch, setPrevUrlSearch] = useState(filters.search)
  const [searchInput, setSearchInput] = useState(filters.search)
  if (prevUrlSearch !== filters.search) {
    setPrevUrlSearch(filters.search)
    setSearchInput(filters.search)
  }

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [tickets, setTickets] = useState([])
  const [pagination, setPagination] = useState({
    page: filters.page,
    limit: filters.limit,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [developers, setDevelopers] = useState([])
  const [nowMs, setNowMs] = useState(() => Date.now())

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef(null)
  const tabRefs = useRef({})

  const currentListUrl = `${location.pathname}${location.search}`
  const isDeveloper = userRole === 'developer'
  const isAdmin = userRole === 'admin'
  const activeFiltersExist = hasActiveTicketFilters(filters, userRole)

  const commitFilters = useCallback(
    (nextFilters) => {
      const nextParams = buildUrlSearchParamsFromFilters(nextFilters, userRole)
      setSearchParams(nextParams)
    },
    [setSearchParams, userRole],
  )

  // Debounce search input updates to URL (resets page to 1)
  useEffect(() => {
    if (searchInput === filters.search) {
      return undefined
    }

    const timerId = window.setTimeout(() => {
      commitFilters({
        ...filters,
        search: searchInput,
        page: 1,
      })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timerId)
  }, [searchInput, filters, commitFilters])

  // Load developer filter options for admins only
  useEffect(() => {
    if (!isAdmin) {
      return undefined
    }

    const controller = new AbortController()
    let active = true

    fetchDeveloperOptions({ signal: controller.signal })
      .then((list) => {
        if (active) {
          setDevelopers(list)
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || !active) return
        if (
          err instanceof ApiError &&
          (err.kind === 'unauthorized' || err.kind === 'inactive')
        ) {
          handleSessionInvalidated(err.message)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isAdmin, handleSessionInvalidated])

  const loadTickets = useCallback(
    async (activeFilters) => {
      if (!userId || !userRole) return

      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      const controller = new AbortController()
      abortControllerRef.current = controller
      const requestId = ++requestIdRef.current

      try {
        const apiQuery = buildApiQueryFromFilters(activeFilters, userRole)
        const data = await fetchTickets(apiQuery, { signal: controller.signal })
        if (requestId !== requestIdRef.current) return

        setTickets(Array.isArray(data?.tickets) ? data.tickets : [])
        setPagination(
          data?.pagination || {
            page: activeFilters.page,
            limit: activeFilters.limit,
            total: 0,
            totalPages: 0,
          },
        )
        setNowMs(Date.now())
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
          err?.message || 'Unable to load incidents. Please try again.',
        )
        setLoading(false)
      }
    },
    [userId, userRole, handleSessionInvalidated],
  )

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setTickets([])
      setError(null)
      setLoading(true)
      loadTickets(filters)
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      requestIdRef.current += 1
    }
  }, [filters, loadTickets])

  // Single shared SLA clock for active tickets only (plus window focus refresh)
  const hasActiveTickets = useMemo(
    () => tickets.some((ticket) => !isTicketCompleted(ticket.status)),
    [tickets],
  )

  useEffect(() => {
    if (!hasActiveTickets) {
      return undefined
    }

    const updateClock = () => setNowMs(Date.now())
    const intervalId = window.setInterval(updateClock, SLA_REFRESH_INTERVAL_MS)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        updateClock()
      }
    }

    window.addEventListener('focus', updateClock)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', updateClock)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [hasActiveTickets])

  const handleFilterChange = (field, value) => {
    const next = {
      ...filters,
      [field]: value,
      page: 1,
    }

    if (field === 'status') {
      if (value === '__active__') {
        next.status = ''
        next.activeOnly = true
      } else {
        next.status = value
        next.activeOnly = false
      }
    }

    if (field === 'assignmentStatus' && value === 'unassigned') {
      next.assignedDeveloper = ''
    }
    if (
      field === 'assignedDeveloper' &&
      value &&
      next.assignmentStatus === 'unassigned'
    ) {
      next.assignmentStatus = ''
    }

    setTickets([])
    setError(null)
    setLoading(true)
    commitFilters(next)
  }

  const handleTabChange = (nextTab) => {
    if (nextTab === filters.tab) return
    setTickets([])
    setError(null)
    setLoading(true)
    commitFilters({
      ...filters,
      tab: nextTab,
      page: 1,
    })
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

  const handleResetFilters = () => {
    const defaults = getDefaultTicketFilters(userRole)
    setSearchInput('')
    setTickets([])
    setError(null)
    setLoading(true)
    commitFilters({
      ...defaults,
      tab: filters.tab,
      sort: filters.sort,
    })
  }

  const handleRefresh = () => {
    setTickets([])
    setError(null)
    setLoading(true)
    loadTickets(filters)
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    if (searchInput !== filters.search) {
      setTickets([])
      setError(null)
      setLoading(true)
      commitFilters({
        ...filters,
        search: searchInput,
        page: 1,
      })
    }
  }

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return
    setTickets([])
    setError(null)
    setLoading(true)
    commitFilters({
      ...filters,
      page: nextPage,
    })
  }

  const secondaryFilterCount = [
    filters.status || (filters.activeOnly ? 'active' : ''),
    filters.priority,
    filters.affectedModule,
    filters.assignmentStatus,
    filters.slaState,
    isAdmin ? filters.assignedDeveloper : '',
  ].filter(Boolean).length

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total,
  )

  const renderSecondaryFilters = () => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <div>
        <label
          htmlFor="filter-status"
          className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
        >
          Status
        </label>
        <select
          id="filter-status"
          value={filters.activeOnly ? '__active__' : filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
        >
          <option value="">All statuses</option>
          <option value="__active__">Active (Open, In Progress, Reopened)</option>
          {TICKET_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-priority"
          className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
        >
          Priority
        </label>
        <select
          id="filter-priority"
          value={filters.priority}
          onChange={(e) => handleFilterChange('priority', e.target.value)}
          className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
        >
          <option value="">All priorities</option>
          {TICKET_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-module"
          className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
        >
          Affected module
        </label>
        <select
          id="filter-module"
          value={filters.affectedModule}
          onChange={(e) =>
            handleFilterChange('affectedModule', e.target.value)
          }
          className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
        >
          <option value="">All modules</option>
          {TICKET_MODULES.map((mod) => (
            <option key={mod} value={mod}>
              {mod}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-assignment"
          className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
        >
          Assignment
        </label>
        <select
          id="filter-assignment"
          value={filters.assignmentStatus}
          onChange={(e) =>
            handleFilterChange('assignmentStatus', e.target.value)
          }
          className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
        >
          <option value="">Any assignment</option>
          {ASSIGNMENT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-sla"
          className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
        >
          SLA state
        </label>
        <select
          id="filter-sla"
          value={filters.slaState}
          onChange={(e) => handleFilterChange('slaState', e.target.value)}
          className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
        >
          <option value="">All SLA states</option>
          {SLA_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>

      {isAdmin && (
        <div>
          <label
            htmlFor="filter-developer"
            className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
          >
            Assigned developer
          </label>
          <select
            id="filter-developer"
            value={filters.assignedDeveloper}
            onChange={(e) =>
              handleFilterChange('assignedDeveloper', e.target.value)
            }
            className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
          >
            <option value="">All developers</option>
            {developers.map((dev) => (
              <option key={dev.id} value={dev.id}>
                {dev.name}
                {dev.specialization ? ` (${dev.specialization})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      {isDeveloper && (
        <div
          role="tablist"
          aria-label="Developer incident list views"
          className="flex flex-wrap gap-2"
        >
          {DEVELOPER_TABS.map((tab, index) => {
            const selected = filters.tab === tab.id
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el
                }}
                id={`list-dev-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="ticket-list-results"
                tabIndex={selected ? 0 : -1}
                onClick={() => handleTabChange(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`rounded-md px-4 py-2 text-[13px] font-semibold transition-colors ${
                  selected
                    ? 'bg-[var(--color-plum)] text-[var(--color-cream)]'
                    : 'border border-[var(--color-border-strong)] bg-[var(--color-header)] text-[var(--color-plum-soft)] hover:text-[var(--color-plum)]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Search, sort & filter bar */}
      <section
        aria-label="Filter incidents"
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-4 shadow-xs"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <form onSubmit={handleSearchSubmit} className="flex-1">
            <label
              htmlFor="ticket-search-input"
              className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
            >
              Search by reference or title
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="ticket-search-input"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. INC-A72F91 or checkout timeout"
                className="h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[14px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/70"
              />
            </div>
          </form>

          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[170px] flex-1 md:flex-initial">
              <label
                htmlFor="ticket-sort-select"
                className="block text-[12px] font-medium text-[var(--color-plum-soft)]"
              >
                Sort order
              </label>
              <select
                id="ticket-sort-select"
                value={filters.sort}
                onChange={(e) =>
                  commitFilters({
                    ...filters,
                    sort: e.target.value,
                    page: 1,
                  })
                }
                className="mt-1 h-9 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 text-[13px] text-[var(--color-plum)]"
              >
                {TICKET_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              aria-controls="mobile-ticket-filters"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[13px] font-medium text-[var(--color-plum)] md:hidden"
            >
              <span>Filters</span>
              {secondaryFilterCount > 0 && (
                <span className="rounded bg-[var(--color-butter)] px-1.5 py-0.2 text-[11px] font-bold">
                  {secondaryFilterCount}
                </span>
              )}
            </button>

            {activeFiltersExist && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[13px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40"
              >
                Reset filters
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>

            <Link
              to="/app/tickets/new"
              state={{ backTo: currentListUrl }}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
            >
              Report incident
            </Link>
          </div>
        </div>

        {/* Desktop filters */}
        <div className="mt-3 hidden border-t border-[var(--color-border)] pt-3 md:block">
          {renderSecondaryFilters()}
        </div>

        {/* Mobile filters disclosure */}
        {mobileFiltersOpen && (
          <div
            id="mobile-ticket-filters"
            className="mt-3 border-t border-[var(--color-border)] pt-3 md:hidden"
          >
            {renderSecondaryFilters()}
          </div>
        )}
      </section>

      {/* Results section */}
      <section
        id="ticket-list-results"
        role={isDeveloper ? 'tabpanel' : undefined}
        aria-labelledby={
          isDeveloper ? `list-dev-tab-${filters.tab}` : undefined
        }
        aria-busy={loading}
        className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-4 shadow-xs sm:p-5"
      >
        {loading && (
          <div className="space-y-2.5 py-2" aria-label="Loading tickets">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-12 rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/80"
              />
            ))}
            <p className="pt-1 text-[13px] text-[var(--color-plum-muted)]">
              Loading incidents...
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
              onClick={handleRefresh}
              className="mt-2.5 inline-flex h-8 items-center rounded bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] shadow-xs hover:bg-[var(--color-cream)]"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && tickets.length === 0 && (
          <div className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-10 text-center">
            <p className="text-[16px] font-medium text-[var(--color-plum)]">
              {activeFiltersExist
                ? 'No incidents match your current filters'
                : isDeveloper
                  ? filters.tab === 'assigned'
                    ? 'No incidents are currently assigned to you'
                    : 'You have not reported any incidents yet'
                  : userRole === 'admin'
                    ? 'No incidents have been reported yet'
                    : 'You have not reported any incidents yet'}
            </p>
            <p className="mt-1 text-[13px] text-[var(--color-plum-muted)]">
              {activeFiltersExist
                ? 'Try clearing or adjusting your search and filter criteria.'
                : 'Incidents matching this workspace view will appear here.'}
            </p>
            {activeFiltersExist ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)]"
              >
                Reset filters
              </button>
            ) : (
              <Link
                to="/app/tickets/new"
                state={{ backTo: currentListUrl }}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)]"
              >
                Report incident
              </Link>
            )}
          </div>
        )}

        {!loading && !error && tickets.length > 0 && (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                    <th scope="col" className="py-2.5 pr-3">
                      Reference
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      Title
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      Module
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      Status
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      Priority
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      Assignee
                    </th>
                    <th scope="col" className="py-2.5 pr-3">
                      SLA
                    </th>
                    <th scope="col" className="py-2.5 text-right">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {tickets.map((ticket) => {
                    const sla = computeLiveSlaDisplay(ticket, nowMs)
                    const detailPath = `/app/tickets/${ticket.id}`

                    return (
                      <tr
                        key={ticket.id}
                        className="hover:bg-[var(--color-cream)]/60"
                      >
                        <td className="whitespace-nowrap py-3 pr-3 font-[family-name:var(--font-mono)] text-[12px] font-bold">
                          <Link
                            to={detailPath}
                            state={{ backTo: currentListUrl }}
                            className="text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                          >
                            {ticket.reference}
                          </Link>
                        </td>
                        <td className="max-w-[260px] py-3 pr-3 font-medium text-[var(--color-plum)]">
                          <Link
                            to={detailPath}
                            state={{ backTo: currentListUrl }}
                            className="line-clamp-1 text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                          >
                            {ticket.title}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 text-[var(--color-plum-soft)]">
                          {ticket.affectedModule}
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                              ticket.status,
                            )}`}
                          >
                            {ticket.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                              ticket.priority,
                            )}`}
                          >
                            {ticket.priority}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3 text-[var(--color-plum-soft)]">
                          {ticket.assignedDeveloper?.name || 'Unassigned'}
                        </td>
                        <td className="whitespace-nowrap py-3 pr-3">
                          <div className="flex flex-col items-start gap-0.5">
                            <span
                              className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getSlaBadgeClass(
                                sla.state,
                              )}`}
                            >
                              {sla.state}
                            </span>
                            <span className="text-[11px] text-[var(--color-plum-muted)]">
                              {sla.statusDetail}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap py-3 text-right text-[12px] text-[var(--color-plum-muted)]">
                          <time
                            dateTime={ticket.createdAt}
                            title={formatLocalDateTime(ticket.createdAt)}
                          >
                            {formatReadableDate(ticket.createdAt)}
                          </time>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked summaries */}
            <ul className="space-y-3 md:hidden">
              {tickets.map((ticket) => {
                const sla = computeLiveSlaDisplay(ticket, nowMs)
                const detailPath = `/app/tickets/${ticket.id}`

                return (
                  <li
                    key={ticket.id}
                    className="rounded-lg border border-[var(--color-border)] bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={detailPath}
                        state={{ backTo: currentListUrl }}
                        className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.reference}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                            ticket.status,
                          )}`}
                        >
                          {ticket.status}
                        </span>
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                            ticket.priority,
                          )}`}
                        >
                          {ticket.priority}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-[14px] font-medium leading-snug text-[var(--color-plum)]">
                      <Link
                        to={detailPath}
                        state={{ backTo: currentListUrl }}
                        className="text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </p>

                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-2.5 text-[12px]">
                      <div>
                        <dt className="text-[11px] text-[var(--color-plum-muted)]">
                          Module
                        </dt>
                        <dd className="font-medium text-[var(--color-plum)]">
                          {ticket.affectedModule}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[var(--color-plum-muted)]">
                          Assignee
                        </dt>
                        <dd className="font-medium text-[var(--color-plum)]">
                          {ticket.assignedDeveloper?.name || 'Unassigned'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[var(--color-plum-muted)]">
                          SLA
                        </dt>
                        <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${getSlaBadgeClass(
                              sla.state,
                            )}`}
                          >
                            {sla.state}
                          </span>
                          <span className="text-[11px] text-[var(--color-plum-muted)]">
                            {sla.statusDetail}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-[var(--color-plum-muted)]">
                          Reported
                        </dt>
                        <dd className="font-medium text-[var(--color-plum-soft)]">
                          <time dateTime={ticket.createdAt}>
                            {formatReadableDate(ticket.createdAt)}
                          </time>
                        </dd>
                      </div>
                    </dl>
                  </li>
                )
              })}
            </ul>

            {/* Pagination */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4 text-[13px]">
              <p className="text-[var(--color-plum-muted)]">
                Showing {startItem}–{endItem} of {pagination.total}{' '}
                {pagination.total === 1 ? 'incident' : 'incidents'}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="inline-flex h-8 items-center rounded border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-1 text-[12px] font-medium text-[var(--color-plum-soft)]">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="inline-flex h-8 items-center rounded border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default function TicketListPage() {
  const { user } = useAuth()

  return (
    <WorkspaceLayout
      title="Tickets"
      subtitle={getListSubtitle(user?.role)}
    >
      <TicketListContent
        key={`${user?.id || 'anon'}-${user?.role || 'none'}`}
        userRole={user?.role}
        userId={user?.id}
      />
    </WorkspaceLayout>
  )
}
