import {
  ACTIVE_ASSIGNED_STATUSES,
  COMMENT_VISIBILITIES,
  ISSUE_CATEGORIES,
  SLA_STATES,
  TICKET_ENVIRONMENTS,
  TICKET_FIELD_LIMITS,
  TICKET_MODULES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from './ticketConstants.js'
import { isValidObjectId, MAX_PAGE_SIZE } from './validation.js'

const CREATE_FIELDS_BY_ROLE = {
  user: new Set(['title', 'description', 'affectedModule']),
  developer: new Set([
    'title',
    'description',
    'affectedModule',
    'suspectedIssueCategory',
    'environment',
    'technicalErrorDetails',
    'stepsToReproduce',
  ]),
  admin: new Set([
    'title',
    'description',
    'affectedModule',
    'suspectedIssueCategory',
    'environment',
    'technicalErrorDetails',
    'stepsToReproduce',
    'priority',
    'assignedDeveloper',
  ]),
}

const UPDATE_FIELDS_BY_ROLE = {
  user: new Set(['title', 'description', 'affectedModule', 'version']),
  developer: new Set([
    'title',
    'description',
    'affectedModule',
    'suspectedIssueCategory',
    'environment',
    'technicalErrorDetails',
    'stepsToReproduce',
    'version',
  ]),
  admin: new Set([
    'title',
    'description',
    'affectedModule',
    'suspectedIssueCategory',
    'environment',
    'technicalErrorDetails',
    'stepsToReproduce',
    'version',
  ]),
}

const ALLOWED_ASSIGNMENT_FIELDS = new Set(['assignedDeveloper', 'version'])
const ALLOWED_PRIORITY_FIELDS = new Set(['priority', 'version'])
const ALLOWED_CATEGORY_FIELDS = new Set(['suspectedIssueCategory', 'version'])
const ALLOWED_STATUS_FIELDS = new Set([
  'status',
  'version',
  'rootCause',
  'resolutionNotes',
  'reason',
])
const ALLOWED_COMMENT_FIELDS = new Set(['message', 'visibility'])

const ALLOWED_SORT_OPTIONS = new Set([
  'newest',
  'oldest',
  'priority_desc',
  'priority_asc',
])

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateAllowedFields(body, allowedSet, actionLabel = 'request') {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const unexpected = Object.keys(body).find((field) => !allowedSet.has(field))
  if (unexpected) {
    return { error: `Field "${unexpected}" is not allowed in ${actionLabel}` }
  }

  return {}
}

function validateVersion(version) {
  if (!Number.isInteger(version) || version < 0) {
    return { error: 'Valid ticket version is required for updates' }
  }
  return { data: version }
}

function validateRequiredString(value, fieldName, min, max) {
  if (typeof value !== 'string') {
    return { error: `${fieldName} must be a string` }
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return { error: `${fieldName} cannot be empty` }
  }

  if (trimmed.length < min || trimmed.length > max) {
    return {
      error: `${fieldName} must be between ${min} and ${max} characters`,
    }
  }

  return { data: trimmed }
}

function validateOptionalText(value, fieldName, max) {
  if (value === null || value === undefined) {
    return { data: null }
  }

  if (typeof value !== 'string') {
    return { error: `${fieldName} must be a string` }
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return { data: null }
  }

  if (trimmed.length > max) {
    return { error: `${fieldName} must not exceed ${max} characters` }
  }

  return { data: trimmed }
}

function validateEnumValue(value, allowedValues, fieldName) {
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    return {
      error: `${fieldName} must be one of: ${allowedValues.join(', ')}`,
    }
  }
  return { data: value }
}

