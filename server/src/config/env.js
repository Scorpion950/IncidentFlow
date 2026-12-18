import path from 'node:path'
import dotenv from 'dotenv'

dotenv.config({
  path: path.resolve(import.meta.dirname, '../../.env'),
})

const REQUIRED_ENV_VARS = ['MONGODB_URI', 'CLIENT_URL']

export function validateEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key] || !process.env[key].trim(),
  )

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}`,
    )
  }

  const rawPort = process.env.PORT ?? '5000'
  const port = Number.parseInt(rawPort, 10)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid PORT environment variable')
  }

  return {
    port,
    mongoUri: process.env.MONGODB_URI.trim(),
    clientUrl: process.env.CLIENT_URL.trim(),
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
  }
}
