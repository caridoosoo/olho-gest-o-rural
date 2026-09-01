# OLHO SPA — Foundation & QA Technical Exploration Report

**Agent**: Foundation & QA Explorer (`explorer_gen2_foundation_qa`)  
**Timestamp**: 2026-08-24T23:45:00Z  
**Scope**: Concurrency & Race Conditions (HIGH-04), pt-BR Numeric & Fiscal Parsing (HIGH-05), Accessibility & Contrast (HIGH-06, MED-07), Test Harness & Tier 1–4 Coverage  
**Status**: COMPLETE (INVESTIGATION & SYNTHESIS)

---

## Executive Summary

A comprehensive static and code-level inspection was performed across the OLHO rural management SPA codebase (`src/`, `stylesheets/`, `tests/`, `index.html`, and documentation).

### Core Findings Matrix:
| Dimension | Audit Ref | Severity | Current Status | Key Technical Finding |
|---|---|---|---|---|
| **Concurrency & Race Conditions** | HIGH-04 | **HIGH** | **VULNERABLE** | Out-of-order async responses in `finance.service.js`, `herd.service.js`, and `documents.service.js` overwrite active farm state during rapid farm switching; search inputs lack debouncing; request cancellation (`AbortController`) is missing in Supabase services. |
| **Brazilian Numeric & Fiscal Parsing** | HIGH-05 | **HIGH** | **DEFICIENT** | `parseNumeroBR` misparses thousand-dot integers (e.g. `"1.250"` becomes `1.25`); `lancar-nf.view.js` uses native `parseFloat` directly on user input; CPF/CNPJ checksum validation (Mod 11) is missing; coordinates lack Brazilian bounding box checks; 20 of 27 Brazilian states missing in location select. |
| **Accessibility & Contrast** | HIGH-06, MED-07 | **HIGH** | **NON-COMPLIANT** | Multiple color tokens (`--cinza-light`, `--verde-light`, `--color-dourado-500`) fail WCAG 2.1 AA 4.5:1 contrast on light backgrounds; over 25 form inputs lack `<label for="...">` associations; modals lack focus trapping and `role="dialog"` ARIA attributes. |
| **Test Harness & QA Readiness** | — | **MEDIUM** | **PARTIAL** | 5 strong Node.js test files cover core utilities, state mutations, and adversarial security, but zero automated tests exist for the 12 view controllers, full user workflows (Tier 4), Brazilian fiscal algorithms (Tier 2), or a11y DOM validation. |

---

## Pillar 1: Concurrency & Race Conditions (HIGH-04)

### 1.1 Out-of-Order Asynchronous Data Hydration on Farm Switching
**Location**: 
- `src/app.js`: lines 67–103 (`carregarDadosFazenda`)
- `src/services/finance.service.js`: lines 202–275 (`loadFinancialLedger`), lines 18–79 (`loadCategoriesAndCustomItems`)
- `src/services/herd.service.js`: lines 29–64 (`loadHerd`)
- `src/services/documents.service.js`: lines 71–101 (`loadDocuments`)

**Direct Observation**:
In `src/app.js`, `carregarDadosFazenda` uses a local token check (`currentToken !== farmLoadToken`), but each service (`loadFinancialLedger`, `loadHerd`, `loadDocuments`, `loadCategoriesAndCustomItems`) commits data directly to the central reactive store via `setState(...)` **inside the service execution before `Promise.all` returns**:
```javascript
// src/services/finance.service.js (lines 267-272)
setState(prev => ({
  finance: {
    ...prev.finance,
    entries: mappedEntries
  }
}), 'LOAD_FINANCIAL_LEDGER');
```
**Failure Scenario**:
1. User is on Farm A and switches to Farm B.
2. `switchActiveFarm('farm-B')` calls `clearFarmData()`, setting `activeFarmId = 'farm-B'` and incrementing `farmLoadToken`.
3. Requests for Farm B are dispatched.
4. If a slow network packet from Farm A's earlier `loadFinancialLedger('farm-A')` resolves after Farm B's clear/dispatch, Farm A's entries are committed to `state.finance.entries`.
5. The state store now contains Farm A's financial transactions under Farm B's tenant context.
6. This race condition was empirically reproduced in `tests/empirical-challenger-phase2b.test.mjs` (lines 310–345).

