import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type, title, message, duration = 4000 }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const newToast: ToastItem = { id, type, title, message, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }

      return id;
    },
    [removeToast]
  );

  const success = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'success', title, message });
    },
    [addToast]
  );

  const error = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'error', title, message, duration: 6000 });
    },
    [addToast]
  );

  const warning = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'warning', title, message });
    },
    [addToast]
  );

  const info = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'info', title, message });
    },
    [addToast]
  );

  return (
    <ToastContext.Provider
      value={{ toasts, addToast, removeToast, success, error, warning, info }}
    >
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    // Return a fallback mock when not inside ToastProvider so tests or standalone usage don't crash
    return {
      toasts: [],
      addToast: () => '',
      removeToast: () => {},
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
    };
  }
  return context;
};

export interface ToastContainerProps {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      role="region"
      aria-label="Notificações do sistema"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onRemove={() => onRemove(toast.id)} />
      ))}
    </div>
  );
};

export const ToastCard: React.FC<{ toast: ToastItem; onRemove: () => void }> = ({
  toast,
  onRemove,
}) => {
  const icons: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle2 className="w-5 h-5 text-[var(--color-verde-600)] shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-[var(--color-perigo-500)] shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-[var(--color-dourado-500)] shrink-0" />,
    info: <Info className="w-5 h-5 text-[var(--color-info-600)] shrink-0" />,
  };

  const borders: Record<ToastType, string> = {
    success: 'border-l-4 border-l-[var(--color-verde-600)]',
    error: 'border-l-4 border-l-[var(--color-perigo-500)]',
    warning: 'border-l-4 border-l-[var(--color-dourado-500)]',
    info: 'border-l-4 border-l-[var(--color-info-600)]',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl bg-[var(--surface-card)] border border-[var(--color-creme-400)]/80 shadow-lg animate-slide-up text-[var(--color-cinza-900)] dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)] dark:text-[var(--color-creme-50)] ${borders[toast.type]}`}
    >
      {icons[toast.type]}
      <div className="flex-1 min-w-0 pr-1">
        <h4 className="text-sm font-semibold leading-tight">{toast.title}</h4>
        {toast.message && (
          <p className="text-xs text-[var(--color-cinza-600)] dark:text-[var(--color-creme-400)] mt-0.5 leading-normal">
            {toast.message}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="text-[var(--color-cinza-400)] hover:text-[var(--color-cinza-700)] dark:hover:text-[var(--color-creme-200)] transition-colors p-1 rounded-md"
        aria-label="Fechar notificação"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
