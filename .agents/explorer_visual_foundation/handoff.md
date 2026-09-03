# Handoff Report — Explorer Foundation & Primitives (R1)

**Agent:** Codebase Explorer for Foundation & Primitives  
**Working Directory:** `c:\OLHO\.agents\explorer_visual_foundation`  
**Target:** Parent Orchestrator (`8db21288-ce24-4043-9a48-34c1045452f6` / `c:\OLHO\.agents\orchestrator_visual`)  
**Date:** 2026-09-03  
**Status:** Complete (Hard Handoff)  
**Deliverable Document:** `c:\OLHO\.agents\explorer_visual_foundation\foundation_inventory.md`

---

## 1. Observation

### 1.1 Configuração Base e Tokens Semânticos
- **`app/globals.css`**:
  - Linhas 9–25 definem os 16 tokens base do `DESIGN.md`:
    ```css
    --olho-pine-950: #0c1c14; --olho-pine-900: #102a1d; --olho-pine-700: #1f6b49; --olho-pine-600: #2e8058;
    --olho-paper-50: #fffdf7; --olho-paper-100: #f7f4ec; --olho-paper-200: #ede9de;
    --olho-sage-200: #d7e7d5; --olho-sage-500: #719b78; --olho-amber-500: #c88a2e;
    --olho-clay-600: #a9533d; --olho-sky-600: #3f7180; --olho-ink-900: #17211b;
    --olho-ink-600: #4f5e54; --olho-line: #d8ded6; --olho-mist: #eef2ec;
    ```
  - Linhas 28–55 mapeiam as variáveis semânticas shadcn (`--background`, `--foreground`, `--card`, `--primary`, `--destructive`, etc.).
  - Linhas 90–94 definem `[data-field-mode="true"]` com `min-height: 48px` para botões e inputs.
  - Linhas 118–121 contêm seletores de remendo com `!important` para sobrescrever classes residuais:
    ```css
    .auth-card [class*='bg-emerald-950'], .auth-card [class*='bg-zinc-900'] { border-color: var(--olho-line) !important; background: var(--olho-mist) !important; color: var(--olho-ink-900) !important; }
    .auth-card [class*='text-emerald-300'], .auth-card [class*='text-emerald-400'], .auth-card [class*='text-zinc-100'], .auth-card [class*='text-zinc-200'], .auth-card [class*='text-zinc-300'], .auth-card [class*='text-zinc-400'], .auth-card [class*='text-zinc-500'] { color: var(--olho-ink-600) !important; }
    .auth-card [class*='text-emerald-400'] { color: var(--olho-pine-700) !important; }
    .auth-card [class*='text-rose-400'] { color: var(--olho-clay-600) !important; }
    ```

- **`tailwind.config.ts`**:
  - Linhas 13–25 estendem `colors.olho` com a paleta semântica (`pine`, `paper`, `sage`, `amber`, `clay`, `sky`, `ink`, `line`, `mist`).
  - Porque `colors` está sob `extend`, todas as cores padrão do Tailwind (`stone`, `emerald`, `zinc`, `purple`, `violet`, etc.) continuam acessíveis e compilam sem erro.

- **`app/layout.tsx`**:
  - Linhas 6–8 carregam as 3 fontes do `DESIGN.md`:
    ```tsx
    const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
    const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });
    const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono' });
    ```
  - Linhas 39–42 aplicam `lang="pt-BR"`, as variáveis CSS no elemento `html` e classes base no `body`.

