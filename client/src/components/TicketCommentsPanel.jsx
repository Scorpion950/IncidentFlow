import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import {
  createTicketComment,
  fetchTicketComments,
} from '../services/ticketService'
import { formatLocalDateTime } from '../utils/dateUtils'
import { TICKET_FIELD_LIMITS } from '../utils/ticketConstants'
import {
  buildCreateCommentPayload,
  canAccessInternalNotes,
  canPostInternalNote,
  canPostPublicComment,
  filterVisibleCommentsForViewer,
  validateCommentDraft,
} from '../utils/ticketTimelineUtils'

const COMMENTS_PAGE_SIZE = 10

function formatAuthorRole(author) {
  if (!author?.role) return ''
  if (author.role === 'admin') return 'Admin'
  if (author.role === 'developer') {
    return author.specialization
      ? `Developer · ${author.specialization}`
      : 'Developer'
  }
  return 'Reporter'
}

function InternalNoteComposer({
  disabled,
  submitting,
  error,
  notice,
  onSubmitInternal,
}) {
  const [internalDraft, setInternalDraft] = useState('')
  const [validationError, setValidationError] = useState('')

  const trimmedLength = internalDraft.trim().length

  async function handleSubmit(event) {
    event.preventDefault()
    if (disabled || submitting) return

    const err = validateCommentDraft(internalDraft, 'internal')
    if (err) {
      setValidationError(err)
      return
    }

    const succeeded = await onSubmitInternal(internalDraft)
    if (succeeded) {
      setInternalDraft('')
      setValidationError('')
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2.5 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-butter)]/35 p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor="ticket-internal-note-input"
          className="text-[13px] font-semibold text-[var(--color-plum)]"
        >
          Internal note (private to assigned developer &amp; admins)
        </label>
        <span className="text-[12px] text-[var(--color-plum-soft)]">
          {trimmedLength}/{TICKET_FIELD_LIMITS.COMMENT_MAX}
        </span>
      </div>

      <textarea
        id="ticket-internal-note-input"
        rows={3}
        maxLength={TICKET_FIELD_LIMITS.COMMENT_MAX}
        disabled={disabled || submitting}
        value={internalDraft}
        onChange={(e) => {
          setInternalDraft(e.target.value)
          if (validationError) setValidationError('')
        }}
        placeholder="Record technical findings or coordination notes. Not visible to regular users or unassigned reporters."
        className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-[13px] text-[var(--color-plum)] disabled:cursor-not-allowed disabled:opacity-60"
      />

      {validationError ? (
        <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
          {validationError}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
          {error}
        </p>
      ) : null}

      {notice ? (
        <p role="status" className="text-[12px] font-medium text-[var(--color-emerald)]">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-[var(--color-plum-soft)]">
          Never paste passwords, API keys, or personal data.
        </p>
        <button
          type="submit"
          disabled={disabled || submitting}
          className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-plum)] px-4 text-[13px] font-semibold text-[var(--color-cream)] transition-colors hover:bg-[var(--color-plum-soft)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Saving note...' : 'Add internal note'}
        </button>
      </div>
    </form>
  )
}

