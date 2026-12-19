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

export default function DeveloperDashboardView({
  dashboard,
  rangeDays,
  rangeLoading,
  onChangeRange,
  nowMs,
}) {
  const summary = dashboard?.summary || {}
  const reportedSummary = dashboard?.personallyReportedSummary || {}
  const sla = dashboard?.sla || {}
  const distributions = dashboard?.distributions || {}

  return (
    <div className="space-y-6">
      {/* 4 primary developer assigned workload cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryMetricCard
          label="Active assignments"
          value={Number(summary.activeAssigned) || 0}
          detail={`${Number(summary.totalAssigned) || 0} total assigned all time`}
          to={buildFilteredTicketsLink({ view: 'assigned', activeOnly: true })}
          tone="emerald"
        />
        <SummaryMetricCard
          label="In Progress"
          value={Number(summary.underInvestigation) || 0}
          detail="Currently under active investigation"
          to={buildFilteredTicketsLink({
            view: 'assigned',
            status: 'In Progress',
          })}
        />
        <SummaryMetricCard
          label="Critical assignments"
          value={Number(summary.assignedCritical) || 0}
          detail="Active assigned Critical priority"
          to={buildFilteredTicketsLink({
            view: 'assigned',
            activeOnly: true,
            priority: 'Critical',
          })}
          tone={Number(summary.assignedCritical) > 0 ? 'butter' : 'default'}
        />
        <SummaryMetricCard
          label="SLA breaches"
          value={Number(summary.breachedSla) || 0}
          detail={`${Number(summary.approachingSla) || 0} approaching deadline`}
          to={buildFilteredTicketsLink({
            view: 'assigned',
            slaState: 'Breached',
            activeOnly: true,
          })}
          tone={Number(summary.breachedSla) > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Assigned summary strip + separated Personally reported card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-label="Assigned workload summary"
          className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/75 p-4 sm:grid-cols-3 lg:col-span-7"
        >
          <Link
            to={buildFilteredTicketsLink({
              view: 'assigned',
              slaState: 'At Risk',
            })}
            className="rounded-lg p-2 transition-colors hover:bg-white"
          >
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Approaching SLA
            </span>
            <span className="mt-1 block text-[18px] font-semibold text-[#7A4300]">
              {Number(summary.approachingSla) || 0}
            </span>
          </Link>

          <Link
            to={buildFilteredTicketsLink({
              view: 'assigned',
              status: 'Resolved',
            })}
            className="rounded-lg p-2 transition-colors hover:bg-white"
          >
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Resolved assigned
            </span>
            <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
              {Number(summary.resolvedAssigned) || 0}
            </span>
          </Link>

          <Link
            to={buildFilteredTicketsLink({
              view: 'assigned',
              status: 'Reopened',
            })}
            className="rounded-lg p-2 transition-colors hover:bg-white"
          >
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Reopened assigned
            </span>
            <span className="mt-1 block text-[18px] font-semibold text-[#7D1429]">
              {Number(summary.reopenedAssigned) || 0}
            </span>
          </Link>

          <div className="p-2">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Avg resolution (assigned)
            </span>
            <span className="mt-1 block text-[17px] font-semibold text-[var(--color-plum)]">
              {formatAverageResolution(summary.averageResolutionSeconds)}
            </span>
          </div>

          <div className="p-2">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Assigned SLA compliance
            </span>
            <span className="mt-1 block text-[17px] font-semibold text-[var(--color-emerald)]">
              {formatCompliancePercent(sla.compliancePercentage)}
            </span>
          </div>

          <Link
            to={buildFilteredTicketsLink({ view: 'assigned' })}
            className="rounded-lg p-2 transition-colors hover:bg-white"
          >
            <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
              Total assigned
            </span>
            <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
              {Number(summary.totalAssigned) || 0}
            </span>
          </Link>
        </section>

        {/* Explicitly separate personally reported incidents */}
        <section
          aria-labelledby="personally-reported-heading"
          className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs lg:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3
                id="personally-reported-heading"
                className="font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--color-plum)]"
              >
                Personally reported incidents
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
                Tracked separately from your assigned queue.
              </p>
            </div>
            <Link
              to={buildFilteredTicketsLink({ view: 'reported' })}
              className="text-[12px] font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:text-[var(--color-emerald-hover)]"
            >
              View reported
            </Link>
          </div>

          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3 text-[12px]">
            <div>
              <dt className="text-[var(--color-plum-muted)]">Total</dt>
              <dd className="mt-0.5 text-[16px] font-semibold text-[var(--color-plum)]">
                {Number(reportedSummary.total) || 0}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-plum-muted)]">Active</dt>
              <dd className="mt-0.5 text-[16px] font-semibold text-[var(--color-emerald)]">
                {Number(reportedSummary.active) || 0}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-plum-muted)]">Completed</dt>
              <dd className="mt-0.5 text-[16px] font-semibold text-[var(--color-plum)]">
                {(Number(reportedSummary.resolved) || 0) +
                  (Number(reportedSummary.closed) || 0)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <IncidentTrendsChart
            trends={dashboard?.trends}
            rangeDays={rangeDays}
            onChangeRange={onChangeRange}
            rangeLoading={rangeLoading}
            subtitle={`Unique incidents you reported or are assigned to (last ${rangeDays} UTC days).`}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <PriorityDistributionBars
            title="Assigned workload by priority"
            subtitle="All incidents assigned to you across severity levels."
            byPriority={distributions.assignedByPriority}
            ticketView="assigned"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <StatusDonutChart
            title="Assigned status breakdown"
            byStatus={distributions.assignedByStatus}
            ticketView="assigned"
          />
        </div>
        <div className="min-w-0 lg:col-span-7">
          <AttentionRequiredSection
            tickets={sla.attentionRequired}
            nowMs={nowMs}
            userRole="developer"
            viewAllTo={buildFilteredTicketsLink({
              view: 'assigned',
              activeOnly: true,
            })}
          />
        </div>
      </div>

      <RecentIncidentsSection
        title="Recent assigned incidents"
        subtitle="Up to five newest tickets assigned to your account."
        tickets={dashboard?.recentIncidents}
        viewAllTo={buildFilteredTicketsLink({ view: 'assigned' })}
        viewAllLabel="View assigned queue"
        emptyMessage="No incidents are currently assigned to you."
        showAssignee
      />
    </div>
  )
}
