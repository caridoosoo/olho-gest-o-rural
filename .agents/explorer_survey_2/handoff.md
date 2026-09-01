# Handoff Report — Frontend Architecture Explorer (Survey 2)

**Agent**: Frontend Architecture Explorer (`explorer_survey_2`)  
**Parent Agent**: Orchestrator (`parent`, id: `d5b0d002-f5ba-4ab0-b81d-d707afe0ab3d`)  
**Date**: 2026-08-24  
**Target Workspace**: `c:\OLHO`  
**Artifacts Generated**: `c:\OLHO\.agents\explorer_survey_2\analysis.md`, `c:\OLHO\.agents\explorer_survey_2\handoff.md`  

---

## 1. Observation

Direct observations from source code inspection of `c:\OLHO`:

1. **Monolithic Architecture**:
   - `index.html` is 163,759 bytes and 2,690 lines long, combining HTML, 580 lines of CSS in `<style>` (lines 14–593), and 1,352 lines of JavaScript in `<script>` (lines 1336–2687).
   - Global script tags at `index.html:11-13`:
     ```html
     <script src="./config.js"></script>
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js" defer></script>
     <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" defer></script>
     ```
2. **Global State & Scope**:
   - `index.html:1403`: `let estado = { usuario:null, farms:[], farm:null, profile:null, notas:[], documentos:[], animais:[], localizacao:{}, itensCustom:{}, categoryIds:{}, itemIds:{} };`
   - Global variables declared at top level: `estado`, `relatorioAtual`, `farmLoadToken`, `editingDocumentId`, `supabaseClient`, `authUserId`, `activeFarmId`, `activeOrganizationId`, `emRecuperacao`, `chartMensal`, `chartDonut`, `chartAcumulado`, `CATEGORIAS`, `KEYWORDS`, `TELA_META`.
3. **Data Desync Bug in Custom Items**:
   - `index.html:1419`: `function salvarEstado() { /* Fonte de verdade: Supabase. */ }`
   - `index.html:2582-2601`: `salvarItemManual()` pushes to in-memory `estado.itensCustom[catId]` and calls `salvarEstado()`, but **never calls `supabaseClient.from('finance_category_items').insert(...)`**.
   - `index.html:2603-2611`: `excluirItemCustom()` splices from `estado.itensCustom[catId]` and calls `salvarEstado()`, never updating Supabase.
4. **DOM Rendering & Sinks (`innerHTML`)**:
   - Exact count: 34 direct assignments to `.innerHTML`.
   - Examples of unescaped interpolation:
     - `index.html:1548-1556`: `results.innerHTML = itens.map(i=>` with `${i.titulo}` and `${i.meta}` in search results.
     - `index.html:1894-1901`: `tbody.innerHTML = estado.notas.slice(0,5).map(n=>` with `${n.numero}`, `${n.categoriaNome}`, `${n.valor}` in dashboard recent entries.
     - `index.html:1976-1997`: `el.innerHTML = ...` with `${n.numero}`, `${n.fornecedor}`, `${n.categoriaNome}`, `${n.subitem}` in reports.
     - `index.html:2129-2147`: `el.innerHTML = docs.map((doc)=>{ ...` with `${doc.tipo}`, `${doc.numero}`, `${doc.obs}`, `${doc.vencimento}`.
     - `index.html:2190-2202`: `tbody.innerHTML = animais.map((a)=>{ ...` with `${a.brinco}`, `${a.categoria}`, `${a.raca}`, `${a.peso}`, `${a.nascimento}`, `${a.status}`.
     - `index.html:2368-2374`: `statusEl.innerHTML = ...` with parsed NF-e XML `${dados.numero}`, `${dados.emitente}`, `${dados.descricao}`, `${dados.valorTotal}`.
     - `index.html:2571-2579`: `listaEl.innerHTML = ...` with `${item.nome}`.
     - `index.html:2625-2630`: `el.innerHTML = ...` with `${i.catNome}`, `${i.nome}`, `${i.unidade}`, `${i.obs}`.
5. **Inline Event Handlers**:
   - Exact count: 78+ inline HTML event attributes (`onclick`, `onsubmit`, `onchange`, `oninput`) in static markup and dynamic string templates.
   - Dynamic templates generate index-based inline handlers, e.g. `onclick="editarDoc(${idx})"`, `onclick="excluirDoc(${idx})"`, `onclick="excluirAnimal(${idx})"`.
6. **CSP & Security Headers**:
   - `_headers:2`: `script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; ... connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co;`
7. **Async Race Conditions & Network Hazards**:
   - Duplicate auth bootstrap: `index.html:2653-2659` (`onAuthStateChange`) and `index.html:2660-2666` (`getSession` + `getUser`) both invoke `iniciarSessao()` on page startup.
   - Visibility change: `index.html:2667-2671` calls `getUser()` on tab focus and executes `signOut({scope:'local'})` on failure, logging out users on temporary network drop.
   - Non-atomic NF-e creation: `index.html:1855-1867` executes 3 separate inserts (party, financial_entry, financial_entry_item); catch block soft-deletes entry but leaves orphaned party and fails if network fails during catch.
   - Weather integration: `index.html:2003-2060` executes two sequential `fetch` calls without `AbortController`, timeout, response validation, or request debounce/caching.
8. **Brazilian Domain Formatting & Export**:
   - `index.html:2235-2237`: `formatarMoeda` uses `toLocaleString('pt-BR', { style:'currency', currency:'BRL' })`.
   - `index.html:2246-2252`: `escapeCsv` escapes quotes and semicolons but does not neutralize CSV formula injection characters (`=`, `+`, `-`, `@`).
   - Inputs rely on browser native `type="number"` without parsing Brazilian comma-delimited strings (`1250,50`).
