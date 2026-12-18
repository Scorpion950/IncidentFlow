import { validateEnv } from './config/env.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import app from './app.js'

async function startServer() {
  try {
    const env = validateEnv()

    await connectDatabase(env.mongoUri)

    const server = app.listen(env.port, () => {
      console.log(`IncidentFlow API running on port ${env.port} (${env.nodeEnv})`)
    })

    const shutdown = async (signal) => {
      console.log(`Received ${signal}, shutting down gracefully`)
      server.close(async () => {
        await disconnectDatabase()
        process.exit(0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`)
    process.exit(1)
  }
}

startServer()
