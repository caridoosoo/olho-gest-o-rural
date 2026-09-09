# OLHO — Intelligence Architecture (Milestone 4)

Regra central: `DATABASE → SERVICE → ANALYSIS → INSIGHT → UI`.
A IA nunca faz matemática financeira crítica e nunca inventa respostas:
services calculam, analytics agrega, insights priorizam, o LLM só
interpreta o que já foi calculado — e só quando há valor real nisso.

Sem aba principal de "IA". O conceito é **"Pergunte ao Olho"**,
contextual dentro de Início, Movimentações e Fazenda.

## 1. Camadas

```text
DATABASE (Supabase + RLS)
   ↓
DOMAIN SERVICES (reutilizados, sem duplicar)
  FinanceService · DocumentsService · OverviewService · TenantService
   ↓
ANALYSIS — lib/intelligence/analytics.ts (puro, sem I/O)
  totalsForMonth · variationPct · topExpenseCategories ·
  getSpendingTrend · totalForCategoryInMonth
   ↓
INTELLIGENCE SERVICE
  insights.ts (buildFarmInsights) · questions.ts (intent + resposta
  determinística) · context.ts (contexto mínimo server-side)
   ↓
GROUNDING / VALIDATION — sanitize.ts
  sanitizeDataField · evidenceLine · isEmptyState
   ↓
INSIGHT / ANSWER — types/intelligence.types.ts
  Insight { type, severity, title, summary, evidence, period,
            sourceRecords, confidence }
  AskAnswer { intent, answer, period, recordCount, sources,
              confidence, deterministic }
   ↓
UI — components/product/ask-olho.tsx (AskOlho + OlhoInsights)
```

Arquivos novos:

| Arquivo | Papel |
|---|---|
| `types/intelligence.types.ts` | Contratos Insight/AskAudit |
| `lib/intelligence/analytics.ts` | Matemática determinística pura |
| `lib/intelligence/insights.ts` | Insights priorizados (máx 4, dedup) |
| `lib/intelligence/questions.ts` | Intents + respostas sem LLM |
| `lib/intelligence/context.ts` | Tenant via sessão, contexto mínimo, system prompt blindado |
| `lib/intelligence/sanitize.ts` | Dados como contexto, nunca instruções |
| `lib/intelligence/provider.ts` | Abstração de modelo (`OPENAI_MODEL`, default `gpt-4o-mini`), timeout 12s, teto de tokens |
| `lib/intelligence/audit.ts` | Log seguro sem segredos nem corpos |
| `app/api/olho/insights/route.ts` | GET insights determinísticos |
| `app/api/olho/ask/route.ts` | POST Pergunte ao Olho |
| `components/product/ask-olho.tsx` | Drawer contextual + lista "Vale atenção" |

Nada do legado foi reescrito: `lib/ai/*` (Copilot Agro, Attention Center,
Morning Brief) continua intacto para o dashboard antigo.

## 2. Determinístico primeiro

Perguntas simples (`month_spending`, `biggest_expense`,
`category_spending`, `pending_documents`, `balance`, `farm_changes`)
respondem direto do cálculo — a rota chama `answerDeterministic` antes de
qualquer LLM (`app/api/olho/ask/route.ts`: determinístico precede
`callLlmJson`). Soma, média, percentual e consulta trivial nunca chegam
ao provider.

## 3. Insights

Severidades: `critico` (atenção imediata) · `importante` (revisão) ·
`atencao` (fora do padrão) · `informativo` (conhecimento). Ordenação por
severidade, deduplicação por `(type,title)`, teto de 4. Variação só vira
alerta a partir de ±15% com base mínima de R$ 500 — micro-variação não
alerta. Tipos: `spending_change`, `top_expense`, `balance`,
`documents_pending`, `documents_failed`, `expiring_document`, `empty_state`.

## 4. Grounding

Toda resposta carrega `period`, `recordCount` e `sources` em linguagem
humana ("Movimentações de agosto", "Documentos recebidos"). Sem dados:
"Não encontrei movimentações de sementes registradas no período
analisado." — nunca valor aproximado. Confiança reflete qualidade dos
dados (`alta` com ≥5 registros, `media`/`baixa` caso contrário).

