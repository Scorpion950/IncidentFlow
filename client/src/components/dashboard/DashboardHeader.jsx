import { Link } from 'react-router-dom'
import { formatLocalDateTime } from '../../utils/dateUtils'
import { getDashboardRoleContext } from '../../utils/dashboardFormatUtils'

export default function DashboardHeader({
  user,
  lastUpdatedAt,
  refreshing,
  onRefresh,
}) {
  const roleContext = getDashboardRoleContext(user)

  return (
    <section
      aria-label="Dashboard overview controls"
      className="flex flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="min-w-0">
        <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
          OPERATIONAL OVERVIEW
        </p>
        <h2 className="mt-1 text-[22px] font-medium leading-snug text-[var(--color-plum)] sm:text-[26px]">
          Good day, {user?.name || 'Member'}
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-plum-soft)] sm:text-[14px]">
          {roleContext}
        </p>
        {lastUpdatedAt ? (
          <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
            Last updated:{' '}
            <time dateTime={lastUpdatedAt}>
              {formatLocalDateTime(lastUpdatedAt)}
            </time>
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-4 text-[13px] font-semibold text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>

        <Link
          to="/app/tickets/new"
          state={{ backTo: '/app' }}
          className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
        >
          Report incident
        </Link>
      </div>
    </section>
  )
}
