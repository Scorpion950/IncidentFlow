import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, apiRequest } from '../services/apiClient'
import { updateCurrentProfile } from '../services/userService'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('loading')
  const [bootstrapError, setBootstrapError] = useState(null)
  const [sessionNotice, setSessionNotice] = useState(null)

  const authEpochRef = useRef(0)
  const hadSessionRef = useRef(false)

  const applySessionResult = useCallback(async (epoch) => {
    try {
      const data = await apiRequest('/auth/me')
      if (epoch !== authEpochRef.current) return

      if (data?.user) {
        hadSessionRef.current = true
        setUser(data.user)
        setStatus('authenticated')
        setSessionNotice(null)
      } else {
        hadSessionRef.current = false
        setUser(null)
        setStatus('unauthenticated')
      }
    } catch (error) {
      if (epoch !== authEpochRef.current) return

      if (error instanceof ApiError) {
        if (error.kind === 'unauthorized') {
          const expired = hadSessionRef.current
          hadSessionRef.current = false
          setUser(null)
          setStatus('unauthenticated')
          if (expired) {
            setSessionNotice('Your session has expired. Please sign in again.')
          }
          return
        }

        if (error.kind === 'inactive') {
          hadSessionRef.current = false
          setUser(null)
          setStatus('unauthenticated')
          setSessionNotice(
            'Your account has been deactivated. Contact an administrator.',
          )
          return
        }
      }

      setBootstrapError(
        error?.message ||
          'Unable to verify your session with the server right now.',
      )
      setStatus('error')
    }
  }, [])

  const restoreSession = useCallback(async () => {
    const epoch = ++authEpochRef.current
    setStatus('loading')
    setBootstrapError(null)
    await applySessionResult(epoch)
  }, [applySessionResult])

  useEffect(() => {
    const epoch = ++authEpochRef.current
    applySessionResult(epoch)
  }, [applySessionResult])

  const establishSessionFromAuthResponse = useCallback(async (data, epoch) => {
    if (data?.user) {
      if (epoch !== authEpochRef.current) return null
      hadSessionRef.current = true
      setUser(data.user)
      setStatus('authenticated')
      setBootstrapError(null)
      setSessionNotice(null)
      return data.user
    }

    const meData = await apiRequest('/auth/me')
    if (epoch !== authEpochRef.current) return null

    if (!meData?.user) {
      throw new ApiError('Failed to load authenticated profile.', {
        status: 500,
        kind: 'server',
      })
    }

    hadSessionRef.current = true
    setUser(meData.user)
    setStatus('authenticated')
    setBootstrapError(null)
    setSessionNotice(null)
    return meData.user
  }, [])

  const login = useCallback(
    async ({ email, password }) => {
      const epoch = ++authEpochRef.current
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), password },
      })
      return establishSessionFromAuthResponse(data, epoch)
    },
    [establishSessionFromAuthResponse],
  )

  const register = useCallback(
    async ({ name, email, password }) => {
      const epoch = ++authEpochRef.current
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        },
      })
      return establishSessionFromAuthResponse(data, epoch)
    },
    [establishSessionFromAuthResponse],
  )

  const logout = useCallback(async () => {
    const data = await apiRequest('/auth/logout', { method: 'POST' })
    authEpochRef.current += 1
    hadSessionRef.current = false
    setUser(null)
    setStatus('unauthenticated')
    setBootstrapError(null)
    setSessionNotice(null)
    return data
  }, [])

  const handleSessionInvalidated = useCallback((notice) => {
    authEpochRef.current += 1
    hadSessionRef.current = false
    setUser(null)
    setStatus('unauthenticated')
    setSessionNotice(
      notice || 'Your session has expired. Please sign in again.',
    )
  }, [])

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null)
  }, [])

  const updateProfileName = useCallback(async (nextName) => {
    const epoch = authEpochRef.current
    const data = await updateCurrentProfile({ name: nextName })
    if (epoch !== authEpochRef.current) return null

    if (data?.user) {
      setUser(data.user)
      return data.user
    }
    return null
  }, [])

  const value = {
    user,
    status,
    bootstrapError,
    sessionNotice,
    isAuthenticated: status === 'authenticated' && Boolean(user),
    login,
    register,
    logout,
    restoreSession,
    handleSessionInvalidated,
    clearSessionNotice,
    updateProfileName,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
