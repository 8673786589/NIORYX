import { useId, type InputHTMLAttributes } from 'react'
import { cn } from './cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Every input needs a visible label (also read by screen readers). */
  label: string
  hint?: string
  error?: string
}

export function Input({ label, hint, error, id, className, ...rest }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-fg-2">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={cn(
          'h-11 rounded-md border bg-surface-2 px-3 font-sans text-base text-fg outline-none',
          'placeholder:text-fg-3 transition-[border-color,box-shadow] duration-(--duration-fast)',
          'focus:border-signal focus:shadow-glow-signal',
          'disabled:cursor-not-allowed disabled:opacity-50',
          error ? 'border-danger' : 'border-line-strong'
        )}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="m-0 text-xs text-fg-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="m-0 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
