import { isAssignedDeveloperForUser } from './ticketActionUtils.js'
import { TICKET_FIELD_LIMITS } from './ticketConstants.js'

export const COMMENT_VISIBILITIES = Object.freeze(['public', 'internal'])

export function canAccessInternalNotes(user, ticket) {
  if (!user || !ticket) {
    return false
  }

  return user.role === 'admin' || isAssignedDeveloperForUser(user, ticket)
}

export function canPostPublicComment(user, ticket) {
  if (!user || !ticket) {
    return false
  }
  return ticket.status !== 'Closed'
}

export function canPostInternalNote(user, ticket) {
  if (!canAccessInternalNotes(user, ticket)) {
    return false
  }
  return ticket.status !== 'Closed'
}

export function validateCommentDraft(message, visibility = 'public') {
  if (!COMMENT_VISIBILITIES.includes(visibility)) {
    return 'Invalid comment visibility.'
  }

  const trimmed = String(message ?? '').trim()
  if (!trimmed) {
    return visibility === 'internal'
      ? 'Internal note message cannot be empty.'
      : 'Public reply message cannot be empty.'
  }

  if (trimmed.length < TICKET_FIELD_LIMITS.COMMENT_MIN) {
    return `Message must be at least ${TICKET_FIELD_LIMITS.COMMENT_MIN} character.`
  }

  if (trimmed.length > TICKET_FIELD_LIMITS.COMMENT_MAX) {
    return `Message must not exceed ${TICKET_FIELD_LIMITS.COMMENT_MAX} characters.`
  }

  return ''
}

export function buildCreateCommentPayload({ message, visibility }) {
  return {
    message: String(message ?? '').trim(),
    visibility: visibility === 'internal' ? 'internal' : 'public',
  }
}

export function dedupeTimelineItems(items) {
  if (!Array.isArray(items)) {
    return []
  }

  const seen = new Set()
  const unique = []

  for (const item of items) {
    if (!item) continue
    const key = String(item.id ?? item._id ?? '')
    if (!key || seen.has(key)) {
      continue
    }
    seen.add(key)
    unique.push(item)
  }

  return unique
}

export function filterVisibleCommentsForViewer(comments, user, ticket) {
  const unique = dedupeTimelineItems(comments)
  if (canAccessInternalNotes(user, ticket)) {
    return unique
  }
  return unique.filter((comment) => comment.visibility !== 'internal')
}

export function filterVisibleActivitiesForViewer(activities, user, ticket) {
  const unique = dedupeTimelineItems(activities)
  if (canAccessInternalNotes(user, ticket)) {
    return unique
  }
  if (user?.role === 'developer') {
    return unique.filter((entry) => entry.action !== 'internal_note_added')
  }
  return unique.filter((entry) => entry.visibility === 'public')
}

const ACTION_LABELS = Object.freeze({
  ticket_created: 'Incident reported',
  ticket_edited: 'Incident updated',
  developer_assigned: 'Developer assigned',
  developer_reassigned: 'Developer reassigned',
  assignment_removed: 'Assignment removed',
  priority_changed: 'Priority changed',
  category_changed: 'Category changed',
  investigation_started: 'Investigation started',
  public_comment_added: 'Public reply posted',
  internal_note_added: 'Internal note added',
  incident_resolved: 'Incident resolved',
  incident_closed: 'Incident closed',
  incident_reopened: 'Incident reopened',
})

export function formatActivityEvent(activity) {
  const action = activity?.action || ''
  const label = ACTION_LABELS[action] || 'Workflow update'
  const isInternal = activity?.visibility === 'internal'

  let summary = activity?.description || label

  if (action === 'public_comment_added') {
    summary = 'Posted a public reply to the ticket discussion.'
  } else if (action === 'internal_note_added') {
    summary = 'Added an internal note (visible to assignee and administrators).'
  } else if (
    action === 'priority_changed' &&
    activity?.previousValue?.priority &&
    activity?.newValue?.priority
  ) {
    summary = `Priority changed from ${activity.previousValue.priority} to ${activity.newValue.priority}.`
  } else if (action === 'category_changed') {
    const prevCat = activity?.previousValue || 'Unspecified'
    const nextCat = activity?.newValue || 'Unspecified'
    summary = `Suspected issue category changed from ${prevCat} to ${nextCat}.`
  } else if (action === 'incident_resolved') {
    const slaState = activity?.newValue?.slaStatus
    summary = slaState
      ? `Marked incident as Resolved (SLA ${slaState}).`
      : 'Marked incident as Resolved.'
  } else if (action === 'incident_reopened' && activity?.newValue?.reason) {
    summary = `Incident reopened: ${activity.newValue.reason}`
  } else if (action === 'incident_closed') {
    summary = 'Closed this incident.'
  }

  return {
    label,
    summary,
    isInternal,
  }
}
