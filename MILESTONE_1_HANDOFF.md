# MILESTONE 1 HANDOFF — Backend Hardening + Unified Data Ingestion Core

## 1. Executive Summary

Hardening aplicado antes do pipeline (SEC-01/SEC-03/CSP), modelo real reconciliado
(11 migrations → 21 tabelas, divergência "18 tabelas" resolvida), núcleo único de
ingestão criado (XML preservado + CSV + Excel + contrato n8n), idempotência por
checksum+escopo, ledger `import_jobs`, 2 endpoints protegidos, 4 novas suítes
verdes, zero regressões, zero alterações visuais. Bloqueadores restantes são
ambientais (deps não instaladas, sem PG ao vivo) — ver §14.

## 2. Estado antes (baseline observado, não o certificado)

- `modules`, `m2-empirical-auth`, `m7-tier3-cross-feature`: PASS.
- `m7-tier1`, `m7-tier2`, `security`, `master-regression`: FAIL pré-existente
  (ex. crash WMO linha 568; 3 falhas F1) — idêntico antes/depois.
- `tsc --noEmit` / `next lint` / `next build`: BLOQUEADOS (sem `node_modules`).
- Webhook fail-open sem secret; CSP com `unsafe-eval` + OpenAI/MP no browser;
  `subscriptions_update_manager` permitia lifecycle direto; sem ingestão Excel/CSV/n8n.

## 3. Estado depois

- Hardening em código + 2 migrations aditivas; nenhum histórico editado.
- `lib/ingestion/*` (12 módulos TS + mirrors `.js` p/ harness), `types/ingestion.types.ts`,
  `app/api/ingestion/upload` + `app/api/ingestion/n8n`, `docs/architecture/INGESTION.md`.
- 4 suítes novas PASS (`m1-ingestion-core`, `m1-webhook-hardening`,
  `m1-security-headers`, `m1-adversarial-ingestion`).

## 4. Alterações de segurança

- **SEC-01** (`202609090001`): trigger `reject_subscription_lifecycle_direct_write`
  rejeita `plan/status/trial_*/mp_*/period_*` quando `auth.uid()` presente;
  service_role (webhook) passa. Leitura legítima preservada.
- **SEC-03** (`app/api/billing/webhook/route.ts`): fail-closed — sem secret → 500
  sanitizado, antes de qualquer DB; secret nunca logado.
- **SEC-02/04** (`next.config.ts`): `unsafe-eval` removido (zero `eval(` em app/lib);
  `api.openai.com`/`api.mercadopago.com` fora do `connect-src` (só server-side);
  `unsafe-inline` mantido com justificativa (hidratação Next/Tailwind, sem nonce).

## 5. Alterações de banco

- `202609090001_hardening_subscriptions_rls.sql` (aditiva): trigger + revoke, sem drops.
- `202609090002_import_jobs.sql` (aditiva): enums `ingestion_source/status`,
  tabela `import_jobs` (UNIQUE org+farm+source+checksum, triggers imutabilidade,
  FORCE RLS, policies `finance.*`), bucket privado `ingestion-originals` + policies.
- `types/database.types.ts`: `import_jobs` + enums sincronizados.
- `202609090003_import_jobs_duplicate_link.sql` (aditiva, Prompt 02): coluna
  `duplicate_of_job_id` p/ auditoria de duplicatas; persistida em `jobs.ts`.
- `legacy_import_batches` preservado (compat Gen 2), não reutilizado (decisão §11 do INGESTION.md).

## 6. Arquitetura de ingestion

Transporte → auth → tenant server-side → `processIngestion()` → parser →
normalize → validate → dedup → classify → `import_jobs` → audit. Parsers sem
conhecimento de banco; rotas sem regra de negócio; `server-only` nos módulos.

## 7. XML

Parser existente intacto (`parseNFeXML` browser). Adaptador server-side
(`xml-adapter.ts`) com mesmo contrato e bloqueio XXE (DOCTYPE/ENTITY/SYSTEM/
PUBLIC/XInclude). Testes: válido, inválido, truncado, XXE, multi-item,
fornecedor/valores, categorização via keywords, duplicidade (dedup).

