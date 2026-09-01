# Milestone 5 Technical Investigation: Copilot UI Components & Dashboard Command Center Integration

**Author**: `explorer_m5_3`  
**Target Milestone**: Milestone 5 — AI Intelligence Architecture & Copilot Agro  
**Scope**: Copilot Dedicated Screen (`app/dashboard/copilot/page.tsx`), Command Center Dashboard Integration (`app/dashboard/page.tsx`), Intelligence Widgets (`components/dashboard/intelligence/*`), Direction B & C Visual Language, Entitlement Paywall, Component Contracts & Accessibility.

---

## 1. Observation

Direct observation and audit of the OLHO Generation 3 Next.js App Router codebase and design specifications:

### 1.1 Existing File System & Route Analysis
1. **Copilot Dedicated Route**:
   - `app/dashboard/copilot/page.tsx` does **not** yet exist.
   - `components/dashboard/copilot/*` directory does **not** yet exist.
   - `lib/constants/navigation.ts` (lines 96–104) references `/dashboard/copilot` with title `"Copilot Agro"`, subtitle `"Assistente com inteligência artificial"`, icon `"Sparkles"`, and flags `isPremium: true`, `badge: 'Premium'`, `section: 'inteligencia'`.
   - `components/dashboard/shell/topbar.tsx` (lines 97–103) and `app/dashboard/page.tsx` (lines 113–120) contain link buttons to `/dashboard/copilot`.
2. **Dashboard Command Center**:
   - `app/dashboard/page.tsx` currently contains an early prototype of KPI cards, recent invoice listings, and a simple 3-item document expiration box.
   - `components/dashboard/intelligence/*` directory does **not** yet exist.
   - `app/dashboard/page.tsx` does **not** yet integrate the dedicated `MorningBriefCard`, `AttentionCenterCard` (with full multi-domain risk evaluation), or `NextBestActionCard`.
3. **Entitlement & Billing Infrastructure**:
   - `lib/entitlements/entitlement.service.ts` provides `getOrganizationEntitlement(organizationId)` and `assertPremiumAccess(organizationId)` (lines 19–114).
   - Return type `OrganizationEntitlement` (`types/subscription.types.ts` lines 35–45) specifies `hasPremiumAccess: boolean`, `isTrial: boolean`, `trialDaysLeft: number`, `plan: SubscriptionPlan`, `status: SubscriptionStatus`.
   - Free plan with expired trial (`hasPremiumAccess === false`) requires an entitlement paywall locking Copilot and routing users to `/dashboard/assinatura`.
4. **Domain Services & Grounded Real Data**:
   - `WeatherService` (`lib/services/weather.service.ts` lines 15–277) computes psychrometrics (Delta T, wet-bulb, dew point, THI) and spraying advisories against Open-Meteo.
   - `FinanceService` (`lib/services/finance.service.ts` lines 19–520) provides `getFinancialSummary()` with category totals, monthly flows, and revenue/expense balances.
   - `HerdService` (`lib/services/herd.service.ts` lines 19–260) provides `calculateHerdMetrics()` with active head count, zootechnical category splits, average weight, and stocking rate ($UA/\text{ha}$).
   - `DocumentsService` (`lib/services/documents.service.ts` lines 17–246) calculates compliance expiration badges (`valid`, `expiring_soon`, `expired`, `daysUntilExpiration`).
5. **Legacy Gen 2 Prototypes**:
   - `src/ui/components/copilot.js` (lines 1–330), `morning-brief.js` (lines 1–170), `attention-center.js` (lines 1–275), and `next-best-action.js` (lines 1–235) provide verified agronomic heuristics, intent parsers, alert prioritization weights (`critico` = 3, `aviso` = 2, `info` = 1), and prompt suggestions.
6. **Design System & Visual Direction Rules**:
   - `PROJECT.md` & `docs/DESIGN_SYSTEM.md`: Direction B (Premium Intelligence) requires dark glass surfaces (`#0f1411`, `#121816`, `backdrop-blur-xl`), subtle emerald/amber glowing accents, strict Sentence case PT-BR, and Lucide SVG icons (zero emoji characters in headers or navigation).
   - WCAG 2.1 AA requirement: High contrast, `aria-live="polite"` for dynamic chat message streams, keyboard navigation with visible focus rings.

---

## 2. Logic Chain

From the observed contracts and requirements, the implementation logic chain is established:

