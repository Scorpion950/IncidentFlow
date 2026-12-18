import mongoose from 'mongoose'

let listenersRegistered = false

export async function connectDatabase(mongoUri) {
  if (!listenersRegistered) {
    mongoose.connection.on('error', (error) => {
      console.error(`MongoDB connection error: ${error.message}`)
    })

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected')
    })

    listenersRegistered = true
  }

  await mongoose.connect(mongoUri)
  console.log(`MongoDB connected: ${mongoose.connection.host}`)
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export function getDatabaseStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
}

export async function runInTransaction(work) {
  const session = await mongoose.startSession()
  try {
    let result
    await session.withTransaction(async () => {
      result = await work(session)
    })
    return result
  } finally {
    await session.endSession()
  }
}
