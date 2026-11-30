import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn, focusRing } from './cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const variants: Record<Variant, string> = {
  primary: 'bg-gold text-on-accent hover:bg-gold-strong',
  secondary: 'bg-surface-2 text-fg border border-line-strong hover:bg-surface-3',
  ghost: 'bg-transparent text-fg-2 hover:text-fg hover:bg-surface-2',
  danger: 'bg-transparent text-danger border border-danger/50 hover:bg-danger/10',
}

// md is 44px tall: the minimum comfortable touch target.
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-base gap-2',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-sans font-medium whitespace-nowrap cursor-pointer',
        'transition-colors duration-(--duration-fast) ease-out',
        'disabled:cursor-not-allowed disabled:opacity-50',
        focusRing,
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="size-4 rounded-full border-2 border-current border-r-transparent animate-spin"
        />
      ) : (
        icon
      )}
      {children}
    </button>
  )
}
