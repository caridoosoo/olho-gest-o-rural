import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className = '',
      label,
      error,
      helperText,
      options,
      placeholder,
      id,
      disabled,
      required,
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold text-[var(--color-cinza-700)] dark:text-[var(--color-creme-200)]"
          >
            {label}
            {required && <span className="text-[var(--color-perigo-500)] ml-0.5">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={`w-full appearance-none rounded-lg border bg-[var(--surface-card)] text-sm text-[var(--color-cinza-900)] transition-colors duration-200 pl-3.5 pr-10 py-2.5 h-10 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[var(--color-creme-200)] dark:bg-[var(--surface-card)] dark:text-[var(--color-creme-50)] ${
              error
                ? 'border-[var(--color-perigo-500)] focus:border-[var(--color-perigo-500)] focus:ring-[var(--color-perigo-500)]/30'
                : 'border-[var(--color-creme-400)] hover:border-[var(--color-creme-500)] focus:border-[var(--color-verde-600)] focus:ring-[var(--color-verde-600)]/25 dark:border-[var(--color-verde-750)] dark:hover:border-[var(--color-verde-600)]'
            } ${className}`}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div className="absolute right-3.5 pointer-events-none text-[var(--color-cinza-400)] dark:text-[var(--color-creme-400)]">
            <ChevronDown className="w-4 h-4" />
          </div>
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

Select.displayName = 'Select';
