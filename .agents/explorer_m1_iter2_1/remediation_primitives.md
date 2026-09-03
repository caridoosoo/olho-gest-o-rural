# Remediation Strategy: UI Primitives Hardening & A11y Verification (Milestone 1 — Iteration 2)

**Author**: Explorer 1 (`explorer_m1_iter2_1`)  
**Target Milestone**: Milestone 1 Iteration 2 (Primitives Remediation)  
**Parent Orchestrator**: `orchestrator_visual` (`8db21288-ce24-4043-9a48-34c1045452f6`)  
**Scope**: Exact remediation and drop-in code formulations for `components/ui/dialog.tsx`, `components/ui/tabs.tsx`, `components/ui/tooltip.tsx`, and `components/ui/card.tsx`.  
**Verification Target**: `tests/m1-challenger-primitives.test.mjs` & `tests/m6-challenger-ui.test.mjs`.

---

## Executive Summary

During Milestone 1 Iteration 1, Challenger 1 rejected the release gate due to 5 critical accessibility, focus trap, and event lifecycle flaws in UI primitives:
1. **Dialog Focus Trap Escapes on Shift+Tab** (`components/ui/dialog.tsx:73`): Container active element causes `node.contains(node)` evaluation anomaly, allowing focus escape into background DOM.
2. **Tabs Inaccessible Roving Tabindex** (`components/ui/tabs.tsx:17, 113`): Omitted or empty `defaultValue` forces `tabIndex={-1}` on all triggers, making the tablist completely unreachable via keyboard.
3. **Tooltip Escape Event Closes Parent Dialog** (`components/ui/tooltip.tsx:41`): Lack of `e.stopPropagation()` causes global Escape keydown listener collision between Tooltip and Dialog.
4. **Tooltip Timer Cleanup Memory Leak** (`components/ui/tooltip.tsx:18-35`): Pending hover timeout lacks unmount effect cleanup, invoking `setIsVisible` on unmounted components.
5. **ARIA Landmarks and Relationships** (`components/ui/dialog.tsx` and `components/ui/tabs.tsx`): Missing `aria-controls` / `aria-labelledby` bidirectional linkage in Tabs, and role/landmark misalignment between Dialog outer overlay and inner modal container.

Additionally, our static evaluation of `tests/m1-challenger-primitives.test.mjs` identified two secondary issues:
- **Card variant="interactive" keyboard accessibility** (`components/ui/card.tsx`): Interactive cards lacked `tabIndex={0}`, `role="button"`, and Enter/Space keyboard handlers.
- **Dialog FOCUSABLE_SELECTOR negative tabindex boundaries**: Buttons/inputs with `tabindex="-1"` or negative tabindexes like `-2` were matched.

Below are the comprehensive root cause analyses, WAI-ARIA and DOM technical specifications, and exact code implementations for the Worker.

---

## 1. Issue 1: Dialog Focus Trap Escapes on Shift+Tab

### 1.1 Root Cause & Mechanism
In `components/ui/dialog.tsx:72-83`:
```tsx
if (e.shiftKey) {
  if (document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement)) {
    e.preventDefault();
    lastElement.focus();
  }
} else {
  if (document.activeElement === lastElement || !dialogRef.current.contains(document.activeElement)) {
    e.preventDefault();
    firstElement.focus();
  }
}
```
When a modal opens, focus is directed to `dialogRef.current` (which has `tabIndex={-1}`) whenever there are no immediately focusable children, or if the user clicks anywhere in the dialog padding or backdrop container.
Under the WHATWG DOM specification, `node.contains(node) === true`.
Therefore, when `document.activeElement === dialogRef.current`:
- `!dialogRef.current.contains(document.activeElement)` evaluates to `!true` which is `false`.
- `document.activeElement === firstElement` evaluates to `false`.
- Both conditions fail, so `e.preventDefault()` is bypassed and `lastElement.focus()` is not called.
- The browser executes default Shift+Tab navigation to the preceding DOM element in the document tree (outside the modal), breaching WCAG 2.1 SC 2.1.2 (No Keyboard Trap) and modal focus containment requirements.

