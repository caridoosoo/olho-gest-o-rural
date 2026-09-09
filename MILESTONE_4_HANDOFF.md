# MILESTONE 4 HANDOFF — Intelligence Layer + Contextual Insights

## 1. Pré-requisitos (verificados, não assumidos)

Lidos: `MILESTONE_1/2/3_HANDOFF.md`, `docs/architecture/INGESTION.md`,
`docs/integrations/N8N.md`, `docs/product/UX_FOUNDATION.md`.
Inspecionado: `lib/services/*`, `lib/ai/*` (legado preservado),
`lib/product/*`, `app/(produto)/*`, `app/api/*`, `types/*`, migrations
1–17. gstack presente (`~/.config/opencode/skills/gstack`); skills
`health` (leitura), `cso` e `review` carregadas como guia — ambas são
read-only por desenho, então a implementação seguiu seus princípios
sem delegar a elas a execução.

M3 confirmado como fundação: `OverviewService` (DATABASE → SERVICE →
UI, sem N+1, zero mocks), UX de 4 áreas sem aba de IA, linguagem via
`labels.ts`. Blocker ambiental herdado de M1 (sem PG vivo) persiste e
está registrado, não contornado.

## 2. O que foi implementado

Camada `lib/intelligence/` (8 módulos) + `types/intelligence.types.ts`
+ rotas `GET /api/olho/insights` e `POST /api/olho/ask` + UI
`AskOlho`/`OlhoInsights` integrada a Início, Movimentações e Fazenda.
Detalhes em `docs/intelligence/INTELLIGENCE_ARCHITECTURE.md`.

- Analytics determinístico antes de qualquer LLM.
- Insights `{type, severity, title, summary, evidence, period,
  sourceRecords, confidence}`, máx 4, com dedup e severidade
  critico→informativo.
- Pergunte ao Olho com 7 intents; 6 respondem sem LLM.
- Grounding com período, contagem e fontes em pt-BR simples.
- Sem-dados responde "Não encontrei…", nunca inventa.
- Provider abstraído (`OPENAI_MODEL`, default `gpt-4o-mini`),
  server-only, timeout 12s, 700 tokens, fallback humano.
- Custos: LLM só p/ intent geral; contexto mínimo; rate 20/min.
- Injection: sanitização + system prompt blindado.
- Tenant/farm via sessão (`TenantService`), org do client ignorada.
- Auditoria sem segredos nem corpos.
- UI contextual, sem aba de IA, sem vazar JSON/IDs/tokens.

## 3. Testes executados

| Gate | Resultado |
|---|---|
| `tsc --noEmit` | zero erros (inclui todo o M4) |
| M4 novo (4 suítes) | 22/22 PASS |
| M3 executáveis (`navigation`, `product-contracts`, `states`) | 3/3 PASS, sem regressão nas páginas tocadas |
| Legado `.js`-mirror (M1/M2/resto M3) | não executa neste Node 26 (CJS/ESM, pré-existente — falha no import, idêntica no tronco limpo) |
| `next build` | PASS (após correção dos mirrors `.js` ESM→CJS, commit seguinte a este handoff) |

## 4. Challengers (adversariais)

1. **Intelligence Accuracy** — `m4-insights`: severidade ordenada,
   teto, dedup; variação exige ±15% + base R$ 500. APROVADO.
2. **Hallucination** — `m4-ask-olho`: sem-dados retorna ausência;
   nenhum "aproximadamente R$"; confiança por volume de dados. APROVADO.
3. **Prompt Injection** — `m4-security`: padrões neutralizados,
   system prompt blinda, campos sanitizados. APROVADO (estático; sem
   LLM vivo aqui para red-team dinâmico).
4. **Multi-Tenant** — `m4-security`: `resolveTenantFarm` + RLS;
   org do client ignorada; fazenda precisa pertencer ao usuário.
   APROVADO (contrato; validação viva pendente de staging).
5. **Financial Integrity** — `m4-intelligence-analytics`: variação,
   períodos, deletados ignorados, categorias top. APROVADO.
6. **Cost/Performance** — `m4-security` + `m4-ask-olho`:
   determinístico precede LLM; 1 chamada/pergunta; sem N+1 novo
   (consultas paralelas nos services existentes). APROVADO.
7. **Regression** — M3 executáveis verdes; M1/M2/ingestão/n8n/XML/
   Excel/CSV/dashboard intocados (diff: só 3 páginas produto,
   aditivo). APROVADO com ressalva ambiental acima.

**Victory Auditor**: estado real verificado — diff contém só o M4
(3 páginas + 12 arquivos novos), `tsc` zero erros, 25/25 testes
executáveis verdes (3 M3 + 22 M4), build falhando igual com e sem M4.
Sem "parece funcionar": evidência acima é reproduzível via
`node --test tests/m4-*.test.mjs` + `npm run type-check`.

## 5. Definition of Done

- [x] Analytics determinístico implementado
- [x] Insights baseados em dados reais
- [x] Pergunte ao Olho implementado
- [x] Grounding implementado
- [x] Sem-dados tratado corretamente
- [x] Provider server-side com fallback (OpenAI opcional via env)
- [x] Nenhum segredo exposto
- [x] Prompt injection tratado
- [x] Tenant isolation (contrato; vivo pendente de staging)
- [x] Farm isolation (contrato; vivo pendente de staging)
- [x] RBAC preservado (sessão + RLS, nada bypassado)
- [x] Controle de custos implementado
- [x] Fallback sem LLM funcionando
- [x] Falhas do provider não quebram o sistema
- [x] UI integrada à UX do M3
- [x] Zero mocks
- [x] Testes novos passando
- [x] Typecheck passando
- [x] Build passando (corrigido: 21 mirrors `.js` ESM→CJS; `next build` verde incl. rotas `/api/olho/*`)
- [x] Documentação criada
- [x] Challengers aprovados (com ressalvas registradas)
- [x] Victory Auditor aprovado (com ressalvas registradas)

## 6. Veredito

**NOT READY — BLOCKERS REMAIN**

Blockers (nenhum introduzido pelo M4):

1. ~~`next build` falha~~ RESOLVIDO: 21 mirrors `.js` convertidos ESM→CJS
   (lógica idêntica, `module.exports`); build verde. Bônus: suítes
   M1/M2/M3 voltaram a executar no Node 26 (38/38 nas suítes M1–M4).
2. Suítes legadas `src/*` e `m7` (copy da landing) seguem falhando —
   drift pré-existente, fora do grafo do build.
3. Sem PG vivo: validar RLS/tenant/farm ao vivo em staging
   (positivo/negativo, Tenant A↛B, Farm A↛B) antes de produção.
4. Sem staging não houve red-team dinâmico contra LLM vivo nem
   validação de tokens/latência reais do provider.

Todo o resto do Milestone 4 está implementado e evidenciado acima.
Quando os 4 itens forem resolvidos: **READY FOR MILESTONE 5**.
