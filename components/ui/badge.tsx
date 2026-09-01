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
          'bg-[var(--color-creme-300)] text-[var(--color-cinza-800)] dark:bg-[var(--color-verde-850)] dark:text-[var(--color-creme-100)]',
        dot: 'bg-[var(--color-cinza-500)]',
      },
      secondary: {
        badge:
          'bg-[var(--color-creme-200)] text-[var(--color-cinza-700)] dark:bg-[var(--color-verde-900)] dark:text-[var(--color-creme-200)]',
        dot: 'bg-[var(--color-cinza-400)]',
      },
      success: {
        badge:
          'bg-[var(--color-verde-50)] text-[var(--color-verde-800)] border border-[var(--color-verde-200)]/60 dark:bg-[var(--color-verde-900)] dark:text-[var(--color-verde-300)] dark:border-[var(--color-verde-700)]/60',
        dot: 'bg-[var(--color-verde-500)]',
      },
      warning: {
        badge:
          'bg-[var(--color-dourado-100)] text-[var(--color-dourado-900)] border border-[var(--color-dourado-300)]/60 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
        dot: 'bg-[var(--color-dourado-500)]',
      },
      destructive: {
        badge:
          'bg-[var(--color-perigo-50)] text-[var(--color-perigo-700)] border border-[var(--color-perigo-100)] dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60',
        dot: 'bg-[var(--color-perigo-500)]',
      },
      info: {
        badge:
          'bg-[var(--color-info-50)] text-[var(--color-info-700)] border border-[var(--color-info-100)] dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
        dot: 'bg-[var(--color-info-500)]',
      },
      terra: {
        badge:
          'bg-[var(--color-terra-100)] text-[var(--color-terra-900)] border border-[var(--color-terra-200)] dark:bg-stone-900 dark:text-[var(--color-terra-300)] dark:border-[var(--color-terra-700)]',
        dot: 'bg-[var(--color-terra-500)]',
      },
      dourado: {
        badge:
          'bg-[var(--color-dourado-50)] text-[var(--color-dourado-900)] border border-[var(--color-dourado-300)] dark:bg-amber-950/40 dark:text-amber-200',
        dot: 'bg-[var(--color-dourado-500)]',
      },
      outline: {
        badge:
          'border border-[var(--color-creme-400)] text-[var(--color-cinza-700)] bg-transparent dark:border-[var(--color-verde-750)] dark:text-[var(--color-creme-200)]',
        dot: 'bg-[var(--color-cinza-500)]',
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
