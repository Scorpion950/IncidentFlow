import mongoose from 'mongoose'
import {
  ISSUE_CATEGORIES,
  TICKET_ENVIRONMENTS,
  TICKET_FIELD_LIMITS,
  TICKET_MODULES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../utils/ticketConstants.js'

const ticketSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: [true, 'Ticket reference is required'],
      unique: true,
      uppercase: true,
      trim: true,
      immutable: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [
        TICKET_FIELD_LIMITS.TITLE_MIN,
        `Title must be at least ${TICKET_FIELD_LIMITS.TITLE_MIN} characters`,
      ],
      maxlength: [
        TICKET_FIELD_LIMITS.TITLE_MAX,
        `Title must not exceed ${TICKET_FIELD_LIMITS.TITLE_MAX} characters`,
      ],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [
        TICKET_FIELD_LIMITS.DESCRIPTION_MIN,
        `Description must be at least ${TICKET_FIELD_LIMITS.DESCRIPTION_MIN} characters`,
      ],
      maxlength: [
        TICKET_FIELD_LIMITS.DESCRIPTION_MAX,
        `Description must not exceed ${TICKET_FIELD_LIMITS.DESCRIPTION_MAX} characters`,
      ],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required'],
      immutable: true,
    },
    assignedDeveloper: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    affectedModule: {
      type: String,
      required: [true, 'Affected module is required'],
      enum: {
        values: TICKET_MODULES,
        message: 'Invalid affected module',
      },
    },
    suspectedIssueCategory: {
      type: String,
      default: null,
      validate: {
        validator(value) {
          return (
            value === null ||
            value === undefined ||
            ISSUE_CATEGORIES.includes(value)
          )
        },
        message: 'Invalid suspected issue category',
      },
    },
    environment: {
      type: String,
      default: null,
      validate: {
        validator(value) {
          return (
            value === null ||
            value === undefined ||
            TICKET_ENVIRONMENTS.includes(value)
          )
        },
        message: 'Invalid environment',
      },
    },
    technicalErrorDetails: {
      type: String,
      trim: true,
      default: null,
      maxlength: [
        TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX,
        `Technical error details must not exceed ${TICKET_FIELD_LIMITS.TECHNICAL_DETAILS_MAX} characters`,
      ],
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      default: null,
      maxlength: [
        TICKET_FIELD_LIMITS.STEPS_MAX,
        `Steps to reproduce must not exceed ${TICKET_FIELD_LIMITS.STEPS_MAX} characters`,
      ],
    },
    priority: {
      type: String,
      required: true,
      enum: {
        values: TICKET_PRIORITIES,
        message: 'Invalid priority',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: TICKET_STATUSES,
        message: 'Invalid status',
      },
      default: 'Open',
    },
    rootCause: {
      type: String,
      trim: true,
      default: null,
      maxlength: [
        TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX,
        `Root cause must not exceed ${TICKET_FIELD_LIMITS.ROOT_CAUSE_MAX} characters`,
      ],
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: null,
      maxlength: [
        TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX,
        `Resolution notes must not exceed ${TICKET_FIELD_LIMITS.RESOLUTION_NOTES_MAX} characters`,
      ],
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    investigationStartedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    reopenedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    slaDeadline: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: 'version',
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id
        delete ret._id
        return ret
      },
    },
  },
)

ticketSchema.index({ reportedBy: 1, createdAt: -1 })
ticketSchema.index({ assignedDeveloper: 1, status: 1, createdAt: -1 })
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 })
ticketSchema.index({ status: 1, resolvedAt: -1 })
ticketSchema.index({ status: 1, slaDeadline: 1 })
ticketSchema.index({ affectedModule: 1 })
ticketSchema.index({ createdAt: -1 })

const Ticket = mongoose.model('Ticket', ticketSchema)

export default Ticket
