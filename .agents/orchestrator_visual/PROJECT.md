# Project: OLHO — Implementação Visual e Criativa

## Architecture
- **Framework**: Next.js 15 App Router (`app/`) with TypeScript Strict Mode.
- **Design System**: OLHO "Pulso de Campo" (`DESIGN.md`).
- **Token System**: 16 tokens semânticos base (`--olho-pine-950` a `--olho-mist`), zero classes legadas (`stone`, `emerald`, `verde`, `zinc`, `purple`, `violet`).
- **Tipografia**: 3 vozes funcionais — Fraunces (marca/editorial), Geist Sans (operação/formulários/tabelas), IBM Plex Mono (dados comparáveis/NF/coordenadas).
- **Componentes Proprietários**: `PulseHeader`, `DecisionStrip`, `HorizonTimeline`, `FieldLedger`, `SignalTile`, `FarmContextSwitcher`, `EvidencePanel`, `CopilotAnswer`, `QuietEmptyState`.
- **Assets**: 13 SVGs determinísticos em `public/assets/olho/icons/` consumidos via `OlhoIcon`, imagens editoriais documentadas em `public/assets/olho/editorial/registry.json`.
- **Backend & Data**: 100% dados reais via Supabase; ZERO mocks/fakes no Dashboard e Financeiro.
- **Testes & Autonoma**: Validação de endpoint `/api/autonoma` e factories em `lib/autonoma/factories.ts`.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Limpeza de globals.css | Remover bloco compensatório `.auth-card [class*='...']` com `!important` | M1 | Survey Foundation |
| 2 | Hardening de Primitivos de UI | Adicionar focus trap e restore ao Dialog, setas ao Tabs, Escape ao Tooltip, limpar Badge e Card | M1 | Survey Foundation |
| 3 | Purga de Cores Legadas | Substituir 140 ocorrências de classes Tailwind ad-hoc (`stone-*`, `emerald-*`, `purple-*`, `violet-*`, `red-*`) por tokens OLHO | M1 | Survey Foundation |
| 4 | Validação de Build e Tipagem | Executar `npm run type-check` e Tailwind build com zero erros | M1 | User Request R1 |
| 5 | Geração de Imagem Editorial | Gerar `auth-hero.png` (proporção 4:5 ou 16:9) e registrar em `public/assets/olho/editorial/registry.json` | M2 | User Request R3 |
| 6 | Consumo de Ícones SVG Próprios | Criar componente `OlhoIcon` e consumir os 13 SVGs de `public/assets/olho/icons/` no Shell e nas telas | M2 | User Request R3 |
| 7 | Alinhamento Figma | Documentar governança e status de paridade com biblioteca Figma | M2 | User Request R3 |
| 8 | Refatoração de Cards Financeiros | Migrar `FinancialSummaryCards` para usar o componente proprietário `SignalTile` | M3 | User Request R2 |
| 9 | Implementação do FieldLedger | Implementar e integrar `FieldLedger` em `FinancialLedgerTable` com dados reais | M3 | User Request R2 |
| 10 | Horizon Timeline & Decision Strip no Financeiro | Adicionar trilho de fluxo e strip de decisão contextual ao Financeiro | M3 | User Request R2 |
| 11 | Refatoração de Lançar NF | Migrar inputs HTML manuais de `invoice-form.tsx` para o primitivo acessível `Input` | M3 | User Request R2 |
| 12 | Consistência do Quiet Empty State | Garantir renderização do `QuietEmptyState` em estados vazios ou filtros sem resultados | M3 | User Request R2 |
| 13 | Validação do Autonoma | Validar factories e endpoint `/api/autonoma` para a jornada refatorada | M3 | User Request R2 & AGENTS.md |
| 14 | Verificação Global & E2E | Executar ciclo de revisão, teste adversarial e auditoria forense de integridade | M4 | Operational Guidelines |
| 15 | Commit, Push & Vercel Deploy | Commitar alterações no git, fazer push para GitHub e disparar redeploy no Vercel | M4 | Operational Guidelines |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Fundação e Primitivos (R1) | Purga de 140 classes legadas, hardening acessibilidade de Dialog/Tabs/Tooltip/Badge/Card, limpeza globals.css, build e type-check | none | IN_PROGRESS |
| M2 | Assets e Integração de Design (R3) | Geração de imagem editorial de auth, componente `OlhoIcon` consumindo os 13 SVGs próprios, governança Figma | M1 | PLANNED |
| M3 | Fatia Vertical Dashboard → Financeiro → NF (R2) | Componentes proprietários SignalTile e FieldLedger, HorizonTimeline no Financeiro, Input primitivo na NF, QuietEmptyState em buscas vazias, validação Autonoma | M1, M2 | PLANNED |
| M4 | Validação Final, Git Push & Deploy Vercel | Type-check, auditoria de integridade, commit/push para GitHub e redeploy no Vercel | M1, M2, M3 | PLANNED |

## Interface Contracts
### Primitives ↔ Components
- `components/ui/dialog.tsx`: Deve suportar `isOpen`, `onClose`, aprisionamento de foco (focus trap) e restauração do foco no fechamento.
- `components/ui/olho-icon.tsx`: Deve aceitar `name: 'fazenda' | 'talhao' | 'lote' | 'caixa' | 'documento' | 'nota-fiscal' | 'fornecedor' | 'clima' | 'rebanho' | 'mapa' | 'alerta' | 'sincronizacao' | 'decisao'`, `size?: number`, `className?: string`.
- `components/dashboard/olho.tsx` (`SignalTile`): Deve aceitar `title`, `value`, `unit?`, `period?`, `trend?`, `interpretation?`, `icon?`.
- `components/dashboard/olho.tsx` (`FieldLedger`): Container densamente estruturado e escaneável para transações e notas fiscais.
- `components/dashboard/olho.tsx` (`QuietEmptyState`): Deve aceitar `title`, `description`, `actionLabel?`, `actionHref?`, `onAction?`.

## Code Layout
- `app/globals.css`: Variáveis de tokens semânticos e reset base.
- `components/ui/`: Primitivos acessíveis base (`button.tsx`, `input.tsx`, `dialog.tsx`, `tabs.tsx`, `tooltip.tsx`, `badge.tsx`, `card.tsx`, `olho-icon.tsx`).
- `components/dashboard/shell/`: Shell da aplicação (rail lateral, topbar, seletor de fazenda).
- `components/dashboard/olho.tsx`: Componentes proprietários do OLHO.
- `components/dashboard/finance/`: Componentes da fatia financeira (`financial-summary-cards.tsx`, `financial-ledger-table.tsx`, `invoice-form.tsx`).
- `public/assets/olho/icons/`: 13 SVGs próprios.
- `public/assets/olho/editorial/`: Imagens editoriais e `registry.json`.
