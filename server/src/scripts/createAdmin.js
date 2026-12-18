import readline from 'node:readline/promises'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { validateEnv } from '../config/env.js'
import User from '../models/User.js'
import { hashPassword } from '../utils/password.js'
import {
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation.js'

async function promptText(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  try {
    return await rl.question(question)
  } finally {
    rl.close()
  }
}

function promptHidden(question) {
  if (!process.stdin.isTTY) {
    return promptText(question)
  }

  return new Promise((resolve, reject) => {
    const stdin = process.stdin
    const stdout = process.stdout
    const chars = []

    stdout.write(question)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')

    const cleanup = () => {
      stdin.removeListener('data', onData)
      if (stdin.isTTY) {
        stdin.setRawMode(false)
      }
      stdin.pause()
    }

    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\u0003') {
          cleanup()
          stdout.write('\n')
          reject(new Error('Operation cancelled'))
          return
        }

        if (ch === '\r' || ch === '\n') {
          cleanup()
          stdout.write('\n')
          resolve(chars.join(''))
          return
        }

        if (ch === '\u0008' || ch === '\u007f') {
          if (chars.length > 0) {
            chars.pop()
            stdout.write('\b \b')
          }
          continue
        }

        if (ch >= ' ') {
          chars.push(ch)
          stdout.write('*')
        }
      }
    }

    stdin.on('data', onData)
  })
}

async function createInitialAdmin() {
  let exitCode = 0

  try {
    const env = validateEnv()
    await connectDatabase(env.mongoUri)

    const existingAdmin = await User.exists({ role: 'admin' })
    if (existingAdmin) {
      console.error('An administrator account already exists. Aborting.')
      exitCode = 1
      return
    }

    const rawName = await promptText('Administrator name: ')
    const nameResult = validateName(rawName)
    if (nameResult.error) {
      console.error(`Validation error: ${nameResult.error}`)
      exitCode = 1
      return
    }

    const rawEmail = await promptText('Administrator email: ')
    const emailResult = validateEmail(rawEmail)
    if (emailResult.error) {
      console.error(`Validation error: ${emailResult.error}`)
      exitCode = 1
      return
    }

    const existingEmail = await User.exists({ email: emailResult.data })
    if (existingEmail) {
      console.error('An account with this email already exists.')
      exitCode = 1
      return
    }

    const rawPassword = await promptHidden('Administrator password: ')
    const passwordResult = validatePassword(rawPassword)
    if (passwordResult.error) {
      console.error(`Validation error: ${passwordResult.error}`)
      exitCode = 1
      return
    }

    const adminStillMissing = !(await User.exists({ role: 'admin' }))
    if (!adminStillMissing) {
      console.error('An administrator account already exists. Aborting.')
      exitCode = 1
      return
    }

    const passwordHash = await hashPassword(passwordResult.data)

    const admin = await User.create({
      name: nameResult.data,
      email: emailResult.data,
      passwordHash,
      role: 'admin',
      specialization: null,
      isActive: true,
    })

    console.log(`Initial administrator created successfully: ${admin.email}`)
  } catch (error) {
    console.error(`Failed to create initial administrator: ${error.message}`)
    exitCode = 1
  } finally {
    await disconnectDatabase()
    process.exit(exitCode)
  }
}

createInitialAdmin()
