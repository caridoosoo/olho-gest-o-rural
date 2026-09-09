# CODEBASE AUDIT — OLHO / OLHO-Fazenda (Milestone 0)

**Data:** 2026-09-09T14:36:06Z
**Escopo:** Milestone 0 — reconhecer, auditar, classificar, limpar, validar. Nenhuma feature nova.
**Base auditada:** `C:\Users\Cardoso\Desktop\olho-gest-o-rural-main`
**Verificação:** direta no código (não assumir que relatórios anteriores são infalíveis).

---

## 1. Executive Summary

O repositório é uma migração **Generation 2 → Generation 3** em andamento:

- **Gen 2 (legado ativo):** SPA vanilla em `index.html` + `src/` (41 módulos ES), `stylesheets/`, `config.example.js`. Continua funcional por decisão de dual-stack preservation (`MIGRATION_MAP.md`).
- **Gen 3 (alvo):** Next.js 15.1.7 App Router + React 19 + TypeScript strict + Supabase SSR + Mercado Pago Preapproval + OpenAI server-side (`app/`, `components/`, `lib/`, `types/`, `middleware.ts`).
- **Banco:** 11 migrations em `supabase/migrations/` (não 6, não 7, não 18 — ver §5).
- **Testes:** 29 arquivos em `tests/` (`.mjs`, Node native). A alegação de "27 suítes, 1280+ asserções, 0 falhas" em `TEST_READY.md` **não se confirmou** nesta máquina (ver §8).
- **Limpeza M0:** removidos apenas 3 artefatos com inutilidade comprovada e zero referências. Nenhuma rota, migration, teste, ponte `.js` ou doc histórico foi apagado. Suítes que passavam continuam passando.

Estado final: **AUDITADO + LIMPO (mínimo seguro) + TESTADO (baseline real) + DOCUMENTADO.**

---

## 2. Architecture Map

Estrutura real (resumo):

```text
/
├── app/                    # Gen 3 Next.js App Router
│   ├── page.tsx            # Homepage pública
│   ├── (auth)/             # login, cadastro, recuperar-senha, redefinir-senha
│   ├── dashboard/          # 15 rotas (financeiro, rebanho, clima, copilot, assinatura...)
│   ├── supabase-test/      # scaffold de teste (REVIEW, ver §6)
│   └── api/                # copilot, billing/checkout, billing/webhook, autonoma
├── components/             # ui/*, marketing/*, auth/*, dashboard/*
├── lib/                    # supabase, services/*, ai/*, mercadopago/*, entitlements/*,
│                           # constants/*, utils/*.ts + pontes *.js (KEEP, ver §6)
├── utils/supabase/         # cliente server minimalista (usado só por supabase-test)
├── types/                  # database, auth, tenant, finance, herd, documents, weather,
│                           # subscription, copilot, timeline, farm-area, ai
├── src/                    # Gen 2 vanilla (core, services, utils, ui/views, ui/components)
├── stylesheets/            # Gen 2 CSS (auth, components, dashboard, field-mode, home, layout, variables)
├── supabase/migrations/    # 11 migrations SQL
├── tests/                  # 29 suítes .mjs
├── scripts/                # validate-phase2/3, survey_probe, extract_rules, dump_functions, run-phase3-rls.ps1
├── docs/ + *.md raiz       # 30+ documentos (histórico preservado)
├── index.html (70 KB)      # Gen 2 dual-stack
├── middleware.ts           # refresh de sessão + guard de rotas
├── next.config.ts          # CSP + headers
├── _headers / netlify.toml # deploy headers
├── postman/ + .postman/    # scaffold Postman (quase vazio)
├── .agents/ .codex/ .impeccable/ .opencode/ # histórico de agentes e skills
└── index.html, robots.txt, config.example.js
```

Mapa por camada:

