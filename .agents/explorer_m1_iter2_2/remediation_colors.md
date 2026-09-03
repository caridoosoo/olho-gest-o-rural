# Remediation Strategy: Color Leaks & Token Purge (Milestone 1 Iteration 2)

**Author**: Explorer 2 (`explorer_m1_iter2_2`)  
**Target Role**: Worker (`worker_m1` / `worker_m1_foundation`)  
**Parent Orchestrator**: `orchestrator_visual` (`8db21288-ce24-4043-9a48-34c1045452f6`)  
**Date**: 2026-09-03  
**Status**: COMPLETE SPECIFICATION FOR IMPLEMENTATION

---

## 1. Executive Summary

During Milestone 1 Iteration 1, Challenger 2 identified four critical categories of color defects:
1. Active leakage of legacy color classes (`text-emerald-500`, `text-stone-400`, `text-red-500`, `text-amber-500`) in AI fallback engines injected directly into the DOM via `components/dashboard/copilot/copilot-chat.tsx:273`.
2. A non-existent token class `hover:bg-olho-clay-500` in `components/dashboard/finance/financial-charts.tsx:67`, generating a dead CSS rule.
3. Raw arbitrary hex colors (`#f8e5df`, `#752f22`, `#f7d38d`, `#6D4AFF`, `#111827`, etc.) in `invoice-dropzone.tsx`, `clima/page.tsx`, `sidebar.tsx`, and `smart-map-view.tsx`.
4. Prohibited AI Purple (`#67557d` / `#6D4AFF`) violating `DESIGN.md` Section 15 ("Não usar verde neon, roxo de IA, gradiente ou glow").

Our investigation performed exhaustive regex sweeps across the entire codebase. In addition to confirming Challenger 2's findings, we uncovered legacy color strings in `lib/validators/auth.ts`, `lib/validators/auth.js`, and `components/dashboard/timeline/timeline-feed.tsx`.

This document specifies the exact before/after code replacements, design token mappings, and verification procedures for the Worker.

---

## 2. Complete Inventory of Color Defects & Fix Specifications

### Defect 1: AI Fallback Engine Legacy Classes Rendered in Copilot Chat

- **Target Files**:
  - `c:\OLHO\lib\ai\fallback-engine.ts`
  - `c:\OLHO\lib\ai\fallback-engine.js`
- **Root Cause**: The fallback engine produces `badgeClass` strings using deprecated Tailwind colors (`emerald-500`, `red-500`, `amber-500`, `stone-400`), which `components/dashboard/copilot/copilot-chat.tsx:273` renders directly as active class names (`${h.badgeClass || 'text-foreground'}`).
- **DESIGN.md Token Mapping**:
  - `text-emerald-500` → `text-[var(--olho-pine-700)]` (Pine 700: `#1F6B49`, healthy/positive)
  - `text-red-500` → `text-[var(--olho-clay-600)]` (Clay 600: `#A9533D`, risk/negative)
  - `text-amber-500` → `text-[var(--olho-amber-500)]` (Amber 500: `#C88A2E`, attention/warning)
  - `text-stone-400` → `text-[var(--olho-ink-600)]` (Ink 600: `#4F5E54`, muted/neutral)

#### Detailed Snippets for `lib/ai/fallback-engine.ts`:

1. **Line 63** (Finance highlight):
```diff
- badgeClass: isPositive ? 'text-emerald-500' : 'text-red-500',
+ badgeClass: isPositive ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-clay-600)]',
```

2. **Line 140** (Weather insufficient telemetry):
```diff
- { label: 'Status telemetria', value: 'GPS não configurado', badgeClass: 'text-amber-500' },
+ { label: 'Status telemetria', value: 'GPS não configurado', badgeClass: 'text-[var(--olho-amber-500)]' },
```

3. **Lines 172 & 177** (Weather spraying status & Delta T):
```diff
- badgeClass: canSpray ? 'text-emerald-500' : 'text-amber-500',
+ badgeClass: canSpray ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-amber-500)]',
```
```diff
- badgeClass: current.deltaT >= 2 && current.deltaT <= 8 ? 'text-emerald-500' : 'text-amber-500',
+ badgeClass: current.deltaT >= 2 && current.deltaT <= 8 ? 'text-[var(--olho-pine-700)]' : 'text-[var(--olho-amber-500)]',
```

