# Regression Guard & Verification Plan — Milestone 1 Iteration 2

**Author**: Explorer 3 (M1 Iteration 2)  
**Date**: 2026-09-03  
**Project**: OLHO Gestão Rural — Next.js 15 App Router (`c:\OLHO`)  
**Target**: Worker M1 Iteration 2  
**Parent Orchestrator**: `orchestrator_visual` (`8db21288-ce24-4043-9a48-34c1045452f6`)  

---

## 1. Executive Summary

Milestone 1 Iteration 1 resulted in a **REJECT** verdict from both Challenger 1 (`challenger_m1_1`) and Challenger 2 (`challenger_m1_2`):
- **Challenger 1 Rejected**: Focus trap leak on `Shift+Tab` from container in `Dialog`, roving tabindex inaccessibility when `defaultValue` is omitted in `Tabs`, `Escape` key bubbling from `Tooltip` closing parent `Dialog`, and lack of unmount timer cleanup in `Tooltip`.
- **Challenger 2 Rejected**: Active leakage of legacy colors (`text-emerald-500`, `text-stone-400`, `text-red-500`) from `lib/ai/fallback-engine.ts` (and `.js`) into `copilot-chat.tsx`, a non-existent CSS class `hover:bg-olho-clay-500` in `financial-charts.tsx`, unmigrated raw hexes in `invoice-dropzone.tsx`, `clima/page.tsx`, `sidebar.tsx`, and `smart-map-view.tsx`, and a prohibited purple hex `#67557d` in `app/globals.css:71`.

This document establishes the **regression guard and comprehensive verification plan** for Worker M1 Iteration 2 to execute these remediations without introducing regressions into existing routes, components, or test suites.

---

## 2. Analysis of Challenger 1 Test Harness (`tests/m1-challenger-primitives.test.mjs`)

### 2.1 Harness Architecture
- **Location**: `c:\OLHO\tests\m1-challenger-primitives.test.mjs`
- **Runner**: Node.js ES Module (`.mjs`) utilizing `node:assert/strict`, `node:fs`, and `node:path`.
- **Execution**: Can be executed directly via terminal:
  ```bash
  node tests/m1-challenger-primitives.test.mjs
  ```
- **Structure**: Contains **4 Test Suites** evaluating 14 discrete test assertions across the 5 core UI primitives:
  1. `components/ui/dialog.tsx` (Focus Trap & ARIA Structure)
  2. `components/ui/tabs.tsx` (Roving Tabindex & Keyboard Navigation)
  3. `components/ui/tooltip.tsx` & `badge.tsx` (Lifecycle Timers, Escape Bubble, Variants)
  4. `components/ui/card.tsx` (Interactive Keyboard & Glass Tokens)

### 2.2 Execution Guidance & Environment Considerations
- **Terminal Execution**: In this environment, interactive permission prompts for `run_command` can time out if unattended. Worker should run `node tests/m1-challenger-primitives.test.mjs`. If permission is approved, the test prints formatted suite reports directly to stdout.
- **Deterministic Static Verification**: The harness operates entirely by reading source code files synchronously via `fs.readFileSync` and performing AST regex and string pattern matches. Therefore, every condition in the harness can also be validated deterministically by static inspection or automated script even if terminal access is delayed.

### 2.3 Comprehensive Breakdown of Harness Assertions & Exact Fix Targets

