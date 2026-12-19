import { Link } from 'react-router-dom'
import {
  buildFilteredTicketsLink,
  formatAverageResolution,
  formatCompliancePercent,
} from '../../utils/dashboardFormatUtils'
import AttentionRequiredSection from './AttentionRequiredSection'
import {
  DeveloperWorkloadChart,
  IncidentTrendsChart,
  PriorityDistributionBars,
  StatusDonutChart,
} from './DashboardCharts'
import RecentIncidentsSection from './RecentIncidentsSection'
import SummaryMetricCard from './SummaryMetricCard'

export default function AdminDashboardView({
  dashboard,
  rangeDays,
  rangeLoading,
  onChangeRange,
  nowMs,
}) {
  const summary = dashboard?.summary || {}
  const sla = dashboard?.sla || {}
  const distributions = dashboard?.distributions || {}
  const modules = Array.isArray(distributions.mostAffectedModules)
    ? distributions.mostAffectedModules
    : []
  const developerWorkload = Array.isArray(dashboard?.developerWorkload)
    ? dashboard.developerWorkload
    : []

  return (
    <div className="space-y-6">
      {/* 4 prominent admin KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryMetricCard
          label="Total incidents"
          value={Number(summary.totalIncidents) || 0}
          detail={`${Number(summary.resolved) || 0} Resolved · ${Number(summary.closed) || 0} Closed`}
          to={buildFilteredTicketsLink()}
        />
        <SummaryMetricCard
          label="Active incidents"
          value={Number(summary.totalActive) || 0}
          detail={`${Number(summary.open) || 0} Open · ${Number(summary.inProgress) || 0} In Progress · ${Number(summary.reopened) || 0} Reopened`}
          to={buildFilteredTicketsLink({ activeOnly: true })}
          tone="emerald"
        />
        <SummaryMetricCard
          label="Unassigned incidents"
          value={Number(summary.unassignedActive) || 0}
          detail="Active tickets awaiting developer assignment"
          to={buildFilteredTicketsLink({
            activeOnly: true,
            assignmentStatus: 'unassigned',
          })}
          tone={Number(summary.unassignedActive) > 0 ? 'butter' : 'default'}
        />
        <SummaryMetricCard
          label="Critical incidents"
          value={Number(summary.criticalActive) || 0}
          detail="Active Critical priority (2h SLA target)"
          to={buildFilteredTicketsLink({
            activeOnly: true,
            priority: 'Critical',
          })}
          tone={Number(summary.criticalActive) > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Compact secondary operational strip (distinct visual hierarchy) */}
      <section
        aria-label="Operational SLA and team metrics"
        className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/80 p-4 sm:grid-cols-3 lg:grid-cols-6"
      >
        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            SLA compliance
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-emerald)]">
            {formatCompliancePercent(summary.slaCompliancePercentage)}
          </span>
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            {Number(sla.completedMet) || 0} met /{' '}
            {(Number(sla.completedMet) || 0) +
              (Number(sla.completedBreached) || 0)}{' '}
            completed
          </span>
        </div>

        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Avg resolution time
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
            {formatAverageResolution(summary.averageResolutionSeconds)}
          </span>
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            Created to resolved
          </span>
        </div>

        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Active developers
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
            {Number(summary.totalActiveDevelopers) || 0}
          </span>
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            Available specialists
          </span>
        </div>

        <div className="p-2">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Registered users
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[var(--color-plum)]">
            {Number(summary.totalRegularUsers) || 0}
          </span>
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            Reporter accounts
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
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            75%+ target elapsed
          </span>
        </Link>

        <Link
          to={buildFilteredTicketsLink({ slaState: 'Breached', activeOnly: true })}
          className="rounded-lg p-2 transition-colors hover:bg-white"
        >
          <span className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-plum-muted)]">
            Breached SLA
          </span>
          <span className="mt-1 block text-[18px] font-semibold text-[#7D1429]">
            {Number(sla.breached) || 0}
          </span>
          <span className="block text-[11px] text-[var(--color-plum-soft)]">
            Active past deadline
          </span>
        </Link>
      </section>

      {/* Trends & Status Donut */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <IncidentTrendsChart
            trends={dashboard?.trends}
            rangeDays={rangeDays}
            onChangeRange={onChangeRange}
            rangeLoading={rangeLoading}
            subtitle={`Organization-wide reported and resolved incidents (last ${rangeDays} UTC days).`}
          />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <StatusDonutChart
            title="Status distribution"
            byStatus={distributions.byStatus}
          />
        </div>
      </div>

      {/* Developer Workload + Priority Distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <DeveloperWorkloadChart developers={developerWorkload} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <PriorityDistributionBars
            title="Priority distribution"
            subtitle="All reported incidents grouped by severity."
            byPriority={distributions.byPriority}
          />
        </div>
      </div>

      {/* Attention Queue + Most Affected Modules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <AttentionRequiredSection
            tickets={sla.attentionRequired}
            nowMs={nowMs}
            userRole="admin"
            viewAllTo={buildFilteredTicketsLink({ activeOnly: true })}
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <section
            aria-labelledby="affected-modules-heading"
            className="flex h-full flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
          >
            <div className="border-b border-[var(--color-border)] pb-3">
              <h3
                id="affected-modules-heading"
                className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
              >
                Most affected modules
              </h3>
              <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
                Select a module to inspect its incidents.
              </p>
            </div>

            {modules.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
                No affected module records available yet.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {modules.slice(0, 6).map((item) => (
                  <li key={item.module}>
                    <Link
                      to={buildFilteredTicketsLink({
                        affectedModule: item.module,
                      })}
                      className="flex items-center justify-between gap-2 rounded-md border border-[var(--color-border)] bg-white px-3 py-2 text-[13px] transition-colors hover:bg-[var(--color-cream)]"
                    >
                      <span className="truncate font-medium text-[var(--color-plum)]">
                        {item.module}
                      </span>
                      <span className="shrink-0 font-[family-name:var(--font-mono)] text-[12px] text-[var(--color-plum-soft)]">
                        <strong className="text-[var(--color-plum)]">
                          {item.count}
                        </strong>{' '}
                        total ({item.activeCount} active)
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Full-width Recent Incidents table */}
      <RecentIncidentsSection
        title="Recent incidents"
        subtitle="Five newest incidents across the workspace."
        tickets={dashboard?.recentIncidents}
        viewAllTo={buildFilteredTicketsLink()}
        viewAllLabel="View all tickets"
        emptyMessage="No incidents have been reported yet."
        showAssignee
      />
    </div>
  )
}