4. **Line 264** (Herd stocking rate):
```diff
- badgeClass: isOverstocked ? 'text-amber-500' : 'text-emerald-500',
+ badgeClass: isOverstocked ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-pine-700)]',
```

5. **Lines 352, 357, 362** (Document expiration status):
```diff
- badgeClass: expired.length > 0 ? 'text-red-500' : expiringSoon.length > 0 ? 'text-amber-500' : 'text-emerald-500',
+ badgeClass: expired.length > 0 ? 'text-[var(--olho-clay-600)]' : expiringSoon.length > 0 ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-pine-700)]',
```
```diff
- badgeClass: expired.length > 0 ? 'text-red-500' : 'text-stone-400',
+ badgeClass: expired.length > 0 ? 'text-[var(--olho-clay-600)]' : 'text-[var(--olho-ink-600)]',
```
```diff
- badgeClass: expiringSoon.length > 0 ? 'text-amber-500' : 'text-stone-400',
+ badgeClass: expiringSoon.length > 0 ? 'text-[var(--olho-amber-500)]' : 'text-[var(--olho-ink-600)]',
```

#### Detailed Snippets for `lib/ai/fallback-engine.js`:
Apply identical replacements to matching lines 58, 135, 167, 172, 259, 347, 352, 357 in `lib/ai/fallback-engine.js`.

---

### Defect 2: Password Validator Legacy Classes

- **Target Files**:
  - `c:\OLHO\lib\validators\auth.ts` (lines 62, 67, 71, 75, 79, 83)
  - `c:\OLHO\lib\validators\auth.js` (lines 47, 52, 56, 60, 64, 68)
- **Root Cause**: `checkPasswordStrength` assigns `bg-red-500`, `bg-zinc-700`, `bg-amber-500`, `bg-emerald-400`, and `bg-emerald-500` to `colorClass`.
- **DESIGN.md Token Mapping**:
  - `bg-red-500` → `bg-[var(--olho-clay-600)]`
  - `bg-zinc-700` → `bg-[var(--olho-line)]`
  - `bg-amber-500` → `bg-[var(--olho-amber-500)]`
  - `bg-emerald-400` → `bg-[var(--olho-sky-600)]`
  - `bg-emerald-500` → `bg-[var(--olho-pine-700)]`

#### Detailed Snippets for `lib/validators/auth.ts`:
```diff
  let score = 0;
  let label: PasswordStrengthResult['label'] = 'Muito fraca';
- let colorClass = 'bg-red-500';
+ let colorClass = 'bg-[var(--olho-clay-600)]';

  if (pwd.length === 0) {
    score = 0;
    label = 'Muito fraca';
-   colorClass = 'bg-zinc-700';
+   colorClass = 'bg-[var(--olho-line)]';
  } else if (metCount <= 2) {
    score = 1;
    label = 'Fraca';
-   colorClass = 'bg-red-500';
+   colorClass = 'bg-[var(--olho-clay-600)]';
  } else if (metCount <= 3) {
    score = 2;
    label = 'Média';
-   colorClass = 'bg-amber-500';
+   colorClass = 'bg-[var(--olho-amber-500)]';
  } else if (metCount === 4) {
    score = 3;
    label = 'Boa';
-   colorClass = 'bg-emerald-400';
+   colorClass = 'bg-[var(--olho-sky-600)]';
  } else {
    score = 4;
    label = 'Forte';
-   colorClass = 'bg-emerald-500';
+   colorClass = 'bg-[var(--olho-pine-700)]';
  }
```

#### Detailed Snippets for `lib/validators/auth.js`:
Apply identical substitutions to lines 47-68 in `lib/validators/auth.js`.

---

### Defect 3: Non-Existent Token `hover:bg-olho-clay-500` in Financial Charts