export function validateTicketCreationInput(body, userRole) {
  const allowedFields = CREATE_FIELDS_BY_ROLE[userRole]
  if (!allowedFields) {
    return { error: 'Invalid user role' }
  }

  const fieldCheck = validateAllowedFields(body, allowedFields, 'ticket creation')
  if (fieldCheck.error) return fieldCheck

  const titleResult = validateRequiredString(
    body.title,
    'Title',
    TICKET_FIELD_LIMITS.TITLE_MIN,
    TICKET_FIELD_LIMITS.TITLE_MAX,
  )
  if (titleResult.error) return { error: titleResult.error }

  const descriptionResult = validateRequiredString(
    body.description,
    'Description',
    TICKET_FIELD_LIMITS.DESCRIPTION_MIN,
    TICKET_FIELD_LIMITS.DESCRIPTION_MAX,
  )
  if (descriptionResult.error) return { error: descriptionResult.error }

  const moduleResult = validateEnumValue(
    body.affectedModule,
    TICKET_MODULES,
    'Affected module',
  )
  if (moduleResult.error) return { error: moduleResult.error }

  const data = {
    title: titleResult.data,
    description: descriptionResult.data,
    affectedModule: moduleResult.data,
    suspectedIssueCategory: null,
    environment: null,
    technicalErrorDetails: null,
    stepsToReproduce: null,
    priority: 'Medium',
    assignedDeveloper: null,
  }

  if (userRole === 'developer' || userRole === 'admin') {
    if (userRole === 'developer') {
      const categoryResult = validateEnumValue(
        body.suspectedIssueCategory,
        ISSUE_CATEGORIES,
        'Suspected issue category',
      )
      if (categoryResult.error) return { error: categoryResult.error }
      data.suspectedIssueCategory = categoryResult.data
    } else if (
      body.suspectedIssueCategory !== undefined &&
      body.suspectedIssueCategory !== null
    ) {
      const categoryResult = validateEnumValue(
        body.suspectedIssueCategory,
        ISSUE_CATEGORIES,
        'Suspected issue category',
      )
      if (categoryResult.error) return { error: categoryResult.error }
      data.suspectedIssueCategory = categoryResult.data
    }

    if (body.environment !== undefined && body.environment !== null) {
      const envResult = validateEnumValue(
        body.environment,
        TICKET_ENVIRONMENTS,
        'Environment',
      )
      if (envResult.error) return { error: envResult.error }
      data.environment = envResult.data
    }

    const techResult = validateOptionalText(
      body.technicalErrorDetails,
      'Technical error details',
      TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX,
    )
    if (techResult.error) return { error: techResult.error }
    data.technicalErrorDetails = techResult.data

    const stepsResult = validateOptionalText(
      body.stepsToReproduce,
      'Steps to reproduce',
      TICKET_FIELD_LIMITS.STEPS_MAX,
    )
    if (stepsResult.error) return { error: stepsResult.error }
    data.stepsToReproduce = stepsResult.data
  }

  if (userRole === 'admin') {
    if (body.priority !== undefined) {
      const priorityResult = validateEnumValue(
        body.priority,
        TICKET_PRIORITIES,
        'Priority',
      )
      if (priorityResult.error) return { error: priorityResult.error }
      data.priority = priorityResult.data
    }

    if (body.assignedDeveloper !== undefined && body.assignedDeveloper !== null) {
      if (!isValidObjectId(body.assignedDeveloper)) {
        return { error: 'Invalid assigned developer ID' }
      }
      data.assignedDeveloper = body.assignedDeveloper
    }
  }

  return { data }
}

