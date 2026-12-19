import { useRef } from 'react'
import {
  EXAMPLE_INCIDENTS,
  ROLE_EXPLANATIONS,
  SLA_TARGETS,
  WORKFLOW_STAGES,
} from '../data/homeContent'
import RevealOnScroll from './RevealOnScroll'
import WorkflowMarqueeStrip from './WorkflowMarqueeStrip'

function RolePreviewCard({ type }) {
  if (type === 'reporter') {
    return (
      <div className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
            REPORTER VIEW • SAMPLE
          </span>
          <span className="rounded bg-[var(--color-butter)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
            Open
          </span>
        </div>
        <h4 className="mt-3 text-[20px] font-semibold text-[var(--color-plum)]">
          Receipt PDF download fails
        </h4>
        <dl className="mt-3 space-y-2 text-[13px]">
          <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
            <dt className="text-[var(--color-plum-muted)]">Affected module</dt>
            <dd className="font-semibold text-[var(--color-plum)]">Dashboard</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-[var(--color-border)] pb-2">
            <dt className="text-[var(--color-plum-muted)]">Comments</dt>
            <dd className="font-semibold text-[var(--color-emerald)]">
              Public thread only
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--color-plum-muted)]">Internal notes</dt>
            <dd className="text-[var(--color-plum-muted)]">Not visible</dd>
          </div>
        </dl>
      </div>
    )
  }

  if (type === 'developer') {
    return (
      <div className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
            ASSIGNED DEVELOPER • SAMPLE
          </span>
          <span className="rounded bg-[var(--color-emerald)] px-2 py-0.5 text-[11px] font-semibold text-white">
            In Progress
          </span>
        </div>
        <div className="mt-3 rounded-lg bg-[var(--color-cream)] p-3 text-[12px]">
          <span className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-emerald)]">
            INTERNAL NOTE (PRIVATE)
          </span>
          <p className="mt-1 text-[var(--color-plum-soft)]">
            Reproduced memory spike in worker thread; testing stream buffer
            cap before posting public resolution.
          </p>
        </div>
        <dl className="mt-3 space-y-1.5 text-[12px]">
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--color-plum-muted)]">Suspected category</dt>
            <dd className="font-semibold text-[var(--color-plum)]">Backend</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--color-plum-muted)]">Required to resolve</dt>
            <dd className="font-medium text-[var(--color-plum)]">
              Root cause + notes
            </dd>
          </div>
        </dl>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
        <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
          ADMIN COORDINATOR • SAMPLE
        </span>
        <span className="rounded bg-[var(--color-blush)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
          SLA: At Risk
        </span>
      </div>
      <div className="mt-3 space-y-2 text-[12px]">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-emerald)]/30 bg-[var(--color-cream)] px-3 py-2">
          <span className="font-semibold text-[var(--color-plum)]">
            Priya • Database
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-emerald)]">
            2 active (Recommended)
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] px-3 py-2">
          <span className="font-medium text-[var(--color-plum)]">
            Aman • Database
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
            4 active
          </span>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-[var(--color-plum-muted)]">
        Admins control official priority, assignment, closing, and reopening.
      </p>
    </div>
  )
}

