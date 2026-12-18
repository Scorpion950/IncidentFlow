import { SLA_AT_RISK_THRESHOLD } from './ticketConstants.js'

export function isTicketCompleted(status) {
  return status === 'Resolved' || status === 'Closed'
}

export function formatDurationShort(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0))

  if (safeSeconds < 60) {
    return `${safeSeconds}s`
  }

  const totalMinutes = Math.floor(safeSeconds / 60)
  if (totalMinutes < 60) {
    return `${totalMinutes}m`
  }

  const totalHours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (totalHours < 24) {
    return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`
  }

  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`
}

export function computeLiveSlaDisplay(ticket, nowMs = Date.now()) {
  if (!ticket) {
    return null
  }

  const serverSla = ticket.sla || null
  const deadlineValue = serverSla?.deadline ?? ticket.slaDeadline ?? null
  const deadlineMs = deadlineValue ? new Date(deadlineValue).getTime() : NaN
  const createdMs = ticket.createdAt
    ? new Date(ticket.createdAt).getTime()
    : NaN
  const completed = isTicketCompleted(ticket.status)

  if (completed) {
    const state = serverSla?.state || 'Met'
    const overdueSeconds = Math.max(0, Number(serverSla?.overdueSeconds) || 0)
    const resolutionDurationSeconds =
      typeof serverSla?.resolutionDurationSeconds === 'number'
        ? Math.max(0, serverSla.resolutionDurationSeconds)
        : null

    const statusDetail =
      state === 'Breached'
        ? overdueSeconds > 0
          ? `Completed ${formatDurationShort(overdueSeconds)} past deadline`
          : 'Completed past deadline'
        : 'Completed within deadline'

    return {
      completed: true,
      deadline: deadlineValue,
      state,
      remainingSeconds: 0,
      overdueSeconds,
      statusDetail,
      resolutionDurationSeconds,
      durationLabel: ticket.investigationStartedAt
        ? 'Investigation duration'
        : 'Resolution time from creation',
    }
  }

  if (Number.isNaN(deadlineMs)) {
    const fallbackState = serverSla?.state || 'On Track'
    return {
      completed: false,
      deadline: deadlineValue,
      state: fallbackState,
      remainingSeconds: Math.max(0, Number(serverSla?.remainingSeconds) || 0),
      overdueSeconds: Math.max(0, Number(serverSla?.overdueSeconds) || 0),
      statusDetail: fallbackState,
      resolutionDurationSeconds: null,
      durationLabel: null,
    }
  }

  const remainingMs = deadlineMs - nowMs

  if (remainingMs <= 0) {
    const overdueSeconds = Math.max(0, Math.floor(Math.abs(remainingMs) / 1000))
    return {
      completed: false,
      deadline: deadlineValue,
      state: 'Breached',
      remainingSeconds: 0,
      overdueSeconds,
      statusDetail:
        overdueSeconds > 0
          ? `Overdue by ${formatDurationShort(overdueSeconds)}`
          : 'Deadline reached',
      resolutionDurationSeconds: null,
      durationLabel: null,
    }
  }

  const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const totalMs = !Number.isNaN(createdMs) ? deadlineMs - createdMs : 0
  const elapsedMs = !Number.isNaN(createdMs) ? nowMs - createdMs : 0
  const elapsedRatio = totalMs > 0 ? elapsedMs / totalMs : 0
  const state = elapsedRatio >= SLA_AT_RISK_THRESHOLD ? 'At Risk' : 'On Track'

  return {
    completed: false,
    deadline: deadlineValue,
    state,
    remainingSeconds,
    overdueSeconds: 0,
    statusDetail: `${formatDurationShort(remainingSeconds)} remaining`,
    resolutionDurationSeconds: null,
    durationLabel: null,
  }
}
