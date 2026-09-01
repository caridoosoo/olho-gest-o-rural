# HANDOFF REPORT — Foundation & QA Exploration

**Agent**: Foundation & QA Explorer (`explorer_gen2_foundation_qa`)  
**Timestamp**: 2026-08-24T23:45:00Z  
**Handoff Type**: Hard (Investigation Complete)  
**Target File**: `c:\OLHO\.agents\explorer_gen2_foundation_qa\handoff.md`

---

## 1. Observation

Direct code-level and empirical findings across the OLHO repository:

1. **Tenant Race Condition on Farm Switching**:
   - `src/services/finance.service.js` (lines 267–272): `loadFinancialLedger(farmId)` calls `setState(...)` internally without verifying if `farmId` matches the currently active `tenant.activeFarmId`.
   - `src/services/herd.service.js` (lines 55–61) and `src/services/documents.service.js` (lines 93–98) exhibit the identical pattern.
   - `tests/empirical-challenger-phase2b.test.mjs` (lines 255–345) proved that delayed responses from Farm A overwrite Farm B's active ledger when switching farms rapidly.

2. **Un-debounced Search & Input Sinks**:
   - `src/ui/components/search.js` (line 176): `registerInput('global-search', () => renderSearchResults())` triggers full array scans and DOM recreation synchronously on every keystroke.
   - `src/ui/views/relatorios.view.js` (line 196), `src/ui/views/documentos.view.js` (line 252), `src/ui/views/rebanho.view.js` (line 206), `src/ui/views/lancar-nf.view.js` (lines 330–331) all bind directly to synchronous `input` events with 0ms debounce.

3. **Brazilian Numeric & Fiscal Parsing Deficiencies**:
   - `src/utils/parsers.js` (lines 29–30): In `parseNumeroBR`, string `"1.250"` (representing 1,250 items without a decimal comma) falls through to `parseFloat("1.250")`, returning `1.25` (a 1,000x under-calculation).
   - `src/ui/views/lancar-nf.view.js` (line 156): Uses `parseFloat(document.getElementById('nf-valor')?.value || '0')` directly. When entering `"1.500,50"`, `parseFloat` returns `1.5`.
   - `src/utils/validators.js` and `src/utils/parsers.js`: Checksum verification algorithms (Modulo 11) for CPF and CNPJ are completely absent.
   - `src/ui/views/localizacao.view.js` (lines 119–123): Coordinates lack Brazilian bounding box validation `[-33.75, +5.27]` and `[-73.98, -34.79]`.
   - `index.html` (line 589): Location state `<select>` contains only 7 states, omitting 20 Brazilian states.

