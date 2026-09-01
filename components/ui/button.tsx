import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link' | 'terra';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className = '',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[var(--color-verde-700)] text-white hover:bg-[var(--color-verde-800)] focus-visible:ring-[var(--color-verde-600)] shadow-sm hover:shadow active:bg-[var(--color-verde-900)]',
      secondary:
        'bg-[var(--color-creme-300)] text-[var(--color-cinza-900)] hover:bg-[var(--color-creme-400)] focus-visible:ring-[var(--color-verde-600)] dark:bg-[var(--color-verde-850)] dark:text-[var(--color-creme-50)] dark:hover:bg-[var(--color-verde-800)]',
      outline:
        'border border-[var(--color-creme-400)] bg-transparent text-[var(--color-cinza-800)] hover:bg-[var(--color-creme-100)] focus-visible:ring-[var(--color-verde-600)] dark:border-[var(--color-verde-750)] dark:text-[var(--color-creme-100)] dark:hover:bg-[var(--color-verde-900)]',
      ghost:
        'bg-transparent text-[var(--color-cinza-700)] hover:bg-[var(--color-creme-200)] hover:text-[var(--color-cinza-900)] focus-visible:ring-[var(--color-verde-600)] dark:text-[var(--color-creme-200)] dark:hover:bg-[var(--color-verde-850)]',
      destructive:
        'bg-[var(--color-perigo-600)] text-white hover:bg-[var(--color-perigo-700)] focus-visible:ring-[var(--color-perigo-500)] shadow-sm hover:shadow',
      link: 'bg-transparent text-[var(--color-verde-700)] underline-offset-4 hover:underline p-0 h-auto font-medium dark:text-[var(--color-verde-300)]',
      terra:
        'bg-[var(--color-terra-600)] text-white hover:bg-[var(--color-terra-700)] focus-visible:ring-[var(--color-terra-500)] shadow-sm hover:shadow',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'text-xs px-3 py-1.5 gap-1.5 h-8',
      md: 'text-sm px-4 py-2 gap-2 h-10',
      lg: 'text-base px-6 py-3 gap-2.5 h-12 font-semibold',
      icon: 'h-10 w-10 p-2 justify-center',
    };

    const isInteractionDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isInteractionDisabled}
        aria-disabled={isInteractionDisabled}
        aria-busy={isLoading}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        {!isLoading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
