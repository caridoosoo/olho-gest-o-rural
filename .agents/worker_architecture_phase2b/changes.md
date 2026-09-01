# Changes Record — Phase 2B Modular Architecture, State & DB

**Timestamp**: 2026-08-24T19:48:45Z  
**Agent**: `worker_architecture_phase2b`  
**Status**: IMPLEMENTED

---

## Summary of Changes

### 1. Core Layer (`src/core/`)
- **`src/core/constants.js`**: Defined immutable constants for all 27 rural accounts (`CATEGORIAS`), keyword auto-classification dictionary (`KEYWORDS`), screen header metadata (`TELA_META`), pub/sub topic channels (`EVENT_CHANNELS`), RBAC roles (`SYSTEM_ROLES`), calendar months (`MESES_PT`), units of measure (`UNIDADES_MEDIDA`), cattle categories (`ANIMAL_CATEGORIAS`), cattle statuses (`ANIMAL_STATUS`), and document types (`DOCUMENTOS_TIPOS`).
- **`src/core/state.js`**: Implemented central reactive in-memory state store with `getState()`, `setState(updater, actionName)`, `subscribe(listener)`, `resetState()`, and `clearFarmData()`.
- **`src/core/events.js`**: Implemented decoupled `EventBus` class (`on`, `off`, `emit`, `once`, `clear`) and declarative event delegation engine (`initEventDelegation`, `registerAction`, `registerSubmit`, `registerChange`, `registerInput`) to process click, submit, change, and input events globally without inline HTML attributes. Re-exports `EVENT_CHANNELS`.
- **`src/core/router.js`**: Implemented client SPA router (`initRouter`, `navigate`, `getCurrentView`, `registerRoute`) with browser popstate/hashchange support, DOM view switching (`.tela.ativa`), navigation item syncing, topbar synchronization, and localStorage state persistence.

### 2. Utilities Layer (`src/utils/`)
- **`src/utils/formatters.js`**: Implemented `formatarMoeda` (BRL currency), `formatarData` (pt-BR DD/MM/YYYY), `formatarDataExtenso` (extensive date string), `formatarDocumento` (CPF/CNPJ formatting), `formatarTelefone` (phone mask), and `formatarNumero`.
- **`src/utils/parsers.js`**: Implemented `parseNumeroBR` (pt-BR comma decimal parser), `parseMoedaBR` (currency amount parser), `mascararDoc` (input masking helper), `senhaForte` (enterprise password strength rule: >= 12 chars, upper, lower, digit, symbol), and `normalizarTexto` (accent removal for search indexing).

### 3. Domain Services Layer (`src/services/`)
- **`src/services/supabase.service.js`**: Implemented Supabase client singleton getter (`getSupabaseClient`) and public runtime configuration validator (`validateRuntimeConfig`).
- **`src/services/auth.service.js`**: Implemented Supabase authentication lifecycle (`signIn`, `signUp`, `requestPasswordReset`, `updateRecoveryPassword`, `updateProfilePassword`, `updateProfileMetadata`, `signOut`, `getCurrentSession`, `getUserProfile`, `setupAuthStateListener` with single-instance guard, `setupVisibilityListener`).
- **`src/services/tenant.service.js`**: Implemented PostgreSQL RPC `ensure_my_tenant` caller, `listUserFarms`, `createOrganizationFarm`, `switchActiveFarm`, and `updateFarmMetadata`.
- **`src/services/finance.service.js`**: **CRITICAL BUG FIX (SEC-BUG)**: Implemented full remote Supabase persistence for custom category items in `public.finance_category_items` (`loadCategoriesAndCustomItems`, `saveCustomItem`, `deleteCustomItem`), financial ledger CRUD (`loadFinancialLedger`, `createFinancialEntry`, `deleteFinancialEntry`), and auto-categorization engine (`suggestCategory`).
- **`src/services/documents.service.js`**: Implemented compliance document management (`loadDocuments`, `saveDocument`, `deleteDocument`, `calculateStatusBadge` for statutory deadlines).
- **`src/services/herd.service.js`**: Implemented livestock management (`loadHerd`, `saveAnimal`, `deleteAnimal`, `calculateHerdMetrics`).
- **`src/services/weather.service.js`**: Implemented Open-Meteo weather forecast client with AbortController and agronomic spraying risk engine (`generateAgroAlerts`).

### 4. UI Layer (`src/ui/`)
- **`src/ui/components/`**:
  - `toast.js`: Accessible notification toast component.
  - `modal.js`: Accessible focus-trapped modal overlay manager with ESC key handling.
  - `sidebar.js`: Responsive collapsible sidebar with farm selector and user monogram.
  - `topbar.js`: Topbar manager with theme switcher (light/dark) and online/offline connectivity indicator.
  - `search.js`: Global cross-entity search index across notes, documents, and animals (Ctrl+K shortcut).
- **`src/ui/views/`**:
  - `auth.view.js`: Authentication view controller with tab state machine.
  - `dashboard.view.js`: Dashboard KPI cards, recent entries table, and category distribution bars.
  - `lancar-nf.view.js`: Invoice launch controller with XML/PDF ingestion, auto-classification, and manual recording.
  - `categorias.view.js`: 27 rural accounts accordion view controller.
  - `itens-manuais.view.js`: Custom category items view controller with live Supabase database sync.
  - `relatorios.view.js`: Tabular accounting reports view controller with CSV export.
  - `graficos.view.js`: Chart.js visualizations (bar, donut, line) with canvas memory management.
  - `clima.view.js`: Weather and agro-telemetry view controller.
  - `localizacao.view.js`: Property georeferencing and map view controller (external links hardened with `rel="noopener noreferrer"`).
  - `documentos.view.js`: Statutory compliance documents controller with expiration badges and modals.
  - `rebanho.view.js`: Livestock herd view controller with metric cards, table, and modals.
  - `perfil.view.js`: User profile view controller.

### 5. Application Bootstrap (`src/app.js`)
- Main bootstrap module wiring state, event bus, services, components, view controllers, router, farm data hydration, and authentication lifecycle.

### 6. HTML Refactoring (`index.html`)
- Extracted 580-line inline `<style>` block into external stylesheets (`variables.css`, `layout.css`, `components.css`).
- Removed all 83 legacy inline event attributes (`onclick`, `onsubmit`, `onchange`, `oninput`).
- Replaced inline handlers with declarative `data-action`, `data-nav`, `data-submit`, `data-change`, `data-input`, `data-auth-tab`, `data-toggle-password`, `data-accordion` attributes.
- Preserved authentic SHA-384 Subresource Integrity (SRI) hashes on CDN scripts.
- Linked ES module bootstrap `<script type="module" src="./src/app.js"></script>`.

### 7. Automated Tests (`tests/modules.test.mjs` & `tests/security.test.mjs`)
- Created `tests/modules.test.mjs` containing 10 comprehensive test suites covering all modules, formatting, parsing, Supabase custom items sync, and index.html compliance.
- Updated `tests/security.test.mjs` to verify external links and innerHTML safety across modular source files.
