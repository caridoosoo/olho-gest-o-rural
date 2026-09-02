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
      default: <Info className="w-5 h-5 text-[var(--olho-ink-600)] shrink-0" />,
      info: <Info className="w-5 h-5 text-[var(--olho-sky-600)] shrink-0" />,
      success: <CheckCircle2 className="w-5 h-5 text-[var(--olho-pine-700)] shrink-0" />,
      warning: <AlertTriangle className="w-5 h-5 text-[var(--olho-amber-500)] shrink-0" />,
      destructive: <AlertCircle className="w-5 w-5 text-[var(--olho-clay-600)] shrink-0" />,
    };

    const variants: Record<NonNullable<AlertProps['variant']>, string> = {
      default:
        'bg-[var(--olho-mist)]/40 border-[var(--olho-line)] text-[var(--olho-ink-900)]',
      info:
        'bg-[var(--olho-sky-600)]/10 border-[var(--olho-sky-600)]/30 text-[var(--olho-sky-600)]',
      success:
        'bg-[var(--olho-pine-700)]/5 border-[var(--olho-pine-700)]/20 text-[var(--olho-pine-700)]',
      warning:
        'bg-[var(--olho-amber-500)]/10 border-[var(--olho-amber-500)]/30 text-[var(--olho-amber-500)]',
      destructive:
        'bg-[var(--olho-clay-600)]/5 border-[var(--olho-clay-600)]/20 text-[var(--olho-clay-600)]',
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
