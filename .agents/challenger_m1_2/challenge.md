# Adversarial Challenge Report — Milestone 1: Fundação e Primitivos (R1)

**Agent**: `challenger_m1_2` (Challenger 2 — Empirical & Adversarial Challenger)  
**Milestone**: Milestone 1: Fundação e Primitivos (R1)  
**Date**: 2026-09-03  
**Verdict**: **REJECT**  

---

## Challenge Summary

**Overall risk assessment**: **HIGH**

While `worker_m1_foundation` successfully executed significant parts of the migration across 24 dashboard components and hardened UI primitives in `components/ui/`, an exhaustive empirical sweep across the entire repository revealed that:
1. Prohibited legacy colors (`emerald-500`, `stone-400`, `red-500`) remain embedded in `lib/ai/fallback-engine.ts` and `lib/ai/fallback-engine.js`, which are directly rendered as live classes in `components/dashboard/copilot/copilot-chat.tsx`.
2. A non-existent design token class `hover:bg-olho-clay-500` was introduced in `components/dashboard/finance/financial-charts.tsx`, producing a dead, uncompiled CSS class (`olho-clay-500` does not exist in `tailwind.config.ts` or `DESIGN.md`).
3. Raw hardcoded hex values (`bg-[#f8e5df]`, `text-[#752f22]`, `text-[#f7d38d]`, `#1F6B49`, `#6D4AFF`, `#111827`) were missed and remain in production UI components (`invoice-dropzone.tsx`, `clima/page.tsx`, `sidebar.tsx`, `smart-map-view.tsx`).
4. Prohibited purple/violet hex (`#67557d`) was designated as `--chart-color-5` in `app/globals.css:71` and rendered in `financial-charts.tsx`.

---

## Challenges

### [High] Challenge 1: Unpurged Legacy Color Classes in AI Engine Rendered Directly into UI

- **Assumption challenged**: The worker assumed in `handoff.md` that legacy and ad-hoc color classes were 100% purged across the application because grep scans in `components/` returned 0 results.
- **Attack scenario**: When a user queries the Copilot assistant (or when OpenAI is offline / in fallback mode), `fallbackCopilotEngine` in `lib/ai/fallback-engine.ts` generates structured `CopilotHighlight` objects with `badgeClass` property values:
  - `lib/ai/fallback-engine.ts:63`: `badgeClass: isPositive ? 'text-emerald-500' : 'text-red-500'`
  - `lib/ai/fallback-engine.ts:172`: `badgeClass: canSpray ? 'text-emerald-500' : 'text-amber-500'`
  - `lib/ai/fallback-engine.ts:177`: `badgeClass: current.deltaT >= 2 && current.deltaT <= 8 ? 'text-emerald-500' : 'text-amber-500'`
  - `lib/ai/fallback-engine.ts:264`: `badgeClass: isOverstocked ? 'text-amber-500' : 'text-emerald-500'`
  - `lib/ai/fallback-engine.ts:352`: `badgeClass: expired.length > 0 ? 'text-red-500' : expiringSoon.length > 0 ? 'text-amber-500' : 'text-emerald-500'`
  - `lib/ai/fallback-engine.ts:357`: `badgeClass: expired.length > 0 ? 'text-red-500' : 'text-stone-400'`
  - `lib/ai/fallback-engine.ts:362`: `badgeClass: expiringSoon.length > 0 ? 'text-amber-500' : 'text-stone-400'`
  
  In `components/dashboard/copilot/copilot-chat.tsx:273`:
  ```tsx
  <strong className={`mt-0.5 block font-semibold ${h.badgeClass || 'text-foreground'}`}>
  ```
  These highlight elements are injected directly into the DOM, reviving the forbidden legacy `emerald-500`, `stone-400`, and `red-500` styles right inside the Copilot chat UI. Additionally, identical unpurged classes exist in `lib/ai/fallback-engine.js`, `lib/validators/auth.ts:79,83` (`bg-emerald-400`, `bg-emerald-500`), and `lib/validators/auth.js:64,68`.
