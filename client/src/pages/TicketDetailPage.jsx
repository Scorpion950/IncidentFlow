import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import AdminRecommendationsPanel from '../components/AdminRecommendationsPanel'
import TicketActionsPanel from '../components/TicketActionsPanel'
import TicketActivityPanel from '../components/TicketActivityPanel'
import TicketCommentsPanel from '../components/TicketCommentsPanel'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import {
  fetchTicketById,
  updateTicketAssignmentRequest,
  updateTicketCategoryRequest,
  updateTicketPriorityRequest,
  updateTicketStatusRequest,
} from '../services/ticketService'
import { formatLocalDateTime } from '../utils/dateUtils'
import {
  getSafeReturnPath,
  isValidWorkspacePath,
} from '../utils/redirectUtils'
import {
  computeLiveSlaDisplay,
  formatDurationShort,
  isTicketCompleted,
} from '../utils/slaFormatUtils'
import {
  canViewAdminRecommendations,
  classifyTicketMutationConflict,
} from '../utils/ticketActionUtils'
import {
  getPriorityBadgeClass,
  getSlaBadgeClass,
  getStatusBadgeClass,
} from '../utils/ticketConstants'
import { canUserEditTicket } from '../utils/ticketFormUtils'

const SLA_REFRESH_INTERVAL_MS = 30_000

function hasTechnicalPayload(ticket) {
  return (
    Object.hasOwn(ticket, 'suspectedIssueCategory') ||
    Object.hasOwn(ticket, 'environment') ||
    Object.hasOwn(ticket, 'technicalErrorDetails') ||
    Object.hasOwn(ticket, 'stepsToReproduce') ||
    Object.hasOwn(ticket, 'rootCause') ||
    Object.hasOwn(ticket, 'resolutionNotes') ||
    Object.hasOwn(ticket, 'investigationStartedAt')
  )
}

