import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import WorkspaceLayout from '../components/WorkspaceLayout'
import AccountManageModal from '../components/team/AccountManageModal'
import AddDeveloperModal from '../components/team/AddDeveloperModal'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { fetchUsersList } from '../services/userService'
import { formatReadableDate } from '../utils/dateUtils'
import {
  buildTeamUrlSearchParams,
  DEVELOPER_SPECIALIZATIONS,
  formatRoleLabel,
  getAccountStatusBadgeClass,
  getDefaultTeamFilters,
  getInitials,
  getRoleBadgeClass,
  hasActiveTeamFilters,
  parseTeamFiltersFromSearchParams,
  TEAM_DIRECTORY_TABS,
  USER_ROLES,
} from '../utils/userUtils'

const SEARCH_DEBOUNCE_MS = 300

function TeamDirectorySkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-4"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--color-plum)]/12" />
            <div className="space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-[var(--color-plum)]/12" />
              <div className="h-3 w-48 animate-pulse rounded bg-[var(--color-plum)]/10" />
            </div>
          </div>
          <div className="h-8 w-24 animate-pulse rounded bg-[var(--color-plum)]/10" />
        </div>
      ))}
    </div>
  )
}

function TeamPageContent({ actorUser, onSessionInvalidated }) {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo(
    () => parseTeamFiltersFromSearchParams(searchParams),
    [searchParams],
  )

  const [prevUrlSearch, setPrevUrlSearch] = useState(filters.search)
  const [searchInput, setSearchInput] = useState(filters.search)
  if (prevUrlSearch !== filters.search) {
    setPrevUrlSearch(filters.search)
    setSearchInput(filters.search)
  }

  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({
    page: filters.page,
    limit: filters.limit,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(true)
  const [errorInfo, setErrorInfo] = useState(null)
  const [successNotice, setSuccessNotice] = useState('')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [managedUser, setManagedUser] = useState(null)

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef(null)
  const addButtonRef = useRef(null)
  const manageReturnFocusRef = useRef(null)
  const tabRefs = useRef({})

  const activeFiltersExist = hasActiveTeamFilters(filters)

  const updateFiltersInUrl = useCallback(
    (patch, { resetPage = true } = {}) => {
      const next = {
        ...filters,
        ...patch,
        page: resetPage ? 1 : (patch.page ?? filters.page),
      }
      if (next.role === 'user') {
        next.specialization = ''
      }
      setSearchParams(buildTeamUrlSearchParams(next))
    },
    [filters, setSearchParams],
  )

  useEffect(() => {
    const trimmedInput = searchInput.trim()
    const trimmedUrl = filters.search.trim()
    if (trimmedInput === trimmedUrl) return undefined

    const timer = window.setTimeout(() => {
      updateFiltersInUrl({ search: searchInput }, { resetPage: true })
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [filters.search, searchInput, updateFiltersInUrl])

  const loadDirectory = useCallback(async () => {
    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller
    const requestId = ++requestIdRef.current

    setLoading(true)
    setErrorInfo(null)

    try {
      const data = await fetchUsersList(
        {
          search: filters.search,
          role: filters.role,
          specialization: filters.specialization,
          isActive: filters.isActive,
          page: filters.page,
          limit: filters.limit,
        },
        { signal: controller.signal },
      )

      if (requestId !== requestIdRef.current) return

      setUsers(Array.isArray(data?.users) ? data.users : [])
      setPagination(
        data?.pagination || {
          page: filters.page,
          limit: filters.limit,
          total: 0,
          totalPages: 0,
        },
      )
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
      setErrorInfo({
        message: error?.message || 'Unable to load team accounts right now.',
      })
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }, [filters, onSessionInvalidated])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDirectory()
    }, 0)

    return () => {
      window.clearTimeout(timer)
      abortControllerRef.current?.abort()
    }
  }, [loadDirectory])

  const handleResetFilters = () => {
    const defaults = getDefaultTeamFilters()
    setSearchInput('')
    setSearchParams(buildTeamUrlSearchParams(defaults))
  }

  const handleTabChange = (nextTab) => {
    if (nextTab === 'developer') {
      updateFiltersInUrl({ role: 'developer' })
    } else if (nextTab === 'user') {
      updateFiltersInUrl({ role: 'user', specialization: '' })
    } else {
      updateFiltersInUrl({ role: '' })
    }
  }

  const handleTabKeyDown = (event, index) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex =
      (index + direction + TEAM_DIRECTORY_TABS.length) %
      TEAM_DIRECTORY_TABS.length
    const nextTab = TEAM_DIRECTORY_TABS[nextIndex]
    handleTabChange(nextTab.id)
    tabRefs.current[nextTab.id]?.focus()
  }

  const handleDeveloperCreated = (createdUser) => {
    setAddModalOpen(false)
    setSuccessNotice(
      createdUser?.name
        ? `Developer account created for ${createdUser.name} (${createdUser.specialization}). They can sign in immediately and receive incident assignments.`
        : 'Developer account created successfully.',
    )

    if (
      filters.page !== 1 ||
      filters.role === 'user' ||
      filters.isActive === 'false' ||
      filters.search
    ) {
      setSearchInput('')
      setSearchParams(
        buildTeamUrlSearchParams({
          ...getDefaultTeamFilters(),
          role: 'developer',
        }),
      )
    } else {
      void loadDirectory()
    }
  }

  const handleAccountUpdated = (updatedAccount) => {
    setUsers((prev) =>
      prev.map((item) =>
        String(item.id) === String(updatedAccount.id)
          ? { ...item, ...updatedAccount }
          : item,
      ),
    )
    void loadDirectory()
  }

  const openAccountModal = (account, triggerEl) => {
    manageReturnFocusRef.current = triggerEl || null
    setManagedUser(account)
  }

  const secondaryFilterCount = [
    filters.role,
    filters.specialization,
    filters.isActive,
  ].filter(Boolean).length

  return (
    <div className="space-y-6">
      {/* Directory header toolbar */}
      <section className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
            ACCOUNT DIRECTORY
          </p>
          <p className="mt-1 text-[14px] text-[var(--color-plum-soft)]">
            Review registered accounts, inspect active developer workload, update specializations, and manage access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <button
            type="button"
            onClick={() => void loadDirectory()}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            ref={addButtonRef}
            type="button"
            onClick={() => {
              setSuccessNotice('')
              setAddModalOpen(true)
            }}
            className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
          >
            Add developer
          </button>
        </div>
      </section>

      {successNotice ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-emerald)]/35 bg-[var(--color-emerald)]/10 px-4 py-3 text-[13px] font-medium text-[var(--color-emerald)]"
        >
          <span>{successNotice}</span>
          <button
            type="button"
            onClick={() => setSuccessNotice('')}
            className="rounded px-2 py-0.5 text-[12px] font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* View tabs & filters */}
      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <div
            role="tablist"
            aria-label="Account directory views"
            className="flex flex-wrap gap-1.5"
          >
            {TEAM_DIRECTORY_TABS.map((tab, index) => {
              const selected = filters.tab === tab.id
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el
                  }}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => handleTabChange(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`inline-flex h-9 items-center rounded-md px-3.5 text-[13px] font-semibold transition-colors ${
                    selected
                      ? 'bg-[var(--color-plum)] text-[var(--color-cream)]'
                      : 'border border-[var(--color-border-strong)] bg-white text-[var(--color-plum-soft)] hover:bg-[var(--color-peach)]/35 hover:text-[var(--color-plum)]'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 text-[13px] text-[var(--color-plum-soft)]">
            <span>
              <strong className="text-[var(--color-plum)]">
                {pagination.total}
              </strong>{' '}
              {pagination.total === 1 ? 'account' : 'accounts'}
            </span>
            {activeFiltersExist ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-semibold text-[var(--color-emerald)] underline underline-offset-2 hover:text-[var(--color-emerald-hover)]"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        </div>

        {/* Search + Mobile Filter Toggle */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="team-search"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Search accounts
            </label>
            <input
              id="team-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by full name or email address..."
              className="mt-1.5 h-10 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[14px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/70"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            aria-controls="team-filter-controls"
            className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] sm:hidden"
          >
            Filters{secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}
          </button>
        </div>

        {/* Filter dropdowns */}
        <div
          id="team-filter-controls"
          className={`${
            mobileFiltersOpen ? 'grid' : 'hidden'
          } grid-cols-1 gap-3 sm:grid sm:grid-cols-3`}
        >
          <div>
            <label
              htmlFor="team-role-filter"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Role
            </label>
            <select
              id="team-role-filter"
              value={filters.role}
              onChange={(event) =>
                updateFiltersInUrl({ role: event.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[14px] text-[var(--color-plum)]"
            >
              <option value="">All roles</option>
              {USER_ROLES.map((role) => (
                <option key={role} value={role}>
                  {formatRoleLabel(role)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="team-spec-filter"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Specialization
            </label>
            <select
              id="team-spec-filter"
              value={filters.role === 'user' ? '' : filters.specialization}
              disabled={filters.role === 'user'}
              onChange={(event) =>
                updateFiltersInUrl({ specialization: event.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[14px] text-[var(--color-plum)] disabled:cursor-not-allowed disabled:bg-[var(--color-cream)] disabled:opacity-60"
            >
              <option value="">All specializations</option>
              {DEVELOPER_SPECIALIZATIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="team-status-filter"
              className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
            >
              Account status
            </label>
            <select
              id="team-status-filter"
              value={filters.isActive}
              onChange={(event) =>
                updateFiltersInUrl({ isActive: event.target.value })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[14px] text-[var(--color-plum)]"
            >
              <option value="">All statuses</option>
              <option value="true">Active only</option>
              <option value="false">Deactivated only</option>
            </select>
          </div>
        </div>
      </section>

      {/* Content states */}
      {loading && users.length === 0 ? (
        <TeamDirectorySkeleton />
      ) : errorInfo ? (
        <section
          role="alert"
          className="rounded-xl border border-[#9E1C35]/35 bg-[var(--color-header)] px-6 py-10 text-center shadow-xs"
        >
          <h2 className="text-[22px] font-medium text-[var(--color-plum)]">
            Could not load team directory
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-[#7D1429]">
            {errorInfo.message}
          </p>
          <button
            type="button"
            onClick={() => void loadDirectory()}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
          >
            Retry
          </button>
        </section>
      ) : users.length === 0 ? (
        <section className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-header)] px-6 py-12 text-center shadow-xs">
          <h2 className="text-[22px] font-medium text-[var(--color-plum)]">
            {activeFiltersExist
              ? 'No matching accounts found'
              : 'No registered accounts yet'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--color-plum-soft)]">
            {activeFiltersExist
              ? 'Try clearing your search term or relaxing the role, specialization, or status filters.'
              : 'Provision a developer account to start assigning incoming incident reports.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {activeFiltersExist ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
              >
                Reset filters
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
            >
              Add developer
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-cream)] font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum-muted)]">
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Specialization</th>
                    <th className="px-4 py-3">Active workload</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {users.map((account) => {
                    const isSelf =
                      actorUser?.id &&
                      String(actorUser.id) === String(account.id)
                    const activeCount = Number(account.activeTicketCount) || 0

                    return (
                      <tr
                        key={account.id}
                        className="transition-colors hover:bg-[var(--color-cream)]/60"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-plum)] font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-cream)]"
                            >
                              {getInitials(account.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate font-semibold text-[var(--color-plum)]">
                                  {account.name}
                                </span>
                                {isSelf ? (
                                  <span className="rounded bg-[var(--color-butter)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-plum)]">
                                    You
                                  </span>
                                ) : null}
                              </div>
                              <p className="truncate text-[12px] text-[var(--color-plum-soft)]">
                                {account.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${getRoleBadgeClass(account.role)}`}
                          >
                            {formatRoleLabel(account.role)}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-[var(--color-plum)]">
                          {account.role === 'developer' && account.specialization
                            ? account.specialization
                            : '—'}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {account.role === 'developer' ? (
                            <Link
                              to={`/app/tickets?assignedDeveloper=${encodeURIComponent(account.id)}&activeOnly=true`}
                              className="inline-flex items-center font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-emerald)] underline-offset-2 hover:underline"
                            >
                              {activeCount}{' '}
                              {activeCount === 1 ? 'ticket' : 'tickets'}
                            </Link>
                          ) : (
                            <span className="text-[var(--color-plum-muted)]">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${getAccountStatusBadgeClass(account.isActive)}`}
                          >
                            {account.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-[12px] text-[var(--color-plum-soft)]">
                          {formatReadableDate(account.createdAt)}
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(event) =>
                              openAccountModal(account, event.currentTarget)
                            }
                            className="inline-flex h-8 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter)]"
                          >
                            {account.role === 'admin' ? 'View' : 'Manage'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Responsive mobile stacked cards */}
          <div className="space-y-3 md:hidden">
            {users.map((account) => {
              const isSelf =
                actorUser?.id && String(actorUser.id) === String(account.id)
              const activeCount = Number(account.activeTicketCount) || 0

              return (
                <article
                  key={account.id}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-plum)] font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-cream)]"
                      >
                        {getInitials(account.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]">
                            {account.name}
                          </h3>
                          {isSelf ? (
                            <span className="rounded bg-[var(--color-butter)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-plum)]">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-[12px] text-[var(--color-plum-soft)]">
                          {account.email}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${getAccountStatusBadgeClass(account.isActive)}`}
                    >
                      {account.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3 text-[12px]">
                    <div>
                      <dt className="text-[var(--color-plum-muted)]">Role</dt>
                      <dd className="mt-0.5">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getRoleBadgeClass(account.role)}`}
                        >
                          {formatRoleLabel(account.role)}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-plum-muted)]">
                        Specialization
                      </dt>
                      <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                        {account.role === 'developer' && account.specialization
                          ? account.specialization
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-plum-muted)]">
                        Active workload
                      </dt>
                      <dd className="mt-0.5">
                        {account.role === 'developer' ? (
                          <Link
                            to={`/app/tickets?assignedDeveloper=${encodeURIComponent(account.id)}&activeOnly=true`}
                            className="font-[family-name:var(--font-mono)] font-bold text-[var(--color-emerald)] underline underline-offset-2"
                          >
                            {activeCount}{' '}
                            {activeCount === 1 ? 'ticket' : 'tickets'}
                          </Link>
                        ) : (
                          <span className="text-[var(--color-plum-muted)]">
                            —
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-plum-muted)]">
                        Created
                      </dt>
                      <dd className="mt-0.5 text-[var(--color-plum-soft)]">
                        {formatReadableDate(account.createdAt)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex justify-end border-t border-[var(--color-border)] pt-3">
                    <button
                      type="button"
                      onClick={(event) =>
                        openAccountModal(account, event.currentTarget)
                      }
                      className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[12px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter)]"
                    >
                      {account.role === 'admin' ? 'View account' : 'Manage account'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Server-side pagination */}
          {pagination.totalPages > 1 ? (
            <nav
              aria-label="Team directory pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] px-4 py-3 text-[13px]"
            >
              <span className="text-[var(--color-plum-soft)]">
                Page{' '}
                <strong className="text-[var(--color-plum)]">
                  {pagination.page}
                </strong>{' '}
                of{' '}
                <strong className="text-[var(--color-plum)]">
                  {pagination.totalPages}
                </strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() =>
                    updateFiltersInUrl(
                      { page: pagination.page - 1 },
                      { resetPage: false },
                    )
                  }
                  className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={
                    pagination.page >= pagination.totalPages || loading
                  }
                  onClick={() =>
                    updateFiltersInUrl(
                      { page: pagination.page + 1 },
                      { resetPage: false },
                    )
                  }
                  className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}

      {addModalOpen ? (
        <AddDeveloperModal
          onClose={() => setAddModalOpen(false)}
          onCreated={handleDeveloperCreated}
          onSessionInvalidated={onSessionInvalidated}
          returnFocusRef={addButtonRef}
        />
      ) : null}

      {managedUser ? (
        <AccountManageModal
          userId={managedUser.id}
          initialUser={managedUser}
          actorUser={actorUser}
          onClose={() => setManagedUser(null)}
          onUpdated={handleAccountUpdated}
          onSessionInvalidated={onSessionInvalidated}
          returnFocusRef={manageReturnFocusRef}
        />
      ) : null}
    </div>
  )
}

export default function TeamPage() {
  const { user, handleSessionInvalidated } = useAuth()

  return (
    <WorkspaceLayout
      title="Team management"
      subtitle="Manage developer capacity, specializations, and account access across IncidentFlow."
    >
      <TeamPageContent
        key={user?.id || 'team'}
        actorUser={user}
        onSessionInvalidated={handleSessionInvalidated}
      />
    </WorkspaceLayout>
  )
}
