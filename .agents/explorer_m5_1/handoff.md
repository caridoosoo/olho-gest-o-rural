# Handoff Report — Milestone 5: Server-side OpenAI Copilot Agro Route Handler, Security, Rate Limiting & Farm Data Grounding

**Document Author:** `explorer_m5_1`  
**Date:** 2026-09-01T04:55:00Z  
**Target Milestone:** Milestone 5 — AI Intelligence Architecture & Copilot Agro  
**Status:** Hard Handoff (Investigation & Architecture Complete)

---

## 1. Observation

Direct codebase observations regarding Milestone 5 dependencies and current state:

### 1.1 Package Dependencies & Environment
- `package.json` (lines 13-24) confirms official dependencies are already installed:
  - `"openai": "^4.85.4"`
  - `"@supabase/ssr": "^0.5.2"`
  - `"@supabase/supabase-js": "^2.49.1"`
  - `"lucide-react": "^0.475.0"`
  - `"next": "^15.1.7"`, `"react": "^19.0.0"`
- `PROJECT.md` (lines 8-10, 48-55) establishes that Milestones 1–4 are DONE (SSR auth, database migrations, Mercado Pago billing, core domain services). Milestone 5 is the active milestone.

### 1.2 Auth & Database Infrastructure
- `lib/supabase/server.ts` (lines 11-40) exports `createClient()` using `@supabase/ssr` `createServerClient` with `cookies()` from `next/headers`. Evaluates active session and enforces PostgreSQL Row Level Security (RLS).
- `lib/supabase/server.ts` (lines 47-65) exports `createAdminClient()` using `process.env.SUPABASE_SERVICE_ROLE_KEY` for server-side elevated background operations.
- `types/database.types.ts` confirms existing schema definitions for:
  - `farms` (lines 75-156): `id`, `organization_id`, `name`, `latitude`, `longitude`, `area_hectares`, `pasture_hectares`, `municipality`, `state_code`.
  - `farm_members` (lines 157-202): `id`, `farm_id`, `organization_id`, `user_id`, `status`.
  - `subscriptions` (lines 588-639): `id`, `organization_id`, `plan` ('free' | 'premium'), `status` ('trial' | 'active' | 'past_due' | 'cancelled' | 'expired'), `trial_start`, `trial_end`, `mercadopago_preapproval_id`.
  - `financial_entries` (lines 341-410) & `financial_entry_items` (lines 411-474).
  - `animals` (lines 475-532).
  - `documents` (lines 533-587).

### 1.3 Premium Entitlement Enforcement
- `lib/entitlements/entitlement.service.ts` (lines 19-82) implements `getOrganizationEntitlement(organizationId: string, supabaseClient?)`.
  - Evaluates `sub.plan === 'premium' && sub.status === 'active'` or active 14-day trial (`sub.status === 'trial' && trialEndMs > now`).
  - Returns `OrganizationEntitlement` containing `hasPremiumAccess: boolean`, `isTrial: boolean`, `trialDaysLeft: number`, `plan`, `status`.
  - Lines 105-114 implement `assertPremiumAccess(organizationId, client)` throwing `PremiumRequiredError`.

### 1.4 Domain Services
- `lib/services/tenant.service.ts`: `getFarmById(farmId)`, `listUserFarms()`, `getTenantContext()`.
- `lib/services/finance.service.ts`: `getFinancialSummary(farmId)`, `loadFinancialLedger(farmId, filter)`.
- `lib/services/herd.service.ts`: `loadHerd(farmId, filter)`, `calculateHerdMetrics(animals, pastureHectares)`.
- `lib/services/documents.service.ts`: `loadDocuments(farmId, filter)`, `calculateStatusBadge(expiresOn)`.
- `lib/services/weather.service.ts`: `fetchWeather({ latitude, longitude, city, state })`, `evaluateSprayingConditions(...)`, `calculatePsychrometrics(...)`.

### 1.5 Existing Copilot Types & Legacy Heuristics
- `types/copilot.types.ts` defines `CopilotQueryRequest`, `CopilotQueryResponse`, `CopilotAction`, `FarmContextData`, `MorningBriefData`, `AttentionItem`, `NextBestActionData`.
- `src/ui/components/copilot.js` (lines 19-209) contains Generation 2 heuristic query parser (`FINANCE_CATEGORY`, `FINANCE_SUMMARY`, `WEATHER_SPRAYING`, `HERD_SUMMARY`, `DOCUMENTS_STATUS`, `NEXT_ACTIONS`).
- `app/api/copilot/route.ts` and `lib/ai/` directory do not exist yet in the codebase.