```
[User Session & Org] ──► [getOrganizationEntitlement(orgId)]
                                │
          ┌─────────────────────┴─────────────────────┐
          ▼                                           ▼
[hasPremiumAccess === false]             [hasPremiumAccess === true]
          │                                           │
          ▼                                           ▼
<CopilotPaywall>                          <CopilotChatView>
(Locked state, benefits list,            (Grounded conversation feed,
 CTA -> /dashboard/assinatura)            quick chips, highlights grid,
                                          actions, copy button, ARIA)

[Dashboard Page Load]
          │
          ▼
[Parallel Service Fetch (Weather, Finance, Herd, Documents)]
          │
          ▼
[Intelligence Aggregator / Service Computation]
          │
          ├─────────────────────────────┬─────────────────────────────┐
          ▼                             ▼                             ▼
<MorningBriefCard>            <AttentionCenterCard>        <NextBestActionCard>
(Greeting, localized date,    (Badge count, severity       (Ranked prescriptive cards,
 operational status pill,      ranking, direct action links, What/Why/Impact/Action,
 3-col telemetry digest)       dismissal state)              deep-link CTAs)
```

1. **Copilot Access Control**:
   - `app/dashboard/copilot/page.tsx` is a Next.js Server Component that authenticates the user, resolves their organization, and evaluates `getOrganizationEntitlement(organizationId)`.
   - If access is denied, server renders `<CopilotPaywall>` immediately, preventing client-side bypass and displaying a high-conversion upgrade portal.
   - If access is granted, server renders `<CopilotChatView>` client component, optionally displaying a trial countdown banner if `isTrial === true`.
2. **Direction B Visual Language Formulation**:
   - Dark glass surface: `bg-stone-950/90 dark:bg-[#0b140e]/95 backdrop-blur-2xl border border-stone-800/80 shadow-2xl`
   - Glowing emerald edge: `border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.12)]`
   - Highlights grid within assistant bubbles: Micro-cards summarizing concrete domain facts extracted from the query.
   - Action buttons: Primary CTA buttons routing directly to target views (`/dashboard/clima`, `/dashboard/lancar-nf`, etc.).
3. **Command Center Synergy**:
   - `app/dashboard/page.tsx` aggregates real data from `WeatherService`, `FinanceService`, `HerdService`, and `DocumentsService`.
   - The top viewport is dominated by the **Morning Brief** executive digest, giving the farm manager an immediate, high-level operational summary without requiring them to sift through raw database tables.
   - Below the metric cards, the **Attention Center** and **Next Best Action** widgets turn raw signals into prioritized decisions with explicit rationale (What, Why, Impact, Action).

---

## 3. Caveats

1. **AI Inference Modes**: Server route `/api/copilot` will support OpenAI `gpt-4o` when `OPENAI_API_KEY` is present. If the API key is absent, rate-limited, or offline, the system must gracefully fall back to the deterministic agronomic reasoning engine (`copilot-rule-engine.ts`) to maintain 100% test and offline resilience.
2. **Organization Context Resolution**: In multi-farm organizations, data context must be strictly scoped to the active `farm_id` cookie while billing/entitlement is validated at the `organization_id` level.
3. **No Synthetic Data**: If the farm has zero livestock or zero invoices, the intelligence widgets must display authentic empty states (e.g. "Nenhum animal cadastrado") rather than fabricating placeholder numbers.

---

## 4. Conclusion & Complete Technical Specification

### 4.1 Component Architecture Hierarchy

```
c:\OLHO\
├── app/
│   ├── api/
│   │   └── copilot/
│   │       └── route.ts                              # POST: Authenticate, entitle, rate-limit, query data, call OpenAI/Rule Engine
│   └── dashboard/
│       ├── page.tsx                                  # Command Center Dashboard with Intelligence widgets
│       └── copilot/
│           └── page.tsx                              # Dedicated Copilot Screen (Server Component + Paywall gate)
├── components/
│   └── dashboard/
│       ├── copilot/
│       │   ├── copilot-chat-view.tsx                 # Interactive conversation manager (State, stream, scroll, input)
│       │   ├── copilot-message-bubble.tsx            # Rich message bubble (Markdown, highlights, action buttons, copy)
│       │   ├── copilot-prompt-chips.tsx              # Quick prompt suggestion pills
│       │   ├── copilot-paywall.tsx                   # Direction B locked state card with upgrade CTA
│       │   └── copilot-typing-indicator.tsx          # Shimmer animated pulse loading state
│       └── intelligence/
│           ├── morning-brief-card.tsx                # Daily executive briefing with weather/finance/herd digest
│           ├── attention-center-card.tsx             # Real-time prioritized operational alert feed with dismiss action
│           └── next-best-action-card.tsx             # Prescriptive Next Best Action card (What, Why, Impact, Action)
├── lib/
│   ├── ai/
│   │   ├── copilot-context-builder.ts                # Extracts & serializes structured farm data context
│   │   ├── copilot-prompt.ts                         # System prompts, guardrails, schema validation
│   │   ├── copilot-rule-engine.ts                    # Deterministic rule engine for offline/fallback inference
│   │   └── intelligence-aggregator.ts                # Aggregates Morning Brief, Attention Alerts, and Next Best Actions
│   └── services/
│       └── intelligence.service.ts                   # Unified Intelligence domain service
└── types/
    └── copilot.types.ts                              # Enriched TypeScript interfaces
```