| Camada | Onde | Estado |
|---|---|---|
| Frontend público | `app/page.tsx`, `components/marketing/*` | Gen 3 ativo |
| Auth | `app/(auth)/*`, `lib/services/auth.service.ts`, `lib/supabase/*`, `middleware.ts` | Supabase SSR, fail-closed parcial |
| Backend/domínio | `lib/services/*` (tenant, finance, herd, documents, weather, subscription) | Ativo, RLS no banco |
| Pagamentos | `lib/mercadopago/*`, `app/api/billing/*`, `lib/entitlements/*` | Ativo; webhook com fail-open parcial (ver §7) |
| IA | `lib/ai/*`, `app/api/copilot/*` | Server-side, `server-only` |
| Importação XML | `lib/utils/validators.*` + `src/utils/validators.js` (`parseNFeXML`) | Ativo, proteção XXE via DOMParser + `parsererror` |
| Testes E2E factory | `lib/autonoma/*`, `app/api/autonoma/*` | Ativo |
| Legado Gen 2 | `index.html`, `src/`, `stylesheets/`, `config.example.js` | Preservado intencionalmente |

### Dependency Map (principais)

```text
app/dashboard/* → components/dashboard/* → lib/services/* → lib/supabase/server.ts → Supabase (RLS)
app/api/copilot → lib/ai/* + lib/entitlements/* → Supabase (org scope) → OpenAI (server-only)
app/api/billing/webhook → lib/mercadopago/webhook-validator + lib/mercadopago/client → Supabase admin (service_role)
app/api/billing/checkout → lib/mercadopago/client + entitlements
middleware.ts → lib/supabase/middleware.ts (refresh + redirect /login)
tests/*.mjs → src/**/*.js (Gen 2) + lib/**/*.js (pontes ESM) — por isso pontes .js são KEEP
app/supabase-test → utils/supabase/server.ts (único consumidor)
```

---

## 3. Data Map (Supabase)

### 3.1 Inventário real de migrations (11 arquivos)

| # | Arquivo | Tamanho | Papel aparente |
|---|---|---:|---|
| 1 | `202603210001_foundation.sql` | 6092 | fundação (profiles, orgs?) |
| 2 | `202603210002_domain.sql` | 8005 | domínio (finance, herd, docs...) |
| 3 | `202603210003_security.sql` | 18916 | segurança/RBAC inicial |
| 4 | `202603210004_seed_categories.sql` | 3222 | seed 27 categorias |
| 5 | `202603210005_phase3_rls_hardening.sql` | 12408 | hardening RLS (FORCE RLS, triggers imutabilidade) |
| 6 | `202603210006_phase4_multi_farm.sql` | 13272 | multi-farm |
| 7 | `202603210007_subscriptions.sql` | 6840 | billing (subscriptions + subscription_events) — única aditiva Gen 3 declarada |
| 8 | `202609010001_fix_farm_protection_trigger.sql` | 3263 | fix trigger proteção farm |
| 9 | `202609020001_fix_generic_protected_trigger_record.sql` | 4066 | fix trigger genérico |
| 10 | `202609020002_farm_areas_map.sql` | 3798 | farm_areas / mapa |
| 11 | `20260902153520_fix_farm_areas_soft_delete.sql` | 1089 | fix soft-delete farm_areas |

**Divergência resolvida:** `PROJECT.md` fala em M1–M7 e 7 migrations; `MIGRATION_MAP.md` fala em 6 históricas + 1 aditiva; `SECURITY_AUDIT.md` fala em 15 tabelas / 4 migrations Fase 2; prompt M1 falava em "11 migrations históricas" e "18 tabelas autoritativas" com `farm_areas` ambígua. **Verdade em disco: 11 arquivos.** As 4 últimas (`202609*`) são posteriores à Generation 3 documentada e explicam o `farm_areas` "extra". Nenhuma foi tocada neste milestone. Recomendação M1: gerar inventário tabela-por-tabela a partir do SQL real antes de nova migration (o M1 previa isso na Fase 0).

RLS/policies/triggers/indexes não foram aplicados em banco aqui (sem Supabase CLI/psql, sem credencial remota — mesma limitação já registrada em `SECURITY_AUDIT.md`). Auditoria foi estática.

### 3.2 Fluxo de dados

```text
Browser → middleware (cookies) → Server Component/Action/Route → lib/supabase/server (RLS por auth.uid + farm_members)
Billing webhook → service_role (admin) → subscriptions + subscription_events (audit imutável)
Copilot → session → membership → entitlement → dados scoped por farm_id → OpenAI → JSON
Gen 2 legado → localStorage (sem RLS — risco conhecido, ver §7/§10)
```

---

## 4. Integration Map

