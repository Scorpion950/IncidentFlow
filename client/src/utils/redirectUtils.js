const DEFAULT_WORKSPACE_PATH = '/app'

export function isValidWorkspacePath(candidate) {
  if (typeof candidate !== 'string' || !candidate.startsWith('/')) {
    return false
  }

  if (candidate.startsWith('//') || candidate.includes('\\')) {
    return false
  }

  try {
    const parsed = new URL(candidate, window.location.origin)
    if (parsed.origin !== window.location.origin) {
      return false
    }

    const { pathname } = parsed
    return pathname === '/app' || pathname.startsWith('/app/')
  } catch {
    return false
  }
}

export function getSafeReturnPath(candidate) {
  if (!isValidWorkspacePath(candidate)) {
    return DEFAULT_WORKSPACE_PATH
  }

  const parsed = new URL(candidate, window.location.origin)
  return `${parsed.pathname}${parsed.search}${parsed.hash}`
}
