import { useState } from 'react'

export default function PasswordField({
  id,
  name = 'password',
  label = 'Password',
  value,
  onChange,
  autoComplete,
  error,
  helperText,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false)
  const errorId = error ? `${id}-error` : undefined
  const helperId = helperText ? `${id}-helper` : undefined
  const describedBy =
    [helperId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="block font-[family-name:var(--font-mono)] text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-plum)]"
      >
        {label}
      </label>

      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`w-full rounded-md border bg-white py-2.5 pl-3.5 pr-11 text-[15px] text-[var(--color-plum)] placeholder:text-[var(--color-plum-muted)]/70 disabled:cursor-not-allowed disabled:opacity-60 ${
            error
              ? 'border-[#9E1C35]'
              : 'border-[var(--color-border-strong)] focus:border-[var(--color-emerald)]'
          }`}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 w-8 items-center justify-center rounded text-[var(--color-plum-muted)] transition-colors hover:text-[var(--color-plum)] disabled:opacity-50"
        >
          {visible ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 3L21 21M10.584 10.587A2 2 0 0 0 13.414 13.416M9.363 5.365A9.466 9.466 0 0 1 12 5C16.667 5 20.333 8.333 22 12C21.224 13.707 20.068 15.222 18.637 16.43M6.612 6.612C4.698 7.988 3.168 9.832 2 12C3.667 15.667 7.333 19 12 19C13.768 19 15.421 18.522 16.874 17.688"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M2 12C3.667 8.333 7.333 5 12 5C16.667 5 20.333 8.333 22 12C20.333 15.667 16.667 19 12 19C7.333 19 3.667 15.667 2 12Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="12"
                cy="12"
                r="3"
                stroke="currentColor"
                strokeWidth="1.8"
              />
            </svg>
          )}
        </button>
      </div>

      {helperText && (
        <p
          id={helperId}
          className="mt-1.5 text-[12px] text-[var(--color-plum-muted)]"
        >
          {helperText}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-[13px] font-medium text-[#9E1C35]"
        >
          {error}
        </p>
      )}
    </div>
  )
}
