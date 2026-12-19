import Activity from '../models/Activity.js'
import {
  isAssignedDeveloper,
  serializeUserSummary,
} from './ticketAccessService.js'

export const ACTIVITY_ACTOR_POPULATE_FIELDS = 'name email role specialization'

export async function recordActivities(entries, session) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return []
  }

  // Multi-event writes must run sequentially inside a MongoDB transaction.
  return Activity.create(entries, session ? { session, ordered: true } : {})
}

export function getVisibleActivityFilter(user, ticket) {
  if (user.role === 'admin' || isAssignedDeveloper(user, ticket)) {
    return { ticket: ticket._id }
  }

  if (user.role === 'developer') {
    return {
      ticket: ticket._id,
      action: { $ne: 'internal_note_added' },
    }
  }

  return {
    ticket: ticket._id,
    visibility: 'public',
  }
}

function sanitizeValueForUser(action, value, isPrevious) {
  if (value === null || value === undefined) {
    return null
  }

  if (action === 'incident_resolved' && !isPrevious) {
    return {
      status: value.status ?? 'Resolved',
      resolvedAt: value.resolvedAt ?? null,
      slaStatus: value.slaStatus ?? null,
    }
  }

  if (action === 'incident_reopened') {
    if (isPrevious) {
      return {
        status: value.status ?? null,
      }
    }
    return {
      status: value.status ?? 'Reopened',
    }
  }

  if (action === 'ticket_edited' && value && typeof value === 'object') {
    const publicFields = (value.updatedFields || []).filter((field) =>
      ['title', 'description', 'affectedModule'].includes(field),
    )
    return { updatedFields: publicFields }
  }

  return value
}

export function serializeActivityForUser(activity, viewer) {
  const includeTechnical =
    viewer.role === 'admin' || viewer.role === 'developer'

  const previousValue = includeTechnical
    ? activity.previousValue
    : sanitizeValueForUser(activity.action, activity.previousValue, true)

  const newValue = includeTechnical
    ? activity.newValue
    : sanitizeValueForUser(activity.action, activity.newValue, false)

  return {
    id: activity._id,
    ticket: activity.ticket,
    actor: serializeUserSummary(activity.actor, includeTechnical),
    action: activity.action,
    previousValue,
    newValue,
    description: activity.description,
    visibility: activity.visibility,
    createdAt: activity.createdAt,
  }
}
