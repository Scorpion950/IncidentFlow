import {
  ISSUE_CATEGORIES,
  TICKET_FIELD_LIMITS,
  TICKET_PRIORITIES,
} from './ticketConstants.js'

const COMPLETED_STATUSES = new Set(['Resolved', 'Closed'])

export function isTicketCompletedStatus(status) {
  return COMPLETED_STATUSES.has(status)
}

export function isAssignedDeveloperForUser(user, ticket) {
  if (!user?.id || !ticket?.assignedDeveloper) {
    return false
  }

  const assignedId =
    ticket.assignedDeveloper.id ??
    ticket.assignedDeveloper._id ??
    ticket.assignedDeveloper

  return String(assignedId) === String(user.id)
}

export function isReporterForUser(user, ticket) {
  if (!user?.id || !ticket?.reportedBy) {
    return false
  }

  const reporterId =
    ticket.reportedBy.id ?? ticket.reportedBy._id ?? ticket.reportedBy

  return String(reporterId) === String(user.id)
}

export function canManageAdminTicketControls(user, ticket) {
  return Boolean(
    user?.role === 'admin' && ticket && !isTicketCompletedStatus(ticket.status),
  )
}

export function canViewAdminRecommendations(user) {
  return user?.role === 'admin'
}

export function canUnassignTicket(user, ticket) {
  return Boolean(
    user?.role === 'admin' &&
      ticket?.status === 'Open' &&
      Boolean(ticket?.assignedDeveloper),
  )
}

export function getTicketAssigneeId(ticket) {
  if (!ticket?.assignedDeveloper) {
    return null
  }
  return String(
    ticket.assignedDeveloper.id ??
      ticket.assignedDeveloper._id ??
      ticket.assignedDeveloper,
  )
}

export function validateAssignmentChoice({ targetDeveloperId, ticket, user }) {
  if (!user || user.role !== 'admin') {
    return 'Only administrators can change ticket assignments.'
  }

  if (!ticket) {
    return 'Ticket details are not loaded.'
  }

  if (isTicketCompletedStatus(ticket.status)) {
    return `Cannot change assignment on ${ticket.status} tickets until reopened.`
  }

  const currentAssigneeId = getTicketAssigneeId(ticket)

  if (targetDeveloperId === null) {
    if (!currentAssigneeId) {
      return 'Ticket is already unassigned.'
    }
    if (ticket.status !== 'Open') {
      return 'Assignments can only be removed from Open tickets.'
    }
    return ''
  }

  if (typeof targetDeveloperId !== 'string' || !targetDeveloperId.trim()) {
    return 'Select an active developer or Unassigned.'
  }

  if (currentAssigneeId && currentAssigneeId === targetDeveloperId) {
    return 'Ticket is already assigned to this developer.'
  }

  return ''
}

export function validatePriorityChoice({ nextPriority, ticket, user }) {
  if (!user || user.role !== 'admin') {
    return 'Only administrators can change ticket priority.'
  }

  if (!ticket) {
    return 'Ticket details are not loaded.'
  }

  if (isTicketCompletedStatus(ticket.status)) {
    return `Cannot modify priority of ${ticket.status} tickets until reopened.`
  }

  if (!TICKET_PRIORITIES.includes(nextPriority)) {
    return 'Select a valid priority.'
  }

  if (ticket.priority === nextPriority) {
    return `Ticket priority is already ${nextPriority}.`
  }

  return ''
}

export function validateCategoryChoice({ nextCategory, ticket, user }) {
  if (!user || user.role !== 'admin') {
    return 'Only administrators can change suspected issue category.'
  }

  if (!ticket) {
    return 'Ticket details are not loaded.'
  }

  if (isTicketCompletedStatus(ticket.status)) {
    return `Cannot modify category of ${ticket.status} tickets until reopened.`
  }

  if (!ISSUE_CATEGORIES.includes(nextCategory)) {
    return 'Select a valid suspected issue category.'
  }

  if (ticket.suspectedIssueCategory === nextCategory) {
    return `Suspected issue category is already ${nextCategory}.`
  }

  return ''
}

