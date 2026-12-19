import jwt from 'jsonwebtoken'
import { parseDurationToMs } from '../config/env.js'

export const AUTH_COOKIE_NAME = 'incidentflow_token'

function getJwtConfig() {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }

  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '1d'
  const maxAge = parseDurationToMs(expiresIn) ?? 24 * 60 * 60 * 1000

  // jsonwebtoken treats numeric strings as milliseconds. Use seconds explicitly.
  return { secret, expiresIn: maxAge / 1000, maxAge }
}

export function signAuthToken(user) {
  const { secret, expiresIn } = getJwtConfig()

  return jwt.sign(
    {
      sub: String(user._id),
      tokenVersion: user.tokenVersion ?? 0,
    },
    secret,
    { expiresIn },
  )
}

export function verifyAuthToken(token) {
  const { secret } = getJwtConfig()
  return jwt.verify(token, secret)
}

export function getAuthCookieOptions() {
  const { maxAge } = getJwtConfig()
  const isProduction = process.env.NODE_ENV?.trim() === 'production'

  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge,
    path: '/',
  }
}

export function getClearCookieOptions() {
  const isProduction = process.env.NODE_ENV?.trim() === 'production'

  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    path: '/',
  }
}
