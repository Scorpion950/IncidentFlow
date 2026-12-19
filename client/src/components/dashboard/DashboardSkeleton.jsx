export default function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading dashboard analytics"
      className="space-y-6"
    >
      {/* Primary metric cards skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5"
          >
            <div className="h-3.5 w-24 rounded bg-[var(--color-cream)]" />
            <div className="mt-4 h-8 w-16 rounded bg-[var(--color-cream)]" />
            <div className="mt-3 h-3 w-32 rounded bg-[var(--color-cream)]" />
          </div>
        ))}
      </div>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-80 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 lg:col-span-7">
          <div className="h-4 w-44 rounded bg-[var(--color-cream)]" />
          <div className="mt-4 h-60 rounded-lg bg-[var(--color-cream)]/70" />
        </div>
        <div className="h-80 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 lg:col-span-5">
          <div className="h-4 w-36 rounded bg-[var(--color-cream)]" />
          <div className="mt-4 h-60 rounded-lg bg-[var(--color-cream)]/70" />
        </div>
      </div>

      {/* Attention and recent lists skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-64 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 lg:col-span-6">
          <div className="h-4 w-40 rounded bg-[var(--color-cream)]" />
          <div className="mt-4 space-y-2.5">
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
          </div>
        </div>
        <div className="h-64 rounded-xl border border-[var(--color-border)] bg-[var(--color-header)] p-5 lg:col-span-6">
          <div className="h-4 w-36 rounded bg-[var(--color-cream)]" />
          <div className="mt-4 space-y-2.5">
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
            <div className="h-12 rounded-lg bg-[var(--color-cream)]" />
          </div>
        </div>
      </div>
    </div>
  )
}