export function getAvailableStatusTransitions(user, ticket) {
  if (!user || !ticket || user.role === 'user') {
    return []
  }

  const isAdmin = user.role === 'admin'
  const isAssignedDev = isAssignedDeveloperForUser(user, ticket)
  const canOperateActiveWork = isAdmin || isAssignedDev
  const hasAssignee = Boolean(getTicketAssigneeId(ticket))

  if (ticket.status === 'Open' || ticket.status === 'Reopened') {
    if (!canOperateActiveWork || !hasAssignee) {
      return []
    }

    return [
      {
        targetStatus: 'In Progress',
        label: 'Start investigation',
        tone: 'emerald',
        confirmTitle: 'Start investigation?',
        confirmMessage:
          ticket.status === 'Reopened'
            ? 'Move this reopened incident to In Progress and record a new investigation start timestamp.'
            : 'Move this Open incident to In Progress and record the investigation start timestamp.',
        inputs: [],
      },
    ]
  }

  if (ticket.status === 'In Progress') {
    if (!canOperateActiveWork) {
      return []
    }

    return [
      {
        targetStatus: 'Resolved',
        label: 'Resolve incident',
        tone: 'emerald',
        confirmTitle: 'Resolve incident',
        confirmMessage:
          'Provide the root cause and resolution notes. Resolving records the completion timestamp and evaluates the SLA outcome.',
        inputs: ['rootCause', 'resolutionNotes'],
      },
    ]
  }

  if (ticket.status === 'Resolved') {
    if (!isAdmin) {
      return []
    }

    return [
      {
        targetStatus: 'Closed',
        label: 'Close incident',
        tone: 'plum',
        confirmTitle: 'Close incident?',
        confirmMessage:
          'Closing this incident prevents further detail edits and comments until reopened by an administrator.',
        inputs: [],
      },
      {
        targetStatus: 'Reopened',
        label: 'Reopen incident',
        tone: 'secondary',
        confirmTitle: 'Reopen resolved incident',
        confirmMessage:
          'Reopening preserves the previous resolution in activity history, clears current resolution fields, and resumes SLA evaluation against the existing deadline.',
        inputs: ['reason'],
      },
    ]
  }

  if (ticket.status === 'Closed') {
    if (!isAdmin) {
      return []
    }

    return [
      {
        targetStatus: 'Reopened',
        label: 'Reopen incident',
        tone: 'emerald',
        confirmTitle: 'Reopen closed incident',
        confirmMessage:
          'Reopening preserves previous resolution details in activity history, clears current resolution fields, and evaluates SLA against the existing deadline.',
        inputs: ['reason'],
      },
    ]
  }

  return []
}

export function getLifecycleStatusNote(user, ticket) {
  if (!user || !ticket || user.role === 'user') {
    return ''
  }

  const isAdmin = user.role === 'admin'
  const isAssignedDev = isAssignedDeveloperForUser(user, ticket)
  const hasAssignee = Boolean(getTicketAssigneeId(ticket))

  if (user.role === 'developer' && !isAssignedDev) {
    if (isReporterForUser(user, ticket)) {
      return 'You reported this incident, but only the currently assigned developer or an administrator can perform workflow transitions.'
    }
    return 'Only the currently assigned developer or an administrator can perform workflow transitions.'
  }

  if (
    (ticket.status === 'Open' || ticket.status === 'Reopened') &&
    !hasAssignee
  ) {
    return isAdmin
      ? 'Assign an active developer before investigation can begin.'
      : 'Waiting for an administrator to assign an active developer before investigation can begin.'
  }

  if (
    (ticket.status === 'Resolved' || ticket.status === 'Closed') &&
    !isAdmin
  ) {
    return 'Only administrators can close resolved incidents or reopen resolved/closed incidents.'
  }

  return ''
}

export function validateStatusTransitionFields(targetStatus, fields = {}) {
  const errors = {}

  if (targetStatus === 'Resolved') {
    const rootCause = String(fields.rootCause ?? '').trim()
    if (!rootCause) {
      errors.rootCause = 'Root cause is required to resolve an incident.'
    } else if (
      rootCause.length < TICKET_FIELD_LIMITS.ROOT_CAUSE_MIN ||
      rootCause.length > TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX
    ) {
      errors.rootCause = `Root cause must be between ${TICKET_FIELD_LIMITS.ROOT_CAUSE_MIN} and ${TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX} characters.`
    }

    const resolutionNotes = String(fields.resolutionNotes ?? '').trim()
    if (!resolutionNotes) {
      errors.resolutionNotes =
        'Resolution notes are required to resolve an incident.'
    } else if (
      resolutionNotes.length < TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MIN ||
      resolutionNotes.length > TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX
    ) {
      errors.resolutionNotes = `Resolution notes must be between ${TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MIN} and ${TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX} characters.`
    }
  } else if (targetStatus === 'Reopened') {
    const reason = String(fields.reason ?? '').trim()
    if (!reason) {
      errors.reason = 'Reopening reason is required.'
    } else if (
      reason.length < TICKET_FIELD_LIMITS.REOPEN_REASON_MIN ||
      reason.length > TICKET_FIELD_LIMITS.REOPEN_REASON_MAX
    ) {
      errors.reason = `Reopening reason must be between ${TICKET_FIELD_LIMITS.REOPEN_REASON_MIN} and ${TICKET_FIELD_LIMITS.REOPEN_REASON_MAX} characters.`
    }
  }

  return errors
}

export function buildStatusTransitionPayload(
  targetStatus,
  version,
  fields = {},
) {
  const payload = {
    status: targetStatus,
    version: version ?? 0,
  }

  if (targetStatus === 'Resolved') {
    payload.rootCause = String(fields.rootCause ?? '').trim()
    payload.resolutionNotes = String(fields.resolutionNotes ?? '').trim()
  } else if (targetStatus === 'Reopened') {
    payload.reason = String(fields.reason ?? '').trim()
  }

  return payload
}

export function classifyTicketMutationConflict(message = '') {
  const normalized = String(message).toLowerCase()
  const isVersionConflict =
    normalized.includes('modified by another') ||
    normalized.includes('version') ||
    normalized.includes('refresh and try again')

  if (isVersionConflict) {
    return {
      kind: 'stale_version',
      title: 'Outdated incident revision',
      detail:
        message ||
        'This incident changed since you loaded it. The latest details have been loaded—review them before taking action again.',
    }
  }

  return {
    kind: 'business_conflict',
    title: 'Action blocked by current state conflict',
    detail:
      message ||
      'A conflicting update prevented this change. The latest incident state has been loaded for review.',
  }
}
