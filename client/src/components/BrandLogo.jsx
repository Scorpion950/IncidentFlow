export function IncidentFlowLogoMark({
  size = 32,
  className = 'shrink-0',
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Left curved outer crescent ribbon (Emerald) */}
      <path
        d="M32.5 10.5C20 11 13.5 21 13.5 32C13.5 43 20 53 32.5 53.5C24 49.5 20.5 41.5 20.5 32C20.5 22.5 24 14.5 32.5 10.5Z"
        fill="#065F4D"
      />

      {/* Three curved trailing elements on the left */}
      <path
        d="M14.4 23.2C10 20.8 7.5 17.5 6.4 14C8.2 16.5 10.8 18.2 15.2 19.6Z"
        fill="#065F4D"
      />
      <path
        d="M11.6 32.8C7.8 29.8 6.1 26.2 5.6 22.4C7.2 25 9 27.2 12.1 29.2Z"
        fill="#065F4D"
      />
      <path
        d="M14.8 46.2C9.8 44.2 7.1 39.8 6.2 34.4C8 37.8 10.6 40.6 15.8 42.4Z"
        fill="#065F4D"
      />

      {/* Right circular ring upper-right & lower-right arcs (Deep Plum) */}
      <path
        d="M32.5 10.5C39.2 10.8 45.2 13.6 48.8 18.2C44 16.4 39.5 16.5 34.5 18.2C33.8 14.8 33.1 12.3 32.5 10.5Z"
        fill="#38002D"
      />
      <path
        d="M47.8 41.4C44.8 49.2 39.2 53.3 32.5 53.5C36.9 50.2 39.9 46.3 41.4 41.9C43.7 41.5 45.8 41.3 47.8 41.4Z"
        fill="#38002D"
      />

      {/* Three flowing horizontal wave bands sweeping rightward (Deep Plum) */}
      <path
        d="M24.2 22.8C33.2 18.2 44.8 13.8 53 19.8C56 22 57.6 25.2 58.2 28.4C55.4 23.8 50.8 20.6 44.4 21.2C37.6 21.8 30.8 25.2 24.4 27.6C23.9 26 23.9 24.3 24.2 22.8Z"
        fill="#38002D"
      />
      <path
        d="M23.5 30.4C33 26.2 44.8 21.8 53.4 27.6C56.4 29.6 58 32.8 58.5 36.2C55.6 31.4 51 28.4 44.4 29C37.4 29.6 30.4 33 23.8 35.4C23.4 33.7 23.3 32 23.5 30.4Z"
        fill="#38002D"
      />
      <path
        d="M24.4 38C33.4 34 44.8 29.8 53 35.4C56 37.4 57.5 40.6 58 43.8C55.2 39.2 50.6 36.2 44.2 36.8C37.4 37.4 30.6 40.6 24.8 42.8C24.4 41.2 24.2 39.6 24.4 38Z"
        fill="#38002D"
      />
    </svg>
  )
}

export default function BrandLogo({
  size = 'md',
  className = '',
}) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 38 : 34
  const textClass =
    size === 'sm'
      ? 'text-[20px]'
      : size === 'lg'
        ? 'text-[25px]'
        : 'text-[22px]'

  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${className}`}>
      <IncidentFlowLogoMark size={iconSize} />
      <span
        className={`font-[family-name:var(--font-display)] ${textClass} font-bold tracking-[-0.015em] text-[var(--color-plum)]`}
      >
        IncidentFlow
      </span>
    </span>
  )
}
