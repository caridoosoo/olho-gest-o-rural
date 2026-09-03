# Adversarial Challenge Report: UI Primitives Hardening (Milestone 1 — R1)

**Agent**: Challenger 1 (`challenger_m1_1`)  
**Target Milestone**: Milestone 1: Fundação e Primitivos (R1)  
**Target Files**:
- `components/ui/dialog.tsx`
- `components/ui/tabs.tsx`
- `components/ui/tooltip.tsx`
- `components/ui/badge.tsx`
- `components/ui/card.tsx`

---

## Challenge Summary

**Overall Risk Assessment**: **HIGH**  
**Verdict**: **REJECT** (Requires remediation before advancing to Milestone 2)

While the worker successfully eliminated 100% of legacy ad-hoc color classes (`purple-`, `violet-`, `stone-`, `emerald-`, `red-`) and purged hardcoded hex codes in badges, critical interaction and accessibility flaws exist in the core primitives:
1. **Dialog Focus Trap Escape**: Shift+Tab leaks out of the modal into background elements whenever focus is on the dialog container.
2. **Tabs Keyboard Inaccessibility**: When `defaultValue` is omitted or empty, all tabs receive `tabIndex={-1}`, completely blocking keyboard users from tabbing into the component.
3. **Tooltip / Dialog Collision**: Pressing Escape to dismiss an open tooltip in a dialog causes event bubbling that closes the entire dialog, risking data loss.
4. **Tooltip Memory Leak**: Missing `useEffect` unmount cleanup allows scheduled timers to fire `setIsVisible(true)` on unmounted components.
5. **Dialog ARIA Disconnect**: `role="dialog"` is on the outer fixed overlay, while focus is directed to an inner nameless `div`.

---

## Detailed Challenges

### [HIGH] Challenge 1: Dialog Focus Trap Escapes on Shift+Tab from Container
- **Target**: `components/ui/dialog.tsx`, lines 72-76
- **Code**:
  ```ts
  if (e.shiftKey) {
    if (document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement)) {
      e.preventDefault();
      lastElement.focus();
    }
  }
  ```
- **Attack Scenario**:
  1. The user opens a modal dialog. If there are initially no form controls (or if the user clicks on whitespace / text inside the dialog), focus rests on `dialogRef.current` (`tabIndex={-1}`).
  2. The user presses `Shift+Tab`.
  3. Evaluated conditions:
     - `document.activeElement === firstElement`: `dialogRef.current !== firstElement` (FALSE).
     - `!dialogRef.current.contains(document.activeElement)`: In DOM specification, `node.contains(node) === true`. Thus, `dialogRef.current.contains(dialogRef.current)` is `true`, so `!true` evaluates to `false` (FALSE).
  4. Both checks fail. `e.preventDefault()` is NOT called.
  5. The browser executes native backward tab navigation from the container, moving focus out of the modal into the browser chrome or background page elements.
- **Blast Radius**: Focus trap is breached. Screen reader and keyboard users navigate outside the modal while it remains open, violating WCAG 2.1 SC 2.1.2 (No Keyboard Trap).
- **Mitigation**:
  Explicitly check if the active element is `dialogRef.current` or update the check:
  ```ts
  if (
    document.activeElement === firstElement ||
    document.activeElement === dialogRef.current ||
    !dialogRef.current.contains(document.activeElement)
  ) {
    e.preventDefault();
    lastElement.focus();
  }
  ```

---

### [HIGH] Challenge 2: Tabs Roving Tabindex Inaccessible on Uncontrolled / Unset State
- **Target**: `components/ui/tabs.tsx`, lines 17, 24-26, 113
- **Code**:
  ```ts
  export const Tabs: React.FC<TabsProps> = ({
    defaultValue = '',
    ...
  }) => {
    ...
    const isSelected = context.value === value;
    ...
    tabIndex={isSelected ? 0 : -1}
  ```
