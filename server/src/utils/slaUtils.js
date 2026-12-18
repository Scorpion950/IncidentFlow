import {
  SLA_AT_RISK_THRESHOLD,
  SLA_HOURS_BY_PRIORITY,
} from './ticketConstants.js'

export function calculateSlaDeadline(priority, createdAt = new Date()) {
  const baseTime =
    createdAt instanceof Date ? createdAt : new Date(createdAt)
  const hours = SLA_HOURS_BY_PRIORITY[priority] ?? SLA_HOURS_BY_PRIORITY.Medium
  return new Date(baseTime.getTime() + hours * 60 * 60 * 1000)
}

export function calculateSlaStatus(ticket, now = new Date()) {
  const currentTime = now instanceof Date ? now : new Date(now)
  const createdAt = ticket.createdAt
    ? new Date(ticket.createdAt)
    : currentTime
  const deadline = ticket.slaDeadline
    ? new Date(ticket.slaDeadline)
    : calculateSlaDeadline(ticket.priority, createdAt)

  const isCompleted =
    ticket.status === 'Resolved' || ticket.status === 'Closed'

  if (isCompleted) {
    const completedAt = ticket.resolvedAt
      ? new Date(ticket.resolvedAt)
      : ticket.closedAt
        ? new Date(ticket.closedAt)
        : currentTime

    const startTime = ticket.investigationStartedAt
      ? new Date(ticket.investigationStartedAt)
      : createdAt
    const resolutionDurationMs = Math.max(
      0,
      completedAt.getTime() - startTime.getTime(),
    )
    const resolutionDurationSeconds = Math.floor(resolutionDurationMs / 1000)

    const diffMs = completedAt.getTime() - deadline.getTime()
    const isMet = diffMs <= 0

    return {
      deadline,
      state: isMet ? 'Met' : 'Breached',
      remainingSeconds: 0,
      overdueSeconds: isMet ? 0 : Math.floor(diffMs / 1000),
      resolutionDurationMs,
      resolutionDurationSeconds,
    }
  }

  const totalMs = deadline.getTime() - createdAt.getTime()
  const elapsedMs = currentTime.getTime() - createdAt.getTime()
  const remainingMs = deadline.getTime() - currentTime.getTime()

  if (remainingMs <= 0) {
    return {
      deadline,
      state: 'Breached',
      remainingSeconds: 0,
      overdueSeconds: Math.floor(Math.abs(remainingMs) / 1000),
      resolutionDurationMs: null,
      resolutionDurationSeconds: null,
    }
  }

  const elapsedRatio = totalMs > 0 ? elapsedMs / totalMs : 1
  const state = elapsedRatio >= SLA_AT_RISK_THRESHOLD ? 'At Risk' : 'On Track'

  return {
    deadline,
    state,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    overdueSeconds: 0,
    resolutionDurationMs: null,
    resolutionDurationSeconds: null,
  }
}