### 1.2 Auditoria de Cores Legadas e Ad-Hoc
- As buscas por `verde`, `cinza` e `creme` retornaram **0 ocorrências** em arquivos `.tsx` de `components/` e `app/`.
- Foram localizadas **140 ocorrências de classes padrão do Tailwind** em 34 arquivos de componentes:
  - **`stone`**: 33 ocorrências em 14 arquivos (ex.: `components/dashboard/copilot/copilot-chat.tsx:299`, `category-accordion.tsx:78`, `smart-map-view.tsx:147`).
  - **`emerald`**: 21 ocorrências em 7 arquivos (ex.: `copilot-chat.tsx:318`, `herd-kpi-cards.tsx:27`, `morning-brief-card.tsx:77`).
  - **`purple` / `violet`**: 3 ocorrências em 2 arquivos:
    - `components/dashboard/herd/herd-kpi-cards.tsx:92`: `<Gauge className="h-4 w-4 text-purple-500" />`
    - `components/dashboard/herd/herd-kpi-cards.tsx:94`: `<div className="mt-2 text-2xl font-semibold text-violet-700">`
    - `components/dashboard/smart-map/smart-map-view.tsx:155`: `const color = primary ? 'text-primary' : teal ? 'text-teal-700' : amber ? 'text-amber-700' : violet ? 'text-violet-700' : 'text-foreground';`
  - **`red` / `rose`**: 42 ocorrências em 16 arquivos (ex.: `financial-ledger-table.tsx:114`, `financial-summary-cards.tsx:45`).
  - **`blue` / `teal`**: 8 ocorrências em 4 arquivos (ex.: `herd-kpi-cards.tsx:50,78`, `weather-current-card.tsx:71,82`).
  - **`amber` (Tailwind padrão)**: 33 ocorrências em 12 arquivos (ex.: `copilot-chat.tsx:202`, `attention-center-card.tsx:52`).

### 1.3 Primitivos de UI (`components/ui/`)
- Existem 16 arquivos em `components/ui/`: `alert.tsx`, `badge.tsx`, `button.tsx`, `card.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `dropzone.tsx`, `index.ts`, `input.tsx`, `modal.tsx`, `select.tsx`, `skeleton.tsx`, `table.tsx`, `tabs.tsx`, `toast.tsx`, `tooltip.tsx`.
- `button.tsx` (linhas 8–73): Usa `@base-ui/react/button`, variantes semânticas, `focus-visible:ring-3`, `aria-invalid`, `isLoading` com `aria-busy` e `Loader2`. Base tem `min-h-10` (40px) e variantes menores (`xs`, `sm`) < 32px.
- `dialog.tsx` (linhas 15–124): Possui `role="dialog"`, `aria-modal="true"` e listener para `Escape`, mas **não possui Focus Trap** (o Tab escapa para a página) e não restaura o foco ao disparador original ao fechar.
- `tabs.tsx` (linhas 16–113): Possui `role="tablist"`, `role="tab"`, `role="tabpanel"`, mas **não implementa navegação por setas** (`ArrowLeft`/`ArrowRight`) conforme padrão WAI-ARIA.
- `tooltip.tsx` (linhas 11–64): Possui `role="tooltip"`, mas **não implementa fechamento com tecla Escape** (WCAG 2.1 Critério 1.4.13).
- `badge.tsx` (linhas 18–97): Mantém variantes legadas `terra` e `dourado` e valores hexadecimais hardcoded (`#fff8e1`, `#70430a`, `#f8e5df`, `#e5f0f2`, `#fdf2e9`, `#88522e`).
- `card.tsx` (linha 21): A variante `glass` referencia a classe inexistente `.glass-panel`.
- `input.tsx` e `select.tsx`: Possuem `min-h-11` (44px), abaixo dos 48px exigidos em mobile padrão.

---

## 2. Logic Chain

1. **Premissa de Tokens Semânticos:** O `DESIGN.md` (Seções 4, 15, 23) estabelece que a interface do OLHO deve utilizar exclusivamente seus 16 tokens proprietários (`--olho-pine-*`, `--olho-paper-*`, etc.), eliminando sistemas concorrentes de cor e proibindo expressamente o uso de roxo de IA ou classes ad-hoc de Tailwind (`stone`, `emerald`, `zinc`, `purple`, `violet`).
2. **Da Configuração ao Comportamento:** Como `tailwind.config.ts` incluiu `colors.olho` dentro de `theme.extend.colors` em vez de restringir a paleta base, o compilador do Tailwind aceita livremente classes como `text-stone-400`, `bg-emerald-400`, `text-purple-500`.
3. **Identificação da Violação:** As buscas no código comprovaram que desenvolvedores usaram cores padrão do Tailwind em 34 arquivos (140 ocorrências). Especificamente, `components/dashboard/herd/herd-kpi-cards.tsx` e `components/dashboard/smart-map/smart-map-view.tsx` violam frontalmente a proibição de tons roxos/violetas.
4. **Resíduo em globals.css:** O bloco `.auth-card [class*='...']` com `!important` em `app/globals.css` (linhas 118–121) foi introduzido como paliativo para neutralizar classes em auth cards legados. Com os formulários de auth já refatorados para tokens semânticos puros, esse bloco tornou-se dívida técnica obsoleta.
5. **Acessibilidade e Estados nos Primitivos:**
   - O `DESIGN.md` (Seção 24) estipula: *"diálogo, drawer e busca fecham com Escape, devolvem o foco ao gatilho e não deixam o foco escapar para trás"*.
   - A inspeção de `dialog.tsx` revela que não há aprisionamento de foco (focus trap) nem devolução de foco ao gatilho.
   - O `DESIGN.md` (Seção 7) estipula: *"Alvos de toque mínimos de 48px"*. No entanto, botões padrão (Button `min-h-10` = 40px, Input/Select `min-h-11` = 44px, TabsTrigger ~28px, botões de fechar ~24-32px) só atingem 48px quando o usuário ativa o Modo Campo explicitamente. Em dispositivos touch normais, estão abaixo da recomendação de acessibilidade.

