const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export function getAllowedOrigin() {
  const clientUrl = process.env.CLIENT_URL?.trim()
  if (!clientUrl) {
    return null
  }

  try {
    return new URL(clientUrl).origin
  } catch {
    return null
  }
}

export function verifyRequestOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next()
  }

  const allowedOrigin = getAllowedOrigin()
  if (!allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden request origin',
    })
  }

  const originHeader = req.get('origin')
  if (originHeader !== undefined) {
    if (originHeader !== allowedOrigin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden request origin',
      })
    }
    return next()
  }

  const refererHeader = req.get('referer')
  if (refererHeader !== undefined) {
    try {
      const refererOrigin = new URL(refererHeader).origin
      if (refererOrigin !== allowedOrigin) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden request origin',
        })
      }
    } catch {
      return res.status(403).json({
        success: false,
        message: 'Forbidden request origin',
      })
    }
  }

  return next()
}
