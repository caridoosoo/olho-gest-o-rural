# OLHO UI Component Inventory & Accessibility Matrix — 2026

**Document Type**: UI Component Registry & Technical Specification  
**Design Authority**: AAA UI / Product Design Director  
**Specification Version**: 2.0.0  
**Target Milestone**: Phase 2A Design-First Checkpoint  
**Accessibility Target**: WCAG 2.1 Level AA Compliance  

---

## 1. Component Registry Overview

This document provides the definitive technical specification and markup contract for every reusable UI component in the OLHO application. All frontend view modules and DOM builders must construct components strictly adhering to these contracts.

| # | Component Name | CSS Class Selector | Primary Purpose | ARIA Roles & Attributes |
|---|---|---|---|---|
| **01** | Button Suite | `.btn`, `.btn-*` | Interactive actions, form submits, modal triggers | `role="button"`, `aria-label`, `disabled` |
| **02** | Status Badges & Pills | `.badge`, `.status-pill` | State classifications, connectivity indicator | `role="status"` |
| **03** | Summary KPI Stat Card | `.card-resumo` | Executive metric readout on dashboard | `role="region"`, `aria-labelledby` |
| **04** | Quick Action Launch Card | `.quick-card` | High-frequency task shortcuts | `role="button"`, `tabindex="0"` |
| **05** | Form Control Group | `.campo-grupo`, `.form-grupo` | Text, number, date, select, textarea inputs | `<label for="...">`, `aria-describedby` |
| **06** | Data Table & Ledger | `.tabela-wrap`, `table` | Tabular financial, herd, and doc records | `role="table"`, `scope="col"` |
| **07** | Modal Dialog Container | `.modal-overlay`, `.modal` | Overlay windows for doc and animal editing | `role="dialog"`, `aria-modal="true"` |
| **08** | Toast Notification Banner | `#toast`, `.toast` | Transient feedback on background operations | `role="status"`, `aria-live="polite"` |
| **09** | Application Sidebar | `.sidebar` | Global primary navigation and farm switcher | `<aside>`, `<nav>`, `role="navigation"` |
| **10** | Contextual Topbar | `.topbar` | View title, global search, action launchpad | `<header>`, `role="banner"` |
| **11** | Global Search Dropdown | `.topbar-search`, `.search-results`| Live cross-entity search results | `role="listbox"`, `aria-expanded` |
| **12** | Segmented Tab Switcher | `.tabs`, `.tabs-auth`, `.tab` | View filtering and auth mode selection | `role="tablist"`, `role="tab"`, `aria-selected` |
| **13** | File Dropzone & Ingestion | `.nf-drop-area`, `.nf-arquivo-tag`| XML / PDF fiscal invoice upload | `role="region"`, `aria-label` |
| **14** | Accordion Group & Header | `.categ-item`, `.categ-header`| Collapsible category breakdown lists | `aria-expanded`, `aria-controls` |
| **15** | Weather & Climate Widget | `.clima-widget`, `.clima-previsao` | Agro-meteorological telemetry cards | `role="region"`, `aria-label` |
| **16** | Agro Risk Alert Banner | `.alerta`, `.alerta-agro` | Spraying and regulatory compliance advisories | `role="alert"` |
| **17** | Empty State Container | `.empty-state` | First-time onboarding and zero-data feedback | `role="region"` |
| **18** | Category Progress Bar | `.cat-progress-wrap` | Relative category expense distribution | `role="progressbar"`, `aria-valuenow` |
| **19** | Monogram Avatar | `.user-avatar`, `.perfil-avatar`| User and tenant identity marker | `role="img"`, `aria-label` |
| **20** | Mobile Floating Action | `.fab` | High-priority mobile bottom right CTA | `role="button"`, `aria-label` |
| **21** | Skeleton Loading Placeholder| `.skeleton`, `.skeleton-card` | Shimmer feedback during asynchronous fetches | `aria-busy="true"`, `aria-hidden="true"` |
| **22** | Map & Coordinate Container | `.mapa-placeholder`, `.coords-display` | Geographic location profile display | `role="region"`, `aria-label` |

