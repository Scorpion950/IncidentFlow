import { calculateSlaStatus } from '../utils/slaUtils.js'

export function getRefId(value) {
  if (!value) {
    return null
  }
  return String(value._id ?? value)
}

export function isTicketReporter(user, ticket) {
  return getRefId(ticket.reportedBy) === String(user._id)
}

export function isAssignedDeveloper(user, ticket) {
  return (
    Boolean(ticket.assignedDeveloper) &&
    getRefId(ticket.assignedDeveloper) === String(user._id)
  )
}

export function buildTicketAccessFilter(user) {
  if (user.role === 'admin') {
    return {}
  }

  if (user.role === 'developer') {
    return {
      $or: [{ reportedBy: user._id }, { assignedDeveloper: user._id }],
    }
  }

  return { reportedBy: user._id }
}

export function canViewTicket(user, ticket) {
  if (user.role === 'admin') {
    return true
  }

  if (user.role === 'developer') {
    return isTicketReporter(user, ticket) || isAssignedDeveloper(user, ticket)
  }

  return isTicketReporter(user, ticket)
}

export function canEditTicket(user, ticket) {
  if (user.role === 'admin') {
    return ticket.status !== 'Closed'
  }

  return (
    isTicketReporter(user, ticket) &&
    ticket.status === 'Open' &&
    !ticket.assignedDeveloper
  )
}

export function canViewTechnicalTicketDetails(user) {
  return user.role === 'admin' || user.role === 'developer'
}

export function canViewInternalNotes(user, ticket) {
  return user.role === 'admin' || isAssignedDeveloper(user, ticket)
}

export function canAddComment(user, ticket, visibility = 'public') {
  if (!canViewTicket(user, ticket)) {
    return false
  }

  if (visibility === 'internal') {
    return canViewInternalNotes(user, ticket)
  }

  return true
}

export function serializeUserSummary(userDoc, includePrivateDetails) {
  if (!userDoc) {
    return null
  }

  if (typeof userDoc === 'string' || !userDoc.name) {
    return { id: getRefId(userDoc) }
  }

  const summary = {
    id: userDoc._id,
    name: userDoc.name,
  }

  if (includePrivateDetails) {
    summary.email = userDoc.email
    summary.role = userDoc.role
    summary.specialization = userDoc.specialization ?? null
  } else if (userDoc.role === 'developer') {
    summary.specialization = userDoc.specialization ?? null
  }

  return summary
}

export function serializeTicketForUser(ticket, viewer) {
  const includeTechnical = canViewTechnicalTicketDetails(viewer)
  const sla = calculateSlaStatus(ticket)

  const base = {
    id: ticket._id,
    reference: ticket.reference,
    title: ticket.title,
    description: ticket.description,
    reportedBy: serializeUserSummary(ticket.reportedBy, includeTechnical),
    assignedDeveloper: serializeUserSummary(
      ticket.assignedDeveloper,
      includeTechnical,
    ),
    affectedModule: ticket.affectedModule,
    priority: ticket.priority,
    status: ticket.status,
    assignedAt: ticket.assignedAt,
    resolvedAt: ticket.resolvedAt,
    closedAt: ticket.closedAt,
    reopenedCount: ticket.reopenedCount,
    slaDeadline: sla.deadline,
    sla,
    version: ticket.version ?? 0,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  }

  if (!includeTechnical) {
    return base
  }

  return {
    ...base,
    suspectedIssueCategory: ticket.suspectedIssueCategory,
    environment: ticket.environment,
    technicalErrorDetails: ticket.technicalErrorDetails,
    stepsToReproduce: ticket.stepsToReproduce,
    rootCause: ticket.rootCause,
    resolutionNotes: ticket.resolutionNotes,
    investigationStartedAt: ticket.investigationStartedAt,
  }
}

export function serializeCommentForUser(comment, viewer) {
  const includePrivateDetails = canViewTechnicalTicketDetails(viewer)

  return {
    id: comment._id,
    ticket: comment.ticket,
    author: serializeUserSummary(comment.author, includePrivateDetails),
    message: comment.message,
    visibility: comment.visibility,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  }
}
