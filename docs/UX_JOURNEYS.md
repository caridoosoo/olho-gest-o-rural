# OLHO — End-to-End User Experience & Operational Journeys (2026)

**Document Version:** 2.0.0  
**Status:** Canonical UX Specification  
**Application Scope:** All 12 Screen Workflows, 4 Authentication Views, 2 Modals, Global Search, and Responsive Shell  
**Primary Author:** Product Strategy & UX Research Worker  

---

## 1. Information Architecture & Navigation Model

OLHO is structured as a responsive Single-Page Application (SPA) designed to provide instant state transitions, zero-page-reload workflows, and complete operational visibility across the agricultural enterprise.

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       OLHO INFORMATION ARCHITECTURE                                     │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│                                        [APPLICATION SHELL]                                              │
│   ┌───────────────────────────────────┬─────────────────────────────────────────────────────────────┐   │
│   │       PERSISTENT SIDEBAR          │                     STICKY TOPBAR                           │   │
│   │ • Logo & Brand Mark               │ • Mobile Drawer Toggle (Hamburger)                          │   │
│   │ • Active Farm & Multi-Farm Switch │ • Screen Title & Contextual Subtitle                        │   │
│   │ • Group: "Gestão" (6 Screens)     │ • Real-time Connectivity Status Pill (● Online / ● Offline) │   │
│   │ • Group: "Fazenda" (4 Screens)    │ • Global Search Input (`Ctrl+K`) + Floating Results Overlay │   │
│   │ • Group: "Conta" (1 Screen)       │ • Quick Action Action Bar (+ Lançar NF, + Doc, + Animal)    │   │
│   │ • User Identity Avatar & Logout   │ • Light / Dark Theme Switcher Toggle                        │   │
│   └───────────────────────────────────┴─────────────────────────────────────────────────────────────┘   │
│                                                                                                         │
│   ┌─────────────────────────────────────────────────────────────────────────────────────────────────┐   │
│   │                                      SCREEN VIEWS (12)                                          │   │
│   │ 01. Dashboard (`dashboard`)             07. Relatórios Financeiros (`relatorios`)              │   │
│   │ 02. Lançar Nota Fiscal (`lancar-nf`)     08. Gráficos & BI (`graficos`)                         │   │
│   │ 03. Categorias de Despesas (`categorias`)09. Controle do Rebanho (`rebanho`)                    │   │
│   │ 04. Itens Manuais (`itens-manuais`)      10. Documentos & Compliance (`documentos`)             │   │
│   │ 05. Clima & Previsão (`clima`)          11. Localização & Georreferenciamento (`localizacao`)  │   │
│   │ 06. Meu Perfil (`perfil`)               12. Autenticação & Onboarding (`tela-login`)           │   │
│   └─────────────────────────────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The 12 Comprehensive User Journeys

---

### Journey 01: Authentication, Tenant Bootstrap & First-Time Onboarding

#### 1. Persona & User Intent
- **Primary Persona:** Seu Carlos (Farm Owner) or Juliana (Farm Accountant).
- **Intent:** Securely access the platform, register a new farm property, restore active sessions seamlessly, or recover credentials without IT assistance.

#### 2. Preconditions & Environmental Context
- **Network State:** Online (internet access required for Supabase Auth handshake).
- **Device:** Desktop (office) or Mobile phone (field).
- **Access Level:** Anonymous (public unauthenticated state) transitioning to authenticated `Owner`.

#### 3. Step-by-Step Flow & Screen Interactions
1. **App Load & Session Verification:**
   - User navigates to OLHO root URL.
   - Frontend invokes `supabase.auth.getSession()`.
   - *Branch A (Session Exists):* Token is verified via `supabase.auth.getUser()`. System transitions instantly to `#app`, invokes `ensure_my_tenant` RPC, loads active farm state, and displays the Dashboard.
   - *Branch B (No Session):* `#app` remains hidden (`display: none`); `#tela-login` is rendered with animated botanical brand panel.
