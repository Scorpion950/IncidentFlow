import { Link } from 'react-router-dom'
import {
  buildFilteredTicketsLink,
  formatAverageResolution,
  formatCompliancePercent,
} from '../../utils/dashboardFormatUtils'
import AttentionRequiredSection from './AttentionRequiredSection'
import {
  IncidentTrendsChart,
  PriorityDistributionBars,
  StatusDonutChart,
} from './DashboardCharts'
import RecentIncidentsSection from './RecentIncidentsSection'
import SummaryMetricCard from './SummaryMetricCard'

export default function UserDashboardView({
  dashboard,
  rangeDays,
  rangeLoading,
  onChangeRange,
  nowMs,
}) {
  const summary = dashboard?.summary || {}
  const sla = dashboard?.sla || {}
  const distributions = dashboard?.distributions || {}

  const totalReported = Number(summary.totalReported) || 0
  const activeCount =
    (Number(summary.open) || 0) +
    (Number(summary.inProgress) || 0) +
    (Number(summary.reopened) || 0)

  if (totalReported === 0) {
    return (
      <section className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-header)] px-6 py-12 text-center shadow-xs">
        <h3 className="text-[24px] font-medium text-[var(--color-plum)]">
          No incidents reported yet
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-[14px] leading-relaxed text-[var(--color-plum-soft)]">
          Submit your first incident report to track investigation progress,
          target SLA timelines, and public resolution updates here.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/app/tickets/new"
            state={{ backTo: '/app' }}
            className="inline-flex h-10 items-center justify-center rounded-md bg-[var(--color-emerald)] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[var(--color-emerald-hover)]"
          >
            Report incident
          </Link>
          <Link
            to="/app/tickets"
            className="inline-flex h-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white px-5 text-[13px] font-medium text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/40"
          >
            Browse tickets
          </Link>
        </div>
      </section>
    )
  }

  return (
    <div className="space-y-6">
      {/* 4 primary user metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryMetricCard
          label="Total reported"
          value={totalReported}
          detail="All incidents submitted by you"
          to={buildFilteredTicketsLink()}
        />
        <SummaryMetricCard
          label="Active incidents"
          value={activeCount}
          detail="Open, In Progress, and Reopened"
          to={buildFilteredTicketsLink({ activeOnly: true })}
          tone="emerald"
        />
        <SummaryMetricCard
          label="Resolved incidents"
          value={Number(summary.resolved) || 0}
          detail="Awaiting final verification or close"
          to={buildFilteredTicketsLink({ status: 'Resolved' })}
        />
        <SummaryMetricCard
          label="Closed incidents"
          value={Number(summary.closed) || 0}
          detail="Completed and locked reports"
          to={buildFilteredTicketsLink({ status: 'Closed' })}
        />
      </div>

      {/* Secondary operational metrics */}
      <section
        aria-label="Secondary summary metrics"
        className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/75 p-4 sm:grid-cols-3 lg:grid-cols-5"
      >
        <Link
          to={buildFilteredTicketsLink({ status: 'Reopened' })}
          className="rounded-lg p-2 transition-colors hover:bg-white"
        >
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Reopened
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
            {Number(summary.reopened) || 0}
          </span>
        </Link>

        <Link
          to={buildFilteredTicketsLink({
            activeOnly: true,
            priority: 'Critical',
          })}
          className="rounded-lg p-2 transition-colors hover:bg-white"
        >
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Active Critical
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[#7D1429]">
            {Number(summary.activeCritical) || 0}
          </span>
        </Link>

        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Avg resolution time
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
            {formatAverageResolution(summary.averageResolutionSeconds)}
          </span>
        </div>

        <Link
          to={buildFilteredTicketsLink({ slaState: 'At Risk' })}
          className="rounded-lg p-2 transition-colors hover:bg-white"
        >
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            At Risk SLA
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[#7A4300]">
            {Number(sla.atRisk) || 0}
          </span>
        </Link>

        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            SLA compliance
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-emerald)]">
            {formatCompliancePercent(sla.compliancePercentage)}
          </span>
        </div>
      </section>

      {/* Trends & Status chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <IncidentTrendsChart
            trends={dashboard?.trends}
            rangeDays={rangeDays}
            onChangeRange={onChangeRange}
            rangeLoading={rangeLoading}
            subtitle={`Reported and resolved counts across your tickets (last ${rangeDays} UTC days).`}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <StatusDonutChart
            title="Status distribution"
            byStatus={distributions.byStatus}
          />
        </div>
      </div>

      {/* Attention queue, priority breakdown & recent reports */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <PriorityDistributionBars
            title="Priority distribution"
            subtitle="Severity across incidents you reported."
            byPriority={distributions.byPriority}
          />
        </div>
        <div className="min-w-0 lg:col-span-7">
          <AttentionRequiredSection
            tickets={sla.attentionRequired}
            nowMs={nowMs}
            userRole="user"
            viewAllTo={buildFilteredTicketsLink({ activeOnly: true })}
          />
        </div>
      </div>

      <RecentIncidentsSection
        title="Recent reports"
        subtitle="Up to five newest incidents submitted by your account."
        tickets={dashboard?.recentIncidents}
        viewAllTo={buildFilteredTicketsLink()}
        viewAllLabel="View all reported"
        emptyMessage="No reported incidents found."
      />
    </div>
  )
}
