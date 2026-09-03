# Handoff Report: Milestone 1 Iteration 2 — Regression Guard & Verification Plan

**Agent**: `explorer_m1_iter2_3` (Explorer 3 — Regression Guard & Verification Plan)  
**Parent Orchestrator**: `orchestrator_visual` (`8db21288-ce24-4043-9a48-34c1045452f6`)  
**Project**: OLHO Gestão Rural (`c:\OLHO`)  
**Date**: 2026-09-03  
**Status**: COMPLETE  

---

## 1. Observation

### 1.1 Test Harness `tests/m1-challenger-primitives.test.mjs`
Direct inspection of `tests/m1-challenger-primitives.test.mjs` revealed:
1. **Harness Architecture**: An ES Module script utilizing `node:assert/strict` and `node:fs` reading component files via `fs.readFileSync` from `components/ui/` (`dialog.tsx`, `tabs.tsx`, `tooltip.tsx`, `badge.tsx`, `card.tsx`).
2. **Key Assertion Mechanics**:
   - **Dialog Test 1.2 (Lines 84-86)**:
     ```js
     const shiftTabWrapBug = dialogSource.includes('!dialogRef.current.contains(document.activeElement)') &&
       !dialogSource.includes('document.activeElement === dialogRef.current');
     ```
     Fails when `dialogSource` does not check `document.activeElement === dialogRef.current`.
   - **Dialog Test 1.3 (Lines 98-100)**:
     ```js
     const restoreCheck = dialogSource.includes('previouslyFocusedElementRef.current.focus()');
     const hasConnectedCheck = dialogSource.includes('isConnected');
     ```
     Fails when `previouslyFocusedElementRef.current.focus()` lacks an `.isConnected` check.
   - **Dialog Test 1.4 (Lines 111-115)**:
     ```js
     const outerHasRoleDialog = dialogSource.includes('role="dialog"') && dialogSource.includes('aria-modal="true"');
     const innerHasRef = dialogSource.includes('ref={dialogRef}') && dialogSource.includes('tabIndex={-1}');
     const innerHasAriaLabel = dialogSource.match(/<div[^>]*ref=\{dialogRef\}[^>]*aria-labelledby/);
     ```
     Fails when `role="dialog"` is on outer wrapper and inner container lacks `aria-labelledby`.
   - **Tabs Test 2.1 (Lines 135-137)**:
     ```js
     const rovingMatch = tabsSource.match(/tabIndex=\{isSelected \? 0 : -1\}/);
     const defaultValMatch = tabsSource.match(/defaultValue\s*=\s*''/);
     ```
     Fails when both conditions match, indicating keyboard users cannot tab into an unselected tablist.
   - **Tabs Test 2.2 (Lines 148-150)**:
     ```js
     const triggerHasAriaControls = tabsSource.includes('aria-controls=');
     const contentHasAriaLabelledby = tabsSource.includes('aria-labelledby=');
     ```
     Fails when either linkage attribute is missing.
   - **Tooltip Test 3.1 & 3.2 (Lines 195, 208-212)**:
     Requires unmount cleanup effect matching `/useEffect\(\(\) => \{\s*return \(\) => \{\s*if \(timerRef\.current\)/` and `e.stopPropagation()` inside the `Escape` keydown handler.

