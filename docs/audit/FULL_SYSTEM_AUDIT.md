# OLHO — Full System Audit (Milestone 5)

Auditoria transversal M0→M4. Código como evidência primária; "já
aprovamos antes" não é evidência. Skills gstack `health` (leitura),
`cso` e `review` carregadas como guia — são read-only por desenho, então
a execução foi manual seguindo seus princípios; `/qa` e
`/design-review` exigem browser sessivo e estão registrados como NÃO
executados (ver §10).

## 1. Estado geral

Sistema íntegro e mais saudável que o relatado: o build estava quebrado
no tronco (espelhos `.js` ESM) e foi corrigido nesta auditoria; 44/44
testes executáveis verdes; `tsc` zero erros. Três correções aplicadas
(§3), zero features novas.

## 2. Problemas encontrados e correções

### F1 — Rota debug `app/supabase-test` exposta (ALTA)
Evidência: `app/supabase-test/page.tsx` consultava tabela `todos` sem
auth aparente e renderizava `error.message` cru. Achado M0, adiado em
M1 ("remover/proteger antes de produção") e nunca resolvido.
Causa raiz: adiamento sem dono.
Correção: rota deletada + cliente duplicado `utils/supabase/*`
(único consumidor era a rota) deletado.
Teste: `tests/m5-audit-fixes.test.mjs` ("scaffold removido").

### F2 — `/api/autonoma` com credencial de teste fixa no repo (ALTA)
Evidência: `app/api/autonoma/route.ts` continha
`password: 'Autonoma-OLHO-Test-2026!'` hardcoded + `process.env.X!`
(sem fail-closed garantido se secrets ausentes). Endpoint de fábrica
de dados de teste compilado no build de produção.
Causa raiz: endpoint de teste promovido a rota prod sem gate.
Correção: 403 em `NODE_ENV === 'production'` (testes/E2E continuam
em dev/staging).
Teste: `m5-audit-fixes` ("autonoma indisponível em produção").

### F3 — `/api/olho/*` fora do middleware (MÉDIA)
Evidência: `lib/supabase/middleware.ts` protegia `/api/copilot` mas
não `/api/olho/*` (rotas M4). As rotas se autenticam internamente
(401), então sem breach — falta de defesa em profundidade.
Correção: `pathname.startsWith('/api/olho')` adicionado.
Teste: `m5-audit-fixes` ("olho protegido no middleware").

### F4 — Build quebrado no tronco (ALTA, pré-existente)
Evidência: 21 mirrors `.js` em sintaxe ESM sob package
`"type": "commonjs"`; o webpack resolve extensionless para `.js`
antes de `.ts` → `Failed to compile`. Era o erro do redeploy Vercel.
Correção: conversão ESM→CJS com lógica idêntica (`module.exports`).
Bônus: suítes M1/M2/M3 voltaram a executar no Node 26 (38/38).
Teste: `m5-audit-fixes` ("nenhum mirror ESM") + `next build` verde.

## 3. Verificações que PASSARAM (com evidência)

- **M1 Ingestão**: XML/Excel/CSV passam pelo mesmo
  `processIngestion()` (`lib/ingestion/service.ts`); XXE bloqueado
  (`xml-adapter`); MIME farejado; limites 10MB/5000 linhas; checksum +
  UNIQUE; suítes M1 verdes. PASS.
- **M2 n8n/email**: Bearer por endpoint + `X-Sent-At` ±10min, tenant
  do token confrontado (403), retry só transitório, suítes M2 verdes.
  Gmail/n8n reais NÃO conectados aqui → `IMPLEMENTED / NOT CONNECTED`
  (sem fingimento). PASS com ressalva.
- **M3 UX**: 4 áreas, sem aba IA, sem termos técnicos na UI produto
  (`m3-product-contracts` verde), skip link/`aria-current`/foco,
  mobile-first. PASS.
- **M4 Inteligência**: determinístico precede LLM (ordem no código),
  sem-dados nunca inventa, tenant via sessão, sanitização +
  system prompt blindado, custo capado, 22/22 testes. PASS com
  ressalva (sem PG vivo p/ prova dinâmica).
- **Webhook MP**: fail-closed sem secret (linhas 30–38 da rota) +
  HMAC + replay guard. PASS.
- **Erros sanitizados**: nenhuma rota de ingestão/olho retorna
  `error.message`/stack/SQL. PASS.
- **XSS**: zero `dangerouslySetInnerHTML`/`eval`/`innerHTML` em
  app/components (React escapa por padrão). PASS.
- **SSRF**: fetches server-side só para hosts fixos
  (openai/open-meteo); cidade com `encodeURIComponent`, lat/lng via
  `Number()`. PASS.
- **RLS**: 96 policies/anchors `FORCE RLS` nas migrations, nenhum
  `USING (true)` blanket. PASS estático (vivo pendente de staging).
- **Segredos**: nenhum `.env` versionado; chaves só via env
  server-side. PASS.
- **N+1**: agregados via `Promise.all` nos services; sem loop de
  query por item. PASS (revisão estática).
- **`any`**: 18 ocorrências, todas pragmáticas (tipos Supabase
  gerados, SDK MP) — débito aceito, sem churn.
- **Mocks/placeholders**: só placeholders legítimos de input; zero
  dados fictícios no produto.

## 4. Riscos restantes

1. Sem PG vivo: RLS/tenant/farm nunca validados dinamicamente.
2. Sem n8n/Gmail real: contrato validado, integração viva pendente.
3. Sem LLM vivo aqui: red-team dinâmico pendente de staging.
4. `unsafe-inline` no CSP (hidratação Next) — requer infra nonce futura.
5. Suítes `src/*` + `m7` (copy da landing): drift pré-existente.
6. Sem config de lint no repo (`next lint` exigiria scaffold).
7. Middleware fail-open quando Supabase não configurado (dev local);
   ok em produção com env presente.
8. `next` param do middleware: checagem `/` sem `//` — edge aceitável.

## 5. Backlog (não implementado neste milestone)

- Tabela `intelligence_audit` em staging.
- Nonce/hash CSP p/ remover `unsafe-inline`.
- Fila assíncrona p/ ingestão (reavaliar com volume).
- Retenção longa de originais (decisão do dono do produto).
- Push Gmail via Pub/Sub.
- Revisão de copy da landing coberta por `m7`.

## 6. Regressão

`tsc --noEmit` zero erros · `next build` verde (incl. `/api/olho/*`,
sem `/supabase-test`) · 44/44 testes (M1+M2+M3+M4+M5).