---

### 4.2 Detailed Component Specifications

#### A. Copilot Dedicated Screen (`app/dashboard/copilot/page.tsx`)
- **Type**: Next.js Server Component.
- **Server Execution**:
  1. Retrieve authenticated user via `supabase.auth.getUser()`.
  2. Resolve current `organizationId` and preferred `farm_id`.
  3. Call `getOrganizationEntitlement(organizationId)`.
  4. If `!entitlement.hasPremiumAccess`: Render `<CopilotPaywall entitlement={entitlement} />`.
  5. If `entitlement.hasPremiumAccess`: Render `<CopilotChatView farm={farm} entitlement={entitlement} />`.

#### B. Copilot Paywall (`components/dashboard/copilot/copilot-paywall.tsx`)
- **Visual Design**: Direction B Dark Obsidian Glass (`bg-stone-950/90 border border-stone-800 text-stone-100 shadow-2xl`).
- **Elements**:
  - Lock Keyhole icon in glowing gold/emerald badge (`LockKeyhole`, `bg-amber-500/20 text-amber-400 border border-amber-500/30`).
  - Title: `"Copilot Agro • Recurso exclusivo do Plano Premium"`.
  - Subtitle: `"Desbloqueie o poder da inteligência artificial conectada aos dados em tempo real da sua fazenda."`.
  - Feature highlights grid:
    1. *Diagnóstico agrometeorológico instantâneo e janela de pulverização*.
    2. *Análise de fluxo de caixa e projeção de despesas por categoria*.
    3. *Monitoramento zootécnico e estimativa de ponto de abate do rebanho*.
    4. *Alertas preditivos de compliance e vencimento de certidões*.
  - Pricing & CTA:
    - `"Apenas R$ 97,00/mês • 14 dias de teste sem cartão"`
    - Button: `"Assinar Plano Premium"` linking to `/dashboard/assinatura` (`ArrowRight` icon).
    - Secondary: `"Voltar para o Dashboard"` linking to `/dashboard`.

#### C. Copilot Interactive Chat (`components/dashboard/copilot/copilot-chat-view.tsx`)
- **State Management**:
  - `messages: CopilotMessage[]` (initialized with welcome greeting and quick prompt chips).
  - `inputPrompt: string`
  - `isLoading: boolean`
  - `error: string | null`
  - `autoScrollRef: RefObject<HTMLDivElement>`
- **Quick Prompt Chips**:
  1. *"Qual a previsão de pulverização para hoje?"*
  2. *"Como está nosso fluxo de caixa deste mês?"*
  3. *"Quais documentos vencem em 30 dias?"*
  4. *"Qual a taxa de lotação atual do rebanho?"*
  5. *"Quanto gastamos com insumos e adubos?"*
  6. *"Quais são as principais prioridades da semana?"*
- **Message Bubble (`copilot-message-bubble.tsx`)**:
  - **User**: Right-aligned, `bg-emerald-950/50 border border-emerald-800/50 text-emerald-100 rounded-2xl rounded-tr-sm`.
  - **Assistant**: Left-aligned, `bg-stone-900/90 border border-stone-800/90 text-stone-100 rounded-2xl rounded-tl-sm`.
    - Bot header: `Bot` or `Sparkles` icon, `"Copilot Agro"`, timestamp, and confidence indicator badge (`"Alta confiança • Dados sincronizados"`).
    - Formatted text body with clean typography.
    - Highlights Grid: 2 to 4 metric boxes (`bg-stone-950/60 border border-stone-800/60 p-3 rounded-xl`).
    - Suggested Action buttons: e.g. `<Link href="/dashboard/clima"> ➔ Ver telemetria do clima </Link>`.
    - Footer utilities: **Copy to clipboard** button with instant feedback (`Copy` -> `Check` for 2 seconds), and Sources Used tags (`Open-Meteo`, `Supabase Finance`, `SEFAZ`).
