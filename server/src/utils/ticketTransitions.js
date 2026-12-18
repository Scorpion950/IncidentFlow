export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  Open: Object.freeze(['In Progress']),
  'In Progress': Object.freeze(['Resolved']),
  Resolved: Object.freeze(['Closed', 'Reopened']),
  Closed: Object.freeze(['Reopened']),
  Reopened: Object.freeze(['In Progress']),
})

export function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_STATUS_TRANSITIONS[currentStatus] ?? []
}

export function isValidStatusTransition(currentStatus, nextStatus) {
  return getAllowedNextStatuses(currentStatus).includes(nextStatus)
}

export function canPerformStatusTransition({
  user,
  ticket,
  nextStatus,
  isAssignedDev,
}) {
  if (user.role === 'user') {
    return {
      allowed: false,
      reason: 'Regular users cannot change ticket status',
    }
  }

  if (nextStatus === 'In Progress') {
    if (user.role === 'admin' || isAssignedDev) {
      return { allowed: true }
    }
    return {
      allowed: false,
      reason:
        'Only the assigned developer or an administrator can start investigation',
    }
  }

  if (nextStatus === 'Resolved') {
    if (user.role === 'admin' || isAssignedDev) {
      return { allowed: true }
    }
    return {
      allowed: false,
      reason:
        'Only the assigned developer or an administrator can resolve an incident',
    }
  }

  if (nextStatus === 'Closed' || nextStatus === 'Reopened') {
    if (user.role === 'admin') {
      return { allowed: true }
    }
    return {
      allowed: false,
      reason: `Only administrators can mark a ticket as ${nextStatus}`,
    }
  }

  return { allowed: false, reason: 'Permission denied' }
}