2. **Registration Sub-Flow (`form-cadastro`):**
   - User clicks `"Criar conta"` tab (`alternarTab('cadastro')`).
   - Enters Email, Full Name (`cad-nome`), CPF/CNPJ (`cad-doc`), Farm Name (`cad-fazenda`), and Strong Password (`cad-senha`).
   - Frontend applies dynamic CPF/CNPJ input masking (`000.000.000-00` or `00.000.000/0000-00`) and evaluates password complexity (min 12 chars with upper, lower, number, and symbol).
   - User submits form (`fazerCadastro(event)`).
   - Supabase Auth creates user in `auth.users`.
   - PostgreSQL trigger `handle_new_user()` atomically provisions:
     - `public.profiles` row with name, document, and phone.
     - `public.organizations` tenant entity.
     - `public.farms` primary farm entity named after `cad-fazenda`.
     - `public.farm_members` membership entry.
     - `public.role_bindings` granting the `owner` role.
   - User is automatically signed in, tenant bootstrapped, and redirected to `#tela-dashboard` with a welcome toast.
3. **Sign-In Sub-Flow (`form-login`):**
   - User enters registered Email and Password.
   - Submits form (`fazerLogin(event)`).
   - Frontend calls `supabase.auth.signInWithPassword()`.
   - On success, `iniciarSessao(user)` initializes in-memory caches, loads farm metadata, and transitions to `#tela-dashboard`.
4. **Password Reset Sub-Flow (`form-recuperar` & `form-nova-senha`):**
   - User clicks `"Esqueci minha senha"`.
   - Enters email and clicks `"Enviar link de recuperação"`.
   - Supabase dispatches password recovery email with access token link.
   - Upon clicking email link, app intercepts `PASSWORD_RECOVERY` auth event, displays `form-nova-senha`, validates new credentials, and updates user password via `supabase.auth.updateUser({ password })`.

#### 4. Edge Cases, Failure Modes & Recovery
- **Weak Password:** Inline error `#erro-cad` prevents form submission if password fails regex criteria.
- **Malformed Configuration (`config.js` missing/invalid):** `#auth-config-error` displays prominent warning: *"Configuração do Supabase ausente ou inválida. Verifique o arquivo config.js."* and disables submit buttons.
- **Session Expiry on Visibility Switch:** When user returns to tab after prolonged inactivity (`document.visibilitychange`), system verifies `getUser()`. If token is revoked, cleanly logs out and displays notice: *"Sua sessão expirou. Entre novamente."*

#### 5. Decision Outcomes & Business Value
- **Zero-Friction Setup:** New farm owner onboarded and operational in under 45 seconds with complete multi-tenant database isolation.

#### 6. Accessibility & Ergonomics
- Full keyboard support: `Tab` order traversing inputs logically, `Enter` submitting forms.
- Password visibility toggle (`campo-input-addon`) with explicit `aria-label="Mostrar senha"`.

---

### Journey 02: Multi-Farm Context Switching & Organization Isolation

#### 2.1 Persona & User Intent
- **Primary Persona:** Seu Carlos (Farm Owner with multiple properties) or Dr. Rodrigo (Consultant overseeing multiple client farms).
- **Intent:** Instantly switch operational context between different properties (e.g., Fazenda Santa Maria vs Fazenda Boa Vista) without re-authenticating or leaking cross-farm data.

#### 2.2 Preconditions & Environmental Context
- **Auth State:** Authenticated with active memberships in $\ge 2$ farms.
- **RBAC:** Scoped to user's assigned role in the selected farm.

#### 2.3 Step-by-Step Flow & Screen Interactions
1. **Context Discovery:**
   - On session start, `carregarFazendas()` queries `farm_members` joined with `farms`.
   - If user has $> 1$ active farm, `#farm-selector-wrap` becomes visible in the sidebar, displaying a native dropdown of authorized farms.
2. **Context Switching Action:**
   - User clicks the farm dropdown in the sidebar and selects a different property.
   - `trocarFazenda(farmId)` event fires:
     - Updates in-memory active context (`activeFarmId`, `activeOrganizationId`).
     - Updates sidebar farm label (`#sidebar-fazenda-nome`).
     - Resets in-memory cached datasets (`estado.notas`, `estado.animais`, `estado.documentos`, `estado.itensCustom`).
     - Calls `carregarDadosFazenda(farmId)` to re-fetch scoped records from Supabase.
     - Destroys and re-renders active Chart.js canvas instances.
     - Displays transient confirmation toast: *"Fazenda alterada com sucesso."*