function TicketDetailContent({ ticketId, userId, userRole, backTo }) {
  const { handleSessionInvalidated } = useAuth()

  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorInfo, setErrorInfo] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const [actionPending, setActionPending] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const [conflictBanner, setConflictBanner] = useState(null)
  const [recommendationsReloadKey, setRecommendationsReloadKey] = useState(0)
  const [commentsReloadKey, setCommentsReloadKey] = useState(0)
  const [activityReloadKey, setActivityReloadKey] = useState(0)
  const [recommendationsDenied, setRecommendationsDenied] = useState(false)
  const [externalAssignIntent, setExternalAssignIntent] = useState(null)

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef(null)
  const mutationInFlightRef = useRef(false)
  const lastFocusRevalidateRef = useRef(0)
  const feedbackRef = useRef(null)

  const loadTicket = useCallback(async ({ preserveFeedback = false } = {}) => {
    if (!ticketId || !userId || !userRole) {
      return
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    const controller = new AbortController()
    abortControllerRef.current = controller
    const requestId = ++requestIdRef.current

    try {
      const data = await fetchTicketById(ticketId, {
        signal: controller.signal,
      })
      if (requestId !== requestIdRef.current) return

      setTicket(data?.ticket || null)
      setNowMs(Date.now())
      setErrorInfo(null)
      if (!preserveFeedback) {
        setConflictBanner(null)
        setActionError('')
      }
      setLoading(false)
    } catch (err) {
      if (err?.name === 'AbortError' || requestId !== requestIdRef.current) {
        return
      }

      if (err instanceof ApiError) {
        if (err.kind === 'unauthorized' || err.kind === 'inactive') {
          handleSessionInvalidated(err.message)
          return
        }

        if (err.status === 400) {
          setTicket(null)
          setErrorInfo({
            kind: 'malformed',
            title: 'Invalid incident ID',
            message: err.message || 'The requested incident ID is not valid.',
            canRetry: false,
          })
          setLoading(false)
          return
        }

        if (err.status === 403) {
          setTicket(null)
          setExternalAssignIntent(null)
          setActionNotice('')
          setActionError('')
          setConflictBanner(null)
          setErrorInfo({
            kind: 'forbidden',
            title: 'Access denied',
            message:
              err.message ||
              'You do not have permission to view this incident.',
            canRetry: false,
          })
          setLoading(false)
          return
        }

        if (err.status === 404) {
          setTicket(null)
          setErrorInfo({
            kind: 'not_found',
            title: 'Incident not found',
            message:
              err.message || 'No incident was found with this identifier.',
            canRetry: false,
          })
          setLoading(false)
          return
        }

        setTicket(null)
        setErrorInfo({
          kind: err.kind,
          title:
            err.kind === 'network'
              ? 'Server unreachable'
              : 'Unable to load incident',
          message: err.message,
          canRetry: true,
        })
        setLoading(false)
        return
      }

      setTicket(null)
      setErrorInfo({
        kind: 'server',
        title: 'Unable to load incident',
        message: 'An unexpected error occurred while loading this incident.',
        canRetry: true,
      })
      setLoading(false)
    }
  }, [ticketId, userId, userRole, handleSessionInvalidated])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      loadTicket()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      requestIdRef.current += 1
    }
  }, [loadTicket])

  const isActiveTicket = Boolean(ticket && !isTicketCompleted(ticket.status))

  useEffect(() => {
    if (!isActiveTicket) {
      return undefined
    }

    const updateClock = () => setNowMs(Date.now())
    const intervalId = window.setInterval(updateClock, SLA_REFRESH_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [isActiveTicket])

  const revalidateAccessOnFocus = useCallback(() => {
    if (!ticketId || !userId || !userRole || mutationInFlightRef.current) {
      return
    }

    const now = Date.now()
    if (now - lastFocusRevalidateRef.current < 2500) {
      return
    }
    lastFocusRevalidateRef.current = now

    setNowMs(now)
    loadTicket({ preserveFeedback: true })
    setCommentsReloadKey((n) => n + 1)
    setActivityReloadKey((n) => n + 1)
  }, [ticketId, userId, userRole, loadTicket])

  useEffect(() => {
    const handleFocus = () => {
      revalidateAccessOnFocus()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        revalidateAccessOnFocus()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [revalidateAccessOnFocus])

  const handleRefresh = () => {
    setErrorInfo(null)
    setLoading(true)
    setRecommendationsReloadKey((n) => n + 1)
    setCommentsReloadKey((n) => n + 1)
    setActivityReloadKey((n) => n + 1)
    loadTicket()
  }

  const focusFeedback = useCallback(() => {
    window.setTimeout(() => {
      feedbackRef.current?.focus()
    }, 0)
  }, [])

  const runTicketMutation = useCallback(
    async ({ execute, successMessage }) => {
      if (!ticket || mutationInFlightRef.current) {
        return
      }

      mutationInFlightRef.current = true
      setActionPending(true)
      setActionError('')
      setActionNotice('')
      setConflictBanner(null)

      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      requestIdRef.current += 1

      try {
        const result = await execute()
        setExternalAssignIntent(null)

        if (result?.ticket) {
          setTicket(result.ticket)
          setNowMs(Date.now())
        } else {
          await loadTicket({ preserveFeedback: true })
        }

        setRecommendationsReloadKey((n) => n + 1)
        setCommentsReloadKey((n) => n + 1)
        setActivityReloadKey((n) => n + 1)
        setActionNotice(successMessage(result?.ticket || null))
        focusFeedback()
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.kind === 'unauthorized' || err.kind === 'inactive') {
            handleSessionInvalidated(err.message)
            return
          }

          if (err.status === 409) {
            setExternalAssignIntent(null)
            setConflictBanner(classifyTicketMutationConflict(err.message))
            setRecommendationsReloadKey((n) => n + 1)
            setCommentsReloadKey((n) => n + 1)
            setActivityReloadKey((n) => n + 1)
            await loadTicket({ preserveFeedback: true })
            focusFeedback()
          } else if (err.status === 403) {
            setExternalAssignIntent(null)
            setRecommendationsDenied(true)
            setActionError(
              err.message ||
                'You do not have permission to perform this action.',
            )
            setCommentsReloadKey((n) => n + 1)
            setActivityReloadKey((n) => n + 1)
            await loadTicket({ preserveFeedback: true })
            focusFeedback()
          } else if (err.kind === 'network') {
            setActionError(
              'Unable to reach the server to complete this action. Refresh to verify current ticket state before trying again.',
            )
            focusFeedback()
          } else {
            setActionError(err.message || 'Unable to update incident.')
            focusFeedback()
          }
        } else {
          setActionError(
            'An unexpected error occurred while updating this incident.',
          )
          focusFeedback()
        }
      } finally {
        mutationInFlightRef.current = false
        setActionPending(false)
      }
    },
    [ticket, loadTicket, handleSessionInvalidated, focusFeedback],
  )

  const handleAssignDeveloper = useCallback(
    async (assignedDeveloperId) => {
      if (!ticket) return
      await runTicketMutation({
        execute: () =>
          updateTicketAssignmentRequest(ticket.id, {
            assignedDeveloper: assignedDeveloperId,
            version: ticket.version ?? 0,
          }),
        successMessage: (updated) => {
          if (!assignedDeveloperId) {
            return 'Developer assignment removed.'
          }
          return updated?.assignedDeveloper?.name
            ? `Assigned to ${updated.assignedDeveloper.name}.`
            : 'Developer assignment updated.'
        },
      })
    },
    [ticket, runTicketMutation],
  )

  const handleChangePriority = useCallback(
    async (priority) => {
      if (!ticket) return
      await runTicketMutation({
        execute: () =>
          updateTicketPriorityRequest(ticket.id, {
            priority,
            version: ticket.version ?? 0,
          }),
        successMessage: (updated) =>
          `Priority updated to ${updated?.priority || priority} and SLA deadline recalculated from creation time.`,
      })
    },
    [ticket, runTicketMutation],
  )

  const handleChangeCategory = useCallback(
    async (suspectedIssueCategory) => {
      if (!ticket) return
      await runTicketMutation({
        execute: () =>
          updateTicketCategoryRequest(ticket.id, {
            suspectedIssueCategory,
            version: ticket.version ?? 0,
          }),
        successMessage: (updated) =>
          `Suspected issue category updated to ${updated?.suspectedIssueCategory || suspectedIssueCategory}.`,
      })
    },
    [ticket, runTicketMutation],
  )

  const handleTransitionStatus = useCallback(
    async (payload) => {
      if (!ticket) return
      await runTicketMutation({
        execute: () => updateTicketStatusRequest(ticket.id, payload),
        successMessage: (updated) =>
          `Incident status updated to ${updated?.status || payload.status}.`,
      })
    },
    [ticket, runTicketMutation],
  )

  const handleAdminRecommendationsDenied = useCallback((message) => {
    setRecommendationsDenied(true)
    setActionError(
      message || 'Administrator permission is required to view recommendations.',
    )
  }, [])

  const handleTimelineAccessRevalidate = useCallback(() => {
    loadTicket({ preserveFeedback: true })
  }, [loadTicket])

  const handleCommentCreated = useCallback(() => {
    setActivityReloadKey((n) => n + 1)
  }, [])

  const currentUser = useMemo(
    () => (userId && userRole ? { id: userId, role: userRole } : null),
    [userId, userRole],
  )
  const sla = ticket ? computeLiveSlaDisplay(ticket, nowMs) : null
  const showTechnicalSection = ticket ? hasTechnicalPayload(ticket) : false
  const canEdit =
    ticket && currentUser ? canUserEditTicket(currentUser, ticket) : false
  const showAdminRecommendations =
    Boolean(ticket) &&
    canViewAdminRecommendations(currentUser) &&
    !recommendationsDenied &&
    !isTicketCompleted(ticket?.status)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
        >
          <span aria-hidden="true">←</span>
          <span>Back to tickets</span>
        </Link>

        {!loading && ticket && (
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && (
              <Link
                to={`/app/tickets/${encodeURIComponent(ticket.id)}/edit`}
                state={{ backTo }}
                className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
              >
                Edit incident
              </Link>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-3.5 text-[13px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
            >
              Refresh
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div
          aria-busy="true"
          aria-label="Loading incident details"
          className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-6"
        >
          <div className="h-6 w-40 rounded bg-[var(--color-cream)]" />
          <div className="h-8 w-2/3 rounded bg-[var(--color-cream)]" />
          <div className="h-24 w-full rounded bg-[var(--color-cream)]" />
          <p className="text-[13px] text-[var(--color-plum-muted)]">
            Loading incident details...
          </p>
        </div>
      )}

      {!loading && errorInfo && (
        <div
          role="alert"
          className="rounded-xl border border-[#9E1C35]/30 bg-[var(--color-blush)] p-6 text-[var(--color-plum)]"
        >
          <h2 className="font-[family-name:var(--font-sans)] text-[18px] font-semibold text-[#7D1429]">
            {errorInfo.title}
          </h2>
          <p className="mt-1.5 text-[14px] text-[#7D1429]">
            {errorInfo.message}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {errorInfo.canRetry && (
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-emerald-hover)]"
              >
                Retry
              </button>
            )}
            <Link
              to={backTo}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] hover:bg-[var(--color-cream)]"
            >
              Back to tickets
            </Link>
          </div>
        </div>
      )}

      {!loading && !errorInfo && ticket && (
        <>
          {/* Summary header & description */}
          <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-[family-name:var(--font-mono)] text-[13px] font-bold text-[var(--color-plum)]">
                  {ticket.reference}
                </span>
                <span
                  className={`inline-flex rounded px-2.5 py-0.5 text-[12px] font-semibold ${getStatusBadgeClass(
                    ticket.status,
                  )}`}
                >
                  {ticket.status}
                </span>
                <span
                  className={`inline-flex rounded px-2.5 py-0.5 text-[12px] font-semibold ${getPriorityBadgeClass(
                    ticket.priority,
                  )}`}
                >
                  {ticket.priority}
                </span>
              </div>
              <span className="font-[family-name:var(--font-mono)] text-[12px] text-[var(--color-plum-muted)]">
                Revision v{ticket.version ?? 0}
              </span>
            </div>

            <h2 className="mt-3 text-[24px] font-medium leading-snug text-[var(--color-plum)] sm:text-[28px]">
              {ticket.title}
            </h2>

            <div className="mt-4 border-t border-[var(--color-border)] pt-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                Description
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[var(--color-plum)]">
                {ticket.description}
              </p>
            </div>
          </section>

          {/* SLA & Metadata */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {sla && (
              <section
                aria-labelledby="detail-sla-heading"
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs lg:col-span-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="detail-sla-heading"
                    className="font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]"
                  >
                    SLA Target
                  </h3>
                  <span
                    className={`inline-flex rounded px-2.5 py-0.5 text-[12px] font-semibold ${getSlaBadgeClass(
                      sla.state,
                    )}`}
                  >
                    {sla.state}
                  </span>
                </div>

                <dl className="mt-4 space-y-3 text-[14px]">
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Target deadline (local time)
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      <time dateTime={sla.deadline || ''}>
                        {formatLocalDateTime(sla.deadline)}
                      </time>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      {sla.completed ? 'Outcome' : 'Time status'}
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      {sla.statusDetail}
                    </dd>
                  </div>

                  {ticket.reopenedCount > 0 && !sla.completed && (
                    <div>
                      <dt className="text-[12px] text-[var(--color-plum-muted)]">
                        Reopen SLA rule
                      </dt>
                      <dd className="mt-0.5 text-[13px] text-[var(--color-plum-soft)]">
                        Reopened {ticket.reopenedCount}{' '}
                        {ticket.reopenedCount === 1 ? 'time' : 'times'} —
                        continuing against the original deadline.
                      </dd>
                    </div>
                  )}

                  {sla.completed &&
                    sla.resolutionDurationSeconds !== null && (
                      <div>
                        <dt className="text-[12px] text-[var(--color-plum-muted)]">
                          {sla.durationLabel}
                        </dt>
                        <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                          {formatDurationShort(sla.resolutionDurationSeconds)}
                        </dd>
                      </div>
                    )}
                </dl>
              </section>
            )}

            <section
              aria-labelledby="detail-metadata-heading"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs lg:col-span-7"
            >
              <h3
                id="detail-metadata-heading"
                className="font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]"
              >
                Incident details
              </h3>

              <dl className="mt-4 grid grid-cols-1 gap-4 text-[14px] sm:grid-cols-2">
                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Affected module
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    {ticket.affectedModule}
                  </dd>
                </div>

                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Reported by
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    {ticket.reportedBy?.name || '—'}
                  </dd>
                </div>

                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Assigned developer
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    {ticket.assignedDeveloper?.name
                      ? `${ticket.assignedDeveloper.name}${
                          ticket.assignedDeveloper.specialization
                            ? ` (${ticket.assignedDeveloper.specialization})`
                            : ''
                        }`
                      : 'Unassigned'}
                  </dd>
                </div>

                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Reported on
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    <time dateTime={ticket.createdAt}>
                      {formatLocalDateTime(ticket.createdAt)}
                    </time>
                  </dd>
                </div>

                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Last updated
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    <time dateTime={ticket.updatedAt}>
                      {formatLocalDateTime(ticket.updatedAt)}
                    </time>
                  </dd>
                </div>

                {ticket.assignedAt && (
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Assigned at
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      <time dateTime={ticket.assignedAt}>
                        {formatLocalDateTime(ticket.assignedAt)}
                      </time>
                    </dd>
                  </div>
                )}

                {ticket.investigationStartedAt && (
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Investigation started
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      <time dateTime={ticket.investigationStartedAt}>
                        {formatLocalDateTime(ticket.investigationStartedAt)}
                      </time>
                    </dd>
                  </div>
                )}

                {ticket.resolvedAt && (
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Resolved at
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      <time dateTime={ticket.resolvedAt}>
                        {formatLocalDateTime(ticket.resolvedAt)}
                      </time>
                    </dd>
                  </div>
                )}

                {ticket.closedAt && (
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Closed at
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      <time dateTime={ticket.closedAt}>
                        {formatLocalDateTime(ticket.closedAt)}
                      </time>
                    </dd>
                  </div>
                )}

                {ticket.reopenedCount > 0 && (
                  <div>
                    <dt className="text-[12px] text-[var(--color-plum-muted)]">
                      Reopened count
                    </dt>
                    <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                      {ticket.reopenedCount}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          </div>

          {/* Technical & resolution fields (rendered only when returned by API) */}
          {showTechnicalSection && (
            <section
              aria-labelledby="detail-technical-heading"
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
            >
              <h3
                id="detail-technical-heading"
                className="font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]"
              >
                Technical &amp; resolution details
              </h3>

              <dl className="mt-4 grid grid-cols-1 gap-4 text-[14px] sm:grid-cols-2">
                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Suspected issue category
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    {ticket.suspectedIssueCategory || 'Not specified'}
                  </dd>
                </div>

                <div>
                  <dt className="text-[12px] text-[var(--color-plum-muted)]">
                    Environment
                  </dt>
                  <dd className="mt-0.5 font-medium text-[var(--color-plum)]">
                    {ticket.environment || 'Not specified'}
                  </dd>
                </div>
              </dl>

              {ticket.technicalErrorDetails && (
                <div className="mt-4 border-t border-[var(--color-border)] pt-4">
                  <h4 className="font-[family-name:var(--font-sans)] text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                    Technical error details
                  </h4>
                  <p className="mt-1.5 whitespace-pre-wrap break-words rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)] p-3.5 font-[family-name:var(--font-mono)] text-[13px] leading-relaxed text-[var(--color-plum)]">
                    {ticket.technicalErrorDetails}
                  </p>
                </div>
              )}

              {ticket.stepsToReproduce && (
                <div className="mt-4 border-t border-[var(--color-border)] pt-4">
                  <h4 className="font-[family-name:var(--font-sans)] text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                    Steps to reproduce
                  </h4>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[var(--color-plum)]">
                    {ticket.stepsToReproduce}
                  </p>
                </div>
              )}

              {(ticket.rootCause || ticket.resolutionNotes) && (
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2">
                  {ticket.rootCause && (
                    <div>
                      <h4 className="font-[family-name:var(--font-sans)] text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                        Root cause
                      </h4>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[var(--color-plum)]">
                        {ticket.rootCause}
                      </p>
                    </div>
                  )}

                  {ticket.resolutionNotes && (
                    <div>
                      <h4 className="font-[family-name:var(--font-sans)] text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                        Resolution notes
                      </h4>
                      <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[var(--color-plum)]">
                        {ticket.resolutionNotes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Action feedback & conflict banner */}
          {(conflictBanner || actionError || actionNotice) && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              className="space-y-2 focus:outline-none"
            >
              {conflictBanner && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#9E1C35]/40 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
                >
                  <p className="font-semibold">{conflictBanner.title}</p>
                  <p className="mt-1">{conflictBanner.detail}</p>
                </div>
              )}

              {actionError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] font-medium text-[#7D1429]"
                >
                  {actionError}
                </div>
              )}

              {actionNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-[var(--color-emerald)]/35 bg-[var(--color-emerald)]/10 px-4 py-3 text-[13px] font-medium text-[var(--color-plum)]"
                >
                  {actionNotice}
                </div>
              )}
            </div>
          )}

          {/* Admin-only developer recommendations */}
          {showAdminRecommendations && (
            <AdminRecommendationsPanel
              ticket={ticket}
              reloadKey={recommendationsReloadKey}
              canAssign={!isTicketCompleted(ticket.status)}
              actionPending={actionPending}
              onRequestAssign={(dev, triggerEl) =>
                setExternalAssignIntent({ developer: dev, triggerEl })
              }
              onSessionInvalidated={handleSessionInvalidated}
              onPermissionDenied={handleAdminRecommendationsDenied}
            />
          )}

          {/* Role-filtered workflow, assignment, priority, category & status actions */}
          {currentUser && currentUser.role !== 'user' && (
            <TicketActionsPanel
              key={`${ticket.id}:v${ticket.version ?? 0}:${currentUser.id}:${currentUser.role}`}
              user={currentUser}
              ticket={ticket}
              actionPending={actionPending}
              externalAssignIntent={externalAssignIntent}
              onClearExternalAssignIntent={() => setExternalAssignIntent(null)}
              onAssignDeveloper={handleAssignDeveloper}
              onChangePriority={handleChangePriority}
              onChangeCategory={handleChangeCategory}
              onTransitionStatus={handleTransitionStatus}
              onSessionInvalidated={handleSessionInvalidated}
            />
          )}

          {/* Discussion comments, internal notes, and chronological activity history */}
          {currentUser && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <TicketCommentsPanel
                  ticket={ticket}
                  user={currentUser}
                  externalReloadKey={commentsReloadKey}
                  onCommentCreated={handleCommentCreated}
                  onSessionInvalidated={handleSessionInvalidated}
                  onAccessRevalidate={handleTimelineAccessRevalidate}
                />
              </div>
              <div className="min-w-0 lg:col-span-5">
                <TicketActivityPanel
                  ticket={ticket}
                  user={currentUser}
                  reloadKey={activityReloadKey}
                  onSessionInvalidated={handleSessionInvalidated}
                  onAccessRevalidate={handleTimelineAccessRevalidate}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function TicketDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const location = useLocation()

  const candidateBack = location.state?.backTo
  const backTo = isValidWorkspacePath(candidateBack)
    ? getSafeReturnPath(candidateBack)
    : '/app/tickets'

  return (
    <WorkspaceLayout
      title="Incident details"
      subtitle="Incident summary, SLA tracking, workflow actions, and timeline."
    >
      <TicketDetailContent
        key={`${id || 'none'}-${user?.id || 'anon'}-${user?.role || 'none'}`}
        ticketId={id}
        userId={user?.id}
        userRole={user?.role}
        backTo={backTo}
      />
    </WorkspaceLayout>
  )
}
