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
