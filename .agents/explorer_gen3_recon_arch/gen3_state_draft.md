# OLHO — GENERATION 3 STATE MATRIX & ARCHITECTURAL BASELINE

**Document Version:** 3.0.0 — Target Blueprint  
**Maintained by:** Project Sentinel & Systems Architecture Team  
**Milestone:** Generation 3 Reconnaissance & App Router Transition  

---

## 1. Project Overview & Technology Baseline

OLHO is evolving from a modular vanilla JavaScript SPA (Generation 2) into a production-grade **Next.js App Router + TypeScript (strict mode)** agricultural operating system (Generation 3).

### Locked Technology Stack
- **Framework**: Next.js 15+ (App Router, Server Actions, Route Handlers)
- **Language**: TypeScript Strict Mode (`"strict": true`, zero `any`)
- **Backend / Database**: Supabase PostgreSQL (Existing instance preserved, additive migrations only)
- **Authentication**: Supabase Auth via `@supabase/ssr` with Next.js Middleware session protection
- **Security**: Existing RLS policies + RBAC + Forced RLS + Server-Side Entitlement validation
- **Billing / Payments**: Mercado Pago Preapproval (Free + Premium R$ 97/mo, 14-day trial)
- **AI Intelligence**: OpenAI (Server-side route handler `/api/copilot`, grounded in organization data)
- **Deployment**: Netlify
- **UI / Typography**: PT-BR Sentence case, single primary font family (`DM Sans` + `Fraunces` editorial serif), custom SVG iconography (no emojis in navigation/headers)

---

## 2. Generation 2 Baseline Verification (Audit vs Actual Code)

Every item claimed in `docs/GENERATION_2_STATE.md` has been independently verified against the actual repository code:

| Finding / Item | Gen 2 Claim | Forensic Code Verification | Verification Evidence in Codebase |
|---|---|---|---|
| **CRIT-01** (XSS via innerHTML) | 0 innerHTML in HTML shell | **VERIFIED CLEAN** | `index.html` has 0 occurrences of dynamic `innerHTML`. All DOM rendering in `src/ui/views/` uses `createElement` or safe text nodes. |
| **CRIT-02** (CSP unsafe-inline) | 0 `unsafe-inline` | **VERIFIED CLEAN** | `_headers` (line 14) and `netlify.toml` (line 18, 48) enforce strict CSP without `'unsafe-inline'` for `script-src` and `style-src`. |
| **HIGH-01** (Monolithic frontend) | Extracted into modules | **VERIFIED CLEAN** | 41 ES modules in `src/` (`core/`, `services/`, `ui/components/`, `ui/views/`, `utils/`) and 7 modular stylesheets. |
| **HIGH-02** (Inline handlers) | 0 inline `on*` attributes | **VERIFIED CLEAN** | `index.html` contains 0 inline handlers; global declarative delegation in `src/core/events.js` (`data-action`, `data-submit`, `data-change`, `data-input`). |
| **HIGH-03** (Strong coupling) | Decoupled architecture | **VERIFIED CLEAN** | Pub/Sub EventBus (`src/core/events.js`), reactive state store (`src/core/state.js`), PostgREST service layer. |
| **HIGH-04** (Race conditions) | Guarded concurrency | **VERIFIED CLEAN** | `farmLoadToken` monotonic counter in `src/app.js` (line 66) & `src/core/state.js` prevents stale farm data overwrite; search debounced at 200ms. |
| **HIGH-05** (pt-BR numbers) | Brazilian parsing | **VERIFIED CLEAN** | `src/utils/parsers.js` (`parseNumeroBR`, `parseMoedaBR`) handles Brazilian thousand dot vs decimal comma math; Modulo 11 in `src/utils/validators.js`. |
| **HIGH-06** (Contrast / A11y) | WCAG 2.1 AA tokens | **VERIFIED CLEAN** | Color tokens in `stylesheets/variables.css` meet 4.5:1 ratio; Field Mode in `stylesheets/field-mode.css` provides $\ge 7:1$ high contrast. |
| **MED-01** (Upload validation) | Magic bytes & size check | **VERIFIED CLEAN** | `src/utils/validators.js` enforces 10MB limit, `.xml`/`.pdf` extensions, and XML `<parsererror>` detection. |
| **MED-02** (Global state) | Centralized state store | **VERIFIED CLEAN** | `src/core/state.js` provides immutable snapshotting and partition clearing on tenant switch / logout (`clearFarmData()`). |
| **MED-03** (Robots indexing) | No indexing | **VERIFIED CLEAN** | `robots.txt` contains `Disallow: /`; `_headers` specifies `X-Robots-Tag: noindex, nofollow`. |
| **MED-04** (Password policy) | $\ge 12$ char complexity | **VERIFIED CLEAN** | `src/utils/parsers.js` (`senhaForte`) enforces $\ge 12$ chars, uppercase, lowercase, numbers, and special symbols; live meter in `auth.view.js`. |
| **MED-05** (DOM performance) | Performance profiling | **VERIFIED CLEAN** | `src/core/telemetry.js` (`measureRender`, `startTimer`, `endTimer`) instruments render lifecycles. |
| **MED-06** (Silent errors) | Telemetry ring buffer | **VERIFIED CLEAN** | `src/core/telemetry.js` manages 50-event FIFO buffer and global error traps; `src/core/router.js` provides view error boundary fallback cards. |
| **MED-07** (Semantic HTML) | Accessible form labels | **VERIFIED CLEAN** | `index.html` has explicit `<label for="...">` associations; `src/ui/components/modal.js` implements ARIA dialog and Tab focus trapping. |
| **Database & RLS** | Forced RLS & Triggers | **VERIFIED CLEAN** | 6 migrations in `supabase/migrations/` enforce forced RLS, immutability triggers, and last active owner protection. |

