import mongoose from 'mongoose'
import {
  ACTIVITY_ACTIONS,
  COMMENT_VISIBILITIES,
} from '../utils/ticketConstants.js'

const activitySchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: [true, 'Ticket reference is required'],
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor reference is required'],
    },
    action: {
      type: String,
      required: [true, 'Action type is required'],
      enum: {
        values: ACTIVITY_ACTIONS,
        message: 'Invalid activity action type',
      },
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    description: {
      type: String,
      required: [true, 'Activity description is required'],
      trim: true,
      maxlength: 500,
    },
    visibility: {
      type: String,
      required: true,
      enum: {
        values: COMMENT_VISIBILITIES,
        message: 'Visibility must be public or internal',
      },
      default: 'public',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  },
)

activitySchema.index({ ticket: 1, visibility: 1, createdAt: 1, _id: 1 })

const Activity = mongoose.model('Activity', activitySchema)

export default Activity
