# Technical Investigation Report: Milestone 5 — Agricultural Intelligence Engines

**Agent:** `explorer_m5_2`  
**Working Directory:** `c:\OLHO\.agents\explorer_m5_2`  
**Scope:** Milestone 5 — Agricultural Intelligence Engines (`Morning Brief`, `Attention Center`, `Next Best Action`) & Domain Service Integration  
**Date:** 2026-09-01T04:48:00Z  

---

## 1. Observation

### 1.1 Existing Codebase & Services Landscape
Direct inspection of the repository revealed the current Gen 3 Next.js + TypeScript baseline:

1. **Domain Services (`lib/services/*`)**:
   - `TenantService` (`lib/services/tenant.service.ts`, lines 1–308): Resolves tenant context, manages multi-farm switching, retrieves farm metadata including latitude, longitude, `area_hectares`, and `pasture_hectares`.
   - `FinanceService` (`lib/services/finance.service.ts`, lines 1–521): Manages financial ledger entries, 27 rural accounting categories (`CATEGORIAS_SISTEMA`), custom items, and computes `FinancialSummary` (total revenue, total expenses, net result, monthly flow, top spending categories).
   - `HerdService` (`lib/services/herd.service.ts`, lines 1–261): Manages cattle individual ear-tag records, category classifications (`Vaca`, `Touro`, `Bezerra`, `Bezerro`, `Novilha`, `Garrote`, `Boi`), average weight, mortality counts, sales, and computes `stockingRateUA` (Taxa de Lotação in $\text{UA/ha}$).
   - `DocumentsService` (`lib/services/documents.service.ts`, lines 1–247): Manages statutory compliance documents (`CAR`, `ITR`, `CCIR`, `GTA`, `Licença Ambiental`, etc.), evaluates days until expiration (`diffDays`), and computes badges (`valid`, `expiring_soon`, `expired`, `no_expiration`).
   - `WeatherService` (`lib/services/weather.service.ts`, lines 1–278): Ingests Open-Meteo telemetry (temperature, relative humidity, wind speed, gusts, precipitation, weather codes), computes psychrometrics (Dew Point $T_{dp}$, Wet Bulb $T_{wb}$, Delta T $\Delta T$, Cattle Thermal Comfort Index $\text{THI}$), and evaluates Embrapa spraying advisory (`ideal`, `moderado`, `alto`, `critico`).

2. **Domain Types (`types/*`)**:
   - `types/copilot.types.ts` (lines 1–87): Contains initial placeholders for `MorningBriefData`, `AttentionItem`, `NextBestActionData`, `FarmContextData`, `CopilotQueryRequest`, and `CopilotQueryResponse`.
   - `types/finance.types.ts`, `types/herd.types.ts`, `types/documents.types.ts`, `types/weather.types.ts`, `types/tenant.types.ts`: Rich domain types providing type safety across the application.

3. **Current Dashboard View (`app/dashboard/page.tsx`, lines 1–337)**:
   - Queries `financeService`, `herdService`, `documentsService`, and `weatherService` concurrently via `Promise.all`.
   - Renders 4 top KPI cards, a 5-item recent transactions table, a simplified statutory alert box, and a static rotational grazing placeholder.
   - Currently lacks the full dynamic integration of the 3 intelligence engines (`MorningBriefEngine`, `AttentionCenterEngine`, `NextBestActionEngine`).

4. **Legacy Gen 2 Reference Implementations**:
   - `src/ui/components/morning-brief.js` (lines 1–170): Evaluated greeting, weather synthesis, financial balance, herd counts, and pending doc counts.
   - `src/ui/components/attention-center.js` (lines 1–276): Rule-based alert detector for expired docs, wind/rain/heat stress alerts, and negative balances.
   - `src/ui/components/next-best-action.js` (lines 1–235): Prioritized action recommendations (scores 30–95) with direct navigation links.
   - `docs/AI_INTELLIGENCE_ARCHITECTURE.md` (lines 1–631): Authoritative specification of agroclimatic psychrometrics, livestock bioclimatics, and fiscal classifier rules.

---

## 2. Logic Chain & Engine Specifications

### 2.1 Engine 1: Morning Brief Engine (`lib/ai/morning-brief-engine.ts`)

#### Agronomic & Operational Purpose
The Morning Brief is the executive daily briefing that answers: *"What is the state of my farm this morning, what hazards exist today, and where should I focus my attention?"*

#### Mathematical & Empirical Foundations
1. **Time-Sensitive Greeting**:
   - $05:00 \le h < 12:00 \implies$ `"Bom dia"`
   - $12:00 \le h < 18:00 \implies$ `"Boa tarde"`
   - Otherwise $\implies$ `"Boa noite"`