- **Blast radius**: Violates `DESIGN.md` Section 4 palette rules, causes visual incoherence between dashboard and copilot chat cards, and leaves legacy Tailwind classes active in the CSS build.
- **Mitigation**: Update `badgeClass` values in `lib/ai/fallback-engine.ts` and `lib/ai/fallback-engine.js` to use OLHO design tokens:
  - `text-emerald-500` → `text-[var(--olho-pine-700)]`
  - `text-red-500` → `text-[var(--olho-clay-600)]`
  - `text-stone-400` → `text-[var(--olho-ink-600)]`
  - `text-amber-500` → `text-[var(--olho-amber-500)]`
  Update `lib/validators/auth.ts` and `lib/validators/auth.js` to use token classes (`bg-[var(--olho-pine-700)]`, etc.).

---

### [High] Challenge 2: Non-Existent Design Token Class `hover:bg-olho-clay-500` in Financial Charts

- **Assumption challenged**: The worker assumed that substituting legacy colors in `components/dashboard/finance/financial-charts.tsx` with `olho-*` prefix classes was correct.
- **Attack scenario**: In `components/dashboard/finance/financial-charts.tsx:67`:
  ```tsx
  {/* Expense Bar */}
  <div
    style={{ height: `${Math.max(4, expHeight)}px` }}
    title={`Despesa: ${formatarMoeda(m.expense)}`}
    className="w-3.5 rounded-t-md bg-olho-clay-600 transition-all hover:bg-olho-clay-500 sm:w-4"
  />
  ```
  An inspection of `tailwind.config.ts:19` reveals:
  ```ts
  clay: { 600: 'var(--olho-clay-600)' }
  ```
  And `DESIGN.md` Section 4 defines only `--olho-clay-600: #A9533D`. There is NO `500` shade for `clay` in the entire project design system.
- **Blast radius**: `hover:bg-olho-clay-500` fails to generate any CSS rule in the Tailwind build. When a user hovers over the expense bars in the Monthly Cash Flow chart, no hover effect triggers, creating a broken interaction state unlike the revenue bars (`hover:bg-olho-pine-600`, which functions properly).
- **Mitigation**: Replace `hover:bg-olho-clay-500` with `hover:opacity-85` or `hover:bg-[var(--olho-clay-600)]/85`.

---

### [Medium] Challenge 3: Hardcoded Arbitrary Hex Colors Missed in Active Views

- **Assumption challenged**: The worker reported in `handoff.md` that all hardcoded hex values (`#fff8e1`, `#70430a`, `#f8e5df`, `#e5f0f2`, `#24515d`) were purged.
- **Attack scenario**: Exhaustive regex sweep for `#[0-9a-fA-F]{3,8}\b` detected that raw hex values remain hardcoded in active UI components:
  1. `components/dashboard/finance/invoice-dropzone.tsx:118`:
     ```tsx
     <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[var(--olho-clay-600)] bg-[#f8e5df] p-3 text-xs text-[#752f22]">
     ```
     Uses raw hexes `bg-[#f8e5df]` and `text-[#752f22]`, bypassing the semantic utility classes `.bg-clay-100` and `.text-clay-900` defined in `globals.css:143-144`.
  2. `app/dashboard/clima/page.tsx:13`:
     ```tsx
     <div className="rounded-2xl border border-[var(--olho-clay-600)] bg-[#f8e5df] p-5 text-sm text-[#752f22]">{(err as Error).message}</div>
     ```
     Exact same raw hexes hardcoded in the Clima page error state.
  3. `components/dashboard/shell/sidebar.tsx:32`:
     ```tsx
     {item.badge && <span className="rounded-md bg-[var(--olho-amber-500)]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#f7d38d]">{item.badge}</span>}
     ```
     Uses raw `#f7d38d` for badge text on pine sidebar.
  4. `components/dashboard/smart-map/smart-map-view.tsx:21-22, 109`:
     ```ts
     const AREA_COLORS: Record<FarmAreaType, string> = {
       curral: '#A35B21', lavoura: '#D28A17', pastagem: '#1F6B49', reserva: '#138A8A',
       sede: '#6D4AFF', estrada: '#8B8178', agua: '#2D83C5', outro: '#6B7280',
     };
     ```
     Contains hardcoded `#1F6B49` (the hex for `--olho-pine-700`) and prohibited AI purple `#6D4AFF`, plus Leaflet drawing line `color: '#111827'` at line 109.