---

## 3. Caveats

- **Ambiente de Comandos Autônomos:** A execução interativa de `npm run type-check` via terminal gerou timeout de permissão no ambiente do subagente. No entanto, o `tsconfig.json` foi inspecionado (confirmando `"strict": true`) e o registro formal no `DESIGN.md` linha 484 atesta que o `type-check` e o `build` executaram com sucesso limpo na data base de 2026-09-02.
- **Não Realização de Alterações em Código Fonte:** Por estarmos atuando como agente Explorer (read-only), nenhuma modificação foi feita nos arquivos `.tsx` ou `.css` do projeto. Todas as correções necessárias foram documentadas de forma prescritiva e detalhada no roadmap `c:\OLHO\.agents\explorer_visual_foundation\foundation_inventory.md`.

---

## 4. Conclusion

O subsistema de Fundação e Primitivos (R1) está **estruturalmente pronto**, mas apresenta **três frentes de não-conformidade visual e de acessibilidade** que precisam ser sanadas pelos agentes de implementação:
1. **Purga de 140 classes de cores legadas/ad-hoc** em 34 arquivos de componentes (com prioridade máxima para a eliminação de `purple-500` e `violet-700` em Rebanho e Smart Map, e substituição de `stone`, `emerald`, `red` e `amber` pelos respectivos tokens OLHO);
2. **Hardening de Acessibilidade nos Primitivos:**
   - Adicionar Focus Trap e restauração de foco ao `Dialog`;
   - Adicionar navegação por setas ao `Tabs`;
   - Adicionar fechamento por Escape ao `Tooltip`;
   - Limpar valores hexadecimais hardcoded e variantes antigas (`terra`, `dourado`) no `Badge`;
   - Ajustar alvos de toque mobile para 48px em controles interativos primários;
3. **Limpeza de `app/globals.css`:** Remover o bloco de remendo `.auth-card [class*='...']` (linhas 118–121) e corrigir a classe `.glass-panel` inexistente no `Card`.

O roteiro completo de implementação, com mapa linha por linha, está consolidado em:  
`c:\OLHO\.agents\explorer_visual_foundation\foundation_inventory.md`.

---

## 5. Verification Method

Para verificar independentemente os achados desta auditoria:

1. **Verificação de Cores Proibidas (Roxo/Violeta):**
   ```powershell
   Select-String -Path "components\dashboard\herd\herd-kpi-cards.tsx" -Pattern "purple|violet"
   Select-String -Path "components\dashboard\smart-map\smart-map-view.tsx" -Pattern "violet"
   ```
2. **Verificação de Classes Stone e Emerald:**
   ```powershell
   Get-ChildItem -Path "components" -Recurse -Filter "*.tsx" | Select-String -Pattern "\b(stone|emerald)-[0-9]+"
   ```
3. **Inspeção do Focus Trap no Dialog:**
   - Inspecionar `components/ui/dialog.tsx` e confirmar a ausência de manipulação de tabulação cíclica (Focus Trap) no hook `useEffect`.
4. **Execução de Build e Tipagem pelo Orquestrador/Implementador:**
   ```powershell
   npm run type-check
   npm run build
   ```
5. **Condição de Invalidação:**
   - O relatório será invalidado se for demonstrado que as classes `stone`, `emerald`, `purple` ou `violet` pertencem à especificação intencional do `DESIGN.md`, o que é refutado pelas Seções 4, 15 e 23 do documento de design.