- **Accessibility & UX**:
  - Thread container declares `role="log"` and `aria-live="polite"`.
  - Input field maintains keyboard focus after sending.
  - Shortcut: `Enter` to submit, `Shift + Enter` for new line.

---

#### D. Morning Brief Card (`components/dashboard/intelligence/morning-brief-card.tsx`)
- **Visual Design**: Direction C Modern Field Technology with subtle emerald gradient header (`bg-gradient-to-br from-emerald-950/20 via-stone-900/40 to-stone-900/80 border border-emerald-900/40 dark:border-emerald-800/30 p-6 rounded-2xl`).
- **Content Sections**:
  1. **Greeting Bar**:
     - Localized dynamic greeting: `"Bom dia, [Nome]!"` / `"Boa tarde..."`
     - Formatted Date & Location: `"Terça-feira, 1 de Setembro de 2026 • [Nome da Fazenda]"`
     - Operational Status Pill: `● Janela de pulverização favorável` (green) / `⚠️ Atenção meteorológica` (amber) / `🛑 Risco crítico` (red).
  2. **3-Column Telemetry & Operations Snapshot**:
     - *Clima & Campo*: Temp (°C), Delta T, Wind Speed (km/h), spraying window status.
     - *Financeiro*: Month balance (`Resultado Líquido`), Total Revenues, Total Expenses.
     - *Compliance & Rebanho*: Pending expiring documents count and active cattle count ($UA/\text{ha}$).
  3. **Strategic Focus Banner**:
     - `"Foco recomendado para hoje: Inicie conferindo as certidões ambientais com prazo em 30 dias e execute as aplicações foliares antes do aumento dos ventos às 11h."`

---

#### E. Attention Center Card (`components/dashboard/intelligence/attention-center-card.tsx`)
- **Visual Design**: High-contrast card (`bg-white dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 p-6 rounded-2xl`).
- **Header**:
  - Icon: `AlertTriangle` in amber/red.
  - Title: `"Centro de atenção operacional"`.
  - Badge: Count of active alerts (e.g. `"3 pendências"`).
- **Alert Priority Rules & Sorting**:
  1. `critico` (Weight 3): Expired documents, prohibitive weather during active spraying, negative net balance $> \text{R\$} 50.000$.
  2. `aviso` (Weight 2): Documents expiring within 30 days, high wind ($> 10\text{ km/h}$), thermal stress alert for cattle ($THI \ge 79$).
  3. `info` (Weight 1): Incomplete herd inventory, missing farm GPS coordinates.
- **Interactive Features**:
  - Deep-link button directly to resolution view (`/dashboard/documentos`, `/dashboard/clima`, `/dashboard/rebanho`).
  - Dismiss button (`✕`) with client-side suppression and persistent dismissal set.

---

#### F. Next Best Action Card (`components/dashboard/intelligence/next-best-action-card.tsx`)
- **Visual Design**: Direction C high-priority actionable card (`bg-emerald-950/20 dark:bg-emerald-950/30 border-2 border-emerald-600/40 p-6 rounded-2xl shadow-sm`).
- **Layout & 4-Part Prescription Structure**:
  - **Eyebrow**: `"Próxima melhor ação (Next Best Action)"` + Priority Badge (`"Impacto Alto"`, `"Impacto Médio"`).
  - **Title**: Action headline (e.g. `"Aproveitar janela ótima de pulverização na Sede"`).
  - **4-Part Rationale Grid**:
    - **O quê (What)**: `"Realizar a aplicação de defensivos/herbicidas nos piquetes prioritários."`
    - **Por quê (Why)**: `"Vento favorável de 6 km/h, temperatura de 24°C e Delta T de 4.8°C detectados agora."`
    - **Impacto (Impact)**: `"Máxima eficiência biológica foliar com perda por deriva inferior a 2%."`
    - **Ação (Action CTA)**: Primary button `[ Consultar telemetria climática ➔ ]` linking to `/dashboard/clima`.
- **Carousel / List Option**: Displays top 1 to 3 ranked candidate actions.

---

### 4.3 Component TypeScript Contracts & Prop Interfaces