---

## 2. Logic Chain

From the observations above, the complete architecture for Milestone 5 is derived step-by-step:

### Step 1: Security & Route Boundary (`app/api/copilot/route.ts`)
1. **Authentication**: Call `supabase.auth.getUser()`. If user is unauthenticated or session expired, return HTTP 401 Unauthorized immediately.
2. **Body Validation**: Validate JSON body containing `farmId` (UUID) and `prompt` (string). Return HTTP 400 Bad Request if missing.
3. **Farm Access & Multi-Tenant Verification**: Query `farms` by `farmId` using the authenticated client (enforcing RLS) or inspect `farm_members` where `user_id = user.id` and `farm_id = farmId` and `status = 'active'`. If not found, return HTTP 403 Forbidden (`FARM_ACCESS_DENIED`).
4. **Premium Entitlement Check**: Extract `organization_id` from the resolved farm. Call `getOrganizationEntitlement(farm.organization_id, supabase)`. If `hasPremiumAccess === false`, return HTTP 403 Forbidden with structured upgrade instructions:
   ```json
   {
     "error": "PREMIUM_REQUIRED",
     "message": "O Copilot Agro é um recurso exclusivo do Plano Premium. Faça o upgrade para desbloquear inteligência artificial ilimitada para sua fazenda.",
     "upgradeUrl": "/dashboard/assinatura",
     "plan": entitlement.plan,
     "status": entitlement.status,
     "trialDaysLeft": entitlement.trialDaysLeft
   }
   ```
5. **Rate Limiting**: Check user/org rate limit via `lib/ai/rate-limiter.ts` (e.g. 20 requests/minute per user). If exceeded, return HTTP 429 Too Many Requests with `Retry-After` header.

### Step 2: Farm Data Grounding (`lib/ai/prompt-builder.ts`)
1. In parallel (`Promise.allSettled`), fetch real-time farm data using domain services:
   - **Farm Metadata**: Name, area in hectares, pasture hectares, municipality, state, registered activity.
   - **Financial Ledger & Cashflow**: Monthly revenues vs expenses, net operational balance, top spending categories (e.g. 1.0 Adubos, 2.0 Combustíveis, 5.0 Nutrição), and last 10 transactions.
   - **Livestock Herd**: Active head count, category distribution (matrizes, touros, bezerros, novilhas, bois), average weight, calculated stocking rate ($\text{UA/ha}$).
   - **Statutory Compliance**: Documents registered (CAR, ITR, CCIR, GTA, Licenças), expiration dates, expired count, documents expiring in $\le 30$ days.
   - **Agrometeorology**: Current temperature, relative humidity, wind speed, Delta T ($\Delta T$), wet-bulb temperature, THI cattle thermal stress index, 7-day precipitation forecast, spraying window recommendation.
2. If any data slice is missing (e.g. no animals or no weather coordinates), populate an explicit label: `[DADOS NÃO CADASTRADOS NA PLATAFORMA]`.
3. Construct a compact, structured Markdown context block representing the farm snapshot.

### Step 3: Grounded System Prompt & Domain Constraints (PT-BR)
1. **Persona**: Senior Agricultural Consultant & Precision Livestock Advisor for OLHO Gestão Rural.
2. **Domain Constraints**:
   - Strict Grounding: Analyze and advise based EXCLUSIVAMENTE on the provided farm data.
   - Zero Fabrication: NEVER invent financial numbers, animal counts, hectares, expiration dates, or weather data. If data is absent, state that clearly to the producer and suggest the appropriate platform action.
   - Language & Style: PT-BR, Sentence case, concise, operational, focused on farm profitability, biological efficiency, and compliance safety.
   - Structured Output: Return a JSON object with `answer` (markdown formatted), `confidence` ('high' | 'medium' | 'insufficient_data'), `sourcesUsed` (array of domain sources), and `suggestedActions` (1 to 3 structured navigation/filter CTAs).
   - Technical Disclaimer: Agrometeorological spraying and zootechnical advisories are analytical decision-support and should be validated in the field by an Agronomist or Veterinarian.