---

## 2. Detailed Component Specifications

---

### Component 01: Button Suite

#### Variants & Sizes
* `.btn-primario`: Main affirmative action (Deep Forest Green).
* `.btn-secundario`: Neutral / secondary action (Cream border).
* `.btn-perigo`: Destructive action (Soft red / crimson).
* `.btn-entrar`: Full-width authentication CTA.
* `.btn-icon`: Square 36px icon container (sidebar toggles, theme switcher).
* `.btn-sm` (`padding: 0.4rem 0.8rem; font-size: 0.8rem;`), `.btn-md` (default), `.btn-lg`.

#### HTML Contract
```html
<!-- Primary Action Button -->
<button type="button" class="btn btn-primario btn-sm" id="btn-salvar-nf">
  <span>Salvar Lançamento</span>
</button>

<!-- Destructive Action Button -->
<button type="button" class="btn btn-perigo btn-sm" id="btn-excluir-item" aria-label="Excluir item customizado">
  <span>Excluir</span>
</button>

<!-- Icon Button -->
<button type="button" class="btn-icon" id="btn-toggle-theme" title="Alternar tema" aria-label="Alternar modo escuro">
  <span aria-hidden="true">🌗</span>
</button>
```

#### State & Style Behavior
* **Default**: Smooth background transition, rounded 8px (`var(--radius-sm)`).
* **Hover**: `transform: translateY(-1px); box-shadow: 0 4px 14px var(--sombra);`
* **Focus-Visible**: `outline: 3px solid var(--verde-light); outline-offset: 2px;`
* **Active**: `transform: translateY(0); box-shadow: none;`
* **Disabled**: `opacity: 0.58; cursor: not-allowed; pointer-events: none;`

---

### Component 02: Badges & Status Indicators

#### Variants
* `.badge-verde`: Positive cash flow, active status, valid documents (`--verde-bg` / `--verde`).
* `.badge-azul`: Revenue / Income entries (`#dbeafe` / `#1e40af`).
* `.badge-terra`: Cattle and machinery tags (`#f5e6d8` / `--terra`).
* `.badge-amarelo`: Warning, expiring soon (`#fef3c7` / `#966c05`).
* `.badge-perigo`: Overdue, expense debt, critical risk (`#fee2e2` / `--perigo`).
* `.badge-cinza`: Inactive or archived items (`#f1f5f9` / `#64748b`).
* `.status-pill.online` & `.status-pill.offline`: Live telemetry indicators.

#### HTML Contract
```html
<!-- Category Badge in Table -->
<span class="badge badge-verde">Defensivos</span>

<!-- Revenue Badge -->
<span class="badge badge-azul">Receita</span>

<!-- Connectivity Pill -->
<span class="status-pill online" id="status-conexao" role="status" aria-live="polite">
  <span class="status-pill-dot" aria-hidden="true">●</span> Online
</span>
```

---

### Component 03: Summary KPI Stat Card

#### HTML Contract
```html
<div class="card-resumo" role="region" aria-labelledby="kpi-label-despesas">
  <div class="card-icon" aria-hidden="true">💰</div>
  <div class="card-label" id="kpi-label-despesas">Total Despesas 2026</div>
  <div class="card-valor" id="total-despesas">R$ 142.850,00</div>
  <div class="card-detalhe">Todas as 27 categorias</div>
</div>
```

#### Style Specifications
* Multi-layer card with 3px top accent bar (`var(--verde)` or `var(--terra)`).
* Hover lift: `transform: translateY(-4px); box-shadow: var(--shadow-lg); border-color: var(--verde-light);`
* Large serif metric value: `font-family: 'Fraunces', serif; font-size: 1.75rem; font-weight: 600;`

