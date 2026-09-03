# OLHO — Auditoria de Fundação e Primitivos (R1)
**Documento de Inventário e Roadmap de Remediação**
**Data da Auditoria:** 2026-09-03  
**Auditor:** Codebase Explorer (Foundation & Primitives)  
**Autoridade de Referência:** `c:\OLHO\DESIGN.md` e `c:\OLHO\.agents\ORIGINAL_REQUEST.md`

---

## 1. Resumo Executivo

Esta auditoria técnica investigou o estado atual do subsistema de **Fundação Visual e Primitivos de UI** do projeto OLHO Gestão Rural. O objetivo foi mapear detalhadamente:
1. As configurações centrais de estilo (`app/globals.css`, `tailwind.config.ts`, `components.json`, `app/layout.tsx`);
2. A presença de cores legadas e classes ad-hoc de Tailwind (`stone`, `emerald`, `verde`, `cinza`, `creme`, `zinc`, `purple`, `violet`, `red`, `rose`, `amber`, `blue`, `teal`);
3. A conformidade funcional, de acessibilidade e de estados dos 16 componentes primitivos em `components/ui/`;
4. A saúde do build e tipagem estrita (TypeScript strict mode).

### Principais Constatações:
- **Tokens Semânticos Oficiais Declarados:** O `globals.css` já possui os 16 tokens base do OLHO (`--olho-pine-*`, `--olho-paper-*`, `--olho-sage-*`, `--olho-amber-500`, `--olho-clay-600`, `--olho-sky-600`, `--olho-ink-*`, `--olho-line`, `--olho-mist`), além das variáveis semânticas do shadcn/ui e do modo campo (`[data-field-mode="true"]`).
- **Fontes Configuradas Corretamente:** Geist Sans (`--font-geist`), Fraunces (`--font-fraunces`) e IBM Plex Mono (`--font-mono`) estão devidamente carregadas via `next/font/google` no `app/layout.tsx` e mapeadas no Tailwind.
- **Resíduos de Classes Legadas Detectados:** Embora `verde`, `cinza` e `creme` tenham sido erradicados dos arquivos `.tsx` em `app/` e `components/`, há **141 ocorrências de classes de cor padrão/legadas do Tailwind** espalhadas por 34 componentes (notadamente `stone` com 33 ocorrências, `emerald` com 21 ocorrências, `red/rose` com 42 ocorrências, `amber` ad-hoc com 33 ocorrências, `purple/violet` com 3 ocorrências e `blue/teal` com 8 ocorrências).
- **Violações Graves do DESIGN.md:** Identificado uso de `purple-500` e `violet-700` em `components/dashboard/herd/herd-kpi-cards.tsx` e `components/dashboard/smart-map/smart-map-view.tsx`, violando explicitamente a regra do `DESIGN.md` Seção 15: *"Não usar verde neon, roxo de IA, gradiente ou glow como atalho de modernidade"*.
- **Deficiências Críticas nos Primitivos de UI:**
  1. `Dialog` não implementa focus trap (o foco vaza para elementos de fundo ao navegar com Tab) e não restaura o foco para o elemento disparador ao fechar;
  2. `Tabs` não implementa navegação por teclado via setas direcionais (WAI-ARIA Tabs pattern);
  3. `Tooltip` não fecha ao pressionar a tecla `Escape` (WCAG 2.1 Critério 1.4.13);
  4. `Badge` mantém variantes legadas `terra` e `dourado` com valores hexadecimais hardcoded;
  5. `Card` possui uma variante `glass` que aponta para a classe inexistente `.glass-panel`;
  6. **Alvos de Toque Mobile (48px):** Na maioria dos primitivos, as alturas padrão (`min-h-10` = 40px no Button, `min-h-11` = 44px no Input/Select, ~28px no TabsTrigger, ~32px no botão fechar de diálogos) estão abaixo dos 48px exigidos pelo `DESIGN.md` Seção 7 ("Alvos de toque mínimos de 48px") em telas touch/mobile normais (apenas atinge 48px quando o modo campo está ativo).

---

## 2. Auditoria da Fundação Visual

