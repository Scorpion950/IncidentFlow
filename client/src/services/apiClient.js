const DEFAULT_API_URL = 'http://localhost:5000/api'

export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL?.trim() || DEFAULT_API_URL
  return configured.replace(/\/+$/, '')
}

export class ApiError extends Error {
  constructor(message, { status = 0, kind = 'server', data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.kind = kind
    this.data = data
  }
}

function classifyError(status, message) {
  const normalized = (message || '').toLowerCase()

  if (status === 401) {
    return 'unauthorized'
  }
  if (status === 403) {
    return normalized.includes('deactivated') ? 'inactive' : 'forbidden'
  }
  if (status === 409) {
    return 'duplicate'
  }
  if (status === 429) {
    return 'rate_limit'
  }
  if (status >= 400 && status < 500) {
    return 'validation'
  }
  return 'server'
}

function buildEndpointUrl(path) {
  const baseUrl = getApiBaseUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${normalizedPath}`
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, signal } = options
  const url = buildEndpointUrl(path)

  const requestHeaders = { ...headers }
  const fetchOptions = {
    method,
    credentials: 'include',
    headers: requestHeaders,
    signal,
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    fetchOptions.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, fetchOptions)
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      'Unable to reach the IncidentFlow server. Check that it is running and try again.',
      { status: 0, kind: 'network' },
    )
  }

  let payload = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const serverMessage = payload?.message
    const fallbackMessage =
      response.status >= 500
        ? 'An unexpected server error occurred. Please try again.'
        : 'Request could not be completed.'

    const message = serverMessage || fallbackMessage
    throw new ApiError(message, {
      status: response.status,
      kind: classifyError(response.status, message),
      data: payload,
    })
  }

  return payload
}
