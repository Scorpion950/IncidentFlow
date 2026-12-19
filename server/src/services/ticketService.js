import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { runInTransaction } from '../config/db.js'
import Ticket from '../models/Ticket.js'
import User from '../models/User.js'
import { AppError } from '../utils/AppError.js'
import { rankDeveloperRecommendations } from '../utils/recommendationUtils.js'
import {
  extractMeaningfulKeywords,
  findSimilarTickets,
  MIN_QUERY_KEYWORDS,
} from '../utils/similarityUtils.js'
import { calculateSlaDeadline, calculateSlaStatus } from '../utils/slaUtils.js'
import {
  ACTIVE_ASSIGNED_STATUSES,
  PRIORITY_SEVERITY_RANK,
} from '../utils/ticketConstants.js'
import {
  canPerformStatusTransition,
  isValidStatusTransition,
} from '../utils/ticketTransitions.js'
import { recordActivities } from './activityService.js'
import {
  buildTicketAccessFilter,
  canEditTicket,
  canViewTicket,
  isAssignedDeveloper,
} from './ticketAccessService.js'

const MAX_REFERENCE_RETRIES = 5
const SIMILAR_CANDIDATE_LIMIT = 50
const COMPLETED_STATUSES = ['Resolved', 'Closed']
export const TICKET_USER_POPULATE_FIELDS = 'name email role specialization'

const TECHNICAL_EDIT_FIELDS = new Set([
  'suspectedIssueCategory',
  'environment',
  'technicalErrorDetails',
  'stepsToReproduce',
])

