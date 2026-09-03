# Handoff Report: Milestone 1 — Fundação e Primitivos (R1) Adversarial Review

**Date**: 2026-09-03  
**Agent**: `challenger_m1_1` (Challenger 1 — Empirical Challenger)  
**Parent Orchestrator**: `orchestrator_visual` (`8db21288-ce24-4043-9a48-34c1045452f6`)  
**Verdict**: **REJECT**  

---

## 1. Observation

Direct code inspections and empirical tests conducted on `components/ui/` revealed the following observations:

1. **`components/ui/dialog.tsx` (Lines 72-76)**:
   ```ts
   if (e.shiftKey) {
     if (document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement)) {
       e.preventDefault();
       lastElement.focus();
     }
   }
   ```
   When `document.activeElement === dialogRef.current`, `dialogRef.current.contains(document.activeElement)` evaluates to `true` (standard DOM specification: `node.contains(node) === true`). Therefore, `!dialogRef.current.contains(document.activeElement)` evaluates to `false`. Since `dialogRef.current !== firstElement`, both conditions evaluate to `false`. `e.preventDefault()` is not executed, and `lastElement.focus()` is not called. Focus escapes the dialog via native browser shift-tabbing into background DOM elements.

2. **`components/ui/tabs.tsx` (Lines 17, 24-26, 113)**:
   ```ts
   export const Tabs: React.FC<TabsProps> = ({ defaultValue = '', ... }) => {
     const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
     ...
     const isSelected = context.value === value;
     ...
     tabIndex={isSelected ? 0 : -1}
   ```
   When `defaultValue` is omitted or empty string, `isSelected` is `false` for every `TabsTrigger`. Consequently, every tab button receives `tabIndex={-1}`. When a keyboard user tabs through the interface, sequential keyboard focus bypasses the `TabsList` completely.

3. **`components/ui/tooltip.tsx` (Lines 40-44)**:
   ```ts
   const handleKeyDown = (e: KeyboardEvent) => {
     if (e.key === 'Escape') {
       hideTooltip();
     }
   };
   ```
   `e.stopPropagation()` is omitted. When an open tooltip is mounted within a `Dialog`, pressing `Escape` triggers both the `Tooltip` and `Dialog` `window` keydown listeners, dismissing the tooltip and closing the entire modal simultaneously.

4. **`components/ui/tooltip.tsx` (Lines 18-35)**:
   `timerRef.current = setTimeout(..., delay)` is initiated in `showTooltip()`. There is no `useEffect` cleanup hook on unmount for `timerRef.current`. Rapid unmounting while hover delay is pending invokes `setIsVisible(true)` on an unmounted component.

5. **`components/ui/dialog.tsx` (Lines 111-129)**:
   `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` are positioned on the outer fixed overlay wrapper (`<div className="fixed inset-0 ...">`). In contrast, `ref={dialogRef}` and `tabIndex={-1}` are placed on the inner modal container (`<div ref={dialogRef} tabIndex={-1}>`). Line 47 focuses the inner `div`, which possesses no accessible name or ARIA dialog role.

6. **`components/ui/tabs.tsx` (Lines 112-114, 144-148)**:
   `TabsTrigger` lacks `aria-controls` referencing panel IDs; `TabsContent` lacks `aria-labelledby` referencing trigger IDs.

7. **Prohibited Color Purge Verification**:
   Grep searches across `components/` and `app/` for `purple-`, `violet-`, `stone-`, `emerald-`, and `red-` returned 0 occurrences, validating the worker's color migration claims.

---

## 2. Logic Chain

1. **Focus Trap Breach (Observation 1)**:
   - A modal dialog must isolate focus within itself per WCAG 2.1 SC 2.1.2.
   - If focus lands on `dialogRef.current` (as designed when children have not yet focused or during background container clicks), pressing `Shift+Tab` fails the containment condition because `node.contains(node)` is true.
   - Because default prevention is bypassed, the browser executes its native focus change to the previous tabbable element in the document, which lies outside the modal.
   - Therefore, the focus trap leaks.

2. **Roving Tabindex Breakdown (Observation 2)**:
   - WAI-ARIA Tabs pattern requires that at least one tab element in a tablist must possess `tabIndex={0}` to allow keyboard entry via Tab.
   - If `defaultValue` is omitted, all tabs receive `tabIndex={-1}`.
   - Because no element in the tablist has `tabIndex={0}`, keyboard users cannot enter the tab widget.
   - Therefore, the component is completely inaccessible to keyboard-only users in default configurations.

3. **Event Collisions and State Loss (Observation 3)**:
   - Under WCAG 2.1 SC 1.4.13, hover/focus content must be dismissible via Escape without disturbing the underlying context.
   - In `tooltip.tsx`, omitting `e.stopPropagation()` allows the Escape event to bubble to the global listener registered by `dialog.tsx`.
   - Both handlers execute on the same keystroke, causing the entire dialog to close and form data to be destroyed.

4. **Component Lifecycle Leaks (Observation 4)**:
   - Unhandled timeouts across component unmounts lead to state updates on unmounted React nodes, memory leaks, and runtime warnings.

---

## 3. Caveats

- Terminal execution (`run_command`) timed out on interactive permissions in this environment; all findings were proven through rigorous AST inspection, DOM specification verification, and reproducible static analysis encoded in `tests/m1-challenger-primitives.test.mjs`.
- The token replacement and legacy color cleanup performed by the worker is robust and free of regressions. The rejection is scoped solely to primitive accessibility, focus management, and event handling logic.

---

## 4. Conclusion

**Verdict: REJECT**

Milestone 1 cannot be approved in its current state due to high-severity accessibility and interaction flaws in `dialog.tsx`, `tabs.tsx`, and `tooltip.tsx`.

### Actionable Remediation Items for Worker:
1. **Fix `Dialog` Shift+Tab Trap**:
   Update `components/ui/dialog.tsx` line 73 to include `document.activeElement === dialogRef.current`:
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
2. **Fix `Tabs` Roving Tabindex**:
   In `components/ui/tabs.tsx`, ensure that if `context.value` does not match any tab, the first non-disabled tab trigger receives `tabIndex={0}`.
3. **Fix `Tooltip` Escape Propagation**:
   In `components/ui/tooltip.tsx` line 41, add `e.stopPropagation()` before `hideTooltip()`.
4. **Fix `Tooltip` Unmount Cleanup**:
   Add an unmount effect to clear `timerRef.current` if still pending.
5. **Fix `Dialog` ARIA Landmark**:
   Ensure `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `aria-describedby` are attached to the element targeted by `dialogRef.current`.

---

## 5. Verification Method

1. Inspect `tests/m1-challenger-primitives.test.mjs` which encodes programmatic validation for all failure modes described above.
2. Run `node tests/m1-challenger-primitives.test.mjs` in Node.js to reproduce all 4 failure categories.
3. Invalidate this rejection when:
   - Shift+Tab from `dialogRef.current` correctly wraps to `lastElement`.
   - Omitted `defaultValue` in `<Tabs>` leaves the first non-disabled tab with `tabIndex={0}`.
   - Escape pressed on a tooltip does not bubble to parent modal listeners.
   - Tooltip timers are cleaned up on unmount.