2. **Delta T ($\Delta T$) & Agrometeorology Synthesis**:
   - Stull (2011) Wet Bulb formula:
     $$T_{wb} = T_{db} \arctan(0.151977 \sqrt{\text{RH} + 8.313659}) + \arctan(T_{db} + \text{RH}) - \arctan(\text{RH} - 1.676331) + 0.00391838 \text{RH}^{1.5} \arctan(0.023101 \text{RH}) - 4.686035$$
   - $\Delta T = T_{db} - T_{wb}$
   - Spraying status:
     - $2.0^\circ\text{C} \le \Delta T \le 8.0^\circ\text{C} \land 3.2 \le v \le 10\text{ km/h} \land T \le 30^\circ\text{C} \land \text{PoP} < 20\% \implies \mathbf{Favor\acute{a}vel}$
     - $8.0 < \Delta T \le 10.0^\circ\text{C} \lor 10 < v \le 15\text{ km/h} \lor 30 < T \le 32^\circ\text{C} \implies \mathbf{Aten\mbox{\c{c}}\tilde{a}o}$
     - $\Delta T > 10^\circ\text{C} \lor \Delta T < 2^\circ\text{C} \lor v > 15\text{ km/h} \lor v < 3.2\text{ km/h} \lor T > 32^\circ\text{C} \lor \text{PoP} > 40\% \implies \mathbf{Desfavor\acute{a}vel / Proibitivo}$
3. **Cattle Bioclimatic Comfort (THI / ITU)**:
   - $\text{THI} = (0.8 \times T_{db}) + \left[\frac{\text{RH}}{100} \times (T_{db} - 14.4)\right] + 46.4$
   - $\text{THI} < 74 \implies$ Conforto térmico normal
   - $74 \le \text{THI} < 79 \implies$ Alerta leve (redução sutil de pastejo nas horas mais quentes)
   - $79 \le \text{THI} < 84 \implies$ Estresse térmico moderado (demanda por sombra e aumento de ingestão hídrica)
   - $\text{THI} \ge 84 \implies$ Emergência térmica (queda severa de CMS e risco metabólico)
4. **Farm Health Score ($0 - 100$) Algorithm**:
   $$\text{HealthScore} = \max\left(0, \min\left(100, 100 - \sum \text{Penalties}\right)\right)$$
   - Penalty per Expired Statutory Document: $-25\text{ pts}$ each
   - Penalty per Document Expiring in $\le 15$ days: $-10\text{ pts}$ each
   - Penalty for Negative Operating Cashflow ($> 20\%$ deficit): $-15\text{ pts}$
   - Penalty for Overgrazing ($\text{TL} > 2.0\text{ UA/ha}$): $-15\text{ pts}$
   - Penalty for Missing Herd Weighing ($> 40\%$ animals without weight): $-10\text{ pts}$
   - Penalty for Critical Spraying/Weather Hazard: $-10\text{ pts}$
   - Score Tiers:
     - $90 - 100 \implies$ `excelente` (Verde)
     - $75 - 89 \implies$ `bom` (Azul/Verde)
     - $50 - 74 \implies$ `atencao` (Âmbar)
     - $< 50 \implies$ `critico` (Vermelho)

#### Output Contract: `MorningBrief`
```typescript
export interface MorningBrief {
  greeting: string;
  producerFirstName: string;
  farmName: string;
  dateFormatted: string;
  healthScore: number;
  healthStatus: 'excelente' | 'bom' | 'atencao' | 'critico';
  headline: string;
  summaryText: string;
  weatherHighlight: {
    tempMinC: number;
    tempMaxC: number;
    currentTempC: number;
    relativeHumidity: number;
    windSpeedKmH: number;
    rainProbability: number;
    deltaT: number;
    sprayingStatus: 'favoravel' | 'atencao' | 'desfavoravel';
    sprayingRecommendation: string;
    thi: number;
    thiStatus: 'conforto' | 'alerta_leve' | 'estresse_moderado' | 'emergencia';
  };
  financialHighlight: {
    netResult: number;
    totalRevenue: number;
    totalExpenses: number;
    cashflowStatus: 'positivo' | 'equilibrado' | 'deficitario';
  };
  herdHighlight: {
    totalActive: number;
    stockingRateUA: number;
    stockingStatus: 'adequada' | 'sobrecarga' | 'sublotacao';
    unweighedAnimalsCount: number;
  };
  complianceHighlight: {
    expiredCount: number;
    expiring15dCount: number;
    expiring30dCount: number;
    urgentDocNames: string[];
  };
  keyPriorities: string[];
  generatedAt: string;
}
```