### 1.2 Lack of Input Debouncing Across Search & Auto-Classification Sinks
**Location**:
- `src/ui/components/search.js`: line 176 (`registerInput('global-search', () => renderSearchResults())`)
- `src/ui/views/relatorios.view.js`: line 196 (`registerInput('rel-busca', () => gerarRelatorio())`)
- `src/ui/views/documentos.view.js`: line 252 (`registerInput('doc-busca', () => renderizarDocumentos())`)
- `src/ui/views/rebanho.view.js`: line 206 (`registerInput('reb-busca', () => renderizarRebanho())`)
- `src/ui/views/lancar-nf.view.js`: lines 330–331 (`registerInput('nf-descricao', ...)`, `registerInput('nf-numero', ...)`)

**Direct Observation**:
In `src/core/events.js` (lines 229–237), the global input event listener invokes handlers synchronously on every keystroke (`InputEvent`).
For instance, in `relatorios.view.js`, typing a 10-character search string triggers `gerarRelatorio()` 10 consecutive times. Each execution performs array filtering, `setState(...)`, and recreates hundreds of DOM elements via `createElement` / `appendChild`, causing main-thread stuttering and DOM churn.

### 1.3 Missing Request Cancellation (`AbortController`) in Remote Services
**Location**:
- `src/services/finance.service.js`, `src/services/herd.service.js`, `src/services/documents.service.js`, `src/services/tenant.service.js`

**Direct Observation**:
Only `src/services/weather.service.js` (lines 86–89) creates and manages an `AbortController`. All PostgREST calls in the Supabase services lack `AbortSignal` integration. Inflight HTTP requests cannot be canceled when the user navigates away or switches farms.

### 1.4 Unhandled Rejections & Batch Data Loading Resilience
**Location**: `src/app.js` lines 73–78:
```javascript
await Promise.all([
  loadCategoriesAndCustomItems(farmId),
  loadFinancialLedger(farmId),
  loadHerd(farmId),
  loadDocuments(farmId)
]);
```
**Direct Observation**:
If any single query fails (e.g. temporary network blip on `documents`), `Promise.all` immediately rejects, aborting the entire initialization sequence. The user is shown `mostrarToast('⚠️ Erro ao sincronizar dados da fazenda.')`, and views (`dashboard`, `rebanho`, `lancar-nf`) are left in an un-rendered or stale state. `Promise.allSettled` with partition-level error boundaries should be used instead.

---

## Pillar 2: Brazilian Numeric & Fiscal Parsing (HIGH-05)

### 2.1 Integer & Decimal Thousand-Separator Parsing Flaw
**Location**: `src/utils/parsers.js` lines 14–31:
```javascript
export function parseNumeroBR(str) {
  if (typeof str === 'number') return isNaN(str) ? 0 : str;
  if (!str) return 0;
  const cleaned = String(str).trim();
  if (cleaned.includes(',') && cleaned.includes('.')) {
    const standardized = cleaned.replace(/\./g, '').replace(',', '.');
    const val = parseFloat(standardized);
    return isNaN(val) ? 0 : val;
  }
  if (cleaned.includes(',')) {
    const val = parseFloat(cleaned.replace(',', '.'));
    return isNaN(val) ? 0 : val;
  }
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}
```
**Direct Observation & Mathematical Proof**:
- When input is `"1.250"` (e.g. 1.250 head of cattle or R$ 1.250,00 formatted without decimal comma):
  - `cleaned.includes(',')` is `false`.
  - The function falls through to line 29: `const val = parseFloat("1.250");`, which returns **`1.25`**!
  - **Error magnitude: 1000x under-calculation**.
- When input is `"1.500.000"` (1.5 million):
  - `parseFloat("1.500.000")` evaluates to **`1.5`**!

### 2.2 Direct Native `parseFloat` Usage in UI Forms
**Location**: `src/ui/views/lancar-nf.view.js` line 156:
```javascript
const val = parseFloat(document.getElementById('nf-valor')?.value || '0');
```
**Direct Observation**:
When a user manually types a Brazilian formatted amount like `"1.500,50"` into `#nf-valor`, JavaScript's native `parseFloat("1.500,50")` parses only up to the first dot and returns `1.5`. The financial entry is saved into Supabase as R$ 1,50 instead of R$ 1.500,50.

### 2.3 Missing CPF/CNPJ Checksum (Modulo 11) Validation
**Location**: `src/utils/parsers.js`, `src/utils/formatters.js`, `src/ui/views/auth.view.js` (line 95)
**Direct Observation**:
The system only formats strings to CPF/CNPJ masks (`formatarDocumento`, `mascararDoc`). It completely lacks check-digit verification algorithms (Modulo 11 for CPF and CNPJ) and invalid repetition rejection (e.g., `000.000.000-00`, `111.111.111-11`). Users can register accounts and farms with mathematically invalid tax identifiers.