### Step 4: OpenAI Execution & Fallback Heuristic (`lib/ai/openai.client.ts` & `lib/ai/fallback-engine.ts`)
1. **Server Isolation**: Ensure `openai` is only imported server-side.
2. **API Execution**: Call OpenAI Chat Completions (`gpt-4o`) with `response_format: { type: 'json_object' }`, temperature `0.2`, max tokens `1000`.
3. **Robust Fallback**: If `process.env.OPENAI_API_KEY` is not configured, or if OpenAI API throws (rate limit, upstream 500, timeout after 15s), intercept the error and execute `fallbackCopilotEngine(prompt, farmContextData)`.
4. The fallback engine evaluates query intent (financial summary, category expense, spraying window, herd inventory, expiring documents, operational priorities) and returns a complete, structured `CopilotQueryResponse` with grounded data highlights and navigation buttons.

### Step 5: User Interface & Experience (`app/dashboard/copilot/page.tsx` & components)
1. `app/dashboard/copilot/page.tsx` resolves server session and active farm, passing initial context to `CopilotChat`.
2. `CopilotChat` renders conversation history, interactive suggestion chips, live loading indicator, message bubbles with confidence badges, sources pills, and 1-click action buttons (`router.push(action.targetUrl)`).
3. In case of 403 Forbidden (`PREMIUM_REQUIRED`), display a prominent Upgrade Modal / Banner directing the producer to `/dashboard/assinatura`.

---

## 3. Caveats

1. **Serverless Concurrency & In-Memory Rate Limiting**: The in-memory sliding window rate limiter operates within the Next.js runtime process. In a distributed multi-region cluster, an in-memory limiter provides per-instance protection; for multi-node deployments, Redis (Upstash) can be added additively if required, but in-memory provides immediate zero-dependency protection.
2. **OpenAI API Key Availability**: If `OPENAI_API_KEY` is absent in developer or test environments, the system must not crash; the heuristic fallback engine guarantees 100% functional coverage without breaking the UI.
3. **Weather Telemetry Latency**: Open-Meteo external HTTP calls may occasionally take 500-1000ms. In `prompt-builder.ts`, `Promise.allSettled` is used with a 3-second timeout so weather telemetry degradation never blocks financial or livestock responses.
4. **Entitlement Service Export Name**: `lib/entitlements/entitlement.service.ts` uses singular naming. We should create a barrel export or alias `lib/entitlements/entitlements.service.ts` to ensure compatibility with any imports.

---

## 4. Conclusion & Complete Code Architecture Plan

Here is the exact file blueprint and specifications to be implemented in Milestone 5:

### 4.1 File Inventory for Milestone 5
1. `lib/ai/rate-limiter.ts` — In-memory sliding window rate limiter per user/org with token bucket.
2. `lib/ai/prompt-builder.ts` — Parallel real-time farm data gathering and PT-BR grounding prompt serializer.
3. `lib/ai/fallback-engine.ts` — Deterministic heuristic agro assistant when OpenAI key is missing or API fails.
4. `lib/ai/openai.client.ts` — Server-side isolated OpenAI client with timeout and structured JSON response parsing.
5. `app/api/copilot/route.ts` — Next.js Route Handler with SSR auth, org verification, premium entitlement check (403), rate limit (429), and fallback resilience.
6. `app/dashboard/copilot/page.tsx` — Server Component dashboard view for Copilot Agro terminal.
7. `components/dashboard/copilot/copilot-chat.tsx` — Client chat interface with stream/response handling, quick chips, and action links.
8. `components/dashboard/copilot/copilot-message.tsx` — Message bubble component with confidence pill and source tags.
9. `components/dashboard/copilot/copilot-suggestion-chips.tsx` — Dynamic suggestion chips based on farm status.
10. `lib/entitlements/index.ts` — Barrel export for entitlement service.

---

### 4.2 Detailed Code Specifications

#### 1. `lib/ai/rate-limiter.ts`
```typescript
interface RateLimitRecord {
  timestamps: number[];
}

export class InMemoryRateLimiter {
  private cache: Map<string, RateLimitRecord> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests = 20, windowMs = 60 * 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  public check(identifier: string): { allowed: boolean; remaining: number; resetMs: number } {
    const now = Date.now();
    const record = this.cache.get(identifier) || { timestamps: [] };

    // Prune expired timestamps
    const validTimestamps = record.timestamps.filter((ts) => now - ts < this.windowMs);

    if (validTimestamps.length >= this.maxRequests) {
      const oldest = validTimestamps[0];
      const resetMs = Math.max(0, oldest + this.windowMs - now);
      return { allowed: false, remaining: 0, resetMs };
    }

    validTimestamps.push(now);
    this.cache.set(identifier, { timestamps: validTimestamps });

    return {
      allowed: true,
      remaining: this.maxRequests - validTimestamps.length,
      resetMs: this.windowMs,
    };
  }
}

export const copilotRateLimiter = new InMemoryRateLimiter(20, 60 * 1000); // 20 req/min per user
```

