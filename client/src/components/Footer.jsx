import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

const FOOTER_COLUMNS = [
  {
    heading: 'WORKFLOW',
    links: [
      { label: 'Example incident', href: '/#example-walkthrough', isAnchor: true },
      { label: 'Sample queue', href: '/#examples', isAnchor: true },
      { label: 'Smart triage', href: '/#smart-triage', isAnchor: true },
    ],
  },
  {
    heading: 'TARGETS & RULES',
    links: [
      { label: 'Priority deadlines', href: '/#sla-targets', isAnchor: true },
      { label: 'Role workflows', href: '/#how-it-works', isAnchor: true },
      { label: 'FAQ', href: '/#faq', isAnchor: true },
    ],
  },
  {
    heading: 'ACCOUNT',
    links: [
      { label: 'Sign in', href: '/login', isAnchor: false },
      { label: 'Create account', href: '/register', isAnchor: false },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-cream)] py-14">
      <div className="if-container">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center no-underline"
              aria-label="IncidentFlow home"
            >
              <BrandLogo size="sm" />
            </Link>
            <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-[var(--color-plum-soft)]">
              Structured incident reporting, advisory specialist matching, and
              clear public resolution tracking.
            </p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h2 className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
                {col.heading}
              </h2>
              <ul className="mt-4 space-y-2.5 text-[15px]">
                {col.links.map((item) => (
                  <li key={item.label}>
                    {item.isAnchor ? (
                      <a
                        href={item.href}
                        className="font-[family-name:var(--font-display)] font-medium text-[var(--color-plum)] transition-opacity hover:opacity-70"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        to={item.href}
                        className="font-[family-name:var(--font-display)] font-medium text-[var(--color-plum)] transition-opacity hover:opacity-70"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--color-border)] pt-6 text-[13px] text-[var(--color-plum-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>IncidentFlow — Role-based incident &amp; ticket management.</p>
          <p>All sample incidents shown on this page are fictional examples.</p>
        </div>
      </div>
    </footer>
  )
}
