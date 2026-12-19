import mongoose from 'mongoose'
import Ticket from '../models/Ticket.js'
import User from '../models/User.js'
import {
  buildContinuousTrendSeries,
  buildPriorityDistribution,
  buildSlaSummaryFromFacet,
  buildStatusDistribution,
  COMPLETED_STATUSES,
  formatResolutionSummaryFromAggregate,
  getUtcTrendWindow,
  REOPEN_TREND_RULE,
} from '../utils/dashboardUtils.js'
import { ACTIVE_ASSIGNED_STATUSES } from '../utils/ticketConstants.js'
import {
  buildTicketAccessFilter,
  serializeTicketForUser,
} from './ticketAccessService.js'
import { TICKET_USER_POPULATE_FIELDS } from './ticketService.js'

function toObjectId(id) {
  return id instanceof mongoose.Types.ObjectId
    ? id
    : new mongoose.Types.ObjectId(String(id))
}

function buildSlaExpressions(now) {
  const isActive = { $in: ['$status', ACTIVE_ASSIGNED_STATUSES] }
  const isCompleted = { $in: ['$status', COMPLETED_STATUSES] }
  const completedAt = { $ifNull: ['$resolvedAt', '$closedAt'] }
  const hasValidCompletedSla = {
    $and: [
      isCompleted,
      { $ne: ['$slaDeadline', null] },
      { $ne: [completedAt, null] },
    ],
  }

  const isActiveBreached = {
    $and: [
      isActive,
      { $ne: ['$slaDeadline', null] },
      { $lte: ['$slaDeadline', now] },
    ],
  }

  const isActiveAtRisk = {
    $and: [
      isActive,
      { $gt: ['$slaDeadline', now] },
      { $ne: ['$createdAt', null] },
      {
        $gte: [
          { $multiply: [4, { $subtract: [now, '$createdAt'] }] },
          { $multiply: [3, { $subtract: ['$slaDeadline', '$createdAt'] }] },
        ],
      },
    ],
  }

  const isActiveOnTrack = {
    $and: [
      isActive,
      { $gt: ['$slaDeadline', now] },
      {
        $or: [
          { $eq: ['$createdAt', null] },
          {
            $lt: [
              { $multiply: [4, { $subtract: [now, '$createdAt'] }] },
              { $multiply: [3, { $subtract: ['$slaDeadline', '$createdAt'] }] },
            ],
          },
        ],
      },
    ],
  }

  const isCompletedMet = {
    $and: [hasValidCompletedSla, { $lte: [completedAt, '$slaDeadline'] }],
  }

  const isCompletedBreached = {
    $and: [hasValidCompletedSla, { $gt: [completedAt, '$slaDeadline'] }],
  }

  return {
    isActive,
    isCompleted,
    isActiveBreached,
    isActiveAtRisk,
    isActiveOnTrack,
    isCompletedMet,
    isCompletedBreached,
  }
}

