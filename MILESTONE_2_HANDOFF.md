# MILESTONE 2 HANDOFF — Automated Document Intake + n8n + Email

## 1. Estado do Milestone 1 (auditoria FASE 1, sem assumir READY)

| Componente | Status | Evidência | Blocker? |
|---|---|---|---|
| Ingestion Core (parsers/normalize/map/dedup) | FUNCIONA | 4 suítes M1 verdes + E2E xlsx ao vivo | não |
| Upload manual + webhook fail-closed + CSP | FUNCIONA | testes + build M1 | não |
| `import_jobs`, UNIQUE idempotência, bucket | FUNCIONA (contrato) | migrations + testes | sem PG vivo (ambiental) |
| Rota n8n M1 (segredo global) | SUBSTITUÍDA | FASE 4 exigiu modelo por endpoint | não (evolução documentada) |
| Typecheck/build | VERDES | `tsc` 0 erros, `next build` ok | não |

M1 apto como fundação. Blocker ambiental herdado (sem PG vivo p/ validação live)
afeta M2 igualmente e está registrado, não escondido.

## 2. Modelo de e-mail/tenant (FASE 2/6)

`ingestion_endpoints`: 1 endpoint por (org, farm, canal), endereço de entrada
imprevisível (`inbound_local_part` 16 hex) + token opaco. Tenant sempre da linha
do endpoint; `farmId` do payload confrontado (403 hopping). RLS `tenant.manage`.

## 3. Intake automático (FASE 3/8)

`runAutomatedIntake()`: insert `received` → `processIngestion()` → update final.
UNIQUE decide corridas. Síncrono por decisão (docs ≤10 MB, parse em ms).

## 4. Auth n8n (FASE 4)

Bearer opaco `ing_`+40hex; prefixo indexado + SHA-256 + `timingSafeEqual`;
revogação (`enabled`), rotação, expiração; 401 distintos; sem segredo em
frontend/logs; sem cripto própria.

## 5. Workflow (FASE 5) e Gmail (FASE 12)

`workflows/n8n/olho-email-intake.json` (Gmail poll → filtro 1–20 anexos →
extração xml/xlsx/csv → POST → roteamento duplicate/review/retry, 3x backoff).
Gmail: OAuth2, polling `label:olho-intake`, message/attachment IDs, sem senhas.
Status: CONTRATO VALIDADO (sem n8n/Gmail reais aqui).

## 6. Idempotência (FASE 7) e retry (FASE 9)

Checksum + `(farm, source_identifier)` (`email:<mid>:<aid>`, hash se longo);
re-code do mesmo anexo ainda é duplicate; fazendas distintas liberadas.
`classifyRetry()` + `retryable` nas respostas; workflow retrya só transitório.

## 7. Segurança (FASE 10) e storage (FASE 11)

Rate limits 60/10/300 documentados; `X-Sent-At` ±10 min; teto 300k células
(anti-zip-bomb); traversal/MIME/XXE; flood/brute-force. Originais best-effort no
bucket privado, path com jobId; falha = transitória sem perder o job.

## 8. Config/auditoria/API mínima (FASE 13–15)

`POST/GET /api/ingestion/endpoints` (create/rotate/revoke/status + últimos jobs,
managers, sem hashes). Sem UI visual por regra. Auditoria: `source_metadata`
sanitizado (sem corpo) + `jobId` correlacionável.

## 9. Testes (FASE 16–17)

Novas (5, verdes): `m2-n8n-auth` (14 vetores), `m2-email-intake`,
`m2-reliability`, `m2-integration` (EMAIL→AUDIT fiel, ledger com mesmas UNIQUEs),
`m2-adversarial` (7 challengers). Ajuste cirúrgico em 1 bloco do teste M1
(contrato de auth evoluído; módulo legado preservado e ainda testado).
TESTADO REALMENTE: pipeline puro + E2E xlsx. CONTRATO VALIDADO: HTTP/n8n/SQL.

## 10. Gates e Victory

`tsc` 0 erros · `next build` verde (3 rotas ingestion) · full suite sem regressões
(verdes continuam verdes) · adversarial verde · Victory: sem UI tocada, pontes
intactas, históricas intactas, sem secrets, RLS só adicionado.

## 11. Riscos / próximo

Aplicar migrations 15–17 em staging + validar RLS/endpoints ao vivo; decidir
retenção longa de originais; push Gmail (Pub/Sub) futuro; UI admin sobre a API.

NOT READY — BLOCKERS REMAIN