#### 2.4 Edge Cases, Failure Modes & Recovery
- **Unauthorized Farm Selection (IDOR Attempt):** If a malicious client manually changes the select value to an unauthorized UUID, Supabase Row-Level Security (RLS) `farms_select_member` evaluates `has_farm_permission()` to false. The query returns 0 rows, `#farm-blocked` banner renders, and the UI locks gracefully.
- **Sole Active Owner Protection:** Trigger `prevent_last_active_owner_loss` prevents a user from demoting or deleting their own membership if they are the sole owner of that farm entity.

#### 2.5 Decision Outcomes & Business Value
- Eliminates cross-property accounting contamination; enables aggregated enterprise oversight with strict multi-tenant legal boundary enforcement.

---

### Journey 03: Executive Dashboard & Operational Decision-Making

#### 3.1 Persona & User Intent
- **Primary Persona:** Seu Carlos (Farm Owner) & Marcos (Farm Manager).
- **Intent:** Open the application in the early morning to answer three critical operational questions:
  1. *What is our current financial and operational position?*
  2. *What urgent issues demand immediate intervention today?*
  3. *What are the top recommended next actions?*

#### 3.2 Preconditions & Environmental Context
- **Screen:** `#tela-dashboard` (default landing view).
- **Data State:** Active farm loaded with financial, livestock, and document records.

#### 3.3 Step-by-Step Flow & Screen Interactions
1. **KPI Header & Summary Cards:**
   - Top section displays real-time formatted date banner (`#dash-data`).
   - Four core executive KPI cards render:
     - **Total Despesas (Year-to-Date):** Formatted BRL currency (e.g., `R$ 487.320,00`) aggregated across all 27 categories.
     - **NFs Lançadas:** Count of processed invoices for the current year.
     - **Rebanho Ativo:** Total live head of cattle currently registered.
     - **Documentos:** Count of active compliance certifications.
2. **Zero-State Onboarding Guidance:**
   - If `total-nfs == 0`, `#dashboard-empty` state appears with a prominent call-to-action button: *"Lançar primeira NF"*, guiding the user to their first action.
3. **Quick Action Grid:**
   - Four high-affordance cards offer single-click direct access to core operations:
     - 🧾 *Lançar NF* -> Navigates to `#tela-lancar-nf`.
     - 📊 *Gerar Relatório* -> Navigates to `#tela-relatorios`.
     - 📄 *Adicionar Documento* -> Opens `#modal-doc`.
     - 🐄 *Cadastrar Animal* -> Opens `#modal-animal`.
4. **Split Visual Intelligence Section:**
   - Left Column: *Últimos Lançamentos* table showing the 5 most recent transactions with safe DOM rendering (Date, NF Number, Category Badge, BRL Amount).
   - Right Column: *Despesas por Categoria* summary widget showing ranked category expenditure bars.

#### 3.4 Accessibility & Ergonomics
- Cards have subtle hover elevations (`transform: translateY(-4px)`); high-contrast text ratios exceeding WCAG AA standards.
- Global keyboard shortcut `Ctrl+N` triggers quick invoice creation from anywhere in the app.

---

### Journey 04: NF-e Invoice Ingestion & Expense Classification

#### 4.1 Persona & User Intent
- **Primary Persona:** Juliana (Farm Accountant) & Marcos (Field Manager).
- **Intent:** Ingest a Brazilian SEFAZ Electronic Invoice (NF-e XML or PDF), extract all fiscal fields automatically, auto-categorize the items using local AI heuristics, and persist the entry to the financial ledger in under 15 seconds.

#### 4.2 Preconditions & Environmental Context
- **Screen:** `#tela-lancar-nf`.
- **RBAC:** `owner` or `manager` (`finance.write` permission).
- **Supported Formats:** Valid Brazilian NF-e `.xml` (Distribution/ProcNFe schema) or `.pdf` Danfe document.

#### 4.3 Step-by-Step Flow & Screen Interactions
1. **Dropzone Ingestion:**
   - User drags and drops an `.xml` file onto `#nf-drop-area` (or clicks to select via native file picker).
   - Dropzone provides visual feedback with green background highlight (`.dragover`).
2. **Client-Side XML Parsing:**
   - Frontend reads file content in memory via `FileReader.readAsText()`.
   - `DOMParser` parses the XML document and inspects namespace `http://www.portalfiscal.inf.br/nfe`.
   - Parser extracts:
     - `<nNF>` -> Populates `#nf-numero` (Invoice Number).
     - `<dhEmi>` / `<dEmi>` -> Formats and populates `#nf-data` (Issue Date).
     - `<xNome>` (Emitente) -> Populates `#nf-fornecedor` (Supplier Name).
     - `<vNF>` (Total da Nota) -> Populates `#nf-valor` (Formatted BRL Total Amount).
     - `<xProd>` (First product item description) -> Populates `#nf-descricao`.
     - `<qCom>` & `<uCom>` -> Populates `#nf-qtd` and `#nf-unidade`.
