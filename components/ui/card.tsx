import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outline' | 'interactive' | 'glass';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', variant = 'default', children, ...props }, ref) => {
    const baseStyles = 'rounded-2xl transition-all duration-200 text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]';

    const variants: Record<NonNullable<CardProps['variant']>, string> = {
      default:
        'bg-[var(--surface-card)] border border-[var(--color-creme-400)]/80 shadow-xs dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]/50',
      elevated:
        'bg-[var(--surface-card)] border border-[var(--color-creme-400)]/50 shadow-md hover:shadow-lg dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]/60',
      outline:
        'bg-transparent border border-[var(--color-creme-400)] dark:border-[var(--color-verde-750)]',
      interactive:
        'bg-[var(--surface-card)] border border-[var(--color-creme-400)]/80 shadow-xs hover:border-[var(--color-verde-500)]/60 hover:shadow-md hover:-translate-y-0.5 cursor-pointer dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]/60 dark:hover:border-[var(--color-verde-400)]',
      glass:
        'glass-panel shadow-sm',
    };

    return (
      <div
        ref={ref}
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
      className={`text-lg font-semibold leading-tight tracking-tight text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)] ${className}`}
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
      className={`text-sm text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] ${className}`}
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
      className={`flex items-center p-5 md:p-6 pt-0 md:pt-0 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] mt-auto ${className}`}
      {...props}
    />
  )
);
CardFooter.displayName = 'CardFooter';