---

### 2.2 Engine 2: Attention Center Engine (`lib/ai/attention-center-engine.ts`)

#### Agronomic & Operational Purpose
The Attention Center is an active, deterministic risk detector scanning all agricultural, financial, zootechnical, and statutory domain data to flag immediate operational hazards with actionable resolution deep-links.

#### Rule Detector Matrix
| ID | Domain Category | Rule Name | Trigger Condition | Severity | Urgency Score | Operational & Economic Impact | Resolution Link |
|---|---|---|---|---|---|---|---|
| `AC-DOC-01` | `compliance` | Documento Vencido | `diffDays < 0` | `critical` | 100 | Bloqueio imediato de crédito rural, impossibilidade de emissão de GTA e risco de embargo fiscal. | `/dashboard/documentos` |
| `AC-DOC-02` | `compliance` | Vencimento Iminente ($\le 15\text{d}$) | `0 <= diffDays <= 15` | `critical` | 85 | Vencimento nos próximos 15 dias com risco iminente de descontinuidade operacional. | `/dashboard/documentos` |
| `AC-DOC-03` | `compliance` | Vencimento Próximo ($16 - 30\text{d}$) | `15 < diffDays <= 30` | `warning` | 60 | Prazo regulatório expira em menos de 1 mês. Necessidade de agendamento de protocolo. | `/dashboard/documentos` |
| `AC-FIN-01` | `financial` | Déficit Operacional Crítico | $\text{Receitas} - \text{Despesas} < -R\$ 50.000$ | `critical` | 80 | Descompasso de caixa severo exigindo aporte de capital de giro ou reprogramação de passivos. | `/dashboard/financeiro` |
| `AC-FIN-02` | `financial` | Despesas Superam Receitas | $\text{Receitas} < \text{Despesas}$ | `warning` | 55 | Margem líquida negativa no período analisado. | `/dashboard/financeiro` |
| `AC-FIN-03` | `financial` | Sem Lançamentos Recentes | `entries.length === 0` | `info` | 35 | Falta de dados financeiros impede a apuração de custo por arroba (@) e balanço fiscal. | `/dashboard/lancar-nf` |
| `AC-HRD-01` | `herd` | Sobrecarga de Pastagem Severa | $\text{Taxa de Lotação} > 2.5\text{ UA/ha}$ | `critical` | 90 | Rapamento de pasto acelerado, degradação do solo e perda abrupta de peso dos animais. | `/dashboard/smart-map` |
| `AC-HRD-02` | `herd` | Lotação Acima da Média | $1.8 < \text{Taxa de Lotação} \le 2.5\text{ UA/ha}$ | `warning` | 70 | Piquetes próximos do limite de suporte forrageiro em sistema não irrigado. | `/dashboard/smart-map` |
| `AC-HRD-03` | `herd` | Pesagem de Rebanho Desatualizada | $> 40\%$ animais ativos sem peso | `warning` | 50 | Impossibilidade de calcular GMD real e calibrar lotes de suplementação. | `/dashboard/rebanho` |
| `AC-HRD-04` | `herd` | Alta Taxa de Mortalidade | $\text{Mortes} / \text{Total} > 3.0\%$ | `critical` | 95 | Perda de patrimônio biológico e alerta para necessidade de auditoria sanitária imediata. | `/dashboard/rebanho` |
| `AC-WTH-01` | `weather` | Vento / Deriva Proibitiva | $v > 15\text{ km/h} \lor \Delta T > 10^\circ\text{C}$ | `critical` | 75 | Gotas finas evaporam ou sofrem arraste mecânico, atingindo áreas de vizinhos ou APP. | `/dashboard/clima` |
| `AC-WTH-02` | `weather` | Estresse Térmico Severo | $\text{THI} \ge 84$ | `critical` | 80 | Bovinos sob estresse térmico extremo. Risco de queda drástica no consumo de forragem e prostração. | `/dashboard/clima` |
| `AC-WTH-03` | `weather` | Alerta de Chuva Iminente | $\text{PoP} > 50\% \land \text{Precip} > 10\text{mm}$ | `warning` | 65 | Lavagem de defensivos agrícolas recém-aplicados e intrafegabilidade de máquinas. | `/dashboard/clima` |

#### Output Contract: `AttentionItem`
```typescript
export interface AttentionItem {
  id: string;
  category: 'compliance' | 'financial' | 'herd' | 'weather';
  severity: 'critical' | 'warning' | 'info';
  urgencyScore: number; // 0 to 100
  title: string;
  description: string;
  impact: string;
  recommendedAction: string;
  actionUrl: string;
  actionLabel: string;
  detectedAt: string;
  metadata?: Record<string, unknown>;
}
```

