import { Link } from 'react-router-dom'

const TONE_STYLES = Object.freeze({
  default:
    'border-[var(--color-border)] bg-[var(--color-header)] hover:border-[var(--color-border-strong)]',
  emerald:
    'border-[var(--color-emerald)]/30 bg-white hover:border-[var(--color-emerald)]',
  butter:
    'border-[#A15E00]/30 bg-[var(--color-butter)]/35 hover:border-[#A15E00]/60',
  danger:
    'border-[#9E1C35]/35 bg-[#FFF5F6] hover:border-[#9E1C35]/60',
})

export default function SummaryMetricCard({
  label,
  value,
  detail,
  to,
  tone = 'default',
}) {
  const cardClass = `flex flex-col justify-between rounded-xl border p-5 shadow-xs transition-colors ${
    TONE_STYLES[tone] || TONE_STYLES.default
  }`

  const content = (
    <>
      <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
        {label}
      </span>
      <span className="mt-2.5 font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none text-[var(--color-plum)]">
        {value}
      </span>
      {detail ? (
        <span className="mt-2 text-[12px] text-[var(--color-plum-soft)]">
          {detail}
        </span>
      ) : null}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={`${cardClass} no-underline`}>
        {content}
      </Link>
    )
  }

  return <div className={cardClass}>{content}</div>
}
