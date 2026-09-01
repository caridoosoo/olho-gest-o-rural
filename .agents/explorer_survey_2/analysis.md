# Comprehensive Frontend Architecture Survey & Codebase Analysis

**Project**: OLHO — Sistema de Gestão Rural 2026  
**Role**: Frontend Architecture Explorer  
**Date**: 2026-08-24  
**Working Directory**: `c:\OLHO\.agents\explorer_survey_2`  
**Repository**: `c:\OLHO`  

---

## 1. Executive Architectural Summary

The OLHO application is currently architected as a **single-file monolithic Single Page Application (SPA)** contained within `index.html` (2,690 lines, ~163.8 KB), accompanied by external runtime scripts `config.js` and external CDN libraries for Supabase and Chart.js.

### Current Architectural State
- **Presentation**: 580 lines of embedded CSS (`<style>`) and 738 lines of static HTML structure directly in `index.html`.
- **Logic & Control**: 1,352 lines of inline JavaScript (`<script>`) containing 86 functions, 2 arrow helpers, and all event handlers.
- **Global Scope Pollution**: 12 top-level mutable variables (`estado`, `supabaseClient`, `authUserId`, `activeFarmId`, `activeOrganizationId`, `farmLoadToken`, `relatorioAtual`, `editingDocumentId`, `chartMensal`, `chartDonut`, `chartAcumulado`, `emRecuperacao`) and 3 large constant structures (`CATEGORIAS`, `KEYWORDS`, `TELA_META`) residing in the global `window` namespace.
- **Security Posture**: Over **34 distinct `innerHTML` assignments** interpolating user-controlled, XML-derived, and database-derived values; **78+ inline HTML event attributes** (`onclick`, `onsubmit`, `onchange`, `oninput`) forcing `'unsafe-inline'` in Content Security Policy (`_headers`).
- **State Handling**: Hybrid state model where tenant metadata, financial entries, animals, documents, and farm records load from Supabase via `carregarDadosFazenda()`, but custom item additions (`salvarItemManual`) still invoke a no-op `salvarEstado()` and mutate in-memory arrays without persisting to the database.
- **Async Concurrency**: Multiple race conditions in farm switching, multi-step non-atomic database inserts (NF-e creation), and uncoordinated Open-Meteo weather `fetch` calls lacking `AbortController` and timeout guards.

---

## 2. Monolithic Codebase Breakdown & Inventory

### 2.1 Repository File Layout

