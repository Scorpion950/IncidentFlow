import {
  ISSUE_CATEGORIES,
  TICKET_ENVIRONMENTS,
  TICKET_FIELD_LIMITS,
  TICKET_MODULES,
  TICKET_PRIORITIES,
} from './ticketConstants.js'

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those',
  'it', 'its', 'when', 'while', 'after', 'before', 'during', 'not', 'no',
  'into', 'over', 'under', 'up', 'down', 'out', 'all', 'any', 'some', 'my',
  'our', 'your', 'their', 'we', 'you', 'they',
])

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/

export const MIN_SIMILAR_QUERY_KEYWORDS = 2

export function extractSimilarKeywords(text) {
  if (typeof text !== 'string') {
    return []
  }

  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

  const unique = []
  const seen = new Set()

  for (const token of tokens) {
    if (token.length < 2 || STOP_WORDS.has(token) || seen.has(token)) {
      continue
    }
    seen.add(token)
    unique.push(token)
  }

  return unique
}

export function hasEnoughSimilarKeywords(title) {
  return extractSimilarKeywords(title).length >= MIN_SIMILAR_QUERY_KEYWORDS
}

export function getInitialCreateFormValues(userRole) {
  return {
    title: '',
    description: '',
    affectedModule: '',
    suspectedIssueCategory: '',
    environment: '',
    technicalErrorDetails: '',
    stepsToReproduce: '',
    priority: userRole === 'admin' ? 'Medium' : '',
    assignedDeveloper: '',
  }
}

export function getEditFormValuesFromTicket(ticket) {
  return {
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    affectedModule: ticket?.affectedModule ?? '',
    suspectedIssueCategory: ticket?.suspectedIssueCategory ?? '',
    environment: ticket?.environment ?? '',
    technicalErrorDetails: ticket?.technicalErrorDetails ?? '',
    stepsToReproduce: ticket?.stepsToReproduce ?? '',
  }
}

export function canUserEditTicket(user, ticket) {
  if (!user || !ticket) {
    return false
  }

  if (user.role === 'admin') {
    return ticket.status !== 'Closed'
  }

  const reporterId = String(ticket.reportedBy?.id ?? ticket.reportedBy ?? '')
  return (
    reporterId === String(user.id) &&
    ticket.status === 'Open' &&
    !ticket.assignedDeveloper
  )
}

function validateCommonFields(values, errors) {
  const title = (values.title || '').trim()
  if (!title) {
    errors.title = 'Title is required'
  } else if (
    title.length < TICKET_FIELD_LIMITS.TITLE_MIN ||
    title.length > TICKET_FIELD_LIMITS.TITLE_MAX
  ) {
    errors.title = `Title must be between ${TICKET_FIELD_LIMITS.TITLE_MIN} and ${TICKET_FIELD_LIMITS.TITLE_MAX} characters`
  }

  const description = (values.description || '').trim()
  if (!description) {
    errors.description = 'Description is required'
  } else if (
    description.length < TICKET_FIELD_LIMITS.DESCRIPTION_MIN ||
    description.length > TICKET_FIELD_LIMITS.DESCRIPTION_MAX
  ) {
    errors.description = `Description must be between ${TICKET_FIELD_LIMITS.DESCRIPTION_MIN} and ${TICKET_FIELD_LIMITS.DESCRIPTION_MAX} characters`
  }

  if (!TICKET_MODULES.includes(values.affectedModule)) {
    errors.affectedModule = 'Select the affected module'
  }
}