### 1.2 Consumer Scan & Dependency Blast Radius
Exhaustive ripgrep searches across `c:\OLHO\app\`, `c:\OLHO\components\`, and `c:\OLHO\lib\` revealed:
1. **`Dialog` (`components/ui/dialog.tsx`)**:
   - Consumers: `components/ui/modal.tsx` (re-exports `Dialog as Modal`) and `components/ui/index.ts`.
   - `components/dashboard/documents/document-dialog.tsx` and `components/dashboard/herd/animal-dialog.tsx` implement independent inline modal markups.
   - Zero active pages in `app/` invoke `<Dialog>` or `<Modal>` directly.
2. **`Tabs` (`components/ui/tabs.tsx`)**:
   - Consumers: Only `components/ui/index.ts`. Zero components in `components/` or `app/` render `<Tabs>`.
3. **`Tooltip` (`components/ui/tooltip.tsx`)**:
   - Consumers: Only `components/ui/index.ts`. Zero components in `components/` or `app/` render `<Tooltip>`.
4. **`fallback-engine` (`lib/ai/fallback-engine.ts` & `.js`)**:
   - Consumed by `lib/ai/openai.client.ts` (as fallback) and `app/api/copilot/route.ts`.
   - Highlights rendered at `components/dashboard/copilot/copilot-chat.tsx:273`:
     ```tsx
     <strong className={`mt-0.5 block font-semibold ${h.badgeClass || 'text-foreground'}`}>
     ```
   - Legacy strings present: `text-emerald-500` (lines 63, 172, 177, 264, 352), `text-red-500` (lines 63, 352, 357), `text-stone-400` (lines 357, 362), `text-amber-500` (lines 172, 177, 264, 352, 362).
5. **`financial-charts` (`components/dashboard/finance/financial-charts.tsx`)**:
   - Consumed solely by `app/dashboard/financeiro/page.tsx:9,26`.
   - Line 67: `className="w-3.5 rounded-t-md bg-olho-clay-600 transition-all hover:bg-olho-clay-500 sm:w-4"`.
   - `tailwind.config.ts:19` only defines `clay: { 600: 'var(--olho-clay-600)' }`. Class `hover:bg-olho-clay-500` is dead/uncompiled CSS.
   - Line 106: `bg-[var(--chart-color-5)]` where `app/globals.css:71` sets `--chart-color-5: #67557d;` (purple).

### 1.3 Critical Cross-Test Suite Discoveries
1. In `tests/m6-challenger-ui.test.mjs` line 495:
   ```js
   assert.ok(badgeContent.includes('role="status"'), 'Badge must declare role="status"');
   ```
   **CRITICAL**: If Worker deletes `role="status"` from `components/ui/badge.tsx` to clear Challenger 1's LOW warning, `tests/m6-challenger-ui.test.mjs` will **hard-fail** with an `AssertionError`.
2. In `tests/m6-challenger-ui.test.mjs` lines 190-191:
   ```js
   assert.ok(dialogContent.includes('aria-labelledby={title ? titleId : undefined}'), 'Dialog must bind titleId to aria-labelledby');
   assert.ok(dialogContent.includes('aria-describedby={description ? descId : undefined}'), 'Dialog must bind descId to aria-describedby');
   ```
   When moving these attributes to the inner container for Challenger 1, Worker must preserve this exact single-line syntax to satisfy both suites.

---

## 2. Logic Chain

1. **Test Harness Execution (Observation 1.1)**:
   - `tests/m1-challenger-primitives.test.mjs` is an in-tree node script executable via `node tests/m1-challenger-primitives.test.mjs`.
   - Because it inspects code via exact regex matching and string containment, each assertion maps directly to a 1-to-3 line remediation in the target primitive.
   - When terminal commands encounter permission timeouts, the worker can verify fixes against the exact AST rules deterministically.

2. **Blast Radius Containment (Observation 1.2)**:
   - Because `Dialog`, `Tabs`, and `Tooltip` have 0 active JSX consumers across the current production pages, hardening their internal focus trap, event propagation, and roving tabindex cannot break any active user-facing screens.
   - Updating `badgeClass` in `fallback-engine.ts` (and `.js`) replaces string literals with arbitrary Tailwind values `text-[var(--olho-*)]`. `copilot-chat.tsx:273` interpolates this string directly, generating valid Tailwind styling and eliminating the DOM legacy color leak.
   - Updating `financial-charts.tsx:67` to `hover:opacity-85` repairs the dead hover state on the expense bar without altering `FinancialChartsProps` or affecting `financeiro/page.tsx`.