| Suite | Test | Target Assertion | Current Defect | Required Worker Fix |
|---|---|---|---|---|
| **1. Dialog** | **1.1** | `FOCUSABLE_SELECTOR` boundary | Negative tabindex `:not([tabindex="-1"])` triggers a LOW warning for values like `-2` | Use selector filtering: `'button:not([disabled]):not([tabindex^="-"]), [href], input:not([disabled]):not([tabindex^="-"]), select:not([disabled]):not([tabindex^="-"]), textarea:not([disabled]):not([tabindex^="-"]), [tabindex]:not([tabindex^="-"])'` |
| **1. Dialog** | **1.2** | Shift+Tab Container Wrap | `!dialogRef.current.contains(document.activeElement)` evaluates to `false` when activeElement is `dialogRef.current` because `node.contains(node) === true` | Update line 73: `if (document.activeElement === firstElement \|\| document.activeElement === dialogRef.current \|\| !dialogRef.current.contains(document.activeElement))` |
| **1. Dialog** | **1.3** | Trigger DOM Connectivity Check | `previouslyFocusedElementRef.current.focus()` lacks check if element is still connected | In unmount cleanup: `if (previouslyFocusedElementRef.current && previouslyFocusedElementRef.current.isConnected && typeof previouslyFocusedElementRef.current.focus === 'function')` |
| **1. Dialog** | **1.4** | ARIA Dialog Role Alignment | Outer backdrop wrapper has `role="dialog"` while inner container has `ref={dialogRef}` | Move `role="dialog"`, `aria-modal="true"`, `aria-labelledby={title ? titleId : undefined}`, and `aria-describedby={description ? descId : undefined}` to the inner card `<div ref={dialogRef} tabIndex={-1} ...>` |
| **2. Tabs** | **2.1** | Reachable Tabindex on Empty State | `defaultValue = ''` with `tabIndex={isSelected ? 0 : -1}` locks keyboard users out | Provide fallback reachable index when no tab is selected, e.g. `const isReachable = isSelected \|\| (!context.value && isFirstTab); tabIndex={isReachable ? 0 : -1}` |
| **2. Tabs** | **2.2** | WAI-ARIA Panel Linkages | Missing `aria-controls` on Trigger and `aria-labelledby` on Content | Add `id={`tab-${value}`}` and `aria-controls={`panel-${value}`}` on `TabsTrigger`; add `id={`panel-${value}`}` and `aria-labelledby={`tab-${value}`}` on `TabsContent` |
| **2. Tabs** | **2.3** | Modulo Wrap-Around | Checked via `(currentIndex + 1) % tabs.length` | Already passes |
| **2. Tabs** | **2.4** | Orientation Support | Checks `orientation` prop and `aria-orientation` | Add `orientation?: 'horizontal' \| 'vertical'` to `TabsListProps` (defaulting to `'horizontal'`) and `aria-orientation={orientation}` on `role="tablist"` |
| **3. Tooltip** | **3.1** | Unmount Timer Memory Leak | `timerRef.current` not cleared on unmount | Add unmount effect: `useEffect(() => { return () => { if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; } }; }, []);` |
| **3. Tooltip** | **3.2** | Escape Event Propagation Collision | Escape dismisses tooltip but bubbles to parent `Dialog` listener | In `handleKeyDown`: if `e.key === 'Escape'`, call `e.stopPropagation()` before `hideTooltip()` |
| **3. Badge** | **3.3** | Hex & Variant Purge | No `#...` and no `terra`/`dourado` | Already passes |
| **3. Badge** | **3.4** | `role="status"` Live Region | Note: Do NOT remove `role="status"` (see Section 4 for cross-suite conflict analysis) | Keep `role="status"` to protect `tests/m6-challenger-ui.test.mjs:495` |
| **4. Card** | **4.1 & 4.2** | Interactive & Glass Tokens | Keyboard accessibility and CSS variables | Already passes |

---

## 3. Blast Radius & Dependency Impact Analysis

An exhaustive repository scan was conducted across all files in `app/`, `components/`, and `lib/` to assess consumer impact for each affected artifact.

### 3.1 `Dialog` (`components/ui/dialog.tsx`)
- **Direct Consumers**:
  - `components/ui/modal.tsx`: Re-exports `Dialog as Modal` and `DialogProps as ModalProps`.
  - `components/ui/index.ts`: Barrel export (`export * from './dialog'`).
- **Audit of Other Dialogs in App**:
  - `components/dashboard/documents/document-dialog.tsx`: Implements custom inline modal overlay (`fixed inset-0`). Does not import `Dialog` or `Modal`.
  - `components/dashboard/herd/animal-dialog.tsx`: Implements custom inline modal overlay (`fixed inset-0`). Does not import `Dialog` or `Modal`.
  - Zero pages in `app/` currently render `<Dialog>` or `<Modal>` directly.