function validateTechnicalFields(values, userRole, errors, { isEdit = false } = {}) {
  if (userRole !== 'developer' && userRole !== 'admin') {
    return
  }

  const category = values.suspectedIssueCategory || ''
  if (userRole === 'developer') {
    if (!ISSUE_CATEGORIES.includes(category)) {
      errors.suspectedIssueCategory =
        'Select the suspected issue category (which area may need to fix it)'
    }
  } else if (category && !ISSUE_CATEGORIES.includes(category)) {
    errors.suspectedIssueCategory = 'Select a valid suspected issue category'
  }

  if (values.environment && !TICKET_ENVIRONMENTS.includes(values.environment)) {
    errors.environment = 'Select a valid environment'
  }

  const techDetails = (values.technicalErrorDetails || '').trim()
  if (techDetails.length > TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX) {
    errors.technicalErrorDetails = `Technical error details must not exceed ${TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX} characters`
  }

  const steps = (values.stepsToReproduce || '').trim()
  if (steps.length > TICKET_FIELD_LIMITS.STEPS_MAX) {
    errors.stepsToReproduce = `Steps to reproduce must not exceed ${TICKET_FIELD_LIMITS.STEPS_MAX} characters`
  }

  if (!isEdit && userRole === 'admin') {
    if (values.priority && !TICKET_PRIORITIES.includes(values.priority)) {
      errors.priority = 'Select a valid priority'
    }

    if (
      values.assignedDeveloper &&
      !OBJECT_ID_REGEX.test(values.assignedDeveloper)
    ) {
      errors.assignedDeveloper = 'Select a valid developer or Unassigned'
    }
  }
}

export function validateTicketCreateForm(values, userRole) {
  const errors = {}
  validateCommonFields(values, errors)
  validateTechnicalFields(values, userRole, errors, { isEdit: false })
  return errors
}

export function validateTicketEditForm(values, userRole) {
  const errors = {}
  validateCommonFields(values, errors)
  validateTechnicalFields(values, userRole, errors, { isEdit: true })
  return errors
}

export function buildCreateTicketPayload(values, userRole) {
  const basePayload = {
    title: values.title.trim(),
    description: values.description.trim(),
    affectedModule: values.affectedModule,
  }

  if (userRole === 'user') {
    return basePayload
  }

  const payload = { ...basePayload }

  if (userRole === 'developer') {
    payload.suspectedIssueCategory = values.suspectedIssueCategory
  } else if (values.suspectedIssueCategory) {
    payload.suspectedIssueCategory = values.suspectedIssueCategory
  }

  if (values.environment) {
    payload.environment = values.environment
  }

  const trimmedTech = (values.technicalErrorDetails || '').trim()
  if (trimmedTech) {
    payload.technicalErrorDetails = trimmedTech
  }

  const trimmedSteps = (values.stepsToReproduce || '').trim()
  if (trimmedSteps) {
    payload.stepsToReproduce = trimmedSteps
  }

  if (userRole === 'admin') {
    payload.priority = values.priority || 'Medium'
    if (values.assignedDeveloper) {
      payload.assignedDeveloper = values.assignedDeveloper
    }
  }

  return payload
}

function normalizeOptionalString(val) {
  const trimmed = (val || '').trim()
  return trimmed || null
}

export function buildEditTicketPayload(values, initialTicket, userRole) {
  const baseline = getEditFormValuesFromTicket(initialTicket)
  const payload = {
    version: initialTicket?.version ?? 0,
  }

  const nextTitle = values.title.trim()
  if (nextTitle !== (baseline.title || '').trim()) {
    payload.title = nextTitle
  }

  const nextDescription = values.description.trim()
  if (nextDescription !== (baseline.description || '').trim()) {
    payload.description = nextDescription
  }

  if (values.affectedModule !== baseline.affectedModule) {
    payload.affectedModule = values.affectedModule
  }

  if (userRole === 'developer' || userRole === 'admin') {
    const nextCategory = values.suspectedIssueCategory || null
    const prevCategory = baseline.suspectedIssueCategory || null
    if (initialTicket.status !== 'Resolved' && nextCategory !== prevCategory) {
      payload.suspectedIssueCategory = nextCategory
    }

    const nextEnv = values.environment || null
    const prevEnv = baseline.environment || null
    if (nextEnv !== prevEnv) {
      payload.environment = nextEnv
    }

    const nextTech = normalizeOptionalString(values.technicalErrorDetails)
    const prevTech = normalizeOptionalString(baseline.technicalErrorDetails)
    if (nextTech !== prevTech) {
      payload.technicalErrorDetails = nextTech
    }

    const nextSteps = normalizeOptionalString(values.stepsToReproduce)
    const prevSteps = normalizeOptionalString(baseline.stepsToReproduce)
    if (nextSteps !== prevSteps) {
      payload.stepsToReproduce = nextSteps
    }
  }

  return payload
}

export function getChangedEditFieldKeys(payload) {
  return Object.keys(payload).filter((key) => key !== 'version')
}
