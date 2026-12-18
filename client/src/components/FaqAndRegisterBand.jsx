import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FAQ_ITEMS } from '../data/homeContent'

export default function FaqAndRegisterBand() {
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id)

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id))
  }

  return (
    <>
      {/* FAQ disclosures */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="if-section-anchor py-16 sm:py-20"
      >
        <div className="if-container max-w-[820px]">
          <div className="text-center">
            <h2
              id="faq-heading"
              className="text-[38px] font-medium leading-tight text-[var(--color-plum)] sm:text-[52px]"
            >
              Frequently asked questions
            </h2>
            <p className="mt-3 text-[16px] text-[var(--color-plum-soft)]">
              Ready to report or triage an incident?{' '}
              <Link
                to="/register"
                className="font-semibold text-[var(--color-emerald)] underline underline-offset-4 hover:opacity-80"
              >
                Create an account
              </Link>{' '}
              or{' '}
              <Link
                to="/login"
                className="font-semibold text-[var(--color-plum)] underline underline-offset-4 hover:opacity-80"
              >
                sign in
              </Link>
              .
            </p>
          </div>

          <div className="mt-10 border-t border-[var(--color-border)]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id
              const panelId = `faq-panel-${item.id}`
              return (
                <div
                  key={item.id}
                  className="border-b border-[var(--color-border)]"
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left font-[family-name:var(--font-display)] text-[21px] font-semibold text-[var(--color-plum)] transition-opacity hover:opacity-80 sm:text-[23px]"
                    >
                      <span>{item.question}</span>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-[22px] font-normal text-[var(--color-plum)]"
                      >
                        {isOpen ? '×' : '+'}
                      </span>
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="pb-5 pr-8 text-[15px] leading-relaxed text-[var(--color-plum-soft)]"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Emerald registration panel */}
      <section
        aria-labelledby="register-panel-heading"
        className="pb-18 pt-4 sm:pb-24"
      >
        <div className="if-container">
          <div className="overflow-hidden rounded-2xl bg-[var(--color-emerald)] px-6 py-12 text-[var(--color-cream)] sm:px-12 sm:py-14">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-3">
                  <h2
                    id="register-panel-heading"
                    className="text-[36px] font-medium leading-[1.08] text-[var(--color-cream)] sm:text-[48px]"
                  >
                    Follow every issue cleanly
                  </h2>
                  <svg
                    width="34"
                    height="34"
                    viewBox="0 0 34 34"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0 text-[var(--color-cream)]"
                  >
                    <rect
                      x="4"
                      y="6"
                      width="26"
                      height="22"
                      rx="5"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M11 17L15 21L23 13"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[var(--color-cream)]/90 sm:text-[18px]">
                  Create a reporter account in seconds, check similar active
                  issues before submitting, and follow public updates through
                  resolution.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/register"
                    className="inline-flex h-12 items-center justify-center rounded-md bg-[var(--color-butter)] px-6 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-butter-hover)]"
                  >
                    Create account
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex h-12 items-center justify-center rounded-md border border-[var(--color-cream)]/35 px-6 font-[family-name:var(--font-sans)] text-[12px] font-bold uppercase tracking-[0.12em] text-[var(--color-cream)] transition-colors hover:bg-white/10"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[var(--color-cream)] p-4 text-[var(--color-plum)] shadow-md sm:-rotate-2">
                    <span className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum-muted)]">
                      PUBLIC REPORT
                    </span>
                    <p className="mt-1.5 font-[family-name:var(--font-display)] text-[17px] font-semibold leading-snug">
                      INC-A72F91 • Open
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--color-plum-soft)]">
                      Payment Gateway • Similar matches checked
                    </p>
                  </div>
                  <div className="mt-4 rounded-xl bg-[var(--color-peach)] p-4 text-[var(--color-plum)] shadow-md sm:rotate-2">
                    <span className="font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-emerald)]">
                      SLA OUTCOME
                    </span>
                    <p className="mt-1.5 font-[family-name:var(--font-display)] text-[17px] font-semibold leading-snug">
                      Target Met (8h)
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--color-plum-soft)]">
                      Verified &amp; logged in timeline
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
