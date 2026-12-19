import { Link } from 'react-router-dom'
import {
  ISSUE_CATEGORIES,
  TICKET_ENVIRONMENTS,
  TICKET_FIELD_LIMITS,
  TICKET_MODULES,
  TICKET_PRIORITIES,
} from '../utils/ticketConstants'
import DeveloperPicker from './DeveloperPicker'

const INPUT_BASE_CLASS =
  'w-full rounded-md border bg-white px-3 py-2 text-[14px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-soft)]/60 disabled:cursor-not-allowed disabled:opacity-60'

function getFieldBorderClass(hasError) {
  return hasError
    ? 'border-[#9E1C35] focus:outline-2 focus:outline-[#9E1C35]'
    : 'border-[var(--color-border-strong)]'
}

function TicketForm({
  mode = 'create',
  categoryLocked = false,
  userRole = 'user',
  values,
  onChangeField,
  errors = {},
  submitError = '',
  submitting = false,
  onSubmit,
  submitLabel,
  cancelTo = '/app/tickets',
  cancelLabel = 'Cancel',
  similarSlot = null,
}) {
  const showTechnicalFields = userRole === 'developer' || userRole === 'admin'
  const showAdminCreateFields = mode === 'create' && userRole === 'admin'
  const isCategoryRequired = userRole === 'developer'

  const titleLength = (values.title || '').trim().length
  const descriptionLength = (values.description || '').trim().length
  const techDetailsLength = (values.technicalErrorDetails || '').trim().length
  const stepsLength = (values.stepsToReproduce || '').trim().length

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {submitError ? (
        <div
          role="alert"
          className="rounded-lg border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[14px] text-[#7D1429]"
        >
          {submitError}
        </div>
      ) : null}

      <section
        aria-labelledby="incident-summary-heading"
        className="space-y-5 rounded-xl border border-[var(--color-border)] bg-white p-5 sm:p-6"
      >
        <div className="border-b border-[var(--color-border)] pb-3">
          <h2
            id="incident-summary-heading"
            className="text-[18px] font-semibold text-[var(--color-plum)]"
          >
            Incident summary
          </h2>
          <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
            Provide a concise title, where the issue appeared, and enough detail for the team to
            investigate.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="ticket-title"
              className="block text-[14px] font-semibold text-[var(--color-plum)]"
            >
              Title <span aria-hidden="true">*</span>
            </label>
            <span className="text-[12px] text-[var(--color-plum-soft)]">
              {titleLength}/{TICKET_FIELD_LIMITS.TITLE_MAX}
            </span>
          </div>
          <input
            id="ticket-title"
            name="title"
            type="text"
            required
            maxLength={TICKET_FIELD_LIMITS.TITLE_MAX}
            disabled={submitting}
            value={values.title}
            onChange={(event) => onChangeField('title', event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={
              errors.title ? 'ticket-title-hint ticket-title-error' : 'ticket-title-hint'
            }
            placeholder="Example: Checkout payment fails with timeout after confirmation"
            className={`h-10 ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.title))}`}
          />
          <p id="ticket-title-hint" className="text-[12px] text-[var(--color-plum-soft)]">
            {TICKET_FIELD_LIMITS.TITLE_MIN}–{TICKET_FIELD_LIMITS.TITLE_MAX} characters describing
            the core problem.
          </p>
          {errors.title ? (
            <p
              id="ticket-title-error"
              role="alert"
              className="text-[13px] font-medium text-[#8B1A2B]"
            >
              {errors.title}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ticket-affected-module"
            className="block text-[14px] font-semibold text-[var(--color-plum)]"
          >
            Affected module <span aria-hidden="true">*</span>
          </label>
          <select
            id="ticket-affected-module"
            name="affectedModule"
            required
            disabled={submitting}
            value={values.affectedModule}
            onChange={(event) => onChangeField('affectedModule', event.target.value)}
            aria-invalid={Boolean(errors.affectedModule)}
            aria-describedby={
              errors.affectedModule
                ? 'ticket-module-hint ticket-module-error'
                : 'ticket-module-hint'
            }
            className={`h-10 ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.affectedModule))}`}
          >
            <option value="">Select affected module</option>
            {TICKET_MODULES.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </select>
          <p id="ticket-module-hint" className="text-[12px] text-[var(--color-plum-soft)]">
            Affected module means where the problem appeared (for example, Payment Gateway or
            Authentication).
          </p>
          {errors.affectedModule ? (
            <p
              id="ticket-module-error"
              role="alert"
              className="text-[13px] font-medium text-[#8B1A2B]"
            >
              {errors.affectedModule}
            </p>
          ) : null}
        </div>

        {similarSlot}

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="ticket-description"
              className="block text-[14px] font-semibold text-[var(--color-plum)]"
            >
              Description <span aria-hidden="true">*</span>
            </label>
            <span className="text-[12px] text-[var(--color-plum-soft)]">
              {descriptionLength}/{TICKET_FIELD_LIMITS.DESCRIPTION_MAX}
            </span>
          </div>
          <textarea
            id="ticket-description"
            name="description"
            required
            rows={5}
            maxLength={TICKET_FIELD_LIMITS.DESCRIPTION_MAX}
            disabled={submitting}
            value={values.description}
            onChange={(event) => onChangeField('description', event.target.value)}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description
                ? 'ticket-description-hint ticket-description-error'
                : 'ticket-description-hint'
            }
            placeholder="Describe what happened, what you expected instead, and how frequently it occurs."
            className={`min-h-[120px] ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.description))}`}
          />
          <p id="ticket-description-hint" className="text-[12px] text-[var(--color-plum-soft)]">
            {TICKET_FIELD_LIMITS.DESCRIPTION_MIN}–{TICKET_FIELD_LIMITS.DESCRIPTION_MAX} characters.
            Do not include passwords, tokens, or personal information.
          </p>
          {errors.description ? (
            <p
              id="ticket-description-error"
              role="alert"
              className="text-[13px] font-medium text-[#8B1A2B]"
            >
              {errors.description}
            </p>
          ) : null}
        </div>
      </section>

      {showTechnicalFields ? (
        <section
          aria-labelledby="technical-details-heading"
          className="space-y-5 rounded-xl border border-[var(--color-border)] bg-white p-5 sm:p-6"
        >
          <div className="border-b border-[var(--color-border)] pb-3">
            <h2
              id="technical-details-heading"
              className="text-[18px] font-semibold text-[var(--color-plum)]"
            >
              Technical context
            </h2>
            <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
              Capture the suspected technical area, environment, diagnostics, and reproduction
              notes.
            </p>
          </div>

          <div
            role="note"
            className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-butter)]/45 px-4 py-3 text-[13px] text-[var(--color-plum)]"
          >
            <strong className="font-semibold">Security reminder:</strong> Never paste passwords, API
            keys, access tokens, cookies, card numbers, or personal customer information into
            technical text fields.
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="ticket-suspected-category"
                className="block text-[14px] font-semibold text-[var(--color-plum)]"
              >
                Suspected issue category{' '}
                {isCategoryRequired ? (
                  <span aria-hidden="true">*</span>
                ) : (
                  <span className="font-normal text-[var(--color-plum-soft)]">(optional)</span>
                )}
              </label>
              <select
                id="ticket-suspected-category"
                name="suspectedIssueCategory"
                required={isCategoryRequired}
                disabled={submitting || categoryLocked}
                value={values.suspectedIssueCategory}
                onChange={(event) => onChangeField('suspectedIssueCategory', event.target.value)}
                aria-invalid={Boolean(errors.suspectedIssueCategory)}
                aria-describedby={
                  errors.suspectedIssueCategory
                    ? 'ticket-category-hint ticket-category-error'
                    : 'ticket-category-hint'
                }
                className={`h-10 ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.suspectedIssueCategory))}`}
              >
                <option value="">
                  {isCategoryRequired
                    ? 'Select suspected issue category'
                    : 'Not specified / Decide later'}
                </option>
                {ISSUE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <p id="ticket-category-hint" className="text-[12px] text-[var(--color-plum-soft)]">
                {categoryLocked
                  ? 'Reopen this incident before changing its category.'
                  : 'Choose the team that can fix the issue. A Payment Gateway problem may need a Database specialist.'}
              </p>
              {errors.suspectedIssueCategory ? (
                <p
                  id="ticket-category-error"
                  role="alert"
                  className="text-[13px] font-medium text-[#8B1A2B]"
                >
                  {errors.suspectedIssueCategory}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ticket-environment"
                className="block text-[14px] font-semibold text-[var(--color-plum)]"
              >
                Environment{' '}
                <span className="font-normal text-[var(--color-plum-soft)]">(optional)</span>
              </label>
              <select
                id="ticket-environment"
                name="environment"
                disabled={submitting}
                value={values.environment}
                onChange={(event) => onChangeField('environment', event.target.value)}
                aria-invalid={Boolean(errors.environment)}
                aria-describedby={
                  errors.environment ? 'ticket-env-hint ticket-env-error' : 'ticket-env-hint'
                }
                className={`h-10 ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.environment))}`}
              >
                <option value="">Not specified</option>
                {TICKET_ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
              <p id="ticket-env-hint" className="text-[12px] text-[var(--color-plum-soft)]">
                Where the failure was observed (Development, Testing, or Production).
              </p>
              {errors.environment ? (
                <p
                  id="ticket-env-error"
                  role="alert"
                  className="text-[13px] font-medium text-[#8B1A2B]"
                >
                  {errors.environment}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="ticket-technical-details"
                className="block text-[14px] font-semibold text-[var(--color-plum)]"
              >
                Technical error details{' '}
                <span className="font-normal text-[var(--color-plum-soft)]">(optional)</span>
              </label>
              <span className="text-[12px] text-[var(--color-plum-soft)]">
                {techDetailsLength}/{TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX}
              </span>
            </div>
            <textarea
              id="ticket-technical-details"
              name="technicalErrorDetails"
              rows={5}
              maxLength={TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX}
              disabled={submitting}
              value={values.technicalErrorDetails}
              onChange={(event) => onChangeField('technicalErrorDetails', event.target.value)}
              aria-invalid={Boolean(errors.technicalErrorDetails)}
              aria-describedby={
                errors.technicalErrorDetails
                  ? 'ticket-tech-hint ticket-tech-error'
                  : 'ticket-tech-hint'
              }
              placeholder="Paste redacted error codes, HTTP status codes, or sanitized stack traces."
              className={`min-h-[110px] font-mono text-[13px] ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.technicalErrorDetails))}`}
            />
            <p id="ticket-tech-hint" className="text-[12px] text-[var(--color-plum-soft)]">
              Redact secrets, authorization headers, and personal identifiers before saving.
            </p>
            {errors.technicalErrorDetails ? (
              <p
                id="ticket-tech-error"
                role="alert"
                className="text-[13px] font-medium text-[#8B1A2B]"
              >
                {errors.technicalErrorDetails}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="ticket-steps-to-reproduce"
                className="block text-[14px] font-semibold text-[var(--color-plum)]"
              >
                Steps to reproduce{' '}
                <span className="font-normal text-[var(--color-plum-soft)]">(optional)</span>
              </label>
              <span className="text-[12px] text-[var(--color-plum-soft)]">
                {stepsLength}/{TICKET_FIELD_LIMITS.STEPS_MAX}
              </span>
            </div>
            <textarea
              id="ticket-steps-to-reproduce"
              name="stepsToReproduce"
              rows={4}
              maxLength={TICKET_FIELD_LIMITS.STEPS_MAX}
              disabled={submitting}
              value={values.stepsToReproduce}
              onChange={(event) => onChangeField('stepsToReproduce', event.target.value)}
              aria-invalid={Boolean(errors.stepsToReproduce)}
              aria-describedby={
                errors.stepsToReproduce ? 'ticket-steps-hint ticket-steps-error' : 'ticket-steps-hint'
              }
              placeholder="1. Open checkout page&#10;2. Submit order with saved card&#10;3. Observe 504 timeout after 15 seconds"
              className={`min-h-[96px] ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.stepsToReproduce))}`}
            />
            <p id="ticket-steps-hint" className="text-[12px] text-[var(--color-plum-soft)]">
              List numbered steps without sensitive test credentials.
            </p>
            {errors.stepsToReproduce ? (
              <p
                id="ticket-steps-error"
                role="alert"
                className="text-[13px] font-medium text-[#8B1A2B]"
              >
                {errors.stepsToReproduce}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {showAdminCreateFields ? (
        <section
          aria-labelledby="admin-triage-heading"
          className="space-y-5 rounded-xl border border-[var(--color-border)] bg-white p-5 sm:p-6"
        >
          <div className="border-b border-[var(--color-border)] pb-3">
            <h2
              id="admin-triage-heading"
              className="text-[18px] font-semibold text-[var(--color-plum)]"
            >
              Priority &amp; assignment
            </h2>
            <p className="mt-1 text-[13px] text-[var(--color-plum-soft)]">
              Set the official priority (used for SLA target calculation) and optionally assign an
              active developer immediately.
            </p>
          </div>

          <div className="space-y-1.5 sm:max-w-xs">
            <label
              htmlFor="ticket-priority"
              className="block text-[14px] font-semibold text-[var(--color-plum)]"
            >
              Priority
            </label>
            <select
              id="ticket-priority"
              name="priority"
              disabled={submitting}
              value={values.priority}
              onChange={(event) => onChangeField('priority', event.target.value)}
              aria-invalid={Boolean(errors.priority)}
              aria-describedby={
                errors.priority ? 'ticket-priority-hint ticket-priority-error' : 'ticket-priority-hint'
              }
              className={`h-10 ${INPUT_BASE_CLASS} ${getFieldBorderClass(Boolean(errors.priority))}`}
            >
              {TICKET_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
            <p id="ticket-priority-hint" className="text-[12px] text-[var(--color-plum-soft)]">
              Defaults to Medium. Determines the initial SLA deadline.
            </p>
            {errors.priority ? (
              <p
                id="ticket-priority-error"
                role="alert"
                className="text-[13px] font-medium text-[#8B1A2B]"
              >
                {errors.priority}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <span className="block text-[14px] font-semibold text-[var(--color-plum)]">
              Assign developer{' '}
              <span className="font-normal text-[var(--color-plum-soft)]">(optional)</span>
            </span>
            <DeveloperPicker
              value={values.assignedDeveloper}
              onChange={(developerId) => onChangeField('assignedDeveloper', developerId)}
              disabled={submitting}
              error={errors.assignedDeveloper}
            />
          </div>
        </section>
      ) : null}

      {mode === 'edit' && userRole === 'admin' ? (
        <p className="rounded-lg border border-[var(--color-border)] bg-[var(--color-cream)] px-4 py-3 text-[13px] text-[var(--color-plum-soft)]">
          This form updates general incident details and technical notes. Priority, assignment, and
          status transitions are managed through dedicated workflow controls.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Link
          to={cancelTo}
          className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[14px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
        >
          {cancelLabel}
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? mode === 'edit'
              ? 'Saving changes...'
              : 'Submitting incident...'
            : submitLabel || (mode === 'edit' ? 'Save changes' : 'Submit incident')}
        </button>
      </div>
    </form>
  )
}

export default TicketForm
