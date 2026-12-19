import mongoose from 'mongoose'

export const USER_ROLES = Object.freeze(['user', 'developer', 'admin'])

export const DEVELOPER_SPECIALIZATIONS = Object.freeze([
  'Frontend',
  'Backend',
  'Database',
  'DevOps',
  'Payment Integration',
  'Full Stack',
])

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must not exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Invalid user role',
      },
      default: 'user',
      required: true,
    },
    specialization: {
      type: String,
      default: null,
      validate: {
        validator(value) {
          if (this.role === 'developer') {
            return (
              typeof value === 'string' &&
              DEVELOPER_SPECIALIZATIONS.includes(value)
            )
          }
          return value === null || value === undefined
        },
        message:
          'Specialization is required for developers and must be one of the supported values',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id
        delete ret._id
        delete ret.__v
        delete ret.passwordHash
        delete ret.tokenVersion
        return ret
      },
    },
  },
)

userSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    specialization: this.specialization,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

userSchema.index({ role: 1, isActive: 1 })

const User = mongoose.model('User', userSchema)

export default User