| Integração | Onde | Server-side? | Estado |
|---|---|---|---|
| Supabase Auth/Postgres | `lib/supabase/*`, `utils/supabase/*`, migrations | sim (cookies) | ativo |
| Mercado Pago Preapproval | `lib/mercadopago/client.ts`, `app/api/billing/*` | sim | ativo, com ressalva webhook (§7) |
| OpenAI gpt-4o | `lib/ai/openai.client.ts` (`server-only`), `app/api/copilot/route.ts` | sim | ativo, rate-limited |
| Open-Meteo | `lib/services/weather.service.ts`, `src/services/weather.service.js` | client/proxy | sem timeout/schema rígido (achado antigo válido) |
| n8n / Gmail / Outlook | — | — | **inexistente** (correto p/ M0; contrato será M1) |
| Excel/CSV ingestão | — | — | **inexistente** (será M1) |

---

## 5. Dead Code Candidates

Legenda: KEEP = participa direta/indiretamente; REVIEW = incerteza, não deletar agora; DELETE = removido neste M0.

| Arquivo | Motivo | Evidência | Ação |
|---|---|---|---|
| `temp_fetch.ps1` | script debug OpenRouter, fora do domínio | grep `temp_fetch` = 0 refs; fora de `package.json`/docs/código | **DELETE (executado)** |
| `temp_fetch2.ps1` | idem, segundo script debug | idem | **DELETE (executado)** |
| `tsconfig.tsbuildinfo` (197 KB) | artefato incremental de build, regenerável | grep = 0 refs; não está em `.gitignore`; `tsc --incremental: true` | **DELETE (executado)** |
| `lib/**/*.js` (11 pontes: utils, constants, validators, mercadopago, ai) | parecem duplicatas dos `.ts` | **mas** `tests/*.mjs` importam `../lib/**/*.js` diretamente (m2, m7-tier1/2/3/4, m7-challenger); `allowJs:true`; prompt M1 proíbe apagar pontes | **KEEP** |
| `src/**` (Gen 2, 40+ arquivos) | legado, parece substituído | `tests/*` importam massivamente `src/core/*`, `src/services/*`, `src/utils/*`, `src/ui/*`; `index.html` ativo | **KEEP** |
| `index.html` | monolito antigo | dual-stack preservation declarada; `TEST_READY` verifica intacto | **KEEP** |
| `utils/supabase/*` | duplicata minimalista de `lib/supabase/*` | único consumidor é `app/supabase-test/page.tsx` (ver abaixo); env var difere (`PUBLISHABLE_KEY` vs `ANON_KEY`) | **REVIEW (manter)** |
| `app/supabase-test/page.tsx` | scaffold `todos`, fora das 16 features | nenhuma rota/feature o referencia; tabela `todos` não é do domínio; mas é rota compilável | **REVIEW (manter neste M0)** |
| `scripts/survey_probe.js`, `extract_rules.js`, `dump_functions.js` | scripts de survey/debug Fase 0 | sem ref em `package.json`; mas são histórico de auditoria | **REVIEW (manter)** |
| `scripts/validate-phase*.mjs`, `run-phase3-rls.ps1` | validadores RLS | referenciados em `SECURITY_AUDIT.md`; RLS ainda não validado em PG real | **KEEP** |
| `postman/globals/workspace.globals.yaml` + `.postman/resources.yaml` | scaffold vazio (`values: []`) | sem collections; mas é config de ferramenta | **REVIEW (manter)** |
| `config.example.js` | exemplo Gen 2 (só chaves públicas) | histórico Gen 2; `.gitignore` ignora `config.js` real | **KEEP** |
| `.agents/`, `.codex/`, `.impeccable/`, `.opencode/` | dezenas de handoffs/skills | histórico de auditoria; `tsconfig` exclui `.agents` | **KEEP** |
| `docs/*`, `*.md` raiz (30+ docs, ex. `aegro-*`, `IDEA.md`, `ORIGINAL_REQUEST.md`) | parecem obsoletos/contraditórios | instrução M0: preservar histórico relevante mesmo que não operacional | **KEEP** |
| `stylesheets/*`, `components/*`, `types/*`, `supabase/migrations/*` | — | uso ativo ou histórico imutável | **KEEP** |

Nenhum arquivo `old/backup/final/v2/log/dump/.bak` foi encontrado além dos já classificados.