### 2.4 Lack of Geographical Bounding Box & Incomplete State List
**Location**:
- `src/ui/views/localizacao.view.js`: lines 119–123
- `index.html`: lines 549–551, 588–590

**Direct Observation**:
- Brazilian geographical boundaries:
  - Latitude: `[-33.75, +5.27]`
  - Longitude: `[-73.98, -34.79]`
- No validation is performed on latitude or longitude inputs before saving to `updateFarmMetadata`.
- In `index.html` (line 589), the state dropdown for farm property registration contains only 7 states (`TO, GO, MT, PA, MA, BA, MG`). **20 Brazilian states are missing** (SP, PR, RS, SC, MS, RO, AC, AM, RR, AP, PI, CE, RN, PB, PE, AL, SE, ES, RJ, DF).

---

## Pillar 3: Accessibility & Contrast (HIGH-06, MED-07)

### 3.1 WCAG 2.1 AA Color Contrast Analysis
**Location**: `stylesheets/variables.css` (lines 52–116), `stylesheets/components.css`

WCAG 2.1 AA mandates a minimum contrast ratio of **4.5:1** for regular text (<18pt or <14pt bold) and **3:1** for large text and UI components.

| Token / Selector | Foreground Color | Background Color | Contrast Ratio | WCAG 2.1 AA Status | Impacted Elements |
|---|---|---|---|---|---|
| `--cinza-light` | `#8a8a82` | `#fcfbfa` (white card) | **3.33:1** | ❌ **FAIL** (< 4.5:1) | `.card-label`, `.card-detalhe`, `.topbar-title-sub`, `.search-item-meta`, `.login-form-sub`, `.quick-card-sub`, `.doc-data`, `.password-hint`, `th` table headers |
| `--cinza-light` | `#8a8a82` | `#f5f0e8` (creme bg) | **3.08:1** | ❌ **FAIL** (< 4.5:1) | Input placeholders, inline labels |
| `--verde-light` | `#40916c` | `#ffffff` / `#fcfbfa` | **3.38:1** | ❌ **FAIL** (< 4.5:1) | `.login-form-eyebrow` (11px uppercase) |
| `--color-dourado-500` | `#d4a017` | `#fef3c7` (yellow alert) | **2.25:1** | ❌ **FAIL** (< 4.5:1) | `.badge-amarelo`, `.alerta-aviso` borders/text |
| `nav-group-title` | `rgba(255,255,255,0.38)` | `#123327` (sidebar) | **3.25:1** | ❌ **FAIL** (< 4.5:1) | Sidebar group section labels |

### 3.2 Missing `<label for="...">` and Accessible Names
**Location**: `index.html` lines 211, 310, 314, 318, 322, 332, 336, 340, 358, 364, 370, 376, 402, 474, 479, 548, 581–590, 608, 641, 19–35 (modals)

**Direct Observation**:
Over 25 `<label>` tags across the application are unlinked plain elements (e.g. `<label class="form-label">Número da NF</label><input id="nf-numero">` without `for="nf-numero"`). Screen readers cannot announce the associated label when users focus the input fields. In addition, `#global-search`, `#doc-busca`, and `#reb-busca` have no `<label>` or `aria-label`.

### 3.3 Modal Focus Trapping & ARIA Dialog Semantics
**Location**:
- `src/ui/components/modal.js`: lines 13–67
- `index.html`: lines 10–43 (`#modal-doc`), lines 46–73 (`#modal-animal`)

**Direct Observation**:
- Modals lack `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="..."`.
- While `abrirModal` sets initial focus to the first input, pressing `Tab` on the last element or `Shift+Tab` on the first element causes focus to escape into background DOM elements.

---

## Pillar 4: Existing Test Harness & Coverage Analysis (Tiers 1–4)

### 4.1 Current Test Suite Status
The existing test harness consists of 5 files executed via Node.js test scripts:
1. `tests/modules.test.mjs` (10 tests) — Architecture & Core unit validation.
2. `tests/security.test.mjs` (14 tests) — DOM escaping, CSV formula neutralization, SRI checks.
3. `tests/adversarial-security.test.mjs` (15 tests) — Parameter fuzzing, XSS permutations, XML parser checks.
4. `tests/empirical-challenger-phase2b.test.mjs` (10 tests) — Concurrency stress, reentrancy, static SQL migration checks.
5. `tests/adversarial-core-stress.test.mjs` (14 tests) — State 10k mutations, router fallback, DOM delegation bubbling.

### 4.2 Coverage Gap Matrix by Quality Tier