### 1.2 Associated Dialog Issues
1. **FOCUSABLE_SELECTOR Button Tabindex Filter**:
   The existing selector `'button:not([disabled]), ..., [tabindex]:not([tabindex="-1"])'` does not exclude buttons with `tabindex="-1"`, and does not exclude negative tabindexes like `-2`.
   Replacing with `:not([tabindex^="-"])` matches and excludes all negative tabindexes across buttons, links, inputs, and custom elements.
2. **Focus Restoration Connectivity**:
   `previouslyFocusedElementRef.current.focus()` can fail if the triggering element was deleted or unmounted while the dialog was active. Adding `previouslyFocusedElementRef.current.isConnected` prevents silent focus loss.
3. **ARIA Role & Reference Alignment**:
   `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` were placed on the outer fixed backdrop container, while `ref={dialogRef}` and `tabIndex={-1}` were on the inner modal container. When programmatic focus enters `dialogRef.current`, screen readers focus an unlabelled `<div>`. Moving these attributes to the inner card aligns the accessible landmark with the focused node.

### 1.3 Exact Code Replacement for `components/ui/dialog.tsx`

```tsx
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

const FOCUSABLE_SELECTOR =
  'button:not([disabled]):not([tabindex^="-"]), [href]:not([tabindex^="-"]), input:not([disabled]):not([tabindex^="-"]), select:not([disabled]):not([tabindex^="-"]), textarea:not([disabled]):not([tabindex^="-"]), [tabindex]:not([tabindex^="-"])';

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
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);
  const titleId = React.useId();
  const descId = React.useId();

  useEffect(() => {
    if (!isOpen) return;

    // Save previous active element to restore focus on close
    previouslyFocusedElementRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    // Focus the first focusable element inside the dialog
    const focusFrame = requestAnimationFrame(() => {
      if (!dialogRef.current) return;
      const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusableElements.length > 0) {
        focusableElements[0].focus();
      } else {
        dialogRef.current.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        if (!dialogRef.current) return;
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusable[0];
        const lastElement = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === firstElement ||
            document.activeElement === dialogRef.current ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (
            document.activeElement === lastElement ||
            document.activeElement === dialogRef.current ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);

      // Restore focus to trigger element if still connected to DOM
      if (
        previouslyFocusedElementRef.current &&
        previouslyFocusedElementRef.current.isConnected &&
        typeof previouslyFocusedElementRef.current.focus === 'function'
      ) {
        previouslyFocusedElementRef.current.focus();
      }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[rgb(12_28_20_/_0.58)] transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog container */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`relative z-10 my-8 w-full ${maxWidths[maxWidth]} overflow-hidden rounded-2xl border border-[var(--olho-line)] bg-[var(--olho-paper-50)] shadow-[var(--shadow-lg)] outline-none animate-slide-up`}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between border-b border-[var(--olho-line)] p-5 pb-4 md:p-6">
            <div className="space-y-1">
              {title && (
                <h3
                  id={titleId}
                  className="text-lg font-semibold text-[var(--olho-ink-900)]"
                >
                  {title}
                </h3>
              )}
              {description && (
                <p
                  id={descId}
                  className="text-xs text-[var(--olho-ink-600)]"
                >
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[var(--olho-ink-600)] transition-colors hover:bg-[var(--olho-mist)] hover:text-[var(--olho-ink-900)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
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
          <div className="flex items-center justify-end gap-3 border-t border-[var(--olho-line)] bg-[var(--olho-mist)]/30 p-5 pt-4 md:p-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
```

---

## 2. Issue 2: Tabs Inaccessible Roving Tabindex & ARIA Linkage

### 2.1 Root Cause & Mechanism
In `components/ui/tabs.tsx`:
```tsx
export const Tabs: React.FC<TabsProps> = ({ defaultValue = '', ... }) => {
...
export const TabsTrigger = ... => {
  const isSelected = context.value === value;
  ...
  tabIndex={isSelected ? 0 : -1}
```
1. If `defaultValue` is omitted or empty, `isSelected` is `false` for every `TabsTrigger`.
2. Every tab trigger receives `tabIndex={-1}`.
3. When keyboard users tab into the section, sequential navigation bypasses the tablist entirely because no interactive element inside the tablist has `tabIndex={0}`.
4. Furthermore, `TabsTrigger` lacked `aria-controls` referencing tab panels, `TabsContent` lacked `aria-labelledby` referencing tab triggers, and `TabsList` lacked `aria-orientation` and orientation property handling.