3. **Local AI Keyword Auto-Categorization:**
   - As `#nf-descricao` is populated, `sugerirCategoria()` executes local keyword heuristic scoring against the 27 rural categories dictionary.
   - Example 1: If description contains `"Picloram"` or `"2,4-D"`, the engine matches Category `4.0 PASTAGENS` and sub-item `"Herbicida Picloran"`.
   - Example 2: If description contains `"Sal Mineral Nutribem 60"`, matches Category `1.0 REBANHO` and sub-item `"Sal Mineral (Nutribem 60)"`.
   - Visual recommendation pill `#nf-sugestao` appears in green: *"Sugestão: 4.0 PASTAGENS > Herbicida Picloran"*, and automatically sets dropdown selects `#nf-categoria` and `#nf-subitem`.
4. **Manual Adjustment & Submission:**
   - User reviews fields, adjusts reference month if necessary (`#nf-mes`), and clicks `"Salvar Nota Fiscal"`.
   - `salvarNF()` executes:
     - Upserts party into `public.parties` (linking vendor to `farm_id`).
     - Inserts transaction header into `public.financial_entries`.
     - Inserts line item into `public.financial_entry_items`.
     - Refreshes financial datasets, clears form, and displays success toast: *"✅ Nota Fiscal salva com sucesso!"*.

#### 4.4 Edge Cases, Failure Modes & Recovery
- **Malformed or Non-NFe XML:** Parser detects missing fiscal roots and displays error in `#nf-xml-status`: *"Arquivo não reconhecido como NF-e válida. Preencha os campos manualmente."*. Form inputs remain editable.
- **PDF Upload:** Dropzone detects `.pdf` MIME type, tags the file attachment, and prompts user: *"PDF anexado. Por favor, confirme os valores e a descrição manualmente."*.

---

### Journey 05: Agricultural Chart of Accounts & Category Exploration

#### 5.1 Persona & User Intent
- **Primary Persona:** Juliana (Accountant) & Seu Carlos (Owner).
- **Intent:** Audit the structured 27 rural accounts, inspect standard sub-items, and review accumulated expenditures per category.

#### 5.2 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-categorias` via sidebar navigation.
2. Screen renders informational alert explaining the 27-category rural management taxonomy.
3. System iterates over the 27 root categories, calculating the live sum of expenses recorded for each category during the active year.
4. Each category renders as an interactive accordion item displaying:
   - Category Code (e.g., `4.0`, `11.0`, `12.0`).
   - Category Title (e.g., `PASTAGENS`, `MÁQUINAS`, `COMBUSTÍVEIS E LUBRIFICANTES`).
   - Total accumulated expenditure formatted in BRL (e.g., `R$ 34.120,50`).
5. Clicking an accordion header toggles `.aberta` class, expanding the sub-item list showing all default sub-items (e.g., *Trator MF 292, Pulverizador, Peças*) and farm-custom items.

---

### Journey 06: Tenant-Specific Custom Category Extension

#### 6.1 Persona & User Intent
- **Primary Persona:** Juliana (Accountant) or Marcos (Manager).
- **Intent:** Add a farm-specific agricultural input or service (e.g., `"Ivermectina 1% Vallée"`, `"Arame Ovalado Gerdau"`) to a standard category so it appears permanently in future invoice entry dropdowns.

#### 6.2 Preconditions & Environmental Context
- **Screen:** `#tela-itens-manuais`.
- **RBAC:** `finance.write` permission.

#### 6.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-itens-manuais`.
2. Selects parent category from dropdown `#item-categoria-sel` (e.g., `2.0 Produtos Veterinários`).
3. Enters custom item name (`#item-novo-nome`), selects default measurement unit (`#item-novo-unidade`, e.g., `dose`, `frasco`, `kg`), and adds optional notes.
4. Clicks `"Adicionar à Categoria"`.
5. `salvarItemManual()` executes:
   - Inserts row into `public.finance_category_items` with `farm_id = activeFarmId`, `is_custom = true`.
   - Triggers PostgreSQL validation constraint `finance_category_items_validate_scope`.
   - In-memory category registry updates dynamically.
   - List of custom items `#todos-itens-custom` refreshes immediately.