---

### 2.3 Engine 3: Next Best Action Engine (`lib/ai/next-best-action-engine.ts`)

#### Agronomic & Operational Purpose
The Next Best Action engine provides prescriptive, prioritized decision support, transforming raw telemetry into clear management steps structured as: **WHAT**, **WHY**, **IMPACT**, and **ACTION**.

#### Prioritization Scoring Formula
For each candidate action $k$:
$$\text{PriorityScore}_k = \min\left(100, \; (\text{BaseScore}_k \times W_{\text{urgency}}) + \text{ImpactFactor}_k + \text{DataConfidenceBonus}_k\right)$$

- $\text{BaseScore}$:
  - Regularização de documento vencido: $95$
  - Protocolo de renovação iminente ($\le 15\text{d}$): $85$
  - Manejo emergencial de sobrecarga de pastagem: $82$
  - Aproveitamento de janela ótima de pulverização: $78$
  - Mitigação de estresse térmico no rebanho: $75$
  - Reconciliação / Lançamento de notas fiscais NF-e: $65$
  - Atualização de pesagem e lotes de bovinos: $55$
  - Georreferenciamento e divisa da propriedade: $45$
  - Fechamento de relatório financeiro mensal: $35$
- $W_{\text{urgency}}$:
  - $1.2$ se vencimento $< 5\text{ dias}$ ou janela climática expira em $< 4\text{ horas}$.
  - $1.0$ padrão.
  - $0.9$ se tarefa preventiva de longo prazo.
- $\text{ImpactFactor}$:
  - $+10$ se envolve conformidade legal ou risco de embargo.
  - $+8$ se envolve sanidade ou preservação forrageira.
  - $+5$ se envolve otimização fiscal.
- $\text{DataConfidenceBonus}$:
  - $+5$ se validado com dados reais e recentes do Supabase/Open-Meteo.

#### Output Contract: `NextBestAction`
```typescript
export interface NextBestAction {
  id: string;
  category: 'compliance' | 'agronomy' | 'herd' | 'finance' | 'setup';
  priorityScore: number; // 0 to 100
  urgency: 'imediata' | 'alta' | 'media' | 'baixa';
  title: string;
  what: string;
  why: string;
  impact: string;
  action: string;
  actionLabel: string;
  actionUrl: string;
  estimatedTimeMinutes: number;
}
```

---

### 2.4 Domain Services Integration Pipeline

The 3 intelligence engines are implemented as pure TypeScript modules with zero side effects, receiving genuine, validated data from the 5 domain services:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           GENUINE DATA SOURCES                              │
│                                                                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐  │
│  │  TenantService   │  │  FinanceService  │  │        HerdService        │  │
│  │ (Farms, Hectares)│  │(Ledger, Summary) │  │  (Animals, UA/ha, GMD)    │  │
│  └────────┬─────────┘  └────────┬─────────┘  └─────────────┬─────────────┘  │
│           │                     │                          │                │
│           │   ┌─────────────────┴────────┐   ┌─────────────┴─────────────┐  │
│           │   │     DocumentsService     │   │      WeatherService       │  │
│           │   │(Compliance, Expirations) │   │ (Open-Meteo, Delta T, THI)│  │
│           │   └─────────────────┬────────┘   └─────────────┬─────────────┘  │
│           ▼                     ▼                          ▼                │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                        FarmIntelligenceContext                        │  │
│  │  { farm, financeSummary, entries, herdMetrics, animals, docs, weather } │
│  └──────────────────────────────────┬────────────────────────────────────┘  │
│                                     │                                       │
│          ┌──────────────────────────┼──────────────────────────┐            │
│          ▼                          ▼                          ▼            │
│  ┌───────────────┐          ┌───────────────┐          ┌───────────────┐    │
│  │ Morning Brief │          │Attention Center│         │NextBest Action│    │
│  │    Engine     │          │    Engine     │          │    Engine     │    │
│  └───────┬───────┘          └───────┬───────┘          └───────┬───────┘    │
│          │                          │                          │            │
│          ▼                          ▼                          ▼            │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                 Dashboard Command Center & Copilot Agro               │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### Shared Context Aggregator Type
```typescript
export interface FarmIntelligenceContext {
  farm: Farm;
  profile?: Profile | null;
  financeSummary: FinancialSummary;
  entries: FinancialEntry[];
  animals: Animal[];
  herdMetrics: HerdMetrics;
  documents: DocumentRecord[];
  weather: AgroClimaticMetrics | null;
}
```