function CommentsFeedList({
  ticket,
  user,
  allowInternal,
  page,
  onPageChange,
  reloadKey,
  onSyncTotal,
  onSessionInvalidated,
  onPermissionLoss,
}) {
  const [visibilityFilter, setVisibilityFilter] = useState('all')
  const [comments, setComments] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: COMMENTS_PAGE_SIZE,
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
        const data = await fetchTicketComments(
          ticketId,
          {
            page,
            limit: COMMENTS_PAGE_SIZE,
            visibility: effectiveVisibility === 'all' ? '' : effectiveVisibility,
          },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return
        }

        const list = Array.isArray(data?.comments) ? data.comments : []
        const nextPagination = data?.pagination || {
          page,
          limit: COMMENTS_PAGE_SIZE,
          total: list.length,
          totalPages: list.length > 0 ? 1 : 0,
        }

        setComments(list)
        setPagination(nextPagination)
        onSyncTotal?.(nextPagination)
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
            setComments([])
            setLoading(false)
            onPermissionLoss?.(err.message)
            return
          }

          setErrorInfo({
            message:
              err.kind === 'network'
                ? 'Unable to reach the server to load discussion comments.'
                : err.message || 'Unable to load comments right now.',
          })
        } else {
          setErrorInfo({
            message: 'Unable to load comments right now.',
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
    onSyncTotal,
    onSessionInvalidated,
    onPermissionLoss,
  ])

  const visibleComments = filterVisibleCommentsForViewer(comments, user, ticket)
  const totalPages = Math.max(0, Number(pagination.totalPages) || 0)
  const currentPage = Math.max(1, Number(pagination.page) || page)
  const total = Math.max(0, Number(pagination.total) || 0)

  function handleSelectPage(nextPage) {
    onPageChange(nextPage)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-medium text-[var(--color-plum-soft)]">
            {total} {total === 1 ? 'entry' : 'entries'} · chronological order
          </span>
          {allowInternal ? (
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="comments-visibility-filter"
                className="sr-only"
              >
                Filter comment visibility
              </label>
              <select
                id="comments-visibility-filter"
                value={effectiveVisibility}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value)
                  onPageChange(1)
                }}
                className="h-8 rounded-md border border-[var(--color-border-strong)] bg-white px-2 text-[12px] text-[var(--color-plum)]"
              >
                <option value="all">All visible</option>
                <option value="public">Public only</option>
                <option value="internal">Internal notes only</option>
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
          Loading discussion comments...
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
      ) : visibleComments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
          {effectiveVisibility === 'internal'
            ? 'No internal notes recorded yet.'
            : effectiveVisibility === 'public'
              ? 'No public replies posted yet.'
              : 'No discussion comments yet.'}
        </p>
      ) : (
        <ol className="space-y-3">
          {visibleComments.map((comment) => {
            const isInternal = comment.visibility === 'internal'
            const authorRoleLabel = formatAuthorRole(comment.author)
            const key = String(comment.id ?? comment._id)

            return (
              <li
                key={key}
                className={`rounded-lg border p-3.5 sm:p-4 ${
                  isInternal
                    ? 'border-[var(--color-border-strong)] bg-[var(--color-butter)]/35'
                    : 'border-[var(--color-border)] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-[var(--color-plum)]">
                      {comment.author?.name || 'Account user'}
                    </span>
                    {authorRoleLabel ? (
                      <span className="text-[12px] text-[var(--color-plum-soft)]">
                        {authorRoleLabel}
                      </span>
                    ) : null}
                    <span
                      className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                        isInternal
                          ? 'bg-[var(--color-plum)] text-[var(--color-cream)]'
                          : 'border border-[var(--color-border)] bg-[var(--color-cream)] text-[var(--color-plum-soft)]'
                      }`}
                    >
                      {isInternal ? 'Internal note' : 'Public'}
                    </span>
                  </div>
                  <time
                    dateTime={comment.createdAt || ''}
                    className="text-[12px] text-[var(--color-plum-muted)]"
                  >
                    {formatLocalDateTime(comment.createdAt)}
                  </time>
                </div>

                <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[var(--color-plum)]">
                  {comment.message}
                </p>
              </li>
            )
          })}
        </ol>
      )}

      {!loading && !errorInfo && totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[12px] text-[var(--color-plum-soft)]">
          <span>
            Page {currentPage} of {totalPages} ({total} comments)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => handleSelectPage(Math.max(1, currentPage - 1))}
              className="inline-flex h-8 items-center rounded-md border border-[var(--color-border-strong)] bg-white px-3 font-medium text-[var(--color-plum)] hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() =>
                handleSelectPage(Math.min(totalPages, currentPage + 1))
              }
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