```typescript
// types/copilot.types.ts (Enhanced)

export type CopilotMessageRole = 'user' | 'assistant' | 'system';
export type CopilotConfidence = 'high' | 'medium' | 'insufficient_data';
export type AttentionSeverity = 'critico' | 'aviso' | 'info';

export interface CopilotHighlight {
  label: string;
  value: string;
  badgeClass?: string;
}

export interface CopilotAction {
  id: string;
  title: string;
  description?: string;
  actionType: 'navigate' | 'filter' | 'export' | 'create_entry';
  targetUrl: string;
}

export interface CopilotMessage {
  id: string;
  role: CopilotMessageRole;
  content: string;
  timestamp: string;
  confidenceScore?: number;
  confidence?: CopilotConfidence;
  sourcesUsed?: string[];
  highlights?: CopilotHighlight[];
  suggestedActions?: CopilotAction[];
}

export interface CopilotQueryRequest {
  farmId: string;
  prompt: string;
  conversationHistory?: { role: CopilotMessageRole; content: string }[];
}

export interface CopilotQueryResponse {
  answer: string;
  confidence: CopilotConfidence;
  sourcesUsed: string[];
  highlights: CopilotHighlight[];
  suggestedActions: CopilotAction[];
  dataFreshness: string;
}

export interface MorningBriefData {
  greeting: string;
  formattedDate: string;
  farmName: string;
  weatherSummary: string;
  sprayingStatus: 'favoravel' | 'atencao' | 'desfavoravel';
  sprayingText: string;
  totalRevenue: number;
  totalExpenses: number;
  netResult: number;
  activeAnimals: number;
  stockingRateUA: number;
  expiringDocsCount: number;
  operationalSummary: string;
  recommendedFocus: string;
}

export interface AttentionAlert {
  id: string;
  severity: AttentionSeverity;
  category: 'compliance' | 'weather' | 'finance' | 'herd' | 'setup';
  title: string;
  description: string;
  impact: string;
  actionLabel: string;
  actionUrl: string;
  detectedAt: string;
}

export interface NextBestActionItem {
  id: string;
  score: number;
  impactLevel: 'ALTO' | 'MÉDIO' | 'BAIXO';
  impactClass: 'impact-high' | 'impact-med' | 'impact-low';
  title: string;
  what: string;
  why: string;
  impact: string;
  ctaLabel: string;
  actionUrl: string;
  category: 'agronomy' | 'compliance' | 'finance' | 'herd' | 'setup';
}
```

---

## 5. Verification Method

Independent verification of the Milestone 5 implementation can be executed through the following automated test commands and structural inspections:

### 5.1 Build & Type Checking Commands
```powershell
# 1. Type check strict compilation
npx tsc --noEmit

# 2. Next.js production build verification
npm run build
```

### 5.2 Test Scenarios & Invalidation Conditions

1. **Entitlement Gate & Paywall Test**:
   - Condition: User with `hasPremiumAccess === false` navigates to `/dashboard/copilot`.
   - Expected Output: `<CopilotPaywall>` is rendered with locked status, benefits list, and a direct CTA link to `/dashboard/assinatura`. No direct OpenAI API requests are made.
   - Condition: User with active subscription or active 14-day trial navigates to `/dashboard/copilot`.
   - Expected Output: `<CopilotChatView>` renders with full chat thread, prompt chips, and input controls.
2. **Copilot Query & Real Data Grounding Test**:
   - Send: `"Qual a previsão de pulverização para hoje?"`
   - Expected Response: Returns real Delta T, temperature, and spraying feasibility calculated from `WeatherService`.
   - Send: `"Como está nosso fluxo de caixa deste mês?"`
   - Expected Response: Returns real revenue, expense, and net balance calculated from `FinanceService`.
   - Send: `"Quais documentos vencem em 30 dias?"`
   - Expected Response: Returns expiring compliance documents count and names calculated from `DocumentsService`.
3. **Accessibility & WCAG 2.1 AA Test**:
   - Chat log declares `role="log"` and `aria-live="polite"`.
   - Keyboard navigation (`Tab`, `Shift+Tab`, `Enter`) smoothly moves between chips, input, actions, and copy buttons with high-contrast visible focus rings (`focus-visible:ring-2`).
4. **Dashboard Command Center Test**:
   - Verify `/dashboard` renders `MorningBriefCard`, `AttentionCenterCard`, and `NextBestActionCard` concurrently without layout shift or console errors.
   - Verify all texts are in strict Sentence case PT-BR with Lucide SVG icons (zero emoji characters).