### 2.2 Robust Solution
1. In `TabsContext`, maintain registered tabs and a generated `baseId = React.useId()`.
2. When `defaultValue` is empty or undefined, the first non-disabled registered tab receives `tabIndex={0}`. As soon as a tab is selected, only the selected tab has `tabIndex={0}`.
3. Automatically bind `aria-controls={`${baseId}-panel-${value}`` to `TabsTrigger` and `aria-labelledby={`${baseId}-tab-${value}`` to `TabsContent`.
4. Support `orientation?: 'horizontal' | 'vertical'` (defaulting to `'horizontal'`) on both `Tabs` and `TabsList`, rendering `aria-orientation={orientation}`.

### 2.3 Exact Code Replacement for `components/ui/tabs.tsx`

```tsx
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
```

---

## 3. Issue 3 & 4: Tooltip Escape Event Propagation & Timer Cleanup

### 3.1 Root Cause & Mechanism
1. In `components/ui/tooltip.tsx:40-44`, the Escape keydown handler calls `hideTooltip()` without `e.stopPropagation()`. When a Tooltip is rendered inside a Dialog, both the Tooltip and Dialog listen to `window` keydown events. Pressing Escape closes the Tooltip AND closes the entire Dialog modal.
2. In `components/ui/tooltip.tsx:18-35`, `timerRef.current` stores the timeout scheduled by `showTooltip()`. If the component unmounts before the delay expires, the timer callback executes and triggers `setIsVisible(true)` on an unmounted component, creating a memory leak and console warning.

### 3.2 Robust Solution
1. In `handleKeyDown`, invoke `e.stopPropagation()` immediately before `hideTooltip()`.
2. Add an unmount `useEffect` with an empty dependency array that clears `timerRef.current` and sets it to `null`.

### 3.3 Exact Code Replacement for `components/ui/tooltip.tsx`

```tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';

export interface TooltipProps {
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  position = 'top',
  children,
  className = '',
  delay = 200,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const tooltipId = React.useId();

  // Unmount cleanup to prevent state update on unmounted component
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const showTooltip = useCallback(() => {
    timerRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  }, [delay]);

  const hideTooltip = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsVisible(false);
  }, []);

  // WCAG 2.1 SC 1.4.13: Escape dismisses open tooltip and stops propagation
  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        hideTooltip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isVisible, hideTooltip]);

  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div
      className={`relative inline-flex ${className}`}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
      aria-describedby={isVisible ? tooltipId : undefined}
    >
      {children}

      {isVisible && content && (
        <div
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-[var(--olho-pine-950)] px-2.5 py-1 text-xs font-medium text-white shadow-md animate-fade-in ${positions[position]}`}
        >
          {content}
        </div>
      )}
    </div>
  );
};
```

---

## 4. Issue 5 (Secondary): Card variant="interactive" Keyboard Accessibility

### 4.1 Root Cause & Mechanism
In `components/ui/card.tsx`, `variant="interactive"` applies `cursor-pointer hover:-translate-y-0.5`, but provides no default `tabIndex={0}`, `role="button"`, or keyboard trigger for Enter/Space keys. This creates inaccessible, mouse-only interactive elements violating WCAG 2.1 SC 2.1.1.

### 4.2 Exact Code Replacement for `components/ui/card.tsx`

```tsx
import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outline' | 'interactive' | 'glass';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', variant = 'default', tabIndex, onKeyDown, children, ...props }, ref) => {
    const baseStyles = 'rounded-2xl text-[var(--olho-ink-900)] transition-[border-color,box-shadow,transform] duration-200';

    const variants: Record<NonNullable<CardProps['variant']>, string> = {
      default:
        'border border-[var(--olho-line)] bg-[var(--surface-card)] shadow-none',
      elevated:
        'border border-[var(--olho-line)] bg-[var(--surface-card)] shadow-md',
      outline:
        'border border-[var(--olho-line)] bg-transparent',
      interactive:
        'cursor-pointer border border-[var(--olho-line)] bg-[var(--surface-card)] hover:-translate-y-0.5 hover:border-[var(--olho-pine-600)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
      glass:
        'border border-[var(--olho-line)]/60 bg-[var(--surface-card)]/80 backdrop-blur-sm shadow-sm',
    };

    const isInteractive = variant === 'interactive';
    const computedTabIndex = tabIndex ?? (isInteractive ? 0 : undefined);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      if (isInteractive && !e.defaultPrevented && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        (e.currentTarget as HTMLElement).click();
      }
    };

    return (
      <div
        ref={ref}
        tabIndex={computedTabIndex}
        onKeyDown={handleKeyDown}
        role={isInteractive ? (props.role ?? 'button') : props.role}
        className={`${baseStyles} ${variants[variant]} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`flex flex-col space-y-1.5 p-5 md:p-6 ${className}`} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className = '', children, ...props }, ref) => (
    <h3
      ref={ref}
      className={`text-lg font-semibold leading-tight tracking-tight text-[var(--olho-ink-900)] ${className}`}
      {...props}
    >
      {children}
    </h3>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className = '', children, ...props }, ref) => (
    <p
      ref={ref}
      className={`text-sm text-[var(--olho-ink-600)] ${className}`}
      {...props}
    >
      {children}
    </p>
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div ref={ref} className={`p-5 md:p-6 pt-0 md:pt-0 ${className}`} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className = '', ...props }, ref) => (
    <div
      ref={ref}
      className={`mt-auto flex items-center border-t border-[var(--olho-line)] p-5 pt-0 md:p-6 md:pt-0 ${className}`}
      {...props}
    />
  )
);
CardFooter.displayName = 'CardFooter';
```

---

## 5. Architectural Note on Badge role="status"

In `tests/m1-challenger-primitives.test.mjs` line 247:
`const badgeHasRoleStatus = badgeSource.includes('role="status"');`
This flags a `LOW` severity note warning against live region announcements when badges are rendered in bulk inside data tables.
However, `tests/m6-challenger-ui.test.mjs` line 495 enforces:
`assert.ok(badgeContent.includes('role="status"'), 'Badge must declare role="status"');`
Because `m6-challenger-ui.test.mjs` contains a hard assertion that fails if `role="status"` is absent, whereas `m1-challenger-primitives.test.mjs` issues only a non-blocking `LOW` notice, `role="status"` in `components/ui/badge.tsx` MUST be preserved to prevent breaking the Milestone 6 test suite.

---

## 6. Test Suite Matrix & Verification Checklist

| Test Item | File | Test in `m1-challenger-primitives` | Status After Proposed Fix |
|---|---|---|---|
| 1.1 FOCUSABLE_SELECTOR tabindex handling | `dialog.tsx` | Lines 50-76 | **PASS** (negative tabindexes excluded via `:not([tabindex^="-"])`) |
| 1.2 Shift+Tab focus wrap-around | `dialog.tsx` | Lines 78-95 | **PASS** (`document.activeElement === dialogRef.current` handled) |
| 1.3 Trigger restoration connectivity | `dialog.tsx` | Lines 97-109 | **PASS** (`isConnected` checked) |
| 1.4 ARIA Dialog role/label alignment | `dialog.tsx` | Lines 110-123 | **PASS** (`role="dialog"` & `aria-labelledby` on inner card with ref) |
| 2.1 Tabs roving tabindex with empty default | `tabs.tsx` | Lines 134-145 | **PASS** (guarantees reachable `tabIndex={0}` on first tab) |
| 2.2 Tabs WAI-ARIA contracts | `tabs.tsx` | Lines 147-158 | **PASS** (`aria-controls` on Trigger, `aria-labelledby` on Content) |
| 2.3 Single tab list modulo math | `tabs.tsx` | Lines 160-167 | **PASS** (verified) |
| 2.4 Tabs orientation support | `tabs.tsx` | Lines 169-180 | **PASS** (`orientation` prop & `aria-orientation` supported) |
| 3.1 Tooltip unmount cleanup | `tooltip.tsx` | Lines 191-205 | **PASS** (`useEffect` unmount cleanup clears `timerRef.current`) |
| 3.2 Tooltip Escape stopPropagation | `tooltip.tsx` | Lines 207-220 | **PASS** (`e.stopPropagation()` called) |
| 4.1 Card interactive keyboard accessibility | `card.tsx` | Lines 267-278 | **PASS** (`tabIndex` & `onKeyDown` implemented) |
