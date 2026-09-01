import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  addonLeft?: React.ReactNode;
  addonRight?: React.ReactNode;
  isPassword?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      type = 'text',
      label,
      error,
      helperText,
      addonLeft,
      addonRight,
      isPassword = false,
      id,
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-[var(--color-cinza-700)] dark:text-[var(--color-creme-200)]"
          >
            {label}
            {required && <span className="text-[var(--color-perigo-500)] ml-0.5">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          {addonLeft && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-[var(--color-cinza-400)] dark:text-[var(--color-creme-400)]">
              {addonLeft}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            type={inputType}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={`w-full rounded-lg border bg-[var(--surface-card)] text-sm text-[var(--color-cinza-900)] placeholder:text-[var(--color-cinza-400)] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[var(--color-creme-200)] dark:bg-[var(--surface-card)] dark:text-[var(--color-creme-50)] dark:placeholder:text-[var(--color-cinza-500)] ${
              addonLeft ? 'pl-10' : 'pl-3.5'
            } ${addonRight || isPassword ? 'pr-10' : 'pr-3.5'} ${
              error
                ? 'border-[var(--color-perigo-500)] focus:border-[var(--color-perigo-500)] focus:ring-[var(--color-perigo-500)]/30'
                : 'border-[var(--color-creme-400)] hover:border-[var(--color-creme-500)] focus:border-[var(--color-verde-600)] focus:ring-[var(--color-verde-600)]/25 dark:border-[var(--color-verde-750)] dark:hover:border-[var(--color-verde-600)]'
            } py-2.5 h-10 ${className}`}
            {...props}
          />

          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 text-[var(--color-cinza-400)] hover:text-[var(--color-cinza-600)] dark:hover:text-[var(--color-creme-200)] transition-colors focus:outline-none"
              aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          ) : (
            addonRight && (
              <div className="absolute right-3.5 flex items-center pointer-events-none text-[var(--color-cinza-400)] dark:text-[var(--color-creme-400)]">
                {addonRight}
              </div>
            )
          )}
        </div>

        {error && (
          <p id={errorId} role="alert" className="text-xs text-[var(--color-perigo-500)] font-medium">
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperId} className="text-xs text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
