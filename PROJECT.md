# Project: OLHO Gestão Rural — Generation 3

## Architecture
- **Framework**: Next.js 15+ App Router (`app/`) with React 19 and Server Actions.
- **Language**: TypeScript Strict Mode (`"strict": true`, zero `any`).
- **Data & Auth**: Supabase PostgreSQL + Auth via `@supabase/ssr` (cookie session synchronization in Middleware).
- **Security & RBAC**: Existing RLS policies + Security Definer functions + Forced RLS on all tables + Middleware route protection.
- **Billing & Subscriptions**: Mercado Pago Preapproval recurring subscription (Free + Premium R$ 97/mo, 14-day trial) with server-side entitlement checks.
- **AI Intelligence**: OpenAI `gpt-4o` server-side Route Handler (`/api/copilot`), rate-limited, strictly grounded in authenticated organization data.
- **Design Language**:
  - **Direction A (Editorial Agritech)**: Public Homepage (`/`) — warm cream, forest green, visual storytelling.
  - **Direction B (Premium Intelligence)**: Authentication (`/(auth)/*`) and Copilot AI — dark glass, network overlays, subtle glow.
  - **Direction C (Modern Field Technology)**: Authenticated Dashboard (`/dashboard/*`) — command center grid, high-contrast Field Mode ($\ge 7:1$), dense data layout.
- **Typography & UI**: Single font family (`DM Sans`), strict Sentence case across all PT-BR text, Lucide SVG icon system (zero emojis in navigation/headers).

---

## Feature Inventory

Every feature from the Survey phase is mapped to its assigned milestone:

| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Public Homepage | Editorial Agritech landing page with value prop, trust bar, pricing, and features | M6 | ORIGINAL_REQUEST §R1, R5 |
| 2 | Auth & Onboarding | Login, Cadastro, Recuperar Senha, Redefinir Senha with `@supabase/ssr` | M2 | ORIGINAL_REQUEST §R1, R2, R5 |
| 3 | Dashboard Command Center | Agricultural cockpit with Farm Health Score, Morning Brief, Attention Center, and Next Best Action | M6 | ORIGINAL_REQUEST §R1, R4, R5 |
| 4 | Lançar NF | NF-e XML drag-and-drop parser, instant keyword auto-categorization, invoice creation | M4 | ORIGINAL_REQUEST §R1 |
| 5 | Financeiro / Gráficos | Financial ledger, revenue vs expense bar charts, category donut, cashflow trend | M4 | ORIGINAL_REQUEST §R1 |
| 6 | Categorias Contábeis | 27 standard rural accounting categories accordion with subitem balance rollups | M4 | ORIGINAL_REQUEST §R1 |
| 7 | Itens Manuais | Custom item manager synced with Supabase `finance_category_items` | M4 | ORIGINAL_REQUEST §R1 |
| 8 | Relatórios | Date/category filtered financial reports with formula-safe CSV export (CWE-1236 immune) | M4 | ORIGINAL_REQUEST §R1 |
| 9 | Clima & Previsão | Open-Meteo telemetry, 7-day forecast, Delta T psychrometrics, spraying advisory | M4 | ORIGINAL_REQUEST §R1 |
| 10 | Localização & Sede | Farm boundary registration, GPS coordinates with Brazil Bounding Box validation | M4 | ORIGINAL_REQUEST §R1 |
| 11 | Documentos & Compliance | Statutory compliance tracker (CAR, ITR, CCIR, GTA, Licenças) with expiry badges | M4 | ORIGINAL_REQUEST §R1 |
| 12 | Rebanho & Pecuária | Individual ear-tag livestock registry, zootechnical category metrics, stocking rate (UA/ha) | M4 | ORIGINAL_REQUEST §R1 |
| 13 | Perfil & Segurança | Producer profile manager, password update, subscription status display | M4 | ORIGINAL_REQUEST §R1 |
| 14 | Smart Map | Spatial paddock topology, rotational grazing indicators, legal reserve tracking | M4 | ORIGINAL_REQUEST §R1 |
| 15 | Timeline Operacional | Unified chronological activity feed aggregating financial, animal, and doc events | M4 | ORIGINAL_REQUEST §R1 |
| 16 | Copilot Agro AI | Server-side OpenAI natural language assistant grounded in authenticated farm data | M5 | ORIGINAL_REQUEST §R1, R4 |
| 17 | Subscription & Billing | Mercado Pago Preapproval integration: 14-day trial, R$ 97/mo plan, webhook handler | M3 | ORIGINAL_REQUEST §R3 |

---

## Milestones

| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| **M1** | Next.js Foundation & TypeScript Strict Baseline | `package.json`, `tsconfig.json`, `next.config.ts`, `app/layout.tsx`, `app/globals.css`, `types/...`, `lib/utils/...` | none | DONE |
| **M2** | Supabase SSR Auth, RBAC & Middleware Security | `@supabase/ssr` integration, `middleware.ts`, `app/(auth)/*`, `components/auth/*`, `lib/services/auth.service.ts` | M1 | DONE |
| **M3** | Additive Database Migration & Mercado Pago Billing | `202603210007_subscriptions.sql` with Forced RLS, `lib/entitlements/*`, `lib/mercadopago/*`, `app/api/billing/*`, `app/dashboard/assinatura/*` | M1, M2 | DONE |
| **M4** | Core Domain Services & Management Views | `lib/services/*` (tenant, finance, herd, docs, weather), `app/dashboard/*` (12 management views), `components/dashboard/*` | M1, M2 | DONE |
| **M5** | AI Intelligence Architecture & Copilot Agro | `lib/ai/*`, `app/api/copilot/route.ts`, `app/dashboard/copilot/page.tsx`, `components/dashboard/copilot/*` | M1, M2, M3, M4 | DONE |
| **M6** | AAA Visual Identity & Editorial/Command UI | `components/ui/*` (14 primitives), `components/marketing/*`, `components/layout/*`, `app/page.tsx` (Dir A), `app/dashboard/page.tsx` (Dir C) | M1, M2, M4, M5 | DONE |
| **M7** | Master E2E Test Suite & Adversarial Hardening | Comprehensive test harness (Tiers 1-4), adversarial test hardening (Tier 5), 100% test pass, Forensic Audit certification | M1, M2, M3, M4, M5, M6 | DONE |

---

## Interface Contracts

### 1. Supabase SSR Client ↔ Next.js Server Components / Actions
- `createClient()` in `lib/supabase/server.ts` utilizes `cookies()` from `next/headers` to authenticate and evaluate RLS.
- Middleware (`middleware.ts`) automatically refreshes expired sessions and enforces route protection (redirecting unauthenticated users from `/dashboard/*` to `/login`).

### 2. Entitlement Helper ↔ Premium Features & Route Handlers
- `getOrganizationEntitlement(orgId: string): Promise<OrganizationEntitlement>`
  - Evaluates whether active subscription exists or 14-day trial is unexpired.
  - Premium endpoints (`/api/copilot`, `/api/billing/...`, Advanced Reports) verify `hasPremiumAccess === true`, returning HTTP 403 Forbidden on free/expired accounts.

### 3. Mercado Pago Webhook ↔ Subscription State
- `POST /api/billing/webhook`
  - Validates `x-signature` header using HMAC-SHA256 with timestamp replay guard.
  - Updates `public.subscriptions` using Supabase service role client and appends immutable audit entry to `public.subscription_events`.

### 4. OpenAI Copilot ↔ Supabase Scoped Data Context
- `POST /api/copilot`
  - Authenticates user session -> verifies active organization membership -> verifies premium entitlement -> rate-limits caller.
  - Queries farm records strictly scoped to `farm_id` -> formats structured context -> calls OpenAI server-side -> returns JSON response.

---

## Code Layout

```
c:\OLHO\
├── app/
│   ├── layout.tsx
│   ├── page.tsx                                 # Direction A Homepage
│   ├── globals.css                              # Design Tokens & Styles
│   ├── (auth)/                                  # Direction B Auth
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── cadastro/page.tsx
│   │   ├── recuperar-senha/page.tsx
│   │   └── redefinir-senha/page.tsx
│   ├── dashboard/                               # Direction C Application Shell
│   │   ├── layout.tsx
│   │   ├── page.tsx                             # Command Center Dashboard
│   │   ├── lancar-nf/page.tsx
│   │   ├── financeiro/page.tsx
│   │   ├── categorias/page.tsx
│   │   ├── itens-manuais/page.tsx
│   │   ├── relatorios/page.tsx
│   │   ├── clima/page.tsx
│   │   ├── localizacao/page.tsx
│   │   ├── documentos/page.tsx
│   │   ├── rebanho/page.tsx
│   │   ├── perfil/page.tsx
│   │   ├── smart-map/page.tsx
│   │   ├── timeline/page.tsx
│   │   ├── copilot/page.tsx
│   │   └── assinatura/page.tsx
│   └── api/
│       ├── copilot/route.ts
│       └── billing/
│           ├── checkout/route.ts
│           └── webhook/route.ts
├── components/
│   ├── ui/                                      # Primitives
│   ├── marketing/                               # Homepage Direction A
│   ├── auth/                                    # Auth Direction B
│   └── dashboard/                               # Dashboard Direction C
├── lib/
│   ├── supabase/                                # Client, Server, Middleware
│   ├── entitlements/                            # Premium Entitlement Engine
│   ├── mercadopago/                             # Checkout & Webhook Signature
│   ├── ai/                                      # OpenAI Client & Prompt Builder
│   ├── services/                                # Domain Services
│   ├── telemetry/                               # Logger & Error Boundary
│   ├── constants/                               # Categories, Routes, Plans
│   └── utils/                                   # Parsers, Formatters, Validators, CSV
├── types/                                       # TypeScript Strict Interfaces
├── supabase/
│   └── migrations/
│       ├── 202603210001_foundation.sql          # (Historical - Byte-identical)
│       ├── 202603210002_domain.sql              # (Historical - Byte-identical)
│       ├── 202603210003_security.sql            # (Historical - Byte-identical)
│       ├── 202603210004_seed_categories.sql     # (Historical - Byte-identical)
│       ├── 202603210005_phase3_rls_hardening.sql# (Historical - Byte-identical)
│       ├── 202603210006_phase4_multi_farm.sql   # (Historical - Byte-identical)
│       └── 202603210007_subscriptions.sql       # (Additive Gen 3 Migration)
├── middleware.ts
├── tsconfig.json
└── package.json
```