| File / Path | Size | Lines | Role / Description |
|---|---|---|---|
| `index.html` | 163,759 B | 2,690 | Monolithic entry point: HTML markup, embedded CSS, and client JavaScript. |
| `config.js` | 178 B | 5 | Runtime public config declaring frozen `window.OLHO_CONFIG` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`). |
| `config.example.js` | 329 B | 8 | Template configuration file for development / deployment. |
| `_headers` | 913 B | 11 | Netlify security headers (CSP, HSTS, XFO, CORS, Permissions-Policy). |
| `netlify.toml` | 545 B | 24 | Deployment configuration, SPA redirect rule (`/* -> /index.html 200`), cache headers. |
| `ARCHITECTURE.md` | 16,981 B | 242 | Historical architectural documentation through Phase 3. |
| `SECURITY_AUDIT.md` | 16,555 B | 183 | Historical security audit findings catalog (SEC-01 to SEC-15). |
| `IMPLEMENTATION_LOG.md`| 11,464 B | 176 | Phased implementation changelog. |
| `README.md` | 2,848 B | 73 | Operational and deployment guide. |
| `scripts/validate-phase2.mjs` | 2,361 B | 34 | Node static migration and config validator. |
| `scripts/validate-phase3.mjs` | 2,999 B | 34 | Node static RLS hardening validator. |
| `scripts/run-phase3-rls.ps1` | 1,169 B | 35 | PowerShell integration test runner for pgTAP tests. |
| `supabase/migrations/` | ~52 KB | 6 files | SQL migrations: foundation, domain, security, seed, RLS hardening, multi-farm. |
| `supabase/tests/` | ~19 KB | 2 files | pgTAP test suites for RLS policies (`phase3_rls.sql`, `phase4_multi_farm.sql`). |

---

### 2.2 Anatomical Structure of `index.html`

```
index.html (2,690 lines)
├── Head & Metadata (lines 1–13)
│   ├── Meta tags (UTF-8, viewport, description)
│   ├── Google Fonts preconnect & link (Fraunces, DM Sans)
│   ├── Local config import: <script src="./config.js">
│   ├── Supabase JS SDK (UMD): @supabase/supabase-js@2.49.4 (defer)
│   └── Chart.js (UMD): chart.js@4.4.4 (defer)
├── Stylesheet Block: <style> (lines 14–593)
│   ├── :root CSS custom properties & Dark Theme overrides (lines 15–58)
│   ├── Login screen layout & animations (lines 62–200)
│   ├── Typography, components, cards, tables, forms, modals, toast (lines 201–450)
│   ├── Responsive breakpoints (@media max-width: 900px, prefers-reduced-motion) (lines 451–593)
├── Body Markup (lines 595–1335)
│   ├── #tela-login (lines 598–734)
│   │   ├── .login-brand (Brand panel, decorative SVG, feature list)
│   │   └── .login-form-panel (#form-login, #form-cadastro, #form-recuperar, #form-nova-senha)
│   ├── #app (lines 737–1266)
│   │   ├── #sidebar (Farm selector, navigation groups, user badge, logout button)
│   │   ├── .topbar (Mobile drawer toggle, title, connectivity pill, global search, quick action buttons, theme toggle)
│   │   ├── 11 Screen Panels (.tela):
│   │   │   ├── #tela-dashboard (Summary cards, quick action cards, recent entries table, category breakdown)
│   │   │   ├── #tela-lancar-nf (Drop area, NF details form, product description, manual classification, auto-suggestion)
│   │   │   ├── #tela-categorias (27 category accordion items & sub-item lists)
│   │   │   ├── #tela-relatorios (Period/month filters, search input, report table, CSV export)
│   │   │   ├── #tela-graficos (Financial summary metrics, monthly bar chart, category donut, cumulative line chart)
│   │   │   ├── #tela-itens-manuais (Quick add custom item form, category item list, all custom items table)
│   │   │   ├── #tela-clima (Weather card, 7-day forecast, agro alerts, city configuration form)
│   │   │   ├── #tela-localizacao (Map placeholder, coordinate readout, farm property form, geolocation capture)
│   │   │   ├── #tela-documentos (Document list, status badges, filters, search, CSV export)
│   │   │   ├── #tela-rebanho (Herd summary metrics, category tabs, filter inputs, herd table, CSV export)
│   │   │   └── #tela-perfil (User profile avatar, profile form, password change form)
│   │   └── .fab (Floating Action Button for new NF on mobile)
│   ├── #modal-doc (Document creation/edit modal) (lines 1269–1302)
│   ├── #modal-animal (Animal registration modal) (lines 1305–1332)
│   └── #toast (Notification banner) (line 1334)
└── Inline Script Block: <script> (lines 1336–2687)
    ├── Static Domain Catalogs: CATEGORIAS, KEYWORDS, TELA_META (lines 1340–1398)
    ├── Global State & Farm Loading (lines 1403–1450)
    ├── UI, Theme, Navigation & Global Search (lines 1455–1597)
    ├── Supabase Authentication & Tenant Session Handling (lines 1602–1747)
    ├── App Initialization & Lifecycle (lines 1752–1822)
    ├── Domain Handlers: NF, Dashboard, Categories, Reports, Weather, Location (lines 1827–2087)
    ├── Domain Handlers: Documents, Herd, Profile, Utilities & CSV (lines 2092–2313)
    ├── NF-e XML / PDF Processing & Drag-and-Drop (lines 2318–2423)
    ├── Chart.js Visualizations (lines 2428–2536)
    ├── Custom Items Management (lines 2541–2636)
    └── Lifecycle Bootstrap, Auth Observer & Keyboard Shortcuts (lines 2641–2686)
```

---

## 3. Global Scope, State Management & Data Lifecycle

### 3.1 Global Variables Catalog

| Variable Name | Scope | Type | Purpose / Usage | Identified Vulnerabilities / Issues |
|---|---|---|---|---|
| `CATEGORIAS` | `window` | `Array<Object>` | Static catalog of 27 predefined farm accounting categories and standard sub-items. | Hardcoded IDs ('1' through '27'); decoupled from database seed IDs except via runtime mapping. |
| `KEYWORDS` | `window` | `Object` | Heuristic dictionary mapping category IDs to keyword lists for auto-classification. | Static, cannot be expanded dynamically per farm without memory mutation. |
| `TELA_META` | `window` | `Object` | Title and subtitle lookup for topbar rendering per view. | Pure UI constant. |
| `estado` | `window` | `Object` | Central client data store (`usuario`, `farms`, `farm`, `profile`, `notas`, `documentos`, `animais`, `localizacao`, `itensCustom`, `categoryIds`, `itemIds`). | Directly mutated everywhere; no immutability, reactivity, or change-tracking events. |
| `relatorioAtual` | `window` | `Array<Object>` | Cached filtered financial entries currently displayed in Reports view. | Inconsistent state if underlying `estado.notas` updates while report is open. |
| `farmLoadToken` | `window` | `Number` | Sequence counter to invalidate outdated asynchronous fetch responses. | Implemented only in `carregarDadosFazenda`; not applied to other asynchronous operations. |
| `editingDocumentId`| `window` | `String \| null` | UUID of document being updated in `#modal-doc`. | Global flag susceptible to race conditions if modal operations overlap. |
| `supabaseClient` | `window` | `Object \| null` | Initialized `@supabase/supabase-js` client instance. | Global reference; potential access by injected third-party scripts. |
| `authUserId` | `window` | `String \| null` | UUID of the currently authenticated Supabase Auth user. | Redundant with `estado.usuario`. |
| `activeFarmId` | `window` | `String \| null` | UUID of the currently active farm tenant. | Can become desynchronized with `estado.farm.id` if state updates fail. |
| `activeOrganizationId` | `window` | `String \| null` | UUID of the active organization tenant. | Stored globally but not actively checked in client queries. |
| `emRecuperacao` | `window` | `Boolean` | Flag indicating active password recovery flow. | Global boolean controlling auth screen routing. |
| `chartMensal` | `window` | `Chart \| null` | Chart.js instance for monthly bar chart. | Manual destruction required to avoid canvas reuse memory leaks. |
| `chartDonut` | `window` | `Chart \| null` | Chart.js instance for category donut chart. | Manual destruction required. |
| `chartAcumulado` | `window` | `Chart \| null` | Chart.js instance for cumulative result line chart. | Manual destruction required. |

---

### 3.2 State Structure & Object Shape

```typescript
interface AppState {
  usuario: string | null;           // UUID of auth user
  profile: {
    id: string;
    full_name: string;
    cpf_cnpj: string;
    phone: string | null;
  } | null;
  farms: Array<{
    id: string;
    organization_id: string;
    name: string;
    registration_number: string | null;
    area_hectares: number | null;
    productive_area_hectares: number | null;
    latitude: number | null;
    longitude: number | null;
    municipality: string | null;
    state_code: string | null;
  }>;
  farm: FarmObject | null;
  notas: Array<{
    id: string;
    tipo: 'despesa' | 'receita';
    numero: string;
    data: string;                   // 'YYYY-MM-DD'
    fornecedor: string;
    descricao: string;
    valor: number;
    qtd: number;
    unidade: string;
    categoriaId: string;           // UI Category ID ('1'-'27')
    categoriaNome: string;
    subitem: string;
    mes: string;                   // Month name in pt-BR
    obs: string;
  }>;
  documentos: Array<{
    id: string;
    tipo: string;
    numero: string;
    emissao: string;
    vencimento: string;
    obs: string;
  }>;
  animais: Array<{
    id: string;
    brinco: string;
    categoria: string;
    raca: string;
    peso: number | string;
    nascimento: string;
    status: 'Ativo' | 'Vendido' | 'Morto';
  }>;
  localizacao: {
    nome: string;
    matricula: string;
    area: number | string;
    pastagem: number | string;
    lat: number | string;
    lng: number | string;
    municipio: string;
    estado: string;
  };
  itensCustom: Record<string, Array<{ id?: string; nome: string; unidade: string; obs: string }>>;
  categoryIds: Record<string, string>; // Maps UI catId ('1'-'27') -> Supabase UUID
  itemIds: Record<string, string>;     // Maps `${uiCatId}:${itemName}` -> Supabase UUID
}
```

---

### 3.3 State Desynchronization Hazards

1. **Custom Items Not Persisting to Remote Database**:
   - In `salvarItemManual()` (lines 2582–2601), new items are pushed directly to `estado.itensCustom[catId]`, followed by calling `salvarEstado()`.
   - However, `salvarEstado()` is a stub (`function salvarEstado() { /* Fonte de verdade: Supabase. */ }` at line 1419).
   - As a result, custom items are **never inserted into `finance_category_items`** in Supabase! On page refresh or farm reload, all manually created custom items disappear.
2. **Custom Items Removal Desynchronization**:
   - In `excluirItemCustom()` (lines 2603–2611), items are spliced from `estado.itensCustom` in memory and `salvarEstado()` is called (stub). No soft-delete or delete query is sent to Supabase.
3. **Array Index Invalidation in Modals and Actions**:
   - `editarDoc(idx)` (line 2159), `excluirDoc(idx)` (line 2161), `excluirAnimal(idx)` (line 2209), and `excluirItemCustom(catId, idx)` (line 2603) pass array numerical indices directly into inline event handlers rendered into HTML.
   - If the user filters the list or items are added/deleted in parallel, array index references become stale, causing actions to operate on the wrong document or animal.

---

## 4. DOM Rendering Pipeline & Security/XSS Audit

### 4.1 Exhaustive Inventory of `innerHTML` Sinks

The application contains **34 direct assignments to `.innerHTML`**, many of which directly concatenate unescaped user inputs, database fields, or parsed XML tags into DOM markup:

| Line Number | Function / Location | Target Element | Vulnerable Data Sources Interpolated | Risk Level |
|---|---|---|---|---|
| `1416` | `limparDadosFazenda()` | `search-results`, `rel-resultado`, `lista-documentos`, `todos-itens-custom`, `grafico-categorias` | Hardcoded `''` (cleanup) | Low |
| `1417` | `limparDadosFazenda()` | `tabela-rebanho` | Static placeholder HTML `<tr>...</tr>` | Low |
| `1508` | `configurarBuscaGlobal()` | `search-results` | Hardcoded `''` (cleanup) | Low |
| `1547` | `configurarBuscaGlobal()` | `search-results` | Static markup (no results) | Low |
| `1548–1556` | `configurarBuscaGlobal()` | `search-results` | **`i.titulo`**, **`i.meta`**, **`i.tipo`**, **`i.id`** (derived from NF number, supplier, notes, document type, animal tag) | **HIGH (Stored/DOM XSS)** |
| `1606–1608` | `toggleSenha()` | `btn` | Static SVG icon markup | Low |
| `1801` | `preencherSelectCategorias()`| `sel` | Static option | Low |
| `1812` | `atualizarSubitens()` | `sel` | Static option | Low |
| `1872` | `limparNF()` | `nf-subitem` | Static option | Low |
| `1892` | `atualizarDashboard()` | `tabela-ultimos` | Static empty state `<tr>...</tr>` | Low |
| `1894–1901` | `atualizarDashboard()` | `tabela-ultimos` | **`n.numero`**, **`n.categoriaNome`**, **`n.tipo`**, **`n.valor`** | **HIGH (Stored XSS)** |
| `1907` | `atualizarDashboard()` | `grafico-categorias` | Static empty state | Low |
| `1910–1920` | `atualizarDashboard()` | `grafico-categorias` | **`nome`** (category name), formatted amounts | Medium |
| `1928–1951` | `renderizarCategorias()` | `lista-categorias` | **`cat.id`**, **`cat.codigo`**, **`cat.nome`**, **`item`** (subitem strings) | Medium |
| `1972` | `gerarRelatorio()` | `rel-resultado` | Static alert message | Low |
| `1976–1997` | `gerarRelatorio()` | `rel-resultado` | **`n.numero`**, **`n.fornecedor`**, **`n.categoriaNome`**, **`n.subitem`**, **`mes`** | **HIGH (Stored XSS)** |
| `2025` | `carregarClima()` | `clima-local` | **`cidade`**, **`estado_uf`** (from unvalidated input fields) | Medium (DOM XSS) |
| `2035–2043` | `carregarClima()` | `previsao-7dias` | API response values (`precipitation_sum`, temperatures) | Low |
| `2054` | `carregarClima()` | `alertas-clima` | Weather alert strings | Low |
| `2074–2079` | `usarGeolocalizacao()` | `mapa-area` | **`lat`**, **`lng`** coordinates into HTML & Google Maps anchor | Medium |
| `2125` | `renderizarDocumentos()` | `lista-documentos` | Static empty state | Low |
| `2129–2147` | `renderizarDocumentos()` | `lista-documentos` | **`doc.tipo`**, **`doc.numero`**, **`doc.obs`**, **`statusBadge`**, **`idx`** | **HIGH (Stored XSS)** |
| `2187` | `renderizarRebanho()` | `tabela-rebanho` | Static empty state | Low |
| `2190–2202` | `renderizarRebanho()` | `tabela-rebanho` | **`a.brinco`**, **`a.categoria`**, **`a.raca`**, **`a.peso`**, **`a.status`**, **`idx`** | **HIGH (Stored XSS)** |
| `2310` | `atualizarTipoLancamento()` | `nf-subitem` | Static option | Low |
| `2368–2374` | `lerArquivoNF()` | `nf-xml-status` | **`dados.numero`**, **`dados.emitente`**, **`dados.descricao`** (from XML parser) | **HIGH (Stored/DOM XSS)** |
| `2380` | `lerArquivoNF()` | `nf-xml-status` | Static error message | Low |
| `2390` | `lerArquivoNF()` | `nf-xml-status` | **`arquivo.name`** (from uploaded file name) | Medium (DOM XSS) |
| `2402` | `limparArquivoNF()` | `nf-xml-status` | Hardcoded `''` (cleanup) | Low |
| `2524–2535` | `renderizarGraficos()` | `top-categorias-lista`| **`nome`** (category name), formatted amounts | Medium |
| `2544` | `preencherSelectCategoriasItemManual()` | `sel` | Static option | Low |
| `2558` | `atualizarItensExistentes()` | `lista-itens-categoria`| Static empty state | Low |
| `2571–2579` | `atualizarItensExistentes()` | `lista-itens-categoria`| **`item.nome`**, **`catId`**, **`item.idx`** | **HIGH (Stored XSS)** |
| `2622` | `renderizarTodosItensCustom()`| `todos-itens-custom`| Static empty state | Low |
| `2625–2630` | `renderizarTodosItensCustom()`| `todos-itens-custom`| **`i.catNome`**, **`i.nome`**, **`i.unidade`**, **`i.obs`**, **`i.catId`**, **`i.idx`** | **HIGH (Stored XSS)** |

---

### 4.2 Inline Event Handlers Inventory

The HTML markup and dynamically generated HTML strings contain over **78 inline event attributes** across 4 categories:

1. **Form Submissions**:
   - `onsubmit="fazerLogin(event)"` (`index.html:700`)
   - `onsubmit="fazerCadastro(event)"` (`index.html:708`)
   - `onsubmit="recuperarSenha(event)"` (`index.html:718`)
   - `onsubmit="concluirRecuperacao(event)"` (`index.html:725`)
2. **Navigation & Modals**:
   - `onclick="navegarPara('dashboard')"` (`index.html:748`)
   - `onclick="navegarPara('lancar-nf')"` (`index.html:749`, `791`, `817`, `814`, `1265`)
   - `onclick="navegarPara('graficos')"` (`index.html:750`)
   - `onclick="navegarPara('categorias')"` (`index.html:751`)
   - `onclick="navegarPara('itens-manuais')"` (`index.html:752`)
   - `onclick="navegarPara('relatorios')"` (`index.html:753`, `822`)
   - `onclick="navegarPara('clima')"` (`index.html:756`)
   - `onclick="navegarPara('localizacao')"` (`index.html:757`)
   - `onclick="navegarPara('documentos')"` (`index.html:758`)
   - `onclick="navegarPara('rebanho')"` (`index.html:759`)
   - `onclick="navegarPara('perfil')"` (`index.html:762`)
   - `onclick="abrirModalDoc()"` (`index.html:792`, `827`, `1179`, `2151`)
   - `onclick="fecharModal('modal-doc')"` (`index.html:1273`, `1298`)
   - `onclick="abrirModalAnimal()"` (`index.html:793`, `832`, `1202`, `2205`)
   - `onclick="fecharModal('modal-animal')"` (`index.html:1309`, `1328`)
   - `onclick="toggleSidebar(false)"` (`index.html:773`)
   - `onclick="toggleSidebar()"` (`index.html:778`)
   - `onclick="toggleTheme()"` (`index.html:794`)
   - `onclick="sair()"` (`index.html:770`)
3. **Data Operations & Actions**:
   - `onclick="salvarNF()"` (`index.html:956`, `2372`)
   - `onclick="limparNF()"` (`index.html:957`)
   - `onclick="gerarRelatorio()"` (`index.html:979`)
   - `onclick="exportarNotasCSV()"` (`index.html:980`)
   - `onclick="salvarItemManual()"` (`index.html:1067`)
   - `onclick="carregarClima()"` (`index.html:1129`)
   - `onclick="usarGeolocalizacao()"` (`index.html:1144`)
   - `onclick="salvarLocalizacao()"` (`index.html:1168`)
   - `onclick="exportarDocumentosCSV()"` (`index.html:1191`)
   - `onclick="salvarDocumento()"` (`index.html:1297`)
   - `onclick="exportarRebanhoCSV()"` (`index.html:1224`)
   - `onclick="salvarAnimal()"` (`index.html:1327`)
   - `onclick="salvarPerfil()"` (`index.html:1252`)
   - `onclick="alterarSenhaPerfil()"` (`index.html:1260`)
4. **Dynamic String Handlers**:
   - `onclick="abrirResultadoBusca('${i.tipo}', ${i.id})"` (`index.html:1549`)
   - `onclick="toggleCategoria('cat-${cat.id}')"` (`index.html:1933`)
   - `onclick="editarDoc(${idx})"` (`index.html:2143`)
   - `onclick="excluirDoc(${idx})"` (`index.html:2144`)
   - `onclick="excluirAnimal(${idx})"` (`index.html:2200`)
   - `onclick="excluirItemCustom('${catId}',${item.idx})"` (`index.html:2577`)
   - `onclick="excluirItemCustom('${i.catId}',${i.idx})"` (`index.html:2629`)

---

## 5. Asynchronous Flows, API Integrations & Concurrency / Race Conditions

### 5.1 Supabase Auth & Session Synchronization

```
                               ┌─────────────────────────────┐
                               │  window.DOMContentLoaded    │
                               └──────────────┬──────────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
        ┌───────────────────────────┐                   ┌───────────────────────────┐
        │  supabaseClient.auth      │                   │  supabaseClient.auth      │
        │  .onAuthStateChange()     │                   │  .getSession()            │
        └─────────────┬─────────────┘                   └─────────────┬─────────────┘
                      │ (e.g. SIGNED_IN)                              │
                      ▼                                               ▼
        ┌───────────────────────────┐                   ┌───────────────────────────┐
        │  iniciarSessao(user)      │                   │  iniciarSessao(user)      │
        └─────────────┬─────────────┘                   └─────────────┬─────────────┘
                      │
                      ├─► 1. RPC: ensure_my_tenant()
                      ├─► 2. Promise.all([ profiles.select(), farms.select() ])
                      ├─► 3. trocarFazenda(farmId, false)
                      │       └─► carregarDadosFazenda()
                      │            └─► Promise.all([ farms, categories, items, entries, animals, docs ])
                      └─► 4. inicializarApp()
