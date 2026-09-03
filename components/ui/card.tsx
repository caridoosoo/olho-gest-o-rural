import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outline' | 'interactive' | 'glass';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', variant = 'default', tabIndex, onKeyDown, children, ...props }, ref) => {
    const baseStyles = 'rounded-2xl text-[var(--olho-ink-900)] transition-[border-color,box-shadow,transform] duration-200';

    const variants: Record<NonNullable<CardProps['variant']>, string> = {
      default:
        'border border-[var(--olho-line)] bg-[var(--surface-card)] shadow-none',
      elevated:
        'border border-[var(--olho-line)] bg-[var(--surface-card)] shadow-md',
      outline:
        'border border-[var(--olho-line)] bg-transparent',
      interactive:
        'cursor-pointer border border-[var(--olho-line)] bg-[var(--surface-card)] hover:-translate-y-0.5 hover:border-[var(--olho-pine-600)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
      glass:
        'border border-[var(--olho-line)]/60 bg-[var(--surface-card)]/80 backdrop-blur-sm shadow-sm',
    };

    const isInteractive = variant === 'interactive';
    const computedTabIndex = tabIndex ?? (isInteractive ? 0 : undefined);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (isInteractive && !e.defaultPrevented && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        (e.currentTarget as HTMLElement).click();
      }
    };

    return (
      <div
        ref={ref}
        tabIndex={computedTabIndex}
        onKeyDown={handleKeyDown}
        role={isInteractive ? (props.role ?? 'button') : props.role}
        className={`${baseStyles} ${variants[variant]} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`flex flex-col space-y-1.5 p-5 md:p-6 ${className}`} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', children, ...props }, ref) => (
    <h3
      ref={ref}
      className={`text-lg font-semibold leading-tight tracking-tight text-[var(--olho-ink-900)] ${className}`}
      {...props}
    >
      {children}
    </h3>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className = '', children, ...props }, ref) => (
    <p
      ref={ref}
      className={`text-sm text-[var(--olho-ink-600)] ${className}`}
      {...props}
    >
      {children}
    </p>
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`p-5 md:p-6 pt-0 md:pt-0 ${className}`} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div
      ref={ref}
      className={`mt-auto flex items-center border-t border-[var(--olho-line)] p-5 pt-0 md:p-6 md:pt-0 ${className}`}
      {...props}
    />
  )
);
CardFooter.displayName = 'CardFooter';
