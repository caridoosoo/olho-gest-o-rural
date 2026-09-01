## 2026-09-01T05:10:16Z
You are worker_m6_impl working in c:\OLHO\.agents\worker_m6_impl.
Your task: Implementation of Milestone 6 — AAA Visual Identity, Direction A Homepage & Product Polish for OLHO Generation 3.

MANDATORY FIRST STEP: Read ORIGINAL_REQUEST.md at c:\OLHO\ORIGINAL_REQUEST.md or c:\OLHO\.agents\ORIGINAL_REQUEST.md.

Also read the Explorer blueprints and project specs:
- c:\OLHO\PROJECT.md
- c:\OLHO\.agents\explorer_m6_homepage\handoff.md (Direction A Homepage architecture & section designs)
- c:\OLHO\.agents\explorer_m6_tokens\handoff.md (Typography, DM Sans, Sentence case PT-BR audit & SVG icon replacements)
- c:\OLHO\.agents\spec_miner_m6_ui\handoff.md (14 UI Primitives & View Polish specs)

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Core Implementation Deliverables:
1. Direction A Public Homepage (`app/page.tsx` and `components/marketing/*`):
   - Warm cream / forest green / gold aesthetic, rural visual storytelling, DM Sans typography.
   - `components/marketing/navbar.tsx`: Sticky navbar with brand logo, anchor navigation (Recursos, Inteligência, Planos, Sobre), Entrar link (`/login`), and CTA button ("Experimente grátis" -> `/cadastro`).
   - `components/marketing/hero.tsx`: Hero title ("A inteligência que transforma a terra"), value proposition, 14-day trial CTA, interactive live stats counter preview.
   - `components/marketing/trust-bar.tsx`: Metric indicators (Hectares monitorados, rebanhos geridos, NF-e processadas, conformidade).
   - `components/marketing/feature-pillars.tsx`: 4 core storytelling pillars (Financeiro & NF-e XML, Rebanho & Manejo Zootécnico, Conformidade Ambiental, Clima & Copilot Agro).
   - `components/marketing/interactive-demo.tsx`: 4-tab interactive simulated command center view (Dashboard, Copilot Agro, NF-e, Smart Map).
   - `components/marketing/pricing-table.tsx`: Transparent pricing comparison: Free (R$ 0) vs Premium (R$ 97/mês, 14 dias de teste grátis) with feature checklist and direct checkout links.
   - `components/marketing/testimonials.tsx`: Testimonials / Rural Proof from Brazilian producers.
   - `components/marketing/footer.tsx`: Semantic footer with brand, navigation, legal terms, privacy, copyright.
   - `app/page.tsx`: Composite Homepage linking all marketing sections.
2. 14 Core UI Component Primitives (`components/ui/*` and `components/ui/index.ts`):
   - `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `select.tsx`, `dialog.tsx` (or `modal.tsx`), `toast.tsx`, `table.tsx`, `tabs.tsx`, `dropdown-menu.tsx`, `dropzone.tsx`, `alert.tsx`, `skeleton.tsx`, `tooltip.tsx`.
   - Ensure 9-state matrices and ARIA accessibility compliance.
3. Design System & Typography Verification:
   - Single font family: Verify `DM Sans` in `app/layout.tsx` and ensure `tailwind.config.ts` aligns `fontFamily.display` and `fontFamily.sans` exclusively to `DM Sans` (removing any unimported font references).
   - Strict Sentence case PT-BR: Apply Sentence case across all audited views, headers, buttons, tabs, toasts, and status pills (remediating all items identified in `explorer_m6_tokens/handoff.md`).
   - SVG Icon System (Lucide): Ensure 100% SVG icons across all navigation, sidebars, headers, cards, and status indicators (replace any remaining unicode emojis with Lucide SVG components).
4. Automated Test Suites & Verification:
   - Create unit/integration tests for UI primitives, marketing page rendering, and typography/icon consistency (e.g. `tests/m6-ui-components.test.mjs`, `tests/m6-tokens-audit.test.mjs`).
   - Run tests and verify build (`npm run type-check` and `npm run build`).