export default function WorkflowAndRoles() {
  const carouselRef = useRef(null)

  const scrollCarousel = (direction) => {
    const el = carouselRef.current
    if (!el) return
    const amount = Math.min(360, el.clientWidth * 0.85)
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    el.scrollBy({
      left: direction * amount,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }

  return (
    <>
      {/* 1. Horizontally browsable collection of incident examples */}
      <section
        id="examples"
        aria-labelledby="examples-heading"
        className="if-section-anchor py-12 sm:py-16"
      >
        <div className="if-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
                FICTIONAL EXAMPLES
              </p>
              <h2
                id="examples-heading"
                className="mt-2 text-[30px] font-medium leading-tight sm:text-[38px]"
              >
                Sample incidents across statuses
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll example incidents left"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/50"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M10 3.5L5.5 8L10 12.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll example incidents right"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/50"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 3.5L10.5 8L6 12.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            tabIndex={0}
            role="region"
            aria-label="Horizontally scrollable fictional example incidents"
            className="if-carousel-track mt-7"
          >
            {EXAMPLE_INCIDENTS.map((incident) => (
              <article
                key={incident.reference}
                className="flex w-[276px] shrink-0 snap-start flex-col sm:w-[330px]"
              >
                <div className="rounded-xl bg-[var(--color-peach)] p-4 transition-transform duration-200 hover:-translate-y-0.5">
                  <div className="rounded-lg border border-[var(--color-border)] bg-white p-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--color-plum-muted)]">
                        {incident.reference}
                      </span>
                      <span className="rounded bg-[var(--color-butter)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                        {incident.status}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="rounded bg-[var(--color-cream)] px-2 py-0.5 font-medium text-[var(--color-plum)]">
                        Module: {incident.affectedModule}
                      </span>
                      <span className="rounded bg-[var(--color-blush)] px-2 py-0.5 font-medium text-[var(--color-plum)]">
                        Cause: {incident.suspectedCategory}
                      </span>
                    </div>
                  </div>
                </div>

                <h3 className="mt-4 text-[21px] font-semibold leading-snug text-[var(--color-plum)]">
                  {incident.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-plum-soft)]">
                  {incident.summary}
                </p>
                <p className="mt-3 font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                  {incident.priority} • {incident.target} •{' '}
                  {incident.reporterNote}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Wide deep plum section: incident priorities & resolution deadlines */}
      <section
        id="sla-targets"
        aria-labelledby="sla-targets-heading"
        className="if-section-anchor bg-[var(--color-plum)] py-16 text-[var(--color-cream)] sm:py-20"
      >
        <RevealOnScroll className="if-container">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="sla-targets-heading"
              className="text-[36px] font-medium leading-tight text-[var(--color-cream)] sm:text-[48px]"
            >
              Priorities &amp; <span className="if-hollow-word">target</span>{' '}
              deadlines
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-cream)]/85 sm:text-[18px]">
              Four priority levels map directly to continuous UTC target
              deadlines from creation—measuring urgency rather than promising
              guaranteed fix times.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SLA_TARGETS.map((item) => (
              <article
                key={item.priority}
                className="flex flex-col justify-between rounded-xl bg-[var(--color-cream)] p-5 text-[var(--color-plum)] shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[22px] font-bold text-[var(--color-plum)]">
                      {item.priority}
                    </h3>
                    <span className="inline-flex items-center rounded-md bg-[var(--color-butter)] px-3 py-1 font-[family-name:var(--font-mono)] text-[13px] font-bold text-[var(--color-plum)]">
                      {item.target}
                    </span>
                  </div>
                  <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-emerald)]">
                    {item.windowLabel}
                  </p>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--color-plum-soft)]">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-[13px]">
            <span className="rounded-full border border-[var(--color-cream)]/25 px-3.5 py-1.5 text-[var(--color-cream)]">
              <strong className="text-[var(--color-butter)]">On Track</strong>:
              under 75% elapsed
            </span>
            <span className="rounded-full border border-[var(--color-cream)]/25 px-3.5 py-1.5 text-[var(--color-cream)]">
              <strong className="text-[var(--color-butter)]">At Risk</strong>:
              75% or more elapsed
            </span>
            <span className="rounded-full border border-[var(--color-cream)]/25 px-3.5 py-1.5 text-[var(--color-cream)]">
              <strong className="text-[var(--color-butter)]">Breached</strong>:
              past deadline
            </span>
            <span className="rounded-full border border-[var(--color-cream)]/25 px-3.5 py-1.5 text-[var(--color-cream)]">
              <strong className="text-[var(--color-butter)]">Met</strong>:
              resolved on or before deadline
            </span>
          </div>
        </RevealOnScroll>
      </section>

      {/* 3. Continuous angled blush workflow marquee strip */}
      <WorkflowMarqueeStrip stages={WORKFLOW_STAGES} />

      {/* 4. Alternating editorial layouts: User, Developer & Administrator */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="if-section-anchor py-14 sm:py-20"
      >
        <div className="if-container space-y-16 sm:space-y-24">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
              ROLE WORKFLOWS
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-2 text-[32px] font-semibold leading-tight sm:text-[40px]"
            >
              Three roles, clear boundaries
            </h2>
          </div>

          {ROLE_EXPLANATIONS.map((role, index) => {
            const previewRight = index % 2 === 1
            return (
              <div
                key={role.id}
                className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
              >
                <div
                  className={`lg:col-span-6 ${previewRight ? 'lg:order-2' : ''}`}
                >
                  <div className="rounded-2xl bg-[var(--color-peach)] p-5 sm:p-8">
                    <RolePreviewCard type={role.previewType} />
                  </div>
                </div>

                <div
                  className={`lg:col-span-6 ${previewRight ? 'lg:order-1' : ''}`}
                >
                  <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
                    {role.eyebrow}
                  </p>
                  <h3 className="mt-2 text-[28px] font-semibold leading-tight text-[var(--color-plum)] sm:text-[36px]">
                    {role.title}
                  </h3>
                  <p className="mt-4 text-[17px] leading-relaxed text-[var(--color-plum-soft)]">
                    {role.description}
                  </p>
                  <ul className="mt-5 space-y-2 text-[15px] text-[var(--color-plum)]">
                    {role.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-emerald)]"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 5. Dedicated section: Developer recommendations & similar incident detection */}
      <section
        id="smart-triage"
        aria-labelledby="smart-triage-heading"
        className="if-section-anchor border-y border-[var(--color-border)] bg-[var(--color-header)] py-14 sm:py-20"
      >
        <RevealOnScroll className="if-container">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]">
              SMART TRIAGE ASSISTANCE
            </p>
            <h2
              id="smart-triage-heading"
              className="mt-2 text-[32px] font-semibold leading-tight sm:text-[40px]"
            >
              Informed assignment and duplicate detection
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-plum-soft)]">
              Built directly on MongoDB queries and server-side access rules—no
              opaque black-box automation or cross-account leaks.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Developer Recommendations */}
            <article className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-cream)] p-6 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-emerald)]">
                    ADMIN RECOMMENDATIONS
                  </span>
                  <span className="rounded bg-[var(--color-butter)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--color-plum)]">
                    Advisory only
                  </span>
                </div>
                <h3 className="mt-3 text-[26px] font-semibold leading-snug text-[var(--color-plum)]">
                  Ranked active developers without auto-assign
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
                  Administrators see active developers ranked first by matching{' '}
                  <strong className="font-semibold text-[var(--color-plum)]">
                    suspected issue category
                  </strong>{' '}
                  and then by lowest live workload across{' '}
                  <strong className="font-semibold text-[var(--color-plum)]">
                    Open, In Progress, and Reopened
                  </strong>{' '}
                  tickets—including developers with zero active items. Admins
                  always retain final assignment control.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-[var(--color-border)] bg-white p-4 text-[12px]">
                <p className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                  SAMPLE RANKING • SUSPECTED CAUSE: DATABASE
                </p>
                <ul className="mt-3 space-y-2">
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-emerald)]/30 bg-[var(--color-cream)] px-3 py-2">
                    <span className="font-semibold text-[var(--color-plum)]">
                      Priya · Database
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-emerald)]">
                      Match · 0 active
                    </span>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border)] px-3 py-2">
                    <span className="font-medium text-[var(--color-plum)]">
                      Aman · Database
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                      Match · 3 active
                    </span>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border)] px-3 py-2">
                    <span className="font-medium text-[var(--color-plum)]">
                      Rahul · Payment Integration
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                      Fallback · 1 active
                    </span>
                  </li>
                </ul>
              </div>
            </article>

            {/* Similar Incident Detection */}
            <article className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-cream)] p-6 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]">
                    SIMILAR INCIDENT DETECTION
                  </span>
                  <span className="rounded bg-[var(--color-peach)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--color-plum)]">
                    Scoped to viewer
                  </span>
                </div>
                <h3 className="mt-3 text-[26px] font-semibold leading-snug text-[var(--color-plum)]">
                  Spot related active reports while drafting
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-plum-soft)]">
                  As you enter a title and affected module, IncidentFlow extracts
                  meaningful keywords and surfaces up to five matching{' '}
                  <strong className="font-semibold text-[var(--color-plum)]">
                    Open, In Progress, or Reopened
                  </strong>{' '}
                  reports you are already allowed to access—never exposing
                  private reports from other accounts or blocking submission.
                </p>
              </div>

              <div className="mt-6 rounded-xl border border-[var(--color-border)] bg-white p-4 text-[12px]">
                <p className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                  DRAFT CHECK • “CHECKOUT PAYMENT TIMEOUT”
                </p>
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--color-border)] px-3 py-2">
                    <div className="min-w-0">
                      <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--color-plum)]">
                        INC-A72F91
                      </span>
                      <p className="truncate font-medium text-[var(--color-plum-soft)]">
                        Checkout times out after card confirm
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-[var(--color-butter)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--color-plum)]">
                      In Progress
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--color-plum-muted)]">
                    Inspect opens in a separate view so your draft stays intact.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </RevealOnScroll>
      </section>
    </>
  )
}