6. The newly created item is immediately selectable in `#nf-subitem` across all invoice screens.

#### 6.4 Custom Item Deletion Sub-Flow
- Custom items display a red `"Excluir"` button. System displays confirmation modal. Upon confirmation, soft-deletes the row (`deleted_at = now()`) without breaking existing historical invoices referencing that item.

---

### Journey 07: Period Financial Reports & Formula-Safe CSV Export

#### 7.1 Persona & User Intent
- **Primary Persona:** Juliana (Accountant) and External Tax Auditor.
- **Intent:** Filter, consolidate, and export farm expenditures and revenues for monthly closing, tax declarations (Livro Caixa do Produtor Rural), or bank credit reviews.

#### 7.2 Preconditions & Environmental Context
- **Screen:** `#tela-relatorios`.
- **Export Format:** Brazilian Excel-compliant CSV (Semicolon delimited with UTF-8 BOM).

#### 7.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-relatorios`.
2. Sets filter parameters:
   - **Período:** Full Year (`2026`), Single Month (`Por Mês`), or Category breakdown (`Por Categoria`).
   - **Mês:** Selects specific month (e.g., `Maio`) or `Todos`.
   - **Busca:** Real-time search filter input (`#rel-busca`).
3. Clicks `"Gerar Relatório"`:
   - System computes: Total Entries Count, Total Sum BRL, Category-by-Category breakdown with proportional percentage bars, and full itemized ledger table.
4. **CSV Export Action (`exportarNotasCSV()`):**
   - User clicks `"Exportar CSV"`.
   - System formats rows using Brazilian standard columns: `Tipo;Data;NF;Fornecedor;Categoria;Subitem;Valor (R$);Descrição;Obs`.
   - **Security Sanitization:** Every string field is passed through formula injection defense: if the value begins with `=`, `+`, `-`, or `@`, it is prepended with `'` to neutralize executable spreadsheet macros.
   - Prepends UTF-8 Byte Order Mark (`\ufeff`) to ensure special Portuguese characters (`ç`, `ã`, `é`, `ó`) display perfectly in Excel without encoding errors.
   - Triggers browser download of `notas-fiscais-olho.csv`.

---

### Journey 08: Business Intelligence, Charts & Cash Flow Analytics

#### 8.1 Persona & User Intent
- **Primary Persona:** Seu Carlos (Farm Owner) & Bank Agronomic Credit Officer.
- **Intent:** Evaluate farm profitability trends, compare monthly revenue against cost curves, and identify top cost drivers through interactive Chart.js visualizations.

#### 8.2 Preconditions & Environmental Context
- **Screen:** `#tela-graficos`.
- **Engine:** Chart.js 4.4.4 responsive canvas.

#### 8.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-graficos`.
2. **Financial Overview KPI Strip:** Four metric cards calculate:
   - *Total Despesas:* Red accent, formatted BRL.
   - *Total Receitas:* Green accent, formatted BRL.
   - *Resultado Líquido:* Net cash flow (`Receitas - Despesas`), colored green if positive or red if deficit.
   - *Margem de Lucro (%):* Calculated operational profit margin.
3. **Interactive Visualizations:**
   - **Chart 1 (Monthly Cash Flow Bar Chart):** 12-month dual-bar visual comparing monthly expenses (terracotta bars) vs revenues (emerald green bars). Axis formatted in `R$ mil`.
   - **Chart 2 (Category Donut Chart):** Doughnut breakdown showing top expense categories with percentage slices.
   - **Chart 3 (Cumulative Net Trajectory Line Chart):** Area-filled line chart tracing accumulated financial result across the calendar year.
   - **Top 6 Expense Ranking:** Proportional progress bars displaying the heaviest cost centers (e.g., `12.0 COMBUSTÍVEIS: R$ 85.400`, `1.0 REBANHO: R$ 74.200`).

---

### Journey 09: Livestock Herd Lifecycle & Zootecnical Management

#### 9.1 Persona & User Intent
- **Primary Persona:** Marcos (Farm Manager) & Dr. Rodrigo (Veterinarian).
- **Intent:** Maintain an accurate head count, register newborn calves, log animal sales/deaths, filter livestock by biological category, and export official animal registers.

