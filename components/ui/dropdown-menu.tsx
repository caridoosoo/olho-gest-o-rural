import React, { createContext, useContext, useState, useRef, useEffect } from 'react';

interface DropdownContextType {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  closeMenu: () => void;
}

const DropdownContext = createContext<DropdownContextType | undefined>(undefined);

export const DropdownMenu: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => setIsOpen(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <DropdownContext.Provider value={{ isOpen, setIsOpen, closeMenu }}>
      <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

export const DropdownMenuTrigger: React.FC<{
  children: React.ReactNode;
  asChild?: boolean;
  className?: string;
}> = ({ children, className = '' }) => {
  const context = useContext(DropdownContext);
  if (!context) throw new Error('DropdownMenuTrigger must be used within DropdownMenu');

  return (
    <div
      onClick={() => context.setIsOpen((prev) => !prev)}
      className={`inline-flex cursor-pointer ${className}`}
      aria-haspopup="true"
      aria-expanded={context.isOpen}
    >
      {children}
    </div>
  );
};

export interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
  align?: 'left' | 'right';
  width?: string;
}

export const DropdownMenuContent: React.FC<DropdownMenuContentProps> = ({
  children,
  align = 'right',
  width = 'w-56',
  className = '',
  ...props
}) => {
  const context = useContext(DropdownContext);
  if (!context) throw new Error('DropdownMenuContent must be used within DropdownMenu');

  if (!context.isOpen) return null;

  const alignClass = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div
      role="menu"
      className={`absolute ${alignClass} z-50 mt-2 ${width} rounded-xl bg-[var(--surface-card)] p-1.5 shadow-lg border border-[var(--color-creme-400)]/80 animate-slide-down focus:outline-none dark:bg-[var(--surface-card)] dark:border-[var(--color-verde-750)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export interface DropdownMenuItemProps extends React.HTMLAttributes<HTMLDivElement> {
  disabled?: boolean;
  destructive?: boolean;
  icon?: React.ReactNode;
}

export const DropdownMenuItem: React.FC<DropdownMenuItemProps> = ({
  children,
  disabled = false,
  destructive = false,
  icon,
  className = '',
  onClick,
  ...props
}) => {
  const context = useContext(DropdownContext);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    onClick?.(e);
    context?.closeMenu();
  };

  return (
    <div
      role="menuitem"
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer transition-colors duration-150 select-none ${
        disabled
          ? 'opacity-50 pointer-events-none cursor-not-allowed text-[var(--color-cinza-400)]'
          : destructive
          ? 'text-[var(--color-perigo-600)] hover:bg-[var(--color-perigo-50)] dark:text-[var(--color-perigo-400)] dark:hover:bg-red-950/40'
          : 'text-[var(--color-cinza-700)] hover:bg-[var(--color-creme-200)] hover:text-[var(--color-cinza-900)] dark:text-[var(--color-creme-200)] dark:hover:bg-[var(--color-verde-850)] dark:hover:text-[var(--color-creme-50)]'
      } ${className}`}
      {...props}
    >
      {icon && <span className="w-4 h-4 shrink-0 text-current">{icon}</span>}
      <span className="flex-1 truncate">{children}</span>
    </div>
  );
};

export const DropdownMenuSeparator: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`my-1 h-px bg-[var(--color-creme-300)]/80 dark:bg-[var(--color-verde-850)] ${className}`}
    role="separator"
  />
);

export const DropdownMenuLabel: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div
    className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-cinza-500)] dark:text-[var(--color-creme-400)] ${className}`}
  >
    {children}
  </div>
);