```

#### Identified Vulnerabilities & Concurrency Flaws:
1. **Duplicate `iniciarSessao` Calls on Startup**:
   - `DOMContentLoaded` registers `onAuthStateChange()` which fires immediately with the initial session (`INITIAL_SESSION` or `SIGNED_IN`).
   - Concurrently, `DOMContentLoaded` invokes `getSession()` and then `getUser()`, calling `iniciarSessao(validacao.user)`.
   - Both asynchronous pipelines run concurrently, triggering duplicate RPC calls to `ensure_my_tenant` and duplicate database fetch waterfalls.
2. **Aggressive Visibility Change Logout**:
   - `document.addEventListener('visibilitychange', ...)` (lines 2667–2671) executes `supabaseClient.auth.getUser()` every time the user focuses the browser tab.
   - If the user experiences transient network packet loss or switches mobile apps briefly, `getUser()` rejects and immediately invokes `supabaseClient.auth.signOut({scope:'local'})` and `mostrarLogin('Sua sessão expirou. Entre novamente.')`, violently kicking the user out of the app while working offline.

---

### 5.2 Multi-Farm Switching & Data Loading Race Condition

- In `trocarFazenda(farmId)` (lines 1737–1742):
  - Calls `limparDadosFazenda()` which increments `farmLoadToken++` (line 1413).
  - Updates `activeFarmId = farm.id`.
  - Awaits `carregarDadosFazenda()`, which increments `farmLoadToken = ++farmLoadToken` again (line 1426).
- If the user quickly toggles between Farm A and Farm B in the `#farm-selector` dropdown:
  - Request A is dispatched with token `1`.
  - Request B is dispatched with token `3`.
  - If Request A completes after Request B, the check `if(token!==farmLoadToken || farmId!==activeFarmId) return;` at line 1436 successfully catches the discrepancy.
  - **However**, between dispatching Request B and receiving its response, `estado` has been partially cleared by `limparDadosFazenda()`, leaving the UI in an indeterminate blank/loading state without user lock-out or skeleton screens.

