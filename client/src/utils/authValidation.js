export const NAME_MIN_LENGTH = 2
export const NAME_MAX_LENGTH = 80
export const EMAIL_MAX_LENGTH = 254
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_UTF8_BYTES = 72

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const utf8Encoder = new TextEncoder()

export function getUtf8ByteLength(value) {
  return utf8Encoder.encode(value).length
}

export function validateNameField(name) {
  if (typeof name !== 'string') {
    return 'Name is required'
  }

  const trimmed = name.trim()
  if (trimmed.length < NAME_MIN_LENGTH || trimmed.length > NAME_MAX_LENGTH) {
    return `Name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`
  }

  return null
}

export function validateEmailField(email) {
  if (typeof email !== 'string') {
    return 'Email is required'
  }

  const normalized = email.trim().toLowerCase()
  if (
    !normalized ||
    normalized.length > EMAIL_MAX_LENGTH ||
    !EMAIL_REGEX.test(normalized)
  ) {
    return 'Please enter a valid email address'
  }

  return null
}

export function validateRegistrationPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return 'Password is required'
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`
  }

  if (getUtf8ByteLength(password) > PASSWORD_MAX_UTF8_BYTES) {
    return `Password must not exceed ${PASSWORD_MAX_UTF8_BYTES} UTF-8 bytes`
  }

  return null
}

export function validateLoginForm({ email, password }) {
  const errors = {}

  const emailError = validateEmailField(email)
  if (emailError) {
    errors.email = emailError
  }

  if (typeof password !== 'string' || password.length === 0) {
    errors.password = 'Password is required'
  }

  return errors
}

export function validateRegisterForm({ name, email, password }) {
  const errors = {}

  const nameError = validateNameField(name)
  if (nameError) {
    errors.name = nameError
  }

  const emailError = validateEmailField(email)
  if (emailError) {
    errors.email = emailError
  }

  const passwordError = validateRegistrationPassword(password)
  if (passwordError) {
    errors.password = passwordError
  }

  return errors
}