export function validateTicketUpdateInput(body, userRole) {
  const allowedFields = UPDATE_FIELDS_BY_ROLE[userRole]
  if (!allowedFields) {
    return { error: 'Invalid user role' }
  }

  const fieldCheck = validateAllowedFields(body, allowedFields, 'ticket update')
  if (fieldCheck.error) return fieldCheck

  const versionCheck = validateVersion(body.version)
  if (versionCheck.error) return versionCheck

  const updateFields = Object.keys(body).filter((key) => key !== 'version')
  if (updateFields.length === 0) {
    return { error: 'At least one updatable field is required' }
  }

  const updates = {}

  if (Object.hasOwn(body, 'title')) {
    const titleResult = validateRequiredString(
      body.title,
      'Title',
      TICKET_FIELD_LIMITS.TITLE_MIN,
      TICKET_FIELD_LIMITS.TITLE_MAX,
    )
    if (titleResult.error) return { error: titleResult.error }
    updates.title = titleResult.data
  }

  if (Object.hasOwn(body, 'description')) {
    const descriptionResult = validateRequiredString(
      body.description,
      'Description',
      TICKET_FIELD_LIMITS.DESCRIPTION_MIN,
      TICKET_FIELD_LIMITS.DESCRIPTION_MAX,
    )
    if (descriptionResult.error) return { error: descriptionResult.error }
    updates.description = descriptionResult.data
  }

  if (Object.hasOwn(body, 'affectedModule')) {
    const moduleResult = validateEnumValue(
      body.affectedModule,
      TICKET_MODULES,
      'Affected module',
    )
    if (moduleResult.error) return { error: moduleResult.error }
    updates.affectedModule = moduleResult.data
  }

  if (Object.hasOwn(body, 'suspectedIssueCategory')) {
    if (userRole === 'admin' && body.suspectedIssueCategory === null) {
      updates.suspectedIssueCategory = null
    } else {
      const categoryResult = validateEnumValue(
        body.suspectedIssueCategory,
        ISSUE_CATEGORIES,
        'Suspected issue category',
      )
      if (categoryResult.error) return { error: categoryResult.error }
      updates.suspectedIssueCategory = categoryResult.data
    }
  }

  if (Object.hasOwn(body, 'environment')) {
    if (body.environment === null) {
      updates.environment = null
    } else {
      const envResult = validateEnumValue(
        body.environment,
        TICKET_ENVIRONMENTS,
        'Environment',
      )
      if (envResult.error) return { error: envResult.error }
      updates.environment = envResult.data
    }
  }

  if (Object.hasOwn(body, 'technicalErrorDetails')) {
    const techResult = validateOptionalText(
      body.technicalErrorDetails,
      'Technical error details',
      TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX,
    )
    if (techResult.error) return { error: techResult.error }
    updates.technicalErrorDetails = techResult.data
  }

  if (Object.hasOwn(body, 'stepsToReproduce')) {
    const stepsResult = validateOptionalText(
      body.stepsToReproduce,
      'Steps to reproduce',
      TICKET_FIELD_LIMITS.STEPS_MAX,
    )
    if (stepsResult.error) return { error: stepsResult.error }
    updates.stepsToReproduce = stepsResult.data
  }

  return {
    data: {
      clientVersion: versionCheck.data,
      updates,
    },
  }
}

export function validateTicketAssignmentInput(body) {
  const fieldCheck = validateAllowedFields(
    body,
    ALLOWED_ASSIGNMENT_FIELDS,
    'assignment update',
  )
  if (fieldCheck.error) return fieldCheck

  const versionCheck = validateVersion(body.version)
  if (versionCheck.error) return versionCheck

  if (!Object.hasOwn(body, 'assignedDeveloper')) {
    return { error: 'assignedDeveloper is required (developer ID or null)' }
  }

  if (body.assignedDeveloper !== null && !isValidObjectId(body.assignedDeveloper)) {
    return { error: 'Invalid assigned developer ID' }
  }

  return {
    data: {
      assignedDeveloper: body.assignedDeveloper,
      clientVersion: versionCheck.data,
    },
  }
}

export function validateTicketPriorityInput(body) {
  const fieldCheck = validateAllowedFields(
    body,
    ALLOWED_PRIORITY_FIELDS,
    'priority update',
  )
  if (fieldCheck.error) return fieldCheck

  const versionCheck = validateVersion(body.version)
  if (versionCheck.error) return versionCheck

  const priorityResult = validateEnumValue(
    body.priority,
    TICKET_PRIORITIES,
    'Priority',
  )
  if (priorityResult.error) return { error: priorityResult.error }

  return {
    data: {
      priority: priorityResult.data,
      clientVersion: versionCheck.data,
    },
  }
}