#### 9.2 Preconditions & Environmental Context
- **Screen:** `#tela-rebanho`.
- **Modal:** `#modal-animal`.
- **RBAC:** `animals.read` / `animals.write` permissions.

#### 9.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-rebanho`.
2. Top KPI counters display real-time live head counts:
   - **Total Bovinos:** Active cattle count.
   - **Matrizes:** Cows (`Vaca`) + Breeding Heifers (`Novilha`).
   - **Touros:** Active breeding bulls.
   - **Bezerros:** Male and female calves (`Bezerro`, `Bezerra`).
3. **Animal Registration Action:**
   - User clicks `"+ Adicionar Animal"` (or uses topbar quick action).
   - `#modal-animal` opens with focus placed on Ear Tag input (`#ani-brinco`).
   - Selects Category (`Vaca`, `Touro`, `Bezerra`, `Bezerro`, `Novilha`, `Garrote`, `Boi`), enters Breed (`Nelore`, `Angus`, `Cruzamento Industrial`), current Weight in kg, Birth Date, and Status (`Ativo`).
   - Clicks `"Salvar"`.
   - `salvarAnimal()` inserts row into `public.animals` linked to `activeFarmId`.
   - Database enforces tag uniqueness per farm (`animals_farm_tag_uidx`).
   - Herd table refreshes dynamically; modal closes with confirmation toast.
4. **Filtering & Search:**
   - Filter by status dropdown (`Ativo`, `Vendido`, `Morto`) or search by tag/breed in `#reb-busca`.
5. **CSV Export:**
   - Clicking `"Exportar CSV"` generates formula-safe `rebanho-olho.csv`.

---

### Journey 10: Statutory Land Documents & Regulatory Compliance

#### 10.1 Persona & User Intent
- **Primary Persona:** Seu Carlos (Owner) & Juliana (Accountant).
- **Intent:** Prevent regulatory fines, environmental embargoes, or rural credit suspensions by monitoring statutory document expiration dates with automated 30-day proactive alerts.

#### 10.2 Preconditions & Environmental Context
- **Screen:** `#tela-documentos`.
- **Modal:** `#modal-doc`.
- **Monitored Document Types:** CCIR, ITR, SNCR, GTA, CAR, ART, Licença Ambiental, Contrato de Parceria, Matrícula do Imóvel, Outros.

#### 10.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-documentos`.
2. **Automated Expiration Badging Engine:**
   - System calculates remaining validity days for each document (`expires_on - today`):
     - **$\text{Days} > 30$:** Green badge (`EM DIA`).
     - **$0 \le \text{Days} \le 30$:** Amber warning badge (`VENCE EM X DIAS`).
     - **$\text{Days} < 0$:** Red alert badge (`VENCIDO`).
     - **$\text{Null Date}$:** Gray badge (`SEM VALIDADE`).
3. **Document Registration Sub-Flow:**
   - User clicks `"+ Adicionar Documento"`.
   - Selects document type from standardized Brazilian rural list.
   - Enters Protocol/Registration Number, Issue Date, Expiration Date, and Notes.
   - Clicks `"Salvar"`. Row persists to `public.documents`.
4. **Compliance Filtering:**
   - User filters cards by: `Vencidos` (immediate action needed) or `Vence em 30 dias` (proactive renewal).

---

### Journey 11: Real-Time Agro-Climatic Intelligence & Spraying Alerts

#### 11.1 Persona & User Intent
- **Primary Persona:** Marcos (Farm Manager / Field Operator).
- **Intent:** Consult real-time weather telemetry and 7-day forecast before deploying tractor operators for pesticide/herbicide spraying, planting, or livestock handling.

#### 11.2 Preconditions & Environmental Context
- **Screen:** `#tela-clima`.
- **Telemetry Engine:** Open-Meteo REST API (Geocoding & Forecast APIs).

#### 11.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-clima`.
2. System fetches atmospheric telemetry using farm coordinates or registered municipality/state (`clima-cidade`, `clima-estado`).
3. **Telemetry Widget Displays:**
   - Current Temperature (°C), Weather Icon, and Sky Condition Description.
   - Humidity (% Relative Humidity), Wind Speed (km/h), and Daily Precipitation (mm).
   - 7-Day Forecast card strip with daily highs, lows, and rain projections.
