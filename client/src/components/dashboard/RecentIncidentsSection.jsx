import { Link } from 'react-router-dom'
import { formatLocalDateTime, formatReadableDate } from '../../utils/dateUtils'
import {
  getPriorityBadgeClass,
  getStatusBadgeClass,
} from '../../utils/ticketConstants'

export default function RecentIncidentsSection({
  title,
  subtitle,
  tickets = [],
  viewAllTo,
  viewAllLabel = 'View all',
  emptyMessage,
  showAssignee = false,
}) {
  return (
    <section
      aria-labelledby="recent-dashboard-incidents-heading"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <div>
          <h3
            id="recent-dashboard-incidents-heading"
            className="font-[family-name:var(--font-sans)] text-[16px] font-semibold text-[var(--color-plum)]"
          >
            {title}
          </h3>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] text-[var(--color-plum-soft)]">
              {subtitle}
            </p>
          ) : null}
        </div>

        <Link
          to={viewAllTo}
          className="text-[12px] font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:text-[var(--color-emerald-hover)]"
        >
          {viewAllLabel}
        </Link>
      </div>

      {tickets.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-cream)]/60 px-4 py-6 text-center">
          <p className="text-[13px] text-[var(--color-plum-soft)]">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--color-plum-muted)]">
                  <th scope="col" className="py-2 pr-3">
                    Reference
                  </th>
                  <th scope="col" className="py-2 pr-3">
                    Title
                  </th>
                  <th scope="col" className="py-2 pr-3">
                    Priority
                  </th>
                  <th scope="col" className="py-2 pr-3">
                    Status
                  </th>
                  {showAssignee ? (
                    <th scope="col" className="py-2 pr-3">
                      Assignee
                    </th>
                  ) : null}
                  <th scope="col" className="py-2 text-right">
                    Reported
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {tickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="hover:bg-[var(--color-cream)]/60"
                  >
                    <td className="whitespace-nowrap py-2.5 pr-3 font-[family-name:var(--font-mono)] text-[12px] font-bold">
                      <Link
                        to={`/app/tickets/${ticket.id}`}
                        state={{ backTo: '/app' }}
                        className="text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.reference}
                      </Link>
                    </td>
                    <td className="max-w-[230px] py-2.5 pr-3 font-medium text-[var(--color-plum)]">
                      <Link
                        to={`/app/tickets/${ticket.id}`}
                        state={{ backTo: '/app' }}
                        className="line-clamp-1 text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                      >
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                          ticket.priority,
                        )}`}
                      >
                        {ticket.priority}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                          ticket.status,
                        )}`}
                      >
                        {ticket.status}
                      </span>
                    </td>
                    {showAssignee ? (
                      <td className="whitespace-nowrap py-2.5 pr-3 text-[12px] text-[var(--color-plum-soft)]">
                        {ticket.assignedDeveloper?.name || 'Unassigned'}
                      </td>
                    ) : null}
                    <td className="whitespace-nowrap py-2.5 text-right text-[12px] text-[var(--color-plum-muted)]">
                      <time
                        dateTime={ticket.createdAt}
                        title={formatLocalDateTime(ticket.createdAt)}
                      >
                        {formatReadableDate(ticket.createdAt)}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 space-y-2.5 md:hidden">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="rounded-lg border border-[var(--color-border)] bg-white p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    to={`/app/tickets/${ticket.id}`}
                    state={{ backTo: '/app' }}
                    className="font-[family-name:var(--font-mono)] text-[12px] font-bold text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                  >
                    {ticket.reference}
                  </Link>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getPriorityBadgeClass(
                        ticket.priority,
                      )}`}
                    >
                      {ticket.priority}
                    </span>
                    <span
                      className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(
                        ticket.status,
                      )}`}
                    >
                      {ticket.status}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-[13px] font-medium text-[var(--color-plum)]">
                  <Link
                    to={`/app/tickets/${ticket.id}`}
                    state={{ backTo: '/app' }}
                    className="break-words text-[var(--color-plum)] underline-offset-4 hover:text-[var(--color-emerald)] hover:underline"
                  >
                    {ticket.title}
                  </Link>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-plum-muted)]">
                  {showAssignee ? (
                    <span>
                      Assignee: {ticket.assignedDeveloper?.name || 'Unassigned'}
                    </span>
                  ) : null}
                  <time dateTime={ticket.createdAt}>
                    {formatReadableDate(ticket.createdAt)}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