- **Blast Radius**: **SAFE (ZERO REGRESSION RISK)**. Hardening `Dialog` focus trap and ARIA alignment makes the primitive fully accessible for future modals without affecting any active routes.

### 3.2 `Tabs` (`components/ui/tabs.tsx`)
- **Direct Consumers**:
  - `components/ui/index.ts`: Barrel export (`export * from './tabs'`).
- **Audit of Other Tabs in App**:
  - Grep sweeps for `<Tabs` across all files in `app/` and `components/` returned 0 occurrences. (The homepage uses inline state buttons for demo tabs).
- **Blast Radius**: **SAFE (ZERO REGRESSION RISK)**. Fixing the roving tabindex and adding ARIA linkage contracts ensures standard WAI-ARIA compliance for any upcoming consumer.

### 3.3 `Tooltip` (`components/ui/tooltip.tsx`)
- **Direct Consumers**:
  - `components/ui/index.ts`: Barrel export (`export * from './tooltip'`).
- **Audit of Tooltip in App**:
  - Grep sweeps for `<Tooltip` across `app/` and `components/` returned 0 active usages.
- **Blast Radius**: **SAFE (ZERO REGRESSION RISK)**. Adding `e.stopPropagation()` on Escape and the unmount timer cleanup prevents memory leaks and modal closure collisions.

### 3.4 `fallback-engine` (`lib/ai/fallback-engine.ts` & `lib/ai/fallback-engine.js`)
- **Direct Consumers**:
  - `lib/ai/index.ts`: Barrel export (`export * from './fallback-engine'`).
  - `lib/ai/openai.client.ts`: Imports `fallbackCopilotEngine` as fallback decision tree when OpenAI key is missing or API errors occur.
- **Indirect Downstream Consumers**:
  - `app/api/copilot/route.ts`: Calls `generateCopilotAnswer` which delegates to `fallbackCopilotEngine`.
  - `components/dashboard/copilot/copilot-chat.tsx`: Consumes `h.badgeClass` at line 273:
    ```tsx
    <strong className={`mt-0.5 block font-semibold ${h.badgeClass || 'text-foreground'}`}>
    ```
- **Changes in Iteration 2**:
  - In `lib/ai/fallback-engine.ts` and `lib/ai/fallback-engine.js`:
    - `text-emerald-500` → `text-[var(--olho-pine-700)]`
    - `text-red-500` → `text-[var(--olho-clay-600)]`
    - `text-stone-400` → `text-[var(--olho-ink-600)]`
    - `text-amber-500` → `text-[var(--olho-amber-500)]`
- **Blast Radius**: **SAFE & MANDATORY**.
  - `copilot-chat.tsx` simply renders the class string. Tailwind compiles arbitrary values (`text-[var(--olho-*)]`) deterministically into the DOM.
  - Return types, highlight keys (`label`, `value`, `badgeClass`), and AI response structures remain 100% identical.
  - Eliminates the legacy color leakage into the browser DOM flagged by Challenger 2.

### 3.5 `financial-charts` (`components/dashboard/finance/financial-charts.tsx`)
- **Direct Consumers**:
  - `app/dashboard/financeiro/page.tsx:9`: Imports `FinancialCharts`.
  - Rendered at line 26: `<FinancialCharts summary={summary} />`.
- **Changes in Iteration 2**:
  - Line 67: Replace non-existent Tailwind class `hover:bg-olho-clay-500` with `hover:opacity-85` (or `hover:bg-[var(--olho-clay-600)]/85`).
  - Line 106: Category distribution palette references `--chart-color-5`.
  - In `app/globals.css:71`: Replace purple `#67557d` with `var(--olho-ink-600)`.
- **Blast Radius**: **SAFE & CORRECTIVE**.
  - Restores hover visual feedback on the expense bars in the financial monthly flow chart.
  - Interface `FinancialChartsProps` is unchanged.
  - Fixes the prohibited purple hue without affecting data calculations or layout.