---

### 5.3 Non-Atomic NF-e Insertion Rollback Hazard

In `salvarNF()` (lines 1855–1867):
1. **Step 1**: Inserts party into `parties` table (if supplier name provided) -> gets `partyId`.
2. **Step 2**: Inserts parent record into `financial_entries` -> gets `entryId`.
3. **Step 3**: Inserts child record into `financial_entry_items`.
4. **Failure Handling**:
   ```javascript
   catch(e) {
     console.error(e);
     if(entryId) await supabaseClient.from('financial_entries').update({deleted_at:new Date().toISOString()}).eq('id',entryId).eq('farm_id',activeFarmId);
     mostrarToast('⚠️ Não foi possível salvar; a tela foi recarregada.');
     await carregarDadosFazenda().catch(()=>{});
   }
   ```
5. **Architectural Vulnerability**:
   - The party record created in Step 1 is left dangling (orphaned supplier/customer).
   - If a network partition occurs between Step 2 and Step 3 or during the catch block update, a financial entry with **zero items** remains permanently active in the database.
   - Database operations should be wrapped in an atomic RPC function or transaction endpoint.

---

### 5.4 Open-Meteo Weather Integration Flaws

In `carregarClima()` (lines 2003–2060):
1. Executes `fetch()` to `geocoding-api.open-meteo.com`.
2. Awaits JSON parse without checking `geoRes.ok` or `Content-Type`.
3. Executes second `fetch()` to `api.open-meteo.com/v1/forecast`.
4. Awaits JSON parse without checking `res.ok`.
5. **Deficiencies**:
   - No `AbortController` used; rapid re-triggering ("Atualizar Clima") causes multiple in-flight HTTP requests and UI race condition updates.
   - No timeout handling; if the CDN or API hangs, the weather widget stays on "Carregando..." indefinitely.
   - No client-side cache or debounce; every screen navigation to `#tela-clima` fires 2 new external API requests.

