import {
  ACTIVE_ASSIGNED_STATUSES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from './ticketConstants.js'

export const ALLOWED_DASHBOARD_RANGES = Object.freeze([7, 30])
export const COMPLETED_STATUSES = Object.freeze(['Resolved', 'Closed'])
export const REOPEN_TREND_RULE =
  'Resolved counts include currently Resolved or Closed incidents grouped by their latest resolvedAt UTC date. Reopening clears resolvedAt until the incident is resolved again.'

export function validateDashboardQuery(query = {}) {
  const { range } = query

  if (range === undefined || range === '') {
    return { data: { rangeDays: 7 } }
  }

  if (typeof range !== 'string' || (range !== '7' && range !== '30')) {
    return { error: 'range must be 7 or 30' }
  }

  return { data: { rangeDays: Number.parseInt(range, 10) } }
}

export function formatUtcDateKey(date) {
  const d = date instanceof Date ? date : new Date(date)
  return d.toISOString().slice(0, 10)
}

export function getUtcTrendWindow(rangeDays, now = new Date()) {
  const current = now instanceof Date ? now : new Date(now)
  const todayUtcStartMs = Date.UTC(
    current.getUTCFullYear(),
    current.getUTCMonth(),
    current.getUTCDate(),
  )
  const startDate = new Date(todayUtcStartMs - (rangeDays - 1) * 86_400_000)
  const endExclusive = new Date(todayUtcStartMs + 86_400_000)

  const dates = []
  for (let i = 0; i < rangeDays; i += 1) {
    dates.push(formatUtcDateKey(new Date(startDate.getTime() + i * 86_400_000)))
  }

  return { startDate, endExclusive, dates }
}

export function buildContinuousTrendSeries(
  dates,
  reportedRows = [],
  resolvedRows = [],
) {
  const reportedByDate = new Map(
    reportedRows.map((row) => [row._id, Number(row.count) || 0]),
  )
  const resolvedByDate = new Map(
    resolvedRows.map((row) => [row._id, Number(row.count) || 0]),
  )

  return dates.map((date) => ({
    date,
    reported: reportedByDate.get(date) ?? 0,
    resolved: resolvedByDate.get(date) ?? 0,
  }))
}

export function computeAverageResolutionMetrics(completedDocs = []) {
  let totalMs = 0
  let validCount = 0

  for (const doc of completedDocs) {
    if (!COMPLETED_STATUSES.includes(doc?.status)) {
      continue
    }
    if (!doc?.resolvedAt || !doc?.createdAt) {
      continue
    }

    const resolvedMs = new Date(doc.resolvedAt).getTime()
    const createdMs = new Date(doc.createdAt).getTime()
    if (
      Number.isNaN(resolvedMs) ||
      Number.isNaN(createdMs) ||
      resolvedMs < createdMs
    ) {
      continue
    }

    totalMs += resolvedMs - createdMs
    validCount += 1
  }

  if (validCount === 0) {
    return {
      averageResolutionSeconds: null,
      averageResolutionHours: null,
      validCompletedCount: 0,
    }
  }

  const avgMs = totalMs / validCount
  return {
    averageResolutionSeconds: Math.round(avgMs / 1000),
    averageResolutionHours: Math.round((avgMs / 3_600_000) * 100) / 100,
    validCompletedCount: validCount,
  }
}

export function formatResolutionSummaryFromAggregate(row) {
  const validCount = Number(row?.count) || 0
  const totalMs = Number(row?.totalMs) || 0

  if (validCount <= 0 || Number.isNaN(totalMs)) {
    return {
      averageResolutionSeconds: null,
      averageResolutionHours: null,
    }
  }

  const avgMs = totalMs / validCount
  return {
    averageResolutionSeconds: Math.round(avgMs / 1000),
    averageResolutionHours: Math.round((avgMs / 3_600_000) * 100) / 100,
  }
}

export function computeSlaCompliancePercentage(completedMet, completedBreached) {
  const met = Math.max(0, Number(completedMet) || 0)
  const breached = Math.max(0, Number(completedBreached) || 0)
  const total = met + breached

  if (total === 0) {
    return null
  }

  return Math.round((met / total) * 1000) / 10
}

export function buildZeroFilledDistribution(keys, rows = []) {
  const countByKey = new Map(rows.map((row) => [row._id, Number(row.count) || 0]))
  const result = {}

  for (const key of keys) {
    result[key] = countByKey.get(key) ?? 0
  }

  return result
}

export function buildStatusDistribution(rows = []) {
  return buildZeroFilledDistribution(TICKET_STATUSES, rows)
}

export function buildPriorityDistribution(rows = []) {
  return buildZeroFilledDistribution(TICKET_PRIORITIES, rows)
}

export function buildSlaSummaryFromFacet(slaRow = {}) {
  const onTrack = Number(slaRow?.onTrack) || 0
  const atRisk = Number(slaRow?.atRisk) || 0
  const breached = Number(slaRow?.breached) || 0
  const completedMet = Number(slaRow?.completedMet) || 0
  const completedBreached = Number(slaRow?.completedBreached) || 0

  return {
    onTrack,
    atRisk,
    breached,
    completedMet,
    completedBreached,
    compliancePercentage: computeSlaCompliancePercentage(
      completedMet,
      completedBreached,
    ),
  }
}

export function isActiveStatus(status) {
  return ACTIVE_ASSIGNED_STATUSES.includes(status)
}
