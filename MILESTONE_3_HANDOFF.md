# MILESTONE 3 HANDOFF — Product UX Foundation + Simplified Navigation

## 1. Anteriores validados
M1/M2 funcionais (12/12 suítes verdes + tsc + build antes de começar). Backend
intacto ao final (ver §regressão).

## 2. Navegação e shell
4 áreas (`lib/product/nav.ts`): Início/Fazenda/Movimentações/Mais. `ProductShell`:
tab bar mobile 60px + safe-area, abas desktop, skip link, `aria-current`, foco
visível. Pós-login → `/inicio`; middleware protege as 4 rotas. Sem aba de IA.

## 3. Telas e dados reais
OverviewService + 3 actions; Início (situação, automação, documentos,
financeiro do mês, atenção, recentes), Fazenda (resumo + recursos + gestão),
Movimentações (CTA, pendências, documentos, valores), Mais (conta, gestão,
assinatura, automação, sair). Zero mocks; vazio é vazio.

## 4. Linguagem e automação
`labels.ts` fonte única (status/origens/saudação/situação/variante). Backend→UI:
Registrado/Já registrado/Precisa de revisão/Não conseguimos registrar. Banner
de automação sem mencionar n8n. Sem UUID/SQL/stack.

## 5. Homepage/auth
`HowItWorks` (envie→organizamos→decida) + link no nav; auth preservado com
posicionamento do produto.

## 6. Testes e gates
5 suítes novas verdes (linguagem, navegação, contratos, estados, adversarial 6
challengers). Full: 23 PASS / 20 FAIL pré-existentes (1 nome confunde:
`m3-empirical-billing` é harness antigo, falha no assert da migration 0007,
nunca tocado). `tsc` 0 erros. `next build` verde (4 rotas novas).

## 7. Mapa UI
KEEP dashboard/auth/APIs/marketing · REUSE primitives+services · REFACTOR auth
visual · REPLACE landing→/inicio · DEPRECATE suave dashboard via Mais.

## 8. Riscos/próximo
Validar com produtores reais; fila de revisão humana (M4); retenção de
originais; staging DB segue pendente desde M1 (ambiental).

NOT READY — BLOCKERS REMAIN
