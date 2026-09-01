# OLHO Full Product UI/UX Redesign Blueprint — 2026

**Document Type**: UI/UX Architecture & Product Redesign Specification  
**Design Authority**: AAA UI / Product Design Director  
**Target Milestone**: Phase 2A Design-First Checkpoint  
**Scope**: 100% Full Application Surface (12 Core Screens, 4 Modals/Overlays, Shell & Mobile Experience)  

---

## 1. Executive Summary & Design Vision

The OLHO rural management platform redesign elevates the product from a basic operational utility to a **world-class, high-efficiency agribusiness workspace**.

### 1.1 Core Problems in Legacy Architecture
1. **Visual Monotony**: Cluttered monolithic layouts without clear typographic rhythm or hierarchical breathing room.
2. **Disconnected Navigation**: Global state transitions lacked spatial cohesion between screens; farm switching and global search felt fragmented.
3. **Inconsistent States**: Multiple screens lacked explicit empty states, loading skeletons, or accessible validation feedback.
4. **Mobile Ergonomics**: Essential operational tasks (e.g. quick invoice drop, cattle lookup) required multiple taps without mobile-optimized tap targets.

### 1.2 The AAA Solution: "Agro Modern Elegance"
* **Unified Application Shell**: Fixed desktop sidebar with agricultural branding, multi-tenant farm switcher, sticky contextual topbar, and full-screen mobile slide drawer.
* **Context-Driven Dashboards**: Actionable insights answering three core operational questions:
  1. *What is the financial and operational health of my farm right now?*
  2. *What critical deadlines, agro-climate risks, or compliance renewals need attention today?*
  3. *What high-priority task should I execute next?*
* **100% Complete Screen Coverage**: Exhaustive specifications across all 12 views with comprehensive state matrices (Default, Hover, Focus, Active, Disabled, Loading, Error, Success, Empty).

---

## 2. Application Shell & Global Navigation Architecture

The global shell provides the scaffolding for all views, ensuring seamless context switching, responsive adaptation, and instant access to core tools.

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  SIDEBAR (Fixed 260px)  │  MAIN CONTENT AREA                                     │
│  ┌────────────────────┐ │  ┌───────────────────────────────────────────────────┐  │
│  │ OLHO. Rural 2026   │ │  │ TOPBAR (Sticky)                                   │  │
│  │ [Fazenda Santa Fé▼]│ │  │ [☰] Screen Title · Subtitle [● Online] [Search] [+]│  │
│  ├────────────────────┤ │  └───────────────────────────────────────────────────┘  │
│  │ GESTÃO             │ │                                                          │
│  │ 🏠 Dashboard       │ │  ┌───────────────────────────────────────────────────┐  │
│  │ 🧾 Lançar NF       │ │  │ SCREEN VIEW (Active .tela)                        │  │
│  │ 📉 Gráficos        │ │  │                                                   │  │
│  │ 📊 Categorias      │ │  │ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐       │  │
│  │ ✏️ Itens Manuais   │ │  │ │ KPI 1  │ │ KPI 2  │ │ KPI 3  │ │ KPI 4  │       │  │
│  │ 📈 Relatórios      │ │  │ └────────┘ └────────┘ └────────┘ └────────┘       │  │
│  │ FAZENDA            │ │  │                                                   │  │
│  │ 🌦 Clima           │ │  │ [Data Tables / Analytics / Interactive Forms]     │  │
│  │ 📍 Localização     │ │  │                                                   │  │
│  │ 📄 Documentos      │ │  │                                                   │  │
│  │ 🐄 Rebanho         │ │  └───────────────────────────────────────────────────┘  │
│  │ CONTA              │ │                                                          │
│  │ 👤 Perfil          │ │  ┌────────────────────────┐  ┌────────────────────────┐  │
│  ├────────────────────┤ │  │ #toast Notification    │  │ [FAB (+ NF)] (Mobile)  │  │
│  │ [Avatar] Carlos... ⎋│ │  └────────────────────────┘  └────────────────────────┘  │
│  └────────────────────┘ └──────────────────────────────────────────────────────────┘
```

### 2.1 Sidebar Navigation Specifications
* **Width & Positioning**: Fixed `260px` on desktop (`> 900px`), full viewport height `100vh`, deep forest green surface (`--color-verde-800: #123327`), custom slim scrollbar.
* **Brand Header**: `OLHO.` rendered in `Fraunces` 28px bold with Terracotta dot (`#c8935a`), subtitle "Sistema de Gestão Rural".
* **Multi-Tenant Farm Selector**: Dropdown widget showing active farm name, registration status, and smooth instant switching between authorized farm holdings.
* **Categorized Navigation Links**: Grouped under crisp uppercase section titles (`GESTÃO`, `FAZENDA`, `CONTA`):
  - Left border active indicator (`border-left: 3px solid var(--terra-light)`).
  - Hover background transition (`rgba(255, 255, 255, 0.08)`).
  - High-legibility icons with aligned typography.