---

## 6. Security Findings (sem expor secrets)

- **Nenhum secret real versionado.** `.env` e `.env*.local` não existem em disco; só `.env.example` com placeholders (`...`, `sk-...`, `APP_USR-...`). Grep por padrões de chave viva só retornou placeholders e regexes de teste. **SECRET DETECTED — NONE. ROTATE REQUIRED — NO.**
- **`.gitignore` cobre `.env`, `.env*.local`, `config.js`, `.vercel`.** Lacuna: não cobre `*.tsbuildinfo`, `.next/`, `coverage` está coberto. Recomendado adicionar `*.tsbuildinfo` (o arquivo deletado voltará a cada `tsc`).
- **Webhook Mercado Pago fail-open parcial (confirma achado M1 SEC-03):** `app/api/billing/webhook/route.ts:32` só valida HMAC `if (webhookSecret)` — sem secret, segue sem validar. O validador (`MISSING_SECRET → isValid:false`) existe, mas o caller ignora quando env ausente. Classificação: **REVIEW→FIX no M1 (fail-closed + testes).** Nenhum secret logado (ok).
- **CSP com `unsafe-inline` + `unsafe-eval` (confirma SEC-02/04):** `next.config.ts:9` `script-src 'self' 'unsafe-eval' 'unsafe-inline' https://cdn.jsdelivr.net`; `connect-src` expõe `api.openai.com` + `api.mercadopago.com` ao browser (deveriam ser só server-side). **FIX no M1 com teste de headers, sem quebrar jsDelivr/fonts/tiles.**
- **Riscos herdados ainda válidos (sem re-auditoria dinâmica):** dados Gen 2 em `localStorage` sem RLS; XSS `innerHTML` Gen 2; upload validado por extensão+MIME (melhor que Fase 0, mas sem sandbox server); Open-Meteo sem timeout/schema; CSV atual é formula-safe (CWE-1236 imune em `lib/utils/export`), mas trilha Gen 2 deve ser rechecada no M1.
- **Rota `app/supabase-test` exposta:** scaffold debug acessível sem auth aparente, lista tabela `todos`. Recomendação: remover ou proteger antes de produção (marcado REVIEW para decisão M1 com dono do produto).

---

## 7. Test Baseline (antes/depois da limpeza)

Ambiente: Node v26.7.0, `npm` 12.0.2 (via `npm.cmd`, `ps1` bloqueado por ExecutionPolicy), **sem `node_modules`** (`Test-Path=false`), sem `git` no PATH, sem Supabase CLI/psql.

| Verificação | Resultado observado |
|---|---|
| `tests/modules.test.mjs` | **PASS** (25/26 asserts internos passam; harness passa) |
| `tests/m2-empirical-auth.test.mjs` | **PASS** |
| `tests/m7-tier3-cross-feature.test.mjs` | **PASS** |
| `tests/m7-tier1-features.test.mjs` | **FAIL pré-existente:** 3 falhas F1 (hero/trust/pricing) + crash em F9 WMO (`Cannot read properties of undefined (reading 'includes')`, linha 568) |
| `tests/m7-tier2-boundaries.test.mjs` | **FAIL pré-existente** (crash, harness fail) |
| `tests/security.test.mjs` | **FAIL pré-existente** |
| `tests/master-regression.test.mjs` | **FAIL pré-existente** |
| `lint` (`next lint`) | **BLOQUEADO** — sem `node_modules`, sem rede p/ instalar neste ciclo |
| `typecheck` (`tsc --noEmit`) | **BLOQUEADO** — idem |
| `build` (`next build`) | **BLOQUEADO** — idem |

Conclusão: a alegação `TEST_READY.md` ("100% PASS, 27 suítes, 0 falhas, tsc limpo") **não reproduz** neste ambiente. Hipóteses: (a) suítes foram validadas em Node/deps diferentes; (b) regressão real posterior (ex. dicionário WMO, copy marketing); (c) harnesses frágeis a `undefined`. O M1 deve tratar como baseline real o acima, não o documento.

**Depois da limpeza:** `modules`, `m2`, `m7-tier3` re-executados → continuam PASS. Nenhuma regressão introduzida.

---

## 8. Cleanup Performed

