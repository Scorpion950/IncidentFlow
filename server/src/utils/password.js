import bcrypt from 'bcrypt'

export const BCRYPT_SALT_ROUNDS = 12

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
}

export async function comparePassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash)
}