* **User Identity Footer**: Circular monogram avatar, user full name, tenant role ("Produtor Rural" / "Administrador"), and logout button with confirmation safeguard.

### 2.2 Sticky Contextual Topbar
* **Position**: Sticky pinned at `top: 1rem` on desktop (with curved 16px radius and soft shadow) or `top: 0` on mobile (edge-to-edge).
* **Left Segment**:
  - Mobile hamburger toggle (`☰`) for screen widths `< 900px`.
  - Dynamic Screen Title (`Fraunces` serif) and contextual subtitle describing current view.
  - Live Connectivity Pill: `● Online` in green (`--verde-bg`) or `○ Offline` in warning red with tooltip explanation.
* **Center Segment**:
  - Global Search Input with magnifying glass icon, keyboard shortcut badge (`Ctrl + K`), and instant live search dropdown.
* **Right Action Segment**:
  - Quick Action CTA buttons: `+ Lançar NF` (Primary green), `+ Documento` (Secondary), `+ Animal` (Secondary).
  - Dark/Light Mode Switcher (`🌗`) with persistent user preference storage.

### 2.3 Mobile Ergonomics & Floating Action Button (FAB)
* On viewports `< 900px`:
  - Sidebar transforms into a slide-out drawer (`transform: translateX(-100%) -> 0`) backed by a dark frosted glass overlay (`#sidebar-overlay`).
  - High-frequency primary action is anchored to the bottom right via the **Floating Action Button (`.fab`)** for one-thumb invoice creation.

---

## 3. Screen-by-Screen UI/UX Specifications

---

### Screen 1: Login & Authentication Suite (`#tela-login`)

```
┌──────────────────────────────────────┬──────────────────────────────────────┐
│ BRAND PANEL (Left 52%)               │ FORM PANEL (Right 48%)               │
│                                      │                                      │
│ OLHO.                                │ Olho Rural · 2026                    │
│ Sistema de Gestão Rural — 2026       │ Bem-vindo de volta                   │
│                                      │ Entre na sua conta ou crie uma nova  │
│ [Botanical Line Art & Topo Curves]   │ ┌──────────────────────────────────┐ │
│                                      │ │  [ Entrar ]    [ Criar conta ]   │ │
│ "Gestão inteligente                  │ └──────────────────────────────────┘ │
│  para o campo moderno."              │                                      │
│                                      │ E-MAIL                               │
│ [• Controle financeiro] [• NF-e]     │ [ produtor@fazenda.com.br          ] │
│ [• Clima em tempo real] [• Rebanho]  │ SENHA                                │
│ [• Documentos/CAR]     [• 27 Categ]  │ [ ••••••••••••                 ◉ ] │
│                                      │                                      │
│                                      │ [      ENTRAR NO SISTEMA         ] │
│                                      │       Esqueci minha senha            │
└──────────────────────────────────────┴──────────────────────────────────────┘
```

