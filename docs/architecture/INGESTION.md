# OLHO — Unified Data Ingestion Core (Milestone 1)

Backend/data/integração. Nenhuma alteração visual neste milestone.

## 1. Arquitetura

```text
                    INGESTION CORE
                          │
        ┌─────────────────┼──────────────────┐
        │                 │                  │
       XML              Excel              CSV
        │                 │                  │
        └─────────────────┼──────────────────┘
                          │
                       Normalize
                          ↓
                       Validate
                          ↓
                      Deduplicate
                          ↓
                    Classify / Map
                          ↓
                      Persist (import_jobs)
                          ↓
                         Audit
```

Camadas (`lib/ingestion/`):

| Camada | Arquivo | Responsabilidade |
|---|---|---|
| Contrato | `types/ingestion.types.ts` | `IngestionSource`, `IngestionStatus`, envelope, contadores, registros normalizados, mapping, review |
| Hash | `checksum.ts` (+ `.js` mirror p/ testes) | SHA-256 canônico + chave de idempotência |
| CSV | `csv.ts` | BOM, encoding utf8/latin1, detecção `; , \t \|`, aspas, multilinha, limites |
| Excel | `excel.ts` | `.xlsx` via `xlsx` (dynamic import); `.xls` recusado; header deslocado; multi-abas |
| XML | `xml-adapter.ts` | Mesmo contrato do `parseNFeXML` no servidor, com bloqueio XXE |
| Mapping | `mapping.ts` | Aliases pt-BR controlados + confiança + `review_required` |
| Normalize | `normalize.ts` | Envelope, pt-BR número/data, anti-fraude MIME, normalização tabular |
| Dedup | `deduplication.ts` | Política org+farm+source+checksum |
| Tenancy | `tenant.ts` | Resolução server-side (membership ativa) |
| Jobs | `jobs.ts` | Ledger `import_jobs` via RLS (UNIQUE como autoridade final) |
| Serviço | `service.ts` | Orquestra `processIngestion()` — único ponto de negócio |
| n8n auth | `n8n-auth.ts` | Bearer compartilhado, fail-closed, tempo constante |

Separação respeitada: parsers não conhecem banco; serviço não conhece transporte;
rotas não contêm regra de negócio. Módulos server-side usam `import 'server-only'`.

## 2. Contratos

```ts
type IngestionSource = 'manual_xml' | 'manual_excel' | 'manual_csv' | 'email' | 'n8n';
type IngestionStatus = 'received' | 'processing' | 'completed'
  | 'review_required' | 'failed' | 'duplicate';
```

Toda importação carrega: `organization_id`, `farm_id`, `source`,
`source_identifier`, filename, content-type, `checksum` SHA-256, `received_at`,
`processed_at`, `status`, `records_detected/imported/rejected`, erros sanitizados,
mapping e review questions. Ver `types/ingestion.types.ts`.

## 3. Lifecycle e estados

`received → processing → completed | review_required | failed`, mais `duplicate`
(atalho idempotente, sem reprocessar). Status persistido em `import_jobs.status`.

## 4. Fontes

- **XML (`manual_xml`):** browser usa o `parseNFeXML` existente (inalterado);
  servidor usa `parseNFeXmlServerSide` (mesmo contrato, bloqueio
  `<!DOCTYPE/!ENTITY/SYSTEM/PUBLIC/XInclude`). Limite 10 MB, máx 1000 itens.
- **Excel (`manual_excel`):** `.xlsx` apenas. Valida assinatura ZIP, nº de abas
  (≤10), linhas (≤5000), colunas (≤60). Macros nunca executadas (lib lê só
  valores). `.xls` recusado com `XLS_NOT_SUPPORTED` e justificativa.
- **CSV (`manual_csv`):** UTF-8 (BOM removido) com fallback latin1; delimitadores
  `; , TAB |` por estabilidade; aspas RFC-4180; limites 5 MB / 5000 linhas / 60 cols.
- **E-mail/n8n (`email`, `n8n`):** somente via `POST /api/ingestion/n8n`
  (nenhuma integração Gmail/Outlook neste milestone).

## 5. Deduplicação e idempotência

Chave: `organization_id + farm_id + source + checksum`.
`UNIQUE (organization_id, farm_id, source, checksum)` em `import_jobs` é a
autoridade final (vence 1 sob concorrência; o outro recebe `duplicate` via 23505).

- Mesmo arquivo 2x → `duplicate`.
- Mesmo conteúdo, filename diferente → `duplicate` (filename fora da chave).
- Mesmo arquivo em fazendas diferentes → permitido (escopo distinto).
- Retry/reprocessamento → `duplicate` com `duplicateOfJobId` (persistido em
  `import_jobs.duplicate_of_job_id` quando o fluxo registra a duplicata).
- Mesma NF-e por fontes diferentes (ex. XML e depois CSV): o checksum é
  por-fonte, então a segunda camada é o domínio — `UNIQUE (farm_id, entry_type,
  document_number)` em `financial_entries` (migration `202603210002`) impede
  lançamento duplicado na persistência financeira.

## 6. Tenancy

- Manual: `resolveIngestionTenant()` — sessão Supabase → fazenda → organização
  derivada da fazenda → membership ativa. `organization_id` do cliente ignorado.
