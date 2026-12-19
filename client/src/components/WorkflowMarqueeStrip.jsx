import { useState } from 'react'

function StageSequence({ items, sequenceKeyPrefix }) {
  return (
    <>
      {items.map((stage) => (
        <span
          key={`${sequenceKeyPrefix}-${stage}`}
          className="inline-flex shrink-0 items-center gap-6 pr-6 font-[family-name:var(--font-display)] text-[22px] font-semibold whitespace-nowrap text-[var(--color-plum)] sm:gap-7 sm:pr-7 sm:text-[30px]"
        >
          <span>{stage}</span>
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-[var(--color-plum)]/65"
          />
        </span>
      ))}
    </>
  )
}

export default function WorkflowMarqueeStrip({ stages }) {
  const [paused, setPaused] = useState(false)
  const items =
    Array.isArray(stages) && stages.length > 0
      ? stages
      : ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopened']

  return (
    <section
      aria-label="Incident lifecycle workflow stages"
      className="if-blush-band-wrap"
    >
      <div className="if-blush-band">
        {/* Reduced-motion fallback: static centered sequence */}
        <div className="hidden motion-reduce:block">
          <div className="if-container flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center">
            {items.map((stage, index) => (
              <span
                key={`static-${stage}`}
                className="inline-flex items-center gap-5 font-[family-name:var(--font-display)] text-[22px] font-semibold text-[var(--color-plum)] sm:gap-6 sm:text-[30px]"
              >
                <span>{stage}</span>
                {index < items.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--color-plum)]/65"
                  />
                ) : null}
              </span>
            ))}
          </div>
        </div>

        {/* Continuous seamless horizontal marquee */}
        <div className="motion-reduce:hidden">
          <div
            tabIndex={0}
            aria-label="Scrolling incident workflow stages; hover or focus to pause"
            className="if-marquee-viewport"
          >
            <div
              className={`if-marquee-track ${paused ? 'if-marquee-track--paused' : ''}`}
            >
              {/* Half A: first group exposed to screen readers, repeat groups hidden */}
              <div className="flex shrink-0 items-center">
                <div className="flex shrink-0 items-center">
                  <StageSequence items={items} sequenceKeyPrefix="a0" />
                </div>
                <div aria-hidden="true" className="flex shrink-0 items-center">
                  <StageSequence items={items} sequenceKeyPrefix="a1" />
                  <StageSequence items={items} sequenceKeyPrefix="a2" />
                  <StageSequence items={items} sequenceKeyPrefix="a3" />
                </div>
              </div>

              {/* Half B: identical duplicate half for seamless -50% loop */}
              <div aria-hidden="true" className="flex shrink-0 items-center">
                <StageSequence items={items} sequenceKeyPrefix="b0" />
                <StageSequence items={items} sequenceKeyPrefix="b1" />
                <StageSequence items={items} sequenceKeyPrefix="b2" />
                <StageSequence items={items} sequenceKeyPrefix="b3" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="if-container mt-3 flex justify-end motion-reduce:hidden">
        <button
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused((prev) => !prev)}
          className="inline-flex h-7 items-center rounded border border-[var(--color-border-strong)] bg-[var(--color-header)] px-2.5 font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-plum)] transition-colors hover:bg-[var(--color-peach)]/45"
        >
          {paused ? 'Resume workflow strip' : 'Pause workflow strip'}
        </button>
      </div>
    </section>
  )
}