* **Purpose**: Premium welcome gateway conveying security, reliability, and modern agribusiness leadership.
* **Left Brand Panel**:
  - Dark forest green canvas (`#0b1e12`) featuring organic topographic contour lines, delicate botanical wheat/leaf SVGs, and subtle background grain texture.
  - Feature highlights presented as clean frosted glass chips with warm terracotta accent dots.
* **Right Interactive Form Panel**:
  - Tab switcher with pill slider (`Entrar` vs `Criar conta`).
  - **Login Form**: Email input, password with eye toggle (`◉`), error alert container, and "Esqueci minha senha" recovery route.
  - **Registration Form**: Full name, masked CPF/CNPJ validator (`mascararDoc`), farm name, strong password field with real-time complexity hint (12+ chars, upper, lower, number, symbol).
  - **Password Recovery Form**: Email dispatch with confirmation feedback and link back to login.
  - **New Password Form**: Dual password validation with instant mismatch alert.
* **States**:
  - *Loading*: Button transforms into spinner with disabled fields.
  - *Error*: Shake animation on input with red border and explicit accessible `role="alert"` message.
  - *Success*: Smooth transition to farm tenant bootstrap.

---

### Screen 2: Dashboard (`#tela-dashboard`)

* **Purpose**: Executive control center answering farm operational and financial status at a glance.
* **Layout Structure**:
  1. **Header**: Screen title and formatted Brazilian localized current date (e.g. "Segunda-feira, 24 de Agosto de 2026").
  2. **4 KPI Metric Cards**:
     - *Total Despesas 2026*: Large currency display (`R$ 142.850,00`) with indicator of month-over-month variation.
     - *NFs Lançadas*: Total invoice count with monthly velocity.
     - *Rebanho Ativo*: Total cattle head count with link to herd manager.
     - *Documentos Vigentes*: Compliance health status indicator.
  3. **Empty State Alert**: Displayed automatically when a new farm has 0 records; presents an onboarding rocket icon and guided "Lançar primeira NF" button.
  4. **Quick Action Launchpad**: 4 interactive cards for high-speed workflow execution (Lançar NF, Gerar Relatório, Adicionar Documento, Cadastrar Animal).
  5. **Split Intelligence Section (2-Column Desktop Grid)**:
     - *Left*: Recent Invoices table with date, NF badge, category pill, and formatted BRL value.
     - *Right*: Top Expense Categories visualization with horizontal progress bars and percentage distribution.
* **States**:
  - *Default*: Populated summary cards and live ledger.
  - *Empty*: Full-width onboarding card with step-by-step guidance.
  - *Loading*: Shimmer skeleton on cards and table rows.

---

### Screen 3: Lançar NF & Ingestion Hub (`#tela-lancar-nf`)

* **Purpose**: High-speed multi-modal fiscal entry through automated NF-e XML / PDF parsing and intelligent manual entry.
* **Layout Structure**:
  1. **Dropzone Ingest Area (`.nf-drop-area`)**:
     - Large dashed drop container supporting XML and PDF files.
     - Drag-over active animation with emerald background glow.
     - File tag displaying file name, size, and clear button upon successful upload.
  2. **Automated Extraction Result Banner**:
     - Displays extracted NF number, issuer/supplier, total value, and auto-suggested category.
  3. **Structured Entry Form (`.form-grid`)**:
     - *Tipo de Lançamento*: Toggle button between Despesa (Red/Warm) and Receita (Blue/Green).
     - *Número da NF*, *Data de Emissão* (HTML5 date input with pt-BR formatting).
     - *Fornecedor / Emitente*, *Descrição do Produto / Serviço*.
     - *Valor Total (R$)*: Currency input supporting Brazilian comma notation.
     - *Quantidade* & *Unidade de Medida* (sc, kg, ton, un, L, cabeças).
     - *Categoria Contábil (1 a 27)*: Dynamic select with live subitem cascade.
     - *Subitem / Detalhamento*: Contextual dropdown based on category selection.
     - *Observações / Notas Adicionais*: Expandable textarea.
  4. **Action Bar**:
     - `Salvar Lançamento` (Primary emerald button) + `Limpar Formulário` (Secondary).
