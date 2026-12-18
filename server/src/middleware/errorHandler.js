export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body',
    })
  }

  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0]
    const message =
      duplicateField === 'email'
        ? 'An account with this email already exists'
        : 'Duplicate value provided'

    return res.status(409).json({
      success: false,
      message,
    })
  }

  if (err?.name === 'ValidationError') {
    const firstError = Object.values(err.errors || {})[0]
    return res.status(400).json({
      success: false,
      message: firstError?.message || 'Validation failed',
    })
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format',
    })
  }

  if (
    err?.name === 'JsonWebTokenError' ||
    err?.name === 'TokenExpiredError'
  ) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    })
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode < 600
      ? err.statusCode
      : 500

  const message =
    statusCode < 500 && err.message ? err.message : 'Internal server error'

  if (statusCode >= 500) {
    console.error('Unhandled server error:', err.message)
  }

  return res.status(statusCode).json({
    success: false,
    message,
  })
}
