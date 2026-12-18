export default function PeachIncidentShowcase() {
  return (
    <section
      id="example-walkthrough"
      aria-labelledby="example-walkthrough-heading"
      className="if-section-anchor pb-16 sm:pb-20"
    >
      <div className="if-container">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2
            id="example-walkthrough-heading"
            className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-plum-muted)]"
          >
            FICTIONAL EXAMPLE INCIDENT • INC-A72F91
          </h2>
          <span className="font-[family-name:var(--font-sans)] text-[12px] text-[var(--color-plum-muted)]">
            Illustrative workflow preview (no live customer data)
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[var(--color-peach)] px-5 py-7 sm:px-8 sm:py-9">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-start lg:gap-5">
            {/* Column 1: Reporter submission */}
            <div className="flex flex-col gap-4 lg:pt-6">
              <article className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                    1. REPORTER VIEW
                  </span>
                  <span className="rounded bg-[var(--color-butter)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                    Open
                  </span>
                </div>
                <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                  INC-A72F91 • Fictional sample
                </p>
                <h3 className="mt-1 text-[19px] font-semibold leading-snug text-[var(--color-plum)]">
                  Checkout times out after card confirm
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-plum-soft)]">
                  Customers wait 30 seconds at checkout and then receive a 504
                  error page.
                </p>
                <dl className="mt-3 space-y-1.5 border-t border-[var(--color-border)] pt-3 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--color-plum-muted)]">Affected module</dt>
                    <dd className="font-semibold text-[var(--color-plum)]">
                      Payment Gateway
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--color-plum-muted)]">Internal notes</dt>
                    <dd className="font-medium text-[var(--color-plum-muted)]">
                      Hidden from reporter
                    </dd>
                  </div>
                </dl>
              </article>

              <div className="rounded-xl border border-[var(--color-border)] bg-white/75 px-4 py-3 text-[12px] text-[var(--color-plum-soft)]">
                Reporter can edit details while status is{' '}
                <strong className="font-semibold text-[var(--color-plum)]">
                  Open
                </strong>{' '}
                and unassigned.
              </div>
            </div>

            {/* Column 2: Payment developer triage */}
            <div className="flex flex-col gap-4">
              <div className="rounded-xl border border-[var(--color-border)] bg-white/75 px-4 py-3 text-[12px] text-[var(--color-plum-soft)]">
                Affected module stays separate from the suspected technical
                cause.
              </div>

              <article className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                    2. TECHNICAL TRIAGE
                  </span>
                  <span className="rounded bg-[var(--color-blush)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                    High • 8h
                  </span>
                </div>
                <h3 className="mt-2 text-[19px] font-semibold leading-snug text-[var(--color-plum)]">
                  Payment dev flags Database cause
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-plum-soft)]">
                  Rahul (Payment Integration) reproduces the Payment Gateway
                  timeout and tags the suspected issue category as Database.
                </p>
                <dl className="mt-3 space-y-1.5 border-t border-[var(--color-border)] pt-3 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--color-plum-muted)]">Affected module</dt>
                    <dd className="font-semibold text-[var(--color-plum)]">
                      Payment Gateway
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--color-plum-muted)]">Suspected cause</dt>
                    <dd className="font-semibold text-[var(--color-emerald)]">
                      Database
                    </dd>
                  </div>
                </dl>
              </article>
            </div>

            {/* Column 3: Admin specialist recommendation */}
            <div className="flex flex-col gap-4 lg:pt-8">
              <article className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                    3. ADMIN ADVICE
                  </span>
                  <span className="rounded bg-[var(--color-cream)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-plum)]">
                    Advisory
                  </span>
                </div>
                <h3 className="mt-2 text-[19px] font-semibold leading-snug text-[var(--color-plum)]">
                  Suggested specialists
                </h3>
                <p className="mt-1 text-[12px] text-[var(--color-plum-muted)]">
                  Ranked advice for the admin—assignment is never automatic.
                </p>

                <ul className="mt-3 space-y-2 text-[12px]">
                  <li className="flex items-center justify-between rounded-lg border border-[var(--color-emerald)]/30 bg-[var(--color-cream)] px-2.5 py-2">
                    <div>
                      <p className="font-semibold text-[var(--color-plum)]">
                        1. Priya • Database
                      </p>
                      <p className="text-[11px] text-[var(--color-emerald)]">
                        Category match • Selected by admin
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-[family-name:var(--font-mono)] text-[11px] font-bold text-[var(--color-plum)]">
                      2 active
                    </span>
                  </li>
                  <li className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-2.5 py-1.5">
                    <div>
                      <p className="font-medium text-[var(--color-plum)]">
                        2. Aman • Database
                      </p>
                      <p className="text-[11px] text-[var(--color-plum-muted)]">
                        Category match
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                      4 active
                    </span>
                  </li>
                  <li className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-2.5 py-1.5">
                    <div>
                      <p className="font-medium text-[var(--color-plum)]">
                        3. Rahul • Payment Int.
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-[family-name:var(--font-mono)] text-[11px] text-[var(--color-plum-muted)]">
                      1 active
                    </span>
                  </li>
                </ul>
              </article>
            </div>

            {/* Column 4: Public resolution update */}
            <div className="flex flex-col gap-4 lg:pt-2">
              <article className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                    4. RESOLUTION UPDATE
                  </span>
                  <span className="rounded bg-[var(--color-emerald)] px-2 py-0.5 text-[11px] font-semibold text-white">
                    Resolved
                  </span>
                </div>
                <h3 className="mt-2 text-[19px] font-semibold leading-snug text-[var(--color-plum)]">
                  Public timeline update
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-plum-soft)]">
                  Priya identifies a saturated query pool using private internal
                  notes, applies a fix, and posts a clear public update for the
                  reporter.
                </p>
                <div className="mt-3 rounded-lg bg-[var(--color-cream)] p-2.5 text-[12px] text-[var(--color-plum)]">
                  <p className="font-semibold">Public update:</p>
                  <p className="mt-0.5 text-[var(--color-plum-soft)]">
                    “Checkout latency is resolved and verified.”
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border)] pt-2.5 text-[11px]">
                  <span className="font-semibold text-[var(--color-emerald)]">
                    SLA: Met (8h target)
                  </span>
                  <span className="text-[var(--color-plum-muted)]">
                    Internal notes withheld
                  </span>
                </div>
              </article>

              <div className="rounded-xl border border-[var(--color-border)] bg-white/75 px-4 py-3 text-[12px] text-[var(--color-plum-soft)]">
                Admin verifies fix and transitions ticket to{' '}
                <strong className="font-semibold text-[var(--color-plum)]">
                  Closed
                </strong>
                .
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