* **States**:
  - *DragOver*: Highlighted border, scale 1.01.
  - *Parsing*: Inline loading indicator while parsing XML DOM tree.
  - *Validation Error*: Highlights required empty fields with clear messages.

---

### Screen 4: Gráficos & Financial Analytics (`#tela-graficos`)

* **Purpose**: Visual financial intelligence and cash flow trend analysis for informed agribusiness decision-making.
* **Layout Structure**:
  1. **Analytics KPI Bar**:
     - Net Operational Result (`Receitas - Despesas`), Total Inflow, Total Outflow, and Operating Margin %.
  2. **Monthly Comparison Chart (Chart.js Bar)**:
     - Grouped bar chart comparing Monthly Revenue vs Monthly Expenses across January to December.
  3. **Category Allocation Donut Chart**:
     - Donut visualization breaking down expenses across the 27 accounting categories.
     - Interactive legend and top 5 expense ranking list with percentage bars.
  4. **Cumulative Cash Flow Line Chart**:
     - Smooth Bezier line chart showing accumulated net balance over the financial year.
* **States**:
  - *Zero Data*: Informative empty canvas message with CTA to register first invoices.
  - *Interactive Hover*: Chart.js tooltips formatted in BRL currency (`R$ 1.250,50`).

---

### Screen 5: Categorias Contábeis (`#tela-categorias`)

* **Purpose**: Complete catalog of all 27 standard rural accounting categories organized into logical agricultural operational groups.
* **Operational Grouping Hierarchy**:
  1. **Grupo I: Custeio Agrícola & Lavouras** (Sementes, Fertilizantes, Defensivos, Combustível, Irrigação).
  2. **Grupo II: Pecuária & Manejo Animal** (Nutrição, Vacinas/Veterinário, Pastagem, Aquisição de Animais).
  3. **Grupo III: Máquinas, Veículos & Infraestrutura** (Manutenção de Máquinas, Peças, Construção, Energia).
  4. **Grupo IV: Mão de Obra & Serviços** (Salários, Encargos, Diárias, Serviços Terceirizados).
  5. **Grupo V: Administrativo, Impostos & Comercialização** (Impostos/ITR, Fretes, Seguros, Despesas Bancárias).
* **Accordion Item Anatomy**:
  - Header: Category Code (`01` - `27`), Category Name, Total Accumulated Expense, and expand/collapse chevron.
  - Body: Subitem list, custom item tags, and quick-add link.
* **States**:
  - *Collapsed*: Compact row with summary.
  - *Expanded*: Smooth slide-down reveal of all associated sub-items.

---

### Screen 6: Itens Manuais & Custom Catalog (`#tela-itens-manuais`)

* **Purpose**: Farm-specific customized catalog management allowing producers to add bespoke inputs, equipment types, and expense items.
* **Layout Structure**:
  1. **Quick Add Card (`.form-section`)**:
     - Category select dropdown, Item Name input, Default Unit of Measure select, Optional notes.
     - `Adicionar Item à Categoria` submit button.
  2. **Interactive Items by Category Selector**:
     - Dropdown to inspect existing custom items for any specific category with delete buttons.
  3. **Master Catalog Table**:
     - Full list of all registered custom items with Category Name, Item Name, Unit, and soft-delete action.
* **States**:
  - *Empty*: Helpful notice indicating no custom items have been added yet.
  - *Syncing*: Real-time Supabase persistence with instant UI feedback.

---

### Screen 7: Relatórios & Ledger Ledger (`#tela-relatorios`)

* **Purpose**: Comprehensive financial ledger reporting, multi-criteria filtering, and audit-ready CSV exports.
* **Layout Structure**:
  1. **Filter Control Bar**:
     - *Período / Mês*: Dropdown (Todos, Janeiro - Dezembro).
     - *Tipo*: Dropdown (Todos, Despesas, Receitas).
     - *Busca por Palavra-Chave*: Real-time search across supplier, NF number, and description.
     - `Filtrar` button + `Exportar CSV` (with formula injection protection and UTF-8 BOM).
  2. **Summary Banner**:
     - Filtered Total Revenue, Filtered Total Expenses, Net Period Balance.
  3. **Detailed Financial Ledger Table**:
     - Columns: Data, Tipo (Badge), NF Nº, Fornecedor/Cliente, Categoria, Subitem, Descrição, Valor (R$).