---

## 3. Generation 3 Feature Inventory & State Matrix

| # | Feature Area | Gen 2 State | Gen 3 Target State | Next.js App Router Route | Responsibility & Entitlement |
|---|---|---|---|---|---|
| 1 | **Homepage** | VERIFIED (Static HTML) | **READY FOR MIGRATION** | `app/page.tsx` | Public Marketing (Editorial Agritech) |
| 2 | **Login / Cadastro / Recuperação** | VERIFIED | **READY FOR MIGRATION** | `app/(auth)/login/page.tsx`<br>`app/(auth)/cadastro/page.tsx` | Public Auth (Premium Intelligence) |
| 3 | **Dashboard** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/page.tsx` | Authenticated (Modern Field Tech) |
| 4 | **Lançar NF** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/lancar-nf/page.tsx` | Core Financial Ingestion |
| 5 | **Financeiro / Gráficos** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/financeiro/page.tsx` | Financial Ledger & Visualizations |
| 6 | **Categorias** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/categorias/page.tsx` | 27 Rural Account Classes |
| 7 | **Itens Manuais** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/itens-manuais/page.tsx` | Custom Farm Item Master |
| 8 | **Relatórios** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/relatorios/page.tsx` | Basic (Free) / Advanced (Premium) |
| 9 | **Clima & Previsão** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/clima/page.tsx` | Agro-Meteorological Advisory |
| 10 | **Localização** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/localizacao/page.tsx` | Farm Boundary & Geo-Registry |
| 11 | **Documentos** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/documentos/page.tsx` | Compliance & Expiration Alerts |
| 12 | **Rebanho** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/rebanho/page.tsx` | Livestock Registry & KPIs |
| 13 | **Perfil** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/perfil/page.tsx` | Profile & Security Settings |
| 14 | **Smart Map** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/smart-map/page.tsx` | Spatial Topology & Paddock View |
| 15 | **Timeline** | VERIFIED | **READY FOR MIGRATION** | `app/dashboard/timeline/page.tsx` | Cross-Domain Activity History |
| 16 | **Copilot Agro** | VERIFIED (Client Heuristic) | **EVOLVE TO SERVER AI** | `app/dashboard/copilot/page.tsx`<br>`app/api/copilot/route.ts` | Premium Gated (Server-Side OpenAI) |
| 17 | **Subscription & Billing** | NOT STARTED (New) | **READY FOR IMPLEMENTATION** | `app/dashboard/assinatura/page.tsx`<br>`app/api/billing/...` | Mercado Pago Preapproval Gateway |

---

## 4. Generation 3 Quality Gates Matrix

| Gate # | Quality Gate Name | Target Acceptance Criteria | Verification Method |
|---|---|---|---|
| **Gate 1** | **TypeScript Strict & Build** | `next build` passes clean with `"strict": true` in `tsconfig.json` and 0 errors | Build Runner & Type Checker |
| **Gate 2** | **Security & CSP Parity** | 0 secrets in client bundles; strict CSP in HTTP response headers; middleware route protection | Automated grep of `.next` bundles & Red Team probe |
| **Gate 3** | **Database & RLS Integrity** | 6 historical migrations byte-identical; additive subscription migration with forced RLS | SQL Diff & pgTAP integration suite |
| **Gate 4** | **Data Correctness & Pt-BR** | pt-BR currency/decimal formatting (comma as decimal), Modulo 11 check, genuine loading/empty states | Unit tests & Data Quality Inspector |
| **Gate 5** | **Tenant & Entitlement Gating** | Org A cannot read Org B; Free users calling Premium routes receive 403 Forbidden | Server Entitlement Unit & Integration tests |
| **Gate 6** | **AI Intelligence & Grounding** | Copilot calls OpenAI server-side only; prompts grounded in authenticated Supabase data | E2E Copilot tests & Mock OpenAI assertions |
| **Gate 7** | **Billing & Webhooks** | Mercado Pago Preapproval flow generates valid sandbox checkout; webhook validates HMAC signature | Webhook signature test harness |
| **Gate 8** | **AAA UI & Design Coherence** | Single typography family (`DM Sans`/`Fraunces`), Sentence case, custom SVG icons, responsive 375px-1440px | Design Reviewer & Visual Auditor |
| **Gate 9** | **Full 16-Feature Parity** | All 16 features render and execute end-to-end without console errors or regressions | QA Browser Validation Suite |
| **Gate 10** | **Production Readiness (Sentinel)** | All previous 9 gates passed; final sign-off by Project Sentinel | Master Victory Audit |
