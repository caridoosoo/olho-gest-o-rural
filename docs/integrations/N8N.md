# n8n ↔ OLHO — Automated Intake Contract

## Arquitetura

```text
Gmail / IMAP → n8n → POST /api/ingestion/n8n → Ingestion Core → import_jobs
```

O n8n é transporte burro e fiel: filtra, codifica e entrega. Toda decisão
(tenant, validação, dedup) acontece no OLHO.

## Autenticação

- `Authorization: Bearer <endpoint-token>` — token opaco por fazenda/canal,
  criado via `POST /api/ingestion/endpoints` (`action: create`, manager).
  Plaintext exibido UMA vez; armazenado só SHA-256 (`token_hash`) + prefixo.
- `X-Sent-At`: epoch seconds, janela ±10 min (anti-replay).
- Falhas: 401 (`MISSING/INVALID/UNKNOWN/DISABLED/EXPIRED`), 429 após 10 falhas/min/IP.
- Rotação: `action: rotate` (novo plaintext único). Revogação: `action: revoke`.
- Expiração: `expires_at` opcional → 401 `TOKEN_EXPIRED`.

## Endpoint

`POST {OLHO_BASE_URL}/api/ingestion/n8n`

Payload:

```json
{
  "farmId": "<uuid — precisa ser o farm do token>",
  "filename": "nota_123.xml",
  "contentType": "text/xml",
  "dataBase64": "<anexo em base64>",
  "executionId": "n8n-exec-123",
  "sourceIdentifier": "<opcional, estável>",
  "email": {
    "sender": "produtor@fazenda.com",
    "recipient": "<inbound da fazenda>",
    "subject": "NF-e",
    "sentAt": "2026-09-10T10:00:00-03:00",
    "messageId": "<gmail-msg-id>",
    "attachmentId": "att-1",
    "attachmentCount": 3
  }
}
```

`organization_id` nunca é aceito. `farmId ≠ farm do token` → 403 `TENANT_MISMATCH`.

## Respostas

| HTTP | Significado | Retry? |
|---|---|---|
| 201 `completed` | importado (`jobId`, `counters`) | não |
| 200 `review_required` | precisa revisão (`reviewQuestions`) | não |
| 200 `duplicate` | já processado (`jobId`) | não |
| 422 `failed` | permanente (`errors`, `retryable:false`) | não |
| 400 validação | permanente | não (exceto `STALE_TIMESTAMP`: sim, com novo timestamp) |
| 401/403 | auth/tenant | não |
| 429 | rate limit (`retryAfterSec`) | sim (após espera) |
| 500 `DB_TRANSIENT` | transitório | sim |

## Retry (workflow)

Somente `retryable:true` ou 408/429/5xx, máx 3 tentativas com backoff. Todo retry
reusa o mesmo `sourceIdentifier`/anexo → colapsa em `duplicate`, nunca duplica.
`STALE_TIMESTAMP` regenera o header (cada tentativa tem timestamp fresco).

## Idempotência

Duas camadas: UNIQUE `(org, farm, source, checksum)` + UNIQUE `(farm,
source_identifier)` p/ email/n8n (mensagem+anexo). Workflow em loop: 1 request
por anexo, máx 20 por e-mail.

## Rate limits

60 req/min por endpoint · 10 falhas auth/min por IP · 300/min global/instância.
Payload máx 10 MB. Células Excel ≤ 300k (anti-zip-bomb).

## Troubleshooting

| Sintoma | Causa provável |
|---|---|
| 401 `TOKEN_EXPIRED` | rotacionar (`action: rotate`) |
| 401 `ENDPOINT_DISABLED` | recriar/re-habilitar via API |
| 403 `TENANT_MISMATCH` | `OLHO_FARM_ID` errado no workflow |
| 400 `STALE_TIMESTAMP` | relógio do n8n dessincronizado (NTP) |
| 409 nunca | duplicatas retornam 200 `duplicate` |
| `storageError` com 201 | job importado; original não persistido (transitório) |

Workflow de referência importável: `workflows/n8n/olho-email-intake.json`
(status: CONTRATO VALIDADO — sem n8n real neste ambiente).