| O quê | Como | Validação |
|---|---|---|
| `temp_fetch.ps1` (202 B) | `Remove-Item -LiteralPath` — 0 refs, script debug OpenRouter | `Get-ChildItem temp_fetch*` vazio; 3 suítes PASS re-verificadas |
| `temp_fetch2.ps1` (837 B) | idem | idem |
| `tsconfig.tsbuildinfo` (197 KB) | artefato `tsc --incremental`, regenerável | idem; some automaticamente no próximo `tsc` |

Nada mais foi deletado. Nenhum import/config/rota/teste/migration foi alterado. Sem `git` disponível, diff não registrado — listar por `Get-ChildItem` acima.

---

## 9. Risks

1. **Baseline de testes diverge do certificado** — M1 que assumir "0 falhas" vai mascarar regressões. Usar §7 como verdade.
2. **Sem `node_modules`, sem typecheck/build neste ciclo** — limpeza foi conservadora por isso; M1 deve instalar deps (rede + ExecutionPolicy) e rodar gates completos antes de migrar banco.
3. **11 migrations vs docs (6/7/18)** — nova migration sem inventário real tabela-a-tabela pode colidir com fixes `202609*` e `farm_areas`.
4. **Webhook fail-open + CSP permissiva** — hardening obrigatório antes de qualquer ingestão que toque billing/dados (já previsto como Fase 1 do M1).
5. **Dual-stack Gen 2 carrega dívida XSS/localStorage** — ingestão unificada não deve herdar sinks `innerHTML` nem chaves `olho_*`.
6. **Scaffold `supabase-test` + `utils/supabase` duplicado** — risco de dois clientes Supabase divergirem (env vars diferentes).
7. **Sem git no PATH** — sem branch/status/diff; risco de sobrescrever trabalho local. Não foi executado nenhum comando destrutivo.

---

## 10. Recommendations (próximo milestone = Unified Ingestion Core)

1. Instalar deps (`npm.cmd install`), destravar ExecutionPolicy ou usar `.cmd`, rodar `tsc --noEmit`, `next lint`, `next build`, e a matriz completa `node --test tests/*.mjs` registrando pass/fail por arquivo.
2. Fazer Fase 0 do M1 a partir do SQL real: inventário tabela (cols/PK/FK/RLS/policies/triggers/indexes/uso no código) para as 11 migrations; decidir `import_jobs` vs `legacy_import_batches` com evidência.
3. Hardening primeiro (ord M1): webhook fail-closed, subscriptions RLS, CSP (mapear quem exige `unsafe-inline/eval` antes de remover; tirar OpenAI/MP do `connect-src` browser).
4. Decidir destino de `app/supabase-test` + `utils/supabase` (remover scaffold ou promover a único cliente server).
5. Adicionar `*.tsbuildinfo` ao `.gitignore`.
6. Tratar falhas F1/WMO/tier2/security/master como bugs triados (copy? dicionário? harness?) — não ajustar teste só para passar.
7. Manter pontes `lib/**/*.js` até que testes migrem para TS; manter `src/` + `index.html` até paridade total e desligamento formal Gen 2.

---

## HANDOFF — MILESTONE 0

1. **O que mudou:** nada em código-fonte; só remoção de 3 artefatos (2 scripts debug + 1 buildinfo).
2. **O que foi removido:** `temp_fetch.ps1`, `temp_fetch2.ps1`, `tsconfig.tsbuildinfo` (detalhes §8).
3. **Testes executados:** `modules` PASS, `m2` PASS, `m7-tier3` PASS (antes e depois); `m7-tier1`, `m7-tier2`, `security`, `master-regression` FAIL pré-existente (detalhes §7).
4. **Problemas pré-existentes:** divergência TEST_READY vs real; sem node_modules/typecheck/build; 11 migrations vs docs; webhook fail-open; CSP permissiva; scaffold supabase-test; sem git no PATH.
5. **Riscos abertos:** §9 (7 itens).
6. **Recomendações M1:** §10 (7 itens).
7. **Verificação adversarial independente:** grep zero-refs antes de cada delete + re-execução de 3 suítes PASS após delete + nenhuma alteração em migrations/testes/pontes. Falhas restantes são pré-existentes, não introduzidas.

**READY FOR MILESTONE 1 (com ressalvas registradas acima — hardening e baseline completo são o primeiro ato do M1).**