export function validateTicketCategoryInput(body) {
  const fieldCheck = validateAllowedFields(
    body,
    ALLOWED_CATEGORY_FIELDS,
    'category update',
  )
  if (fieldCheck.error) return fieldCheck

  const versionCheck = validateVersion(body.version)
  if (versionCheck.error) return versionCheck

  const categoryResult = validateEnumValue(
    body.suspectedIssueCategory,
    ISSUE_CATEGORIES,
    'Suspected issue category',
  )
  if (categoryResult.error) return { error: categoryResult.error }

  return {
    data: {
      suspectedIssueCategory: categoryResult.data,
      clientVersion: versionCheck.data,
    },
  }
}

export function validateTicketStatusInput(body) {
  const fieldCheck = validateAllowedFields(
    body,
    ALLOWED_STATUS_FIELDS,
    'status transition',
  )
  if (fieldCheck.error) return fieldCheck

  const versionCheck = validateVersion(body.version)
  if (versionCheck.error) return versionCheck

  const statusResult = validateEnumValue(body.status, TICKET_STATUSES, 'Status')
  if (statusResult.error) return { error: statusResult.error }

  const nextStatus = statusResult.data
  const data = {
    status: nextStatus,
    clientVersion: versionCheck.data,
  }

  if (nextStatus === 'Resolved') {
    if (Object.hasOwn(body, 'reason')) {
      return { error: 'Field "reason" is only allowed when reopening a ticket' }
    }

    const rootCauseResult = validateRequiredString(
      body.rootCause,
      'Root cause',
      TICKET_FIELD_LIMITS.ROOT_CAUSE_MIN,
      TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX,
    )
    if (rootCauseResult.error) return { error: rootCauseResult.error }

    const notesResult = validateRequiredString(
      body.resolutionNotes,
      'Resolution notes',
      TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MIN,
      TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX,
    )
    if (notesResult.error) return { error: notesResult.error }

    data.rootCause = rootCauseResult.data
    data.resolutionNotes = notesResult.data
  } else if (nextStatus === 'Reopened') {
    if (
      Object.hasOwn(body, 'rootCause') ||
      Object.hasOwn(body, 'resolutionNotes')
    ) {
      return {
        error:
          'rootCause and resolutionNotes are only allowed when resolving a ticket',
      }
    }

    const reasonResult = validateRequiredString(
      body.reason,
      'Reopening reason',
      TICKET_FIELD_LIMITS.REOPEN_REASON_MIN,
      TICKET_FIELD_LIMITS.REOPEN_REASON_MAX,
    )
    if (reasonResult.error) return { error: reasonResult.error }

    data.reason = reasonResult.data
  } else if (
    Object.hasOwn(body, 'rootCause') ||
    Object.hasOwn(body, 'resolutionNotes') ||
    Object.hasOwn(body, 'reason')
  ) {
    return {
      error: `Extra fields are not allowed when transitioning to ${nextStatus}`,
    }
  }

  return { data }
}

export function validateCommentCreationInput(body) {
  const fieldCheck = validateAllowedFields(
    body,
    ALLOWED_COMMENT_FIELDS,
    'comment creation',
  )
  if (fieldCheck.error) return fieldCheck

  const messageResult = validateRequiredString(
    body.message,
    'Message',
    TICKET_FIELD_LIMITS.COMMENT_MIN,
    TICKET_FIELD_LIMITS.COMMENT_MAX,
  )
  if (messageResult.error) return { error: messageResult.error }

  let visibility = 'public'
  if (body.visibility !== undefined) {
    const visResult = validateEnumValue(
      body.visibility,
      COMMENT_VISIBILITIES,
      'Visibility',
    )
    if (visResult.error) return { error: visResult.error }
    visibility = visResult.data
  }

  return {
    data: {
      message: messageResult.data,
      visibility,
    },
  }
}