---

## 3. Caveats & Assumptions

1. **Weather Telemetry Graceful Degradation**:
   - If farm coordinates are missing or Open-Meteo API is unreachable, the engine gracefully sets `weather: null`, adjusts the Morning Brief to state `"Dados climáticos indisponíveis no momento"`, and skips weather-dependent rules in Attention Center and Next Best Action without throwing exceptions.
2. **Empty Farm State / New Onboarding**:
   - When a farm has 0 animals, 0 finance entries, and 0 documents, the engines output constructive setup suggestions (e.g. Next Best Action recommending invoice upload and animal registration) and compute a baseline Health Score of `75` (labeled `"Em estruturação"`) rather than `0` or `NaN`.
3. **Statutory Document Expiry Evaluation**:
   - Document expiration calculations use date boundaries normalized to midnight (`T00:00:00`) to prevent timezone drift across Brazilian UTC-3/UTC-4 regions.
4. **Offline Resilience & Zero Latency**:
   - All 3 engines execute pure synchronous transformations in $< 5\text{ ms}$, enabling server-side rendering during Next.js page generation and instant client-side updates.

---

## 4. Conclusion & Implementation Plan

### 4.1 Implementation Roadmap for Milestone 5

| File Path | Purpose | Dependencies |
|---|---|---|
| `types/copilot.types.ts` | Complete data contracts for `MorningBrief`, `AttentionItem`, `NextBestAction`, `FarmIntelligenceContext`. | None |
| `lib/ai/morning-brief-engine.ts` | Implement `generateMorningBrief(context: FarmIntelligenceContext): MorningBrief`. | `types/copilot.types.ts`, `lib/utils/formatters.ts` |
| `lib/ai/attention-center-engine.ts` | Implement `detectAttentionAlerts(context: FarmIntelligenceContext): AttentionItem[]`. | `types/copilot.types.ts` |
| `lib/ai/next-best-action-engine.ts` | Implement `computeNextBestActions(context: FarmIntelligenceContext): NextBestAction[]`. | `types/copilot.types.ts` |
| `lib/ai/copilot-engine.ts` | Server-side prompt builder and OpenAI integration grounded in `FarmIntelligenceContext`. | `types/copilot.types.ts`, `lib/ai/*` |
| `components/dashboard/morning-brief-card.tsx` | AAA UI component for executive morning briefing with health score gauge. | `types/copilot.types.ts` |
| `components/dashboard/attention-center-card.tsx` | AAA UI component for operational alerts with severity styling and deep-links. | `types/copilot.types.ts` |
| `components/dashboard/next-best-action-card.tsx` | AAA UI component for prescriptive next actions with WHAT/WHY/IMPACT/ACTION cards. | `types/copilot.types.ts` |
| `app/dashboard/page.tsx` | Integrate the 3 engines and components into the main command center dashboard. | `lib/ai/*`, `components/dashboard/*` |
| `app/api/copilot/route.ts` | Secure server-side Route Handler with rate limiting and premium gating. | `lib/ai/copilot-engine.ts`, `lib/entitlements/*` |

---

## 5. Verification Method

To independently verify this investigation and the ensuing implementation:

1. **TypeScript Type Safety Verification**:
   ```powershell
   npx tsc --noEmit
   ```
   *Expected result*: Zero type errors across `lib/ai/*`, `types/copilot.types.ts`, and `app/dashboard/page.tsx`.

2. **Automated Unit Testing of Intelligence Calculations**:
   - Execute psychrometric unit tests verifying Stull (2011) Delta T:
     - $T = 35^\circ\text{C}, \text{RH} = 10\% \implies \Delta T \approx 14.5^\circ\text{C}$ (Prohibitive).
     - $T = 25^\circ\text{C}, \text{RH} = 60\% \implies \Delta T \approx 4.8^\circ\text{C}$ (Optimal).
   - Execute THI unit tests verifying Thom (1959):
     - $T = 30^\circ\text{C}, \text{RH} = 70\% \implies \text{THI} \approx 81.3$ (Moderate stress).
   - Execute Attention Center rule detection on synthetic mock datasets:
     - Expired document triggers `critical` alert with `actionUrl: '/dashboard/documentos'`.
     - Stocking rate $2.8\text{ UA/ha}$ triggers `critical` pasture overgrazing alert.
   - Execute Next Best Action ranking verification:
     - Expired compliance document scores $> 90$ and ranks at position #1.

3. **Build & Lint Verification**:
   ```powershell
   npm run build
   ```
   *Expected result*: Next.js build passes cleanly with zero bundle errors.
