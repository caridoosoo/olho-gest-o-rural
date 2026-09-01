# Changes Report — Foundation Accessibility & UI (WCAG 2.1 AA & UX)

**Agent**: Foundation Accessibility & UI Worker (`worker_foundation_a11y_ux`)  
**Timestamp**: 2026-08-24T23:58:00Z  
**Status**: IMPLEMENTED  

---

## Summary of Changes

### 1. `stylesheets/variables.css`
- Updated `--color-cinza-400` and `--cinza-light` from `#8a8a82` to `#5e5e57`, elevating contrast ratio against `#fcfbfa` from **3.33:1 to 6.0:1** (exceeding the WCAG 2.1 AA 4.5:1 minimum for regular and small text).
- Updated `--verde-light` from `#40916c` (`var(--color-verde-500)`) to `#2d6a4f` (`var(--color-verde-600)`), elevating contrast ratio against light card backgrounds to **4.9:1** (compliant with WCAG 2.1 AA).
- Validated dark theme tokens in `body[data-theme="dark"]` (`--cinza: #e2e6df`, `--cinza-light: #9aa49b`, `--verde-light: #7ee2b8`), ensuring all text elements achieve > 7.0:1 contrast against dark background surfaces (`#121816` and `#0f1411`).

### 2. `stylesheets/layout.css`
- Updated `.login-subtitle` color from `rgba(255, 255, 255, 0.45)` to `rgba(255, 255, 255, 0.70)` to ensure >= 4.5:1 contrast against dark brand hero backgrounds.
- Updated sidebar text styling (`.sidebar-fazenda`, `.nav-group-title`, `.nav-item`, `.user-tipo`, `.btn-sair`) to increase foreground luminance, guaranteeing >= 4.5:1 contrast against `#123327` sidebar background.

### 3. `stylesheets/components.css`
- Updated `.badge-amarelo` text color from `#966c05` to `#78350f` to achieve **7.5:1** contrast ratio against the `#fef3c7` warning background.

### 4. `src/ui/components/modal.js`
- Added comprehensive focus trapping (`handleFocusTrap`) on `Tab` and `Shift+Tab` keys within active modal overlays.
- Added `role="dialog"`, `aria-modal="true"`, and automatic `aria-hidden` attribute toggling on opening/closing.
- Implemented focus return to the triggering element (`lastActiveElement.focus()`) on close via `fecharModal` or `Escape` key.
- Added exported helper `getFocusableElements(container)` to query visible interactive controls (`a`, `button`, `input`, `select`, `textarea`, `[tabindex]`).
- Ensured global window object registrations (`window.abrirModal`, `window.fecharModal`, `window.initModalManager`).

### 5. `index.html`
- **Accessible Form Labels (MED-07)**:
  - Linked all form `<label>` elements to their input controls with `for="..."` attributes across all views:
    - `#nf-tipo`, `#nf-numero`, `#nf-data`, `#nf-fornecedor`, `#nf-valor`, `#nf-descricao`, `#nf-qtd`, `#nf-unidade`, `#nf-categoria`, `#nf-subitem`, `#nf-mes`, `#nf-obs`, `#nf-file-input`
    - `#rel-periodo`, `#rel-mes`, `#rel-busca`
    - `#graf-ano`
    - `#item-categoria-sel`, `#item-novo-nome`, `#item-novo-unidade`, `#item-novo-obs`
    - `#clima-cidade`, `#clima-estado`
    - `#loc-nome`, `#loc-matricula`, `#loc-area`, `#loc-pastagem`, `#loc-lat`, `#loc-lng`, `#loc-municipio`, `#loc-estado`
    - `#doc-busca`, `#doc-filtro`, `#doc-tipo`, `#doc-numero`, `#doc-emissao`, `#doc-vencimento`, `#doc-obs`
    - `#reb-busca`, `#reb-status`, `#ani-brinco`, `#ani-cat`, `#ani-raca`, `#ani-peso`, `#ani-nasc`, `#ani-status`
    - `#edit-nome`, `#edit-doc`, `#edit-fazenda`, `#edit-tel`
  - Added `.sr-only` labels and `aria-label` attributes to icon-only search and filter inputs (`#global-search`, `#doc-busca`, `#reb-busca`, `#doc-filtro`, `#reb-status`, `#graf-ano`, `#nf-file-input`).
- **Complete 27 Brazilian States List**:
  - Populated all 27 Brazilian states (IBGE UFs: AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO) in `#loc-estado` and `#clima-estado`.
- **Modal Dialog Accessibility (MED-07)**:
  - Added `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="modal-doc-titulo"` to `#modal-doc`.
  - Added `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="modal-animal-titulo"` to `#modal-animal`.
  - Added descriptive `aria-label` attributes to modal close buttons.