function TicketCommentsPanel({
  ticket,
  user,
  externalReloadKey = 0,
  onCommentCreated,
  onSessionInvalidated,
  onAccessRevalidate,
}) {
  const [publicDraft, setPublicDraft] = useState('')
  const [publicValidationError, setPublicValidationError] = useState('')
  const [publicSubmitError, setPublicSubmitError] = useState('')
  const [publicNotice, setPublicNotice] = useState('')

  const [internalSubmitError, setInternalSubmitError] = useState('')
  const [internalNotice, setInternalNotice] = useState('')

  const [submittingType, setSubmittingType] = useState('')
  const submitInFlightRef = useRef(false)

  const [localReloadKey, setLocalReloadKey] = useState(0)
  const [pageState, setPageState] = useState({ scope: '', page: 1 })
  const latestPaginationRef = useRef({
    page: 1,
    limit: COMMENTS_PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })

  const allowInternal = canAccessInternalNotes(user, ticket)
  const accessScopeKey = ticket && user
    ? `${ticket.id}:${user.id}:${user.role}:${allowInternal ? 'internal' : 'public'}`
    : ''

  const handleSyncTotal = useCallback((p) => {
    latestPaginationRef.current = p
  }, [])

  const handleCommentsPageChange = useCallback(
    (nextPage) => {
      setPageState({ scope: accessScopeKey, page: nextPage })
    },
    [accessScopeKey],
  )

  if (!ticket || !user) {
    return null
  }

  const canPostPublic = canPostPublicComment(user, ticket)
  const canPostInternal = canPostInternalNote(user, ticket)
  const isClosed = ticket.status === 'Closed'

  const commentsPage =
    pageState.scope === accessScopeKey ? pageState.page : 1

  async function submitComment(rawMessage, visibility) {
    if (submitInFlightRef.current || isClosed) {
      return false
    }

    const payload = buildCreateCommentPayload({
      message: rawMessage,
      visibility,
    })

    submitInFlightRef.current = true
    setSubmittingType(visibility)
    setPublicSubmitError('')
    setPublicNotice('')
    setInternalSubmitError('')
    setInternalNotice('')

    try {
      await createTicketComment(ticket.id, payload)

      const nextTotal = (latestPaginationRef.current.total || 0) + 1
      const lastPage = Math.max(
        1,
        Math.ceil(nextTotal / COMMENTS_PAGE_SIZE),
      )

      setPageState({ scope: accessScopeKey, page: lastPage })
      setLocalReloadKey((n) => n + 1)

      if (visibility === 'internal') {
        setInternalNotice('Internal note added.')
      } else {
        setPublicDraft('')
        setPublicValidationError('')
        setPublicNotice('Public reply posted.')
      }

      onCommentCreated?.()
      return true
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.kind === 'unauthorized' || err.kind === 'inactive') {
          onSessionInvalidated?.(err.message)
          return false
        }

        const errMsg =
          err.kind === 'network'
            ? 'Unable to reach the server to post this comment. Your draft has been kept.'
            : err.message || 'Unable to post comment right now.'

        if (visibility === 'internal') {
          setInternalSubmitError(errMsg)
        } else {
          setPublicSubmitError(errMsg)
        }

        if (err.status === 403 || err.status === 400) {
          onAccessRevalidate?.()
        }
      } else {
        const fallback = 'An unexpected error occurred while posting.'
        if (visibility === 'internal') {
          setInternalSubmitError(fallback)
        } else {
          setPublicSubmitError(fallback)
        }
      }
      return false
    } finally {
      submitInFlightRef.current = false
      setSubmittingType('')
    }
  }

  async function handlePublicSubmit(event) {
    event.preventDefault()
    if (!canPostPublic || submitInFlightRef.current) return

    const err = validateCommentDraft(publicDraft, 'public')
    if (err) {
      setPublicValidationError(err)
      return
    }

    await submitComment(publicDraft, 'public')
  }

  async function handleInternalSubmit(draftText) {
    if (!canPostInternal || submitInFlightRef.current) return false
    return submitComment(draftText, 'internal')
  }

  return (
    <section
      aria-labelledby="ticket-comments-heading"
      className="space-y-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-[var(--color-border)] pb-3">
        <h3
          id="ticket-comments-heading"
          className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
        >
          Discussion &amp; notes
        </h3>
        <p className="mt-0.5 text-[13px] text-[var(--color-plum-soft)]">
          {allowInternal
            ? 'Public replies are visible to everyone with access to this ticket. Internal notes stay limited to administrators and the assigned developer.'
            : 'Public updates between the reporter and development team.'}
        </p>
      </div>

      <CommentsFeedList
        key={accessScopeKey}
        ticket={ticket}
        user={user}
        allowInternal={allowInternal}
        page={commentsPage}
        onPageChange={handleCommentsPageChange}
        reloadKey={externalReloadKey + localReloadKey}
        onSyncTotal={handleSyncTotal}
        onSessionInvalidated={onSessionInvalidated}
        onPermissionLoss={onAccessRevalidate}
      />

      {isClosed ? (
        <div
          role="note"
          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)] px-4 py-3 text-[13px] text-[var(--color-plum-soft)]"
        >
          This incident is Closed. Discussion is read-only unless reopened by an
          administrator.
        </div>
      ) : (
        <div className="space-y-4 border-t border-[var(--color-border)] pt-4">
          {/* Public reply form (isolated draft) */}
          <form
            onSubmit={handlePublicSubmit}
            className="space-y-2.5 rounded-lg border border-[var(--color-border)] bg-white p-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="ticket-public-reply-input"
                className="text-[13px] font-semibold text-[var(--color-plum)]"
              >
                Public reply (visible to reporter and development team)
              </label>
              <span className="text-[12px] text-[var(--color-plum-soft)]">
                {publicDraft.trim().length}/{TICKET_FIELD_LIMITS.COMMENT_MAX}
              </span>
            </div>

            <textarea
              id="ticket-public-reply-input"
              rows={3}
              maxLength={TICKET_FIELD_LIMITS.COMMENT_MAX}
              disabled={!canPostPublic || Boolean(submittingType)}
              value={publicDraft}
              onChange={(e) => {
                setPublicDraft(e.target.value)
                if (publicValidationError) setPublicValidationError('')
                if (publicSubmitError) setPublicSubmitError('')
                if (publicNotice) setPublicNotice('')
              }}
              placeholder="Share a public status update, clarification, or reproduction question..."
              className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-[13px] text-[var(--color-plum)] disabled:cursor-not-allowed disabled:opacity-60"
            />

            {publicValidationError ? (
              <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
                {publicValidationError}
              </p>
            ) : null}

            {publicSubmitError ? (
              <p role="alert" className="text-[12px] font-medium text-[#8B1A2B]">
                {publicSubmitError}
              </p>
            ) : null}

            {publicNotice ? (
              <p
                role="status"
                className="text-[12px] font-medium text-[var(--color-emerald)]"
              >
                {publicNotice}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="submit"
                disabled={!canPostPublic || Boolean(submittingType)}
                className="inline-flex h-9 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submittingType === 'public'
                  ? 'Posting reply...'
                  : 'Post public reply'}
              </button>
            </div>
          </form>

          {/* Internal note form (rendered & preserved ONLY for admin or assigned developer) */}
          {canPostInternal ? (
            <InternalNoteComposer
              key={`${accessScopeKey}:internal-composer`}
              disabled={Boolean(submittingType)}
              submitting={submittingType === 'internal'}
              error={internalSubmitError}
              notice={internalNotice}
              onSubmitInternal={handleInternalSubmit}
            />
          ) : null}
        </div>
      )}
    </section>
  )
}

export default TicketCommentsPanel
