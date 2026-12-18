import User from '../models/User.js'
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js'

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME]
    if (!token || typeof token !== 'string') {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    let decoded
    try {
      decoded = verifyAuthToken(token)
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token',
      })
    }

    if (!decoded?.sub) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token',
      })
    }

    const user = await User.findById(decoded.sub)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated',
      })
    }

    const dbTokenVersion = user.tokenVersion ?? 0
    if (
      typeof decoded.tokenVersion !== 'number' ||
      decoded.tokenVersion !== dbTokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication token',
      })
    }

    req.user = user
    return next()
  } catch (error) {
    return next(error)
  }
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied',
      })
    }

    return next()
  }
}
