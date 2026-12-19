import { formatDurationShort } from './slaFormatUtils.js'

export function buildFilteredTicketsLink({
  view = '',
  status = '',
  activeOnly = false,
  priority = '',
  assignmentStatus = '',
  slaState = '',
  affectedModule = '',
  assignedDeveloper = '',
} = {}) {
  const params = new URLSearchParams()

  if (view === 'assigned' || view === 'reported') {
    params.set('view', view)
  }
  if (status) {
    params.set('status', status)
  } else if (activeOnly) {
    params.set('activeOnly', 'true')
  }
  if (priority) {
    params.set('priority', priority)
  }
  if (assignmentStatus) {
    params.set('assignmentStatus', assignmentStatus)
  }
  if (slaState) {
    params.set('slaState', slaState)
  }
  if (affectedModule) {
    params.set('affectedModule', affectedModule)
  }
  if (assignedDeveloper) {
    params.set('assignedDeveloper', assignedDeveloper)
  }

  const query = params.toString()
  return query ? `/app/tickets?${query}` : '/app/tickets'
}

export function formatTrendAxisDate(utcDateString) {
  if (!utcDateString || typeof utcDateString !== 'string') {
    return ''
  }

  const parsed = new Date(`${utcDateString}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime())) {
    return utcDateString
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

export function formatAverageResolution(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return 'No completed data'
  }
  return formatDurationShort(seconds)
}

export function formatCompliancePercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'Insufficient data'
  }
  return `${Number(value)}%`
}

export function getDashboardRoleContext(user) {
  if (!user) return ''
  if (user.role === 'admin') {
    return 'Administrator · Organization-wide incidents, SLA targets, and developer workload'
  }
  if (user.role === 'developer') {
    return user.specialization
      ? `Developer · ${user.specialization} · Assigned workload and reported tickets`
      : 'Developer · Assigned workload and reported tickets'
  }
  return 'Reporter · Status and timeline updates for incidents you reported'
}
