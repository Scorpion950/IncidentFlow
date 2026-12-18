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

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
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
