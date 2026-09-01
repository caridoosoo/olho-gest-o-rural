const fs = require('fs');
const path = require('path');

const analysisContent = `# OLHO — Comprehensive Feature & Specification Mining Analysis

**Author:** Specification Miner (Phase 0 Survey Agent)  
**Date:** 2026-08-24  
**Scope:** Complete repository survey (\`ORIGINAL_REQUEST.md\`, \`ARCHITECTURE.md\`, \`SECURITY_AUDIT.md\`, \`IMPLEMENTATION_LOG.md\`, \`supabase/migrations/*.sql\`, \`supabase/tests/*.sql\`, \`scripts/\`, and \`index.html\`).

---

## 1. Executive Summary & Architecture Baseline

OLHO is a rural management single-page application (SPA) designed for Brazilian farmers and cattle ranchers. It combines agricultural accounting, NF-e invoice management, herd tracking, land compliance documentation, real-time agro-climatic forecasting, and financial business intelligence into a unified interface.

### Architectural Tiers:
1. **Frontend Client (\`index.html\`)**:
   - Single-page application without heavy framework dependencies.
   - Built with semantic HTML5, CSS responsive design system (supporting dark/light theme and 900px mobile breakpoint), and vanilla JavaScript.
   - CDN dependencies: \`@supabase/supabase-js@2.49.4\` (UMD) and \`chart.js@4.4.4\` (UMD).
   - External APIs: Open-Meteo Geocoding & Weather Forecast APIs (free, unauthenticated).
   - 12 active UI screen views, 4 authentication sub-views, 2 modals, 1 toast notification system, and global keyboard shortcuts.
2. **Backend & Database (\`supabase/\`)**:
   - PostgreSQL with Supabase Auth, Row Level Security (RLS), and Role-Based Access Control (RBAC).
   - 6 ordered SQL migrations defining 17 tables (including core auth profiles, multi-tenant organizations/farms, RBAC catalog & bindings, financial ledger, parties, livestock, compliance documents, and crop registries).
   - Deny-by-default security model with strict \`FORCE ROW LEVEL SECURITY\`, immutable foreign key/tenant/creator triggers, last active owner protection, private profiles, and soft delete filters.

---

## 2. Complete Feature Inventory

### Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | Auth & Tenant | E-mail/Password Sign Up | Registers a new user account with profile metadata (\`nome\`, \`cpf_cnpj\`, \`fazenda\`). | Email, Password (min 12 chars, strong), Full Name, CPF/CNPJ, Farm Name | Triggers \`auth.users\` insert -> runs \`handle_new_user()\` trigger creating \`profile\`, \`organization\`, \`farm\`, \`farm_member\`, and \`owner\` role binding. | Displays inline error \`erro-cad\` on weak password, empty fields, or network failure. | \`index.html:1675\`, \`202603210003_security.sql:139\` |
| 2 | Auth & Tenant | Password Sign In | Authenticates existing user via Supabase Auth API (\`signInWithPassword\`). | Email, Password | Supabase Auth JWT session, triggers \`iniciarSessao(user)\` and renders main app. | Clears password field, shows generic Brazilian Portuguese error on \`erro-login\`. | \`index.html:1664\` |
| 3 | Auth & Tenant | Password Reset Request | Sends password reset email link via \`resetPasswordForEmail\`. | Email | Success message in \`#auth-status\` instructing user to check inbox. | Inline error in \`erro-rec\` on failure. | \`index.html:1690\` |
| 4 | Auth & Tenant | Recovery Password Update | Sets new password when redirected with \`#access_token\` and \`PASSWORD_RECOVERY\` event. | New Password, Confirm Password (both validated with \`senhaForte\`) | Updates user credentials via \`updateUser({password})\`, logs in user, toast confirmation. | Displays error in \`erro-nova-senha\` if passwords mismatch or fail strength test. | \`index.html:1696\`, \`2655\` |
| 5 | Auth & Tenant | Profile Password Change | In-app password update from Profile screen. | New Password, Confirm Password | Updates user credentials via \`updateUser({password})\`, clears inputs, toast notification. | Toast alert on validation failure or API error. | \`index.html:1704\` |
| 6 | Auth & Tenant | Session Auto-Restore & Refresh | Automatically checks existing session via \`getSession()\` and \`getUser()\`, observing \`onAuthStateChange\`. | Stored Supabase auth token in client storage | Unlocks app if valid session exists; redirects to login on \`SIGNED_OUT\` or expiry. | Fail-closed: forces clean login state on corruption or expired session. | \`index.html:2652-2672\` |
| 7 | Auth & Tenant | Session Expiration On Visibility | Re-validates session via \`getUser()\` whenever browser tab becomes visible (\`visibilitychange\`). | Browser visibility event | Keeps app state in sync or logs out if token revoked. | Signs out local scope and shows \`Sua sessão expirou. Entre novamente.\` | \`index.html:2667-2671\` |
| 8 | Auth & Tenant | Logout (\`sair\`) | Revokes server session via \`supabase.auth.signOut()\` and wipes in-memory tenant state. | User click on logout button (sidebar or topbar) | Navigates to login screen, clears in-memory state and charts. | Fallback: locks UI locally if remote call fails. | \`index.html:1744\` |
| 9 | Auth & Tenant | Tenant Auto-Bootstrap (\`ensure_my_tenant\`) | Idempotent PostgreSQL RPC ensuring profile, organization, farm, member, and owner role exist for authenticated user. | \`auth.uid()\` | Returns \`(farm_id, organization_id)\`. | Raises exception if unauthenticated or database corrupt. | \`202603210003_security.sql:176\`, \`index.html:1715\` |
| 10 | Auth & Tenant | Multi-Farm Switcher | Allows users with multiple farm memberships to switch active farm context dynamically. | Selected Farm ID from dropdown | Updates \`activeFarmId\`, \`activeOrganizationId\`, re-queries farm data, updates sidebar and UI. | Toasts error if selected farm is unauthorized; clears data. | \`index.html:1727-1742\`, \`202603210006_phase4_multi_farm.sql\` |
| 11 | Auth & Tenant | Organization-Scoped Multi-Farm Creation | RPC allowing owners to spawn additional farms within existing organization without duplicating tenant entities. | \`target_organization_id\`, \`farm_name\` | Returns new \`farm_id\`, auto-creates membership and owner binding. | Raises exception if caller lacks \`tenant.manage\` or inputs invalid. | \`202603210006_phase4_multi_farm.sql:110\` |
| 12 | Properties & Location | Farm Profile Management | Displays and edits farm registration details (name, registration number, total area, productive/pasture area, lat/lng, municipality, state). | Property form fields (\`loc-nome\`, \`loc-matricula\`, \`loc-area\`, \`loc-pastagem\`, etc.) | Updates \`public.farms\` row via Supabase Client; updates UI headers. | Displays toast error if update rejected by database constraint. | \`index.html:2084\`, \`202603210006_phase4_multi_farm.sql\` |
| 13 | Properties & Location | Browser Geolocation Capture | Obtains GPS coordinates via HTML5 \`navigator.geolocation.getCurrentPosition\`. | Browser GPS sensor / location permission | Fills Latitude and Longitude inputs with 6 decimal precision; updates display coordinates and creates Google Maps link. | Displays toast \`⚠️ Não foi possível obter a localização\` on denial or timeout. | \`index.html:2065-2082\` |
| 14 | Properties & Location | External Map Deep-Link | Generates dynamic link to Google Maps coordinates (\`https://www.google.com/maps?q={lat},{lng}\`). | Latitude and Longitude values | Opens external map in browser. | Requires valid lat/long. (Audit note: needs \`rel="noopener noreferrer"\`). | \`index.html:2078\` |
| 15 | Financial Management | Manual NF / Financial Entry | Records revenue or expense transaction with header and item details. | Entry type (despesa/receita), Doc number, Date, Supplier/Customer, Total Value, Category, Subitem, Qty, Unit, Description, Notes | Inserts \`parties\`, \`financial_entries\`, \`financial_entry_items\` in Supabase; updates dashboard and caches. | Rollback via soft delete on partial failures; toasts validation warnings. | \`index.html:1855-1867\` |
| 16 | Financial Management | Entry Type Switching | Toggles form mode between Expense (\`despesa\`) and Revenue (\`receita\`). | Select dropdown change (\`nf-tipo\`) | Adjusts section header; defaults revenue to Category \`27.0 (Lucro bruto)\` or resets for expense. | None. | \`index.html:2299-2313\` |
| 17 | Financial Management | Local AI / Keyword Auto-Categorization | Automatically predicts and suggests the appropriate category and subitem from invoice text. | Text typed in Description or NF number (\`nf-descricao\`, \`nf-numero\`) | Highlights suggested category badge (\`nf-sugestao\`), sets category and subitem dropdowns. | Silently hides suggestion box if no keyword score match. | \`index.html:1827-1850\` |
| 18 | Financial Management | NF-e XML File Parsing | Reads and parses Brazilian NF-e XML format entirely client-side via \`DOMParser\`. | \`.xml\` file (via file input or drag-and-drop) | Extracts \`<nNF>\`, \`<dhEmi>\`/\`<dEmi>\`, \`<xNome>\`, \`<vNF>\`, \`<xProd>\`; populates form and triggers category suggestion. | Shows error message in \`#nf-xml-status\` if XML is malformed or not an NF-e. | \`index.html:2318-2386\` |
| 19 | Financial Management | NF-e PDF Selection | File drop and selection handler for invoice PDFs. | \`.pdf\` file | Displays attached filename and prompts user to verify data manually. | Rejects non-XML/non-PDF files with toast alert. | \`index.html:2340-2394\` |
| 20 | Financial Management | Drag-and-Drop Dropzone | Interactive drop zone supporting dragover, dragleave, and drop events for invoices. | File drag-and-drop onto \`#nf-drop-area\` | Captures file to hidden input and triggers \`lerArquivoNF\`. | Visual feedback via CSS \`.dragover\`. | \`index.html:2405-2423\` |
| 21 | Financial Management | 27 Fixed Financial Categories | Displays standard agricultural chart of accounts based on rural management spreadsheet. | User navigation to Categories screen | Renders 27 accordion items with codes, names, sub-items, and live expense totals. | None. | \`index.html:1926-1958\`, \`202603210004_seed_categories.sql\` |
| 22 | Financial Management | Custom Category Items | Allows ranchers to append farm-specific custom sub-items to system categories. | Category ID, Custom Item Name, Default Unit, Notes | Persists in \`finance_category_items\` with \`is_custom=true\` and \`farm_id\`; appears in invoice dropdowns. | Rejects duplicates within category; validates non-empty name. | \`index.html:2582-2601\`, \`202603210002_domain.sql:37\` |
| 23 | Financial Management | Custom Item Deletion | Removes custom sub-item from category registry. | Custom Item ID / Index | Removes item from database / memory; refreshes tables and selects. | Prompts user confirmation via \`confirm()\`. | \`index.html:2603-2611\` |
| 24 | Reports & BI | Period & Keyword Filtered Reports | Consolidates financial entries filtered by month or annual view and text search. | Month (\`rel-mes\`), Period (\`rel-period\`), Search string (\`rel-busca\`) | Generates summary alert (count & total), Category breakdown table with percentages, and Full itemized entries table. | Shows notice if no entries match filter. | \`index.html:1962-1998\` |
| 25 | Reports & BI | Financial Report CSV Export | Exports active consolidated report to RFC-4180 / Excel-compatible CSV with UTF-8 BOM (\`\\ufeff\`) and semicolon delimiters. | Filtered report dataset (\`relatorioAtual\`) | Generates and triggers browser download of \`notas-fiscais-olho.csv\`. | Toasts warning if no report is active. | \`index.html:2284-2294\` |
| 26 | Analytics & Charts | Financial Overview KPI Cards | Calculates and displays Total Expenses, Total Revenues, Net Result, and Profit Margin. | \`estado.notas\` | Renders styled KPI cards with color-coded positive (green) / negative (red) margins. | Gracefully displays zero amounts on empty data. | \`index.html:2451-2458\` |
| 27 | Analytics & Charts | Monthly Revenue vs Expense Bar Chart | 12-month dual-bar Chart.js visual showing monthly comparison of revenue and expenses. | Grouped monthly sums from \`estado.notas\` | Responsive HTML5 Canvas bar chart with customized currency axis ticks (\`R$k\`). | Destroys previous chart instance before rendering to avoid memory leaks. | \`index.html:2464-2479\` |
| 28 | Analytics & Charts | Category Expense Donut Chart | Chart.js doughnut chart breaking down top expense categories with percentage cutout. | Expense entries grouped by category | Doughnut chart with legend positioned right. | Falls back to single gray segment on empty data. | \`index.html:2481-2497\` |
| 29 | Analytics & Charts | Cumulative Net Result Line Chart | Chart.js line chart showing year-to-date accumulated net cashflow trend. | Monthly net cumulative sums | Area-filled line chart with green fill for positive and red fill for negative result. | Responsive canvas scaling. | \`index.html:2499-2516\` |
| 30 | Analytics & Charts | Top Expense Categories List | Ranked visual horizontal bar list of top expense categories. | Summed expenses per category | Renders top 6 categories with proportional CSS bar widths and formatted values. | Displays empty notice if no expenses recorded. | \`index.html:2518-2535\` |
| 31 | Cattle / Herd | Livestock Registration | Registers farm animals with identification and biological metrics. | Tag number (\`brinco\`), Category (Vaca, Touro, Bezerra, Bezerro, Novilha, Garrote, Boi), Breed, Weight (kg), Birth date, Status (Ativo, Vendido, Morto) | Inserts row in \`public.animals\` linked to \`farm_id\`; updates herd KPIs. | Requires tag number; toasts database/permission errors. | \`index.html:2207\` |
| 32 | Cattle / Herd | Herd KPI Counters | Computes live counts of Active Cattle, Matrizes (Cows + Heifers), Bulls, and Calves. | \`estado.animais\` | Updates dashboard and herd management KPI summary cards. | Filters by \`status === 'Ativo'\`. | \`index.html:2176-2182\` |
| 33 | Cattle / Herd | Herd Filtering & Search | Filters animal table by tag number, category, breed, and status. | Search input (\`reb-busca\`), Status dropdown (\`reb-status\`) | Renders filtered animal table rows with status badges. | Shows empty table notice if no matching animals. | \`index.html:2166-2203\` |
| 34 | Cattle / Herd | Animal Deletion (Soft Delete) | Deactivates animal record from active herd. | Animal index / UUID | Sets \`deleted_at = now()\` in \`public.animals\`; refreshes herd list. | Requires user confirmation via \`confirm()\`. | \`index.html:2209\` |
| 35 | Cattle / Herd | Herd CSV Export | Exports active/filtered livestock register to CSV. | Filtered animals dataset (\`getRebanhoFiltrado()\`) | Triggers download of \`rebanho-olho.csv\`. | Toasts warning if list is empty. | \`index.html:2274-2282\` |
| 36 | Documents & Compliance | Document Registration & Editing | Manages statutory rural property documents, environmental licenses, and certificates. | Document Type (CCIR, ITR, SNCR, GTA, CAR, ART, Licença Ambiental, Contrato, Matrícula, Outro), Number/Protocol, Issue Date, Expiry Date, Notes | Inserts or updates \`public.documents\` in database; closes modal. | Displays toast error on network or permission failure. | \`index.html:2154-2160\` |
| 37 | Documents & Compliance | Expiration Calculation & Badging | Calculates remaining validity days and assigns color-coded compliance status badges. | Expiration date (\`expires_on\`) compared against current date | Badges: \`EM DIA\` (green, >30d), \`VENCE EM X DIAS\` (amber, <=30d), \`VENCIDO\` (red, <0d), \`SEM VALIDADE\` (gray). | Safe handling of null expiration dates. | \`index.html:2092-2104\` |
| 38 | Documents & Compliance | Document Filtering & Search | Filters document registry by status (todos, vencidos, vencendo, sem-validade) and text search. | Search input (\`doc-busca\`), Filter select (\`doc-filtro\`) | Renders document card grid with contextual icons. | Shows empty state notice when no matching documents. | \`index.html:2106-2149\` |
| 39 | Documents & Compliance | Document Deletion (Soft Delete) | Soft-deletes expired or obsolete compliance documents. | Document index / UUID | Sets \`deleted_at = now()\` in \`public.documents\`; refreshes list. | Requires user confirmation via \`confirm()\`. | \`index.html:2161\` |
| 40 | Documents & Compliance | Document CSV Export | Exports document compliance registry to CSV with dates and observations. | Filtered document dataset (\`getDocumentosFiltrados()\`) | Triggers download of \`documentos-olho.csv\`. | Toasts warning if list is empty. | \`index.html:2264-2272\` |
| 41 | Weather & Telemetry | Live Weather by City & State | Fetches current atmospheric weather via Open-Meteo REST API using city geocoding. | City (\`clima-cidade\`), State (\`clima-estado\`), or farm coordinates | Updates temperature, description, weather icon, humidity (%), wind speed (km/h), and precipitation (mm). | Fallback coordinates if geocoding yields no results; error handling in catch block. | \`index.html:2003-2030\` |
| 42 | Weather & Telemetry | 7-Day Weather Forecast | Displays upcoming weekly forecast with daily high/low temperatures and precipitation sums. | Daily forecast array from Open-Meteo (\`temperature_2m_max\`, \`temperature_2m_min\`, \`precipitation_sum\`) | Renders 7 forecast card items with day of week and weather icons. | Renders gracefully on API response. | \`index.html:2031-2044\` |
| 43 | Weather & Telemetry | Derived Agro-Climatic Alerts | Generates rule-based farming operational alerts from live telemetry. | Wind speed, Precipitation, Temp Max, Temp Min, Relative Humidity | Alerts: Strong winds (avoid spraying), Heavy rain (delay field operations), Extreme heat (cattle heat stress), Low temp (monitor young calves), High humidity (fungal risk), or Favorable conditions. | Defaults to positive green alert if no risk condition triggered. | \`index.html:2045-2055\` |
| 44 | User Profile | Profile Metadata Update | Updates producer name, farm name, and contact phone in Supabase Auth user metadata. | Full Name (\`edit-nome\`), Farm Name (\`edit-fazenda\`), Phone (\`edit-tel\`) | Calls \`supabaseClient.auth.updateUser()\`; updates sidebar, avatars, and inputs. | Validates non-empty name; handles API errors with toast. | \`index.html:2220-2230\` |
| 45 | Cross-Cutting | Unified Global Search | Global search bar indexing Invoices, Documents, and Livestock simultaneously. | Search input (\`#global-search\`), min 2 chars | Floating overlay popup with categorized results (top 3 per entity) and quick navigation on enter/click. | Closes overlay on click outside or backspace. | \`index.html:1501-1597\` |
| 46 | Cross-Cutting | Theme Customization (Dark/Light) | Toggles dark and light mode UI themes with CSS variable switching. | User toggle button (topbar) or system color scheme preference | Sets \`data-theme\` attribute on \`<body>\`; saves choice to \`localStorage\` (\`olho_theme\`). | Defaults to system \`prefers-color-scheme\` if no stored preference. | \`index.html:1455-1473\` |
| 47 | Cross-Cutting | Offline / Online Connectivity Monitor | Tracks network connectivity using \`window.addEventListener('online'/'offline')\`. | Browser \`navigator.onLine\` status | Updates topbar status pill (\`● Online\` in green / \`● Offline\` in red). | Updates dynamically as connection drops/restores. | \`index.html:1492-1499\` |
| 48 | Cross-Cutting | Keyboard Shortcuts | Productivity accelerator shortcuts for desktop power users. | \`Ctrl/Cmd + K\` (Focus search), \`Ctrl/Cmd + N\` (New invoice), \`Escape\` (Close drawer/modals) | Triggers respective DOM actions / navigation. | Prevents default browser handlers. | \`index.html:2674-2685\` |
| 49 | Cross-Cutting | Toast Notification System | Global ephemeral banner notification for user feedback. | Message string, automatic 3-second dismissal timeout | Animated toast element \`#toast\` with ARIA live region. | Queues/resets timeout on subsequent calls. | \`index.html:2239-2244\` |
| 50 | Cross-Cutting | CSV Formula Injection Defense Base | Sanitizes delimited text fields for safe spreadsheet opening. | Text values | Wraps fields containing quotes, semicolons, or newlines in standard RFC-4180 quotes with escaped inner quotes. | Security enhancement needed for leading \`=,+,-,@\`. | \`index.html:2246-2252\` |

---

## 3. Edge Cases & Observed Behaviors

| # | Feature | Input / Condition | Observed Behavior |
|---|---------|-------------------|-------------------|
| 1 | Auth Password Validation | Password < 12 chars or missing symbols/uppercase/numbers (e.g. \`senha123\`) | \`senhaForte()\` returns false; signup/reset rejected with inline error without network request. |
| 2 | CPF/CNPJ Masking | 11 digits (\`12345678901\`) vs 14 digits (\`12345678000199\`) | Formats as \`123.456.789-01\` (CPF) or \`12.345.678/0001-99\` (CNPJ) on input automatically. |
| 3 | Multi-Farm RLS Access | User queries data with active membership in Farm A but crafts query for Farm B ID | Database RLS policy evaluates \`has_farm_permission(farm_id)\` -> returns 0 rows; writes blocked with \`42501\`. |
| 4 | Immutable Scope Protection | Attacker executes \`UPDATE animals SET farm_id = 'other-farm-uuid'\` | Trigger \`reject_protected_column_changes\` fires with exception \`animal scope/creator is immutable\`. |
| 5 | Last Owner Defense | Owner attempts to suspend or delete their own active membership on sole-owner farm | Trigger \`prevent_last_active_owner_loss\` aborts transaction: \`Cannot remove or suspend the last active owner\`. |
| 6 | NF-e XML Special Namespaces | NF-e XML with default namespace vs prefixed \`nfe:\` tags | \`parsearNFeXML\` uses fallback \`getElementsByTagNameNS('http://www.portalfiscal.inf.br/nfe', tag)\` to guarantee extraction. |
| 7 | NF-e XML Missing Fields | Empty or non-XML text file uploaded | Parser throws \`XML não reconhecido como NF-e\`; UI catches error and renders red banner instructing manual entry. |
| 8 | Document Expiration Thresholds | Document expires today, in 15 days, in 31 days, or already expired | Evaluates \`diff\`: < 0 -> \`VENCIDO\` (badge-terra), <= 30 -> \`VENCE EM X DIAS\` (amber), > 30 -> \`EM DIA\` (badge-verde). |
| 9 | Document Null Expiry | Document has no expiration date (\`expires_on = null\`) | Classifies as \`SEM VALIDADE\` (badge-cinza); does not fail mathematical date diff. |
| 10 | Livestock Tag Uniqueness | Inserting duplicate animal tag within same farm | \`animals_farm_tag_uidx\` unique partial index blocks duplicate active tag with error code \`23505\`. |
| 11 | Financial Item Sum / Scope | Inserting custom item extending non-system category or cross-farm | Trigger \`finance_category_items_validate_scope\` aborts with \`Custom items must extend a system category and belong to a farm\`. |
| 12 | Brazilian Geographical Coordinates | Farm coordinates outside Brazil (e.g. Latitude 50.0, Longitude 10.0) | Constraint \`farms_brazil_latitude\` / \`farms_brazil_longitude\` rejects update with check violation. |
| 13 | Brazilian State Code | Invalid UF string (e.g. \`XX\` or lowercase \`to\`) | Constraint \`farms_brazil_state\` rejects invalid two-letter acronyms. |
| 14 | Open-Meteo Network Failure | Internet offline or Open-Meteo endpoint unreachable | Catches fetch error; sets temperature to \`--°C\` and description to \`Erro ao carregar clima\` without crashing app. |
| 15 | Global Search Short Input | Search term < 2 characters | Immediately hides results dropdown and clears search DOM. |

---

## 4. Complete User Workflows

### 4.1 Authentication & Tenant / Multi-Farm Workflow
\`\`\`
[User Visits App]
        │
        ▼
[Check Local Config] ──(Invalid / Missing)──► [Show Config Error Banner & Disable Inputs]
        │
     (Valid)
        ▼
[Supabase getSession()]
   ├── No Session ──────► [Show Login Screen (Tabs: Entrar / Criar Conta / Recuperar)]
   └── Active Session ──► [Validate getUser()] ──(Valid)──► [RPC: ensure_my_tenant()]
                                                                   │
                                                                   ▼
                                                            [Fetch Profile & Farms]
                                                                   │
                                                                   ▼
                                                            [Select Preferred / First Farm]
                                                                   │
                                                                   ▼
                                                            [carregarDadosFazenda()] ──► [Render App]
\`\`\`

### 4.2 Financial Management & NF-e Workflow
1. **Initiation:** User navigates to \`Lançar NF\` (or presses \`Ctrl+N\` or clicks Quick Action).
2. **Input Method Choice:**
   - **Method A (XML Drag-and-Drop / Upload):** User drops NF-e XML. FileReader parses tags. Number, date, supplier, amount, and description auto-fill.
   - **Method B (PDF Upload):** User selects PDF. App displays attached tag and prompts manual entry.
   - **Method C (Manual Entry):** User types invoice details directly.
3. **Local AI Category Suggestion:** As description or number is typed, \`sugerirCategoria()\` scores keywords against 12 dictionary entries and auto-selects the primary category & subitem.
4. **Submission (\`salvarNF()\`):**
   - Upserts Supplier/Customer in \`parties\` (linked to \`farm_id\`).
   - Inserts \`financial_entries\` (with \`entry_type\`, \`total_amount\`, \`party_id\`, \`created_by\`).
   - Inserts \`financial_entry_items\` (with \`category_id\`, \`category_item_id\`, \`quantity\`, \`unit\`, \`unit_amount\`).
   - Reloads farm dataset and triggers toast notification.

### 4.3 Cattle & Livestock Management Workflow
1. **Registration:** User opens \`Cadastrar Animal\` modal (\`#modal-animal\`).
2. **Form Entry:** Enters ear tag number (\`brinco\`), category, breed, weight, birth date, and status (\`Ativo\`, \`Vendido\`, \`Morto\`).
3. **Persistence:** Inserts into \`public.animals\` with active \`farm_id\`.
4. **Monitoring & Reporting:**
   - Real-time updates to KPI summary cards (Total, Matrizes, Bulls, Calves).
   - Filterable table view by status and text.
   - Export to CSV format.
   - Soft-delete option for record archiving.

### 4.4 Statutory Documents & Compliance Workflow
1. **Registration:** User opens \`Adicionar Documento\` modal (\`#modal-doc\`).
2. **Document Selection:** Selects type (CCIR, ITR, SNCR, GTA, CAR, ART, Environmental License, Lease Contract, Title Deed, Other).
3. **Validity Management:** Sets issue and expiration dates.
4. **Compliance Tracking:**
   - Automated color-coded badge calculation based on days to expiration.
   - Filter by status (Vencidos, Vence em 30 dias, Sem validade).
   - Export full compliance dossier to CSV.

### 4.5 Agro-Climatic Intelligence Workflow
1. **Coordinate / City Sourcing:** Uses farm registered municipality/state or browser GPS coordinates.
2. **Geocoding & Forecast APIs:** Calls Open-Meteo REST API for current metrics and 7-day forecast.
3. **Agricultural Expert Rules:**
   - Wind > 40 km/h -> Warning: Avoid spraying operations.
   - Rain > 5 mm -> Warning: Delay field and soil operations.
   - Temp > 38°C -> Danger: Cattle heat stress prevention.
   - Temp < 12°C -> Info: Monitor newborn calves.
   - Humidity > 85% -> Warning: High fungal risk in pasture.

---

## 5. Comprehensive Database Schema & Security Matrix

### 5.1 Entities & Relational Map

1. **\`public.profiles\`**: Extends \`auth.users\`. Fields: \`id\` (PK), \`full_name\`, \`cpf_cnpj\`, \`phone\`, timestamps.
2. **\`public.organizations\`**: Top-level tenant entity. Fields: \`id\` (PK), \`name\`, \`created_by\` (FK profiles), timestamps.
3. **\`public.farms\`**: Operational farm property. Fields: \`id\` (PK), \`organization_id\` (FK), \`name\`, \`legal_name\`, \`tax_id\`, \`registration_number\`, \`area_hectares\`, \`productive_area_hectares\`, \`pasture_hectares\`, \`main_activity\`, \`postal_code\`, \`address_line\`, \`address_number\`, \`address_complement\`, \`district\`, \`municipality\`, \`state_code\`, \`latitude\`, \`longitude\`, timestamps, \`deleted_at\`.
4. **\`public.farm_members\`**: Membership mapping users to farms. Fields: \`id\` (PK), \`farm_id\` (FK), \`organization_id\`, \`user_id\` (FK profiles), \`status\` (\`active\`, \`invited\`, \`suspended\`), timestamps.
5. **\`public.roles\`**: RBAC role catalog (\`owner\`, \`manager\`, \`viewer\`). Fields: \`id\` (PK), \`code\`, \`name\`, \`description\`, \`is_system\`, timestamps.
6. **\`public.permissions\`**: RBAC permission catalog (\`tenant.manage\`, \`finance.read\`, \`finance.write\`, \`animals.read\`, \`animals.write\`, \`documents.read\`, \`documents.write\`). Fields: \`id\` (PK), \`code\`, \`description\`, timestamps.
7. **\`public.role_permissions\`**: Mapping roles to permissions. Fields: \`(role_id, permission_id)\` PK.
8. **\`public.role_bindings\`**: Grants roles to farm members. Fields: \`id\` (PK), \`farm_member_id\` (FK), \`role_id\` (FK), \`organization_id\` (FK), \`farm_id\` (FK), \`granted_by\` (FK profiles), timestamps.
9. **\`public.parties\`**: Unified counterparties (Suppliers and Customers). Fields: \`id\` (PK), \`farm_id\` (FK), \`name\`, \`tax_id\`, \`is_supplier\`, \`is_customer\`, \`notes\`, timestamps, \`deleted_at\`.
10. **\`public.finance_categories\`**: Financial categories (27 system categories + custom). Fields: \`id\` (PK), \`farm_id\` (FK, null for system), \`code\`, \`name\`, \`is_system\`, timestamps, \`deleted_at\`.
11. **\`public.finance_category_items\`**: Sub-items per category. Fields: \`id\` (PK), \`category_id\` (FK), \`farm_id\` (FK, null for system), \`name\`, \`default_unit\`, \`notes\`, \`is_custom\`, timestamps, \`deleted_at\`.
12. **\`public.financial_entries\`**: Financial transaction ledger headers. Fields: \`id\` (PK), \`farm_id\` (FK), \`entry_type\` (\`expense\`, \`revenue\`), \`document_number\`, \`issue_date\`, \`party_id\` (FK), \`description\`, \`total_amount\`, \`notes\`, \`source\` (\`manual\`, \`nfe_xml\`, \`local_import\`), \`created_by\` (FK profiles), timestamps, \`deleted_at\`.
13. **\`public.financial_entry_items\`**: Normalized line items. Fields: \`id\` (PK), \`financial_entry_id\` (FK), \`farm_id\` (FK), \`category_id\` (FK), \`category_item_id\` (FK), \`description\`, \`quantity\`, \`unit\`, \`unit_amount\`, \`total_amount\`, timestamps.
14. **\`public.animals\`**: Livestock records. Fields: \`id\` (PK), \`farm_id\` (FK), \`tag_number\`, \`category\`, \`breed\`, \`weight_kg\`, \`birth_date\`, \`status\` (\`Ativo\`, \`Vendido\`, \`Morto\`), \`created_by\` (FK profiles), timestamps, \`deleted_at\`.
15. **\`public.documents\`**: Statutory land and compliance documents. Fields: \`id\` (PK), \`farm_id\` (FK), \`document_type\`, \`document_number\`, \`issued_on\`, \`expires_on\`, \`notes\`, \`created_by\` (FK profiles), timestamps, \`deleted_at\`.
16. **\`public.crop_catalog\` & \`public.farm_crops\`**: Agricultural crop catalog and farm crop plantings. Fields: \`id\` (PK), \`farm_id\`, \`crop_id\`, \`cultivated_area_hectares\`, \`notes\`, timestamps, \`deleted_at\`.
17. **\`public.legacy_import_batches\`**: Idempotent audit ledger for client data migrations. Fields: \`id\` (PK), \`farm_id\`, \`user_id\`, \`source_key_hash\`, \`imported_counts\`, timestamps.

### 5.2 RLS & RBAC Authorization Matrix

| Table | Anonymous (\`anon\`) | Viewer Role | Manager Role | Owner Role | Security Policies & Enforcement |
|---|---|---|---|---|---|
| \`profiles\` | Denied | Read self only; update self | Read self only; update self | Read self only; update self | \`profiles_select_self\`, \`profiles_update_self\` (FORCE RLS, immutable PK). |
| \`organizations\` | Denied | Read member orgs | Read member orgs | Read & update member orgs | \`organizations_select_member\`, \`organizations_update_manager\`. |
| \`farms\` | Denied | Read active member farms | Read active member farms | Read, update active farms, create via RPC | \`farms_select_member\`, \`farms_update_manager\`, soft delete filter. |
| \`farm_members\` | Denied | Read farm members | Read farm members | Read, insert, update farm members | \`farm_members_select_same_farm\`, \`farm_members_update_manager\`, \`keep_owner\` trigger. |
| \`role_bindings\` | Denied | Read farm bindings | Read farm bindings | Read, insert, delete bindings | \`role_bindings_select_member\`, scope validation trigger. |
| \`parties\` | Denied | Read active (\`deleted_at is null\`) | Read, insert, update | Read, insert, update | Filtered by \`has_farm_permission(farm_id, 'finance.read'/'write')\`. |
| \`finance_categories\` | Denied | Read system + farm | Read system + farm, insert custom | Full management | System categories global (\`farm_id is null\`); custom categories scoped. |
| \`finance_category_items\`| Denied | Read system + farm | Read system + farm, insert custom | Full management | Scope trigger ensures custom items belong to system cat & farm. |
| \`financial_entries\` | Denied | Read active | Read, insert, update (soft-del) | Read, insert, update (soft-del) | Scoped by \`farm_id\`; creator immutable; hard DELETE revoked. |
| \`financial_entry_items\` | Denied | Read | Read, insert, update, delete | Read, insert, update, delete | Hard delete allowed for item lines by finance writers. |
| \`animals\` | Denied | Read active | Read, insert, update (soft-del) | Read, insert, update (soft-del) | Scoped by \`farm_id\`; tag unique per farm; hard DELETE revoked. |
| \`documents\` | Denied | Read active | Read, insert, update (soft-del) | Read, insert, update (soft-del) | Scoped by \`farm_id\`; hard DELETE revoked. |
| \`farm_crops\` | Denied | Read active | Read, insert, update (soft-del) | Read, insert, update (soft-del) | Scoped by \`farm_id\`; immutable identity. |
| \`legacy_import_batches\`| Denied | Denied | Denied | Read, insert own batches | Scoped to owner with \`tenant.manage\`. |

---

## 6. Brazilian Business Rules & Localization Specifications

1. **Currency & Numbers:**
   - Standard BRL formatting via \`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })\`.
   - Numeric inputs accept decimals with comma/dot conversions. Decimal precision: currency (2 decimal places), weights (3 decimal places: kg), areas (4 decimal places: hectares), coordinates (6 decimal places: GPS).
2. **Tax IDs (CPF / CNPJ):**
   - Dynamic masking: 11 digits for CPF (\`000.000.000-00\`) vs 14 digits for CNPJ (\`00.000.000/0000-00\`).
   - Readonly display on user profile; stored in user metadata for compatibility.
3. **Brazilian Geographic & Administrative Validation:**
   - 27 Federative Units (\`state_code\` in \`AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO\`).
   - Territorial boundary box checks: Latitude between \`-33.7500\` and \`5.3000\`; Longitude between \`-73.9900\` and \`-28.8400\`.
   - Area hierarchy: Productive area (\`productive_area_hectares\`) must be non-negative and \`<= area_hectares\`.
4. **CSV Delimiters & UTF-8 BOM:**
   - Semicolon (\`;\`) column separator for native Brazilian Portuguese Excel compatibility.
   - Lead byte \`\\ufeff\` (UTF-8 BOM) to preserve accented characters (\`ç\`, \`ã\`, \`é\`, \`ó\`).
   - Value escaping for quotes, semicolons, and multi-line breaks.

---

## 7. Remediation Acceptance Criteria & Verification Map

| Criterion | Source Reference | Baseline State | Remediation Target | Verification Method |
|---|---|---|---|---|
| **Zero Critical / High Security Vulnerabilities** | \`ORIGINAL_REQUEST.md:95-96\`, \`SECURITY_AUDIT.md\` | Insecure local password storage (SEC-01), IDOR potential (SEC-02), XSS sinks (SEC-03), Weak CSP (SEC-04). | Fully remediate all audit findings; RLS enforced; zero unsanitized sinks. | Static AST audit, security regression tests, CSP verification. |
| **Complete Elimination of \`innerHTML\` with Dynamic Data** | \`ORIGINAL_REQUEST.md:29-31, 99\` | 34 \`innerHTML\` assignments interpolating database/user strings. | Refactor to DOM APIs (\`textContent\`, \`createElement\`, \`DocumentFragment\`, safe renderers). | Codebase regex & AST inspection (\`grep innerHTML\`). |
| **Removal of Inline Event Handlers & Styles** | \`ORIGINAL_REQUEST.md:29, 101\` | 78 inline event attributes (\`onclick\`, etc.) and 109 inline styles. | Extract to modular event listeners (\`addEventListener\`) and CSS utility classes. | Lexical scan of \`index.html\` for \`on\\w+=\` and \`style=\`. |
| **CSP Hardening & Removal of \`'unsafe-inline'\`** | \`ORIGINAL_REQUEST.md:28, 100\` | \`_headers\` contains \`'unsafe-inline'\` in script-src and style-src. | Strict CSP without \`'unsafe-inline'\`; exact origin hosts. | Validate \`_headers\` against Netlify deploy specs. |
| **Preservation of 100% Domain Features** | \`ORIGINAL_REQUEST.md:33, 97\` | Monolithic functions for 12 screens and domain workflows. | Clean modular architecture; all 50 discovered features fully operational. | Comprehensive QA browser walkthrough across all 12 screens. |
| **Multi-Tenant RLS & RBAC Verification** | \`ORIGINAL_REQUEST.md:26, 98\` | 15 tables with FORCE RLS; 59 assertions in pgTAP test suite. | Zero RLS bypass; immutable scope triggers; multi-farm isolation verified. | \`node scripts/validate-phase3.mjs\` and pgTAP execution. |
| **Safe CSV Export with Formula Injection Guard** | \`SECURITY_AUDIT.md:SEC-15\` | \`escapeCsv()\` does not sanitize leading \`=\`, \`+\`, \`-\`, \`@\`. | Prepend dangerous characters with apostrophe \`'\` to prevent spreadsheet code execution. | Unit test with formula strings (\`=SUM(A1:A10)\`, \`@cmd\`). |
| **Robust External API Error Handling** | \`SECURITY_AUDIT.md:SEC-08\` | Open-Meteo fetch calls lack timeout and status checks. | Implement \`AbortController\`, HTTP status checks, schema fallback. | Test offline/simulated 500 error responses. |

`;