---

## 6. Brazilian Localization, Parsing & Domain Calculations

### 6.1 Numeric & Currency Parsing

1. **Output Formatting (`formatarMoeda`)**:
   - `(v||0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })` (line 2236).
   - Correctly outputs Brazilian Real formatting (`R$ 1.250,50`).
2. **Input Parsing Vulnerabilities**:
   - Input `<input id="nf-valor" type="number" step="0.01">` relies on `parseFloat(input.value)`.
   - In Brazilian numeric input environments, users expect comma decimal separators (`1250,50`). HTML5 `type="number"` inputs often strip commas or return empty strings depending on OS locale and browser engine.
   - Missing utility for robust Brazilian currency parsing (`parsearMoedaBRL("R$ 1.250,50") -> 1250.50`).

---

### 6.2 Date Parsing & Timezone Hazards

- In `index.html:1443`:
  ```javascript
  mes: e.issue_date ? new Date(e.issue_date + 'T12:00:00').toLocaleString('pt-BR', { month: 'long' }) : ''
  ```
- In `index.html:1896`, `1991`:
  ```javascript
  n.data ? new Date(n.data + 'T00:00:00').toLocaleDateString('pt-BR') : '-'
  ```
- In `index.html:2097`:
  ```javascript
  const venc = new Date(doc.vencimento + 'T00:00:00');
  const diff = Math.floor((venc - hoje) / (1000 * 60 * 60 * 24));
  ```
