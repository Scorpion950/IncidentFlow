import path from 'node:path'
import dotenv from 'dotenv'

dotenv.config({
  path: path.resolve(import.meta.dirname, '../../.env'),
})

const REQUIRED_ENV_VARS = ['MONGODB_URI', 'CLIENT_URL', 'JWT_SECRET']

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
}

export function parseDurationToMs(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const trimmed = value.trim()

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10)
    return seconds > 0 ? seconds * 1000 : null
  }

  const match = trimmed.match(/^(\d+)([smhd])$/i)
  if (!match) {
    return null
  }

  const amount = Number.parseInt(match[1], 10)
  const unit = match[2].toLowerCase()
  return amount > 0 ? amount * DURATION_UNITS_MS[unit] : null
}

export function validateEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key] || !process.env[key].trim(),
  )

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`,
    )
  }

  const mongoUri = process.env.MONGODB_URI.trim()
  if (mongoUri.includes('<db_password>') || mongoUri.includes('<password>')) {
    throw new Error(
      'MONGODB_URI in server/.env still contains the placeholder <db_password>. Replace it with your actual MongoDB Atlas database user password.',
    )
  }

  const jwtSecret = process.env.JWT_SECRET.trim()
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long')
  }

  const jwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim() || '1d'
  const jwtExpiresInMs = parseDurationToMs(jwtExpiresIn)
  if (!jwtExpiresInMs) {
    throw new Error(
      'Invalid JWT_EXPIRES_IN environment variable (expected e.g. 1d, 24h, 60m)',
    )
  }

  const clientUrl = process.env.CLIENT_URL.trim()
  try {
    new URL(clientUrl)
  } catch {
    throw new Error('Invalid CLIENT_URL environment variable')
  }

  const rawPort = process.env.PORT ?? '5000'
  const port = Number.parseInt(rawPort, 10)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid PORT environment variable')
  }

  return {
    port,
    mongoUri,
    clientUrl,
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    jwtSecret,
    jwtExpiresIn,
    jwtExpiresInMs,
  }
}
