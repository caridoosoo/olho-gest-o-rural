## 2026-08-31T21:24:25Z
You are the Worker for Milestone 4: Core Domain Services & Management Views.
Your working directory is: c:\OLHO\.agents\worker_m4_domain

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\MIGRATION_MAP.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\docs\GENERATION_3_STATE.md`, and existing services in `src/services/` and `src/ui/views/`.
2. Implement all core domain services, server actions, and management views with strict TypeScript, genuine logic, and Direction C (Modern Field Technology) visual language:
   - Services in `lib/services/`:
     - `lib/services/tenant.service.ts`: Multi-farm context resolution, farm listing, farm creation, farm switching.
     - `lib/services/finance.service.ts`: Financial ledger queries (`financial_entries`, `parties`, `finance_categories`), category item balance calculation, invoice ingestion.
     - `lib/services/herd.service.ts`: Cattle records CRUD (`animals`), zootechnical metrics (Matrizes, Touros, Bezerros, UA/ha pasture stocking rate).
     - `lib/services/documents.service.ts`: Document records CRUD (`documents`), expiration badge engine (`Vencido`, `Vence em X dias`, `Válido`), soft delete.
     - `lib/services/weather.service.ts`: Open-Meteo API consumer with Delta T psychrometrics, spraying feasibility advisory, and 7-day forecast.
   - Server Actions in `app/actions/`:
     - `app/actions/tenant.actions.ts`, `app/actions/finance.actions.ts`, `app/actions/herd.actions.ts`, `app/actions/documents.actions.ts`.
   - Views in `app/dashboard/`:
     - `app/dashboard/lancar-nf/page.tsx` (Feature 4: Invoice drag-and-drop & form)
     - `app/dashboard/financeiro/page.tsx` (Feature 5: Financial charts & balances)
     - `app/dashboard/categorias/page.tsx` (Feature 6: 27 rural categories accordion)
     - `app/dashboard/itens-manuais/page.tsx` (Feature 7: Custom farm items manager)
     - `app/dashboard/relatorios/page.tsx` (Feature 8: Reports & CSV export)
     - `app/dashboard/clima/page.tsx` (Feature 9: Weather telemetry & spraying advisory)
     - `app/dashboard/localizacao/page.tsx` (Feature 10: Farm location & GPS capture)
     - `app/dashboard/documentos/page.tsx` (Feature 11: Compliance documents & modal CRUD)
     - `app/dashboard/rebanho/page.tsx` (Feature 12: Livestock cattle registry & KPIs)
     - `app/dashboard/perfil/page.tsx` (Feature 13: Profile & security)
     - `app/dashboard/smart-map/page.tsx` (Feature 14: Spatial paddock topology & rotational grazing)
     - `app/dashboard/timeline/page.tsx` (Feature 15: Unified chronological activity feed)
   - Supporting dashboard components in `components/dashboard/` (dropzones, tables, dialogs, charts, widgets).
3. Ensure strict TypeScript types (no `any`), PT-BR Sentence case labels, Lucide SVG icons, and genuine loading/empty states when records are absent.
4. Write your progress to `c:\OLHO\.agents\worker_m4_domain\progress.md` and complete handoff report to `c:\OLHO\.agents\worker_m4_domain\handoff.md`.
5. Send a message to the orchestrator when finished.
