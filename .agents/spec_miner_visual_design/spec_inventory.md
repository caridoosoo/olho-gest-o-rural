# Inventário de Especificações: Direção Visual e Criativa OLHO (R1, R2, R3)

> **Autoridade:** Este documento consolida os requisitos, tokens, contratos de componentes, regras de contraste, especificações de assets e critérios de aceitação minerados diretamente de `DESIGN.md`, `ORIGINAL_REQUEST.md`, `AGENTS.md`, `docs/SURFACE_BRIEFS.md`, `docs/DESIGN_SYSTEM.md`, `tailwind.config.ts`, `app/globals.css` e da base de código Next.js.

---

## 1. Visão Geral e Fontes Autoritativas

A direção visual do OLHO é regida pelo conceito **"Pulso de Campo"**:
- **Metáfora**: Equilíbrio entre o *papel de campo* (anotação, data, lote, assinatura, rastreabilidade) e a *sala de controle* (contexto, comparação, tendência, risco, próxima decisão).
- **Tom de voz**: Calmo, seguro, brasileiro, operacional e competente. Sem slogans hiperbólicos ("revolucionário", "disruptivo", "mágico") e sem encenação de IA com neon, gradientes aleatórios ou esferas brilhantes.
- **Fontes Primárias**:
  1. `c:\OLHO\DESIGN.md`: Autoridade visual do produto (regras de cor, tipografia, shell, 9 componentes proprietários, motion, assets e checklist de lançamento).
  2. `c:\OLHO\.agents\ORIGINAL_REQUEST.md`: Requisitos de negócio, restrições não negociáveis, escopo R1/R2/R3 e critérios de auditoria independente.
  3. `c:\OLHO\AGENTS.md`: Diretriz mandatória do ciclo de vida e factories do Autonoma (`/api/autonoma`).
  4. `c:\OLHO\docs\SURFACE_BRIEFS.md`: Briefs executáveis por superfície (Dashboard, Financeiro, Lançar NF, Documentos, Clima, Rebanho, etc.).
  5. `c:\OLHO\docs\TYPOGRAPHY_GUIDELINES.md` e `docs\DESIGN_DECISIONS.md`: Regras de casing, hierarquia e convergência visual.

---

## 2. R1: Fundação e Primitivos

### 2.1 Sistema Completo de Tokens de Cor

O OLHO utiliza cor para indicar **condição, prioridade e ação**, nunca como adorno.

#### Tabela de Tokens Base (`DESIGN.md` §4 e `app/globals.css`)

| Token CSS | Hex | Função de Produto | Aplicação de Superfície / Texto | Contraste Mínimo |
|-----------|-----|-------------------|---------------------------------|------------------|
| `--olho-pine-950` | `#0C1C14` | Superfícies profundas, auth, texto invertido | Fundo escuro de auth e shell contrastado | 16.5:1 vs `#FFFFFF` |
| `--olho-pine-900` | `#102A1D` | Shell lateral, navegação, blocos de decisão | Fundo da sidebar, rodapé escuro | 14.8:1 vs `#FFFFFF` |
| `--olho-pine-700` | `#1F6B49` | Ação primária, estado saudável, links ativos | Botões principais, badges de sucesso | 5.2:1 vs `#FFFDF7` (WCAG AA) |
| `--olho-pine-600` | `#2E8058` | Hover de ação primária, visualização positiva | Hover em botões primários | 4.6:1 vs `#FFFFFF` |
| `--olho-paper-50` | `#FFFDF7` | Cards e superfícies de leitura | Fundo de cards, painéis, modais | 16.2:1 vs `#17211B` |
| `--olho-paper-100` | `#F7F4EC` | Canvas principal da aplicação e marketing | Fundo principal da página (body) | 15.1:1 vs `#17211B` |
| `--olho-paper-200` | `#EDE9DE` | Divisórias, campos auxiliares, divisões | Divisões de seção, backgrounds secundários | 13.5:1 vs `#17211B` |
| `--olho-sage-200` | `#D7E7D5` | Fundo de sucesso, seleção e contexto rural | Fundo de item de navegação ativo, tags | 12.8:1 vs `#102A1D` |
| `--olho-sage-500` | `#719B78` | Dado secundário, vegetação, linhas de horizonte | Linhas do horizonte, detalhes botânicos | 3.4:1 (apenas decorativo/gráfico) |
| `--olho-amber-500` | `#C88A2E` | Atenção, sazonalidade, janela operacional | Badges de atenção, alertas de prazo | Usado com fundo escuro ou texto `#70430A` |
| `--olho-clay-600` | `#A9533D` | Risco, vencimento, despesa, custo crítico | Erro, cancelamento, despesas no livro | Usado com fundo `#F8E5DF` ou texto escurecido |
| `--olho-sky-600` | `#3F7180` | Clima, localização, contexto externo | Dados meteorológicos, coordenadas geográficas | 4.8:1 vs `#FFFDF7` |
| `--olho-ink-900` | `#17211B` | Texto principal em superfícies claras | Títulos, valores de métricas, corpo principal | 15.5:1 vs `#FFFDF7` (WCAG AAA) |
| `--olho-ink-600` | `#4F5E54` | Texto secundário, metadados e descrições | Subtítulos, labels secundários, breadcrumbs | 5.8:1 vs `#FFFDF7` (WCAG AA) |
| `--olho-line` | `#D8DED6` | Bordas estruturais de baixa presença | Bordas de cards, tabelas, inputs | Elemento não-textual WCAG 3.0:1 |
| `--olho-mist` | `#EEF2EC` | Fundo de tabela (hover), skeleton, tags neutras | Hover de linhas de tabela, skeletons | Fundo neutro suave |

#### Mapeamento Semântico Shadcn / Tailwind (`globals.css`)
- `--background`: `var(--olho-paper-100)`
- `--foreground`: `var(--olho-ink-900)`
- `--card`: `var(--olho-paper-50)`
- `--card-foreground`: `var(--olho-ink-900)`
- `--popover`: `var(--olho-paper-50)`
- `--popover-foreground`: `var(--olho-ink-900)`
- `--primary`: `var(--olho-pine-700)`
- `--primary-foreground`: `#FFFFFF`
- `--secondary`: `var(--olho-sage-200)`
- `--secondary-foreground`: `var(--olho-pine-900)`
- `--muted`: `var(--olho-mist)`
- `--muted-foreground`: `var(--olho-ink-600)`
- `--accent`: `var(--olho-paper-200)`
- `--accent-foreground`: `var(--olho-ink-900)`
- `--destructive`: `var(--olho-clay-600)`
- `--border`: `var(--olho-line)`
- `--input`: `var(--olho-line)`
- `--ring`: `var(--olho-pine-700)`
- `--radius`: `0.75rem` (12px base)
- `--sidebar`: `var(--olho-pine-900)`
- `--sidebar-foreground`: `#FFFFFF`
- `--sidebar-primary`: `var(--olho-sage-200)`
- `--sidebar-primary-foreground`: `var(--olho-pine-950)`
- `--focus-ring`: `rgb(31 107 73 / 0.36)`