- **Blast radius**: Inconsistency across themes, breaking centralization of design tokens.
- **Mitigation**:
  - Replace `bg-[#f8e5df] text-[#752f22]` with `bg-clay-100 text-clay-900` in `invoice-dropzone.tsx` and `clima/page.tsx`.
  - Replace `text-[#f7d38d]` with `text-[var(--olho-amber-500)]` or appropriate contrast token in `sidebar.tsx`.
  - Harmonize `smart-map-view.tsx` area colors with `DESIGN.md` tokens and replace `#6D4AFF` with an approved non-neon tone.

---

### [Medium] Challenge 4: Prohibited AI Purple in `globals.css` Token Configuration

- **Assumption challenged**: The worker claimed in `handoff.md` that in `components/dashboard/finance/financial-charts.tsx:35`, `bg-red-500` was replaced with `bg-[var(--chart-color-5)]`.
- **Attack scenario**: Inspecting `app/globals.css:71`:
  ```css
  --chart-color-5: #67557d;
  ```
  `#67557d` is a purple/violet hex (RGB: 103, 85, 125). `DESIGN.md` Section 15 explicitly forbids AI purple and neon tones ("Não usar verde neon, roxo de IA, gradiente ou glow como atalho de modernidade").
- **Blast radius**: Introducing a purple token into the core chart palette violates the aesthetic identity of the "Pulso de Campo" direction.
- **Mitigation**: Replace `--chart-color-5` in `app/globals.css:71` with an approved natural earthy or terracotta shade (e.g. Clay `--olho-clay-600` or a warm earth tone).

---

## Stress Test Results

| Test Scenario | Target File | Expected Behavior | Actual Behavior | Result |
|---|---|---|---|---|
| **ST-01**: Grep for `(stone\|emerald\|purple\|violet)-(50..950)` in `components/` | `components/**/*.tsx` | 0 occurrences | 0 occurrences | **PASS** |
| **ST-02**: Grep for `(stone\|emerald\|purple\|violet)-(50..950)` in `app/` | `app/**/*.tsx` | 0 occurrences | 0 occurrences | **PASS** |
| **ST-03**: Grep for legacy colors across entire repo | `lib/ai/fallback-engine.ts`, `lib/validators/auth.ts` | 0 legacy classes | 18 occurrences of `emerald-500`, `stone-400`, `red-500`, `emerald-400` | **FAIL** |
| **ST-04**: Copilot UI render verification for `h.badgeClass` | `components/dashboard/copilot/copilot-chat.tsx:273` | Renders token-based classes | Injects unpurged `text-emerald-500`, `text-stone-400`, `text-red-500` into DOM | **FAIL** |
| **ST-05**: Check validity of all `olho-*` Tailwind classes | `components/dashboard/finance/financial-charts.tsx:67` | All referenced tokens exist in `tailwind.config.ts` | `hover:bg-olho-clay-500` is non-existent (uncompiled dead class) | **FAIL** |
| **ST-06**: Scan for raw hex colors in components and pages | `invoice-dropzone.tsx:118`, `clima/page.tsx:13`, `sidebar.tsx:32` | All hexes use tokens or `@layer utilities` | Raw `#f8e5df`, `#752f22`, `#f7d38d`, `#1F6B49`, `#6D4AFF` found | **FAIL** |
| **ST-07**: Check CSS variable syntax and bracket closure | All `var(--olho-*)` usages | Valid syntax and matched brackets | All `var(--olho-*)` brackets properly closed | **PASS** |
| **ST-08**: Chart palette compliance with DESIGN.md Section 15 | `app/globals.css:71` | No purple/violet AI colors | `--chart-color-5: #67557d` is purple/violet | **FAIL** |

---

## Unchallenged Areas

- Backend database schemas, RLS policies, and Supabase RPC functions were not stress-tested as they are explicitly out of scope for Milestone 1 (UI Foundation & Primitives).