* **States**:
  - *Filtered Results*: Live reactive table update.
  - *No Matches*: "Nenhum lançamento encontrado para os filtros selecionados."

---

### Screen 8: Clima & Meteorological Telemetry (`#tela-clima`)

* **Purpose**: High-precision agro-meteorological monitoring and spraying risk operational advisories.
* **Layout Structure**:
  1. **Current Weather Hero Widget (`.clima-widget`)**:
     - Deep forest green gradient background.
     - Large temperature readout (`Fraunces` 56px), weather condition description, location city name.
     - 3-Column Telemetry Bar: Umidade Relativa (%), Velocidade do Vento (km/h), Precipitação (mm).
  2. **Agricultural Spraying Advisory Banner (`.alerta-agro`)**:
     - *Condição Ótima* (Green): Wind between 3-10 km/h, Humidity > 55%, Temp < 30°C.
     - *Alerta Moderado* (Yellow): Wind 10-15 km/h or Temp 30-35°C (drift risk).
     - *Risco Crítico / Não Pulverizar* (Red): Wind > 15 km/h, Humidity < 50%, or Rain imminent.
  3. **7-Day Meteorological Forecast Carousel**:
     - Horizontal scrollable daily cards showing Day of week, Weather Icon, Min/Max Temp, Rain probability.
  4. **Location Coordinates Configuration**:
     - City and State (UF) search input with geocoding lookup.
* **States**:
  - *Loading*: Spinner in weather widget while fetching Open-Meteo.
  - *Offline / Error*: Fallback card with retry button.

---

### Screen 9: Localização & Farm Property Profile (`#tela-localizacao`)

* **Purpose**: Geographical registration, cadastral property metrics, and spatial boundary reference.
* **Layout Structure**:
  1. **Property Cadastral Form**:
     - Farm Name, Property Registration Number (Matrícula), Total Area (Hectares), Productive Pasture Area (Hectares), Municipality, State (UF).
  2. **Interactive Map Viewer Container (`.mapa-placeholder`)**:
     - Interactive visual map display with property pin coordinates.
     - External link: "Abrir no Google Maps".
  3. **Coordinates Readout & Geolocation Trigger**:
     - Latitude & Longitude displays.
     - `Usar Localização Atual do Dispositivo` button leveraging browser GPS.
* **States**:
  - *Capturing GPS*: Inline pulse animation while resolving device coordinates.
  - *Saved*: Toast notification and live map link update.

---

### Screen 10: Documentos & Regulatory Compliance (`#tela-documentos`)

* **Purpose**: Farm legal compliance tracking, expiration monitoring, and document archive.
* **Key Monitored Documents**:
  - CCIR (Certificado de Cadastro de Imóvel Rural - INCRA)
  - CAR (Cadastro Ambiental Rural)
  - ITR (Imposto Territorial Rural)
  - GTA (Guia de Trânsito Animal)
  - Licença Ambiental & Outorga de Água
* **Layout Structure**:
  1. **Filter & Action Header**:
     - Status Filter Tabs (Todos, Vigentes, A Vencer, Vencidos), Search input, `+ Adicionar Documento` CTA, `Exportar CSV`.
  2. **Document Grid (`.doc-lista`)**:
     - Responsive cards showing Document Icon, Document Type, Registration Number, Issue Date, Expiration Date.
     - Visual Status Pill:
       - `Vigente` (Green badge, > 30 days remaining)
       - `A Vencer` (Yellow/Gold badge, ≤ 30 days remaining)
       - `Vencido` (Red badge, past expiration date)
     - Action buttons: Edit (`✏️`) and Delete (`🗑`).
