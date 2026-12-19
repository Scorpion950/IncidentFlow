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

export function getAllowedOrigins() {
  const clientUrl = process.env.CLIENT_URL?.trim()
  if (!clientUrl) {
    return new Set()
  }

  try {
    const parsed = new URL(clientUrl)
    const allowed = new Set([parsed.origin])

    const isDevelopment =
      (process.env.NODE_ENV?.trim() || 'development') === 'development'

    if (isDevelopment) {
      if (parsed.hostname === 'localhost') {
        const ipv4 = new URL(parsed.origin)
        ipv4.hostname = '127.0.0.1'
        allowed.add(ipv4.origin)
      } else if (parsed.hostname === '127.0.0.1') {
        const localhostUrl = new URL(parsed.origin)
        localhostUrl.hostname = 'localhost'
        allowed.add(localhostUrl.origin)
      }
    }

    return allowed
  } catch {
    return new Set()
  }
}

export function isOriginAllowed(origin) {
  if (!origin || typeof origin !== 'string') {
    return false
  }
  return getAllowedOrigins().has(origin)
}

export function verifyRequestOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next()
  }

  const allowedOrigins = getAllowedOrigins()
  if (allowedOrigins.size === 0) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden request origin',
    })
  }

  const originHeader = req.get('origin')
  if (originHeader !== undefined) {
    if (!allowedOrigins.has(originHeader)) {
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
      if (!allowedOrigins.has(refererOrigin)) {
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
