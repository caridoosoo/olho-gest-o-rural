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
          'bg-muted text-foreground',
        dot: 'bg-[var(--color-cinza-500)]',
      },
      secondary: {
        badge:
          'bg-muted/70 text-muted-foreground',
        dot: 'bg-[var(--color-cinza-400)]',
      },
      success: {
        badge:
          'bg-primary/10 text-primary border border-primary/20',
        dot: 'bg-[var(--color-verde-500)]',
      },
      warning: {
        badge:
          'bg-amber-50 text-amber-900 border border-amber-200',
        dot: 'bg-[var(--color-dourado-500)]',
      },
      destructive: {
        badge:
          'bg-destructive/5 text-destructive border border-destructive/20',
        dot: 'bg-[var(--color-perigo-500)]',
      },
      info: {
        badge:
          'bg-sky-50 text-sky-900 border border-sky-200',
        dot: 'bg-[var(--color-info-500)]',
      },
      terra: {
        badge:
          'bg-orange-50 text-orange-900 border border-orange-200',
        dot: 'bg-[var(--color-terra-500)]',
      },
      dourado: {
        badge:
          'bg-amber-50 text-amber-900 border border-amber-200',
        dot: 'bg-[var(--color-dourado-500)]',
      },
      outline: {
        badge:
          'border border-border text-muted-foreground bg-transparent',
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
