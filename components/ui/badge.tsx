import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'secondary'
    | 'success'
    | 'warning'
    | 'destructive'
    | 'info'
    | 'terra'
    | 'dourado'
    | 'outline';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'default', size = 'md', dot = false, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center font-medium rounded-full transition-colors select-none';

    const variants: Record<NonNullable<BadgeProps['variant']>, { badge: string; dot: string }> = {
      default: {
        badge:
          'bg-[var(--olho-mist)] text-[var(--olho-ink-900)]',
        dot: 'bg-[var(--olho-ink-600)]',
      },
      secondary: {
        badge:
          'bg-[var(--olho-mist)]/70 text-[var(--olho-ink-600)]',
        dot: 'bg-[var(--olho-line)]',
      },
      success: {
        badge:
          'bg-[var(--olho-sage-200)] text-[var(--olho-pine-700)] border border-[var(--olho-sage-500)]/30',
        dot: 'bg-[var(--olho-pine-700)]',
      },
      warning: {
        badge:
          'bg-[#fff8e1] text-[#70430a] border border-[var(--olho-amber-500)]/30',
        dot: 'bg-[var(--olho-amber-500)]',
      },
      destructive: {
        badge:
          'bg-[#f8e5df] text-[var(--olho-clay-600)] border border-[var(--olho-clay-600)]/20',
        dot: 'bg-[var(--olho-clay-600)]',
      },
      info: {
        badge:
          'bg-[#e5f0f2] text-[#24515d] border border-[var(--olho-sky-600)]/30',
        dot: 'bg-[var(--olho-sky-600)]',
      },
      terra: {
        badge:
          'bg-[#fdf2e9] text-[#88522e] border border-[var(--olho-clay-600)]/30',
        dot: 'bg-[var(--olho-clay-600)]',
      },
      dourado: {
        badge:
          'bg-[#fff8e1] text-[#70430a] border border-[var(--olho-amber-500)]/30',
        dot: 'bg-[var(--olho-amber-500)]',
      },
      outline: {
        badge:
          'border border-[var(--olho-line)] text-[var(--olho-ink-600)] bg-transparent',
        dot: 'bg-[var(--olho-ink-600)]',
      },
    };

    const sizes: Record<NonNullable<BadgeProps['size']>, string> = {
      sm: 'text-[11px] px-2 py-0.5 gap-1',
      md: 'text-xs px-2.5 py-1 gap-1.5',
    };

    const currentVariant = variants[variant];

    return (
      <span
        ref={ref}
        role="status"
        className={`${baseStyles} ${currentVariant.badge} ${sizes[size]} ${className}`}
        {...props}
      >
        {dot && (
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${currentVariant.dot}`}
            aria-hidden="true"
          />
        )}
        <span>{children}</span>
      </span>
    );
  }
);

Badge.displayName = 'Badge';
