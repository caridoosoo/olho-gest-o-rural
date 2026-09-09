# OLHO — Production Readiness

## Gates (reproduzível localmente)

`npm run type-check` zero erros · `npm run build` verde ·
`node --test tests/m1..m6` 52/52 executáveis verdes · CI em
`.github/workflows/ci.yml` repete os três no push/PR.

## Segurança operacional

Secrets só via env server-side; nenhum no Git (scan de histórico
limpo, incident-free); erros sanitizados nas rotas públicas/billing;
CSP+HSTS+frame/cookies hardening em `next.config.ts`; rate limits:
ingestão (60/10/300), n8n auth, Copilot/Olho 20/min; RLS com 96
anchors e zero `USING(true)`; service role só server-side.

## Resiliência

Idempotência por checksum+UNIQUE e upsert de billing; retry só
transitório, máx 3x, sem loop infinito; OpenAI com fallback
determinístico; health liveness+readiness; correlation ID fim a fim
nas rotas de inteligência; runbook + incidentes documentados.

## Custos (variáveis por uso — sem preço inventado)

Fixo: Vercel (plano), Supabase (plano + PITR conforme retenção),
domínio. Variável: OpenAI (tokens; teto 700/chamada, só intent
geral), Mercado Pago (taxa por transação), Supabase storage/egress
(originais de ingestão ≤10MB), n8n (execuções; 1 request/anexo).
Alavancas: reduzir chamadas LLM (já determinístico-primeiro),
retenção de originais, polling Gmail 1min.

## Lacunas declaradas (não bloqueiam fundação, bloqueiam "confiável")

Browser QA nunca executado; PG/n8n/LLM sem validação viva; restore
nunca testado; lint sem config; `unsafe-inline` no CSP.
