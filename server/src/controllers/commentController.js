import { runInTransaction } from '../config/db.js'
import Comment from '../models/Comment.js'
import Ticket from '../models/Ticket.js'
import { recordActivities } from '../services/activityService.js'
import {
  canAddComment,
  canViewInternalNotes,
  canViewTicket,
  serializeCommentForUser,
} from '../services/ticketAccessService.js'
import { TICKET_USER_POPULATE_FIELDS } from '../services/ticketService.js'
import { AppError } from '../utils/AppError.js'
import {
  validateCommentCreationInput,
  validateTimelineQuery,
} from '../utils/ticketValidation.js'
import { isValidObjectId } from '../utils/validation.js'

export async function addComment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateCommentCreationInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const comment = await runInTransaction(async (session) => {
      const ticket = await Ticket.findById(req.params.id).session(session)
      if (!ticket) {
        throw new AppError('Ticket not found', 404)
      }

      if (!canViewTicket(req.user, ticket)) {
        throw new AppError('Permission denied', 403)
      }

      if (ticket.status === 'Closed') {
        throw new AppError('Cannot add comments to a Closed ticket', 400)
      }

      if (!canAddComment(req.user, ticket, data.visibility)) {
        throw new AppError(
          'Only administrators and the assigned developer can create internal notes',
          403,
        )
      }

      const [created] = await Comment.create(
        [
          {
            ticket: ticket._id,
            author: req.user._id,
            message: data.message,
            visibility: data.visibility,
          },
        ],
        { session },
      )

      const isInternal = data.visibility === 'internal'
      await recordActivities(
        [
          {
            ticket: ticket._id,
            actor: req.user._id,
            action: isInternal ? 'internal_note_added' : 'public_comment_added',
            previousValue: null,
            newValue: { commentId: created._id },
            description: isInternal
              ? 'Internal note added'
              : 'Public comment added',
            visibility: data.visibility,
          },
        ],
        session,
      )

      return created.populate({
        path: 'author',
        select: TICKET_USER_POPULATE_FIELDS,
        options: { session },
      })
    })

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment: serializeCommentForUser(comment, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function listComments(req, res, next) {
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

    const allowInternal = canViewInternalNotes(req.user, ticket)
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

    const filter = { ticket: ticket._id }
    if (!allowInternal) {
      filter.visibility = 'public'
    } else if (data.visibility) {
      filter.visibility = data.visibility
    }

    const { page, limit } = data
    const skip = (page - 1) * limit

    const [comments, total] = await Promise.all([
      Comment.find(filter)
        .sort({ createdAt: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .populate('author', TICKET_USER_POPULATE_FIELDS),
      Comment.countDocuments(filter),
    ])

    return res.status(200).json({
      success: true,
      comments: comments.map((comment) =>
        serializeCommentForUser(comment, req.user),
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
