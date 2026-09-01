import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showCloseButton?: boolean;
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'lg',
  showCloseButton = true,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const descId = React.useId();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog container */}
      <div
        ref={dialogRef}
        className={`relative w-full ${maxWidths[maxWidth]} bg-[var(--surface-card)] border border-[var(--color-creme-400)]/80 rounded-2xl shadow-xl z-10 my-8 overflow-hidden animate-slide-up dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)]`}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-5 md:p-6 pb-4 border-b border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)]">
            <div className="space-y-1">
              {title && (
                <h3
                  id={titleId}
                  className="text-lg font-semibold text-[var(--color-cinza-900)] dark:text-[var(--color-creme-50)]"
                >
                  {title}
                </h3>
              )}
              {description && (
                <p
                  id={descId}
                  className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)]"
                >
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--color-cinza-500)] hover:text-[var(--color-cinza-800)] hover:bg-[var(--color-creme-200)] dark:text-[var(--color-creme-400)] dark:hover:text-[var(--color-creme-100)] dark:hover:bg-[var(--color-verde-850)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-verde-600)]"
                aria-label="Fechar janela modal"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Content Body */}
        <div className="p-5 md:p-6">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-3 p-5 md:p-6 pt-4 border-t border-[var(--color-creme-300)]/60 dark:border-[var(--color-verde-850)] bg-[var(--surface-secondary)]/30 dark:bg-[var(--color-verde-950)]/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