- **Hazard**: Appending `'T00:00:00'` parses dates in local browser time. If the client machine is configured in a UTC-negative timezone (such as Brasília Time UTC-3), dates without explicit timezones can shift backward by 1 day when formatted if not parsed consistently.

---

### 6.3 CSV Export & Formula Injection (SEC-15)

In `escapeCsv(valor)` (lines 2246–2252):
```javascript
function escapeCsv(valor) {
  const texto = String(valor ?? '');
  if(texto.includes('"') || texto.includes(';') || texto.includes('\n')) {
    return `"${texto.replace(/"/g,'""')}"`;
  }
  return texto;
}
```
- **Vulnerability**: While it correctly handles quotes and Brazilian CSV semicolons (with UTF-8 BOM `\ufeff`), it **fails to neutralize formula injection characters** (`=`, `+`, `-`, `@`, `\t`, `\r`). If an attacker inputs `=CMD|'/C calc'!A0` or `=SUM(...)` in a supplier, description, or notes field, spreadsheet software (Excel, LibreOffice) can execute calculations or macros when opened.
- **Remediation**: Prefix dangerous starting characters with a single quote `'` or tab.

---

### 6.4 NF-e XML DOM Parsing

In `parsearNFeXML(xmlText)` (lines 2318–2337):
- Uses `new DOMParser().parseFromString(xmlText, 'text/xml')`.
- Queries XML tags `nNF`, `dhEmi`, `dEmi`, `xNome`, `vNF`, `xProd`.
- **Deficiencies**:
  - Does not check `xml.querySelector('parsererror')`; malformed XML produces an error document rather than throwing cleanly.
  - Assumes single product or joins up to 3 `xProd` elements into a flat string.
  - Does not extract CNPJ of issuer, CFOP codes, or individual line items.

