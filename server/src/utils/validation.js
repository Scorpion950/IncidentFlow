import mongoose from 'mongoose'
import { DEVELOPER_SPECIALIZATIONS, USER_ROLES } from '../models/User.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/
const ALLOWED_REGISTRATION_FIELDS = new Set(['name', 'email', 'password'])
const ALLOWED_DEVELOPER_CREATION_FIELDS = new Set([
  'name',
  'email',
  'password',
  'specialization',
])
const ALLOWED_ADMIN_UPDATE_FIELDS = new Set(['specialization', 'isActive'])
const ALLOWED_PROFILE_UPDATE_FIELDS = new Set(['name'])

export const BCRYPT_MAX_PASSWORD_BYTES = 72
export const MIN_PASSWORD_LENGTH = 8
export const MAX_PAGE_SIZE = 50

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isValidObjectId(id) {
  return (
    typeof id === 'string' &&
    OBJECT_ID_REGEX.test(id) &&
    mongoose.isValidObjectId(id)
  )
}

export function validateName(name) {
  if (typeof name !== 'string') {
    return { error: 'Name must be a string' }
  }

  const trimmedName = name.trim()
  if (trimmedName.length < 2 || trimmedName.length > 80) {
    return { error: 'Name must be between 2 and 80 characters' }
  }

  return { data: trimmedName }
}

export function validateEmail(email) {
  if (typeof email !== 'string') {
    return { error: 'Email must be a string' }
  }

  const normalizedEmail = email.trim().toLowerCase()
  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !EMAIL_REGEX.test(normalizedEmail)
  ) {
    return { error: 'Please provide a valid email address' }
  }

  return { data: normalizedEmail }
}

export function validatePassword(password) {
  if (typeof password !== 'string') {
    return { error: 'Password must be a string' }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: 'Password must be at least 8 characters long' }
  }

  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
    return { error: 'Password must not exceed 72 bytes' }
  }

  return { data: password }
}

export function validateSpecialization(specialization) {
  if (
    typeof specialization !== 'string' ||
    !DEVELOPER_SPECIALIZATIONS.includes(specialization)
  ) {
    return {
      error: `Specialization must be one of: ${DEVELOPER_SPECIALIZATIONS.join(', ')}`,
    }
  }

  return { data: specialization }
}

export function validateRegistrationInput(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const unexpectedField = Object.keys(body).find(
    (field) => !ALLOWED_REGISTRATION_FIELDS.has(field),
  )
  if (unexpectedField) {
    return {
      error: `Field "${unexpectedField}" cannot be supplied during registration`,
    }
  }

  const nameResult = validateName(body.name)
  if (nameResult.error) return { error: nameResult.error }

  const emailResult = validateEmail(body.email)
  if (emailResult.error) return { error: emailResult.error }

  const passwordResult = validatePassword(body.password)
  if (passwordResult.error) return { error: passwordResult.error }

  return {
    data: {
      name: nameResult.data,
      email: emailResult.data,
      password: passwordResult.data,
    },
  }
}

export function validateLoginInput(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const emailResult = validateEmail(body.email)
  if (emailResult.error) return { error: emailResult.error }

  if (typeof body.password !== 'string' || !body.password) {
    return { error: 'Password is required' }
  }

  return {
    data: {
      email: emailResult.data,
      password: body.password,
    },
  }
}

export function validateProfileUpdateInput(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const keys = Object.keys(body)
  if (keys.length === 0) {
    return { error: 'Name is required' }
  }

  const disallowedField = keys.find(
    (key) => !ALLOWED_PROFILE_UPDATE_FIELDS.has(key),
  )
  if (disallowedField) {
    return { error: `Field "${disallowedField}" cannot be modified` }
  }

  const nameResult = validateName(body.name)
  if (nameResult.error) return { error: nameResult.error }

  return {
    data: {
      name: nameResult.data,
    },
  }
}

