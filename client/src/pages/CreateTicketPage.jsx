import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import TicketForm from '../components/TicketForm'
import WorkspaceLayout from '../components/WorkspaceLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { createTicketRequest, fetchSimilarTickets } from '../services/ticketService'
import { getSafeReturnPath, isValidWorkspacePath } from '../utils/redirectUtils'
import { getStatusBadgeClass } from '../utils/ticketConstants'
import {
  buildCreateTicketPayload,
  getInitialCreateFormValues,
  hasEnoughSimilarKeywords,
  validateTicketCreateForm,
} from '../utils/ticketFormUtils'

const SIMILAR_DEBOUNCE_MS = 350
const MAX_SIMILAR_RESULTS = 5

function CreateTicketFormShell({ user, onSessionInvalidated }) {
  const navigate = useNavigate()
  const location = useLocation()
  const candidateBack = location.state?.backTo
  const backTo = isValidWorkspacePath(candidateBack)
    ? getSafeReturnPath(candidateBack)
    : '/app/tickets'
  const backLabel = backTo === '/app' ? 'Back to dashboard' : 'Back to tickets'

  const [values, setValues] = useState(() => getInitialCreateFormValues(user.role))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submitInFlightRef = useRef(false)

  const [similarTickets, setSimilarTickets] = useState([])
  const [similarLoading, setSimilarLoading] = useState(false)
  const [similarError, setSimilarError] = useState('')
  const similarRequestIdRef = useRef(0)
  const similarControllerRef = useRef(null)

  const canCheckSimilar = hasEnoughSimilarKeywords(values.title)

  function cancelPendingSimilarCheck() {
    similarRequestIdRef.current += 1
    if (similarControllerRef.current) {
      similarControllerRef.current.abort()
      similarControllerRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      if (similarControllerRef.current) {
        similarControllerRef.current.abort()
      }
    }
  }, [])

  useEffect(() => {
    if (!canCheckSimilar) {
      return undefined
    }

    const requestId = similarRequestIdRef.current + 1
    similarRequestIdRef.current = requestId

    const timerId = window.setTimeout(async () => {
      if (similarControllerRef.current) {
        similarControllerRef.current.abort()
      }
      const controller = new AbortController()
      similarControllerRef.current = controller

      setSimilarLoading(true)
      setSimilarError('')

      try {
        const data = await fetchSimilarTickets(
          {
            title: values.title,
            affectedModule: values.affectedModule || undefined,
          },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || similarRequestIdRef.current !== requestId) {
          return
        }

        const list = Array.isArray(data?.similarTickets) ? data.similarTickets : []
        setSimilarTickets(list.slice(0, MAX_SIMILAR_RESULTS))
        setSimilarLoading(false)
      } catch (err) {
        if (err?.name === 'AbortError' || similarRequestIdRef.current !== requestId) {
          return
        }

        if (err instanceof ApiError && err.kind === 'unauthorized') {
          onSessionInvalidated()
          return
        }

        setSimilarTickets([])
        setSimilarLoading(false)
        setSimilarError(
          'Could not check for similar active incidents right now. You can still submit your report.',
        )
      }
    }, SIMILAR_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [canCheckSimilar, onSessionInvalidated, values.affectedModule, values.title])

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

    if (fieldName === 'title' && !hasEnoughSimilarKeywords(fieldValue)) {
      cancelPendingSimilarCheck()
      setSimilarTickets([])
      setSimilarLoading(false)
      setSimilarError('')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitInFlightRef.current) {
      return
    }

    const validationErrors = validateTicketCreateForm(values, user.role)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please review the highlighted fields before submitting.')
      return
    }

    const payload = buildCreateTicketPayload(values, user.role)
    submitInFlightRef.current = true
    setSubmitting(true)
    setSubmitError('')

    try {
      const response = await createTicketRequest(payload)
      const createdId = response?.ticket?.id

      if (createdId) {
        navigate(`/app/tickets/${encodeURIComponent(createdId)}`, {
          state: { backTo },
        })
      } else {
        navigate('/app/tickets')
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.kind === 'unauthorized') {
          onSessionInvalidated()
          return
        }

        if (err.kind === 'network') {
          setSubmitError(
            'Unable to confirm whether your report was saved because the server could not be reached. Please check Recent incidents or Tickets before submitting again.',
          )
        } else if (err.kind === 'rate_limit') {
          setSubmitError(err.message || 'Too many requests. Please wait a moment and try again.')
        } else {
          setSubmitError(err.message || 'Unable to create this incident right now.')
        }
      } else {
        setSubmitError('An unexpected error occurred while submitting the incident.')
      }

      submitInFlightRef.current = false
      setSubmitting(false)
    }
  }

  const similarSlot =
    canCheckSimilar && (similarLoading || similarError || similarTickets.length > 0) ? (
      <div
        aria-live="polite"
        className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-cream)]/80 p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-[var(--color-plum)]">
            {similarLoading
              ? 'Checking for similar active incidents...'
              : similarTickets.length > 0
                ? 'Possible matching active incidents'
                : 'Similar incident check'}
          </h3>
          {similarTickets.length > 0 ? (
            <span className="text-[12px] text-[var(--color-plum-soft)]">
              Inspecting opens in a new tab so your draft stays here
            </span>
          ) : null}
        </div>

        {similarError ? (
          <p className="mt-2 text-[12px] text-[var(--color-plum-soft)]">{similarError}</p>
        ) : null}

        {similarTickets.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {similarTickets.map((item) => {
              const targetId = item.id || item._id
              const matchPercent =
                typeof item.similarityPercentage === 'number'
                  ? `${Math.round(item.similarityPercentage)}% match`
                  : null

              return (
                <li
                  key={targetId || item.reference}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border)] bg-white px-3 py-2.5 text-[13px]"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-[var(--color-plum)]">
                        {item.reference}
                      </span>
                      <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-cream)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-plum-soft)]">
                        {item.affectedModule}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                      {matchPercent ? (
                        <span className="text-[11px] font-medium text-[var(--color-emerald)]">
                          {matchPercent}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate font-medium text-[var(--color-plum)]">{item.title}</p>
                  </div>

                  {targetId ? (
                    <Link
                      to={`/app/tickets/${encodeURIComponent(targetId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-cream)] px-3 text-[12px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/45"
                    >
                      Inspect
                      <span className="sr-only"> {item.reference} (opens in a new tab)</span>
                    </Link>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    ) : null

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={backTo}
            className="inline-flex items-center text-[13px] font-medium text-[var(--color-emerald)] underline underline-offset-4 hover:text-[var(--color-emerald-hover)]"
          >
            {backLabel}
          </Link>
          <p className="mt-1.5 text-[14px] text-[var(--color-plum-soft)]">
            Submit a new incident report. Similar active incidents you can access will appear
            automatically as you type a descriptive title.
          </p>
        </div>
      </div>

      <TicketForm
        mode="create"
        userRole={user.role}
        values={values}
        onChangeField={handleChangeField}
        errors={errors}
        submitError={submitError}
        submitting={submitting}
        onSubmit={handleSubmit}
        submitLabel="Submit incident"
        cancelTo={backTo}
        similarSlot={similarSlot}
      />
    </div>
  )
}

function CreateTicketPage() {
  const { user, handleSessionInvalidated } = useAuth()

  if (!user) {
    return null
  }

  return (
    <WorkspaceLayout
      title="Report incident"
      subtitle="Submit a new incident report with role-appropriate details."
    >
      <CreateTicketFormShell
        key={`${user.id}:${user.role}`}
        user={user}
        onSessionInvalidated={handleSessionInvalidated}
      />
    </WorkspaceLayout>
  )
}

export default CreateTicketPage
