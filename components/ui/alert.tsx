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
      default: <Info className="w-5 h-5 text-muted-foreground shrink-0" />,
      info: <Info className="w-5 h-5 text-sky-700 shrink-0" />,
      success: <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />,
      warning: <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />,
      destructive: <AlertCircle className="w-5 h-5 text-destructive shrink-0" />,
    };

    const variants: Record<NonNullable<AlertProps['variant']>, string> = {
      default:
        'bg-muted/40 border-border text-foreground',
      info:
        'bg-sky-50 border-sky-200 text-sky-900',
      success:
        'bg-primary/5 border-primary/20 text-primary',
      warning:
        'bg-amber-50 border-amber-200 text-amber-900',
      destructive:
        'bg-destructive/5 border-destructive/20 text-destructive',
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