export function validateDeveloperCreationInput(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const disallowedField = Object.keys(body).find(
    (key) => !ALLOWED_DEVELOPER_CREATION_FIELDS.has(key),
  )
  if (disallowedField) {
    return { error: `Field "${disallowedField}" is not allowed` }
  }

  const nameResult = validateName(body.name)
  if (nameResult.error) return { error: nameResult.error }

  const emailResult = validateEmail(body.email)
  if (emailResult.error) return { error: emailResult.error }

  const passwordResult = validatePassword(body.password)
  if (passwordResult.error) return { error: passwordResult.error }

  const specializationResult = validateSpecialization(body.specialization)
  if (specializationResult.error) {
    return { error: specializationResult.error }
  }

  return {
    data: {
      name: nameResult.data,
      email: emailResult.data,
      password: passwordResult.data,
      specialization: specializationResult.data,
    },
  }
}

export function validateAdminUserUpdateInput(body) {
  if (!isPlainObject(body)) {
    return { error: 'Request body must be a JSON object' }
  }

  const keys = Object.keys(body)
  if (keys.length === 0) {
    return { error: 'At least one updatable field is required' }
  }

  const disallowedField = keys.find(
    (key) => !ALLOWED_ADMIN_UPDATE_FIELDS.has(key),
  )
  if (disallowedField) {
    return { error: `Field "${disallowedField}" cannot be modified` }
  }

  const data = {}

  if (Object.hasOwn(body, 'specialization')) {
    const specializationResult = validateSpecialization(body.specialization)
    if (specializationResult.error) {
      return { error: specializationResult.error }
    }
    data.specialization = specializationResult.data
  }

  if (Object.hasOwn(body, 'isActive')) {
    if (typeof body.isActive !== 'boolean') {
      return { error: 'isActive must be a boolean' }
    }
    data.isActive = body.isActive
  }

  return { data }
}

export function validateUserListQuery(query) {
  const { search, role, specialization, isActive, page, limit } = query
  const filter = {}

  if (search !== undefined) {
    if (typeof search !== 'string') {
      return { error: 'Invalid search query' }
    }
    const trimmedSearch = search.trim()
    if (trimmedSearch) {
      const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$or = [{ name: regex }, { email: regex }]
    }
  }

  if (role !== undefined && role !== '') {
    if (typeof role !== 'string' || !USER_ROLES.includes(role)) {
      return { error: `Role must be one of: ${USER_ROLES.join(', ')}` }
    }
    filter.role = role
  }

  if (specialization !== undefined && specialization !== '') {
    const specializationResult = validateSpecialization(specialization)
    if (specializationResult.error) {
      return { error: specializationResult.error }
    }
    filter.specialization = specializationResult.data
  }

  if (isActive !== undefined && isActive !== '') {
    if (isActive !== 'true' && isActive !== 'false') {
      return { error: 'isActive filter must be true or false' }
    }
    filter.isActive = isActive === 'true'
  }

  let parsedPage = 1
  if (page !== undefined && page !== '') {
    if (typeof page !== 'string' || !/^\d+$/.test(page)) {
      return { error: 'Page must be a positive integer' }
    }
    parsedPage = Number.parseInt(page, 10)
    if (parsedPage < 1) {
      return { error: 'Page must be at least 1' }
    }
  }

  let parsedLimit = 10
  if (limit !== undefined && limit !== '') {
    if (typeof limit !== 'string' || !/^\d+$/.test(limit)) {
      return { error: 'Limit must be a positive integer' }
    }
    parsedLimit = Number.parseInt(limit, 10)
    if (parsedLimit < 1) {
      return { error: 'Limit must be at least 1' }
    }
    if (parsedLimit > MAX_PAGE_SIZE) {
      parsedLimit = MAX_PAGE_SIZE
    }
  }

  return {
    data: {
      filter,
      page: parsedPage,
      limit: parsedLimit,
    },
  }
}