4. **Accessibility & Contrast Violations (WCAG 2.1 AA)**:
   - `stylesheets/variables.css` (lines 67, 111): `--cinza-light` (`#8a8a82`) on white cards (`#fcfbfa`) yields a **3.33:1** contrast ratio, failing the WCAG 4.5:1 minimum for normal text across 12+ UI elements (`.card-label`, `.card-detalhe`, `.doc-data`, `.password-hint`, `th`, `.topbar-title-sub`).
   - `stylesheets/variables.css` (line 21): `--verde-light` (`#40916c`) on white yields **3.38:1** (fails for small text in `.login-form-eyebrow`).
   - `index.html`: Over 25 form inputs lack `<label for="...">` linking (`#nf-numero`, `#nf-valor`, `#rel-busca`, `#item-categoria-sel`, `#clima-cidade`, `#loc-nome`, `#doc-numero`, `#ani-brinco`, etc.).
   - `src/ui/components/modal.js` and `index.html` (lines 10–73): Modals lack `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and Tab key focus trapping.

5. **Test Harness & Tier 1–4 Gaps**:
   - The 5 existing test files (`tests/modules.test.mjs`, `tests/security.test.mjs`, `tests/adversarial-security.test.mjs`, `tests/empirical-challenger-phase2b.test.mjs`, `tests/adversarial-core-stress.test.mjs`) cover utilities, state, and security well, but have zero automated tests for the 12 View controllers, E2E full user workflows (Tier 4), or automated WCAG contrast/ARIA audits.

---

## 2. Logic Chain

1. **From Observation 1 to HIGH-04 Race Condition Assessment**:
   Because `loadFinancialLedger` and peer services commit directly to `state` asynchronously without validating `farmId === getState().tenant.activeFarmId` or passing an `AbortSignal`, any network delay during farm switching causes stale farm data to overwrite active farm data.
2. **From Observation 2 to Performance & UI Churn Assessment**:
   Because `initEventDelegation` delegates `input` events directly to synchronous view renderers without a debounce timer, fast typing generates dozens of unnecessary state updates and full DOM re-renders.
3. **From Observation 3 to HIGH-05 Data Integrity Risk Assessment**:
   Because `parseNumeroBR` treats dot-only numbers as floating point numbers instead of thousand-separated integers, Brazilian quantities and currency values typed without decimals are drastically corrupted. Native `parseFloat` in `lancar-nf.view.js` ignores Brazilian commas.
4. **From Observation 4 to HIGH-06/MED-07 Compliance Assessment**:
   Because contrast ratios for `--cinza-light` and `--verde-light` are below 4.5:1 on light surfaces, the application fails WCAG 2.1 AA Criterion 1.4.3. Because form labels lack `for` attributes, screen readers cannot announce field names (failing WCAG 4.1.2 and 1.3.1).
5. **From Observation 5 to QA Readiness Assessment**:
   Because view layer rendering, CPF/CNPJ verification, and end-to-end workflows are not exercised by automated tests, regressions introduced in Phase 2/3 will go undetected unless explicit Tier 1–4 test suites are authored.

---

## 3. Caveats

- **External Supabase Backend**: Investigation evaluated client-side PostgREST gateway code and mock schemas; live remote Supabase latency was simulated via Node.js harnesses.
- **Visual Rendering**: CSS contrast ratios were calculated using standard W3C relative luminance mathematical formulas. Physical rendering on varied display color profiles was not evaluated in a live browser session.
- **Protected Surface**: No source files in `src/` or `stylesheets/` were modified, strictly adhering to the read-only explorer constraint.

---

## 4. Conclusion

The OLHO Generation 1 codebase provides a solid modular foundation (0 innerHTML XSS sinks, 0 inline event handlers, clean ES modules). However, **it is NOT production-ready** due to:
1. **HIGH-04**: Critical tenant switching race condition and un-debounced search inputs.
2. **HIGH-05**: Flawed Brazilian thousand-separator parsing in `parseNumeroBR`, native `parseFloat` in form handlers, missing CPF/CNPJ check-digit validation, and missing coordinate boundary validation.
3. **HIGH-06 & MED-07**: Color contrast failures across light mode tokens and missing label-input associations / modal focus traps.
4. **QA Gaps**: Missing automated test suites for Views (Tier 1), Fiscal/Geo boundaries (Tier 2), and E2E Workflows/A11y (Tier 4).

---

## 5. Verification Method

To independently verify these findings, perform the following inspection steps:

1. **Verify Race Condition**:
   Inspect `src/services/finance.service.js` lines 267–272 and compare with `tests/empirical-challenger-phase2b.test.mjs` lines 255–345.
2. **Verify Numeric Parser Bug**:
   Inspect `src/utils/parsers.js` lines 20–30: test `parseNumeroBR('1.250')` in a Node REPL — it returns `1.25` instead of `1250`.
3. **Verify Native `parseFloat` in View**:
   Inspect `src/ui/views/lancar-nf.view.js` line 156.
4. **Verify WCAG Contrast**:
   Calculate contrast of `#8a8a82` against `#fcfbfa` using standard relative luminance: `L1 = 0.965`, `L2 = 0.255` -> ratio is `3.33:1` (< 4.5:1).
5. **Verify Missing Label `for` Attributes**:
   Inspect `index.html` lines 310, 314, 318, 322, 332, 336, 340, 358, 364, 370.
6. **Detailed Documentation**:
   Read `c:\OLHO\.agents\explorer_gen2_foundation_qa\analysis.md` for full module-by-module breakdown and remediation blueprints.
