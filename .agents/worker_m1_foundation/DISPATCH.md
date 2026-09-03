## 2026-08-31T23:48:58Z
You are the Worker for Milestone 1: Next.js Foundation, TypeScript Strict Baseline & Core Utilities.
Your working directory is: c:\OLHO\.agents\worker_m1_foundation

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\MIGRATION_MAP.md`, `c:\OLHO\PROJECT.md`, and `c:\OLHO\docs\GENERATION_3_STATE.md`.
2. Implement Milestone 1 files with high fidelity, zero type errors, strict TypeScript mode:
   - `package.json`: Configure Next.js 15+, React 19, `@supabase/ssr`, `@supabase/supabase-js`, `lucide-react`, `clsx`, `tailwind-merge`, `openai`, `mercadopago`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `tailwindcss`, `postcss`, `autoprefixer`.
   - `tsconfig.json`: Strict mode (`"strict": true`), path aliases (`"@/*": ["./*"]`).
   - `next.config.ts`: Next.js configuration preserving security headers.
   - `tailwind.config.ts` and `postcss.config.mjs`: Supporting all OLHO design tokens (`--color-verde-*`, `--color-terra-*`, `--color-dourado-*`, `--color-creme-*`, `--color-slate-*`).
   - `app/layout.tsx`: Root layout importing `globals.css`, setting DM Sans font, metadata in PT-BR, theme providers.
   - `app/globals.css`: Complete CSS design tokens from `stylesheets/variables.css`, light/dark themes, Field Mode (`[data-field-mode="true"]`), animations, typography scale.
   - `types/`:
     - `types/tenant.types.ts`
     - `types/finance.types.ts`
     - `types/herd.types.ts`
     - `types/documents.types.ts`
     - `types/weather.types.ts`
     - `types/subscription.types.ts`
     - `types/copilot.types.ts`
     - `types/timeline.types.ts`
     - `types/database.types.ts`
   - `lib/utils/`:
     - `lib/utils/formatters.ts` (`formatarMoeda`, `formatarData`, `formatarDataExtenso`, `formatarDocumento`, `formatarTelefone`)
     - `lib/utils/parsers.ts` (`parseNumeroBR`, `parseMoedaBR`, `senhaForte`, `normalizarTexto`)
     - `lib/utils/validators.ts` (`validarCPF`, `validarCNPJ`, `validarCoordenadasBR`, `parseNFeXML`, file upload validator)
     - `lib/utils/export.ts` (`escapeCsv`, `gerarConteudoCSV`, formula injection protection)
     - `lib/constants/categories.ts` (all 27 rural accounting categories + keyword suggestions)
     - `lib/constants/navigation.ts`
   - Ensure the legacy `index.html` remains untouched.
3. Write your progress to `c:\OLHO\.agents\worker_m1_foundation\progress.md` and your complete handoff report to `c:\OLHO\.agents\worker_m1_foundation\handoff.md`.
4. Send a message to the orchestrator when finished.

## 2026-08-31T23:50:08Z
**Context**: Milestone 1 Implementation
**Content**: Reminder: You can proceed directly with creating and writing all the target files (`package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `app/layout.tsx`, `app/globals.css`, `types/*`, `lib/utils/*`, `lib/constants/*`) using `write_to_file`.
**Action**: Please implement all Milestone 1 files and submit your handoff report to `c:\OLHO\.agents\worker_m1_foundation\handoff.md`.

## 2026-09-03T00:47:32Z
You are the Implementation Worker for Milestone 1: Fundação e Primitivos (R1) of OLHO.
Your working directory is: c:\OLHO\.agents\worker_m1_foundation
Project root: c:\OLHO
Parent orchestrator: c:\OLHO\.agents\orchestrator_visual (Conversation ID: 8db21288-ce24-4043-9a48-34c1045452f6)

MANDATORY FIRST STEP:
Read the authoritative user request at c:\OLHO\.agents\ORIGINAL_REQUEST.md, project plan at c:\OLHO\.agents\orchestrator_visual\PROJECT.md, design specification at c:\OLHO\DESIGN.md, and the exhaustive Explorer audit at c:\OLHO\.agents\explorer_visual_foundation\foundation_inventory.md and c:\OLHO\.agents\spec_miner_visual_design\spec_inventory.md.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

EXCLUSIVE FILE OWNERSHIP FOR M1:
- `app/globals.css`
- `components/ui/dialog.tsx`
- `components/ui/tabs.tsx`
- `components/ui/tooltip.tsx`
- `components/ui/badge.tsx`
- `components/ui/card.tsx`
- `components/ui/index.ts`
- The 34 component files cataloged in `foundation_inventory.md` containing legacy/ad-hoc colors to be purged and replaced by OLHO semantic tokens.

TASKS:
1. `app/globals.css`:
   - Remove the dead override patch lines 118-121 (`.auth-card [class*='bg-emerald-950']`, etc.). Ensure the 16 `--olho-*` tokens and Shadcn variables remain pristine.
2. Hardening of UI Primitives in `components/ui/`:
   - `dialog.tsx`: Implement Focus Trap (keep Tab focus within dialog when open) and restore focus to trigger button on close. Preserve Escape key handler and backdrop styling.
   - `tabs.tsx`: Implement keyboard navigation using arrow keys (`ArrowLeft`/`ArrowRight`) according to WAI-ARIA tab pattern.
   - `tooltip.tsx`: Implement Escape key handler to dismiss open tooltips (WCAG 2.1 1.4.13).
   - `badge.tsx`: Purge legacy variants (`terra`, `dourado`) and hardcoded hex values (`#fff8e1`, `#70430a`, `#f8e5df`, etc.). Replace with OLHO semantic tokens (`variant="warning"` using `bg-amber-100 text-amber-900`, `variant="destructive"` using `bg-clay-100 text-clay-900`, `variant="success"` using `bg-sage-200 text-pine-950`).
   - `card.tsx`: Remove reference to non-existent `.glass-panel` class in `glass` variant, replacing with appropriate token-based styling.
3. Purge Legacy/Ad-Hoc Colors (140 occurrences across 34 files as detailed in `foundation_inventory.md`):
   - Replace prohibited purple/violet classes in `components/dashboard/herd/herd-kpi-cards.tsx` (lines 92, 94: `text-purple-500`, `text-violet-700`) and `components/dashboard/smart-map/smart-map-view.tsx` (line 155: `text-violet-700`) with OLHO tokens (`text-olho-pine-700` or `text-olho-sky-600`).
   - Replace `stone-*` classes (e.g. `components/dashboard/copilot/copilot-chat.tsx`, `components/dashboard/finance/financial-ledger-table.tsx`, `components/dashboard/finance/category-accordion.tsx`, `components/dashboard/documents/document-card-grid.tsx`) with `olho-ink-600` or `olho-line` or `olho-mist`.
   - Replace `emerald-*` classes with `olho-pine-700` or `olho-pine-600` or `olho-sage-500`.
   - Replace ad-hoc `red-*` / `rose-*` in dashboard cards/ledger with `olho-clay-600`.
   - Replace ad-hoc `amber-*` with `olho-amber-500`.
4. Verification & Validation:
   - Run `npm run type-check` (or `npx tsc --noEmit`) to verify zero TypeScript errors.
   - Run `npm run build` or Tailwind compilation to verify zero CSS/Tailwind errors.
   - Re-run grep for `stone-`, `emerald-`, `purple-`, `violet-` to confirm clean purge.