export function validateTimelineQuery(query, allowInternalVisibility) {
  const { page, limit, visibility } = query

  let parsedPage = 1
  if (page !== undefined && page !== '') {
    if (typeof page !== 'string' || !/^\d+$/.test(page)) {
      return { error: 'Page must be a positive integer', statusCode: 400 }
    }
    parsedPage = Number.parseInt(page, 10)
    if (parsedPage < 1) {
      return { error: 'Page must be at least 1', statusCode: 400 }
    }
  }

  let parsedLimit = 20
  if (limit !== undefined && limit !== '') {
    if (typeof limit !== 'string' || !/^\d+$/.test(limit)) {
      return { error: 'Limit must be a positive integer', statusCode: 400 }
    }
    parsedLimit = Number.parseInt(limit, 10)
    if (parsedLimit < 1) {
      return { error: 'Limit must be at least 1', statusCode: 400 }
    }
    if (parsedLimit > MAX_PAGE_SIZE) {
      parsedLimit = MAX_PAGE_SIZE
    }
  }

  let parsedVisibility = null
  if (visibility !== undefined && visibility !== '') {
    const visResult = validateEnumValue(
      visibility,
      COMMENT_VISIBILITIES,
      'Visibility',
    )
    if (visResult.error) {
      return { error: visResult.error, statusCode: 400 }
    }
    if (visResult.data === 'internal' && !allowInternalVisibility) {
      return {
        error: 'Permission denied for internal visibility filter',
        statusCode: 403,
      }
    }
    parsedVisibility = visResult.data
  }

  return {
    data: {
      page: parsedPage,
      limit: parsedLimit,
      visibility: parsedVisibility,
    },
  }
}

export function validateSimilarTicketsQuery(query) {
  const { title, affectedModule } = query

  if (typeof title !== 'string' || !title.trim()) {
    return { error: 'Title query parameter is required' }
  }

  const trimmedTitle = title.trim()
  if (trimmedTitle.length > TICKET_FIELD_LIMITS.TITLE_MAX) {
    return {
      error: `Title must not exceed ${TICKET_FIELD_LIMITS.TITLE_MAX} characters`,
    }
  }

  let validatedModule = null
  if (affectedModule !== undefined && affectedModule !== '') {
    const moduleResult = validateEnumValue(
      affectedModule,
      TICKET_MODULES,
      'Affected module',
    )
    if (moduleResult.error) {
      return { error: moduleResult.error }
    }
    validatedModule = moduleResult.data
  }

  return {
    data: {
      title: trimmedTitle,
      affectedModule: validatedModule,
    },
  }
}