---

### Component 04: Quick Action Launch Card

#### HTML Contract
```html
<button type="button" class="quick-card" data-action="lancar-nf">
  <div class="quick-card-icon" aria-hidden="true">🧾</div>
  <div class="quick-card-title">Lançar NF</div>
  <div class="quick-card-sub">Registre despesas ou receitas</div>
</button>
```

---

### Component 05: Form Control Group

#### HTML Contract
```html
<!-- Text / Number Input -->
<div class="campo-grupo">
  <label class="campo-label" for="nf-numero">Número da NF</label>
  <div class="campo-input-wrap">
    <input class="campo-input" type="text" id="nf-numero" name="nf-numero" placeholder="Ex: 1042" required autocomplete="off">
  </div>
  <div class="erro-msg" id="erro-nf-numero" role="alert">Número de nota fiscal inválido.</div>
</div>

<!-- Select Input with Custom Styling -->
<div class="form-grupo">
  <label class="form-label" for="nf-categoria">Categoria Contábil</label>
  <select class="form-select" id="nf-categoria" required>
    <option value="">Selecione uma categoria...</option>
    <option value="1">01 - Insumos Agrícolas / Sementes</option>
  </select>
</div>

<!-- Password Input with Toggle Addon -->
<div class="campo-grupo">
  <label class="campo-label" for="login-senha">Senha</label>
  <div class="campo-input-wrap">
    <input class="campo-input has-addon" type="password" id="login-senha" required autocomplete="current-password">
    <button class="campo-input-addon" type="button" aria-label="Mostrar senha" data-target="login-senha">
      <span aria-hidden="true">◉</span>
    </button>
  </div>
</div>
```

---

### Component 06: Data Table & Ledger

#### HTML Contract
```html
<div class="tabela-wrap">
  <div class="tabela-header">
    <h3 class="tabela-titulo-h">Últimos Lançamentos</h3>
    <span class="badge badge-cinza">2026</span>
  </div>
  <div class="tabela-scroll">
    <table>
      <thead>
        <tr>
          <th scope="col">Data</th>
          <th scope="col">NF Nº</th>
          <th scope="col">Categoria</th>
          <th scope="col">Fornecedor</th>
          <th scope="col" style="text-align:right">Valor</th>
        </tr>
      </thead>
      <tbody id="tabela-ultimos">
        <tr>
          <td>24/08/2026</td>
          <td><strong>NF 84920</strong></td>
          <td><span class="badge badge-verde">Defensivos</span></td>
          <td>AgroQuímica Brasil Ltda</td>
          <td style="text-align:right; font-weight:600; color:var(--verde)">R$ 4.850,00</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

---

### Component 07: Modal Dialog Container

#### HTML Contract
```html
<div class="modal-overlay" id="modal-doc" role="dialog" aria-modal="true" aria-labelledby="modal-doc-titulo" hidden>
  <div class="modal">
    <div class="modal-header">
      <h2 class="modal-titulo" id="modal-doc-titulo">Adicionar Documento</h2>
      <button class="modal-fechar" type="button" aria-label="Fechar modal" data-dismiss="modal">&times;</button>
    </div>
    <form id="form-documento">
      <div class="modal-corpo">
        <div class="form-grid">
          <div class="form-grupo">
            <label class="form-label" for="doc-tipo">Tipo de Documento</label>
            <select class="form-select" id="doc-tipo" required>
              <option value="CCIR">CCIR - INCRA</option>
              <option value="CAR">CAR - Cadastro Ambiental Rural</option>
              <option value="ITR">ITR - Receita Federal</option>
              <option value="GTA">GTA - Guia de Trânsito Animal</option>
            </select>
          </div>
          <div class="form-grupo">
            <label class="form-label" for="doc-numero">Número / Código</label>
            <input class="form-input" id="doc-numero" placeholder="Ex: 92837482" required>
          </div>
          <div class="form-grupo">
            <label class="form-label" for="doc-vencimento">Data de Vencimento</label>
            <input class="form-input" type="date" id="doc-vencimento" required>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secundario" data-dismiss="modal">Cancelar</button>
        <button type="submit" class="btn btn-primario">Salvar Documento</button>
      </div>
    </form>
  </div>