- **Target File**: `c:\OLHO\components\dashboard\finance\financial-charts.tsx` (line 67)
- **Root Cause**: `olho-clay-500` does not exist in `tailwind.config.ts` or `DESIGN.md` (which only specifies `--olho-clay-600`). As a result, Tailwind produces no CSS rule for `hover:bg-olho-clay-500`, leaving expense bars with no hover state.
- **Fix**: Use `hover:opacity-85`. This matches standard Tailwind utility behavior, gives clean and consistent visual feedback across all devices, and avoids inventing non-existent tokens.

#### Detailed Snippet:
```diff
  {/* Expense Bar */}
  <div
    style={{ height: `${Math.max(4, expHeight)}px` }}
    title={`Despesa: ${formatarMoeda(m.expense)}`}
-   className="w-3.5 rounded-t-md bg-olho-clay-600 transition-all hover:bg-olho-clay-500 sm:w-4"
+   className="w-3.5 rounded-t-md bg-olho-clay-600 transition-all hover:opacity-85 sm:w-4"
  />
```

---

### Defect 4: Raw Hex Colors in UI Alert/Error Banners

- **Target Files**:
  - `c:\OLHO\components\dashboard\finance\invoice-dropzone.tsx` (line 118)
  - `c:\OLHO\app\dashboard\clima\page.tsx` (line 13)
- **Root Cause**: Raw hexes `bg-[#f8e5df]` and `text-[#752f22]` were hardcoded instead of using the semantic utilities defined in `app/globals.css:143-145` (`.bg-clay-100`, `.text-clay-900`, `.border-clay-300`).

#### Detailed Snippet for `invoice-dropzone.tsx`:
```diff
  {error && (
-   <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[var(--olho-clay-600)] bg-[#f8e5df] p-3 text-xs text-[#752f22]">
+   <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-clay-300 bg-clay-100 p-3 text-xs text-clay-900">
      <AlertCircle className="h-4 w-4 shrink-0 text-[var(--olho-clay-600)]" />
      <span>{error}</span>
    </div>
  )}
```

#### Detailed Snippet for `app/dashboard/clima/page.tsx`:
```diff
  } catch (err) {
    return (
      <div className="mx-auto max-w-[1240px] space-y-7">
        <PulseHeader
          eyebrow="Clima · indisponível"
          title="Não foi possível atualizar a leitura"
          context="O serviço meteorológico não respondeu. Tente novamente quando houver conexão."
        />
-       <div className="rounded-2xl border border-[var(--olho-clay-600)] bg-[#f8e5df] p-5 text-sm text-[#752f22]">{(err as Error).message}</div>
+       <div className="rounded-2xl border border-clay-300 bg-clay-100 p-5 text-sm text-clay-900">{(err as Error).message}</div>
      </div>
    );
  }
```

---

### Defect 5: Raw Hex Color in Navigation Sidebar Badge

- **Target File**: `c:\OLHO\components\dashboard\shell\sidebar.tsx` (line 32)
- **Root Cause**: Line 32 contains `text-[#f7d38d]` inside the amber badge.
- **Fix**: Replace `text-[#f7d38d]` with `text-[var(--olho-amber-500)]` to use the official design token.

#### Detailed Snippet:
```diff
- {item.badge && <span className="rounded-md bg-[var(--olho-amber-500)]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#f7d38d]">{item.badge}</span>}
+ {item.badge && <span className="rounded-md bg-[var(--olho-amber-500)]/20 px-1.5 py-0.5 text-[9px] font-bold text-[var(--olho-amber-500)]">{item.badge}</span>}
```

---

### Defect 6: Prohibited Purple and Ad-Hoc Hexes in Leaflet Smart Map

- **Target File**: `c:\OLHO\components\dashboard\smart-map\smart-map-view.tsx` (lines 20-23, 109)
- **Root Cause**:
  - `sede: '#6D4AFF'` introduces a forbidden AI purple hex.
  - Arbitrary non-token hexes (`#A35B21`, `#D28A17`, `#138A8A`, `#8B8178`, `#2D83C5`, `#6B7280`, `#111827`) are used instead of OLHO design system hex values.
