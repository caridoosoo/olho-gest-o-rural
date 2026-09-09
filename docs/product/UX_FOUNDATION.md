# OLHO — UX Foundation (Milestone 3)

Princípio: **complexidade por trás, simplicidade na frente**. O produtor nunca
vê ingestão, pipeline, jobs, RLS ou n8n — vê situação, documentos e pendências
em pt-BR sentence case.

## Navegação (4 áreas, `lib/product/nav.ts`)

Início (`/inicio`) · Fazenda (`/fazenda`) · Movimentações (`/movimentacoes`) ·
Mais (`/mais`). Sem aba de IA: inteligência aparece contextualizada no futuro.
Shell em `components/product/product-shell.tsx`: tab bar mobile (60px, safe-area)
+ abas desktop, skip link, `aria-current`, foco visível. Pós-login padrão:
`/inicio` (middleware + login-form + signup). Dashboard antigo intacto e ligado
a partir de Fazenda/Mais ("Gestão completa").

## Telas e dados reais (DATABASE → SERVICE → UI, nunca mock)

- **Início:** saudação + situação (`farmSituationLine`), banner de automação,
  Documentos (novos/registrados/revisão via `import_jobs`), Financeiro do mês
  (`FinanceService.getFinancialSummary`), Atenção (`getPendingActions`:
  revisões, falhas, documentos ≤30 dias), recentes.
- **Fazenda:** `FarmSummary` (nome, município/UF, área, rebanho, áreas) +
  recursos + atalhos para gestão completa. Só dados do banco; vazio é vazio.
- **Movimentações:** CTA enviar + pendências + documentos (status humanos) +
  valores (`loadFinancialLedger`, +receita/−despesa).
- **Mais:** conta/acesso, gestão completa, assinatura/ajuda, automação,
  sair (`signOutAction` existente).

Serviços: `OverviewService` (`getFarmOverview/getRecentJobs/getPendingActions`,
consultas paralelas, sem N+1) + `overview.actions.ts`. Componentes nunca tocam
no Supabase (travado em teste).

## Linguagem (`lib/product/labels.ts`, fonte única)

completed→Registrado · review_required→Precisa de revisão · failed→Não
conseguimos registrar · duplicate→Já registrado · received→Recebido ·
processing→Processando. Origens: Nota fiscal (XML), Planilha, Arquivo CSV,
E-mail, Automação. Variante visual por status sai do mesmo módulo — componentes
não mapeiam literais técnicos.

## Estados e automação

Toda tela: loading (Suspense+skeleton), empty real, populated, error humano,
permission denied (redirect `/login` server-side), degradação (Mais).
Backend→frontend: completed→"Registrado", duplicate→"Já registrado",
review_required→"Precisamos confirmar algumas informações" (fila),
failed→"Não conseguimos registrar". Automação: banner "Entrada automática de
documentos · Conectado · último há X" — sem mencionar n8n. Sem stack/UUID/SQL.

## Responsive, a11y, motion

Mobile-first (tab bar, max-w-3xl, min 44–60px, safe-area); desktop com abas.
WCAG AA: contraste dos tokens, foco visível, teclado, labels/aria, `role=alert`,
`prefers-reduced-motion` global. Motion: transições existentes, nada constante.

## Homepage e auth

Homepage ganha "Como funciona" (envie→organizamos→decida, `how-it-works.tsx`).
Auth preservado (SSR/segurança); lateral com posicionamento do produto.

## Mapa da UI existente

KEEP: rotas/componentes dashboard, auth, APIs, marketing. REUSE: ui primitives,
services, formatters. REFACTOR: toque visual no auth. REPLACE: landing pós-login
→ `/inicio`. DEPRECATE (suave): dashboard como "gestão completa" via Mais.