### 3.6 Remaining Color Fixes
1. `components/dashboard/finance/invoice-dropzone.tsx:118`:
   - Replace `bg-[#f8e5df] text-[#752f22]` with `bg-clay-100 text-clay-900`.
   - Blast radius: Pure utility class substitution using existing `@layer utilities` in `globals.css`.
2. `app/dashboard/clima/page.tsx:13`:
   - Replace `bg-[#f8e5df] text-[#752f22]` with `bg-clay-100 text-clay-900`.
   - Blast radius: Isolated to error container on weather page.
3. `components/dashboard/shell/sidebar.tsx:32`:
   - Replace `text-[#f7d38d]` with `text-[var(--olho-amber-500)]`.
   - Blast radius: Navigation badge text color aligned with design tokens.
4. `components/dashboard/smart-map/smart-map-view.tsx:21-22`:
   - Replace `sede: '#6D4AFF'` (purple) with `#102A1D` (pine-900) or `#A9533D` (clay-600).
   - Replace `agua: '#2D83C5'` with `#3F7180` (sky-600).
   - Replace `outro: '#6B7280'` with `#4F5E54` (ink-600).
   - Blast radius: Leaflet polygon fill colors; zero impact on coordinates or GIS calculations.
5. `lib/validators/auth.ts:62-83` & `lib/validators/auth.js:64-68`:
   - Replace `bg-red-500`, `bg-zinc-700`, `bg-amber-500`, `bg-emerald-400`, `bg-emerald-500` with design tokens: `bg-[var(--olho-clay-600)]`, `bg-[var(--olho-line)]`, `bg-[var(--olho-amber-500)]`, `bg-[var(--olho-pine-600)]`, `bg-[var(--olho-pine-700)]`.
   - Blast radius: `password-strength-meter.tsx` already uses its own tokenized bars, so this cleans up the validator's exported `colorClass` without touching UI behavior.

---

## 4. Cross-Test Suite Regression Guard (Critical Discoveries)

Our deep inspection of other existing test suites in `tests/` uncovered **two vital regression risks** that Worker must heed:

### ⚠️ Conflict 1: `Dialog` ARIA String Formatting in `tests/m6-challenger-ui.test.mjs`
- In `tests/m6-challenger-ui.test.mjs` lines 190-191:
  ```js
  assert.ok(dialogContent.includes('aria-labelledby={title ? titleId : undefined}'), 'Dialog must bind titleId to aria-labelledby');
  assert.ok(dialogContent.includes('aria-describedby={description ? descId : undefined}'), 'Dialog must bind descId to aria-describedby');
  ```
- **Risk**: If the worker alters the exact prop expression (e.g. changing to `aria-labelledby={titleId}` or multi-line formatting), `tests/m6-challenger-ui.test.mjs` will **hard-fail**.
- **Guard**: When moving `aria-labelledby` and `aria-describedby` to the inner container (`<div ref={dialogRef} ...>`), maintain the exact single-line string:
  ```tsx
  aria-labelledby={title ? titleId : undefined}
  aria-describedby={description ? descId : undefined}
  ```
  This guarantees that **both** `m1-challenger-primitives.test.mjs` (Test 1.4) and `m6-challenger-ui.test.mjs` pass.

### ⚠️ Conflict 2: `Badge` `role="status"` Conflict
- In `tests/m6-challenger-ui.test.mjs` line 495:
  ```js
  assert.ok(badgeContent.includes('role="status"'), 'Badge must declare role="status"');
  ```
  If `role="status"` is removed, `m6-challenger-ui.test.mjs` throws an `AssertionError` and fails.
- In `tests/m1-challenger-primitives.test.mjs` line 248:
  ```js
  const badgeHasRoleStatus = badgeSource.includes('role="status"');
  if (badgeHasRoleStatus) {
    reportFail('Badge role="status" Live Region Spam', '...', 'LOW');
  }
  ```
  Challenger 1's test logs a `LOW` advisory warning if `role="status"` is present.