- n8n: sem sessão; canal autenticado por Bearer → fazenda informa a organização.
  `organization_id` do payload nunca aceito.

## 7. Segurança

- SEC-01: trigger `reject_subscription_lifecycle_direct_write` (migration
  `202609090001`) — `authenticated` não altera ciclo de vida; só service_role.
- SEC-03: webhook fail-closed — sem `MERCADOPAGO_WEBHOOK_SECRET` → HTTP 500,
  sem tocar no banco; secret nunca logado.
- SEC-02/04: `unsafe-eval` removido; `api.openai.com`/`api.mercadopago.com`
  removidos do `connect-src` (server-side only). `unsafe-inline` mantido e
  documentado (hidratação Next + Tailwind; nonce é trabalho futuro).
- Ingestão: path traversal rejeitado, MIME farejado (não confia no cliente),
  XXE bloqueado, 10 MB máx, fórmulas tratadas como dado (CWE-1236 no export),
  erros sanitizados (sem stack/secrets), bucket `ingestion-originals` privado.

## 8. Retry

Operações são determinísticas pelo checksum: reenviar é seguro (retorna
`duplicate`). n8n deve usar `source_identifier` estável (ex. `n8n:<exec-id>` ou
`email:<message-id>`) para correlacionar retries. Sem fila neste milestone
(processamento síncrono observável; ver §10).

## 9. Exemplos

Upload manual:

```bash
curl -X POST https://app/api/ingestion/upload \
  -H "Cookie: <sessao>" \
  -F "file=@nota.xlsx" -F "farmId=<uuid>"
# 201 {"status":"completed","jobId":"...","counters":{...}}
# 200 {"status":"review_required","reviewQuestions":[...]}
# 200 {"status":"duplicate","duplicate":true}
# 422 {"status":"failed","errors":[...]}
```

n8n (e-mail → endpoint):

```bash
curl -X POST https://app/api/ingestion/n8n \
  -H "Authorization: Bearer $INGESTION_N8N_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"farmId":"<uuid>","filename":"nf.xml","emailMessageId":"<id>",
       "dataBase64":"<base64>"}'
```

Fluxo n8n futuro: `Gmail/Outlook/IMAP → n8n (anexo→base64+sha256) →
POST /api/ingestion/n8n → Unified Ingestion`. Backend não depende de Gmail/Outlook.

## 10. Performance e storage

Síncrono até 10 MB (observável, sem fila). Fila adiada conscientemente para
quando houver volume que justifique. Originais: bucket privado
`ingestion-originals`, path `org/{org}/farm/{farm}/{jobId}/{filename}`,
policies RLS por `import_jobs`; download só autenticado; limpeza de temporários
via expiração a definir no M2.

## 11. Decisão `import_jobs` × `legacy_import_batches`

`legacy_import_batches` (migration `202603210006`) é o ledger dos imports
Gen 2 via localStorage: chave `(farm_id, user_id, source_key_hash)`, sem
organização, sem enum de fonte, sem lifecycle, sem contadores/revisão.
**Preservado por compatibilidade, não reutilizado.** O `import_jobs` é o ledger
canônico server-side (org+farm+source+checksum, status, contadores, mapping,
review, RLS `finance.*`).

## 12. Observabilidade

## 13. Milestone 2 — intake automático (adendo)

- **Endpoints por fazenda** (`202609100001`, `ingestion_endpoints`): endereço de
  entrada imprevisível + token opaco (hash+prefixo), `enabled`, `expires_at`,
  estatísticas (`last_used_at/last_status/failure_count`), RLS `tenant.manage`.
- **Canal n8n** (`app/api/ingestion/n8n`): Bearer por endpoint + `X-Sent-At`
  ±10 min, rate limits (60/min endpoint, 10 falhas/min IP, 300/min global),
  tenant do token confrontado com `farmId` (403 hopping), lifecycle
  `received→final` via `runAutomatedIntake()`, respostas com `retryable`.
- **E-mail** (`202609100002`): `source_metadata` sanitizado (sem corpo) +
  UNIQUE `(farm, source_identifier)` p/ email/n8n (manual preserva só checksum).
- **Retry:** `classifyRetry()` (transitório: timeout/429/5xx/storage/DB/stale-ts;
  resto permanente); workflow retrya só transitório, máx 3x.
- **Async:** decisão SÍNCRONO (docs ≤10 MB, parse em ms); lifecycle visível já
  prepara fila futura sem infra distribuída.
- **Storage:** originais do intake automático persistidos best-effort no bucket
  privado; falha = transitória, job preservado.
- **Admin mínima (sem UI):** `app/api/ingestion/endpoints` (GET status + últimos
  jobs; POST create/rotate/revoke, managers) — base para a UX futura.
- **Gmail:** somente OAuth via n8n (docs/integrations/); sem senhas, sem OAuth próprio.

Cada job responde: o quê (checksum+filename), quando (received/processed_at),
de onde (source+source_identifier), para qual fazenda (org+farm), quem iniciou
(`initiated_by`), o quê foi encontrado/importado/rejeitado (contadores),
por quê (erros sanitizados + review questions), e se já existia
(`duplicateOfJobId`).