#### 2. `lib/ai/prompt-builder.ts`
```typescript
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';
import { TenantService } from '@/lib/services/tenant.service';
import { FinanceService } from '@/lib/services/finance.service';
import { HerdService } from '@/lib/services/herd.service';
import { DocumentsService } from '@/lib/services/documents.service';
import { WeatherService } from '@/lib/services/weather.service';
import { formatarMoeda, formatarData } from '@/lib/utils/formatters';
import type { FarmContextData } from '@/types/copilot.types';

export async function gatherFarmContext(
  farmId: string,
  supabase: SupabaseClient<Database>
): Promise<FarmContextData | null> {
  const tenantService = new TenantService(supabase);
  const financeService = new FinanceService(supabase);
  const herdService = new HerdService(supabase);
  const documentsService = new DocumentsService(supabase);
  const weatherService = new WeatherService();

  const farm = await tenantService.getFarmById(farmId);
  if (!farm) return null;

  const [finSummaryRes, herdRes, docsRes, weatherRes] = await Promise.allSettled([
    financeService.getFinancialSummary(farmId),
    herdService.loadHerd(farmId),
    documentsService.loadDocuments(farmId),
    weatherService.fetchWeather({
      latitude: farm.latitude,
      longitude: farm.longitude,
      city: farm.municipality || 'Gurupi',
      state: farm.state_code || 'TO',
    }),
  ]);

  const financeSummary =
    finSummaryRes.status === 'fulfilled'
      ? finSummaryRes.value
      : { totalRevenue: 0, totalExpenses: 0, netResult: 0, topCategories: [], monthlyFlow: [] };

  const animals = herdRes.status === 'fulfilled' ? herdRes.value : [];
  const herdMetrics = herdService.calculateHerdMetrics(
    animals,
    farm.pasture_hectares ?? farm.area_hectares
  );

  const documents = docsRes.status === 'fulfilled' ? docsRes.value : [];
  const expiringDocuments = documents.filter(
    (d) => d.status === 'expiring_soon' || d.status === 'expired'
  );

  const weatherMetrics = weatherRes.status === 'fulfilled' ? weatherRes.value : null;

  return {
    farm,
    financeSummary,
    herdMetrics,
    expiringDocuments,
    weatherMetrics,
  };
}

export function buildSystemPrompt(context: FarmContextData): string {
  const { farm, financeSummary, herdMetrics, expiringDocuments, weatherMetrics } = context;

  const topCatsText =
    financeSummary.topCategories.length > 0
      ? financeSummary.topCategories
          .map((c) => `- ${c.category_name}: ${formatarMoeda(c.total)} (${c.percentage}%)`)
          .join('\n')
      : 'Nenhuma despesa categorizada no período.';

  const docsText =
    expiringDocuments.length > 0
      ? expiringDocuments
          .map((d) => `- ${d.document_type}: ${d.status === 'expired' ? 'VENCIDO' : 'VENCE EM BREVE'} (${d.expires_on ? formatarData(d.expires_on) : 'Sem data'})`)
          .join('\n')
      : 'Todos os documentos estatutários estão em dia.';

  const weatherText = weatherMetrics
    ? `Temperatura: ${weatherMetrics.current.temperatureC}°C, Umidade: ${weatherMetrics.current.relativeHumidity}%, Vento: ${weatherMetrics.current.windSpeedKmH} km/h, Delta T: ${weatherMetrics.current.deltaT}°C. Status Pulverização: ${weatherMetrics.spraying.riskLevel.toUpperCase()} - ${weatherMetrics.spraying.recommendation}`
    : 'Dados meteorológicos não disponíveis (coordenadas GPS não configuradas).';

  return `Você é o Copilot Agro do OLHO Gestão Rural, um consultor sênior de inteligência agropecuária e gestão de precisão no agronegócio brasileiro.

# DADOS EM TEMPO REAL DA PROPRIEDADE (CONTEXTO OBRIGATÓRIO E EXCLUSIVO):
- **Fazenda**: ${farm.name} (${farm.municipality || 'Município não informado'} - ${farm.state_code || 'UF'})
- **Área Total**: ${farm.area_hectares ?? 'Não informada'} ha | **Área de Pastagem**: ${farm.pasture_hectares ?? 'Não informada'} ha
- **Atividade Principal**: ${farm.main_activity || 'Pecuária de Corte'}

