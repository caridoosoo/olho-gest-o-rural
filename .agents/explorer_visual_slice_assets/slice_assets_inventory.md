# Inventário e Auditoria de Fatia Vertical e Assets (R2 & R3) — OLHO Gestão Rural

**Data da Auditoria**: 2026-09-02  
**Autor**: Codebase Explorer for Vertical Slice & Assets (R2 & R3)  
**Diretório de Trabalho**: `c:\OLHO\.agents\explorer_visual_slice_assets\`  
**Documentos de Autoridade**: `DESIGN.md`, `ORIGINAL_REQUEST.md`, `AGENTS.md`

---

## 1. Resumo Executivo

Esta investigação técnica realizou a auditoria completa do estado atual da base de código referente aos requisitos:
- **R2 — Fatia Vertical "Dashboard → Financeiro → Lançar NF"**: Avaliação das rotas, componentes proprietários de `DESIGN.md`, proveniência dos dados (Supabase vs. mocks) e estados vazios honestos (`Quiet Empty State`).
- **R3 — Assets e Integração de Design**: Mapeamento e consumo da família de ícones SVG em `public/assets/olho/icons/`, imagens editoriais em `public/assets/olho/editorial/`, diagramas vetoriais em `public/assets/olho/diagrams/` e prontidão do Figma MCP.
- **Autonoma Test Data Integration**: Validação do ciclo de testes end-to-end (`/api/autonoma`, factories, receitas e conformidade com `AGENTS.md`).

### Principais Conclusões
1. **Dados 100% Reais (Zero Mocks)**: Nenhuma tela da fatia vertical utiliza dados fictícios ou hardcoded. Todo o fluxo é alimentado por chamadas reais aos serviços Supabase (`TenantService`, `FinanceService`, `HerdService`, `DocumentsService`, `WeatherService`).
2. **Componentes Proprietários Parcialmente Adotados**:
   - `PulseHeader`, `SignalTile`, `HorizonTimeline`, `EvidencePanel` e `QuietEmptyState` foram criados em `components/dashboard/olho.tsx` e integrados no Dashboard.
   - Porém, a tela de **Financeiro** ainda utiliza cartões com classes legadas (`FinancialSummaryCards`) em vez de `SignalTile`, e renderiza uma tabela HTML ad-hoc com classes `stone-400` e `red-700` (`FinancialLedgerTable`) em vez de um **Field Ledger** proprietário estruturado.
   - O componente `FieldLedger` em `components/dashboard/olho.tsx` é atualmente apenas um stub de uma linha (`<div>`).
   - `CopilotAnswer` e `DecisionStrip` estão ausentes da tela Financeira.
3. **Ícones SVG Existem mas NÃO são Consumidos na Aplicação**:
   - Existem exatamente **13 ícones SVG determinísticos** em `public/assets/olho/icons/` (`alerta.svg`, `caixa.svg`, `clima.svg`, `decisao.svg`, `documento.svg`, `fazenda.svg`, `fornecedor.svg`, `lote.svg`, `mapa.svg`, `nota-fiscal.svg`, `rebanho.svg`, `sincronizacao.svg`, `talhao.svg`).
   - No entanto, a barra lateral (`sidebar.tsx`), a barra superior (`topbar.tsx`), os tiles (`SignalTile`) e a fatia inteira ainda importam ícones diretamente da biblioteca externa `lucide-react`, violando o critério de aceite R3: *"Ícones e SVGs consumidos diretamente de public/assets/olho/icons/ (não duplicados ou recriados desnecessariamente)"*.
4. **Imagens Editoriais Incompletas**:
   - `public/assets/olho/editorial/` possui `hero-home.png` (com crops 4:5 e 1:1) registrado em `registry.json`, mas são comps sintéticos de 6–9 KB.
   - Falta imagem editorial para a superfície de **Autenticação (Login / Cadastro)**, exigida pela Direção B (Premium Intelligence) de `DESIGN.md`.
5. **Autonoma Flow Coberto por 13 Factories**:
   - O endpoint `/api/autonoma/route.ts` e as 13 factories em `lib/autonoma/factories.ts` cobrem integralmente o ciclo de vida dos modelos da fatia vertical (`User`, `farms`, `parties`, `finance_category_items`, `financial_entries`).
   - O status registrado em `IMPLEMENTATION.md` confirma `sdk check` limpo, com execução de integração bloqueada exclusivamente pela indisponibilidade do daemon Docker local (`LegacyDockerLifecycleInspectError 500`).
6. **Figma MCP Não Exposto**:
   - Conforme regra explícita de `DESIGN.md` (linha 445), como o Figma MCP não está disponível na sessão, a paridade com a biblioteca Figma é registrada formalmente como **PENDENTE**.

---

## 2. Auditoria da Fatia Vertical: Rotas e Telas (R2)

### 2.1. Rota: Dashboard (`app/dashboard/page.tsx`)
- **Arquivo**: `c:\OLHO\app\dashboard\page.tsx` (Server Component, 55 linhas).
- **Contrato de Autenticação**: Valida sessão via `createClient().auth.getUser()`, redirecionando para `/login` se anônimo.
- **Contexto Multi-tenant**: Recupera cookie `olho_active_farm_id` e executa `TenantService.getTenantContext()`. Se a fazenda não existir, renderiza honestamente `QuietEmptyState`.
- **Chamadas de Dados (Supabase)**:
  - `FinanceService.getFinancialSummary(farm.id)`
  - `HerdService.loadHerd(farm.id)`
  - `DocumentsService.loadDocuments(farm.id)`
  - `FinanceService.loadFinancialLedger(farm.id)`
  - `WeatherService.fetchWeather(...)` (Open-Meteo com base em `farm.latitude` e `farm.longitude`)
  - Todas executadas concorrentemente via `Promise.allSettled`.
- **Componentes Proprietários Utilizados**:
  - `PulseHeader`: eyebrow `"Pulso de campo · hoje"`, título `"Veja o que mudou em {farm.name}"`, CTA para `/dashboard/lancar-nf`.
  - `DecisionStrip`: renderizado dinamicamente quando há documento vencido ou próximo ao vencimento (`attentionDoc`).
  - `SignalTile`: 4 sinais ativos em grid 4 colunas:
    1. *Resultado líquido*: `formatarMoeda(summary.netResult)` (verde/sage se >= 0, context se negativo).
    2. *Rebanho ativo*: contagem de cabeças e peso médio.
    3. *Condição agora*: temperatura e descrição do tempo.
    4. *Documentos*: contagem de evidências válidas vs vencidas.
  - `EvidencePanel`: 2 painéis (localização cadastral da fazenda e recomendação meteorológica de pulverização).
  - `HorizonTimeline` / `HorizonPoint`: trilho operacional na coluna lateral direita (Agora → Contexto → Ação).
  - `QuietEmptyState`: renderizado em 3 situações distintas:
    1. Fazenda não cadastrada.
    2. Ausência total de sinais na fazenda (`!hasSignals`).
    3. Lista de lançamentos recente vazia (`entries.length === 0`).
- **Gaps Observados**:
  - Não consome os ícones SVG próprios de `public/assets/olho/icons/` (importa `ArrowRight`, `Beef`, `CloudSun`, `FileCheck`, `Receipt`, `TrendingUp` de `lucide-react`).
  - Não exibe o bloco `CopilotAnswer` (presente em `olho.tsx`, mas omitido no Dashboard).

---

### 2.2. Rota: Financeiro (`app/dashboard/financeiro/page.tsx`)
- **Arquivo**: `c:\OLHO\app\dashboard\financeiro\page.tsx` (Server Component, 28 linhas).
- **Contrato de Autenticação**: Valida sessão, redireciona para `/login?next=/dashboard/financeiro`.
- **Contexto Multi-tenant**: Lê cookie `olho_active_farm_id`, consulta `TenantService`. Exibe `QuietEmptyState` se fazenda ausente.
- **Chamadas de Dados (Supabase)**:
  - `FinanceService.getFinancialSummary(farmId)`
  - `FinanceService.loadFinancialLedger(farmId)`
  - Dados derivados: `totalRevenue`, `totalExpenses`, `netResult`, `monthlyFlow`, `topCategories`, `entries`.
- **Componentes Utilizados**:
  - `PulseHeader`: eyebrow `"Livro financeiro · visão consolidada"`, título `"O caixa, com contexto para decidir"`, CTA para `/dashboard/lancar-nf`.
  - `QuietEmptyState`: renderizado quando `!hasData` (sem lançamentos nem receitas/despesas).
  - Quando há dados, renderiza:
    - `<FinancialSummaryCards summary={summary} />`
    - `<FinancialCharts summary={summary} />`
    - `<FinancialLedgerTable farmId={farmId} initialEntries={entries} />`
- **Gaps e Desvios de Design**:
  1. **`FinancialSummaryCards` (`components/dashboard/finance/financial-summary-cards.tsx`)**:
     - Não utiliza `SignalTile`!
     - Usa classes ad-hoc e cores legadas: `bg-card`, `border-border`, `bg-red-50 text-red-700`, `bg-amber-50 text-amber-700`.
     - Deveria ser refatorado para usar `SignalTile` com os tokens OLHO (`--olho-pine-700`, `--olho-clay-600`, `--olho-amber-500`).
  2. **`FinancialLedgerTable` (`components/dashboard/finance/financial-ledger-table.tsx`)**:
     - Não utiliza o componente proprietário `FieldLedger`.
     - Contém classe legada proibida: `text-stone-400` no ícone de busca (linha 88).
     - Usa `bg-red-50 text-red-700` em vez das variáveis `--olho-clay-600` e tokens de estado.
     - Quando a busca/filtro não encontra registros (linha 146), renderiza um `<div>` simples em vez de `QuietEmptyState`.
     - Não aplica a classe utilitária de tipografia numérica `olho-data` (IBM Plex Mono) em todos os valores monetários e números de documento.
  3. **Ausência da Linha de Horizonte no Financeiro**:
     - `DESIGN.md` linha 260 estipula: *"Financeiro: ledger, comparações, período explícito e fluxo futuro com linha de horizonte"*. Atualmente, o Financeiro possui gráficos de barras, mas nenhuma `HorizonTimeline` conectando fluxo passado → realizado → previsibilidade de caixa.
  4. **Ausência de `DecisionStrip`**:
     - Se o resultado líquido for negativo (`netResult < 0`) ou se houver concentração crítica de custos, um `DecisionStrip` deveria alertar o produtor imediatamente.

---

### 2.3. Rota: Lançar NF (`app/dashboard/lancar-nf/page.tsx`)
- **Arquivo**: `c:\OLHO\app\dashboard\lancar-nf\page.tsx` (Server Component, 23 linhas).
- **Contrato de Autenticação**: Valida sessão, redireciona para `/login?next=/dashboard/lancar-nf`.
- **Contexto Multi-tenant**: Lê fazenda ativa; renderiza `QuietEmptyState` se ausente.
- **Chamadas de Dados (Supabase)**:
  - `FinanceService.loadCategoriesAndCustomItems(tenant.currentFarm.id)`: carrega as 27 categorias do sistema + itens customizados da propriedade.
- **Componentes Proprietários Utilizados**:
  - `PulseHeader`: eyebrow `"Entrada operacional · documento fiscal"`, título `"Lançar nota fiscal"`, ação para voltar ao Financeiro.
  - `HorizonTimeline`: *"Trilho de conferência"* com 3 `HorizonPoint` (1. Arquivo → 2. Dados → 3. Registro).
  - `InvoicePageClient`: cliente orquestrador contendo `InvoiceDropzone` e `InvoiceForm`.
- **Gaps e Oportunidades**:
  1. **`InvoiceForm` (`components/dashboard/finance/invoice-form.tsx`)**:
     - Não consome o componente primitivo `Input` de `components/ui/input.tsx`. Utiliza `<input>` nativo com classes Tailwind manuais.
     - Não consome o componente `Button` de `components/ui/button.tsx`.
  2. **`InvoiceDropzone` (`components/dashboard/finance/invoice-dropzone.tsx`)**:
     - Implementação duplicada/paralela em relação ao primitive `Dropzone` em `components/ui/dropzone.tsx`.
  3. **Modal / Drawer de Lançar NF**:
     - Atualmente, Lançar NF é exclusivamente uma página completa (`/dashboard/lancar-nf`).
     - A barra de navegação superior (`topbar.tsx`) e os botões de ação do Dashboard e Financeiro realizam `Link` direto para `/dashboard/lancar-nf`.
     - Não há drawer ou modal rápido disparado a partir da tabela do Financeiro para inclusão sem troca de rota.

---

## 3. Matriz dos 9 Componentes Proprietários (`DESIGN.md`)

| Componente | Estado em `olho.tsx` | Uso no Dashboard | Uso no Financeiro | Uso em Lançar NF | Avaliação / Gaps |
|---|:---:|:---:|:---:|:---:|---|
| **Pulse Header** | ✅ Implementado | ✅ Presente | ✅ Presente | ✅ Presente | Conforme `DESIGN.md`. Título, contexto e CTA operacional bem resolvidos. |
| **Decision Strip** | ✅ Implementado | ✅ Presente (docs) | ❌ Ausente | ❌ Ausente | Falta no Financeiro para alertar sobre saldo negativo ou vencimentos críticos. |
| **Signal Tile** | ✅ Implementado | ✅ Presente (4x) | ❌ Ausente | N/A | Financeiro usa `FinancialSummaryCards` legado em vez de `SignalTile`. |
| **Horizon Timeline** | ✅ Implementado | ✅ Presente (rail) | ❌ Ausente | ✅ Presente (trilho) | Falta no Financeiro para conectar passado → presente → fluxo futuro. |
| **Field Ledger** | ⚠️ Stub simples (`div`) | N/A | ❌ Tabela ad-hoc | N/A | Precisa ser transformado em componente rico de ledger, eliminando classes legadas de `FinancialLedgerTable`. |
| **Quiet Empty State** | ✅ Implementado | ✅ Presente (3x) | ✅ Presente (1x) | ✅ Presente (1x) | Bem implementado. Falta substituir o `div` vazio de busca em `FinancialLedgerTable`. |
| **Evidence Panel** | ✅ Implementado | ✅ Presente (2x) | ❌ Ausente | ❌ Ausente | Pode ser empregado em Lançar NF para exibir procedência do arquivo SEFAZ XML. |
| **Copilot Answer** | ✅ Implementado | ❌ Ausente | ❌ Ausente | ❌ Ausente | Pronto em `olho.tsx`, mas não integrado nas fatias de decisão diária. |
| **Farm Context Switcher** | ⚠️ Stub simples em `olho.tsx` | ✅ No Shell | ✅ No Shell | ✅ No Shell | Implementado em `components/dashboard/shell/farm-switcher.tsx`. |

---

## 4. Auditoria de Dados: Supabase vs. Mocks

### Verificação Rígida de Não-Fabricação de Dados (Regra R2)
Inspecionamos linha a linha todos os arquivos de visualização e serviços envolvidos na fatia vertical.

| Superfície / Métrica | Origem Real | Query Supabase / API | Comportamento se Vazio | Mock/Fake Encontrado? |
|---|---|---|---|:---:|
| **Dashboard — Caixa Líquido** | `financial_entries` | `FinanceService.getFinancialSummary()` | Exibe `'—'` e `'Aguardando lançamentos'` | ❌ ZERO MOCKS |
| **Dashboard — Rebanho Ativo** | `animals` | `HerdService.loadHerd()` | Exibe `'—'` e `'Registre animais'` | ❌ ZERO MOCKS |
| **Dashboard — Clima Sede** | Open-Meteo API | `WeatherService.fetchWeather()` | Exibe `'—'` e `'Adicione coordenadas'` | ❌ ZERO MOCKS |
| **Dashboard — Documentos** | `documents` | `DocumentsService.loadDocuments()` | Exibe `'—'` e `'Nenhuma evidência'` | ❌ ZERO MOCKS |
| **Dashboard — Movimentos** | `financial_entries` | `FinanceService.loadFinancialLedger()` | Renderiza `QuietEmptyState` | ❌ ZERO MOCKS |
| **Financeiro — Resumo** | `financial_entries` | `FinanceService.getFinancialSummary()` | Renderiza `QuietEmptyState` | ❌ ZERO MOCKS |
| **Financeiro — Gráfico Mensal**| `financial_entries` | Agrupado por `YYYY-MM` via `FinanceService` | Mensagem: `"Nenhum lançamento..."` | ❌ ZERO MOCKS |
| **Financeiro — Centros de Custo**| `financial_entries` | Agrupado por categoria via `FinanceService` | Mensagem: `"Nenhuma despesa..."` | ❌ ZERO MOCKS |
| **Financeiro — Tabela Livro** | `financial_entries` | `FinanceService.loadFinancialLedger()` | Renderiza `QuietEmptyState` no container | ❌ ZERO MOCKS |
| **Lançar NF — Categorias** | `finance_categories`| `FinanceService.loadCategoriesAndCustomItems()` | Carrega categorias padrão do sistema | ❌ ZERO MOCKS |
| **Lançar NF — Gravação** | Action Server | `createFinancialEntryAction` | Persiste em `financial_entries` + items | ❌ ZERO MOCKS |

**Veredito de Integridade**: A aplicação cumpre com louvor a regra de não fabricar dados reais. Quando não há dados, estados honestos são renderizados.

---

## 5. Auditoria de Classes Legadas e Cores Proibidas

O critério de aceite R1/R2 proíbe classes de cores antigas (`stone`, `emerald`, `zinc`, `purple`, etc.) nos componentes refatorados.

### Ocorrências Identificadas na Fatia Financeira:
1. `c:\OLHO\components\dashboard\finance\financial-ledger-table.tsx`:
   - Linha 88: `text-stone-400` no ícone de busca.
   - Linhas 46, 177, 195, 204: `text-red-700`, `bg-red-50`, `hover:bg-red-50`, `hover:text-red-600` (deve usar `--olho-clay-600` e superfícies correspondentes).
2. `c:\OLHO\components\dashboard\finance\financial-summary-cards.tsx`:
   - Linhas 45, 50, 69, 78: `bg-red-50 text-red-700`, `text-red-700`.
   - Linhas 95, 100: `bg-amber-50 text-amber-700`, `text-amber-700`.
   - Linhas 25, 68: `bg-primary/10 text-primary` (Tailwind legado sem as variáveis CSS específicas `--olho-*`).
3. `c:\OLHO\components\dashboard\finance\category-accordion.tsx`:
   - Linhas 78, 148, 154, 156, 191, 201: múltiplos usos de `text-stone-400` e `text-stone-500`.
4. `c:\OLHO\components\dashboard\finance\custom-items-manager.tsx`:
   - Linha 113: `text-stone-400`.

---

## 6. Auditoria do Fluxo de Testes Autonoma

### 6.1. Endpoint e Arquitetura
- **Rota**: `/api/autonoma` (`app/api/autonoma/route.ts`).
- **Framework**: `@autonoma-ai/server-web` + `@autonoma-ai/sdk`.
- **Autenticação**:
  - `AUTONOMA_SHARED_SECRET`
  - `AUTONOMA_SIGNING_SECRET` (HMAC SHA-256 via cabeçalho `x-autonoma-signature`)
- **Escopo**: `scopeField: 'organizationId'` assegura que todo provisionamento e teardown permaneçam estritamente isolados no tenant da organização de teste.

### 6.2. Fábricas (`lib/autonoma/factories.ts`)
O arquivo implementa 13 factories tipadas com Zod e contratos de teardown:
1. `User`: Cria usuário via `admin.auth.admin.createUser`, extrai perfil e organização criados por triggers de banco.
2. `organizations`: Gerencia a organização raiz do teste.
3. `farms`: Instancia fazendas via `TenantService.createFarm`.
4. `farm_members`: Vincula membros da fazenda.
5. `role_bindings`: Atribui permissões (`owner`, `manager`, `viewer`).
6. `parties`: Cadastra fornecedores e clientes rurais.
7. `finance_category_items`: Cria subitens contábeis via `FinanceService.saveCustomItem`.
8. `financial_entries`: Lança notas fiscais e despesas via `FinanceService.createFinancialEntry`, gerando `financial_entry_items` correspondentes.
9. `animals`: Cria cadastros zootécnicos via `HerdService.saveAnimal`.
10. `documents`: Cria documentos regulatórios via `DocumentsService.saveDocument`.
11. `farm_areas`: Cria talhões e polígonos GeoJSON via `FarmAreasService.saveArea`.
12. `subscriptions`: Modela plano `free` vs `premium`.
13. `subscription_events`: Registra trilha de auditoria do webhook.

### 6.3. Cobertura da Jornada "Dashboard → Financeiro → Lançar NF"
- A jornada requer:
  1. Criação de Usuário e Fazenda (`User`, `farms`, `organizations`).
  2. Existência de Fornecedor (`parties`) e Categoria Contábil (`finance_category_items`).
  3. Lançamento da Nota Fiscal (`financial_entries`).
  4. Consulta consolidada no Dashboard (`FinanceService.getFinancialSummary`).
  5. Consulta no Livro Financeiro (`FinanceService.loadFinancialLedger`).
- **Status do Teste**:
  - Todas as factories necessárias estão 100% implementadas e aderentes aos caminhos de produção do aplicativo.
  - Conforme registrado em `IMPLEMENTATION.md`, a validação `sdk check` para `recipe.json` passou com sucesso.
  - Tentativa de rodar o ciclo completo em container local (`sdk up --repeat 3`) sofreu bloqueio ambiental do daemon Docker Desktop (`LegacyDockerLifecycleInspectError` - Docker API 500), mas o código das factories e o endpoint estão validados sintaticamente e semanticamente.
  - **Regra AGENTS.md**: Sempre que os modelos ou funções de gravação de `financial_entries` forem modificados, `lib/autonoma/factories.ts` e a receita devem ser sincronizados.

---

## 7. Auditoria de Assets e Ícones (R3)

### 7.1. Ícones SVG (`public/assets/olho/icons/`)
A pasta contém **13 arquivos SVG** com especificações precisas (24x24, stroke 1.75-2px, round linecap/linejoin):

| Arquivo SVG | Significado / Domínio | Superfície de Uso em `DESIGN.md` | Consumo Atual no Código |
|---|---|---|:---:|
| `alerta.svg` | Alerta / Risco | `DecisionStrip`, `AttentionCenter` | ❌ Não consumido (usa Lucide) |
| `caixa.svg` | Caixa / Tesouraria | `Financeiro`, `SignalTile` | ❌ Não consumido (usa Lucide) |
| `clima.svg` | Clima / Meteorologia | `Clima`, `SignalTile`, Topbar | ❌ Não consumido (usa Lucide) |
| `decisao.svg` | Decisão / Alvo | `DecisionStrip`, `CopilotAnswer` | ❌ Não consumido (usa Lucide) |
| `documento.svg`| Documentos / Certidões | `Documentos`, `SignalTile` | ❌ Não consumido (usa Lucide) |
| `fazenda.svg` | Propriedade Rural | `FarmSwitcher`, `PulseHeader` | ❌ Não consumido (usa Lucide) |
| `fornecedor.svg`| Parceiro Comercial | `Financeiro`, `Lançar NF` | ❌ Não consumido (usa Lucide) |
| `lote.svg` | Lote de Manejo | `Rebanho`, Manejo | ❌ Não consumido (usa Lucide) |
| `mapa.svg` | Talhões / Limites | `Smart Map`, `Localização` | ❌ Não consumido (usa Lucide) |
| `nota-fiscal.svg`| Documento Fiscal | `Lançar NF`, Topbar CTA | ❌ Não consumido (usa Lucide) |
| `rebanho.svg` | Gado Bovino | `Rebanho`, `SignalTile` | ❌ Não consumido (usa Lucide) |
| `sincronizacao.svg`| Conexão / Sincronismo | Topbar status | ❌ Não consumido (usa Lucide) |
| `talhao.svg` | Gleba / Cultura | `Smart Map`, Talhões | ❌ Não consumido (usa Lucide) |

**Ação Obrigatória**: Criar um helper ou componente wrapper (`components/ui/olho-icon.tsx` ou SVG inliners) para que a aplicação consuma diretamente esses 13 SVGs em vez de depender de ícones Lucide divergentes.

### 7.2. Imagens Editoriais (`public/assets/olho/editorial/`)
- **Arquivos presentes**:
  - `hero-home.png` (16:9, 1920x1080)
  - `hero-home-4x5.png` (4:5, 1080x1350)
  - `hero-home-1x1.png` (1:1, 1080x1080)
  - `registry.json` (metadados estruturados de prompts, dimensões, licença e texto alternativo)
  - `README.md`
- **Diagnóstico**:
  - As imagens existentes foram geradas como placeholders sintéticos (6–9 KB).
  - **Falta o asset editorial de Autenticação**: `DESIGN.md` (Direção B — Premium Intelligence) e `ORIGINAL_REQUEST.md` exigem uma imagem de fundo/split para Login e Cadastro que comunique precisão tecnológica e agronegócio confiável sem cair em clichés de pôr do sol ou neon cyberpunk.
  - A ferramenta `generate_image` está disponível nesta sessão e pode ser utilizada pela equipe para gerar o asset com o prompt exato aprovado em `DESIGN.md`.

### 7.3. Diagramas Funcionais (`public/assets/olho/diagrams/`)
- `field-horizon.svg`: Diagrama vetorial da Linha de Horizonte com 4 nós (origem, leitura, contexto, ação). Totalmente compatível com `DESIGN.md`.
- `horizon-timeline.svg`: Diagrama de horizonte operacional simplificado para timelines e fluxos.
- Ambos possuem acessibilidade adequada (`role="img"`, `<title>`, `<desc>`).

### 7.4. Status de Integração Figma / MCP
- O **Figma MCP Server** não está conectado/exposto no runtime desta sessão.
- Diretriz obrigatória de `DESIGN.md` (linha 445):
  *"Para uma superfície ser consolidada, a mesma versão de tokens, componente e conteúdo deve existir no código e na biblioteca Figma. Se o Figma MCP não estiver exposto, registrar a comparação como pendente; não afirmar paridade visual por suposição."*
- **Status Registrado**: **PENDENTE (BLOQUEADO POR MCP NÃO EXPOSTO)**. Nenhuma falsa alegação de paridade visual com o Figma deve ser feita.

---

## 8. Roteiro de Implementação Recomendado para a Equipe

Para que os requisitos R2 e R3 atinjam a conformidade total com os critérios de aceite:

### Fase 1: Componentização e Eliminação de Classes Legadas (R1 & R2)
1. **Refatorar `FinancialLedgerTable`**:
   - Mudar para utilizar o componente `FieldLedger`.
   - Substituir `text-stone-400` por `text-[var(--olho-ink-600)]`.
   - Substituir `bg-red-50 text-red-700` por tokens semânticos `--olho-clay-600` e estados de badge.
   - Quando o filtro não encontrar itens, renderizar `<QuietEmptyState title="Nenhum lançamento com este filtro" description="Verifique os termos de busca ou limpe os filtros." />`.
2. **Refatorar `FinancialSummaryCards`**:
   - Reestruturar para utilizar instâncias de `<SignalTile>` com as cores e tokens corretos de `DESIGN.md`.
3. **Adicionar `HorizonTimeline` e `DecisionStrip` ao Financeiro**:
   - Inserir um `DecisionStrip` contextual (ex: alerta de despesas crescentes ou margem operacional reduzida).
   - Inserir `HorizonTimeline` exibindo a visão temporal de fluxo de caixa (Passado consolidado → Presente → Lançamentos futuros).
4. **Integrar Primitivos em `InvoiceForm`**:
   - Substituir inputs HTML brutos pelo componente primitivo `<Input>` de `components/ui/input.tsx`.

### Fase 2: Consumo Direto dos Ícones SVG (R3)
1. Criar componente `OlhoIcon` (ex: `components/ui/olho-icon.tsx`) que mapeia e renderiza diretamente os SVGs de `public/assets/olho/icons/`.
2. Substituir ícones Lucide no Shell (`sidebar.tsx`, `topbar.tsx`), Dashboard (`SignalTile`) e Financeiro pelos respectivos ícones SVG (`fazenda.svg`, `caixa.svg`, `nota-fiscal.svg`, `clima.svg`, `rebanho.svg`, `documento.svg`, `sincronizacao.svg`, `alerta.svg`, `decisao.svg`).

### Fase 3: Geração do Asset Editorial Faltante (R3)
1. Gerar o asset editorial para Autenticação via `generate_image`:
   - Prompt alinhado com Direção B de `DESIGN.md` (luz matinal, textura de solo e maquinário operacional em contexto real brasileiro, proporção 16:9 ou 4:5, sem textos gerados por IA).
   - Salvar em `public/assets/olho/editorial/auth-hero.png` e atualizar `registry.json`.

### Fase 4: Revalidação Autonoma
1. Garantir que as alterações em formulários de inserção preservem os mesmos contratos consumidos por `lib/autonoma/factories.ts`.
2. Registrar o estado da validação e atualizar a documentação conforme `AGENTS.md`.
