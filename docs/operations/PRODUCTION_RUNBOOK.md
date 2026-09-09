# OLHO — Production Runbook

## 1. Deploy

Pipeline: `GitHub main` → Vercel (auto-deploy) → produção. Gates no
CI (`.github/workflows/ci.yml`): typecheck, testes M1–M6, build. Nunca
dar push direto com gates vermelhos; nunca desabilitar gates para
"acelerar".

Rollback: revert do commit no GitHub (`git revert`) → Vercel
redeploya automaticamente. Ou redeploy de build anterior no dashboard
Vercel → Deployments → Promote.

## 2. Variáveis por ambiente

Fonte: `.env.example` (nomes exatos, sem valores). Separação:

- **development**: `.env.local` (nunca commitado), Supabase de dev,
  Mercado Pago com credenciais de TESTE.
- **preview**: envs de staging no Vercel (projeto preview), MP teste.
- **production**: só no Vercel → Settings → Environment Variables
  (Production). MP com credenciais de PRODUÇÃO. `AUTONOMA_*` ausentes
  (a rota responde 403 em produção por construção).

Trocar credencial MP teste↔produção exige trocar o access token no
ambiente correspondente — o código não tem chave de modo; o token
define o ambiente.

## 3. Secrets

Leitura: só `process.env`, só server-side. Se vazar secret:

1. Revogar no provedor (Supabase, MP, OpenAI) IMEDIATAMENTE.
2. Girar e atualizar no Vercel.
3. Redeploy.
4. Registrar em `docs/operations/` o que vazou, onde, quando, rotação feita.
5. Nunca só "apagar o texto e fingir que nada aconteceu".

## 4. Migrations / Supabase

Migrations em `supabase/migrations/`, ordem por prefixo de data.
Nunca editar migration aplicada; correção = migration nova.
Aplicar em staging antes de produção. Backup: PITR do Supabase
(verificar plano/limite no dashboard; documentar retenção efetiva).
Restore: seguir procedimento do dashboard Supabase → Database →
Backups; validar RLS pós-restore com as suítes M1/M2.

Service role: só em `lib/supabase/server.ts` (admin client) e rotas
webhook/billing. Nunca no browser (grep de verificação:
`SERVICE_ROLE` fora de `lib/supabase` e rotas server-side = incidente).

## 5. n8n / Email

Contrato em `docs/integrations/N8N.md`. Falhas permanentes (4xx de
validação, 401/403) NÃO retentam; transitórias (429/5xx) até 3x com
backoff — depois, investigar via `import_jobs` (job preservado,
`retryable:false` = olhar humano). Rotação de token: `POST
/api/ingestion/endpoints` (rotate) → atualizar credencial no workflow
n8n → revogar antiga. Se a API do OLHO cair: o workflow acumula retry
e para após 3 tentativas; nada se perde no Gmail (polling relê).

## 6. Mercado Pago

Webhook exige `MERCADOPAGO_WEBHOOK_SECRET` (sem ele: 500 fail-closed).
Assinatura HMAC + replay guard. Estado converge por upsert em
`organization_id` — replays são idempotentes. Divergência
assinatura×tela: fonte é o `preapproval` buscado na API do MP, não o
payload. Status desconhecido mapeia para active/premium (risco
conhecido, revisão pendente com o dono do produto).

## 7. OpenAI

Server-side, timeout 12s, 700 tokens, 20 req/min por usuário+fazenda.
Fora do ar: tudo funciona no determinístico; "Pergunte ao Olho"
responde fallback humano. Pico de custo: checar volume em
`intelligence` logs (`provider: openai`).

## 8. Observabilidade

Logs JSON: `{ts, requestId, tenantId?, farmId?, operation, status}`.
Rastrear incidente: pegar `x-request-id` da resposta → grep nos logs
Vercel/Supabase. Health: `GET /api/health` (liveness),
`GET /api/health/ready` (dependências; 503 = degradado).

## 9. Troubleshooting

| Sintoma | Onde olhar |
|---|---|
| Login não entra | Supabase Auth logs; `NEXT_PUBLIC_*` no Vercel |
| Upload falha | `import_jobs.status=failed`; erros sanitizados na resposta |
| n8n 401 | token expirado/revogado → rotate |
| n8n 403 | `farmId` ≠ farm do token |
| Webhook 500 | secret ausente; ver logs `[MercadoPago Webhook]` |
| Pergunte ao Olho genérico | `OPENAI_API_KEY` ausente (fallback é o esperado) |
| Build Vercel vermelho | rodar `npm run build` local; ver §10 do runbook M4 (mirrors CJS) |

## 10. Incidentes

- Secret vazado, tenant leak, webhook abuse, outage DB, ingestão
  parada, n8n parado, OpenAI fora, billing inconsistente, import
  corrompido: conter (revogar/isolar) → diagnosticar via requestId →
  corrigir → regressão em `tests/m6-production.test.mjs` → deploy →
  registrar em `docs/operations/incidents/`.