- **DESIGN.md Token Mapping**:
  - `curral`: `'#A9533D'` (`--olho-clay-600`)
  - `lavoura`: `'#C88A2E'` (`--olho-amber-500`)
  - `pastagem`: `'#1F6B49'` (`--olho-pine-700`)
  - `reserva`: `'#719B78'` (`--olho-sage-500`)
  - `sede`: `'#102A1D'` (`--olho-pine-900`, replaces forbidden purple `#6D4AFF`)
  - `estrada`: `'#4F5E54'` (`--olho-ink-600`)
  - `agua`: `'#3F7180'` (`--olho-sky-600`)
  - `outro`: `'#4F5E54'` (`--olho-ink-600`)
  - Draft polyline: `'#17211B'` (`--olho-ink-900`, replaces `#111827`)

#### Detailed Snippet:
```diff
  const AREA_COLORS: Record<FarmAreaType, string> = {
-   curral: '#A35B21', lavoura: '#D28A17', pastagem: '#1F6B49', reserva: '#138A8A',
-   sede: '#6D4AFF', estrada: '#8B8178', agua: '#2D83C5', outro: '#6B7280',
+   curral: '#A9533D', lavoura: '#C88A2E', pastagem: '#1F6B49', reserva: '#719B78',
+   sede: '#102A1D', estrada: '#4F5E54', agua: '#3F7180', outro: '#4F5E54',
  };
```
```diff
  if (draftPoints.length >= 2) {
-   L.polyline(draftPoints.map(([pointLng, pointLat]) => [pointLat, pointLng] as [number, number]), { color: '#111827', dashArray: '6 6' }).addTo(layersRef.current!);
+   L.polyline(draftPoints.map(([pointLng, pointLat]) => [pointLat, pointLng] as [number, number]), { color: '#17211B', dashArray: '6 6' }).addTo(layersRef.current!);
  }
```

---

### Defect 7: Prohibited AI Purple in Global CSS Token `--chart-color-5` and Financial Charts

- **Target Files**:
  - `c:\OLHO\app\globals.css` (line 71)
  - `c:\OLHO\components\dashboard\finance\financial-charts.tsx` (lines 101-108)
- **Root Cause**: `--chart-color-5: #67557d;` is a purple/violet hex. In `financial-charts.tsx`, line 106 uses `bg-[var(--chart-color-5)]`, rendering purple in the cost-center distribution chart.
- **Fix**:
  - In `app/globals.css:71`: Change `--chart-color-5` to `var(--olho-ink-600)` (natural slate/charcoal `#4F5E54`).
  - In `financial-charts.tsx:106`: Change `'bg-[var(--chart-color-5)]'` to `'bg-olho-ink-600'`.

#### Detailed Snippet for `app/globals.css`:
```diff
    --chart-color-1: var(--olho-pine-700);
    --chart-color-2: var(--olho-sky-600);
    --chart-color-3: var(--olho-amber-500);
    --chart-color-4: var(--olho-clay-600);
-   --chart-color-5: #67557d;
+   --chart-color-5: var(--olho-ink-600);
    --chart-color-6: var(--olho-sage-500);
```

#### Detailed Snippet for `financial-charts.tsx`:
```diff
  const colors = [
    'bg-olho-pine-700',
    'bg-olho-sky-600',
    'bg-olho-amber-500',
    'bg-olho-clay-600',
-   'bg-[var(--chart-color-5)]',
+   'bg-olho-ink-600',
    'bg-olho-sage-500',
  ];
```

---

### Defect 8: Legacy Color Strings in Timeline Event Metadata

- **Target File**: `c:\OLHO\components\dashboard\timeline\timeline-feed.tsx` (lines 52, 68)
- **Root Cause**: Event metadata contains `badge_color: isRevenue ? 'emerald' : 'red'` and `badge_color: 'blue'`.
- **Fix**: Align with semantic token names: `'pine'`, `'clay'`, and `'sky'`.