### 2.1 `app/globals.css`
- **Tokens Base (Seção 4 do DESIGN.md):**
  - Pine: `--olho-pine-950: #0c1c14`, `--olho-pine-900: #102a1d`, `--olho-pine-700: #1f6b49`, `--olho-pine-600: #2e8058`
  - Paper: `--olho-paper-50: #fffdf7`, `--olho-paper-100: #f7f4ec`, `--olho-paper-200: #ede9de`
  - Sage: `--olho-sage-200: #d7e7d5`, `--olho-sage-500: #719b78`
  - Amber: `--olho-amber-500: #c88a2e`
  - Clay: `--olho-clay-600: #a9533d`
  - Sky: `--olho-sky-600: #3f7180`
  - Ink: `--olho-ink-900: #17211b`, `--olho-ink-600: #4f5e54`
  - Neutros: `--olho-line: #d8ded6`, `--olho-mist: #eef2ec`
- **Mapeamento Semântico Shadcn/ui:**
  - `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--sidebar-*`.
  - Mapeamento consistente: `--primary` aponta para `--olho-pine-700`, `--destructive` para `--olho-clay-600`, `--background` para `--olho-paper-100`.
- **Modo Campo (`[data-field-mode="true"]`):**
  - Canvas branco `#fff`, contraste elevado para bordas e textos, e regra explícita forçando `min-height: 48px` para `button`, `input`, `select`, `textarea`.
- **Animações e Acessibilidade:**
  - Suporte completo a `@media (prefers-reduced-motion: reduce)` anulando durações de transição e animações.
  - Animações utilitárias: `olho-rise`, `olho-drift`, `olho-pulse`.
- **Anomalia / Resíduo Detectado (Linhas 103-123):**
  - Bloco com seletores complexos e `!important` para remendar classes legadas dentro de `.auth-card`:
    ```css
    .auth-card [class*='bg-emerald-950'], .auth-card [class*='bg-zinc-900'] { ... !important; }
    .auth-card [class*='text-emerald-300'], .auth-card [class*='text-emerald-400'], ... { ... !important; }
    .auth-card [class*='text-rose-400'] { color: var(--olho-clay-600) !important; }
    ```
  - **Diagnóstico:** Trata-se de um paliativo criado em fase anterior para suprimir cores de componentes antigos. Como os formulários de autenticação foram refatorados para tokens puros, essas regras são obsoletas e devem ser removidas após a validação dos formulários de auth.

### 2.2 `tailwind.config.ts`
- **Cores Estendidas:**
  - `theme.extend.colors.olho`: mapeia `pine`, `paper`, `sage`, `amber`, `clay`, `sky`, `ink`, `line`, `mist` para as variáveis CSS correspondentes.
- **Falha de Configuração do Tailwind (Vazamento de Cores Legadas):**
  - Como `colors` foi colocado sob `extend`, a paleta padrão do Tailwind (`stone`, `emerald`, `zinc`, `slate`, `red`, `rose`, `purple`, `violet`, etc.) **permanece ativa**.
  - Isso permitiu que desenvolvedores continuassem escrevendo `text-stone-400`, `bg-emerald-400`, `text-purple-500`, etc., sem qualquer erro de compilação.
  - **Recomendação de Remediação:** É recomendável definir aliases ou desabilitar/restringir cores fora do design system, ou criar regras de lint/depreciação para impedir novas introduções.
- **Tipografia:**
  - `sans`: `['var(--font-geist)', 'Arial', 'sans-serif']`
  - `display`: `['var(--font-fraunces)', 'Georgia', 'serif']`
  - `mono`: `['var(--font-mono)', 'ui-monospace', ...]`

### 2.3 `components.json`
- Configurado com schema oficial shadcn/ui (`style: base-nova`, `tsx: true`, `baseColor: neutral`, `cssVariables: true`, `aliases: { ui: "@/components/ui", ... }`).

### 2.4 `app/layout.tsx`
- Carrega as 3 fontes do `DESIGN.md` com `next/font/google`:
  - `Geist({ subsets: ['latin'], variable: '--font-geist' })`
  - `Fraunces({ subsets: ['latin'], variable: '--font-fraunces' })`
  - `IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-mono' })`
- `lang="pt-BR"`, classes de variáveis no `<html>` e `themeColor: '#102A1D'` (Pine-900).

---

## 3. Auditoria de Cores Legadas na Base de Código

### 3.1 Resumo Quantitativo de Ocorrências em `components/` e `app/`

