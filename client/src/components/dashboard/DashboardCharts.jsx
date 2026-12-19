import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  buildFilteredTicketsLink,
  formatTrendAxisDate,
} from '../../utils/dashboardFormatUtils'
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../../utils/ticketConstants'

const STATUS_COLORS = Object.freeze({
  Open: '#C99B3B',
  'In Progress': '#065F4D',
  Resolved: '#2F8570',
  Closed: '#38002D',
  Reopened: '#9E1C35',
})

const PRIORITY_COLORS = Object.freeze({
  Low: '#9E8594',
  Medium: '#C99B3B',
  High: '#D97B59',
  Critical: '#9E1C35',
})

function ChartTooltipCard({ active, payload, label, labelFormatter }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) {
    return null
  }

  const displayLabel = labelFormatter ? labelFormatter(label) : label

  return (
    <div className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-header)] px-3 py-2 text-[12px] text-[var(--color-plum)] shadow-sm">
      {displayLabel ? (
        <p className="font-semibold text-[var(--color-plum)]">{displayLabel}</p>
      ) : null}
      <ul className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <li key={entry.dataKey || entry.name} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.fill || '#38002D' }}
            />
            <span className="text-[var(--color-plum-soft)]">{entry.name}:</span>
            <span className="font-semibold text-[var(--color-plum)]">
              {entry.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function IncidentTrendsChart({
  trends,
  rangeDays,
  onChangeRange,
  rangeLoading = false,
  subtitle,
}) {
  const series = Array.isArray(trends?.series) ? trends.series : []
  const totalReportedInRange = series.reduce(
    (sum, item) => sum + (Number(item.reported) || 0),
    0,
  )
  const totalResolvedInRange = series.reduce(
    (sum, item) => sum + (Number(item.resolved) || 0),
    0,
  )
  const hasAnyActivity = totalReportedInRange > 0 || totalResolvedInRange > 0

  return (
    <section
      aria-labelledby="dashboard-trends-heading"
      className="min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
        <div>
          <h3
            id="dashboard-trends-heading"
            className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
          >
            Incident trends (UTC)
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
            {subtitle ||
              `Daily reported and resolved counts for the last ${rangeDays} calendar days.`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Trend time range"
          className="inline-flex rounded-md border border-[var(--color-border-strong)] bg-white p-0.5"
        >
          {[7, 30].map((option) => {
            const active = rangeDays === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                disabled={rangeLoading}
                onClick={() => onChangeRange(option)}
                className={`rounded px-3 py-1 text-[12px] font-semibold transition-colors disabled:opacity-60 ${
                  active
                    ? 'bg-[var(--color-plum)] text-[var(--color-cream)]'
                    : 'text-[var(--color-plum-soft)] hover:text-[var(--color-plum)]'
                }`}
              >
                {option} days
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-plum)]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-plum)]"
          />
          Reported ({totalReportedInRange})
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-emerald)]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--color-emerald)]"
          />
          Resolved ({totalResolvedInRange})
        </span>
      </div>

      {!hasAnyActivity ? (
        <div className="mt-4 flex h-56 items-center justify-center rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 text-center">
          <p className="text-[13px] text-[var(--color-plum-soft)]">
            No incidents were reported or resolved in the last {rangeDays} UTC
            days.
          </p>
        </div>
      ) : (
        <div className="mt-4 h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height={256}>
            <AreaChart
              data={series}
              margin={{ top: 8, right: 10, left: -18, bottom: 0 }}
            >
              <CartesianGrid
                stroke="rgba(56, 0, 45, 0.08)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={formatTrendAxisDate}
                tick={{ fill: '#5E3552', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: 'rgba(56, 0, 45, 0.16)' }}
                minTickGap={rangeDays === 30 ? 22 : 12}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, 'auto']}
                tick={{ fill: '#5E3552', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={
                  <ChartTooltipCard labelFormatter={formatTrendAxisDate} />
                }
              />
              <Area
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#38002D"
                strokeWidth={2}
                fill="#38002D"
                fillOpacity={0.09}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#065F4D"
                strokeWidth={2}
                fill="#065F4D"
                fillOpacity={0.12}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {trends?.reopenRule ? (
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-plum-muted)]">
          {trends.reopenRule}
        </p>
      ) : null}

      <p className="sr-only">
        In the last {rangeDays} UTC days, {totalReportedInRange} incidents were
        reported and {totalResolvedInRange} currently resolved incidents were
        completed.
      </p>
    </section>
  )
}