#### Detailed Snippet:
```diff
  // Financial Entry (line 52)
- badge_color: isRevenue ? 'emerald' : 'red',
+ badge_color: isRevenue ? 'pine' : 'clay',
```
```diff
  // Animal Record (line 68)
- badge_color: 'blue',
+ badge_color: 'sky',
```

---

## 3. Summary of Files to Modify for Worker

| # | File Path | Lines | Action Summary |
|---|-----------|-------|----------------|
| 1 | `lib/ai/fallback-engine.ts` | 63, 140, 172, 177, 264, 352, 357, 362 | Replace `text-emerald-500`, `text-red-500`, `text-amber-500`, `text-stone-400` with `text-[var(--olho-*)]` |
| 2 | `lib/ai/fallback-engine.js` | 58, 135, 167, 172, 259, 347, 352, 357 | Synchronize exact string replacements with `.ts` file |
| 3 | `lib/validators/auth.ts` | 62, 67, 71, 75, 79, 83 | Replace `bg-red-500`, `bg-zinc-700`, `bg-amber-500`, `bg-emerald-400`, `bg-emerald-500` with `bg-[var(--olho-*)]` |
| 4 | `lib/validators/auth.js` | 47, 52, 56, 60, 64, 68 | Synchronize exact string replacements with `.ts` file |
| 5 | `components/dashboard/finance/financial-charts.tsx` | 67, 106 | Replace `hover:bg-olho-clay-500` with `hover:opacity-85`; replace `bg-[var(--chart-color-5)]` with `bg-olho-ink-600` |
| 6 | `components/dashboard/finance/invoice-dropzone.tsx` | 118 | Replace `border-[var(--olho-clay-600)] bg-[#f8e5df] text-[#752f22]` with `border-clay-300 bg-clay-100 text-clay-900` |
| 7 | `app/dashboard/clima/page.tsx` | 13 | Replace `border-[var(--olho-clay-600)] bg-[#f8e5df] text-[#752f22]` with `border-clay-300 bg-clay-100 text-clay-900` |
| 8 | `components/dashboard/shell/sidebar.tsx` | 32 | Replace `text-[#f7d38d]` with `text-[var(--olho-amber-500)]` |
| 9 | `components/dashboard/smart-map/smart-map-view.tsx` | 21-22, 109 | Replace AREA_COLORS with official DESIGN.md hexes; eliminate purple `#6D4AFF`; replace `#111827` with `#17211B` |
| 10 | `app/globals.css` | 71 | Replace `--chart-color-5: #67557d;` with `--chart-color-5: var(--olho-ink-600);` |
| 11 | `components/dashboard/timeline/timeline-feed.tsx` | 52, 68 | Update `badge_color` metadata from `emerald`/`red`/`blue` to `pine`/`clay`/`sky` |

---

## 4. Verification Method

Once the Worker implements the above changes, independent verification can be executed via:

1. **Legacy Color Pattern Check**:
   Grep across `lib/`, `components/`, `app/`:
   `rg "(emerald-|stone-|purple-|violet-|zinc-|red-)" lib/ components/ app/`
   Expected result: 0 occurrences of color class patterns.

2. **Raw Hex Verification**:
   Grep for hardcoded hexes in `.tsx` files:
   `rg "#[0-9a-fA-F]{6}" components/dashboard/finance/ components/dashboard/shell/ app/dashboard/clima/`
   Expected result: 0 arbitrary hexes in `invoice-dropzone.tsx`, `clima/page.tsx`, `sidebar.tsx`.

3. **Smart Map Color Conformance**:
   Inspect `components/dashboard/smart-map/smart-map-view.tsx:21-23` to verify all 8 area colors match `DESIGN.md` Section 4 hexes and purple `#6D4AFF` is absent.

4. **Global CSS Purple Check**:
   Inspect `app/globals.css:71` to verify `--chart-color-5` references `var(--olho-ink-600)`.

5. **Hover Interaction in Financial Charts**:
   Inspect `components/dashboard/finance/financial-charts.tsx:67` to verify `hover:opacity-85` is present and `hover:bg-olho-clay-500` is eliminated.