export function validateTicketListQuery(query, user) {
  const {
    search,
    priority,
    status,
    activeOnly,
    affectedModule,
    assignedDeveloper,
    assignmentStatus,
    reportedByMe,
    assignedToMe,
    slaState,
    sort,
    page,
    limit,
  } = query

  const filter = {}

  if (search !== undefined) {
    if (typeof search !== 'string') {
      return { error: 'Invalid search query', statusCode: 400 }
    }
    const trimmed = search.trim()
    if (trimmed) {
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$or = [{ reference: regex }, { title: regex }]
    }
  }

  if (priority !== undefined && priority !== '') {
    const priorityResult = validateEnumValue(
      priority,
      TICKET_PRIORITIES,
      'Priority',
    )
    if (priorityResult.error) {
      return { error: priorityResult.error, statusCode: 400 }
    }
    filter.priority = priorityResult.data
  }

  if (status !== undefined && status !== '') {
    const statusResult = validateEnumValue(status, TICKET_STATUSES, 'Status')
    if (statusResult.error) {
      return { error: statusResult.error, statusCode: 400 }
    }
    filter.status = statusResult.data
  }

  if (activeOnly !== undefined && activeOnly !== '') {
    if (activeOnly !== 'true' && activeOnly !== 'false') {
      return { error: 'activeOnly must be true or false', statusCode: 400 }
    }
    if (activeOnly === 'true') {
      if (filter.status) {
        return {
          error: 'Cannot combine activeOnly with a specific status filter',
          statusCode: 400,
        }
      }
      filter.status = { $in: ACTIVE_ASSIGNED_STATUSES }
    }
  }

  if (affectedModule !== undefined && affectedModule !== '') {
    const moduleResult = validateEnumValue(
      affectedModule,
      TICKET_MODULES,
      'Affected module',
    )
    if (moduleResult.error) {
      return { error: moduleResult.error, statusCode: 400 }
    }
    filter.affectedModule = moduleResult.data
  }

  if (assignedDeveloper !== undefined && assignedDeveloper !== '') {
    if (user.role !== 'admin') {
      return {
        error: 'Only administrators can filter by assigned developer',
        statusCode: 403,
      }
    }
    if (!isValidObjectId(assignedDeveloper)) {
      return { error: 'Invalid assigned developer ID', statusCode: 400 }
    }
    filter.assignedDeveloper = assignedDeveloper
  }

  if (assignmentStatus !== undefined && assignmentStatus !== '') {
    if (assignmentStatus === 'assigned') {
      filter.assignedDeveloper = filter.assignedDeveloper ?? { $ne: null }
    } else if (assignmentStatus === 'unassigned') {
      if (filter.assignedDeveloper) {
        return {
          error: 'Cannot combine assignedDeveloper with unassigned status',
          statusCode: 400,
        }
      }
      filter.assignedDeveloper = null
    } else {
      return {
        error: 'assignmentStatus must be assigned or unassigned',
        statusCode: 400,
      }
    }
  }

  if (reportedByMe !== undefined && reportedByMe !== '') {
    if (reportedByMe !== 'true' && reportedByMe !== 'false') {
      return { error: 'reportedByMe must be true or false', statusCode: 400 }
    }
    if (reportedByMe === 'true') {
      filter.reportedBy = user._id
    }
  }

  if (assignedToMe !== undefined && assignedToMe !== '') {
    if (assignedToMe !== 'true' && assignedToMe !== 'false') {
      return { error: 'assignedToMe must be true or false', statusCode: 400 }
    }
    if (assignedToMe === 'true') {
      filter.assignedDeveloper = user._id
    }
  }

  let parsedSlaState = null
  if (slaState !== undefined && slaState !== '') {
    const slaResult = validateEnumValue(slaState, SLA_STATES, 'SLA state')
    if (slaResult.error) {
      return { error: slaResult.error, statusCode: 400 }
    }
    parsedSlaState = slaResult.data
  }

  const resolvedSort = sort === undefined || sort === '' ? 'newest' : sort
  if (typeof resolvedSort !== 'string' || !ALLOWED_SORT_OPTIONS.has(resolvedSort)) {
    return {
      error: `sort must be one of: ${Array.from(ALLOWED_SORT_OPTIONS).join(', ')}`,
      statusCode: 400,
    }
  }

  let parsedPage = 1
  if (page !== undefined && page !== '') {
    if (typeof page !== 'string' || !/^\d+$/.test(page)) {
      return { error: 'Page must be a positive integer', statusCode: 400 }
    }
    parsedPage = Number.parseInt(page, 10)
    if (parsedPage < 1) {
      return { error: 'Page must be at least 1', statusCode: 400 }
    }
  }

  let parsedLimit = 10
  if (limit !== undefined && limit !== '') {
    if (typeof limit !== 'string' || !/^\d+$/.test(limit)) {
      return { error: 'Limit must be a positive integer', statusCode: 400 }
    }
    parsedLimit = Number.parseInt(limit, 10)
    if (parsedLimit < 1) {
      return { error: 'Limit must be at least 1', statusCode: 400 }
    }
    if (parsedLimit > MAX_PAGE_SIZE) {
      parsedLimit = MAX_PAGE_SIZE
    }
  }

  return {
    data: {
      filter,
      slaState: parsedSlaState,
      sort: resolvedSort,
      page: parsedPage,
      limit: parsedLimit,
    },
  }
}