4. **Agro-Climatic Operational Risk Engine:**
   - System evaluates current metrics against rural agronomic rules:
     - **Wind > 40 km/h:** High Alert 🛑 — *"Vento forte detectado (> 40 km/h). Risco crítico de deriva de defensivos. Evite pulverizações."*
     - **Rain > 5 mm:** Warning ⚠️ — *"Chuva significativa prevista. Adie operações de preparo de solo e colheita."*
     - **Temp > 38°C:** Thermal Danger 🐂 — *"Calor extremo detectado (> 38°C). Risco de estresse térmico em bovinos. Garanta sombreamento e água."*
     - **Temp < 12°C:** Cold Alert 🐮 — *"Temperatura baixa (< 12°C). Monitore bezerros recém-nascidos e garanta abrigo."*
     - **Humidity > 85%:** Fungal Risk 🌾 — *"Umidade relativa elevada (> 85%). Risco elevado de proliferação fúngica em pastagens."*
     - **Optimal Conditions:** Green Confirmation ✅ — *"Condições climáticas favoráveis para operações de campo e manejo do rebanho."*

---

### Journey 12: Farm Profile, Geolocation & Field Boundaries

#### 12.1 Persona & User Intent
- **Primary Persona:** Seu Carlos (Farm Owner).
- **Intent:** Configure farm boundary metadata (total area, pasture area, land registry number), capture precise GPS coordinates, and view deep-link property maps.

#### 12.2 Preconditions & Environmental Context
- **Screens:** `#tela-localizacao` & `#tela-perfil`.
- **Sensor:** HTML5 Geolocation API (`navigator.geolocation`).

#### 12.3 Step-by-Step Flow & Screen Interactions
1. User navigates to `#tela-localizacao`.
2. **Browser GPS Capture:**
   - User clicks `"Usar minha localização atual"`.
   - Browser requests location permission.
   - System reads latitude/longitude to 6 decimal places (meter-level precision).
   - Form fields `#loc-lat` and `#loc-lng` update automatically.
3. **Property Data Input:**
   - Enters Total Area (ha), Pasture Area (ha), Registry Number (*Matrícula*), Municipality, and State.
   - Clicks `"Salvar Localização"`.
   - Database enforces geographic integrity constraints (`farms_brazil_latitude`, `farms_brazil_longitude`, `farms_brazil_state`).
4. **Profile & Security Settings (`#tela-perfil`):**
   - User navigates to `#tela-perfil` to update personal contact info or change account password via `supabase.auth.updateUser()`.

---

## 3. Cross-Cutting UX Patterns & Ergonomic Standards

### 3.1 Brazilian Input Masking & Formatting Standards
- **Currency:** `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` everywhere.
- **Tax IDs:** Dynamic formatting switching between CPF (`000.000.000-00`) and CNPJ (`00.000.000/0000-00`).
- **Dates:** Brazilian format (`DD/MM/YYYY`) across all tables and display cards.

### 3.2 Global Search (`Ctrl+K` / `Cmd+K`)
- Omnipresent search bar indexed across Invoices, Animals (by tag and breed), and Compliance Documents simultaneously.
- Keyboard shortcut `Ctrl+K` focuses search input immediately from any screen.
- Typing $\ge 2$ characters displays a categorized floating result drawer with instant keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`).

### 3.3 Safe DOM Rendering & XSS Elimination
- All dynamic database text is injected via DOM APIs (`textContent`, `createElement`, `DocumentFragment`).
- Zero unescaped `innerHTML` with user-supplied or database-derived content.

### 3.4 Responsive Device Ergonomics
- **Desktop ($\ge 901\text{px}$):** Persistent 260px sidebar, expanded 2-column data grids, multi-column tables, sticky topbar.
- **Mobile / Tablet ($\le 900\text{px}$):** Collapsible off-canvas sidebar with touch overlay, full-width single-column cards, sticky topbar with hamburger toggle, and Floating Action Button (FAB `＋`) for rapid mobile invoice creation.

### 3.5 Accessibility (WCAG 2.1 AA Compliance)
- Visual elements maintain $\ge 4.5:1$ contrast ratio in both Light and Dark themes.
- Form inputs have explicit labels or `aria-label` bindings.
- Modals implement focus traps and close safely on `Escape`.
- Ephemeral feedback uses `#toast` configured as an ARIA live region (`role="status" aria-live="polite"`).