export function generateTicketReference() {
  return `INC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

export async function populateTicketUsers(ticket, session) {
  return ticket.populate([
    {
      path: 'reportedBy',
      select: TICKET_USER_POPULATE_FIELDS,
      ordered: Boolean(session),
      options: session ? { session } : undefined,
    },
    {
      path: 'assignedDeveloper',
      select: TICKET_USER_POPULATE_FIELDS,
      ordered: Boolean(session),
      options: session ? { session } : undefined,
    },
  ])
}

export async function getDeveloperWorkloads(developerIds) {
  const workloadByDevId = new Map()
  if (!Array.isArray(developerIds) || developerIds.length === 0) {
    return workloadByDevId
  }

  const objectIds = developerIds.map((id) =>
    id instanceof mongoose.Types.ObjectId ? id : new mongoose.Types.ObjectId(id),
  )

  const rows = await Ticket.aggregate([
    {
      $match: {
        assignedDeveloper: { $in: objectIds },
        status: { $in: ACTIVE_ASSIGNED_STATUSES },
      },
    },
    {
      $group: {
        _id: '$assignedDeveloper',
        activeTicketCount: { $sum: 1 },
      },
    },
  ])

  for (const row of rows) {
    workloadByDevId.set(String(row._id), row.activeTicketCount)
  }

  return workloadByDevId
}

async function lockAndVerifyActiveDeveloper(developerId, session) {
  const developer = await User.findOneAndUpdate(
    { _id: developerId, role: 'developer', isActive: true },
    { $currentDate: { updatedAt: true } },
    { returnDocument: 'after', session },
  )

  if (developer) {
    return developer
  }

  const existing = await User.findById(developerId).session(session)
  if (!existing) {
    throw new AppError('Assigned developer account not found', 404)
  }

  throw new AppError(
    'Only active developer accounts can be assigned to tickets',
    400,
  )
}

function summarizeAssignee(user) {
  if (!user) {
    return null
  }
  return {
    id: String(user._id),
    name: user.name,
  }
}

function buildVersionConflictError() {
  return new AppError(
    'Ticket has been modified by another request. Please refresh and try again.',
    409,
  )
}

async function updateTicketAtomic({
  ticketId,
  clientVersion,
  setFields,
  incFields = {},
  session,
}) {
  const updated = await Ticket.findOneAndUpdate(
    { _id: ticketId, version: clientVersion },
    {
      $set: setFields,
      $inc: { version: 1, ...incFields },
    },
    {
      returnDocument: 'after',
      runValidators: true,
      session,
    },
  )

  if (!updated) {
    throw buildVersionConflictError()
  }

  return updated
}

export async function createTicket({ data, reporter }) {
  for (let attempt = 0; attempt < MAX_REFERENCE_RETRIES; attempt += 1) {
    try {
      return await runInTransaction(async (session) => {
        let assignedDeveloper = null
        let assignedAt = null

        if (data.assignedDeveloper) {
          assignedDeveloper = await lockAndVerifyActiveDeveloper(
            data.assignedDeveloper,
            session,
          )
          assignedAt = new Date()
        }

        const now = new Date()
        const slaDeadline = calculateSlaDeadline(data.priority, now)

        const [ticket] = await Ticket.create(
          [
            {
              reference: generateTicketReference(),
              title: data.title,
              description: data.description,
              reportedBy: reporter._id,
              assignedDeveloper: data.assignedDeveloper,
              affectedModule: data.affectedModule,
              suspectedIssueCategory: data.suspectedIssueCategory,
              environment: data.environment,
              technicalErrorDetails: data.technicalErrorDetails,
              stepsToReproduce: data.stepsToReproduce,
              priority: data.priority,
              status: 'Open',
              assignedAt,
              slaDeadline,
              createdAt: now,
              updatedAt: now,
            },
          ],
          { session },
        )

        const activities = [
          {
            ticket: ticket._id,
            actor: reporter._id,
            action: 'ticket_created',
            previousValue: null,
            newValue: {
              status: ticket.status,
              priority: ticket.priority,
              affectedModule: ticket.affectedModule,
              slaDeadline: ticket.slaDeadline,
            },
            description: `Incident ${ticket.reference} reported`,
            visibility: 'public',
          },
        ]

        if (assignedDeveloper) {
          activities.push({
            ticket: ticket._id,
            actor: reporter._id,
            action: 'developer_assigned',
            previousValue: null,
            newValue: summarizeAssignee(assignedDeveloper),
            description: `Assigned to developer ${assignedDeveloper.name}`,
            visibility: 'public',
          })
        }

        await recordActivities(activities, session)
        return populateTicketUsers(ticket, session)
      })
    } catch (error) {
      const isReferenceCollision =
        error?.code === 11000 && error?.keyPattern?.reference

      if (!isReferenceCollision || attempt === MAX_REFERENCE_RETRIES - 1) {
        throw error
      }
    }
  }

  throw new AppError('Failed to generate a unique ticket reference', 500)
}

export function buildSlaStateFilter(slaState, now = new Date()) {
  if (!slaState) {
    return null
  }

  if (slaState === 'Met') {
    return {
      status: { $in: COMPLETED_STATUSES },
      resolvedAt: { $ne: null },
      slaDeadline: { $ne: null },
      $expr: { $lte: ['$resolvedAt', '$slaDeadline'] },
    }
  }

  if (slaState === 'Breached') {
    return {
      $or: [
        {
          status: { $in: ACTIVE_ASSIGNED_STATUSES },
          slaDeadline: { $ne: null, $lte: now },
        },
        {
          status: { $in: COMPLETED_STATUSES },
          resolvedAt: { $ne: null },
          slaDeadline: { $ne: null },
          $expr: { $gt: ['$resolvedAt', '$slaDeadline'] },
        },
      ],
    }
  }

  if (slaState === 'At Risk') {
    return {
      status: { $in: ACTIVE_ASSIGNED_STATUSES },
      slaDeadline: { $gt: now },
      $expr: {
        $gte: [
          { $multiply: [4, { $subtract: [now, '$createdAt'] }] },
          { $multiply: [3, { $subtract: ['$slaDeadline', '$createdAt'] }] },
        ],
      },
    }
  }

  if (slaState === 'On Track') {
    return {
      status: { $in: ACTIVE_ASSIGNED_STATUSES },
      slaDeadline: { $gt: now },
      $expr: {
        $lt: [
          { $multiply: [4, { $subtract: [now, '$createdAt'] }] },
          { $multiply: [3, { $subtract: ['$slaDeadline', '$createdAt'] }] },
        ],
      },
    }
  }

  return null
}

function buildCombinedFilter(accessFilter, queryFilter, slaFilter) {
  const convertedQuery = { ...queryFilter }
  if (typeof convertedQuery.assignedDeveloper === 'string') {
    convertedQuery.assignedDeveloper = new mongoose.Types.ObjectId(
      convertedQuery.assignedDeveloper,
    )
  }

  const clauses = []
  if (Object.keys(accessFilter).length > 0) {
    clauses.push(accessFilter)
  }
  if (Object.keys(convertedQuery).length > 0) {
    clauses.push(convertedQuery)
  }
  if (slaFilter) {
    clauses.push(slaFilter)
  }

  if (clauses.length === 0) {
    return {}
  }
  if (clauses.length === 1) {
    return clauses[0]
  }
  return { $and: clauses }
}

export async function listTicketsForUser({ user, queryOptions }) {
  const accessFilter = buildTicketAccessFilter(user)
  const slaFilter = buildSlaStateFilter(queryOptions.slaState, new Date())
  const combinedFilter = buildCombinedFilter(
    accessFilter,
    queryOptions.filter,
    slaFilter,
  )
  const { sort, page, limit } = queryOptions
  const skip = (page - 1) * limit

  const total = await Ticket.countDocuments(combinedFilter)
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit)

  if (total === 0) {
    return {
      tickets: [],
      pagination: { page, limit, total, totalPages },
    }
  }

  let tickets

  if (sort === 'priority_desc' || sort === 'priority_asc') {
    const direction = sort === 'priority_desc' ? -1 : 1
    const aggregated = await Ticket.aggregate([
      { $match: combinedFilter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                {
                  case: { $eq: ['$priority', 'Critical'] },
                  then: PRIORITY_SEVERITY_RANK.Critical,
                },
                {
                  case: { $eq: ['$priority', 'High'] },
                  then: PRIORITY_SEVERITY_RANK.High,
                },
                {
                  case: { $eq: ['$priority', 'Medium'] },
                  then: PRIORITY_SEVERITY_RANK.Medium,
                },
                {
                  case: { $eq: ['$priority', 'Low'] },
                  then: PRIORITY_SEVERITY_RANK.Low,
                },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityRank: direction, createdAt: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit },
      { $project: { priorityRank: 0 } },
    ])

    tickets = await Ticket.populate(aggregated, [
      { path: 'reportedBy', select: TICKET_USER_POPULATE_FIELDS },
      { path: 'assignedDeveloper', select: TICKET_USER_POPULATE_FIELDS },
    ])
  } else {
    const sortSpec =
      sort === 'oldest'
        ? { createdAt: 1, _id: 1 }
        : { createdAt: -1, _id: -1 }

    tickets = await Ticket.find(combinedFilter)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .populate('reportedBy', TICKET_USER_POPULATE_FIELDS)
      .populate('assignedDeveloper', TICKET_USER_POPULATE_FIELDS)
  }

  return {
    tickets,
    pagination: { page, limit, total, totalPages },
  }
}

export async function updateTicketWithConcurrency({
  ticketId,
  clientVersion,
  updates,
  actor,
}) {
  return runInTransaction(async (session) => {
    const ticket = await Ticket.findById(ticketId).session(session)
    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    if (!canViewTicket(actor, ticket) || !canEditTicket(actor, ticket)) {
      throw new AppError('Permission denied', 403)
    }

    if (ticket.version !== clientVersion) {
      throw buildVersionConflictError()
    }

    if (ticket.status === 'Resolved' && Object.hasOwn(updates, 'suspectedIssueCategory')) {
      throw new AppError('Cannot modify category of Resolved tickets until reopened', 400)
    }

    const updated = await updateTicketAtomic({
      ticketId: ticket._id,
      clientVersion,
      setFields: updates,
      session,
    })

    const updatedFields = Object.keys(updates)
    const hasDescriptiveUpdate = updatedFields.some(
      (field) => !TECHNICAL_EDIT_FIELDS.has(field),
    )

    await recordActivities(
      [
        {
          ticket: ticket._id,
          actor: actor._id,
          action: 'ticket_edited',
          previousValue: null,
          newValue: { updatedFields },
          description: hasDescriptiveUpdate
            ? `Updated incident fields: ${updatedFields.join(', ')}`
            : 'Updated technical incident details',
          visibility: hasDescriptiveUpdate ? 'public' : 'internal',
        },
      ],
      session,
    )

    return populateTicketUsers(updated, session)
  })
}

export async function assignTicketDeveloper({
  ticketId,
  assignedDeveloper,
  clientVersion,
  actor,
}) {
  return runInTransaction(async (session) => {
    const ticket = await Ticket.findById(ticketId).session(session)
    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    if (ticket.version !== clientVersion) {
      throw buildVersionConflictError()
    }

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new AppError(
        `Cannot change assignment on ${ticket.status} tickets`,
        400,
      )
    }

    const currentAssigneeId = ticket.assignedDeveloper
      ? String(ticket.assignedDeveloper)
      : null

    if (assignedDeveloper === null) {
      if (!currentAssigneeId) {
        throw new AppError('Ticket is already unassigned', 400)
      }

      if (ticket.status !== 'Open') {
        throw new AppError(
          'Assignments can only be removed from Open tickets',
          400,
        )
      }

      const previousDeveloper = await User.findById(currentAssigneeId)
        .select('name')
        .session(session)

      const updated = await updateTicketAtomic({
        ticketId: ticket._id,
        clientVersion,
        setFields: { assignedDeveloper: null, assignedAt: null },
        session,
      })

      await recordActivities(
        [
          {
            ticket: ticket._id,
            actor: actor._id,
            action: 'assignment_removed',
            previousValue: summarizeAssignee(previousDeveloper) ?? {
              id: currentAssigneeId,
            },
            newValue: null,
            description: previousDeveloper
              ? `Removed assignment from ${previousDeveloper.name}`
              : 'Removed developer assignment',
            visibility: 'public',
          },
        ],
        session,
      )

      return populateTicketUsers(updated, session)
    }

    if (currentAssigneeId === assignedDeveloper) {
      throw new AppError('Ticket is already assigned to this developer', 400)
    }

    const nextDeveloper = await lockAndVerifyActiveDeveloper(
      assignedDeveloper,
      session,
    )

    const previousDeveloper = currentAssigneeId
      ? await User.findById(currentAssigneeId).select('name').session(session)
      : null

    const updated = await updateTicketAtomic({
      ticketId: ticket._id,
      clientVersion,
      setFields: {
        assignedDeveloper: nextDeveloper._id,
        assignedAt: new Date(),
      },
      session,
    })

    const isReassignment = Boolean(currentAssigneeId)
    await recordActivities(
      [
        {
          ticket: ticket._id,
          actor: actor._id,
          action: isReassignment ? 'developer_reassigned' : 'developer_assigned',
          previousValue: isReassignment
            ? summarizeAssignee(previousDeveloper) ?? { id: currentAssigneeId }
            : null,
          newValue: summarizeAssignee(nextDeveloper),
          description: isReassignment
            ? `Reassigned from ${previousDeveloper?.name ?? 'previous developer'} to ${nextDeveloper.name}`
            : `Assigned to developer ${nextDeveloper.name}`,
          visibility: 'public',
        },
      ],
      session,
    )

    return populateTicketUsers(updated, session)
  })
}

export async function updateTicketPriority({
  ticketId,
  priority,
  clientVersion,
  actor,
}) {
  return runInTransaction(async (session) => {
    const ticket = await Ticket.findById(ticketId).session(session)
    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    if (ticket.version !== clientVersion) {
      throw buildVersionConflictError()
    }

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new AppError(
        `Cannot modify priority of ${ticket.status} tickets until reopened`,
        400,
      )
    }

    if (ticket.priority === priority) {
      throw new AppError(`Ticket priority is already ${priority}`, 400)
    }

    const previousPriority = ticket.priority
    const previousDeadline = ticket.slaDeadline
    const slaDeadline = calculateSlaDeadline(priority, ticket.createdAt)

    const updated = await updateTicketAtomic({
      ticketId: ticket._id,
      clientVersion,
      setFields: { priority, slaDeadline },
      session,
    })

    await recordActivities(
      [
        {
          ticket: ticket._id,
          actor: actor._id,
          action: 'priority_changed',
          previousValue: {
            priority: previousPriority,
            slaDeadline: previousDeadline,
          },
          newValue: {
            priority,
            slaDeadline,
          },
          description: `Priority changed from ${previousPriority} to ${priority} (SLA deadline updated)`,
          visibility: 'public',
        },
      ],
      session,
    )

    return populateTicketUsers(updated, session)
  })
}

export async function updateTicketCategory({
  ticketId,
  suspectedIssueCategory,
  clientVersion,
  actor,
}) {
  return runInTransaction(async (session) => {
    const ticket = await Ticket.findById(ticketId).session(session)
    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    if (ticket.version !== clientVersion) {
      throw buildVersionConflictError()
    }

    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      throw new AppError(
        `Cannot modify category of ${ticket.status} tickets until reopened`,
        400,
      )
    }

    if (ticket.suspectedIssueCategory === suspectedIssueCategory) {
      throw new AppError(
        `Ticket suspected issue category is already ${suspectedIssueCategory}`,
        400,
      )
    }

    const previousCategory = ticket.suspectedIssueCategory

    const updated = await updateTicketAtomic({
      ticketId: ticket._id,
      clientVersion,
      setFields: { suspectedIssueCategory },
      session,
    })

    await recordActivities(
      [
        {
          ticket: ticket._id,
          actor: actor._id,
          action: 'category_changed',
          previousValue: previousCategory,
          newValue: suspectedIssueCategory,
          description: `Suspected issue category changed from ${previousCategory ?? 'Unassigned'} to ${suspectedIssueCategory}`,
          visibility: 'internal',
        },
      ],
      session,
    )

    return populateTicketUsers(updated, session)
  })
}

export async function transitionTicketStatus({
  ticketId,
  statusData,
  clientVersion,
  actor,
}) {
  return runInTransaction(async (session) => {
    const ticket = await Ticket.findById(ticketId).session(session)
    if (!ticket) {
      throw new AppError('Ticket not found', 404)
    }

    if (ticket.version !== clientVersion) {
      throw buildVersionConflictError()
    }

    const nextStatus = statusData.status
    if (!isValidStatusTransition(ticket.status, nextStatus)) {
      throw new AppError(
        `Cannot transition ticket from ${ticket.status} to ${nextStatus}`,
        400,
      )
    }

    const permission = canPerformStatusTransition({
      user: actor,
      ticket,
      nextStatus,
      isAssignedDev: isAssignedDeveloper(actor, ticket),
    })
    if (!permission.allowed) {
      throw new AppError(permission.reason, 403)
    }

    const now = new Date()
    const setFields = { status: nextStatus }
    const incFields = {}
    let activityEntry

    if (nextStatus === 'In Progress') {
      if (!ticket.assignedDeveloper) {
        throw new AppError(
          'A developer must be assigned before investigation can begin',
          400,
        )
      }

      const assignee = await User.findById(ticket.assignedDeveloper).session(
        session,
      )
      if (!assignee || !assignee.isActive || assignee.role !== 'developer') {
        throw new AppError(
          'Assigned developer is inactive. Reassign an active developer before starting investigation.',
          400,
        )
      }

      setFields.investigationStartedAt = now
      activityEntry = {
        ticket: ticket._id,
        actor: actor._id,
        action: 'investigation_started',
        previousValue: ticket.status,
        newValue: 'In Progress',
        description: `Investigation started (from ${ticket.status})`,
        visibility: 'public',
      }
    } else if (nextStatus === 'Resolved') {
      const slaResult = calculateSlaStatus(
        {
          createdAt: ticket.createdAt,
          slaDeadline: ticket.slaDeadline,
          priority: ticket.priority,
          status: 'Resolved',
          resolvedAt: now,
          investigationStartedAt: ticket.investigationStartedAt,
        },
        now,
      )

      setFields.rootCause = statusData.rootCause
      setFields.resolutionNotes = statusData.resolutionNotes
      setFields.resolvedAt = now

      activityEntry = {
        ticket: ticket._id,
        actor: actor._id,
        action: 'incident_resolved',
        previousValue: ticket.status,
        newValue: {
          status: 'Resolved',
          rootCause: statusData.rootCause,
          resolutionNotes: statusData.resolutionNotes,
          resolvedAt: now,
          resolutionDurationMs: slaResult.resolutionDurationMs,
          slaStatus: slaResult.state,
          overdueSeconds: slaResult.overdueSeconds,
        },
        description: `Incident resolved (SLA ${slaResult.state})`,
        visibility: 'public',
      }
    } else if (nextStatus === 'Closed') {
      setFields.closedAt = now
      activityEntry = {
        ticket: ticket._id,
        actor: actor._id,
        action: 'incident_closed',
        previousValue: ticket.status,
        newValue: { status: 'Closed', closedAt: now },
        description: 'Incident closed',
        visibility: 'public',
      }
    } else if (nextStatus === 'Reopened') {
      const previousSla = calculateSlaStatus(ticket, now)
      const previousResolutionDetails = {
        status: ticket.status,
        rootCause: ticket.rootCause,
        resolutionNotes: ticket.resolutionNotes,
        resolvedAt: ticket.resolvedAt,
        closedAt: ticket.closedAt,
        investigationStartedAt: ticket.investigationStartedAt,
        slaStatus: previousSla.state,
      }

      setFields.rootCause = null
      setFields.resolutionNotes = null
      setFields.resolvedAt = null
      setFields.closedAt = null
      setFields.investigationStartedAt = null
      incFields.reopenedCount = 1

      if (ticket.assignedDeveloper) {
        const assignee = await User.findOneAndUpdate(
          {
            _id: ticket.assignedDeveloper,
            role: 'developer',
            isActive: true,
          },
          { $currentDate: { updatedAt: true } },
          { returnDocument: 'after', session },
        )
        if (!assignee) {
          setFields.assignedDeveloper = null
          setFields.assignedAt = null
        }
      }

      activityEntry = {
        ticket: ticket._id,
        actor: actor._id,
        action: 'incident_reopened',
        previousValue: previousResolutionDetails,
        newValue: {
          status: 'Reopened',
          reason: statusData.reason,
        },
        description: 'Incident reopened',
        visibility: 'public',
      }
    }

    const updated = await updateTicketAtomic({
      ticketId: ticket._id,
      clientVersion,
      setFields,
      incFields,
      session,
    })

    await recordActivities([activityEntry], session)
    return populateTicketUsers(updated, session)
  })
}

export async function getTicketRecommendations({ ticketId }) {
  const ticket = await Ticket.findById(ticketId).select(
    'reference suspectedIssueCategory',
  )
  if (!ticket) {
    throw new AppError('Ticket not found', 404)
  }

  const developers = await User.find({
    role: 'developer',
    isActive: true,
  }).select('name specialization role isActive')

  const workloadByDevId = await getDeveloperWorkloads(
    developers.map((dev) => dev._id),
  )

  const recommendations = rankDeveloperRecommendations({
    developers,
    workloadByDevId,
    suspectedIssueCategory: ticket.suspectedIssueCategory ?? null,
  })

  return {
    ticket: {
      id: ticket._id,
      reference: ticket.reference,
      suspectedIssueCategory: ticket.suspectedIssueCategory ?? null,
    },
    recommendations,
  }
}

export async function detectSimilarIncidents({
  user,
  title,
  affectedModule = null,
}) {
  const keywords = extractMeaningfulKeywords(title)
  if (keywords.length < MIN_QUERY_KEYWORDS) {
    return []
  }

  const keywordRegexes = keywords.slice(0, 8).map((kw) => ({
    title: new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
  }))

  const accessFilter = buildTicketAccessFilter(user)
  const clauses = [
    { status: { $in: ACTIVE_ASSIGNED_STATUSES } },
    { $or: keywordRegexes },
  ]
  if (Object.keys(accessFilter).length > 0) {
    clauses.unshift(accessFilter)
  }

  const candidates = await Ticket.find({ $and: clauses })
    .select('reference title affectedModule status createdAt')
    .sort({ createdAt: -1 })
    .limit(SIMILAR_CANDIDATE_LIMIT)
    .lean()

  return findSimilarTickets({
    title,
    affectedModule,
    candidates,
  })
}