---

## 7. Swallowed Errors & Exception Handling Inventory

The codebase contains numerous empty or overly broad `catch` blocks that swallow error details, obscuring failures from users and developers:

| Line Number | Function / Scope | Code Pattern | Impact / Diagnostic Consequence |
|---|---|---|---|
| `1653` | `limparCredenciaisLegadas()` | `try { ... } catch(_) {}` | Silently ignores localStorage access exceptions (e.g., Safari Private Mode quota errors). |
| `1671` | `fazerLogin()` | `catch(_) { mensagemAuth('erro-login', ...); }` | Swallows Supabase Auth error details (invalid credentials vs rate limited vs unconfirmed email). |
| `1686` | `fazerCadastro()` | `catch(_) { mensagemAuth('erro-cad', ...); }` | Swallows exact signup failure reason (e.g., email already registered, password policy violation). |
| `1693` | `recuperarSenha()` | `catch(_) { mensagemAuth('erro-rec', ...); }` | Swallows password reset email dispatch failure reasons. |
| `1701` | `concluirRecuperacao()` | `catch(_) { mensagemAuth('erro-nova-senha', ...); }`| Swallows token expired or invalid password update errors. |
| `1709` | `alterarSenhaPerfil()` | `catch(_) { mostrarToast('⚠️ Não foi possível atualizar a senha.'); }` | Swallows profile password change errors. |
| `1746` | `sair()` | `catch(_) { mostrarLogin('Não foi possível encerrar a sessão no servidor. ...'); }` | Ignores signOut network failure details. |
| `1866` | `salvarNF()` | `catch(e) { ... await carregarDadosFazenda().catch(()=>{}); }` | Silently swallows secondary error if re-fetch fails during transaction abort. |
| `2055` | `carregarClima()` | `catch(e) { ... console.error(e); }` | Fails silently on weather fetch; leaves placeholder values without user retry action. |
| `2420` | `configurarDropArea()` | `catch(_) {}` | Silently swallows `DataTransfer` initialization errors in older browsers. |
| `2670` | `visibilitychange` listener | `catch(_) { try { await supabaseClient.auth.signOut(...); } catch(__) {} ... }` | Aggressively logs out user on any transient network error when switching tabs. |
| `2672` | `DOMContentLoaded` auth init | `catch(_) { ... try { await supabaseClient?.auth.signOut(...); } catch(__) {} }` | Silently signs out on any session validation failure. |

---

## 8. Target Architecture & ES Module Decomposition Strategy

To transform OLHO into a secure, maintainable, modular, and testable production-grade application without breaking existing functionality, the monolithic `index.html` must be systematically decoupled into **ES Modules** and dedicated stylesheets.

### 8.1 Target Directory Structure

```
c:\OLHO\
├── index.html                     # Clean HTML shell (no inline styles, no inline JS, strict CSP)
├── config.js                      # Frozen window.OLHO_CONFIG
├── _headers                       # Hardened CSP (no 'unsafe-inline' in script-src)
├── netlify.toml
├── stylesheets/                   # Modular CSS files
│   ├── main.css                   # Entry CSS combining imports / design tokens
│   ├── variables.css              # :root color variables, dark theme variables, typography
│   ├── base.css                   # Reset, normalize, global typography
│   ├── layout.css                 # Sidebar, topbar, content container, grid systems
│   ├── components.css             # Buttons, cards, tables, badges, toast, modals, tabs, drop-area
│   └── views/
│       ├── login.css              # Auth screen & brand illustration styles
│       ├── dashboard.css
│       ├── lancar-nf.css
│       ├── relatorios.css
│       ├── graficos.css
│       ├── clima.css
│       ├── localizacao.css
│       ├── documentos.css
│       ├── rebanho.css
│       └── perfil.css
└── src/                           # Client-side ES Modules
    ├── main.js                    # Application entry point & DOMContentLoaded bootstrap
    ├── core/
    │   ├── state.js               # Reactive Store / Observable State Manager
    │   ├── router.js              # View switcher, navigation history, topbar title syncing
    │   ├── constants.js           # CATEGORIAS, KEYWORDS, TELA_META, REGEX patterns
    │   └── events.js              # Central EventBus for decoupled communication
    ├── services/
    │   ├── supabase.js            # Supabase client singleton & configuration guard
    │   ├── auth.service.js        # Auth operations (login, signup, recover, password, session)
    │   ├── tenant.service.js      # Farm & organization switching, bootstrap RPC
    │   ├── finance.service.js     # NF entries, items, categories, custom items, parties
    │   ├── documents.service.js   # Document CRUD & expiration calculations
    │   ├── herd.service.js        # Animal CRUD & herd classification metrics
    │   ├── location.service.js    # Farm geolocation & geocoding
    │   └── weather.service.js     # Open-Meteo client with AbortController & caching
    ├── utils/
    │   ├── dom.js                 # Safe DOM helpers (createElement, clearElement, setAttrs, trapFocus)
    │   ├── formatters.js          # Brazilian currency (formatarMoeda), dates, CPF/CNPJ masks
    │   ├── parsers.js             # parsearMoedaBRL, parsearNFeXML (safe parser), escapeCsv (formula-safe)
    │   ├── validators.js          # Brazilian CPF/CNPJ validator, strong password validator
    │   └── export.js              # CSV file generation & download helper
    └── ui/
        ├── components/
        │   ├── toast.js           # Toast notification component
        │   ├── modal.js           # Accessible modal manager (focus trap, Esc key, ARIA)
        │   ├── sidebar.js         # Sidebar drawer toggle & active farm selector
        │   ├── topbar.js          # Search bar, connectivity pill, theme toggle
        │   └── search.js          # Global search controller with safe DOM rendering
        └── views/
            ├── login.view.js      # Auth forms, password visibility, tab switching
            ├── dashboard.view.js  # Dashboard metrics, recent entries table, summary charts
            ├── lancar-nf.view.js  # NF entry form, XML/PDF upload drop area, auto-classification
            ├── categorias.view.js # Category accordions
            ├── itens-manuais.view.js # Custom items management
            ├── relatorios.view.js # Financial reporting & filtering
            ├── graficos.view.js   # Chart.js renderers (monthly, donut, cumulative)
            ├── clima.view.js      # Weather conditions & agro alerts
            ├── localizacao.view.js# Property coordinates & map integration
            ├── documentos.view.js # Document list & filters
            ├── rebanho.view.js    # Herd table & cattle filters
            └── perfil.view.js     # User profile & credentials management
```