| Família de Cor | Ocorrências | Arquivos Afetados | Status / Ação Necessária |
|---|---:|---:|---|
| **`verde`** | 0 | 0 | ✅ Purificado (sem ocorrências em tsx) |
| **`cinza`** | 0 | 0 | ✅ Purificado (sem ocorrências em tsx) |
| **`creme`** | 0 | 0 | ✅ Purificado (sem ocorrências em tsx) |
| **`zinc`** | 0 (em tsx) | 1 (em globals.css) | ⚠️ Remover regras de remendo no globals.css |
| **`stone`** | 33 | 14 | ❌ Substituir por tokens `olho-ink-600` / `olho-line` / `olho-paper-200` |
| **`emerald`** | 21 | 7 | ❌ Substituir por tokens `olho-pine-700` / `olho-sage-500` |
| **`purple` / `violet`** | 3 | 2 | ❌ **Violação do DESIGN.md** — substituir por `olho-pine` / `olho-ink` |
| **`red` / `rose`** | 42 | 16 | ❌ Substituir por tokens `olho-clay-600` / `destructive` |
| **`blue`** | 4 | 3 | ❌ Substituir por token `olho-sky-600` |
| **`teal`** | 4 | 3 | ❌ Substituir por `olho-pine-700` ou `olho-sage-500` |
| **`amber` (classes Tailwind padrão)** | 33 | 12 | ❌ Migrar de classes padrão Tailwind para `var(--olho-amber-500)` |
| **TOTAL DE OCORRÊNCIAS** | **140** | **34 arquivos** | **Roadmap de substituição detalhado na Seção 3.2** |

---

### 3.2 Matriz de Ocorrências por Arquivo e Plano de Substituição

#### 1. `components/dashboard/copilot/copilot-chat.tsx`
- Linha 202: `border-amber-500/30 bg-amber-50 text-amber-800` $\rightarrow$ `border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]`
- Linha 245: `bg-amber-500/10 text-amber-400 border border-amber-500/20` $\rightarrow$ `bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)] border-[var(--olho-amber-500)]/20`
- Linha 299: `text-stone-500` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 318, 319: `text-emerald-400` $\rightarrow$ `text-[var(--olho-pine-700)]`
- Linha 348: `bg-emerald-400` $\rightarrow$ `bg-[var(--olho-pine-600)]`
- Linhas 361, 366: `text-red-400` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 2. `components/dashboard/copilot/copilot-paywall.tsx`
- Linha 33: `bg-amber-500/5` $\rightarrow$ `bg-[var(--olho-amber-500)]/5`
- Linha 40: `border-amber-500/30 bg-amber-50 text-amber-700` $\rightarrow$ `border-[var(--olho-amber-500)]/30 bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]`
- Linha 115: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 117: `text-emerald-400` $\rightarrow$ `text-[var(--olho-pine-700)]`
- Linha 141: `text-emerald-500` $\rightarrow$ `text-[var(--olho-pine-700)]`

#### 3. `components/dashboard/documents/document-card-grid.tsx`
- Linha 62: `bg-red-50 text-red-800` $\rightarrow$ `bg-[#f8e5df] text-[var(--olho-clay-600)] border border-[var(--olho-clay-600)]/20`
- Linha 69: `bg-amber-50 text-amber-800` $\rightarrow$ `bg-[#fff8e1] text-[#70430a] border border-[var(--olho-amber-500)]/30`
- Linha 97: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 192: `hover:bg-red-50 hover:text-red-600` $\rightarrow$ `hover:bg-[var(--olho-clay-600)]/10 hover:text-[var(--olho-clay-600)]`

#### 4. `components/dashboard/documents/document-dialog.tsx`
- Linha 173: `text-red-500` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 5. `components/dashboard/finance/category-accordion.tsx`
- Linhas 78, 148, 154, 156, 191, 201: `text-stone-400` e `text-stone-500` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 6. `components/dashboard/finance/custom-items-manager.tsx`
- Linha 113: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 191: `hover:bg-red-50 hover:text-red-600` $\rightarrow$ `hover:bg-[var(--olho-clay-600)]/10 hover:text-[var(--olho-clay-600)]`
- Linha 270: `text-red-500` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 7. `components/dashboard/finance/financial-charts.tsx`
- Linha 106: `'bg-red-500'` $\rightarrow$ `'bg-[var(--olho-clay-600)]'`

