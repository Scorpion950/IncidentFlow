import mongoose from 'mongoose'
import {
  COMMENT_VISIBILITIES,
  TICKET_FIELD_LIMITS,
} from '../utils/ticketConstants.js'

const commentSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: [true, 'Ticket reference is required'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author reference is required'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      minlength: [
        TICKET_FIELD_LIMITS.COMMENT_MIN,
        'Comment message cannot be empty',
      ],
      maxlength: [
        TICKET_FIELD_LIMITS.COMMENT_MAX,
        `Comment message must not exceed ${TICKET_FIELD_LIMITS.COMMENT_MAX} characters`,
      ],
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
    timestamps: true,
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

commentSchema.index({ ticket: 1, visibility: 1, createdAt: 1, _id: 1 })

const Comment = mongoose.model('Comment', commentSchema)

export default Comment
