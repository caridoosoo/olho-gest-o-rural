# MILESTONE 7 HANDOFF — Public Experience + Landing + Onboarding

## 1. Precondição (honesta)

M5/M6 fecharam NOT READY por blockers ambientais. Nenhum deles trava
este milestone (landing/onboarding não pedem PG/n8n vivos; browser
vivo existe desde o adendo M6). Prosseguido com ressalva registrada.

Skills: `health`/`cso`/`review` como guia manual (read-only);
browser vivo via Playwright+Chrome (QA real, não skill). `/qa` e
`/design-review` formais não executáveis como ritual CLI — o QA
equivalente foi executado à mão com evidência abaixo.

## 2. Auditoria retroativa (UX_FOUNDATION vs atual)

Landing madura e conforme: sem jargão (varrido), sem números falsos
(aviso explícito), sem depoimentos inventados (placeholder declarado),
inteligência sem "IA mágica", CTAs reais, preço idêntico ao código.
Nada refeito — preservado por decisão.

## 3. Implementado

- SEO: OG/Twitter/canonical/`metadataBase` pt-BR, `sitemap.ts` (só
  `/`), `robots.txt` (landing livre, app/API bloqueados).
- Correção real encontrada no QA: `X-Robots-Tag: noindex` global
  anulava o SEO — escopado para área privada em `next.config.ts`.
- Onboarding verificado (código + browser): 1 passo, tenant
  server-side, vazios humanos, primeiro documento com linguagem
  humana, billing fora do fluxo.

## 4. QA vivo (produção, desktop + mobile)

`/` 200 (h1 correto, 3 CTAs), `/cadastro` + `/login` 200 diretos,
submit vazio bloqueado (7 inválidos, permanece), zero erros de
console/pageerror, zero requests falhados além do favicon já
corrigido. Mobile 390: menu, fluxos, FAQ íntegros. Conta real NÃO
criada (sem dado de teste em produção) — validação cobre até o
submit; criação de conta segue pendente de ambiente de teste.

## 5. Gates

`tsc` + `build` + 59/59 testes (52 anteriores + 7 M7) — ver §6.
Docs: PUBLIC_EXPERIENCE.md, ONBOARDING.md.

## 6. Veredito

**NOT READY — BLOCKERS REMAIN**

Só o que falta é ambiente de teste com backend (criar conta e
importar documento de verdade sem sujar produção) + pendências
ambientais herdadas (PG/n8n vivos, restore). Landing, SEO, auth e
onboarding: prontos e evidenciados.