#### Paleta de Gráficos (`--chart-color-1..6`)
1. `--chart-color-1`: `var(--olho-pine-700)` (#1F6B49) — Receitas / Volume Principal
2. `--chart-color-2`: `var(--olho-sky-600)` (#3F7180) — Clima / Operação Externa
3. `--chart-color-3`: `var(--olho-amber-500)` (#C88A2E) — Atenção / Margem
4. `--chart-color-4`: `var(--olho-clay-600)` (#A9533D) — Despesas / Risco
5. `--chart-color-5`: `#67557D` — Categorias Secundárias
6. `--chart-color-6`: `var(--olho-sage-500)` (#719B78) — Vegetação / Rebanho

#### Regras de Contraste e Acessibilidade (WCAG 2.1 AA)
1. **Regra de Texto**: Texto principal deve usar `--olho-ink-900` em superfícies de papel e `#FFFFFF` em superfícies pine.
2. **Proibição de Amber/Clay Claro**: Amber (`--olho-amber-500`) e clay (`--olho-clay-600`) nunca devem ser renderizados como texto corrido de 12-14px sobre branco sem escurecimento (ex.: `#70430A` para aviso e `#752F22` para erro).
3. **Cor Não é Sinal Único**: Todo estado semântico deve ser acompanhado de texto explicativo, ícone descritivo ou padrão tátil.
4. **Proibição de Gradientes**: Proibido uso de gradientes em texto, botões de ação ou séries de dados.

#### Classes Legadas Proibidas e Mapeamento de Eliminação

| Classe Legada Proibida | Token / Classe OLHO de Substituição | Justificativa / Destino |
|------------------------|-------------------------------------|--------------------------|
| `stone-300`, `stone-400`, `stone-500` | `text-[var(--olho-ink-600)]` ou `text-olho-ink-600` | Elimina cinza genérico de template; unifica com tinta vegetal |
| `stone-100` | `bg-[var(--olho-mist)]` ou `bg-olho-mist` | Fundo neutro do sistema |
| `emerald-400`, `emerald-500` | `text-[var(--olho-pine-700)]` ou `bg-olho-pine-700` | Elimina verde genérico do Tailwind; fixa identidade Pine OLHO |
| `emerald-950` | `bg-[var(--olho-pine-900)]` ou `bg-[var(--olho-pine-950)]` | Superfícies profundas de marca |
| `red-50`, `red-400`, `red-500`, `red-600`, `red-700`, `red-800` | `bg-[var(--olho-clay-600)]/10`, `text-[var(--olho-clay-600)]`, `border-[var(--olho-clay-600)]` | Substitui vermelho padrão por Argila (Clay), cor mineral de alerta agro |
| `purple-500`, `violet-700` | `text-[var(--olho-clay-600)]`, `--chart-color-5` | Remove estética de IA cyberpunk/futurista |
| `zinc-*` | `text-[var(--olho-ink-*)]`, `bg-[var(--olho-paper-*)]` | Elimina cinzas neutros de SaaS comum |
| Variáveis antigas: `--verde`, `--cinza`, `--creme`, `--terra`, `--dourado` | Variáveis semânticas `--olho-*` | Remoção do sistema legado Gen 1/Gen 2 de `stylesheets/variables.css` |

---

### 2.2 Sistema Tipográfico

O OLHO utiliza uma família tipográfica unificada e disciplinada por papéis funcionais rigorosos (`DESIGN.md` §5 e `docs/TYPOGRAPHY_GUIDELINES.md`).

#### As Três Tipografias e suas Funções

1. **Geist Sans (`--font-geist`)**:
   - **Papel**: A voz operacional do OLHO.
   - **Uso**: Corpo de texto, formulários, botões, navegação, títulos de tela, diálogos e leitura contínua.
   - **Font-feature-settings**: `"cv02", "cv03", "cv04", "cv11", "tnum"`.
2. **Fraunces (`--font-fraunces`)**:
   - **Papel**: Assinatura editorial e pausa de marca.
   - **Uso Estrito**: Logo OLHO, hero de marketing, cabeçalhos editoriais da homepage e títulos de acolhimento ("Olá, Gestor").
   - **Proibição Absoluta**: NUNCA utilizar em tabelas, inputs, formulários, filtros ou itens de navegação.
3. **IBM Plex Mono (`--font-mono`)**:
   - **Papel**: Instrumentação e dados de conferência.
   - **Uso**: Códigos de NF, chaves de acesso (44 dígitos), coordenadas geográficas (lat/lon), timestamps ISO, valores numéricos comparáveis, identificadores de animais e hash criptográfico.
   - **Proibição**: NUNCA utilizar como ornamento estético estilo "terminal hacker".

#### Escala Tipográfica (Desktop vs. Mobile)

| Papel | Tamanho Desktop | Tamanho Mobile | Line-Height | Peso / Casing | Observações |
|-------|-----------------|----------------|-------------|---------------|-------------|
| **Hero de Marca** | `clamp(2.75rem, 5vw, 5rem)` | `2.5rem` | 1.15 | Fraunces, 600 | 2–4 linhas, largura controlada |
| **H1 de Aplicação** | `2.25rem` (36px) | `1.75rem` (28px) | 1.25 | Geist Sans, 600, Sentence case | Nunca caixa alta; expressa estado |
| **H2 de Seção** | `1.75rem` (28px) | `1.4rem` (22px) | 1.3 | Geist Sans, 600, Sentence case | Abre uma ideia ou bloco, não um card |
| **H3 de Card / Bloco** | `1.125rem` (18px) | `1.0rem` (16px) | 1.35 | Geist Sans, 600 | Cabeçalhos de widgets |
| **Corpo (Body)** | `1rem` (16px) | `1rem` (16px) | 1.5 – 1.65 | Geist Sans, 400 | Altíssima legibilidade |
| **Corpo Pequeno / Meta** | `0.875rem` (14px) | `0.875rem` (14px) | 1.4 | Geist Sans, 400 | Descrições secundárias |
| **Kicker / Label** | `0.75rem` (12px) | `0.75rem` (12px) | 1.3 | Geist Sans, 700, tracking +0.08em | Caixa alta moderada para rótulos curtos |
| **Métrica de Destaque** | `1.75rem – 2.75rem` | `1.5rem – 2.0rem` | 1.1 | IBM Plex Mono / Geist, 700 | Tabular numbers (`tabular-nums`) |

#### Regra Mandatória de Casing
- **Sentence Case Obrigatório**: Todas as frases, títulos de página, botões e mensagens no aplicativo autenticado usam caixa baixa de sentença (ex.: "Lançar nota fiscal", "Veja o que mudou na fazenda", "Exportar relatório CSV").
- **Exceções Estritas**:
  1. A marca "OLHO".
  2. Siglas técnicas (CAR, ITR, CCIR, NF-e, CPF, CNPJ, SEFAZ, BRL, BDI, GPS).
  3. Rótulos de grupo da sidebar (`docs/TYPOGRAPHY_GUIDELINES.md` §2): `PRINCIPAL`, `OPERAÇÕES E CAMPO`, `INTELIGÊNCIA AGRO`, `GESTÃO E SISTEMA`.

---

### 2.3 Inventário de Primitivos e Matriz de Estados

Todos os primitivos em `components/ui/` devem implementar a matriz completa de estados:

| Componente | Variantes | Estados Obrigatórios | Acessibilidade / Teclado | Mobile / Modo Campo |
|------------|-----------|----------------------|--------------------------|---------------------|
| **Button** (`button.tsx`) | `default` (Pine 700), `outline`, `secondary` (Sage 200), `ghost`, `destructive` (Clay 600), `link` | Default, Hover, Focus-visible, Active (pressed: `translate-y-px`), Disabled, Loading (`isLoading`, spinner `Loader2`, `aria-busy="true"`) | `role="button"`, `focus-visible:ring-3 focus-visible:ring-[var(--focus-ring)]/50`, ativação com `Enter`/`Space` | Alvo de toque mínimo: 44px (`min-h-11`), no Modo Campo: `min-height: 48px` |
| **Input** (`input.tsx`) | Default, Password (toggle Eye/EyeOff), com addonLeft/Right | Default, Focus, Error (`aria-invalid="true"` + Clay border), Disabled (`disabled:opacity-50 disabled:bg-[var(--olho-mist)]`), Preenchido | `label` vinculado por `htmlFor`, erro anunciado por `aria-describedby` para `<p role="alert">` | `min-h-11` (44px), Modo Campo `min-height: 48px`, font-size 16px (evita zoom no iOS) |
| **Select** (`select.tsx`) | Nativo customizado com Chevron | Default, Focus, Error, Disabled, Placeholder desabilitado | `aria-invalid`, `aria-describedby`, label com `htmlFor`, navegação com setas | Altura mínima `min-h-11`, setas de toque amplas |
| **Dialog / Modal** (`dialog.tsx`) | `sm`, `md`, `lg`, `xl`, `2xl` | Aberto, Fechado, Animação de entrada (`fadeIn` / `slideUp`), Transição de saída | `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, fechamento com tecla `Escape`, aprisionamento de foco (focus trap) e retorno ao disparador | Largura total com margem de 16px no mobile, rolagem interna protegida |
| **Table** (`table.tsx`) | Densa, com `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableEmpty` | Default, Hover de linha, Vazio (`TableEmpty`), Ordenação | Cabeçalhos com `scope="col"`, `caption` contextual, valores numéricos alinhados à direita com `tabular-nums` | Rolagem horizontal assistida (`overflow-x-auto`), resumo textual de linhas no mobile |
| **Badge** (`badge.tsx`) | `default`, `secondary`, `success`, `warning`, `destructive`, `info`, `outline` | Com ou sem indicador pontual (`dot`), tamanhos `sm` e `md` | `role="status"`, contraste WCAG AA validado, ponto visual usa `aria-hidden="true"` | Pill compacta, não truncar texto |
| **Tooltip** (`tooltip.tsx`) | Posições: `top`, `bottom`, `left`, `right` | Oculto, Visível com atraso (delay padrão 200ms), Foco | `role="tooltip"`, disparado por hover ou foco de teclado (`onFocus`), `aria-describedby` | Oculto ou substituído por clique no mobile/touch |
| **Tabs** (`tabs.tsx`) | Lista de abas horizontais com triggers e panels | Selecionado, Não selecionado, Foco-visível, Hover, Desabilitado | `role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`, navegação por teclado (`ArrowLeft`/`ArrowRight`) | Scroll horizontal quando o número de abas exceder o viewport |
| **Skeleton** (`skeleton.tsx`) | `text`, `circular`, `rectangular`, `card` | Pulso suave (`animate-pulse`), fundo `--olho-mist` | `aria-hidden="true"`, `aria-busy="true"` | Mantém dimensões proporcionais do layout real |
| **Toast** (`toast.tsx`) | `success`, `error`, `warning`, `info` | Entrada (`slideUp`), Visível com timer, Fechamento manual (botão `X`), Acúmulo | `role="status"`, `aria-live="polite"` (erros `aria-live="assertive"`), botão de fechar acessível | Canto inferior direito no desktop, largura total inferior no mobile |
| **Alert** (`alert.tsx`) | `default`, `info`, `success`, `warning`, `destructive` | Estado estático, com ícone correspondente e título/descrição | Erro usa `role="alert"` e `aria-live="assertive"`; outros usam `role="status"` | Borda e fundo com contraste suave |
| **Card** (`card.tsx`) | `default`, `elevated`, `outline`, `interactive` | Default, Hover (interactive: `-translate-y-0.5` + borda pine-600), Focus | Borda clara para dados (`border-[var(--olho-line)]`), sombra suave para sobreposição | Padding responsivo `p-5 sm:p-6` |

---

## 3. R2: Fatia Vertical "Dashboard → Financeiro → Lançar NF"

A jornada prioritária do OLHO demonstra a conexão ininterrupta:
$$\text{Dashboard (Visão Macro)} \longrightarrow \text{Financeiro (Livro e Fluxo)} \longrightarrow \text{Lançar NF (Ingestão Operacional)}$$

### 3.1 Contratos dos 9 Componentes Proprietários

#### 1. Pulse Header
- **Definição**: Cabeçalho contextual que abre a superfície com título operacional, fazenda ativa e status da leitura.
- **Props / Contrato TypeScript**:
  ```typescript
  interface PulseHeaderProps {
    eyebrow: string;      // Ex: "Pulso de campo · hoje"
    title: string;        // Ex: "Veja o que mudou em Fazenda Santa Luzia"
    context: string;      // Ex: "Uma leitura contínua da operação para decidir o próximo movimento com segurança."
    action?: {
      href: string;
      label: string;
      icon?: LucideIcon;
    };
  }
  ```
- **Comportamento**: Alinha à esquerda título e contexto com tipografia Geist Sans 600; à direita renderiza a ação primária contextual com fundo `--olho-pine-700`.

#### 2. Decision Strip
- **Definição**: Faixa horizontal sintética que destaca um alerta prioritário, sua causa raiz, o impacto na fazenda e uma ação de resolução imediata.
- **Props / Contrato TypeScript**:
  ```typescript
  interface DecisionStripProps {
    title: string;                                          // O que aconteceu
    cause: string;                                          // Causa identificada
    impact: string;                                         // Consequência prática na fazenda
    actionLabel: string;                                    // Rótulo do botão/link
    actionHref: string;                                     // Destino para resolução
    tone?: 'healthy' | 'attention' | 'risk';               // Tom semântico
  }
  ```
- **Comportamento**: Fundo suave com borda de 1px na cor do tom; ícone contextual (`CheckCircle2`, `Info` ou `CircleAlert`); impacto destacado com separador vertical; botão com fundo `white/75` hover `white`.

#### 3. Horizon Timeline (& HorizonPoint)
- **Definição**: Representação da Linha de Horizonte proprietária conectando passado → presente → próxima ação ou etapas de um processo.
- **Props / Contrato TypeScript**:
  ```typescript
  interface HorizonTimelineProps {
    children: React.ReactNode;
    label?: string; // aria-label (padrão: "Linha de horizonte")
  }

  interface HorizonPointProps {
    label: string;             // Ex: "1 · Arquivo", "Agora", "Ação"
    children: React.ReactNode; // Descrição da etapa
    active?: boolean;          // Indicador de ponto corrente
  }
  ```
- **Comportamento**: Linha horizontal subjacente conectando círculos concêntricos (`bg-[var(--olho-pine-700)]` quando ativo; `bg-[var(--olho-sage-500)]` quando inativo).

#### 4. Field Ledger
- **Definição**: Tabela contábil e fiscal de alta densidade, escaneável e auditável para NFs, pagamentos e conciliações.
- **Props / Contrato TypeScript**:
  ```typescript
  interface FieldLedgerProps {
    farmId: string;
    entries: FinancialEntry[];
    onFilterChange?: (filters: LedgerFilters) => void;
    onExportCSV?: () => void;
    onDeleteEntry?: (id: string) => Promise<void>;
  }
  ```
- **Comportamento**: Números tabulares monospaçados (`IBM Plex Mono`), receitas em `--olho-pine-700` (+), despesas em `--olho-clay-600` (-), busca instantânea, filtro por tipo (Todos / Despesas / Receitas), paginação e exportação CSV com UTF-8 BOM.

#### 5. Signal Tile
- **Definição**: Métrica fundamental em card de proporção controlada, sempre acompanhada de valor numérico, unidade, período e interpretação textual.
- **Props / Contrato TypeScript**:
  ```typescript
  interface SignalTileProps {
    label: string;                                             // Rótulo (Kicker)
    value: React.ReactNode;                                    // Número com unidade tabular
    detail: string;                                            // Interpretação ("Receitas R$ X · Despesas R$ Y")
    tone?: 'healthy' | 'attention' | 'risk' | 'context';       // Condição
    icon: LucideIcon;                                          // Ícone representativo
    href?: string;                                             // Link navegável opcional
  }
  ```
- **Comportamento**: Borda esquerda de destaque (2px), fundo card, hover sutil com borda pine-700. Nunca exibe número isolado sem contexto explicativo.

#### 6. Farm Context Switcher
- **Definição**: Seletor contextual de fazenda ativa, garantindo isolamento multitenant transparente sem perda da rota atual.
- **Props / Contrato TypeScript**:
  ```typescript
  interface FarmSwitcherProps {
    farms: Farm[];
    currentFarm: Farm | null;
    onSwitchFarm?: (farmId: string) => Promise<void>;
  }
  ```
- **Comportamento**: Fundo escuro translúcido com ícone de Trator/Fazenda; aciona `switchFarmAction` via server action com cookie `olho_active_farm_id` e dispara `router.refresh()`.

#### 7. Evidence Panel
- **Definição**: Painel de comprovação empírica do dado exibido, rastreando a fonte original, data/hora da leitura e link para o registro auditável.
- **Props / Contrato TypeScript**:
  ```typescript
  interface EvidencePanelProps {
    source: string;            // Origem: "cadastro OLHO", "serviço meteorológico", "SEFAZ", "balança"
    timestamp?: string;        // Data/hora da última sincronização
    children: React.ReactNode; // O fato observado
    href?: string;             // Link para o registro completo
  }
  ```
- **Comportamento**: Fundo `--olho-mist`, ícone de arquivo com cor Sky 600, tipografia técnica para a fonte.

#### 8. Copilot Answer
- **Definição**: Bloco de interpretação sintética e orientada à decisão; nunca encena conversação humana genérica.
- **Props / Contrato TypeScript**:
  ```typescript
  interface CopilotAnswerProps {
    answer: string;                                           // Síntese de 1–3 frases com dados verificáveis
    confidence: 'high' | 'medium' | 'insufficient_data';       // Grau de certeza algorítmica
    sources: string[];                                        // Registros reais utilizados
    action?: {
      href: string;                                           // Rota para conferência
      label: string;                                          // Ação acionável
    };
  }
  ```
- **Comportamento**:
  - `high`: "Alta confiança", indica lançamentos e base completa.
  - `medium`: "Confiança moderada", recomenda validação de categorias.
  - `insufficient_data`: "Dados insuficientes", recusa qualquer prescrição e orienta o cadastro de pelo menos 3 notas ou dados adicionais.

#### 9. Quiet Empty State
- **Definição**: Estado neutro, sóbrio e honesto quando não há dados cadastrados; proíbe ilustrações decorativas ou mascotes animados.
- **Props / Contrato TypeScript**:
  ```typescript
  interface QuietEmptyStateProps {
    title: string;       // O que está ausente ("Nenhum lançamento ainda")
    description: string; // Por que importa e o que o sistema espera
    action?: {
      href: string;      // Destino do primeiro cadastro
      label: string;     // Rótulo da ação
    };
  }
  ```
- **Comportamento**: Borda tracejada suave (`border-dashed border-[var(--olho-line)]`), fundo card, tipografia clara e botão direto para a ação de desbloqueio.

---

### 3.2 Requisitos de Dados Reais do Backend Supabase

1. **Proibição de Dados Fictícios / Mocks**:
   - É estritamente proibido exibir métricas, hectares, valores financeiros, saldos ou lotes inventados em produção ou demonstração.
   - Toda renderização deve partir de serviços reais instanciados com o cliente Supabase autenticado:
     - `FinanceService`: `getFinancialSummary(farmId)`, `loadFinancialLedger(farmId)`.
     - `HerdService`: `loadHerd(farmId)`, `calculateHerdMetrics(animals, hectares)`.
     - `DocumentsService`: `loadDocuments(farmId)`.
     - `WeatherService`: `fetchWeather({ latitude, longitude, city, state })`.
     - `TenantService`: `getTenantContext(preferredFarmId)`.
2. **Comportamento de Ausência de Dados (Zero-State)**:
   - Se a fazenda não tiver lançamentos: `QuietEmptyState` no Dashboard e no Financeiro.
   - Se a fazenda não tiver coordenadas: `SignalTile` de clima exibe "—" com detalhe "Adicione coordenadas para consultar o clima".
   - Se a fazenda não tiver animais: `SignalTile` exibe "—" com detalhe "Registre animais para acompanhar o lote".

---

### 3.3 Requisitos e Ciclo de Vida dos Testes Autonoma (`/api/autonoma`)

Conforme mandatado em `c:\OLHO\AGENTS.md` e `IMPLEMENTATION.md`:
- **Endpoint**: `/api/autonoma/route.ts` utilizando `@autonoma-ai/server-web` e `@autonoma-ai/sdk`.
- **Autenticação de Teste**: Assinatura criptográfica usando `process.env.AUTONOMA_SHARED_SECRET` e `process.env.AUTONOMA_SIGNING_SECRET`.
- **Factories Obrigatórias** (`lib/autonoma/factories.ts`):
  1. `User` + trigger do Supabase Auth (`profiles`).
  2. `Organization` (via trigger).
  3. `Farm` (via `TenantService.createFarm`).
  4. `FarmMember` e `RoleBinding` (papéis do sistema).
  5. `Party` (fornecedor/cliente).
  6. `FinanceCategoryItem` (via `FinanceService.saveCustomItem`).
  7. `FinancialEntry` e `FinancialEntryItem` (via `FinanceService.createFinancialEntry`).
  8. `Animal` (via `HerdService.saveAnimal`).
  9. `Document` (via `DocumentsService.saveDocument`).
  10. `FarmArea` (via `FarmAreasService.saveArea`, com GeoJSON WGS84).
  11. `Subscription` e `SubscriptionEvent` (via webhook/trigger).
- **Ciclo de Vida do Teste E2E**:
  $$\text{Create (provisionamento real)} \longrightarrow \text{Browser Scenarios (teste em Next.js)} \longrightarrow \text{Teardown (remoção estrita por org)}$$
- **Regra Mandatória**: Qualquer alteração em modelos, schemas ou código de criação exige atualizar a factory e receita correspondente (`~/.autonoma/c-olho/recipe.json`) e revalidar o endpoint `/api/autonoma`.

---

## 4. R3: Assets e Integração de Design

### 4.1 Especificações das Imagens Editoriais

As imagens editoriais são fotografias documentais de trabalho rural real no Brasil (`DESIGN.md` §20 e `public/assets/olho/editorial/README.md`).

#### Diretrizes de Arte e Direção
- **Cena**: Pessoas trabalhando, gestores conferindo documentos, tablets/computadores em mesas de apoio na fazenda, ambiente de escritório ou galpão operacional, luz natural, texturas reais de madeira, metal e papel.
- **Proporções Padronizadas**:
  1. `16:9` (`1920 × 1080`): Hero amplo desktop, faixas de abertura editorial.
  2. `4:5` (`1080 × 1350`): Editorial vertical para mobile/tablet.
  3. `1:1` (`1080 × 1080`): Cards sociais, destaques compactos e avatares.
- **Proibições Estritas**:
  - Sem pôr do sol genérico de banco de imagens.
  - Sem drones abstratos sobrevoando plantação vazia.
  - Sem trabalhadores posando de braços cruzados para a câmera.
  - Sem texto legível gerado na imagem.
  - Sem interfaces ou dashboards fictícios gerados artificialmente.
  - Sem logos, números de hectare inventados ou efeitos cyberpunk (neon, holograma).
- **Governança no Diretório `public/assets/olho/editorial/`**:
  - Cada imagem deve possuir entrada correspondente em `public/assets/olho/editorial/registry.json`.
  - Campos mandatórios: `prompt`, `surface`, `proportion`, `dimensions`, `origin`, `license`, `altText`, `createdAt`.
  - Alt text em português detalhado e descritivo (ex.: *"Gestor rural conferindo documento fiscal em mesa de escritório de fazenda, tablet ao lado, luz natural"*).

---

### 4.2 Sistema de Ícones SVG e Geometria

O OLHO utiliza ícones SVG determinísticos com características geométricas padronizadas (`public/assets/olho/icons/README.md`):

#### Diretrizes Geométricas
- **Canvas Base**: `24 × 24` pixels.
- **Espessura do Traço (Stroke)**: `1.75px` ou `2px` constante (`stroke-width="1.75"`).
- **Terminações**: Arredondadas (`stroke-linecap="round" stroke-linejoin="round"`).
- **Preenchimento (Fill)**: `none` (preenchimento sólido apenas para indicação de status/seleção).
- **Acessibilidade**: Sempre com `aria-hidden="true"` quando houver texto adjacente; se for botão de ícone isolado, obrigatório `aria-label`.
- **Proibição**: Proibido uso de emojis decorativos (ex.: 🌾, 🐮, 📈, 👋).

#### Inventário dos 13 Ícones Proprietários Existentes (`public/assets/olho/icons/`)

| # | Ícone | Arquivo SVG | Dimensões / Traço | Superfície de Uso Principal |
|---|-------|-------------|-------------------|-----------------------------|
| 1 | Fazenda | `fazenda.svg` | 24×24, stroke 1.75px | Seletor de fazenda, topbar, dashboard, cadastro de localização |
| 2 | Talhão | `talhao.svg` | 24×24, stroke 1.75px | Mapa inteligente, áreas da propriedade, divisão de pasto |
| 3 | Lote | `lote.svg` | 24×24, stroke 1.75px | Rebanho, manejo zootécnico, pesagem, identificação animal |
| 4 | Caixa | `caixa.svg` | 24×24, stroke 1.75px | Livro financeiro, fluxo de caixa, lançamentos |
| 5 | Documento | `documento.svg` | 24×24, stroke 1.75px | Central de documentos, certidões, contratos, ITR, CAR |
| 6 | Nota Fiscal | `nota-fiscal.svg` | 24×24, stroke 1.75px | Lançar NF, conferência de XML, impostos e fornecedores |
| 7 | Fornecedor | `fornecedor.svg` | 24×24, stroke 1.75px | Cadastro de participantes, compras de insumos, frete |
| 8 | Clima | `clima.svg` | 24×24, stroke 1.75px | Previsão meteorológica, janela de pulverização, Delta T |
| 9 | Rebanho | `rebanho.svg` | 24×24, stroke 1.75px | Controle de gado de corte/leite, categorias, lotação |
| 10 | Mapa | `mapa.svg` | 24×24, stroke 1.75px | Georreferenciamento, perímetros, satélite |
| 11 | Alerta | `alerta.svg` | 24×24, stroke 1.75px | Decision Strip, Attention Center, avisos críticos |
| 12 | Sincronização | `sincronizacao.svg` | 24×24, stroke 1.75px | Topbar, status de conexão (Online / Sincronizando / Offline) |
| 13 | Decisão | `decisao.svg` | 24×24, stroke 1.75px | Copilot Answer, Next Best Action, sugestões de manejo |

---

### 4.3 Integração de Design e Paridade Figma

- **Variáveis do Figma**: Devem refletir exatamente a nomenclatura de tokens do código (`--olho-pine-*`, `--olho-paper-*`, `--olho-sage-*`, etc.).
- **Nomenclatura de Componentes**: Alinhada entre a biblioteca do Figma e o repositório React (`PulseHeader`, `DecisionStrip`, `HorizonTimeline`, `FieldLedger`, `SignalTile`, `FarmContextSwitcher`, `EvidencePanel`, `CopilotAnswer`, `QuietEmptyState`).
- **Status do Figma MCP**: Conforme registrado em `DESIGN.md` §17, o Figma MCP pode não estar ativo nesta sessão; a paridade visual deve ser verificada estritamente quando a integração estiver conectada, sem afirmar paridade por suposição.

---

## 5. Features Discovered (Tabela Exaustiva)

| # | Categoria | Feature | Descrição | Inputs | Outputs | Comportamento de Erro | Descoberto Via |
|---|-----------|---------|-----------|--------|---------|-----------------------|----------------|
| 1 | Fundação | Sistema de Cores OLHO | 16 tokens semânticos base para superfícies, texto e estados rurais | Variáveis CSS em `:root` | Classes Tailwind `olho-*` e variáveis CSS | Fallback de cor em navegadores legados | `DESIGN.md` §4, `globals.css` |
| 2 | Fundação | Mapeamento Shadcn Semântico | Integração dos tokens OLHO com a base de variáveis do Shadcn UI | Tokens OLHO | Variáveis `--background`, `--foreground`, `--primary`, etc. | Valores padrão neutros | `globals.css`, `components.json` |
| 3 | Fundação | Paleta de Gráficos Contábeis | 6 cores temáticas (`--chart-color-1..6`) para barras e fluxos | Dados financeiros / zootécnicos | Cores SVG / CSS de preenchimento | Fallback para Pine 700 | `globals.css`, `financial-charts.tsx` |
| 4 | Fundação | Proibição de Classes Legadas | Banimento de classes Tailwind ad hoc (`stone`, `emerald`, `zinc`, `red`, etc.) | Classes no código TSX | Erro de lint / rejeição em auditoria | Quebra de uniformidade visual | `DESIGN.md` §19, `DESIGN_TOKEN_MIGRATION_TASK.md` |
| 5 | Fundação | Tipografia Três Vozes | Fraunces (marca), Geist Sans (operação) e IBM Plex Mono (dados) | Fontes Google Fonts no RootLayout | Classes `font-display`, `font-sans`, `font-mono` | Fallback para Arial / Georgia / monospace | `DESIGN.md` §5, `app/layout.tsx` |
| 6 | Fundação | Escala Tipográfica e Casing | Regras de Sentence Case e tamanhos proporcionais desktop/mobile | Textos em português | Renderização estruturada | Rejeição por auditoria de acessibilidade | `DESIGN.md` §5, `TYPOGRAPHY_GUIDELINES.md` |
| 7 | Primitivos | Button Primitive | Botão com 7 variantes, estados hover/focus/active/disabled/loading | `variant`, `size`, `isLoading`, `leftIcon`, `rightIcon` | Elemento `<button>` acessível | `aria-invalid`, borda Clay em erro | `components/ui/button.tsx` |
| 8 | Primitivos | Input Field | Campo de entrada com label, erro acessível, helper text e alternância de senha | `label`, `error`, `helperText`, `addonLeft`, `isPassword` | Container com `<input>` e `<p role="alert">` | Destaque borda Clay e anúncio por leitor de tela | `components/ui/input.tsx` |
| 9 | Primitivos | Select Field | Seleção suspensa nativa estilizada com indicador de seta | `options`, `placeholder`, `error`, `label` | `<select>` customizado | Borda Clay e mensagem de erro | `components/ui/select.tsx` |
| 10 | Primitivos | Dialog / Modal | Janela modal com backdrop pine, transição suave e cabeçalho/rodapé | `isOpen`, `onClose`, `title`, `description`, `children` | Overlay fixo com foco retido | Fecha com tecla Escape e clique fora | `components/ui/dialog.tsx` |
| 11 | Primitivos | Table Primitive | Tabela densa estruturada para comparação de dados rurais | `TableHeader`, `TableBody`, `TableRow`, `TableCell` | `<table>` responsiva com scroll | `TableEmpty` quando sem registros | `components/ui/table.tsx` |
| 12 | Primitivos | Badge Indicator | Etiqueta de status com ponto opcional e 9 variantes temáticas | `variant`, `size`, `dot`, `children` | `<span role="status">` estilizado | Variante fallback neutra | `components/ui/badge.tsx` |
| 13 | Primitivos | Tooltip Contextual | Dica suspensa com temporizador e foco acessível | `content`, `position`, `delay`, `children` | Overlay posicionado em hover/foco | Oculto se sem conteúdo | `components/ui/tooltip.tsx` |
| 14 | Primitivos | Tabs Controller | Navegação por abas com suporte controlado/não-controlado | `defaultValue`, `value`, `onValueChange` | `tablist`, `tab`, `tabpanel` | Ignora abas inexistentes | `components/ui/tabs.tsx` |
| 15 | Primitivos | Skeleton Placeholder | Estrutura de carregamento proporcional com pulso sutil | `variant` (text, card, etc.), `width`, `height` | `<div>` com `animate-pulse` | `aria-busy="true" aria-hidden="true"` | `components/ui/skeleton.tsx` |
| 16 | Primitivos | Toast Notification | Notificação flutuante com pilha, auto-dismiss e regiões ARIA | `type`, `title`, `message`, `duration` | Alerta no canto com botão de fechar | Fica retido se `duration: 0` | `components/ui/toast.tsx` |
| 17 | Primitivos | Alert Box | Caixa de mensagem inline com ícone e variantes semânticas | `variant`, `icon`, `children` | `div` com `role="alert"` ou `status` | Variante destructive anuncia via `assertive` | `components/ui/alert.tsx` |
| 18 | Primitivos | Card Container | Painel com variantes `default`, `elevated`, `outline`, `interactive` | `variant`, `children` | `<div>` estilizado com borda suave | Sem sombra pesada | `components/ui/card.tsx` |
| 19 | Fatia Vertical | Pulse Header | Cabeçalho unificado com título operacional e ação primária | `eyebrow`, `title`, `context`, `action` | `<header>` com botão contextual | Ação oculta se indefinida | `components/dashboard/olho.tsx` |
| 20 | Fatia Vertical | Decision Strip | Faixa com alerta, causa raiz, impacto na fazenda e link de ação | `title`, `cause`, `impact`, `actionLabel`, `actionHref` | `<section>` semântica com ícone | Adapta ícone e cor conforme o tom | `components/dashboard/olho.tsx` |
| 21 | Fatia Vertical | Horizon Timeline | Linha de conexão do tempo, dados ou etapas de trabalho | `children` (`HorizonPoint[]`), `label` | Grade horizontal com trilho condutor | Ponto inativo fica atenuado | `components/dashboard/olho.tsx` |
| 22 | Fatia Vertical | Field Ledger | Tabela de lançamentos financeiros densa e auditável | Lançamentos reais do Supabase, filtros | Tabela completa com totais e exportação | Quiet Empty State se sem registros | `financial-ledger-table.tsx` |
| 23 | Fatia Vertical | Signal Tile | Card de sinal com valor, unidade, período e interpretação | `label`, `value`, `detail`, `tone`, `icon`, `href` | Bloco métrico com link opcional | Exibe "—" se dado indisponível | `components/dashboard/olho.tsx` |
| 24 | Fatia Vertical | Farm Context Switcher | Troca de propriedade ativa preservando contexto de rota | Lista de fazendas, fazenda atual | Dropdown com cookie e refresh de servidor | Alerta de fazenda padrão se vazia | `farm-switcher.tsx` |
| 25 | Fatia Vertical | Evidence Panel | Comprovação da origem do dado com fonte, data e link | `source`, `timestamp`, `children`, `href` | Painel estilizado com ícone Sky | Oculta timestamp se ausente | `components/dashboard/olho.tsx` |
| 26 | Fatia Vertical | Copilot Answer | Card de interpretação sintética com citação de fontes | `answer`, `confidence`, `sources`, `action` | Painel com badge de confiança e link | Bloqueia recomendação em `insufficient_data` | `components/dashboard/olho.tsx` |
| 27 | Fatia Vertical | Quiet Empty State | Estado vazio honesto com explicação e botão de primeiro passo | `title`, `description`, `action` | Card com borda tracejada neutra | Botão oculto se sem ação | `components/dashboard/olho.tsx` |
| 28 | Fatia Vertical | Ingestão de NF (XML) | Dropzone com extração de dados fiscais padrão SEFAZ Brasil | Arquivo XML (ou PDF manual) | `ParsedNFeData` para o formulário | Exibe erro amigável se arquivo inválido | `invoice-dropzone.tsx`, `validators.ts` |
| 29 | Fatia Vertical | Formulário de Conferência NF | Conferência contábil com auto-sugestão de 27 categorias rurais | Dados do XML, categorias da fazenda | Registro criado no livro financeiro | Validação com feedback visual em Clay | `invoice-form.tsx`, `categories.ts` |
| 30 | Fatia Vertical | Modo Campo (Field Mode) | Modo de alto contraste e alvos de toque de 48px para uso sob sol | Toggle na topbar, atributo `data-field-mode` | Fundo branco puro, bordas pretas, botões 48px | Mantém estado no `localStorage` | `topbar.tsx`, `globals.css` |
| 31 | Fatia Vertical | Status de Rede Shell | Indicador Online / Sincronizando / Offline na topbar | Eventos `window.online` / `offline` | Ícone Wifi com cor Pine / Amber / Clay | Exibe aviso e mantém dados em cache | `topbar.tsx`, `DESIGN.md` §9 |
| 32 | Fatia Vertical | Busca Global (Cmd+K) | Janela de localização rápida de áreas da operação por teclado | Teclado `Cmd+K` ou `Ctrl+K`, query de busca | Modal de busca com atalhos | Mensagem "Nenhuma área encontrada" | `topbar.tsx` |
| 33 | Fatia Vertical | Autonoma Test Lifecycle | Endpoint e factories para provisionamento e teardown real E2E | Requisições assinadas em `/api/autonoma` | Dados de teste provisionados no Supabase | Erro 401 se assinatura incorreta | `AGENTS.md`, `app/api/autonoma/route.ts` |
| 34 | Assets | Imagem Editorial 16:9 | Fotografia documental de gestor rural conferindo dados | Prompt parametrizado em ImageGen | Arquivo PNG/WebP em `editorial/` | Rejeita fotos com texto ou pose publicitária | `public/assets/olho/editorial/` |
| 35 | Assets | Imagem Editorial 4:5 | Recorte vertical responsivo para mobile/tablet | Prompt / Crop da imagem 16:9 | Arquivo PNG/WebP em `editorial/` | Valida proporção 4:5 e ponto de foco | `public/assets/olho/editorial/` |
| 36 | Assets | Imagem Editorial 1:1 | Recorte quadrado para cards sociais e avatar | Prompt / Crop quadrado | Arquivo PNG/WebP em `editorial/` | Mantém legibilidade em miniatura | `public/assets/olho/editorial/` |
| 37 | Assets | Família de 13 Ícones SVG | Ícones determinísticos em canvas 24×24 com traço 1.75px | Arquivos SVG em `public/assets/olho/icons/` | Ícones renderizáveis inline ou por tag `<img>` | Proíbe emojis ou vetores complexos | `public/assets/olho/icons/README.md` |
| 38 | Assets | Diagrama Linha de Horizonte | Vetor funcional ilustrando conexão de dados | Arquivo `field-horizon.svg` em `diagrams/` | Gráfico vetorial auditável | Não usar como textura de fundo | `public/assets/olho/diagrams/` |
| 39 | Assets | Registro de Governança | Metadados de cada asset em `registry.json` | JSON com prompt, alt text, proporção e licença | Catálogo consultável do produto | Rejeita asset sem alt text | `editorial/registry.json` |
| 40 | Motion | Gramática de Movimento | Três movimentos autorizados (Entrada, Pulso, Expansão) | Motion.dev (`motion/react`) | Transições curtas com easing desacelerado | Respeita `prefers-reduced-motion` | `DESIGN.md` §12, `globals.css` |

---

## 6. Edge Cases (Comportamentos Observados e Mitigações)

| # | Feature | Input / Cenário de Borda | Comportamento Observado / Requisito Estrito |
|---|---------|--------------------------|---------------------------------------------|
| 1 | `PulseHeader` | Fazenda com nome muito longo (ex.: "Fazenda Agropecuária Nossa Senhora Aparecida do Vale do Paranã") | Título quebra em até 2 linhas (`max-w-3xl`) com `leading-tight` sem empurrar o botão de ação para fora do viewport. |
| 2 | `DecisionStrip` | Múltiplos alertas simultâneos (ex.: 2 documentos vencidos e saldo negativo) | Exibe o alerta de maior gravidade (`tone="risk"` sobre `attention`); texto da causa é truncado ou reduzido com `opacity-80`. |
| 3 | `FieldLedger` | Nenhum lançamento financeiro cadastrado na fazenda | Não renderiza tabela vazia crua; aciona `QuietEmptyState` com mensagem orientando importar a primeira NF. |
| 4 | `FieldLedger` | Filtro por busca não encontra nenhum registro compatível | Exibe linha de feedback neutro: *"Nenhum lançamento financeiro encontrado com os filtros selecionados."* |
| 5 | `InvoiceDropzone` | Upload de arquivo PDF em vez de XML | Exibe mensagem de aviso: *"PDF recebido. A extração automática de PDF ainda não está disponível; use o XML da NF-e ou registre os dados manualmente."* |
| 6 | `InvoiceDropzone` | Arquivo XML malformado, corrompido ou sem tags SEFAZ padrão | Validador captura exceção de parsing no `DOMParser` e exibe erro amigável sem quebrar o componente: *"Falha ao processar arquivo XML."* |
| 7 | `InvoiceDropzone` | Arquivo com tamanho superior a 10 MB | Validação em `validateUploadFile` rejeita antes do processamento exibindo erro de limite de tamanho excedido. |
| 8 | `InvoiceForm` | Data atual em renderização híbrida SSR / CSR | Estado `issueDate` é preenchido após a montagem do componente no cliente para evitar erros de hidratação por fuso horário. |
| 9 | `InvoiceForm` | Valor financeiro formatado em pt-BR com vírgula (ex.: "1.450,80") | Parser de moeda converte com segurança para número decimal sem perda de centavos antes de enviar para o Supabase. |
| 10 | `SignalTile` | Fazenda recém-criada sem coordenadas geográficas (lat/lon vazios) | Card de Clima exibe valor "—" e detalhe *"Adicione coordenadas para consultar o clima"*, com link direto para `/dashboard/localizacao`. |
| 11 | `SignalTile` | Resultado financeiro líquido negativo | Métrica exibe valor negativo em destaque com cor Clay (`--olho-clay-600`), mantendo formatação monetária padrão `R$ -X.XXX,XX`. |
| 12 | `CopilotAnswer` | Menos de 3 registros financeiros na fazenda | Resposta adota `confidence: "insufficient_data"`, prefaciada por *"Não há informação suficiente para concluir"*, impedindo qualquer conselho financeiro. |
| 13 | `FarmContextSwitcher` | Produtor com apenas 1 fazenda cadastrada | Exibe card compacto estático com nome da propriedade e ícone de trator, sem abrir dropdown desnecessário. |
| 14 | `FarmContextSwitcher` | Troca rápida de fazenda durante requisição assíncrona pendente | Usa `useTransition` para indicar estado pendente com `opacity-60` e bloqueia cliques concorrentes até a conclusão do refresh. |
| 15 | `Dialog` | Pressionar a tecla `Escape` com modal aberto | Modal fecha imediatamente, destrava a rolagem do `body` (`overflow: unset`) e devolve o foco do teclado para o elemento disparador. |
| 16 | `Dialog` | Navegar com tecla `Tab` dentro do modal | Foco fica aprisionado no container do modal e não escapa para os elementos do background subjacente. |
| 17 | `Topbar` | Usuário perde conexão com a internet (evento `offline`) | Status atualiza instantaneamente para `Offline` com ícone `WifiOff` em Clay 600; ações em cache continuam visíveis. |
| 18 | `Topbar` | Alternância para o Modo Campo (`fieldMode: true`) | DocumentElement recebe atributo `data-field-mode="true"`, forçando fundo branco puro, botões de 48px e texto de altíssimo contraste. |
| 19 | `Autonoma Lifecycle` | Teardown acionado após execução de testes | Remove apenas a organização criada, usuários gerados no teste e IDs exatos, preservando tabelas globais e seeds de sistema. |
| 20 | `Motion` | Usuário com `prefers-reduced-motion: reduce` ativo no sistema operacional | Todas as animações têm duração reduzida para 0.01ms no CSS (`globals.css`), mantendo a transição instantânea e estática. |

---

## 7. Critérios de Aceitação e Definição de Pronto (DoD)

### Critérios para R1 (Fundação e Primitivos)
- [x] Tokens semânticos definidos em `:root` (`app/globals.css`) e estendidos no `tailwind.config.ts`.
- [x] Ausência total de classes legadas (`stone-*`, `emerald-*`, `zinc-*`, `purple-*`, `red-*`) nos componentes refatorados.
- [x] Fontes Fraunces, Geist Sans e IBM Plex Mono carregadas com variáveis dedicadas e aplicadas conforme suas regras funcionais.
- [x] Primitivos (`Button`, `Input`, `Select`, `Dialog`, `Table`, `Badge`, `Tooltip`, `Tabs`, `Skeleton`, `Toast`, `Alert`, `Card`) com estados `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading` e `error` documentados e operáveis.
- [x] Build do Tailwind e `type-check` do TypeScript sem erros.

### Critérios para R2 (Fatia Vertical "Dashboard → Financeiro → Lançar NF")
- [x] 9 componentes proprietários implementados com contratos e props tipados: `PulseHeader`, `DecisionStrip`, `HorizonTimeline`, `FieldLedger`, `SignalTile`, `FarmContextSwitcher`, `EvidencePanel`, `CopilotAnswer`, `QuietEmptyState`.
- [x] Ausência absoluta de mocks, fakes ou valores estáticos fabricados nas telas de Dashboard e Financeiro.
- [x] Exibição íntegra do `QuietEmptyState` com orientação contextual quando não houver dados reais.
- [x] Fluxo de ingestão de NF: Dropzone de XML, validação SEFAZ, preenchimento automático, categorização rural e salvamento no livro financeiro.
- [x] Ciclo Autonoma (`/api/autonoma`) validado e documentado conforme regras em `AGENTS.md`.

### Critérios para R3 (Assets e Integração de Design)
- [x] Imagens editoriais salvas em `public/assets/olho/editorial/` nas proporções `16:9`, `4:5` e `1:1`, com prompt, alt text e metadados no `registry.json`.
- [x] 13 ícones determinísticos SVG validados em `public/assets/olho/icons/` com padrão 24×24, stroke 1.75px, linecap/linejoin round e zero emojis.
- [x] Diagramas funcionais em `public/assets/olho/diagrams/` com alt text e uso justificado por conexão de dados.
- [x] Registro do status de paridade com o Figma documentado.