async function aggregateScopedTicketMetrics(
  matchFilter,
  { rangeDays, now, includeModules = false, includeTrends = true } = {},
) {
  const expr = buildSlaExpressions(now)
  const { startDate, endExclusive, dates } = getUtcTrendWindow(rangeDays, now)

  const facetStages = {
    totals: [
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [expr.isActive, 1, 0] } },
          open: {
            $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          closed: {
            $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] },
          },
          reopened: {
            $sum: { $cond: [{ $eq: ['$status', 'Reopened'] }, 1, 0] },
          },
          activeCritical: {
            $sum: {
              $cond: [
                {
                  $and: [
                    expr.isActive,
                    { $eq: ['$priority', 'Critical'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          unassignedActive: {
            $sum: {
              $cond: [
                {
                  $and: [
                    expr.isActive,
                    { $eq: ['$assignedDeveloper', null] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ],
    sla: [
      {
        $group: {
          _id: null,
          onTrack: { $sum: { $cond: [expr.isActiveOnTrack, 1, 0] } },
          atRisk: { $sum: { $cond: [expr.isActiveAtRisk, 1, 0] } },
          breached: { $sum: { $cond: [expr.isActiveBreached, 1, 0] } },
          completedMet: { $sum: { $cond: [expr.isCompletedMet, 1, 0] } },
          completedBreached: {
            $sum: { $cond: [expr.isCompletedBreached, 1, 0] },
          },
        },
      },
    ],
    resolution: [
      {
        $match: {
          status: { $in: COMPLETED_STATUSES },
          resolvedAt: { $ne: null },
          createdAt: { $ne: null },
          $expr: { $gte: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalMs: { $sum: { $subtract: ['$resolvedAt', '$createdAt'] } },
        },
      },
    ],
    byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
    byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
  }

  if (includeModules) {
    facetStages.byModule = [
      {
        $group: {
          _id: '$affectedModule',
          count: { $sum: 1 },
          activeCount: { $sum: { $cond: [expr.isActive, 1, 0] } },
        },
      },
      { $sort: { count: -1, activeCount: -1, _id: 1 } },
    ]
  }

  if (includeTrends) {
    facetStages.reportedTrend = [
      { $match: { createdAt: { $gte: startDate, $lt: endExclusive } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        },
      },
    ]
    facetStages.resolvedTrend = [
      {
        $match: {
          status: { $in: COMPLETED_STATUSES },
          resolvedAt: { $gte: startDate, $lt: endExclusive },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$resolvedAt',
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        },
      },
    ]
  }

  const pipeline = []
  if (Object.keys(matchFilter).length > 0) {
    pipeline.push({ $match: matchFilter })
  }
  pipeline.push({ $facet: facetStages })

  const [facetResult = {}] = await Ticket.aggregate(pipeline)

  return {
    totals: facetResult.totals?.[0] ?? {},
    sla: buildSlaSummaryFromFacet(facetResult.sla?.[0]),
    resolution: formatResolutionSummaryFromAggregate(facetResult.resolution?.[0]),
    byStatus: buildStatusDistribution(facetResult.byStatus),
    byPriority: buildPriorityDistribution(facetResult.byPriority),
    mostAffectedModules: (facetResult.byModule ?? []).map((row) => ({
      module: row._id,
      count: Number(row.count) || 0,
      activeCount: Number(row.activeCount) || 0,
    })),
    trends: includeTrends
      ? {
          rangeDays,
          timezone: 'UTC',
          reopenRule: REOPEN_TREND_RULE,
          series: buildContinuousTrendSeries(
            dates,
            facetResult.reportedTrend,
            facetResult.resolvedTrend,
          ),
        }
      : null,
  }
}

async function aggregateTrendsForScope(matchFilter, rangeDays, now) {
  const { startDate, endExclusive, dates } = getUtcTrendWindow(rangeDays, now)
  const pipeline = []
  if (Object.keys(matchFilter).length > 0) {
    pipeline.push({ $match: matchFilter })
  }
  pipeline.push({
    $facet: {
      reportedTrend: [
        { $match: { createdAt: { $gte: startDate, $lt: endExclusive } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: 'UTC',
              },
            },
            count: { $sum: 1 },
          },
        },
      ],
      resolvedTrend: [
        {
          $match: {
            status: { $in: COMPLETED_STATUSES },
            resolvedAt: { $gte: startDate, $lt: endExclusive },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$resolvedAt',
                timezone: 'UTC',
              },
            },
            count: { $sum: 1 },
          },
        },
      ],
    },
  })

  const [result = {}] = await Ticket.aggregate(pipeline)
  return {
    rangeDays,
    timezone: 'UTC',
    reopenRule: REOPEN_TREND_RULE,
    series: buildContinuousTrendSeries(
      dates,
      result.reportedTrend,
      result.resolvedTrend,
    ),
  }
}

async function fetchRecentIncidents(scopeFilter, viewer, limit = 5) {
  const docs = await Ticket.find(scopeFilter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .populate('reportedBy', TICKET_USER_POPULATE_FIELDS)
    .populate('assignedDeveloper', TICKET_USER_POPULATE_FIELDS)

  return docs.map((doc) => serializeTicketForUser(doc, viewer))
}

async function fetchAttentionQueue(scopeFilter, viewer, limit = 5) {
  const activeClause = { status: { $in: ACTIVE_ASSIGNED_STATUSES } }
  const matchStage =
    Object.keys(scopeFilter).length > 0
      ? { $and: [scopeFilter, activeClause] }
      : activeClause

  const aggregated = await Ticket.aggregate([
    { $match: matchStage },
    {
      $addFields: {
        missingDeadlineRank: {
          $cond: [{ $ne: ['$slaDeadline', null] }, 0, 1],
        },
      },
    },
    { $sort: { missingDeadlineRank: 1, slaDeadline: 1, createdAt: 1, _id: 1 } },
    { $limit: limit },
    { $project: { missingDeadlineRank: 0 } },
  ])

  const populated = await Ticket.populate(aggregated, [
    { path: 'reportedBy', select: TICKET_USER_POPULATE_FIELDS },
    { path: 'assignedDeveloper', select: TICKET_USER_POPULATE_FIELDS },
  ])

  return populated.map((doc) => serializeTicketForUser(doc, viewer))
}

async function getAdminDeveloperWorkload(now) {
  const activeDevelopers = await User.find({
    role: 'developer',
    isActive: true,
  })
    .select('name specialization')
    .lean()

  if (activeDevelopers.length === 0) {
    return []
  }

  const devIds = activeDevelopers.map((dev) => dev._id)
  const expr = buildSlaExpressions(now)

  const rows = await Ticket.aggregate([
    { $match: { assignedDeveloper: { $in: devIds } } },
    {
      $group: {
        _id: '$assignedDeveloper',
        activeTicketCount: { $sum: { $cond: [expr.isActive, 1, 0] } },
        criticalActiveCount: {
          $sum: {
            $cond: [
              {
                $and: [expr.isActive, { $eq: ['$priority', 'Critical'] }],
              },
              1,
              0,
            ],
          },
        },
        atRiskCount: { $sum: { $cond: [expr.isActiveAtRisk, 1, 0] } },
        breachedActiveCount: {
          $sum: { $cond: [expr.isActiveBreached, 1, 0] },
        },
        completedAssignedCount: {
          $sum: { $cond: [expr.isCompleted, 1, 0] },
        },
      },
    },
  ])

  const statsByDevId = new Map(rows.map((row) => [String(row._id), row]))

  const workload = activeDevelopers.map((dev) => {
    const stats = statsByDevId.get(String(dev._id))
    return {
      id: dev._id,
      name: dev.name,
      specialization: dev.specialization,
      activeTicketCount: Number(stats?.activeTicketCount) || 0,
      criticalActiveCount: Number(stats?.criticalActiveCount) || 0,
      atRiskCount: Number(stats?.atRiskCount) || 0,
      breachedActiveCount: Number(stats?.breachedActiveCount) || 0,
      completedAssignedCount: Number(stats?.completedAssignedCount) || 0,
    }
  })

  workload.sort((a, b) => {
    if (b.activeTicketCount !== a.activeTicketCount) {
      return b.activeTicketCount - a.activeTicketCount
    }
    if (b.breachedActiveCount !== a.breachedActiveCount) {
      return b.breachedActiveCount - a.breachedActiveCount
    }
    return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), 'en')
  })

  return workload
}

async function getUserDashboard(user, { rangeDays, now }) {
  const userId = toObjectId(user._id)
  const scopeFilter = { reportedBy: userId }

  const [metrics, recentIncidents, attentionRequired] = await Promise.all([
    aggregateScopedTicketMetrics(scopeFilter, { rangeDays, now }),
    fetchRecentIncidents(scopeFilter, user, 5),
    fetchAttentionQueue(scopeFilter, user, 5),
  ])

  return {
    role: 'user',
    summary: {
      totalReported: Number(metrics.totals.total) || 0,
      open: Number(metrics.totals.open) || 0,
      inProgress: Number(metrics.totals.inProgress) || 0,
      resolved: Number(metrics.totals.resolved) || 0,
      closed: Number(metrics.totals.closed) || 0,
      reopened: Number(metrics.totals.reopened) || 0,
      activeCritical: Number(metrics.totals.activeCritical) || 0,
      averageResolutionSeconds: metrics.resolution.averageResolutionSeconds,
      averageResolutionHours: metrics.resolution.averageResolutionHours,
    },
    sla: {
      ...metrics.sla,
      attentionRequired,
    },
    distributions: {
      byStatus: metrics.byStatus,
      byPriority: metrics.byPriority,
    },
    trends: metrics.trends,
    recentIncidents,
  }
}

async function getDeveloperDashboard(user, { rangeDays, now }) {
  const devId = toObjectId(user._id)
  const assignedFilter = { assignedDeveloper: devId }
  const reportedFilter = { reportedBy: devId }
  const accessibleFilter = {
    $or: [{ reportedBy: devId }, { assignedDeveloper: devId }],
  }

  const [
    assignedMetrics,
    reportedMetrics,
    accessibleTrends,
    recentAssignedIncidents,
    attentionRequired,
  ] = await Promise.all([
    aggregateScopedTicketMetrics(assignedFilter, {
      rangeDays,
      now,
      includeTrends: false,
    }),
    aggregateScopedTicketMetrics(reportedFilter, {
      rangeDays,
      now,
      includeTrends: false,
    }),
    aggregateTrendsForScope(accessibleFilter, rangeDays, now),
    fetchRecentIncidents(assignedFilter, user, 5),
    fetchAttentionQueue(assignedFilter, user, 5),
  ])

  const personallyReportedTotal = Number(reportedMetrics.totals.total) || 0

  return {
    role: 'developer',
    summary: {
      totalAssigned: Number(assignedMetrics.totals.total) || 0,
      activeAssigned: Number(assignedMetrics.totals.active) || 0,
      personallyReported: personallyReportedTotal,
      assignedCritical: Number(assignedMetrics.totals.activeCritical) || 0,
      underInvestigation: Number(assignedMetrics.totals.inProgress) || 0,
      resolvedAssigned: Number(assignedMetrics.totals.resolved) || 0,
      closedAssigned: Number(assignedMetrics.totals.closed) || 0,
      reopenedAssigned: Number(assignedMetrics.totals.reopened) || 0,
      approachingSla: assignedMetrics.sla.atRisk,
      breachedSla: assignedMetrics.sla.breached,
      averageResolutionSeconds:
        assignedMetrics.resolution.averageResolutionSeconds,
      averageResolutionHours: assignedMetrics.resolution.averageResolutionHours,
    },
    personallyReportedSummary: {
      total: personallyReportedTotal,
      active: Number(reportedMetrics.totals.active) || 0,
      open: Number(reportedMetrics.totals.open) || 0,
      inProgress: Number(reportedMetrics.totals.inProgress) || 0,
      resolved: Number(reportedMetrics.totals.resolved) || 0,
      closed: Number(reportedMetrics.totals.closed) || 0,
      reopened: Number(reportedMetrics.totals.reopened) || 0,
    },
    sla: {
      ...assignedMetrics.sla,
      attentionRequired,
    },
    distributions: {
      assignedByPriority: assignedMetrics.byPriority,
      assignedByStatus: assignedMetrics.byStatus,
    },
    trends: accessibleTrends,
    recentIncidents: recentAssignedIncidents,
  }
}

async function getAdminDashboard(user, { rangeDays, now }) {
  const scopeFilter = buildTicketAccessFilter(user)

  const [
    metrics,
    developerWorkload,
    totalRegularUsers,
    recentIncidents,
    attentionRequired,
  ] = await Promise.all([
    aggregateScopedTicketMetrics(scopeFilter, {
      rangeDays,
      now,
      includeModules: true,
      includeTrends: true,
    }),
    getAdminDeveloperWorkload(now),
    User.countDocuments({ role: 'user' }),
    fetchRecentIncidents(scopeFilter, user, 5),
    fetchAttentionQueue(scopeFilter, user, 5),
  ])

  return {
    role: 'admin',
    summary: {
      totalIncidents: Number(metrics.totals.total) || 0,
      totalActive: Number(metrics.totals.active) || 0,
      open: Number(metrics.totals.open) || 0,
      inProgress: Number(metrics.totals.inProgress) || 0,
      resolved: Number(metrics.totals.resolved) || 0,
      closed: Number(metrics.totals.closed) || 0,
      reopened: Number(metrics.totals.reopened) || 0,
      unassignedActive: Number(metrics.totals.unassignedActive) || 0,
      criticalActive: Number(metrics.totals.activeCritical) || 0,
      totalActiveDevelopers: developerWorkload.length,
      totalRegularUsers,
      averageResolutionSeconds: metrics.resolution.averageResolutionSeconds,
      averageResolutionHours: metrics.resolution.averageResolutionHours,
      slaCompliancePercentage: metrics.sla.compliancePercentage,
    },
    sla: {
      ...metrics.sla,
      attentionRequired,
    },
    distributions: {
      byStatus: metrics.byStatus,
      byPriority: metrics.byPriority,
      mostAffectedModules: metrics.mostAffectedModules,
    },
    developerWorkload,
    trends: metrics.trends,
    recentIncidents,
  }
}

export async function getDashboardDataForUser(user, { rangeDays = 7 } = {}) {
  const now = new Date()

  if (user.role === 'admin') {
    return getAdminDashboard(user, { rangeDays, now })
  }

  if (user.role === 'developer') {
    return getDeveloperDashboard(user, { rangeDays, now })
  }

  return getUserDashboard(user, { rangeDays, now })
}
