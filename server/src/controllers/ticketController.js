import Ticket from '../models/Ticket.js'
import {
  canViewTicket,
  serializeTicketForUser,
} from '../services/ticketAccessService.js'
import {
  assignTicketDeveloper,
  createTicket as createTicketRecord,
  detectSimilarIncidents,
  getTicketRecommendations as getTicketRecommendationsData,
  listTicketsForUser,
  populateTicketUsers,
  transitionTicketStatus,
  updateTicketCategory as updateTicketCategoryRecord,
  updateTicketPriority as updateTicketPriorityRecord,
  updateTicketWithConcurrency,
} from '../services/ticketService.js'
import {
  validateSimilarTicketsQuery,
  validateTicketAssignmentInput,
  validateTicketCategoryInput,
  validateTicketCreationInput,
  validateTicketListQuery,
  validateTicketPriorityInput,
  validateTicketStatusInput,
  validateTicketUpdateInput,
} from '../utils/ticketValidation.js'
import { isValidObjectId } from '../utils/validation.js'

export async function createTicket(req, res, next) {
  try {
    const { data, error } = validateTicketCreationInput(
      req.body,
      req.user.role,
    )
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const ticket = await createTicketRecord({
      data,
      reporter: req.user,
    })

    return res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      ticket: serializeTicketForUser(ticket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function listTickets(req, res, next) {
  try {
    const { data, error, statusCode } = validateTicketListQuery(
      req.query,
      req.user,
    )
    if (error) {
      return res.status(statusCode || 400).json({
        success: false,
        message: error,
      })
    }

    const result = await listTicketsForUser({
      user: req.user,
      queryOptions: data,
    })

    return res.status(200).json({
      success: true,
      tickets: result.tickets.map((ticket) =>
        serializeTicketForUser(ticket, req.user),
      ),
      pagination: result.pagination,
    })
  } catch (err) {
    return next(err)
  }
}

export async function getTicketById(req, res, next) {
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

    await populateTicketUsers(ticket)

    return res.status(200).json({
      success: true,
      ticket: serializeTicketForUser(ticket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateTicket(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateTicketUpdateInput(req.body, req.user.role)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const updatedTicket = await updateTicketWithConcurrency({
      ticketId: req.params.id,
      clientVersion: data.clientVersion,
      updates: data.updates,
      actor: req.user,
    })

    return res.status(200).json({
      success: true,
      message: 'Ticket updated successfully',
      ticket: serializeTicketForUser(updatedTicket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateTicketAssignment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateTicketAssignmentInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const updatedTicket = await assignTicketDeveloper({
      ticketId: req.params.id,
      assignedDeveloper: data.assignedDeveloper,
      clientVersion: data.clientVersion,
      actor: req.user,
    })

    return res.status(200).json({
      success: true,
      message: 'Ticket assignment updated successfully',
      ticket: serializeTicketForUser(updatedTicket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateTicketPriority(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateTicketPriorityInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const updatedTicket = await updateTicketPriorityRecord({
      ticketId: req.params.id,
      priority: data.priority,
      clientVersion: data.clientVersion,
      actor: req.user,
    })

    return res.status(200).json({
      success: true,
      message: 'Ticket priority updated successfully',
      ticket: serializeTicketForUser(updatedTicket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateTicketCategory(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateTicketCategoryInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const updatedTicket = await updateTicketCategoryRecord({
      ticketId: req.params.id,
      suspectedIssueCategory: data.suspectedIssueCategory,
      clientVersion: data.clientVersion,
      actor: req.user,
    })

    return res.status(200).json({
      success: true,
      message: 'Ticket suspected issue category updated successfully',
      ticket: serializeTicketForUser(updatedTicket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateTicketStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const { data, error } = validateTicketStatusInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const updatedTicket = await transitionTicketStatus({
      ticketId: req.params.id,
      statusData: data,
      clientVersion: data.clientVersion,
      actor: req.user,
    })

    return res.status(200).json({
      success: true,
      message: 'Ticket status updated successfully',
      ticket: serializeTicketForUser(updatedTicket, req.user),
    })
  } catch (err) {
    return next(err)
  }
}

export async function getTicketRecommendations(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid ticket ID',
      })
    }

    const result = await getTicketRecommendationsData({
      ticketId: req.params.id,
    })

    return res.status(200).json({
      success: true,
      ...result,
    })
  } catch (err) {
    return next(err)
  }
}

export async function getSimilarTickets(req, res, next) {
  try {
    const { data, error } = validateSimilarTicketsQuery(req.query)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const similarTickets = await detectSimilarIncidents({
      user: req.user,
      title: data.title,
      affectedModule: data.affectedModule,
    })

    return res.status(200).json({
      success: true,
      similarTickets,
    })
  } catch (err) {
    return next(err)
  }
}