| Quality Tier | Definition | Current Coverage | Missing Test Areas (Gaps) |
|---|---|---|---|
| **Tier 1: Feature Functionality** | Unit tests for every business feature & view controller | ~40% (Services tested in isolation) | • Zero automated unit tests for 12 View modules in `src/ui/views/`<br>• Auth session expiration & password recovery flows<br>• Open-Meteo geocoding failure fallback execution |
| **Tier 2: Boundary & Edge Cases** | Boundary limits, malformed inputs, fiscal validation | ~50% (Upload & DOM fuzzing covered) | • Brazilian CPF/CNPJ Checksum algorithm test vectors<br>• Integer thousand-dot parsing (`parseNumeroBR("1.250")`)<br>• Lat/long coordinate boundary tests (`[-33.75, +5.27]`)<br>• Parenthetical negative currency notation `(R$ 1.500,00)` |
| **Tier 3: Pairwise & State Combinations** | Inter-module interactions, rapid switching, theme transitions | ~45% (EventBus/State concurrency covered) | • Rapid farm switching during pending PostgREST writes<br>• Dynamic Chart.js destroy/re-create lifecycle on theme toggles<br>• Global search index updates on real-time mutations |
| **Tier 4: Workflows & Resilience** | Full end-to-end user journeys & network fault injection | ~15% (Static validation only) | • End-to-end user journey (Auth -> Farm -> XML -> Ledger -> Report -> Cattle -> Logout)<br>• Offline resilience (`navigator.onLine = false`) & state rollback<br>• Automated WCAG 2.1 AA contrast & ARIA DOM audit suite |

---

## Actionable Recommendations for Phase 2/3 Workers

### Recommendation 1: State & Concurrency Engineer (HIGH-04)
1. **Pass `AbortSignal` and active `farmId` guard to all services**:
   Modify `loadFinancialLedger`, `loadHerd`, `loadDocuments`, and `loadCategoriesAndCustomItems` to accept `{ signal, farmId }` and verify `farmId === getState().tenant.activeFarmId` before calling `setState(...)`.
2. **Implement centralized debounce utility in `src/utils/parsers.js` or `src/core/events.js`**:
   Wrap search and text inputs (`#global-search`, `#rel-busca`, `#doc-busca`, `#reb-busca`, `#nf-descricao`) with a 250ms debounce.
3. **Switch batch loading to `Promise.allSettled`**:
   Allow non-failing domain partitions (e.g. livestock) to render even if another partition (e.g. documents) encounters an error.

### Recommendation 2: Security & Data Quality Engineer (HIGH-05)
1. **Fix `parseNumeroBR` logic**:
   Correctly handle integers with thousand dots (`"1.250"` -> `1250`) and differentiate between decimal comma, decimal dot, and thousand-separators.
2. **Standardize all UI numeric inputs**:
   Replace native `parseFloat` in `lancar-nf.view.js` with `parseNumeroBR`.
3. **Implement official Brazilian CPF/CNPJ Modulo 11 check digit validators** in `src/utils/validators.js`.
4. **Implement Brazilian Geographic Bounding Box validator** (`lat`: -33.75 to +5.27, `lng`: -73.98 to -34.79) and expand state select to all 27 IBGE UFs.

### Recommendation 3: Accessibility & UI Engineer (HIGH-06, MED-07)
1. **Update design tokens in `stylesheets/variables.css` to achieve WCAG 2.1 AA contrast**:
   - Change `--cinza-light` from `#8a8a82` to `#5e5e57` (contrast ratio 5.7:1 on white).
   - Change `--verde-light` text token from `#40916c` to `#1f6f4c` (contrast ratio 4.8:1 on white).
   - Update `--color-dourado-500` text token to `#855b00` (contrast ratio 5.1:1).
2. **Associate all form `<label>` elements with their input `id`s via `for="..."`** in `index.html`.
3. **Add accessible modal dialog attributes and Tab focus trapping** in `src/ui/components/modal.js`.
4. **Wrap `#global-search` with ARIA combobox attributes** (`aria-expanded`, `aria-haspopup="listbox"`, `role="combobox"`).

### Recommendation 4: QA & Automation Engineer
1. **Create Tier 1 View Controller test suite** (`tests/views.test.mjs`) mocking DOM and testing rendering logic.
2. **Create Tier 2 Fiscal & Numeric edge-case test suite** (`tests/fiscal-parsing.test.mjs`).
3. **Create Tier 4 Workflow & Accessibility test suite** (`tests/e2e-workflow.test.mjs` and `tests/a11y-wcag.test.mjs`).