const handoffContent = `# Handoff Report — Spec Miner Survey (Phase 0 Discovery)

## 1. Observation
- **Authoritative Specifications Inspected:**
  - \`ORIGINAL_REQUEST.md\`: Lines 1–118 defining 20 non-negotiable rules, multi-agent git worktree architecture, model allocations, 7 delivery phases, and 17 Acceptance Criteria / Definition of Done items.
  - \`supabase/migrations/\`: 6 migration files (\`202603210001_foundation.sql\` through \`202603210006_phase4_multi_farm.sql\`) defining 17 PostgreSQL tables, 3 system roles (\`owner\`, \`manager\`, \`viewer\`), 7 permissions, RLS policies, scope immutability triggers, last-owner defense, private profiles, and RPCs (\`ensure_my_tenant\`, \`create_farm_in_my_organization\`).
  - \`scripts/\`: Validation scripts \`validate-phase2.mjs\` and \`validate-phase3.mjs\` executed cleanly with 0 exit code (6 migrations, 15 FORCE-RLS tables, 59 pgTAP assertions).
  - \`index.html\`: 2,690 lines containing 12 UI screen sections (\`tela-login\` through \`tela-perfil\`), 4 auth forms, 2 main modals, 86 JavaScript functions, 27 system financial categories, Chart.js visualizations, Open-Meteo telemetry integration, local AI keyword auto-classification, and CSV export handlers.
  - \`SECURITY_AUDIT.md\` & \`ARCHITECTURE.md\`: 15 prioritized security findings (SEC-01 to SEC-15), 34 dynamic \`innerHTML\` sinks, 78 inline event attributes, 109 inline style attributes, and CSP weakening from \`'unsafe-inline'\`.
- **Feature Inventory Count:** 50 distinct functional capabilities and 15 specific edge cases cataloged with inputs, outputs, error behaviors, and evidence paths.

## 2. Logic Chain
1. *Baseline Verification:* The codebase is currently in Phase 3/4 database state where Supabase Auth, RBAC, and multi-farm database schemas are formalized, but client-side UI rendering in \`index.html\` remains monolithic with 34 \`innerHTML\` assignments and 78 inline handlers.
2. *Domain Completeness:* All 12 application screens (Auth, Dashboard, Lançar NF, Categorias, Itens Manuais, Relatórios, Gráficos, Clima, Localização, Documentos, Rebanho, Perfil) map directly to active business domains required by Brazilian rural producers.
3. *Security & Remediation Path:* Because the database and RLS layers are already hardened with immutable triggers and deny-by-default policies, the frontend refactoring can proceed modularly without altering Supabase schemas or breaking existing business logic.
4. *Brazilian Requirements:* Localization rules (BRL currency, CPF/CNPJ formatting, IBGE state codes, geographic coordinate bounding box, semicolon CSVs with UTF-8 BOM) are core domain constraints that must be preserved during frontend refactoring.

## 3. Caveats
- No browser automated testing suite exists yet in the workspace (identified in \`ARCHITECTURE.md\`); characterization and regression testing must rely on static validation scripts, unit tests, and browser verification during QA phases.
- Live database connections require an active Supabase local container or remote project ref; static schema validations confirm structural integrity.

## 4. Conclusion
The comprehensive specification survey and feature mining for OLHO is complete. All 50 features, 15 edge cases, 17 database entities, RBAC matrices, user workflows, and acceptance criteria have been mined, verified against authoritative repository sources, and documented in \`analysis.md\`. The Lead Orchestrator and specialized agents (Security, Architecture, State, Database, A11y, Performance, QA) have full authoritative specifications to begin Phase 1 & 2 remediation.

## 5. Verification Method
1. Inspect \`c:\\OLHO\\.agents\\spec_miner_survey\\analysis.md\` to review the full 50-feature matrix, database schemas, and workflows.
2. Run \`node scripts/validate-phase2.mjs\` and \`node scripts/validate-phase3.mjs\` from the project root to verify schema and RLS consistency.
3. Inspect \`c:\\OLHO\\index.html\` (lines 1336–2687) to cross-reference any function implementation against the feature matrix.
`;

fs.writeFileSync(path.join(__dirname, '..', '.agents', 'spec_miner_survey', 'analysis.md'), analysisContent, 'utf8');
fs.writeFileSync(path.join(__dirname, '..', '.agents', 'spec_miner_survey', 'handoff.md'), handoffContent, 'utf8');

console.log('Successfully generated analysis.md and handoff.md');