## 8. Excel

`.xlsx` via `xlsx@^0.18.5` (adicionado ao `package.json`; `npm install` pendente —
ver §14). Assinatura ZIP, ≤10 abas, ≤5000 linhas, ≤60 cols, header deslocado,
multi-abas (maior aba vence), macros nunca executadas, fórmulas como dado.
`.xls` recusado com justificativa. Testes cobrem validações que não exigem a lib.

## 9. CSV

UTF-8/BOM + fallback latin1, `; , TAB |`, aspas/multilinha, vazia/sem-header/
sem-dados, pt-BR números/datas/moeda, caracteres especiais. Testado.

## 10. API

- `POST /api/ingestion/upload` (multipart `file+farmId`, sessão Supabase, tenant
  server-side, dedup otimista + 23505, respostas 201/200/422/duplicate).
- `POST /api/ingestion/n8n` (Bearer `INGESTION_N8N_SECRET` fail-closed 500/401,
  JSON com `dataBase64`, org derivada da fazenda, nunca do payload).
- Storage privado `ingestion-originals`, path `org/{org}/farm/{farm}/{job}/{file}`.

## 11. Preparação n8n

Contrato em `docs/architecture/INGESTION.md` §9: endpoint, Bearer, payload,
metadata, checksum, filename, content-type, source_identifier estável p/ retry,
idempotência, erros determinísticos. Sem Gmail/Outlook direto.

## 12. Testes

Novas (PASS): `m1-ingestion-core` (checksum/dedup/XML/CSV/mapping/amounts/dates/
envelope), `m1-webhook-hardening` (6 vetores HMAC + contrato fail-closed),
`m1-security-headers` (CSP), `m1-adversarial-ingestion` (12 ataques: tenant
scope, XXE, traversal, MIME fraud, oversize, fórmula, coluna desconhecida,
concorrência, Bearer, SEC-01, UNIQUE).
Regressão: 3 PASS continuam PASS; 4 FAIL pré-existentes inalterados.
Nenhum teste antigo editado/apagado; pontes `.js` preservadas (+4 mirrors novos
no padrão do repo).

## 13. Security findings

- Nenhum secret exposto (só placeholder novo `INGESTION_N8N_SECRET` no `.env.example`).
- RLS das novas tabelas documentado, **não validado em PG ao vivo** (sem CLI/credencial).
- `app/supabase-test` (scaffold debug, achado M0) mantido — remover/proteger antes de produção.
- Gen 2 `localStorage`/XSS herdado intocado (fora do escopo backend).

## 14. Riscos restantes / bloqueadores

1. ~~`npm install` não executado~~ RESOLVIDO pós-handoff: 450 pacotes + `server-only`
   instalados; `tsc --noEmit` **zero erros**; `next build` **passa** (incl.
   `/api/ingestion/upload` e `/api/ingestion/n8n`); E2E `.xlsx` ao vivo validado
   (header deslocado, aba vazia pulada, aliases pt-BR, `1.234,56→1234.56`).
   Detalhe: 3 erros TS próprios surgiram no primeiro `tsc` (generics
   `SupabaseClient` pós-2.112 × `@supabase/ssr` 0.5.2) e foram corrigidos via
   interface estrutural `lib/ingestion/db.ts` — sem `any` novo no domínio.
2. Migrations 12–13 não aplicadas em staging → RLS/import_jobs sem validação viva.
3. `unsafe-inline` ainda presente (requer infra nonce futura).
4. Sem fila assíncrona (decisão consciente; reavaliar com volume).
5. Sem `git` no PATH → diff não versionado neste ciclo.
6. Lint N/A (sem config ESLint no repo; `next lint` exigiria scaffold interativo).

## 15. Próximo milestone recomendado

`npm install` → `tsc --noEmit` + `lint` + `build` → aplicar migrations em staging →
validar RLS (positivo/negativo, SEC-01) → teste Excel fim-a-fim → teste vivo dos
2 endpoints → remover/proteger `supabase-test` → então M2 (frontend/consumo).

NOT READY — BLOCKERS REMAIN
