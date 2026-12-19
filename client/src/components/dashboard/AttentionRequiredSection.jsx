import { Link } from 'react-router-dom'
import { computeLiveSlaDisplay } from '../../utils/slaFormatUtils'
import {
  getPriorityBadgeClass,
  getSlaBadgeClass,
} from '../../utils/ticketConstants'

export default function AttentionRequiredSection({
  tickets = [],
  nowMs,
  userRole,
  viewAllTo,
}) {
  const showAssignee = userRole === 'admin' || userRole === 'developer'

  return (
    <section
      aria-labelledby="attention-required-heading"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <div>
          <h3
            id="attention-required-heading"
            className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
          >
            Incidents requiring attention
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
            Active incidents prioritized by breached deadlines and nearest SLA
            targets.
          </p>
        </div>

        {viewAllTo ? (
          <Link
            to={viewAllTo}
            className="text-[12px] font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:text-[var(--color-emerald-hover)]"
          >
            View active SLA queue
          </Link>
        ) : null}
      </div>

      {tickets.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center text-[13px] text-[var(--color-plum-soft)]">
          No active incidents are breached or approaching SLA deadlines.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {tickets.map((ticket) => {
            const sla = computeLiveSlaDisplay(ticket, nowMs)
            const isBreached = sla?.state === 'Breached'
            const isAtRisk = sla?.state === 'At Risk'

            return (
              <li
                key={ticket.id}
                className={`rounded-lg border p-3.5 transition-colors ${
                  isBreached
                    ? 'border-[#9E1C35]/35 bg-[#FFF5F6]'
                    : isAtRisk
                      ? 'border-[#A15E00]/30 bg-[var(--color-butter)]/35'
                      : 'border-[var(--color-border)] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/app/tickets/${ticket.id}`}
                        state={{ backTo: '/app' }}
                        className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.reference}
                      </Link>
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                          ticket.priority,
                        )}`}
                      >
                        {ticket.priority}
                      </span>
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getSlaBadgeClass(
                          sla?.state,
                        )}`}
                      >
                        {sla?.state}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[14px] font-medium leading-snug text-[var(--color-plum)]">
                      <Link
                        to={`/app/tickets/${ticket.id}`}
                        state={{ backTo: '/app' }}
                        className="break-words text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p
                      className={`text-[12px] font-semibold ${
                        isBreached
                          ? 'text-[#7D1429]'
                          : isAtRisk
                            ? 'text-[#7A4300]'
                            : 'text-[var(--color-emerald)]'
                      }`}
                    >
                      {sla?.statusDetail}
                    </p>
                    {showAssignee ? (
                      <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
                        {ticket.assignedDeveloper?.name
                          ? ticket.assignedDeveloper.name
                          : 'Unassigned'}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