- **Attack Scenario**:
  1. A developer renders `<Tabs><TabsList><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList></Tabs>` without specifying `defaultValue="a"`.
  2. `context.value` initializes to `""`.
  3. For both triggers "a" and "b", `isSelected` evaluates to `false`.
  4. Both triggers render with `tabIndex={-1}`.
  5. A keyboard user presses `Tab` to navigate to the tabs list.
  6. Because every tab button has `tabIndex={-1}`, the browser skips the entire `TabsList`.
  7. The user can never focus or operate the tabs using keyboard navigation alone.
- **Blast Radius**: Critical accessibility violation of WAI-ARIA Tabs pattern. Roving tabindex requires that exactly one tab in a tablist has `tabIndex={0}` at all times.
- **Mitigation**:
  Ensure that if `context.value` does not match any tab, the first non-disabled tab trigger receives `tabIndex={0}` as a roving tabindex fallback, or default `uncontrolledValue` to the first available trigger.

---

### [HIGH] Challenge 3: Tooltip Escape Handler Bubble Destroys Modal State
- **Target**: `components/ui/tooltip.tsx`, lines 40-44
- **Code**:
  ```ts
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      hideTooltip();
    }
  };
  ```
- **Attack Scenario**:
  1. A user is filling out a form inside a `Dialog`.
  2. The user hovers or focuses on an info icon or the dialog close button, triggering a `Tooltip`.
  3. The user presses `Escape` to dismiss the tooltip (per WCAG 2.1 SC 1.4.13).
  4. Because `e.stopPropagation()` is not called, the `Escape` key event propagates up to `window`.
  5. The `Dialog`'s `keydown` listener intercepts the same `Escape` event and calls `onClose()`.
  6. The modal abruptly closes, discarding all user-entered form data.
- **Blast Radius**: High data loss and severe user frustration when operating forms containing help tooltips.
- **Mitigation**:
  Call `e.stopPropagation()` inside the Tooltip's `Escape` handler:
  ```ts
  if (e.key === 'Escape') {
    e.stopPropagation();
    hideTooltip();
  }
  ```

---

### [MEDIUM] Challenge 4: Tooltip Timer Memory Leak on Rapid Unmount
- **Target**: `components/ui/tooltip.tsx`, lines 22-26
- **Code**:
  ```ts
  const showTooltip = useCallback(() => {
    timerRef.current = setTimeout(() => {
      setIsVisible(true);
    }, delay);
  }, [delay]);
  ```
- **Attack Scenario**:
  1. User hovers over an item wrapped with `Tooltip` (timer started for 200ms).
  2. Within 100ms, user clicks a link or closes a modal, causing the Tooltip component to unmount.
  3. Because there is no `useEffect` cleanup hook on unmount for `timerRef.current`, the timer fires after 200ms and calls `setIsVisible(true)` on the unmounted React component.
- **Blast Radius**: React warning (`Can't perform a React state update on an unmounted component`), dangling timer reference, memory leak in high-churn views.
- **Mitigation**:
  Add an unmount cleanup effect:
  ```ts
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  ```

---

### [MEDIUM] Challenge 5: Dialog ARIA Role & Focus Ref Disconnection
- **Target**: `components/ui/dialog.tsx`, lines 111-129
- **Code**:
  ```tsx
  <div
    className="fixed inset-0 ... overflow-y-auto"
    role="dialog"
    aria-modal="true"
    aria-labelledby={title ? titleId : undefined}
    aria-describedby={description ? descId : undefined}
  >
    ...
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={`relative z-10 ...`}
    >
  ```
- **Attack Scenario**:
  1. On line 47, if there are no focusable children (or before children mount), `dialogRef.current.focus()` is called.
  2. `dialogRef.current` is the inner card `<div>`, which lacks `role="dialog"`, `aria-labelledby`, and `aria-describedby`.
  3. Screen readers announce focus on a generic `<div>` with no accessible label.
- **Blast Radius**: Assistive technology users are not alerted that they have entered a modal dialog or what its title/purpose is.
- **Mitigation**:
  Move `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` to the container element with `ref={dialogRef}` (or wrap them coherently).

---

### [MEDIUM] Challenge 6: Tabs Missing ARIA Linkage Contracts
- **Target**: `components/ui/tabs.tsx`, lines 112-114 & lines 144-148
- **Code**:
  `TabsTrigger` renders `role="tab"` without `aria-controls`.
  `TabsContent` renders `role="tabpanel"` without `id` or `aria-labelledby`.
