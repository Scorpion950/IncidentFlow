import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import WorkspaceLayout from '../components/WorkspaceLayout'
import AdminDashboardView from '../components/dashboard/AdminDashboardView'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton'
import DeveloperDashboardView from '../components/dashboard/DeveloperDashboardView'
import UserDashboardView from '../components/dashboard/UserDashboardView'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'
import { fetchDashboardData } from '../services/dashboardService'

const FOCUS_REFRESH_THROTTLE_MS = 15000
const SLA_TICK_INTERVAL_MS = 30000

function DashboardContent({ user, handleSessionInvalidated }) {
  const [dashboard, setDashboard] = useState(null)
  const [rangeDays, setRangeDays] = useState(7)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [rangeLoading, setRangeLoading] = useState(false)
  const [errorInfo, setErrorInfo] = useState(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const requestIdRef = useRef(0)
  const abortControllerRef = useRef(null)
  const rangeDaysRef = useRef(7)
  const hasDashboardRef = useRef(false)
  const lastFetchedMsRef = useRef(0)

  const loadDashboard = useCallback(
    async ({ range, isManual = false, isRangeSwitch = false } = {}) => {
      const targetRange = range === 30 ? 30 : 7

      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller
      const requestId = ++requestIdRef.current

      if (isRangeSwitch) {
        setRangeLoading(true)
      } else if (isManual || hasDashboardRef.current) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      try {
        const result = await fetchDashboardData({
          range: targetRange,
          signal: controller.signal,
        })

        if (requestId !== requestIdRef.current) {
          return
        }

        hasDashboardRef.current = true
        lastFetchedMsRef.current = Date.now()
        setDashboard(result)
        setErrorInfo(null)
        setLastUpdatedAt(new Date().toISOString())
        setNowMs(Date.now())
      } catch (error) {
        if (error?.name === 'AbortError' || requestId !== requestIdRef.current) {
          return
        }

        if (
          error instanceof ApiError &&
          (error.kind === 'unauthorized' || error.kind === 'inactive')
        ) {
          hasDashboardRef.current = false
          setDashboard(null)
          handleSessionInvalidated(error)
          return
        }

        setErrorInfo({
          kind: error instanceof ApiError ? error.kind : 'server',
          message:
            error?.message ||
            'Unable to load dashboard statistics. Please try again.',
        })
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false)
          setRefreshing(false)
          setRangeLoading(false)
        }
      }
    },
    [handleSessionInvalidated]
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard({ range: rangeDaysRef.current })
    }, 0)

    return () => {
      window.clearTimeout(timer)
      abortControllerRef.current?.abort()
    }
  }, [loadDashboard])

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, SLA_TICK_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    const maybeRefreshOnReturn = () => {
      if (document.visibilityState === 'hidden') {
        return
      }
      if (!hasDashboardRef.current) {
        return
      }
      if (Date.now() - lastFetchedMsRef.current < FOCUS_REFRESH_THROTTLE_MS) {
        return
      }
      void loadDashboard({ range: rangeDaysRef.current, isManual: true })
    }

    window.addEventListener('focus', maybeRefreshOnReturn)
    document.addEventListener('visibilitychange', maybeRefreshOnReturn)

    return () => {
      window.removeEventListener('focus', maybeRefreshOnReturn)
      document.removeEventListener('visibilitychange', maybeRefreshOnReturn)
    }
  }, [loadDashboard])

  const handleRefresh = () => {
    void loadDashboard({ range: rangeDays, isManual: true })
  }

  const handleChangeRange = (nextRange) => {
    const normalized = nextRange === 30 ? 30 : 7
    if (normalized === rangeDays && !errorInfo) {
      return
    }
    rangeDaysRef.current = normalized
    setRangeDays(normalized)
    void loadDashboard({ range: normalized, isRangeSwitch: true })
  }

  const renderRoleDashboard = () => {
    const role = dashboard?.role || user?.role
    if (role === 'admin') {
      return (
        <AdminDashboardView
          dashboard={dashboard}
          rangeDays={rangeDays}
          rangeLoading={rangeLoading}
          onChangeRange={handleChangeRange}
          nowMs={nowMs}
        />
      )
    }
    if (role === 'developer') {
      return (
        <DeveloperDashboardView
          dashboard={dashboard}
          rangeDays={rangeDays}
          rangeLoading={rangeLoading}
          onChangeRange={handleChangeRange}
          nowMs={nowMs}
        />
      )
    }
    return (
      <UserDashboardView
        dashboard={dashboard}
        rangeDays={rangeDays}
        rangeLoading={rangeLoading}
        onChangeRange={handleChangeRange}
        nowMs={nowMs}
      />
    )
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        user={user}
        lastUpdatedAt={lastUpdatedAt}
        refreshing={refreshing || loading}
        onRefresh={handleRefresh}
      />

      {errorInfo && dashboard ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#9E1C35]/35 bg-[#FFF5F6] px-4 py-3 text-[13px] text-[#7D1429]"
        >
          <span className="font-medium">{errorInfo.message}</span>
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-md border border-[#9E1C35]/35 bg-white px-3 py-1.5 text-[12px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading && !dashboard ? (
        <DashboardSkeleton />
      ) : errorInfo && !dashboard ? (
        <section
          role="alert"
          className="rounded-xl border border-[#9E1C35]/35 bg-[var(--color-header)] px-6 py-10 text-center shadow-xs"
        >
          <h3 className="text-[22px] font-medium text-[var(--color-plum)]">
            Could not load dashboard metrics
          </h3>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-[var(--color-plum-soft)]">
            {errorInfo.message}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
            >
              Retry
            </button>
            <Link
              to="/app/tickets"
              className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-5 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
            >
              Go to tickets
            </Link>
          </div>
        </section>
      ) : (
        renderRoleDashboard()
      )}
    </div>
  )
}

export default function AppWorkspacePage() {
  const { user, handleSessionInvalidated } = useAuth()

  return (
    <WorkspaceLayout title="Dashboard">
      <DashboardContent
        key={`${user?.id || 'anon'}:${user?.role || 'none'}`}
        user={user}
        handleSessionInvalidated={handleSessionInvalidated}
      />
    </WorkspaceLayout>
  )
}
