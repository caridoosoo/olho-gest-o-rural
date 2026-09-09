# MILESTONE 6 HANDOFF — Production Hardening + Performance + Operational Readiness

## 1. Ponto de partida

M5 terminou NOT READY (blockers ambientais). M6 não assumiu nada:
estado verificado em `2ddb525` (árvore limpa), handoffs relidos,
varredura própria de secrets no histórico (limpa — único hit era
placeholder; sem incidente).

Skills gstack: `health`/`cso`/`review` como guia de execução manual
(são read-only; nenhum ritual CLI executado porque este ambiente não
tem runtime gstack interativo nem browser — `/qa`, `/design-review` e
`/browse` não executáveis aqui; registrado, não fingido).
`/investigate` aplicado na causa raiz do mismatch `.env` × código.

## 2. Implementado (sem módulo grande novo)

- `.env.example` reescrito: nomes exatos do código (corrige mismatch
  `MERCADO_PAGO_*` vs `MERCADOPAGO_*`), cobre 100% das vars lidas
  (teste trava), sem valores reais.
- Billing sem vazamento: `details` removido + catch-alls genéricos
  (webhook e checkout); `returnUrl` validado (só caminho interno).
- Observabilidade: `lib/observability/{correlation,log}` + `requestId`
  fim a fim nas rotas `/api/olho/*` (header + auditoria).
- Health: `GET /api/health` (liveness) + `/api/health/ready`
  (dependências, 503 degradado, sem segredos).
- CI: `.github/workflows/ci.yml` (typecheck + testes + build).
- Regressões: `tests/m6-production.test.mjs` (8/8).
- Docs: `PRODUCTION_RUNBOOK.md`, `PRODUCTION_READINESS.md`.

## 3. Auditado sem mudança (evidência no runbook/readiness)

Secrets/history limpos; headers; rate limits por rota; abuse
(matriz no audit M5 + limites existentes); idempotência (UNIQUEs +
upsert billing); N+1 (nenhum encontrado); cache (weather 15min,
público por coordenada — sem dado privado; resto dinâmico);
storage privado com policies por job; migrations nunca editadas;
preview/prod via tokens (sem chave de modo — documentado);
n8n/email operacional (contrato + dead-letter via `retryable`);
backups (PITR a verificar plano; restore nunca testado — declarado).

## 4. Gates

`tsc` zero erros · `next build` verde · 52/52 testes executáveis ·
lint N/A (sem config, pré-existente).

## 5. Victory Auditor

"Pergunta final": primeiro problema de usuários reais amanhã =
fluxos nunca clicados (sem browser aqui) + restore nunca testado.
Nada crítico no código. Verificação direta: diff revisado,
`m6-production` 8/8, build com health novo, `.env.example` cobre
tudo, billing sem leaks.

## 7. Adendo — QA vivo em produção (pós-handoff)

Browser real (Playwright + Chrome do operador, perfil dedicado) contra
`https://olho-gest-o-rural.vercel.app` com sessão autenticada do operador:

- `/inicio` 200 logado ("Sua fazenda está em dia."), `Vale atenção` +
  `Pergunte ao Olho` presentes; pergunta real ("Quanto eu gastei este
  mês?") respondeu grounding correto de ausência ("Não encontrei
  movimentações registradas em setembro de 2026" + fontes).
- `/fazenda`, `/movimentacoes`, `/mais` 200, sem redirect.
- Mobile 390px: tab bar inferior, cards empilhados, hierarquia íntegra.
- Console: só o 404 do favicon (corrigido em `d55db86`; cobria deploy
  anterior). CSP `unsafe-eval` só em dev (sourcemaps), limpo em prod.
- `/api/health` 200 ao vivo; `/api/health/ready` 503 degradado sem
  Supabase local (comportamento correto).

Pendentes ainda: fluxos de escrita (importar documento), logout,
staging/PG/n8n vivos.

## 8. Veredito

**NOT READY — BLOCKERS REMAIN**

Restam só os ambientais herdados: browser QA, PG vivo, n8n/Gmail
vivo, restore testado, red-team dinâmico. Fundação para produção
real: pronta.
