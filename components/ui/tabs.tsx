import React, { createContext, useContext, useState, useCallback, useId } from 'react';

interface TabsContextType {
  value: string;
  onValueChange: (value: string) => void;
  orientation: 'horizontal' | 'vertical';
  baseId: string;
  firstTab: string | null;
  registerTab: (tabValue: string) => void;
  unregisterTab: (tabValue: string) => void;
}

const TabsContext = createContext<TabsContextType | undefined>(undefined);

export interface TabsProps extends React.HTMLAttributes<HTMLDivElement> {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
}

export const Tabs: React.FC<TabsProps> = ({
  defaultValue,
  value: controlledValue,
  onValueChange: controlledOnChange,
  orientation = 'horizontal',
  children,
  className = '',
  ...props
}) => {
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(defaultValue ?? '');
  const [tabsList, setTabsList] = useState<string[]>([]);
  const baseId = useId();

  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : uncontrolledValue;

  const registerTab = useCallback((tabVal: string) => {
    setTabsList((prev) => (prev.includes(tabVal) ? prev : [...prev, tabVal]));
  }, []);

  const unregisterTab = useCallback((tabVal: string) => {
    setTabsList((prev) => prev.filter((t) => t !== tabVal));
  }, []);

  const handleValueChange = useCallback(
    (newVal: string) => {
      if (!isControlled) {
        setUncontrolledValue(newVal);
      }
      controlledOnChange?.(newVal);
    },
    [isControlled, controlledOnChange]
  );

  const firstTab = tabsList.length > 0 ? tabsList[0] : null;

  return (
    <TabsContext.Provider
      value={{
        value: activeValue,
        onValueChange: handleValueChange,
        orientation,
        baseId,
        firstTab,
        registerTab,
        unregisterTab,
      }}
    >
      <div className={`w-full space-y-4 ${className}`} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
};

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
}

export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className = '', orientation: propOrientation, onKeyDown, ...props }, ref) => {
    const context = useContext(TabsContext);
    const orientation = propOrientation || context?.orientation || 'horizontal';

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented) return;

      const list = e.currentTarget;
      const tabs = Array.from(
        list.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])')
      );
      if (tabs.length === 0) return;

      const currentIndex = tabs.findIndex((tab) => tab === document.activeElement);
      if (currentIndex === -1) return;

      let nextIndex = currentIndex;
      const isHorizontal = orientation === 'horizontal';
      const isVertical = orientation === 'vertical';

      const nextKey = isHorizontal ? 'ArrowRight' : 'ArrowDown';
      const prevKey = isHorizontal ? 'ArrowLeft' : 'ArrowUp';

      if (e.key === nextKey || (isHorizontal && e.key === 'ArrowDown') || (isVertical && e.key === 'ArrowRight')) {
        e.preventDefault();
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (e.key === prevKey || (isHorizontal && e.key === 'ArrowUp') || (isVertical && e.key === 'ArrowLeft')) {
        e.preventDefault();
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (e.key === 'Home') {
        e.preventDefault();
        nextIndex = 0;
      } else if (e.key === 'End') {
        e.preventDefault();
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      const nextTab = tabs[nextIndex];
      if (nextTab) {
        nextTab.focus();
        nextTab.click();
      }
    };

    return (
      <div
        ref={ref}
        role="tablist"
        aria-orientation={orientation}
        onKeyDown={handleKeyDown}
        className={`inline-flex items-center justify-start rounded-xl bg-[var(--olho-mist)] p-1 text-[var(--olho-ink-600)] ${className}`}
        {...props}
      />
    );
  }
);
TabsList.displayName = 'TabsList';

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className = '', value, children, disabled, ...props }, ref) => {
    const context = useContext(TabsContext);
    if (!context) throw new Error('TabsTrigger must be used within Tabs');

    const { registerTab, unregisterTab, baseId } = context;

    React.useEffect(() => {
      if (!disabled) {
        registerTab(value);
        return () => unregisterTab(value);
      }
    }, [value, disabled, registerTab, unregisterTab]);

    const isSelected = context.value === value;
    const hasActiveTab = Boolean(context.value);
    const isFirstTab = context.firstTab === value;
    const isFocusable = isSelected || (!hasActiveTab && isFirstTab);

    const triggerId = `${baseId}-tab-${value}`;
    const panelId = `${baseId}-panel-${value}`;

    return (
      <button
        ref={ref}
        id={triggerId}
        type="button"
        role="tab"
        tabIndex={isFocusable ? 0 : -1}
        aria-selected={isSelected}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => context.onValueChange(value)}
        className={`inline-flex min-h-[36px] items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--olho-pine-700)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none ${
          isSelected
            ? 'bg-[var(--olho-paper-50)] text-[var(--olho-ink-900)] shadow-[var(--shadow-xs)]'
            : 'text-[var(--olho-ink-600)] hover:text-[var(--olho-ink-900)] hover:bg-[var(--olho-paper-50)]/60'
        } ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);
TabsTrigger.displayName = 'TabsTrigger';

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className = '', value, children, ...props }, ref) => {
    const context = useContext(TabsContext);
    if (!context) throw new Error('TabsContent must be used within Tabs');

    if (context.value !== value) return null;

    const triggerId = `${context.baseId}-tab-${value}`;
    const panelId = `${context.baseId}-panel-${value}`;

    return (
      <div
        ref={ref}
        id={panelId}
        role="tabpanel"
        aria-labelledby={triggerId}
        tabIndex={0}
        className={`focus-visible:outline-none animate-fade-in ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
TabsContent.displayName = 'TabsContent';