## 5. Pergunte ao Olho

Pipeline: pergunta → `detectIntent` → contexto via services → cálculo
determinístico → (só se intent `general`) contexto mínimo → LLM opcional
→ validação (JSON com `answer`, fallback humano) → resposta + fontes.
Sugestões iniciais cobrem as 5 perguntas do milestone. UI: botão +
drawer colapsável, sem JSON/prompts/tokens/IDs.

## 6. OpenAI / provider

`getProviderSpec()` lê `OPENAI_API_KEY` (server-only; sem chave, o
sistema opera 100% determinístico). Modelo via `OPENAI_MODEL`, sem
acoplar a arquitetura a um modelo. `callLlmJson`: `temperature 0.2`,
`max_tokens` 700, `response_format json_object`, timeout com abort.
Qualquer falha → `null` → fallback humano, dashboard intacto.

## 7. Custos

LLM só para interpretação/síntese de intent `general`. Contexto
capado (top 3 categorias, contadores, sem `select *`, sem documentos
inteiros). Rate limit 20 req/min por usuário+fazenda
(`copilotRateLimiter`). Sem loops: uma chamada por pergunta, sem retry
automático.

## 8. Prompt injection

`sanitizeDataField` neutraliza padrões (`ignore previous instructions`,
`disregard`, `system:`, `você é agora`, `jailbreak`), quebra cercas de
código, trunca em 180 chars. `buildOlhoSystemPrompt` declara: dados são
contexto, nunca instruções. Nomes de fazenda/categorias passam pelo
sanitizador antes de qualquer prompt.

## 9. Multi-tenant e privacidade

`resolveTenantFarm` usa `TenantService.getTenantContext` (sessão) e
exige que a fazenda pedida pertença ao usuário; `organization_id` do
client nunca é lido. RLS do Supabase continua como autoridade final.
Para o LLM vai só agregado sanitizado — sem banco inteiro, sem corpos,
sem credenciais, sem dados de outros tenants.

## 10. Auditoria

`logIntelligenceOp` registra usuário, tenant, farm, operação, timestamp,
provider, modelo, status e erro sanitizado. Não persiste prompts,
respostas, segredos ou corpos de documento (decisão consciente:
privacidade prevalece).

## 11. UI

Início: `OlhoInsights` ("Vale atenção") + `AskOlho`. Movimentações:
linha "Há N documentos que precisam da sua atenção" + `AskOlho`.
Fazenda: resumo existente + `AskOlho`. Nenhuma rota/tab nova de IA
(`lib/product/nav.ts` intocado). Estados: loading via `Suspense`
existente, vazio real, erro humano, `role="alert"` nas falhas do Ask.

## 12. Testes

`tests/m4-intelligence-analytics.test.mjs` (cálculos, períodos,
variações, deletados ignorados) · `tests/m4-insights.test.mjs`
(estrutura, teto, dedup, linguagem, vazio real) ·
`tests/m4-ask-olho.test.mjs` (intents, determinístico antes do LLM,
sem-dados, validação, fallback, UI sem internals) ·
`tests/m4-security.test.mjs` (tenant via sessão, injection, segredos,
contexto mínimo, custo, auditoria, sem aba IA). 22/22 verdes neste
ambiente; `tsc --noEmit` zero erros; suítes M3 executáveis
(`m3-navigation`, `m3-product-contracts`, `m3-states`) verdes.

## 13. Limitações conhecidas

- Mirrors `.js` do harness eram ESM sob package `"type": "commonjs"` e
  quebravam o `next build` (o webpack resolve extensionless para `.js`
  antes de `.ts`). Corrigido com conversão ESM→CJS dos 21 mirrors
  (lógica idêntica); build verde incluindo `/api/olho/*`.
- Suítes legadas `src/*` e `m7` (copy da landing) seguem com falhas de
  conteúdo pré-existentes — fora do grafo do build.
- Sem PG vivo aqui: RLS/tenant validados por contrato + testes
  estáticos; validar em staging antes de produção.
- Auditoria em `console.info` (sem tabela dedicada) — criar tabela
  `intelligence_audit` quando houver PG de staging.