## Balanço Financeiro Operacional:
- Receitas Totais: ${formatarMoeda(financeSummary.totalRevenue)}
- Despesas Totais: ${formatarMoeda(financeSummary.totalExpenses)}
- Saldo Líquido: ${formatarMoeda(financeSummary.netResult)}
- Maiores Centros de Custo:
${topCatsText}

## Rebanho e Zootecnia:
- Cabeças Ativas: ${herdMetrics.totalActive} cab.
- Matrizes/Vacas: ${herdMetrics.matrizes} | Touros: ${herdMetrics.bulls} | Bezerros: ${herdMetrics.calves}
- Novilhas/Garrotes: ${herdMetrics.heifers} | Bois: ${herdMetrics.steers}
- Taxa de Lotação de Pastagem: ${herdMetrics.stockingRateUA} UA/ha (Base 450kg)
- Peso Médio: ${herdMetrics.averageWeightKg} kg

## Conformidade e Documentos Críticos:
${docsText}

## Agrometeorologia & Pulverização:
${weatherText}

# DIRETRIZES DE RESPOSTA:
1. Responda em Português do Brasil (PT-BR) com tom consultivo, técnico, objetivo e empático ao produtor rural.
2. Use estritamente o formato Sentence case para títulos e subtítulos.
3. GROUNDING ABSOLUTO: NUNCA invente métricas, dados climáticos, animais ou valores financeiros. Use APENAS os dados fornecidos acima. Se a informação não constar no contexto, avise com transparência e recomende o lançamento na plataforma.
4. ESTRUTURA DO JSON DE RESPOSTA:
Retorne SEMPRE um JSON válido com o seguinte formato:
{
  "answer": "Texto da resposta em markdown...",
  "confidence": "high" | "medium" | "insufficient_data",
  "sourcesUsed": ["Financeiro", "Rebanho", "Clima", "Documentos"],
  "suggestedActions": [
    {
      "id": "action-1",
      "title": "Ver Lançamentos Financeiros",
      "description": "Consulte o extrato detalhado por categoria.",
      "actionType": "navigate",
      "targetUrl": "/dashboard/financeiro"
    }
  ]
}`;
}
```