</div>
```

---

### Component 08: Toast Notification Banner

#### HTML Contract
```html
<div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true">
  <span class="toast-icon" aria-hidden="true">✓</span>
  <span class="toast-message" id="toast-mensagem">Lançamento salvo com sucesso!</span>
</div>
```

---

### Component 10: Global Contextual Topbar

#### HTML Contract
```html
<header class="topbar" role="banner">
  <div class="topbar-left">
    <button class="btn-icon mobile-only" id="btn-abrir-sidebar" aria-label="Abrir menu de navegação">☰</button>
    <div class="topbar-title">
      <h1 class="topbar-title-main" id="topbar-titulo">Dashboard</h1>
      <span class="topbar-title-sub" id="topbar-sub">Visão geral do negócio rural</span>
    </div>
    <span class="status-pill online" id="status-conexao" role="status">● Online</span>
  </div>

  <div class="topbar-search" role="search">
    <span class="search-icon" aria-hidden="true">🔎</span>
    <input type="search" id="global-search" placeholder="Buscar notas, documentos e animais (Ctrl+K)..." autocomplete="off" aria-label="Busca global">
    <div class="search-results" id="search-results" role="listbox" aria-label="Resultados da busca" hidden></div>
  </div>

  <div class="topbar-actions">
    <button type="button" class="btn btn-primario btn-sm" data-nav="lancar-nf">+ Lançar NF</button>
    <button type="button" class="btn btn-secundario btn-sm" id="btn-quick-doc">+ Documento</button>
    <button type="button" class="btn btn-secundario btn-sm" id="btn-quick-animal">+ Animal</button>
    <button type="button" class="btn-icon" id="btn-theme-toggle" title="Alternar tema" aria-label="Alternar modo escuro">🌗</button>
  </div>
</header>
```

---

### Component 13: File Dropzone & Ingest (`.nf-drop-area`)

#### HTML Contract
```html
<div class="nf-drop-area" id="nf-drop-area" role="region" aria-label="Área para arrastar e soltar arquivo de NF-e">
  <input type="file" id="nf-arquivo-input" accept=".xml,.pdf" style="display:none">
  <div class="nf-drop-icon" aria-hidden="true">📥</div>
  <div class="nf-drop-titulo">Arraste o arquivo XML ou PDF da NF-e aqui</div>
  <div class="nf-drop-sub">ou clique para selecionar do seu computador (máx 5MB)</div>
  <div class="nf-arquivo-tag" id="nf-arquivo-tag" style="display:none">
    <span class="nf-arquivo-nome" id="nf-arquivo-nome"></span>
    <button type="button" class="btn-sm btn-perigo" id="btn-remover-arquivo" aria-label="Remover arquivo">&times;</button>
  </div>
</div>
```

---

### Component 15: Meteorological & Climate Widget

#### HTML Contract
```html
<div class="clima-widget" role="region" aria-label="Condições climáticas atuais">
  <div class="clima-header">
    <div>
      <div class="clima-temp" id="clima-temp">28°C</div>
      <div class="clima-desc" id="clima-desc">Ensolarado · Condições Favoráveis</div>
      <div class="clima-local" id="clima-local">📍 Fazenda Santa Fé — Rio Verde / GO</div>
    </div>
  </div>
  <div class="clima-extras">
    <div class="clima-extra-item">
      <div class="clima-extra-val" id="clima-umidade">62%</div>
      <div class="clima-extra-label">Umidade Relativa</div>
    </div>
    <div class="clima-extra-item">
      <div class="clima-extra-val" id="clima-vento">8 km/h</div>
      <div class="clima-extra-label">Velocidade Vento</div>
    </div>
    <div class="clima-extra-item">
      <div class="clima-extra-val" id="clima-chuva">0.0 mm</div>
      <div class="clima-extra-label">Precipitação Hoje</div>
    </div>
  </div>