9. **Swallowed Errors**:
   - 12 empty or over-broad catch blocks (`catch(_) {}`, `catch(e) {}`) at lines 1653, 1671, 1686, 1693, 1701, 1709, 1746, 1866, 2055, 2420, 2670, 2672.

---

## 2. Logic Chain

1. **From Observation 1, 2, 4, 5 to Architecture & Security Assessment**:
   - Having all presentation, data logic, and event handling packed into a single 2,690-line `index.html` file creates tight coupling where any UI change risks breaking global state or async flows.
   - Because user, storage, and XML inputs are interpolated directly into `.innerHTML` (Obs 4), the application is vulnerable to Stored and DOM-based Cross-Site Scripting (XSS).
   - Because 78+ event handlers are written inline in HTML (Obs 5), the Content Security Policy cannot drop `'unsafe-inline'` from `script-src` without breaking UI interactivity.
2. **From Observation 3 to Data Integrity Assessment**:
   - In Phase 2, backend tables and RLS were created in Supabase (`finance_category_items`), but the client-side code was not fully wired: `salvarItemManual` only writes to local memory and calls a no-op `salvarEstado()` (Obs 3). Therefore, custom items do not persist across refreshes.
3. **From Observation 7 to Reliability Assessment**:
   - Dual invocation of `iniciarSessao()` on boot causes duplicate database queries and race conditions during tenant setup.
   - Aggressive re-validation on tab focus without offline handling creates false logouts for users with fluctuating cellular connections on farms.
   - Non-atomic NF-e creation risks database inconsistency (orphaned parties and empty financial entries) upon partial failure.
4. **From Observation 8 to Security & Usability Assessment**:
   - CSV exports without formula neutralization (Obs 8) allow potential CSV injection when opened in desktop spreadsheet tools.
   - Input validation lacking Brazilian currency comma support causes potential data entry errors or truncation for Brazilian farmers.

---

## 3. Caveats

- **No live Supabase backend connection**: Dynamic network requests against Supabase Auth / PostgreSQL were not executed during this static survey because credentials in `config.js` point to the remote project without local emulator credentials.
- **Docker / Supabase CLI local environment**: As noted in `IMPLEMENTATION_LOG.md`, Supabase CLI / `psql` is not currently in PATH in the execution shell; all findings were validated by source code inspection and AST/lexical tracing.
- **Browser rendering tests**: Dynamic UI rendering in headless Chrome was not executed in this exploration phase; all DOM sinks and event handlers were cataloged via exact source line mapping.

---

## 4. Conclusion

The OLHO frontend requires a structured, multi-step modularization from its monolithic single-file architecture into **ES Modules** and dedicated stylesheets:

1. **Extract CSS**: Migrate 580 lines of CSS from `index.html` into `stylesheets/` (`variables.css`, `layout.css`, `components.css`, `views/*.css`).
2. **Modularize Codebase into `src/`**:
   - `core/`: Reactive state manager (`state.js`), router (`router.js`), constants (`constants.js`), event bus (`events.js`).
   - `services/`: Supabase client singleton, `auth.service.js`, `tenant.service.js`, `finance.service.js` (including remote sync for custom items), `documents.service.js`, `herd.service.js`, `weather.service.js` (with `AbortController`).
   - `utils/`: `dom.js` (safe element builders), `formatters.js`, `parsers.js` (safe XML and Brazilian currency parser), `validators.js`, `export.js` (formula-safe CSV).
   - `ui/`: View modules (`dashboard.view.js`, `lancar-nf.view.js`, etc.) and reusable components (`toast.js`, `modal.js`, `sidebar.js`, `topbar.js`, `search.js`).
3. **Eliminate `innerHTML` & Inline Handlers**:
   - Replace all 34 `innerHTML` assignments with safe DOM construction (`createElement`, `textContent`, `append`).
   - Replace all 78+ inline `onclick`/`onsubmit` handlers with event delegation and programmatic listeners.
4. **Harden CSP & Headers**:
   - Remove `'unsafe-inline'` from `script-src` and `style-src` in `_headers`.
5. **Fix Asynchronous & Domain Hazards**:
   - Fix startup auth race condition.
   - Fix tab focus logout bug.
   - Atomic NF-e persistence.
   - Formula-safe CSV export.
   - Proper pt-BR numeric input parsing.

---

## 5. Verification Method

To independently verify all findings and line numbers cited in this survey:

1. **Verify Line Counts & Structure**:
   - Open `c:\OLHO\index.html` and inspect lines 1–13 (head), 14–593 (CSS), 598–1335 (markup), 1336–2687 (scripts).
2. **Verify Custom Items Data Sync Bug**:
   - Inspect `index.html:1419` (`salvarEstado`) and `index.html:2582-2601` (`salvarItemManual`); note absence of `supabaseClient.from('finance_category_items')`.
3. **Verify DOM Sinks**:
   - Inspect lines 1548, 1894, 1976, 2129, 2190, 2368, 2571, 2625 in `index.html` for direct string interpolation into `.innerHTML`.
4. **Verify Inline Event Handlers**:
   - Inspect lines 700, 708, 748–762, 791–794, 956, 1265, 1273, 1297, 1327, 2143–2144 in `index.html`.
5. **Verify Security Headers**:
   - Inspect `c:\OLHO\_headers` line 2 for `'unsafe-inline'` in `script-src` and `style-src`.
6. **Verify Static Validators**:
   - Run `node scripts/validate-phase2.mjs` and `node scripts/validate-phase3.mjs` from the repository root to verify existing baseline checks.