* **States**:
  - *Empty*: Illustrated state encouraging compliance document registration.
  - *Expiration Alert*: Top notification banner if any document is overdue.

---

### Screen 11: Rebanho & Livestock Management (`#tela-rebanho`)

* **Purpose**: Cattle herd inventory, electronic ear tag tracking, breed classifications, and weight management.
* **Layout Structure**:
  1. **Herd Summary Counters Bar**:
     - Total de Cabeças, Vacas/Matrizes, Touros/Reprodutores, Bezerros/Novilhas, Animais em Engorda.
  2. **Filter & Search Bar**:
     - Category filter (Todos, Matriz, Reprodutor, Bezerro, Garrote, Novilha), Status filter (Ativo, Vendido, Morto), Ear tag search.
     - `+ Cadastrar Animal` CTA + `Exportar Rebanho CSV`.
  3. **Master Herd Ledger Table**:
     - Columns: Nº Brinco (Monospace bold tag), Categoria, Raça (Nelore, Angus, Senepol, Cruzamento), Peso (kg / @), Data de Nascimento, Status (Badge), Ações.
* **States**:
  - *Empty*: Cattle silhouette illustration with "Nenhum animal cadastrado no rebanho."
  - *Action Confirmation*: Delete confirmation dialog before removing livestock records.

---

### Screen 12: Perfil & Security Settings (`#tela-perfil`)

* **Purpose**: Producer personal identity, farm tenancy settings, password change, and security management.
* **Layout Structure**:
  1. **Profile Hero Header (`.perfil-header`)**:
     - Large monogram circular avatar (`72px`), Full Name, CPF/CNPJ, and Active Role.
  2. **Personal Information Form (`.form-section`)**:
     - Nome Completo, CPF/CNPJ (masked), Telefone / WhatsApp, E-mail cadastrado.
     - `Salvar Alterações do Perfil` button.
  3. **Security & Credential Management Form (`.form-section`)**:
     - Nova Senha, Confirmação de Senha, Password strength criteria checklist.
     - `Atualizar Senha` button.
* **States**:
  - *Saving*: Button disabled with loading spinner.
  - *Success*: Green toast notification confirming secure profile update.

---

## 4. Modal & Overlay Specifications

### 4.1 Document Creation / Edit Modal (`#modal-doc`)
* **Trigger**: Click `+ Documento` in topbar, quick card, or document screen.
* **Backdrop**: Semi-transparent dark overlay (`rgba(0, 0, 0, 0.45)`) with focus trap.
* **Fields**: Tipo de Documento (Select/Custom), Número do Documento, Data de Emissão, Data de Vencimento, Observações.
* **Buttons**: `Salvar Documento` (Primary) + `Cancelar` (Secondary).

### 4.2 Animal Registration Modal (`#modal-animal`)
* **Trigger**: Click `+ Animal` in topbar, quick card, or herd screen.
* **Fields**: Número do Brinco (Required, unique per farm), Categoria (Select), Raça (Text/Select), Peso Atual (kg), Data de Nascimento, Status (Ativo/Vendido/Morto).
* **Buttons**: `Salvar Animal` (Primary) + `Cancelar` (Secondary).

### 4.3 Global Search Overlay (`#search-results`)
* **Trigger**: Focused search input in topbar or hotkey `Ctrl + K` / `/`.
* **Behavior**: Instant client-side search indexing across Invoices, Documents, and Herd.
* **Result Items**: Categorized badges (`🧾 NF`, `📄 Doc`, `🐄 Animal`), title, metadata snippet, keyboard up/down selection, and `Enter` to navigate directly to the target item.

### 4.4 Toast Notification Banner (`#toast`)
* **Position**: Fixed pinned at `bottom: 2rem; right: 2rem;` (desktop) or `bottom: 1rem; inset-x: 1rem;` (mobile).
* **Types**: Informational, Success, Warning, Danger.
* **Auto-Dismiss**: Smooth slide-in from bottom, 4000ms duration, and smooth fade-out.