</div>
```

---

### Component 16: Agro Risk Alert Banner

#### HTML Contract
```html
<!-- Optimal Spraying Advisory Banner -->
<div class="alerta alerta-sucesso alerta-agro" role="alert">
  <span class="alerta-icon" aria-hidden="true">✓</span>
  <div class="alerta-conteudo">
    <strong>Janela de Pulverização Ótima:</strong> Vento a 8 km/h e umidade a 62% garantem excelente absorção foliar e risco mínimo de deriva.
  </div>
</div>

<!-- Severe Risk Alert Banner -->
<div class="alerta alerta-perigo alerta-agro" role="alert">
  <span class="alerta-icon" aria-hidden="true">⚠</span>
  <div class="alerta-conteudo">
    <strong>Alerta de Risco de Deriva:</strong> Rajadas de vento superiores a 18 km/h. Suspenda aplicações fitossanitárias.
  </div>
</div>
```

---

### Component 17: Empty State Pattern

#### HTML Contract
```html
<div class="empty-state" role="region" aria-label="Nenhum registro encontrado">
  <div class="empty-icon" aria-hidden="true">🌱</div>
  <h3 class="empty-title">Pronto para começar?</h3>
  <p class="empty-sub">Registre a primeira nota fiscal e comece a acompanhar o desempenho da sua fazenda.</p>
  <button type="button" class="btn btn-primario" data-nav="lancar-nf" style="margin-top:1rem">
    Lançar primeira NF
  </button>
</div>
```

---

### Component 18: Category Expense Progress Bar

#### HTML Contract
```html
<div class="cat-progress-wrap">
  <div class="cat-progress-header">
    <span class="cat-progress-nome">01 · Sementes & Mudas</span>
    <span class="cat-progress-val">R$ 48.200,00 (34%)</span>
  </div>
  <div class="cat-progress-bar" role="progressbar" aria-valuenow="34" aria-valuemin="0" aria-valuemax="100">
    <div class="cat-progress-fill" style="width: 34%; background: var(--verde-med)"></div>
  </div>
</div>
```

---

### Component 20: Mobile Floating Action Button (FAB)

#### HTML Contract
```html
<button type="button" class="fab" id="fab-novo-lancamento" aria-label="Lançar nova nota fiscal" title="Lançar NF">
  <span aria-hidden="true">+</span>
</button>
```

---

## 3. ARIA & Screen Reader Accessibility Matrix

| Component | ARIA Role | Required Properties | Keyboard Navigation | Focus Behavior |
|---|---|---|---|---|
| **Button** | `role="button"` | `aria-label`, `disabled` | `Space`, `Enter` | Outlined focus-visible ring |
| **Modal** | `role="dialog"` | `aria-modal="true"`, `aria-labelledby` | `Tab` traps inside, `Esc` dismisses | Focus lands on first input, restores on close |
| **Search Dropdown**| `role="listbox"` | `aria-expanded`, `aria-activedescendant`| `ArrowUp`, `ArrowDown`, `Enter`, `Esc` | Renders highlighted active item |
| **Tabs** | `role="tablist"` | `aria-selected="true"`, `aria-controls` | `ArrowLeft`, `ArrowRight`, `Enter` | Immediate panel switch |
| **Accordion** | `role="region"` | `aria-expanded`, `aria-controls` | `Enter`, `Space` | Expands collapsible body |
| **Alert** | `role="alert"` | `aria-live="assertive"` | Read immediately by screen reader | Does not steal user focus |
| **Status Pill** | `role="status"` | `aria-live="polite"` | Announced on state change | Passive |
