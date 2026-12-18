import { runInTransaction } from '../config/db.js'
import Ticket from '../models/Ticket.js'
import User from '../models/User.js'
import { getDeveloperWorkloads } from '../services/ticketService.js'
import { AppError } from '../utils/AppError.js'
import { hashPassword } from '../utils/password.js'
import { ACTIVE_ASSIGNED_STATUSES } from '../utils/ticketConstants.js'
import {
  isValidObjectId,
  validateAdminUserUpdateInput,
  validateDeveloperCreationInput,
  validateUserListQuery,
} from '../utils/validation.js'

export async function listUsers(req, res, next) {
  try {
    const { data, error } = validateUserListQuery(req.query)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const { filter, page, limit } = data
    const skip = (page - 1) * limit

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ])

    const developerIds = users
      .filter((user) => user.role === 'developer')
      .map((user) => user._id)

    const workloadByDevId = await getDeveloperWorkloads(developerIds)

    return res.status(200).json({
      success: true,
      users: users.map((user) => {
        const safeUser = user.toSafeObject()
        if (user.role === 'developer') {
          safeUser.activeTicketCount =
            workloadByDevId.get(String(user._id)) ?? 0
        }
        return safeUser
      }),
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

export async function getUserById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      })
    }

    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    const safeUser = user.toSafeObject()
    if (user.role === 'developer') {
      const workloadByDevId = await getDeveloperWorkloads([user._id])
      safeUser.activeTicketCount = workloadByDevId.get(String(user._id)) ?? 0
    }

    return res.status(200).json({
      success: true,
      user: safeUser,
    })
  } catch (err) {
    return next(err)
  }
}

export async function createDeveloper(req, res, next) {
  try {
    const { data, error } = validateDeveloperCreationInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const existingUser = await User.findOne({ email: data.email })
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      })
    }

    const passwordHash = await hashPassword(data.password)

    const developer = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: 'developer',
      specialization: data.specialization,
      isActive: true,
    })

    return res.status(201).json({
      success: true,
      message: 'Developer account created successfully',
      user: developer.toSafeObject(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateUser(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      })
    }

    const { data, error } = validateAdminUserUpdateInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    const targetUser = await User.findById(req.params.id)
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    if (String(targetUser._id) === String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message:
          data.isActive === false
            ? 'Administrators cannot deactivate themselves'
            : 'Administrators cannot modify their own account through this endpoint',
      })
    }

    if (targetUser.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrator accounts cannot be modified through this endpoint',
      })
    }

    const updatedUser = await runInTransaction(async (session) => {
      const currentTarget = await User.findById(req.params.id).session(session)
      if (!currentTarget) {
        throw new AppError('User not found', 404)
      }

      if (data.specialization !== undefined) {
        if (currentTarget.role !== 'developer') {
          throw new AppError(
            'Specialization can only be set for developer accounts',
            400,
          )
        }
        currentTarget.specialization = data.specialization
      }

      if (data.isActive !== undefined) {
        const wasActive = currentTarget.isActive
        currentTarget.isActive = data.isActive

        if (wasActive && data.isActive === false) {
          currentTarget.tokenVersion = (currentTarget.tokenVersion ?? 0) + 1
        }
      }

      await currentTarget.save({ session })

      if (currentTarget.role === 'developer' && data.isActive === false) {
        const hasActiveTickets = await Ticket.exists({
          assignedDeveloper: currentTarget._id,
          status: { $in: ACTIVE_ASSIGNED_STATUSES },
        }).session(session)

        if (hasActiveTickets) {
          throw new AppError(
            'Cannot deactivate developer with active assigned incidents. Reassign Open, In Progress, or Reopened tickets first.',
            409,
          )
        }
      }

      return currentTarget
    })

    return res.status(200).json({
      success: true,
      message: 'User account updated successfully',
      user: updatedUser.toSafeObject(),
    })
  } catch (err) {
    return next(err)
  }
}