- **Attack Scenario**:
  Screen reader users navigating between tabs cannot programmatically jump to or identify the corresponding tab panel.
- **Mitigation**:
  Assign deterministic IDs to triggers and contents, adding `aria-controls={`${id}-panel`}` on triggers and `id={`${id}-panel`} aria-labelledby={id}` on content panels.

---

### [MEDIUM] Challenge 7: Dialog Focus Restoration Silently Fails on Detached Trigger
- **Target**: `components/ui/dialog.tsx`, lines 94-96
- **Code**:
  ```ts
  if (previouslyFocusedElementRef.current && typeof previouslyFocusedElementRef.current.focus === 'function') {
    previouslyFocusedElementRef.current.focus();
  }
  ```
- **Attack Scenario**:
  1. A confirmation dialog is opened by clicking a "Delete Row" button in a table.
  2. The item is deleted, re-rendering the table and unmounting the row and its button.
  3. The dialog closes. Calling `.focus()` on a detached element (`node.isConnected === false`) fails silently.
  4. Focus falls to `document.body` at the top of the viewport.
- **Blast Radius**: Loss of focus context for keyboard/screen reader users.
- **Mitigation**:
  Check `previouslyFocusedElementRef.current.isConnected`; if false, provide fallback focus to a relevant container or parent element.

---

### [LOW] Challenge 8: Badge Hardcoded `role="status"` Live Region Pollution
- **Target**: `components/ui/badge.tsx`, line 69
- **Observation**: `role="status"` is hardcoded on every Badge. When tables render dozens of badges, assistive tech creates dozens of live regions, leading to chatter.
- **Mitigation**: Make `role="status"` optional or conditional on dynamic state badges.

---

### [LOW] Challenge 9: Card `variant="interactive"` Lacks Built-in Keyboard Handlers
- **Target**: `components/ui/card.tsx`, line 19
- **Observation**: `interactive` applies `cursor-pointer` to a `<div>` without default `tabIndex={0}`, `role="button"`, or keyboard handlers.
- **Mitigation**: When `variant === 'interactive'`, provide default `tabIndex={0}` and Enter/Space handlers if `onClick` is provided.

---

## Stress Test Results

| Test Scenario | Target | Expected Behavior | Actual Behavior | Result |
|---|---|---|---|---|
| Shift+Tab when focus on modal container | `dialog.tsx` | Wrap to last focusable element | Leaks out of modal into background | **FAIL** |
| Roving tabindex with omitted `defaultValue` | `tabs.tsx` | First tab has `tabIndex={0}` | All tabs have `tabIndex={-1}`, unreachable | **FAIL** |
| Escape key pressed on tooltip inside dialog | `tooltip.tsx` | Dismisses only tooltip | Closes both tooltip and parent dialog | **FAIL** |
| Rapid unmount during tooltip hover delay | `tooltip.tsx` | Timer cancelled cleanly | Timer fires on unmounted component | **FAIL** |
| Programmatic focus on empty dialog container | `dialog.tsx` | Announces dialog title & role | Focuses nameless div without ARIA role | **FAIL** |
| ARIA linkage between tab trigger and panel | `tabs.tsx` | `aria-controls` & `aria-labelledby` | Neither attribute present | **FAIL** |
| Dialog close after trigger unmounted | `dialog.tsx` | Graceful fallback focus | Silent focus loss to `document.body` | **FAIL** |
| Purge of ad-hoc colors across codebase | Codebase | 0 matches for prohibited classes | 0 matches verified | **PASS** |
| Purge of hardcoded hex colors in badges | `badge.tsx` | 0 hex values, pure tokens | 0 hex values verified | **PASS** |
| Elimination of `.glass-panel` in Card | `card.tsx` | Uses design tokens | Verified token styling | **PASS** |
| Single-tab list keyboard navigation | `tabs.tsx` | Modulo math prevents overflow | Wrap-around executes safely | **PASS** |

---

## Unchallenged Areas
- Backend RLS, database migrations, Supabase services (out of scope for M1 UI Primitives).
- Autonoma test runners (deferred to M2 integration).