- **Guard**: Worker **MUST NOT** delete `role="status"` from `components/ui/badge.tsx`. Challenger 1's verdict rejected the gate solely on `dialog.tsx`, `tabs.tsx`, and `tooltip.tsx`. Preserving `role="status"` in `badge.tsx` prevents breaking the existing UI test suite.

### ⚠️ Conflict 3: `Tooltip` and `Tabs` ARIA Contracts
- `tests/m6-challenger-ui.test.mjs` lines 449-453 and 514-516 require:
  - `tabs.tsx`: `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected={isSelected}`, `if (context.value !== value) return null`.
  - `tooltip.tsx`: `role="tooltip"`, `aria-describedby={isVisible ? tooltipId : undefined}`, `setTimeout`, `delay`.
- **Guard**: All of these strings must be preserved intact during Iteration 2 edits.

---

## 5. Verification Plan & Exact Command Sequence for Worker M1 Iteration 2

Worker M1 Iteration 2 should follow this exact verification sequence upon applying the code edits:

```
┌─────────────────────────────────────────────────────────────┐
│  STAGE 1: Run & Validate Challenger 1 Primitives Harness    │
│  Command: node tests/m1-challenger-primitives.test.mjs      │
│  Expected: 0 HIGH failures, 0 MEDIUM failures               │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│  STAGE 2: Verify Cross-Test Compatibility                   │
│  Command: node tests/m6-challenger-ui.test.mjs              │
│  Command: node tests/m6-ui-components.test.mjs             │
│  Expected: All assertions PASS                              │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│  STAGE 3: Exhaustive Legacy Color & Raw Hex Grep Sweeps     │
│  Query: text-emerald-, bg-emerald-, stone-, purple-,        │
│         text-red-, bg-red-, hover:bg-olho-clay-500,         │
│         #6D4AFF, #67557d, #f8e5df, #752f22, #f7d38d         │
│  Expected: 0 occurrences in app/, components/, lib/         │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│  STAGE 4: TypeScript Strict Verification                    │
│  Command: npm run type-check  (tsc --noEmit)                │
│  Expected: 0 TypeScript errors                              │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│  STAGE 5: Production Next.js Build                          │
│  Command: npm run build  (next build)                       │
│  Expected: Build complete, 0 lint/CSS/compilation errors    │
└─────────────────────────────────────────────────────────────┘
```

### Detailed Command & Grep Specifications:

#### Step 1: Run Challenger 1 Primitives Test
```powershell
node tests/m1-challenger-primitives.test.mjs
```
- Must verify:
  - `✅ [PASS] Dialog Shift+Tab wrap-around correctly handles container focus`
  - `✅ [PASS] Dialog Focus restoration checks DOM connectivity`
  - `✅ [PASS] Dialog ARIA role and focus ref are aligned`
  - `✅ [PASS] Tabs roving tabindex guarantees a reachable tabIndex={0}`
  - `✅ [PASS] Tabs implements full WAI-ARIA aria-controls and aria-labelledby contracts`
  - `✅ [PASS] Tooltip clears timerRef on component unmount`
  - `✅ [PASS] Tooltip Escape handler calls stopPropagation`

#### Step 2: Run Existing UI Component Suites
```powershell
node tests/m6-challenger-ui.test.mjs
node tests/m6-ui-components.test.mjs
```
- Must verify that existing tests pass without assertion errors.

#### Step 3: Automated Ripgrep Sweeps for Prohibited Classes / Hexes
Verify that each of these commands returns zero matches:
1. `rg "text-emerald-" lib/ components/ app/` -> 0 results
2. `rg "bg-emerald-" lib/ components/ app/` -> 0 results
3. `rg "stone-" lib/ components/ app/` -> 0 results
4. `rg "text-red-" lib/ components/ app/` -> 0 results
5. `rg "bg-red-" lib/ components/ app/` -> 0 results
6. `rg "hover:bg-olho-clay-500" components/` -> 0 results
7. `rg "#6D4AFF" components/` -> 0 results
8. `rg "#67557d" app/ globals.css` -> 0 results
9. `rg "#f8e5df" components/ app/` -> 0 results
10. `rg "#752f22" components/ app/` -> 0 results
11. `rg "#f7d38d" components/` -> 0 results

