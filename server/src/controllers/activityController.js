import Activity from '../models/Activity.js'
import Ticket from '../models/Ticket.js'
import {
  ACTIVITY_ACTOR_POPULATE_FIELDS,
  getVisibleActivityFilter,
  serializeActivityForUser,
} from '../services/activityService.js'
import {
  canViewTechnicalTicketDetails,
  canViewTicket,
} from '../services/ticketAccessService.js'
import { validateTimelineQuery } from '../utils/ticketValidation.js'
import { isValidObjectId } from '../utils/validation.js'

export async function listActivities(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const ticket = await Ticket.findById(req.params.id)
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      })
    }

    if (!canViewTicket(req.user, ticket)) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied',
      })
    }

    const allowInternal = canViewTechnicalTicketDetails(req.user)
    const { data, error, statusCode } = validateTimelineQuery(
      req.query,
      allowInternal,
    )
    if (error) {
      return res.status(statusCode || 400).json({
        success: false,
        message: error,
      })
    }

    const baseFilter = getVisibleActivityFilter(req.user, ticket)
    const filter = data.visibility
      ? { $and: [baseFilter, { visibility: data.visibility }] }
      : baseFilter

    const { page, limit } = data
    const skip = (page - 1) * limit

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .sort({ createdAt: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .populate('actor', ACTIVITY_ACTOR_POPULATE_FIELDS),
      Activity.countDocuments(filter),
    ])

    return res.status(200).json({
      success: true,
      activities: activities.map((activity) =>
        serializeActivityForUser(activity, req.user),
      ),
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    })
  } catch (err) {
    return next(err)
  }
}