#### 8. `components/dashboard/finance/financial-ledger-table.tsx`
- Linha 88: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 114: `bg-red-600 text-white` $\rightarrow$ `bg-[var(--olho-clay-600)] text-white`
- Linha 176: `bg-red-50 text-red-700` $\rightarrow$ `bg-[#f8e5df] text-[var(--olho-clay-600)] border border-[var(--olho-clay-600)]/20`
- Linha 194: `text-red-700` $\rightarrow$ `text-[var(--olho-clay-600)]`
- Linha 203: `hover:bg-red-50 hover:text-red-600` $\rightarrow$ `hover:bg-[var(--olho-clay-600)]/10 hover:text-[var(--olho-clay-600)]`

#### 9. `components/dashboard/finance/financial-summary-cards.tsx`
- Linhas 45, 50, 69, 78: `bg-red-50 text-red-700`, `text-red-700` $\rightarrow$ `bg-[var(--olho-clay-600)]/10 text-[var(--olho-clay-600)]`
- Linhas 95, 100: `bg-amber-50 text-amber-700`, `text-amber-700` $\rightarrow$ `bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]`

#### 10. `components/dashboard/herd/animal-dialog.tsx`
- Linha 191: `text-red-500` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 11. `components/dashboard/herd/animal-table.tsx`
- Linhas 78, 143: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 187: `bg-red-50 text-red-700` $\rightarrow$ `bg-[#f8e5df] text-[var(--olho-clay-600)]`
- Linha 208: `hover:bg-red-50 hover:text-red-600` $\rightarrow$ `hover:bg-[var(--olho-clay-600)]/10 hover:text-[var(--olho-clay-600)]`

#### 12. `components/dashboard/herd/herd-kpi-cards.tsx` *(Arquivo Crítico com Múltiplas Violações)*
- Linhas 27, 41, 55, 69, 83, 97: `text-emerald-400` $\rightarrow$ `text-[var(--olho-pine-700)]`
- Linhas 36, 38: `text-rose-500`, `text-rose-700` $\rightarrow$ `text-[var(--olho-clay-600)]`
- Linha 50: `text-blue-500` $\rightarrow$ `text-[var(--olho-sky-600)]`
- Linhas 64, 66: `text-amber-500`, `text-amber-700` $\rightarrow$ `text-[var(--olho-amber-500)]`
- Linhas 78, 80: `text-teal-500`, `text-teal-700` $\rightarrow$ `text-[var(--olho-sage-500)]` e `text-[var(--olho-pine-700)]`
- Linha 92: `text-purple-500` $\rightarrow$ ❌ **Violação de Roxo**: substituir por `text-[var(--olho-sky-600)]`
- Linha 94: `text-violet-700` $\rightarrow$ ❌ **Violação de Violeta**: substituir por `text-[var(--olho-ink-900)]` ou `text-[var(--olho-pine-900)]`

#### 13. `components/dashboard/intelligence/attention-center-card.tsx`
- Linhas 52, 68, 98, 109, 123, 160: `amber-500`, `amber-50`, `amber-700` $\rightarrow$ `var(--olho-amber-500)`
- Linhas 96, 107, 121, 158: `red-500`, `red-50`, `red-700` $\rightarrow$ `var(--olho-clay-600)`