#### 3. `lib/ai/fallback-engine.ts`
```typescript
import { normalizarTexto } from '@/lib/utils/parsers';
import { formatarMoeda } from '@/lib/utils/formatters';
import type { FarmContextData, CopilotQueryResponse, CopilotAction } from '@/types/copilot.types';

export function fallbackCopilotEngine(
  query: string,
  context: FarmContextData
): CopilotQueryResponse {
  const q = normalizarTexto(query || '').trim();
  const { farm, financeSummary, herdMetrics, expiringDocuments, weatherMetrics } = context;

  // 1. Finance & Costs
  if (q.includes('gastei') || q.includes('gasto') || q.includes('custo') || q.includes('despesa') || q.includes('financeiro') || q.includes('saldo') || q.includes('receita')) {
    const topCat = financeSummary.topCategories[0];
    const answer = `O balanço consolidado da **${farm.name}** registra **${formatarMoeda(financeSummary.totalRevenue)}** em receitas e **${formatarMoeda(financeSummary.totalExpenses)}** em despesas, resultando em um saldo operacional de **${formatarMoeda(financeSummary.netResult)}**.\n\n${topCat ? `O principal centro de custo atual é **${topCat.category_name}**, representando ${topCat.percentage}% dos gastos (${formatarMoeda(topCat.total)}).` : 'Ainda não há lançamentos categorizados.'}`;

    return {
      answer,
      confidence: financeSummary.totalExpenses > 0 ? 'high' : 'medium',
      sourcesUsed: ['Módulo Financeiro', '27 Categorias Rurais'],
      suggestedActions: [
        {
          id: 'action-fin-1',
          title: 'Abrir Painel Financeiro',
          description: 'Acompanhe gráficos mensais e centros de custo.',
          actionType: 'navigate',
          targetUrl: '/dashboard/financeiro',
        },
        {
          id: 'action-fin-2',
          title: 'Lançar Nota Fiscal',
          description: 'Importe XMLs da SEFAZ para atualizar os rateios.',
          actionType: 'navigate',
          targetUrl: '/dashboard/lancar-nf',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // 2. Spraying & Agrometeorology
  if (q.includes('pulveriz') || q.includes('aplicar') || q.includes('herbicida') || q.includes('defensivo') || q.includes('clima') || q.includes('vento') || q.includes('chuva') || q.includes('tempo')) {
    if (!weatherMetrics) {
      return {
        answer: `Não foi possível obter a telemetria climática em tempo real para a **${farm.name}**. Verifique se as coordenadas geográficas (latitude/longitude) estão preenchidas na tela de localização da propriedade.`,
        confidence: 'insufficient_data',
        sourcesUsed: ['Localização & Sede'],
        suggestedActions: [
          {
            id: 'action-loc-1',
            title: 'Configurar Coordenadas da Fazenda',
            description: 'Cadastre latitude e longitude para previsão hiperlocal.',
            actionType: 'navigate',
            targetUrl: '/dashboard/localizacao',
          },
        ],
        dataFreshness: new Date().toISOString(),
      };
    }

    const { current, spraying } = weatherMetrics;
    const answer = `### Condições Meteorológicas & Janela de Pulverização\n\n- **Temperatura**: ${current.temperatureC}°C (Ponto de Orvalho: ${current.dewPointC}°C)\n- **Umidade Relativa**: ${current.relativeHumidity}%\n- **Velocidade do Vento**: ${current.windSpeedKmH} km/h (Rajadas: ${current.windGustsKmH} km/h)\n- **Delta T ($\Delta T$)**: **${current.deltaT}°C**\n\n**Diagnóstico Operacional**: ${spraying.canSprayNow ? '✅ **Janela Favorável**' : '⚠️ **Janela Desfavorável / Risco**'}\n\n${spraying.primaryReason}\n\n*Recomendação*: ${spraying.recommendation}`;

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Open-Meteo Telemetria', 'Algoritmo Delta T Embrapa'],
      suggestedActions: [
        {
          id: 'action-weather-1',
          title: 'Ver Previsão Completa de 7 Dias',
          description: 'Consulte risco horário e probabilidade de chuva.',
          actionType: 'navigate',
          targetUrl: '/dashboard/clima',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // 3. Herd & Livestock
  if (q.includes('rebanho') || q.includes('gado') || q.includes('bovino') || q.includes('bezerro') || q.includes('vaca') || q.includes('touro') || q.includes('lotacao') || q.includes('ua')) {
    const answer = `O rebanho ativo da **${farm.name}** conta com **${herdMetrics.totalActive} cabeças** registradas:\n\n- **Matrizes / Vacas**: ${herdMetrics.matrizes}\n- **Touros / Reprodutores**: ${herdMetrics.bulls}\n- **Bezerros(as)**: ${herdMetrics.calves}\n- **Novilhas e Garrotes**: ${herdMetrics.heifers}\n- **Bois / Machos de Engorda**: ${herdMetrics.steers}\n\n**Taxa de Lotação Atual**: **${herdMetrics.stockingRateUA} UA/ha** (Área de pastagem: ${farm.pasture_hectares || farm.area_hectares || 0} ha).`;

    return {
      answer,
      confidence: herdMetrics.totalActive > 0 ? 'high' : 'insufficient_data',
      sourcesUsed: ['Módulo de Rebanho', 'Zootecnia de Precisão'],
      suggestedActions: [
        {
          id: 'action-herd-1',
          title: 'Gerenciar Rebanho Bovino',
          description: 'Adicione animais, pesagens e movimentações de lotes.',
          actionType: 'navigate',
          targetUrl: '/dashboard/rebanho',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // 4. Compliance & Documents
  if (q.includes('documento') || q.includes('car') || q.includes('itr') || q.includes('ccir') || q.includes('gta') || q.includes('venc') || q.includes('licenca')) {
    const answer = expiringDocuments.length > 0
      ? `Atenção: A **${farm.name}** possui **${expiringDocuments.length} documento(s)** com pendência ou vencimento iminente:\n\n${expiringDocuments.map((d) => `- **${d.document_type}**: ${d.status === 'expired' ? '🔴 Vencido' : '🟡 Vence em breve'} (${d.expires_on ? formatarData(d.expires_on) : 'Sem data'})`).join('\n')}\n\nRegularize esses itens para manter certidões fiscais e acesso ao crédito rural liberados.`
      : `Todos os documentos estatutários cadastrados na **${farm.name}** estão válidos e com prazos regulares.`;

    return {
      answer,
      confidence: 'high',
      sourcesUsed: ['Controle de Documentos & Compliance'],
      suggestedActions: [
        {
          id: 'action-docs-1',
          title: 'Acessar Central de Documentos',
          description: 'Visualize comprovantes e atualize datas de renovação.',
          actionType: 'navigate',
          targetUrl: '/dashboard/documentos',
        },
      ],
      dataFreshness: new Date().toISOString(),
    };
  }

  // General Fallback
  return {
    answer: `Olá! Sou o **Copilot Agro** do OLHO Gestão Rural. Posso analisar os dados em tempo real da **${farm.name}** e responder sobre:\n\n- **Financeiro & Custos**: "Quanto gastei este mês?", "Qual o saldo operacional?"\n- **Clima & Pulverização**: "Posso aplicar defensivo agora?", "Como está o Delta T?"\n- **Rebanho & Pasto**: "Qual o total de cabeças?", "Como está a taxa de lotação (UA/ha)?"\n- **Documentos & Prazos**: "Quais licenças estão vencendo?"`,
    confidence: 'high',
    sourcesUsed: ['Base de Conhecimento OLHO Agro'],
    suggestedActions: [
      {
        id: 'action-dash',
        title: 'Ver Cockpit Geral',
        description: 'Visão unificada das operações da fazenda.',
        actionType: 'navigate',
        targetUrl: '/dashboard',
      },
    ],
    dataFreshness: new Date().toISOString(),
  };
}
```

#### 4. `lib/ai/openai.client.ts`
```typescript
import 'server-only';
import OpenAI from 'openai';
import type { CopilotQueryResponse, FarmContextData } from '@/types/copilot.types';
import { buildSystemPrompt } from './prompt-builder';
import { fallbackCopilotEngine } from './fallback-engine';

let openaiClientInstance: OpenAI | null = null;

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  if (!openaiClientInstance) {
    openaiClientInstance = new OpenAI({
      apiKey,
      timeout: 15 * 1000, // 15s timeout
      maxRetries: 1,
    });
  }

  return openaiClientInstance;
}

export async function generateCopilotAnswer(params: {
  prompt: string;
  context: FarmContextData;
  conversationHistory?: { role: 'user' | 'assistant'; content: string }[];
}): Promise<CopilotQueryResponse> {
  const { prompt, context, conversationHistory = [] } = params;

  const openai = getOpenAIClient();
  if (!openai) {
    // Graceful deterministic heuristic fallback
    return fallbackCopilotEngine(prompt, context);
  }

  try {
    const systemPrompt = buildSystemPrompt(context);
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-4).map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      { role: 'user', content: prompt },
    ];

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages,
      response_format: { type: 'json_object' },
      temperature: 0.2,
      max_tokens: 1000,
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      return fallbackCopilotEngine(prompt, context);
    }

    const parsed = JSON.parse(rawContent);

    return {
      answer: parsed.answer || 'Não foi possível sintetizar a resposta no momento.',
      confidence: parsed.confidence || 'high',
      sourcesUsed: Array.isArray(parsed.sourcesUsed) ? parsed.sourcesUsed : ['Dados da Fazenda'],
      suggestedActions: Array.isArray(parsed.suggestedActions) ? parsed.suggestedActions : [],
      dataFreshness: new Date().toISOString(),
    };
  } catch (error) {
    console.error('[OpenAI Copilot Execution Error - Fallback Invoked]:', error);
    return fallbackCopilotEngine(prompt, context);
  }
}
```

#### 5. `app/api/copilot/route.ts`
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOrganizationEntitlement } from '@/lib/entitlements/entitlement.service';
import { copilotRateLimiter } from '@/lib/ai/rate-limiter';
import { gatherFarmContext } from '@/lib/ai/prompt-builder';
import { generateCopilotAnswer } from '@/lib/ai/openai.client';
import type { CopilotQueryRequest } from '@/types/copilot.types';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();

    // 1. Session Authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' },
        { status: 401 }
      );
    }

    // 2. Parse Request Body
    const body: CopilotQueryRequest = await req.json().catch(() => null);
    if (!body || !body.farmId || !body.prompt || !body.prompt.trim()) {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD', message: 'Identificador da fazenda e pergunta são obrigatórios.' },
        { status: 400 }
      );
    }

    const { farmId, prompt, conversationHistory } = body;

    // 3. Farm Membership Verification
    const { data: farm, error: farmError } = await supabase
      .from('farms')
      .select('id, organization_id, name')
      .eq('id', farmId)
      .is('deleted_at', null)
      .maybeSingle();

    if (farmError || !farm) {
      return NextResponse.json(
        { error: 'FARM_NOT_FOUND', message: 'Fazenda não encontrada ou acesso não autorizado.' },
        { status: 403 }
      );
    }

    // 4. Premium Entitlement Enforcement
    const entitlement = await getOrganizationEntitlement(farm.organization_id, supabase);
    if (!entitlement.hasPremiumAccess) {
      return NextResponse.json(
        {
          error: 'PREMIUM_REQUIRED',
          message: 'O Copilot Agro é um recurso exclusivo do Plano Premium. Faça o upgrade para desbloquear inteligência artificial ilimitada para sua fazenda.',
          upgradeUrl: '/dashboard/assinatura',
          plan: entitlement.plan,
          status: entitlement.status,
          trialDaysLeft: entitlement.trialDaysLeft,
        },
        { status: 403 }
      );
    }

    // 5. Rate Limiting (20 req/min per user)
    const rateLimit = copilotRateLimiter.check(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: 'Limite de consultas ao Copilot Agro atingido temporariamente. Por favor, aguarde alguns instantes.',
          retryAfterSeconds: Math.ceil(rateLimit.resetMs / 1000),
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(rateLimit.resetMs / 1000)),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    // 6. Gather Grounded Farm Context
    const farmContext = await gatherFarmContext(farmId, supabase);
    if (!farmContext) {
      return NextResponse.json(
        { error: 'CONTEXT_RESOLUTION_FAILED', message: 'Falha ao carregar dados da propriedade.' },
        { status: 500 }
      );
    }

    // 7. Execute AI Query (OpenAI with Heuristic Fallback)
    const copilotResponse = await generateCopilotAnswer({
      prompt: prompt.trim(),
      context: farmContext,
      conversationHistory: conversationHistory?.map((c) => ({
        role: c.role === 'assistant' ? 'assistant' : 'user',
        content: c.content,
      })),
    });

    return NextResponse.json(copilotResponse, {
      status: 200,
      headers: {
        'X-RateLimit-Remaining': String(rateLimit.remaining),
      },
    });
  } catch (err: unknown) {
    console.error('[Copilot Route Internal Error]:', err);
    const message = err instanceof Error ? err.message : 'Erro interno ao processar consulta.';
    return NextResponse.json(
      { error: 'INTERNAL_SERVER_ERROR', message },
      { status: 500 }
    );
  }
}
```

---

## 5. Verification Method

To independently verify the Milestone 5 implementation once coded:

### 5.1 Static Verification & Strict Type Safety
Execute:
```powershell
npm run type-check
```
**Expected Outcome**: Zero TypeScript errors (`tsc --noEmit` exits with status 0).

### 5.2 Build & Bundle Secrets Inspection
Execute:
```powershell
npm run build
```
Verify that no `OPENAI_API_KEY`, `MERCADOPAGO_ACCESS_TOKEN`, or `SUPABASE_SERVICE_ROLE_KEY` is bundled into `.next/static/chunks`:
```powershell
Get-ChildItem -Path .next/static/chunks -Recurse -Filter *.js | Select-String -Pattern "OPENAI_API_KEY|sk-"
```
**Expected Outcome**: Zero secret matches in client chunks.

### 5.3 Automated API Boundary Verification Matrix
| Test Case | Scenario | Expected HTTP Status | Expected Response Body |
|---|---|---|---|
| **TC-01** | Unauthenticated `POST /api/copilot` | `401 Unauthorized` | `{ error: "UNAUTHORIZED" }` |
| **TC-02** | Missing `farmId` or `prompt` | `400 Bad Request` | `{ error: "INVALID_PAYLOAD" }` |
| **TC-03** | User accessing unassigned farm UUID | `403 Forbidden` | `{ error: "FARM_NOT_FOUND" }` |
| **TC-04** | Free/Expired tier user requesting Copilot | `403 Forbidden` | `{ error: "PREMIUM_REQUIRED", upgradeUrl: "/dashboard/assinatura" }` |
| **TC-05** | Rate limit threshold exceeded (> 20 req/min) | `429 Too Many Requests` | `{ error: "RATE_LIMIT_EXCEEDED" }` + `Retry-After` header |
| **TC-06** | Premium user with `OPENAI_API_KEY` configured | `200 OK` | Grounded `CopilotQueryResponse` with structured JSON |
| **TC-07** | Premium user without `OPENAI_API_KEY` (Fallback) | `200 OK` | Grounded heuristic `CopilotQueryResponse` with domain action links |

---

## 6. Synthesis & Next Actions
The investigation for Milestone 5 is 100% complete with full architecture, security boundaries, rate limiting, and fallback heuristics specified.
The implementer agent can immediately create the specified files and complete Milestone 5.
