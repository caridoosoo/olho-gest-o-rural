import React from 'react';
import { AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'info';
  icon?: React.ReactNode;
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className = '', variant = 'default', icon, children, ...props }, ref) => {
    const isError = variant === 'destructive';
    const role = isError ? 'alert' : 'status';
    const ariaLive = isError ? 'assertive' : 'polite';

    const defaultIcons: Record<NonNullable<AlertProps['variant']>, React.ReactNode> = {
      default: <Info className="w-5 h-5 text-[var(--color-cinza-700)] shrink-0" />,
      info: <Info className="w-5 h-5 text-[var(--color-info-600)] shrink-0" />,
      success: <CheckCircle2 className="w-5 h-5 text-[var(--color-verde-600)] shrink-0" />,
      warning: <AlertTriangle className="w-5 h-5 text-[var(--color-dourado-500)] shrink-0" />,
      destructive: <AlertCircle className="w-5 h-5 text-[var(--color-perigo-500)] shrink-0" />,
    };

    const variants: Record<NonNullable<AlertProps['variant']>, string> = {
      default:
        'bg-[var(--surface-secondary)]/50 border-[var(--color-creme-400)] text-[var(--color-cinza-900)] dark:bg-[var(--color-verde-950)]/40 dark:border-[var(--color-verde-850)] dark:text-[var(--color-creme-50)]',
      info:
        'bg-[var(--color-info-50)] border-[var(--color-info-100)] text-[var(--color-info-700)] dark:bg-sky-950/40 dark:border-sky-800/60 dark:text-sky-200',
      success:
        'bg-[var(--color-verde-50)] border-[var(--color-verde-200)] text-[var(--color-verde-900)] dark:bg-[var(--color-verde-900)]/40 dark:border-[var(--color-verde-700)] dark:text-[var(--color-verde-200)]',
      warning:
        'bg-[var(--color-dourado-50)] border-[var(--color-dourado-200)] text-[var(--color-dourado-900)] dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-200',
      destructive:
        'bg-[var(--color-perigo-50)] border-[var(--color-perigo-100)] text-[var(--color-perigo-700)] dark:bg-red-950/40 dark:border-red-800/60 dark:text-red-200',
    };

    const renderedIcon = icon !== undefined ? icon : defaultIcons[variant];

    return (
      <div
        ref={ref}
        role={role}
        aria-live={ariaLive}
        className={`relative flex items-start gap-3 rounded-xl border p-4 text-sm ${variants[variant]} ${className}`}
        {...props}
      >
        {renderedIcon}
        <div className="flex-1 min-w-0 space-y-1">{children}</div>
      </div>
    );
  }
);
Alert.displayName = 'Alert';

export const AlertTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', children, ...props }, ref) => (
    <h5
      ref={ref}
      className={`font-semibold leading-tight tracking-tight text-sm ${className}`}
      {...props}
    >
      {children}
    </h5>
  )
);
AlertTitle.displayName = 'AlertTitle';

export const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className = '', children, ...props }, ref) => (
  <div ref={ref} className={`text-xs opacity-90 leading-relaxed ${className}`} {...props}>
    {children}
  </div>
));
AlertDescription.displayName = 'AlertDescription';