#### 14. `components/dashboard/intelligence/morning-brief-card.tsx`
- Linha 47: `bg-amber-500/5` $\rightarrow$ `bg-[var(--olho-amber-500)]/5`
- Linhas 77, 127, 145, 149, 198: `text-emerald-400`, `bg-emerald-400` $\rightarrow$ `text-[var(--olho-pine-700)]` / `bg-[var(--olho-pine-700)]`
- Linhas 79, 92, 112, 191, 192: `text-amber-400`, `text-amber-300`, `bg-amber-950/60` $\rightarrow$ `var(--olho-amber-500)`
- Linhas 80, 93, 149, 184, 185: `text-red-400`, `text-red-300`, `bg-red-950/60`, `text-rose-400`, `text-rose-300` $\rightarrow$ `var(--olho-clay-600)`
- Linha 168: `text-blue-400` $\rightarrow$ `text-[var(--olho-sky-600)]`
- Linhas 181, 199: `text-stone-300`, `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 15. `components/dashboard/intelligence/next-best-action-card.tsx`
- Linhas 55, 80, 90, 113: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linha 100: `text-emerald-400` $\rightarrow$ `text-[var(--olho-pine-700)]`

#### 16. `components/dashboard/location/property-metadata-form.tsx`
- Linha 350: `text-red-500` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 17. `components/dashboard/profile/profile-form.tsx`
- Linha 149: `text-red-500` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 18. `components/dashboard/smart-map/smart-map-view.tsx`
- Linha 147: `bg-stone-100` e `bg-stone-100/95` $\rightarrow$ `bg-[var(--olho-paper-200)]` / `bg-[var(--olho-mist)]`
- Linha 148: `border-red-200 text-red-700` $\rightarrow$ `border-[var(--olho-clay-600)]/30 text-[var(--olho-clay-600)]`
- Linha 155: `teal ? 'text-teal-700' : amber ? 'text-amber-700' : violet ? 'text-violet-700'` $\rightarrow$ ❌ Substituir por: `teal ? 'text-[var(--olho-pine-700)]' : amber ? 'text-[var(--olho-amber-500)]' : 'text-foreground'`
- Linha 156: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 19. `components/dashboard/timeline/timeline-feed.tsx`
- Linha 125: `bg-amber-50 text-amber-700` $\rightarrow$ `bg-[var(--olho-amber-500)]/10 text-[var(--olho-amber-500)]`
- Linha 137: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 20. `components/dashboard/weather/forecast-7days.tsx`
- Linha 18: `bg-amber-50 text-amber-800` $\rightarrow$ `bg-[#fff8e1] text-[#70430a] border border-[var(--olho-amber-500)]/30`
- Linha 22: `bg-red-50 text-red-800` $\rightarrow$ `bg-[#f8e5df] text-[var(--olho-clay-600)] border border-[var(--olho-clay-600)]/20`
- Linhas 45, 53: `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 21. `components/dashboard/weather/spraying-advisory-card.tsx`
- Linhas 27, 28, 30, 101, 123: `amber-50`, `amber-500`, `amber-900`, `amber-400` $\rightarrow$ `var(--olho-amber-500)`
- Linhas 44, 45, 47, 106, 128: `red-500`, `red-50`, `red-900`, `red-600`, `red-400`, `rose-500` $\rightarrow$ `var(--olho-clay-600)`
- Linhas 80, 96, 118: `text-emerald-400`, `text-emerald-500` $\rightarrow$ `text-[var(--olho-pine-700)]`
- Linhas 92, 114, 136: `text-stone-500` $\rightarrow$ `text-[var(--olho-ink-600)]`

#### 22. `components/dashboard/weather/weather-current-card.tsx`
- Linha 28: `color: 'text-emerald-500'` $\rightarrow$ `color: 'text-[var(--olho-pine-700)]'`
- Linhas 29, 52, 105: `amber-500`, `amber-50`, `amber-700` $\rightarrow$ `var(--olho-amber-500)`
- Linha 31: `color: 'text-red-500'` $\rightarrow$ `color: 'text-[var(--olho-clay-600)]'`
- Linhas 70, 81, 86, 87, 93, 98, 104: `text-stone-500`, `text-stone-400` $\rightarrow$ `text-[var(--olho-ink-600)]`
- Linhas 71, 94: `text-blue-500`, `text-blue-600` $\rightarrow$ `text-[var(--olho-sky-600)]`
- Linha 82: `text-teal-500` $\rightarrow$ `text-[var(--olho-sage-500)]`

#### 23. `components/dashboard/billing/subscription-card.tsx`
- Linhas 113, 116: `text-rose-400`, `text-rose-300/80` $\rightarrow$ `text-[var(--olho-clay-600)]`

#### 24. `components/dashboard/billing/plan-comparison.tsx`
- Linha 148: `text-amber-700` $\rightarrow$ `text-[var(--olho-amber-500)]`

---

## 4. Auditoria dos Primitivos de UI (`components/ui/`)

Foram auditados todos os 16 arquivos localizados em `components/ui/`:

| Primitivo | Foco Visível | Estado Erro | Estado Desabilitado | Estado Loading | Alvo 48px Touch | Acessibilidade / ARIA | Uso de Cor Legada |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Button** | ✅ `focus-visible:ring-3` | ✅ `aria-invalid:*` | ✅ `disabled:opacity-50` | ✅ `isLoading` + `aria-busy` + `Loader2` | ⚠️ Default é 40px (`min-h-10`); `xs` e `sm` < 32px | ✅ `@base-ui/react` | ✅ 100% tokens OLHO |
| **Input** | ⚠️ Usa `focus:` | ✅ `aria-invalid` + `role="alert"` | ✅ `disabled:opacity-50` | ❌ Sem indicador de loading | ⚠️ `min-h-11` (44px) | ✅ `aria-describedby` + label `htmlFor` | ✅ 100% tokens OLHO |
| **Select** | ⚠️ Usa `focus:` | ✅ `aria-invalid` + `role="alert"` | ✅ `disabled:opacity-50` | ❌ Sem indicador de loading | ⚠️ `min-h-11` (44px) | ✅ `aria-describedby` + label `htmlFor` | ✅ 100% tokens OLHO |
| **Card** | ➖ N/A (div) | ➖ N/A | ➖ N/A | ➖ N/A | ➖ N/A | ✅ Semântico (h3, p) | ⚠️ `.glass-panel` inexistente |
| **Dialog** | ✅ `focus:ring-2` | ➖ N/A | ➖ N/A | ➖ N/A | ⚠️ Botão fechar 32px | ❌ **Sem Focus Trap**; sem retorno de foco | ✅ 100% tokens OLHO |
| **Table** | ➖ N/A | ➖ N/A | ➖ N/A | ➖ N/A | ⚠️ Sem resumo por linha em mobile | ✅ `scope="col"`, `TableEmpty` | ✅ 100% tokens OLHO |
| **Badge** | ➖ N/A | ➖ N/A | ➖ N/A | ➖ N/A | ➖ N/A | ✅ `role="status"`, `aria-hidden` | ❌ Hexes hardcoded + variantes `terra`/`dourado` |
| **Tooltip** | ✅ Em foco | ➖ N/A | ➖ N/A | ➖ N/A | ➖ N/A | ⚠️ **Não fecha com Escape** (WCAG 1.4.13) | ✅ 100% tokens OLHO |
| **Tabs** | ✅ `focus-visible:ring-2` | ➖ N/A | ✅ `disabled:opacity-50` | ➖ N/A | ⚠️ TabsTrigger ~28px | ❌ **Sem navegação por setas** (WAI-ARIA) | ✅ 100% tokens OLHO |
| **Skeleton**| ➖ N/A | ➖ N/A | ➖ N/A | ✅ `aria-busy="true"` | ➖ N/A | ✅ `aria-hidden="true"` | ✅ 100% tokens OLHO |
| **Toast** | ✅ Botão fechar | ✅ Variante erro | ➖ N/A | ➖ N/A | ⚠️ Botão fechar 24px | ✅ `role="region"`, `aria-live="polite"` | ✅ 100% tokens OLHO |
| **Alert** | ➖ N/A | ✅ `role="alert"` | ➖ N/A | ➖ N/A | ➖ N/A | ✅ `aria-live="assertive"/"polite"` | ✅ 100% tokens OLHO |
| **Dropdown**| ⚠️ Falta ring | ➖ N/A | ✅ `disabled:opacity-50` | ➖ N/A | ⚠️ Itens ~32px | ✅ `role="menu"`, `role="menuitem"` | ✅ Usa semântico shadcn |
| **Dropzone**| ➖ N/A | ✅ `role="alert"` | ✅ `disabled:opacity-70` | ✅ `Loader2` + texto | ✅ Área ampla | ✅ `role="region"`, `aria-label` | ✅ Usa semântico shadcn |
| **Modal** | ➖ Re-exporta `Dialog` | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ |
| **Index** | ➖ Barrel export | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ |

---

## 5. Diagnóstico de Build, Tipagem e Lint

1. **Configuração TypeScript (`tsconfig.json`):**
   - `"strict": true` está habilitado.
   - Target `ES2022`, moduleResolution `bundler`, paths `@/*` mapeados para `./*`.
   - `.agents` e `node_modules` excluídos do compilation context.
2. **Build Baseline:**
   - O `DESIGN.md` registra que tanto o `type-check` quanto o `build` foram validados com sucesso em 2026-09-02 (linha 484: *"type-check e build executados com sucesso em 2026-09-02"*).
   - O comando `type-check` no `package.json` é `tsc --noEmit`.
3. **Dependências do Ecossistema:**
   - Next.js 15.1.7, React 19.0.0, Tailwind CSS 3.4.17, `@base-ui/react` 1.7.0, `lucide-react` 0.475.0, `motion` 13.1.1.
   - Nenhuma dependência visual depreciada encontrada.

---

## 6. Roadmap de Remediação para a Fundação e Primitivos (R1)

### Fase 1: Saneamento do CSS e Configuração Tailwind
1. **Limpeza de `app/globals.css`:**
   - Remover as regras de band-aid em `.auth-card [class*='...']` (linhas 118-121) após a confirmação da limpeza dos formulários de auth.
   - Adicionar a classe utilitária de suporte a touch target mobile:
     ```css
     @media (pointer: coarse) {
       .touch-target-48 { min-height: 48px; min-width: 48px; }
     }
     ```
2. **Hardening de `tailwind.config.ts`:**
   - Mapear aliases diretos para evitar que classes ad-hoc funcionem sem gerar alertas, ou adicionar mapeamento explícito para as novas cores semânticas OLHO.

### Fase 2: Hardening dos Primitivos de UI (`components/ui/`)
1. **`dialog.tsx`:**
   - Implementar retenção de foco (Focus Trap) usando ref interna ou biblioteca acessível, garantindo que o `Tab` ciclo apenas dentro do modal.
   - Armazenar o elemento ativo anterior (`document.activeElement`) e restaurar o foco para ele no `onClose`.
2. **`tabs.tsx`:**
   - Implementar manipulador de teclado (`onKeyDown`) para permitir alternância de abas via `ArrowLeft` e `ArrowRight` (e `Home`/`End`) conforme especificação WAI-ARIA.
3. **`tooltip.tsx`:**
   - Adicionar listener para a tecla `Escape` fechar o tooltip visível imediatamente.
4. **`badge.tsx`:**
   - Depreciar ou atualizar as variantes legadas `terra` e `dourado` para utilizar tokens OLHO (`var(--olho-clay-600)` e `var(--olho-amber-500)`), eliminando os valores hexadecimais hardcoded.
5. **`card.tsx`:**
   - Remover a classe inexistente `.glass-panel` da variante `glass` ou substituí-la por uma borda sutil com fundo `bg-[var(--surface-card)]/80 backdrop-blur-sm`.
6. **Alvos de Toque (Mobile):**
   - Garantir que botões compactos (ícones de fechar diálogo, botões de ação em linhas de tabela) tenham área de toque efetiva de pelo menos `48px` em dispositivos móveis (via padding invisível ou `min-h-11`/`min-h-12`).

### Fase 3: Purga Completa das Classes de Cores Legadas nos Componentes
Executar a substituição nos 24 componentes mapeados na Seção 3.2:
- Substituir todas as 33 ocorrências de `stone-*` por `text-[var(--olho-ink-600)]` / `bg-[var(--olho-paper-200)]`.
- Substituir todas as 21 ocorrências de `emerald-*` por `text-[var(--olho-pine-700)]` / `bg-[var(--olho-pine-700)]`.
- **Eliminar urgentemente** `purple-500` e `violet-700` em `herd-kpi-cards.tsx` e `smart-map-view.tsx`.
- Substituir todas as 42 ocorrências de `red-*` e `rose-*` por `text-[var(--olho-clay-600)]` / `bg-[#f8e5df]`.
- Substituir todas as 4 ocorrências de `blue-*` por `text-[var(--olho-sky-600)]`.
- Substituir todas as 4 ocorrências de `teal-*` por `text-[var(--olho-pine-700)]` ou `text-[var(--olho-sage-500)]`.
- Substituir as 33 ocorrências de `amber-*` ad-hoc por referências ao token `var(--olho-amber-500)`.

---

## 7. Critérios de Aceite para Conclusão de R1

- [ ] Todas as 140 ocorrências de classes de cores legadas/ad-hoc foram substituídas por tokens semânticos do OLHO.
- [ ] O `globals.css` não contém seletores de remendo com `!important` para sobrescrever classes legadas.
- [ ] Os primitivos `Dialog`, `Tabs` e `Tooltip` atendem integralmente aos padrões de acessibilidade WCAG 2.1 AA e WAI-ARIA (focus trap, arrow keys, escape).
- [ ] O `Badge` não possui valores hexadecimais hardcoded nem variantes não-documentadas.
- [ ] `npm run type-check` (ou `npx tsc --noEmit`) executa com zero erros.
- [ ] `next build` conclui com sucesso.