#### Step 4: Strict Type Checking
```powershell
npm run type-check
```
- Must return `exit code 0`.

#### Step 5: Next.js Production Build
```powershell
npm run build
```
- Must output successful compilation for all App Router routes (`/`, `/login`, `/dashboard`, `/dashboard/financeiro`, `/dashboard/clima`, etc.).

---

## 6. Summary Checklist for Worker M1 Iteration 2

- [ ] **`components/ui/dialog.tsx`**:
  - [ ] Add `document.activeElement === dialogRef.current` to Shift+Tab check.
  - [ ] Add `.isConnected` check to focus restoration.
  - [ ] Move `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby` to inner container with `ref={dialogRef}`.
  - [ ] Refine `FOCUSABLE_SELECTOR` to handle negative tabindexes.
- [ ] **`components/ui/tabs.tsx`**:
  - [ ] Roving tabindex guarantees reachable `tabIndex={0}` even when `defaultValue` is unset.
  - [ ] Add `id` and `aria-controls` to `TabsTrigger`; add `id` and `aria-labelledby` to `TabsContent`.
  - [ ] Add `orientation` prop to `TabsListProps` and `aria-orientation={orientation}`.
- [ ] **`components/ui/tooltip.tsx`**:
  - [ ] Add `e.stopPropagation()` on `Escape` key down.
  - [ ] Add `useEffect` unmount cleanup for `timerRef.current`.
- [ ] **`components/ui/badge.tsx`**:
  - [ ] Retain `role="status"` to satisfy `tests/m6-challenger-ui.test.mjs`.
- [ ] **`lib/ai/fallback-engine.ts` & `lib/ai/fallback-engine.js`**:
  - [ ] Replace `text-emerald-500` with `text-[var(--olho-pine-700)]`.
  - [ ] Replace `text-red-500` with `text-[var(--olho-clay-600)]`.
  - [ ] Replace `text-stone-400` with `text-[var(--olho-ink-600)]`.
  - [ ] Replace `text-amber-500` with `text-[var(--olho-amber-500)]`.
- [ ] **`components/dashboard/finance/financial-charts.tsx`**:
  - [ ] Line 67: Replace `hover:bg-olho-clay-500` with `hover:opacity-85`.
- [ ] **`app/globals.css`**:
  - [ ] Line 71: Replace purple `#67557d` with `var(--olho-ink-600)`.
- [ ] **`components/dashboard/finance/invoice-dropzone.tsx`**:
  - [ ] Line 118: Replace `bg-[#f8e5df] text-[#752f22]` with `bg-clay-100 text-clay-900`.
- [ ] **`app/dashboard/clima/page.tsx`**:
  - [ ] Line 13: Replace `bg-[#f8e5df] text-[#752f22]` with `bg-clay-100 text-clay-900`.
- [ ] **`components/dashboard/shell/sidebar.tsx`**:
  - [ ] Line 32: Replace `text-[#f7d38d]` with `text-[var(--olho-amber-500)]`.
- [ ] **`components/dashboard/smart-map/smart-map-view.tsx`**:
  - [ ] Replace `#6D4AFF` with `#102A1D` or `#A9533D`.
  - [ ] Replace `#2D83C5` with `#3F7180`.
- [ ] **`lib/validators/auth.ts` & `lib/validators/auth.js`**:
  - [ ] Replace `bg-red-500`, `bg-zinc-700`, `bg-amber-500`, `bg-emerald-400`, `bg-emerald-500` with design tokens.
- [ ] **Run Verification Pipeline**:
  - [ ] Run `tests/m1-challenger-primitives.test.mjs`.
  - [ ] Run `tests/m6-challenger-ui.test.mjs`.
  - [ ] Ripgrep sweep for 0 legacy classes.
  - [ ] Run `npm run type-check`.
  - [ ] Run `npm run build`.
