# Email Ingestion — OLHO Fazenda

Experiência-alvo: *"Envie a nota para o e-mail da sua fazenda."*

## Fluxo

```text
Produtor → <local-único>@<INGESTION_INBOUND_DOMAIN> → Gmail → n8n → OLHO
```

## Identificação do tenant (FASE 2/6)

Nada vindo do remetente é confiável. A resolução é em duas amarras:

1. **Endereço de entrada único por fazenda/canal** (`ingestion_endpoints.inbound_email`,
   local-part de 16 hex imprevisíveis). O n8n lê de uma mailbox filtrada por
   destinatário e anexa o `recipient` ao payload (auditoria).
2. **Token do endpoint** (`Authorization: Bearer`) — a linha do endpoint informa
   `organization_id` + `farm_id`. O `farmId` do payload precisa ser idêntico
   (403 `TENANT_MISMATCH` caso contrário).

Fazenda A com token válido **não consegue** importar para a Fazenda B: o tenant
vem do token, e o farm do payload é confrontado com ele.

## Metadados capturados (sanitizados, sem corpo)

`sender, recipient, subject, sent_at, message_id, attachment_id,
attachment_count` → `import_jobs.source_metadata`. Corpo do e-mail nunca é
aceito nem armazenado. Comprimentos limitados (200), controles removidos.

## Idempotência de e-mail (FASE 7)

`source_identifier = email:<message_id>:<attachment_id>` (ou hash determinístico
se longo) + UNIQUE parcial `(farm, source_identifier)` + UNIQUE de checksum.
Distingue "mesmo anexo reenviado" (duplicate) de "novo arquivo legítimo".
Multi-attachment: 1 job por anexo, correlacionados pelo `message_id`.

## Gmail — preparação (FASE 12, sem implementação aqui)

- **Auth:** OAuth2 do produtor (n8n Gmail Trigger); nunca senha, nunca OAuth próprio.
- **Leitura:** polling `label:olho-intake has:attachment` a cada 1 min (push via
  Pub/Sub é evolução futura documentada, não necessária agora).
- **IDs:** `message.id` (estável) + `attachmentId` por anexo; download via
  `messages.attachments.get` (base64url → base64).
- **Histórico:** `historyId` para evolução a polling incremental.
- **Limitações:** máx 20 anexos/e-mail; 10 MB/arquivo; só xml/xlsx/csv; restante ignorado.

## Storage e retenção

Originais no bucket privado `ingestion-originals`, path
`org/{org}/farm/{farm}/{job}/{file}`, sem URL pública. Metadados de e-mail
permanecem no job (auditoria); corpos nunca retidos. Limpeza de temporários e
política de retenção longa: decisão pendente p/ M3 com o dono do produto.

## Exemplo de auditoria (FASE 14)

```text
10/09/2026 10:02 · Origem: email · De: produtor@fazenda.com · Para: a1b2…@in.olho
Arquivo: nota_123.xml · Fazenda: Fazenda X · Status: completed · Registros: 1
Duplicado: não · Job: <uuid> (correlaciona n8n execution + Gmail message-id)
```