export function StatusDonutChart({
  title = 'Status distribution',
  byStatus = {},
  ticketView = '',
}) {
  const rows = TICKET_STATUSES.map((status) => ({
    name: status,
    value: Number(byStatus?.[status]) || 0,
    color: STATUS_COLORS[status] || '#38002D',
    to: buildFilteredTicketsLink({ view: ticketView, status }),
  }))

  const totalCount = rows.reduce((sum, item) => sum + item.value, 0)
  const nonZeroRows = rows.filter((item) => item.value > 0)

  return (
    <section
      aria-labelledby="dashboard-status-chart-heading"
      className="@container min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-[var(--color-border)] pb-3">
        <h3
          id="dashboard-status-chart-heading"
          className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
        >
          {title}
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
          Select a status below to open its filtered ticket list.
        </p>
      </div>

      {totalCount === 0 ? (
        <div className="mt-4 flex h-56 items-center justify-center rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 text-center">
          <p className="text-[13px] text-[var(--color-plum-soft)]">
            No incidents available for status breakdown yet.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 items-center gap-4 @min-[318px]:grid-cols-12">
          <div className="h-48 w-full min-w-0 @min-[318px]:col-span-5">
            <ResponsiveContainer width="100%" height={192}>
              <PieChart>
                <Pie
                  data={nonZeroRows}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="56%"
                  outerRadius="92%"
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {nonZeroRows.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltipCard />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="space-y-2 @min-[318px]:col-span-7">
            {rows.map((row) => (
              <li key={row.name}>
                <Link
                  to={row.to}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--color-border)] bg-white px-3 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-cream)]"
                >
                  <span className="flex items-center gap-2 font-medium text-[var(--color-plum)]">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span>{row.name}</span>
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)]">
                    {row.value}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="sr-only">
        {rows.map((r) => `${r.name}: ${r.value}`).join(', ')}.
      </p>
    </section>
  )
}

export function PriorityDistributionBars({
  title = 'Priority distribution',
  subtitle = 'Breakdown across severity levels.',
  byPriority = {},
  ticketView = '',
}) {
  const rows = TICKET_PRIORITIES.slice()
    .reverse()
    .map((priority) => ({
      priority,
      count: Number(byPriority?.[priority]) || 0,
      color: PRIORITY_COLORS[priority] || '#38002D',
      to: buildFilteredTicketsLink({ view: ticketView, priority }),
    }))

  const totalCount = rows.reduce((sum, item) => sum + item.count, 0)
  const maxCount = Math.max(1, ...rows.map((item) => item.count))

  return (
    <section
      aria-labelledby="dashboard-priority-heading"
      className="min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-[var(--color-border)] pb-3">
        <h3
          id="dashboard-priority-heading"
          className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
        >
          {title}
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
          {subtitle}
        </p>
      </div>

      {totalCount === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
          No incidents recorded across priorities yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((row) => {
            const widthPercent =
              row.count === 0 ? 0 : Math.max(6, Math.round((row.count / maxCount) * 100))

            return (
              <li key={row.priority}>
                <Link
                  to={row.to}
                  className="block rounded-md p-1.5 transition-colors hover:bg-[var(--color-cream)]"
                >
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-[var(--color-plum)]">
                      {row.priority}
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)]">
                      {row.count}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-cream)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${widthPercent}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function WorkloadTooltip({ active, payload }) {
  if (!active || !Array.isArray(payload) || payload.length === 0) {
    return null
  }
  const dev = payload[0]?.payload
  if (!dev) return null

  return (
    <div className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-header)] px-3 py-2 text-[12px] text-[var(--color-plum)] shadow-sm">
      <p className="font-semibold">{dev.name}</p>
      <p className="text-[11px] text-[var(--color-plum-muted)]">
        {dev.specialization}
      </p>
      <ul className="mt-1.5 space-y-0.5">
        <li>Active assigned: {dev.activeTicketCount}</li>
        <li>Critical active: {dev.criticalActiveCount}</li>
        <li>At Risk: {dev.atRiskCount}</li>
        <li>Breached active: {dev.breachedActiveCount}</li>
        <li>Completed assigned: {dev.completedAssignedCount}</li>
      </ul>
    </div>
  )
}

export function DeveloperWorkloadChart({ developers = [] }) {
  const chartData = developers.map((dev) => ({
    ...dev,
    shortName:
      dev.name.length > 16 ? `${dev.name.slice(0, 15).trim()}…` : dev.name,
  }))
  const chartHeight = Math.max(200, chartData.length * 42)

  return (
    <section
      aria-labelledby="developer-workload-heading"
      className="min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="border-b border-[var(--color-border)] pb-3">
        <h3
          id="developer-workload-heading"
          className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
        >
          Developer workload distribution
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
          Active tickets across all active developers (including zero-ticket
          capacity). Select a developer to filter active tickets.
        </p>
      </div>

      {developers.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
          No active developer accounts found.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="w-full min-w-0" style={{ height: `${chartHeight}px` }}>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="rgba(56, 0, 45, 0.08)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  domain={[0, 'auto']}
                  tick={{ fill: '#5E3552', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(56, 0, 45, 0.16)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={108}
                  tick={{ fill: '#38002D', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<WorkloadTooltip />} />
                <Bar
                  dataKey="activeTicketCount"
                  name="Active tickets"
                  fill="#065F4D"
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {developers.map((dev) => (
              <li key={dev.id}>
                <Link
                  to={buildFilteredTicketsLink({
                    activeOnly: true,
                    assignedDeveloper: dev.id,
                  })}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-[12px] transition-colors hover:bg-[var(--color-cream)]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--color-plum)]">
                      {dev.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--color-plum-soft)]">
                      {dev.specialization} · {dev.completedAssignedCount} done
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-[family-name:var(--font-mono)]">
                    <p className="font-bold text-[var(--color-plum)]">
                      {dev.activeTicketCount} active
                    </p>
                    {(dev.breachedActiveCount > 0 || dev.criticalActiveCount > 0) ? (
                      <p className="text-[10px] font-semibold text-[#7D1429]">
                        {dev.breachedActiveCount > 0
                          ? `${dev.breachedActiveCount} breached`
                          : `${dev.criticalActiveCount} critical`}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
