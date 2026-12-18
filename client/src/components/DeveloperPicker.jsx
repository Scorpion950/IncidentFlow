import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { searchActiveDevelopers } from '../services/ticketService'

const PAGE_SIZE = 8
const SEARCH_DEBOUNCE_MS = 250

function DeveloperPicker({
  value,
  onChange,
  disabled = false,
  error = '',
  inputId = 'ticket-assigned-developer',
}) {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [developers, setDevelopers] = useState([])
  const [selectedSummary, setSelectedSummary] = useState(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const requestIdRef = useRef(0)

  useEffect(() => {
    const debounceId = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(debounceId)
    }
  }, [searchInput])

  useEffect(() => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    const controller = new AbortController()

    const timerId = window.setTimeout(async () => {
      setLoading(true)
      setLoadError('')

      try {
        const data = await searchActiveDevelopers(
          {
            search: debouncedSearch,
            page,
            limit: PAGE_SIZE,
          },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return
        }

        const list = Array.isArray(data?.users) ? data.users : []
        const nextPagination = data?.pagination || {
          page,
          limit: PAGE_SIZE,
          total: list.length,
          totalPages: 1,
        }

        setDevelopers(list)
        setPagination(nextPagination)
        setLoading(false)
      } catch (err) {
        if (err?.name === 'AbortError' || requestIdRef.current !== requestId) {
          return
        }

        if (err instanceof ApiError && err.kind === 'network') {
          setLoadError('Unable to reach the server to load active developers.')
        } else {
          setLoadError(err?.message || 'Unable to load active developers right now.')
        }
        setLoading(false)
      }
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      controller.abort()
    }
  }, [debouncedSearch, page, reloadTick])

  const selectedFromPage = developers.find((dev) => dev.id === value) || null
  const activeSelection = selectedFromPage || (selectedSummary?.id === value ? selectedSummary : null)

  function handleSelectUnassigned() {
    setSelectedSummary(null)
    onChange('')
  }

  function handleSelectDeveloper(dev) {
    setSelectedSummary(dev)
    onChange(dev.id)
  }

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1)
  const currentPage = Math.min(Math.max(1, Number(pagination.page) || page), totalPages)
  const totalCount = Number(pagination.total) || 0

  return (
    <div
      id={inputId}
      className="space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)]/60 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] text-[var(--color-plum)]">
          <span className="font-semibold">Selected assignee: </span>
          {value && activeSelection ? (
            <span>
              {activeSelection.name} ({activeSelection.specialization})
            </span>
          ) : (
            <span>Unassigned</span>
          )}
        </div>
        {value ? (
          <button
            type="button"
            disabled={disabled}
            onClick={handleSelectUnassigned}
            className="text-[12px] font-medium text-[var(--color-emerald)] underline underline-offset-2 hover:text-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Reset to Unassigned
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${inputId}-search`} className="sr-only">
          Search active developers by name or email
        </label>
        <input
          id={`${inputId}-search`}
          type="search"
          value={searchInput}
          disabled={disabled}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search active developers by name or email..."
          className="h-9 min-w-[200px] flex-1 rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[13px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-soft)]/70 disabled:cursor-not-allowed disabled:opacity-60"
        />
        {searchInput ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setSearchInput('')}
            className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 text-[12px] font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Clear search
          </button>
        ) : null}
      </div>

      <div role="radiogroup" aria-label="Assign developer" className="space-y-2">
        <button
          type="button"
          role="radio"
          aria-checked={!value}
          disabled={disabled}
          onClick={handleSelectUnassigned}
          className={`flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            !value
              ? 'border-[var(--color-emerald)] bg-[var(--color-emerald)]/10 text-[var(--color-plum)]'
              : 'border-[var(--color-border)] bg-white text-[var(--color-plum)] hover:bg-[var(--color-cream)]'
          }`}
        >
          <span>
            <span className="block font-semibold">Unassigned</span>
            <span className="block text-[12px] text-[var(--color-plum-soft)]">
              Leave open for triage and assignment later
            </span>
          </span>
          {!value ? (
            <span className="rounded-full bg-[var(--color-emerald)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Selected
            </span>
          ) : null}
        </button>

        {loading ? (
          <p className="rounded-md border border-[var(--color-border)] bg-white px-3 py-3 text-[13px] text-[var(--color-plum-soft)]">
            Loading active developers...
          </p>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#9E1C35]/30 bg-[#FFF5F6] px-3 py-2.5 text-[13px] text-[#7D1429]"
          >
            <span>{loadError}</span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setReloadTick((n) => n + 1)}
              className="rounded-md border border-[#9E1C35]/40 bg-white px-2.5 py-1 text-[12px] font-semibold text-[#7D1429] hover:bg-[#FDECEF]"
            >
              Retry
            </button>
          </div>
        ) : developers.length === 0 ? (
          <p className="rounded-md border border-[var(--color-border)] bg-white px-3 py-3 text-[13px] text-[var(--color-plum-soft)]">
            {debouncedSearch
              ? 'No active developers match your search. You can still submit as Unassigned.'
              : 'No active developers available. You can still submit as Unassigned.'}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {developers.map((dev) => {
              const isSelected = value === dev.id
              const workloadCount = Number(dev.activeTicketCount ?? 0)
              return (
                <li key={dev.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={disabled}
                    onClick={() => handleSelectDeveloper(dev)}
                    className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? 'border-[var(--color-emerald)] bg-[var(--color-emerald)]/10 text-[var(--color-plum)]'
                        : 'border-[var(--color-border)] bg-white text-[var(--color-plum)] hover:bg-[var(--color-cream)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{dev.name}</div>
                      <div className="truncate text-[12px] text-[var(--color-plum-soft)]">
                        {dev.specialization} · {dev.email}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-cream)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--color-plum-soft)]">
                        {workloadCount} active
                      </span>
                      {isSelected ? (
                        <span className="rounded-full bg-[var(--color-emerald)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Selected
                        </span>
                      ) : null}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {!loading && !loadError && totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5 text-[12px] text-[var(--color-plum-soft)]">
          <span>
            Page {currentPage} of {totalPages} ({totalCount} active developer
            {totalCount === 1 ? '' : 's'})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={disabled || currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={disabled || currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-2.5 font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-[13px] font-medium text-[#8B1A2B]">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default DeveloperPicker