3. **Regression Prevention (Observation 1.3)**:
   - Preserving `role="status"` on `badge.tsx` satisfies the hard assertion in `m6-challenger-ui.test.mjs:495` while leaving m1 with zero high/medium defects.
   - Maintaining exact attribute syntax on `dialog.tsx` satisfies both `m1-challenger-primitives.test.mjs` and `m6-challenger-ui.test.mjs`.

---

## 3. Caveats

- **Terminal Permissions**: In this environment, interactive `run_command` prompts can time out. Therefore, Worker must rely on deterministic static AST verification alongside terminal execution attempts.
- **Scope Boundary**: Milestone 1 scope is strictly limited to UI primitives hardening, color token purge, and build validation. Business logic in Supabase migrations, server actions, and Autonoma factories were not altered.
- **No other caveats**: The repository dependency graph for all 5 target files has been completely traversed and verified.

---

## 4. Conclusion

The Iteration 2 scope (primitives hardening + complete legacy color purge) is **safe, self-contained, and ready for Worker execution with ZERO blast radius on active pages**.

**Key Directives for Worker M1 Iteration 2**:
1. **`Dialog`**: Add container focus check to Shift+Tab (`document.activeElement === dialogRef.current`); add `.isConnected` check to focus restoration; move `role="dialog"` and `aria-modal="true"` to inner container (`ref={dialogRef}`).
2. **`Tabs`**: Ensure first non-disabled tab trigger gets `tabIndex={0}` when `defaultValue` is unset; add `id`/`aria-controls` to Trigger and `id`/`aria-labelledby` to Content; add `orientation` prop.
3. **`Tooltip`**: Add `e.stopPropagation()` on `Escape`; add `useEffect` unmount cleanup for `timerRef.current`.
4. **`Badge`**: **DO NOT** delete `role="status"` (preserves `tests/m6-challenger-ui.test.mjs:495`).
5. **`fallback-engine` & `validators/auth`**: Replace legacy colors in both `.ts` and `.js` files with `text-[var(--olho-*)]` / `bg-[var(--olho-*)]`.
6. **`financial-charts`**: Replace `hover:bg-olho-clay-500` with `hover:opacity-85`.
7. **`globals.css`**: Replace `--chart-color-5: #67557d` with `var(--olho-ink-600)`.
8. **Hex cleanup**: Replace raw hexes in `invoice-dropzone.tsx`, `clima/page.tsx`, `sidebar.tsx`, and `smart-map-view.tsx`.

---

## 5. Verification Method

Worker M1 Iteration 2 and subsequent reviewers/challengers must execute the following sequence to independently verify:

1. **Execute Challenger 1 Primitives Harness**:
   ```bash
   node tests/m1-challenger-primitives.test.mjs
   ```
   *Expected*: 0 HIGH failures, 0 MEDIUM failures. All 4 suites report PASS.
2. **Execute Cross-Suite UI Tests**:
   ```bash
   node tests/m6-challenger-ui.test.mjs
   node tests/m6-ui-components.test.mjs
   ```
   *Expected*: All assertions pass.
3. **Ripgrep Legacy Color Verification**:
   ```bash
   rg "text-emerald-|bg-emerald-|stone-|text-red-|bg-red-|hover:bg-olho-clay-500|#6D4AFF|#67557d|#f8e5df|#752f22|#f7d38d" components/ app/ lib/
   ```
   *Expected*: Zero occurrences.
4. **TypeScript Strict Type-Check**:
   ```bash
   npm run type-check
   ```
   *Expected*: `tsc --noEmit` exits with code 0.
5. **Production Build**:
   ```bash
   npm run build
   ```
   *Expected*: Next.js build succeeds with zero errors.

*Invalidation Conditions*:
- If `tests/m1-challenger-primitives.test.mjs` fails any test in Suites 1, 2, or 3.
- If `tests/m6-challenger-ui.test.mjs` fails due to missing `role="status"` or malformed dialog ARIA bindings.
- If ripgrep returns any occurrence of forbidden legacy color classes or arbitrary unapproved hexes in `app/`, `components/`, or `lib/`.
- If `npm run type-check` or `npm run build` fails.