---

### 8.2 Safe DOM Rendering Pipeline (Elimination of `innerHTML`)

All dynamic data rendering must be migrated from template literal interpolation to explicit, safe DOM creation:

```javascript
// Example: Safe table row rendering in utils/dom.js or views/dashboard.view.js
import { formatarMoeda, formatarData } from '../utils/formatters.js';

export function createRecentEntryRow(nota) {
  const tr = document.createElement('tr');

  const tdData = document.createElement('td');
  tdData.textContent = nota.data ? formatarData(nota.data) : '-';

  const tdNF = document.createElement('td');
  const strong = document.createElement('strong');
  strong.textContent = `NF ${nota.numero}`;
  tdNF.appendChild(strong);

  const tdCat = document.createElement('td');
  const badge = document.createElement('span');
  badge.className = `badge ${nota.tipo === 'receita' ? 'badge-azul' : 'badge-verde'}`;
  badge.textContent = nota.categoriaNome;
  tdCat.appendChild(badge);

  const tdValor = document.createElement('td');
  tdValor.style.fontWeight = '600';
  tdValor.style.color = nota.tipo === 'receita' ? 'var(--info)' : 'var(--verde)';
  tdValor.textContent = `${nota.tipo === 'receita' ? '+' : ''}${formatarMoeda(nota.valor)}`;

  tr.append(tdData, tdNF, tdCat, tdValor);
  return tr;
}
```

---

### 8.3 Event Delegation & Inline Handler Elimination

All inline attributes (`onclick="..."`, `onsubmit="..."`, etc.) must be removed from HTML and replaced with programmatic event listeners and root-level event delegation:

```javascript
// Example: Event delegation in ui/components/sidebar.js
export function initSidebarNavigation(router) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  sidebar.addEventListener('click', (event) => {
    const navItem = event.target.closest('.nav-item[data-tela]');
    if (navItem) {
      const tela = navItem.dataset.tela;
      router.navigate(tela);
    }
  });
}
```

---

### 8.4 Hardened Content Security Policy (`_headers`)

Once all inline styles and event handlers are migrated to CSS stylesheets and ES modules:
- Remove `'unsafe-inline'` from `script-src` in `_headers`.
- Maintain CSP allowlist for Google Fonts and jsDelivr CDN with Subresource Integrity (SRI) hashes.
- Target CSP in `_headers`:
  ```http
  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
  ```

---

### 8.5 Incremental Refactoring Roadmap

| Step | Phase Target | Scope / Actions | Verification / Safety Gate |
|---|---|---|---|
| **1** | Characterization & Baseline | Create unit test harness for currency parsing, date parsing, XML parsing, and CSV escaping. | Tests execute and pass baseline cases. |
| **2** | Extract Constants & Utils | Extract `CATEGORIAS`, `KEYWORDS`, `TELA_META`, `formatters.js`, `parsers.js`, `validators.js`. | Unit tests confirm zero regression in parsing/formatting. |
| **3** | Extract Services & API Layer | Create `supabase.js`, `auth.service.js`, `tenant.service.js`, `finance.service.js`, `documents.service.js`, `herd.service.js`, `weather.service.js`. Fix custom item Supabase synchronization. | Verify data loading and operations against Supabase. |
| **4** | Extract CSS to `stylesheets/` | Move 580 lines of CSS from `index.html` into modular stylesheets. | Visual inspection confirms pixel-identical layout. |
| **5** | Safe DOM & Event Migration | Convert all 34 `innerHTML` assignments to safe DOM creation; attach event listeners programmatically. | Zero inline `on*=` attributes in markup; DOM XSS test vectors neutralized. |
| **6** | Extract View Modules | Move view logic into `src/ui/views/*.view.js` and components into `src/ui/components/*.js`. | Full SPA navigation and CRUD workflows verified. |
| **7** | Endure CSP in `_headers` | Remove `'unsafe-inline'` from `script-src` and `style-src` (or use hashes for static styling). | Netlify header validation and CSP browser enforcement. |
