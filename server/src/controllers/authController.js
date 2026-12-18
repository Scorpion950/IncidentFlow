import User from '../models/User.js'
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearCookieOptions,
  signAuthToken,
} from '../utils/jwt.js'
import { comparePassword, hashPassword } from '../utils/password.js'
import {
  BCRYPT_MAX_PASSWORD_BYTES,
  validateLoginInput,
  validateProfileUpdateInput,
  validateRegistrationInput,
} from '../utils/validation.js'

export async function register(req, res, next) {
  try {
    const { data, error } = validateRegistrationInput(req.body)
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

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: 'user',
      specialization: null,
      isActive: true,
    })

    const token = signAuthToken(user)
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      user: user.toSafeObject(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function login(req, res, next) {
  try {
    const { data, error } = validateLoginInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    if (Buffer.byteLength(data.password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    const user = await User.findOne({ email: data.email }).select('+passwordHash')
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    const isPasswordValid = await comparePassword(
      data.password,
      user.passwordHash,
    )
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated',
      })
    }

    const token = signAuthToken(user)
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      user: user.toSafeObject(),
    })
  } catch (err) {
    return next(err)
  }
}

export function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  })
}

export async function updateCurrentUser(req, res, next) {
  try {
    const { data, error } = validateProfileUpdateInput(req.body)
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      })
    }

    req.user.name = data.name
    await req.user.save()

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
    })
  } catch (err) {
    return next(err)
  }
}

export function logout(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions())

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  })
}
