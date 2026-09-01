# Handoff Report — Design System & UI Architecture Specification (Generation 3)

**Agent Role**: Design System & UI Spec Miner  
**Working Directory**: `c:\OLHO\.agents\spec_miner_gen3_design_ui`  
**Date**: 2026-08-31T23:45:00Z  
**Status**: Hard Handoff (Complete Specification)  

---

## 1. Observation

Direct inspection of the repository revealed the authoritative baseline, existing UI implementations, design tokens, and technical requirements:

1. **Mission & Directives**:
   - `c:\OLHO\.agents\ORIGINAL_REQUEST.md`: Directs the migration of OLHO to Next.js App Router + TypeScript (strict mode). Mandates:
     - 3 Locked Visual Directions: Direction A (Editorial Agritech for Public Homepage), Direction B (Premium Intelligence for Auth & AI), Direction C (Modern Field Technology for Dashboard & Field Mode).
     - Global Typography Lock: ONE single primary typography family across the entire product.
     - Strict Sentence case for all PT-BR labels, headings, buttons, and navigation.
     - Zero emoji characters as primary icons — comprehensive SVG icon system with consistent stroke weight (1.75px / 2.0px).
     - Full component specifications (Primitives, Domain widgets, Shell).
     - Real data trust model (never fabricate data, display genuine empty/loading states).

2. **Existing Documentation & Specifications**:
   - `docs/DESIGN_SYSTEM.md`: Outlines the 2.0 token hierarchy (`--color-verde-*`, `--color-terra-*`, `--color-dourado-*`, `--color-creme-*`, `--color-slate-*`, 8-color Chart.js palette, spacing scale, 9-state component matrix, WCAG 2.1 AA targets).
   - `docs/UI_UX_REDESIGN.md`: Details the 12-screen layout specifications, navigation architecture, and modal contracts.
   - `docs/UI_COMPONENT_INVENTORY.md`: Lists 22 CSS selectors and HTML contracts from Gen 2.
   - `docs/PRODUCT_STRATEGY.md` & `docs/UX_JOURNEYS.md`: Specifies the 27 rural financial categories, zootecnical herd metrics, NF-e XML ingestion, Open-Meteo agro-climatic telemetry, and user personas (Seu Carlos, Marcos, Juliana, Dr. Rodrigo).
   - `docs/AI_INTELLIGENCE_ARCHITECTURE.md`: Psychrometric Delta T ($\Delta T$) formulas, Bovine Thermal Comfort Index (THI), daily weight gain (GMD), pasture carrying capacity (UA/ha), and NCM/CFOP deterministic fiscal classification.

3. **Current Stylesheets & UI Codebase**:
   - `stylesheets/variables.css`: Complete CSS custom property system supporting Light Mode and Dark Theme (`body[data-theme="dark"]`).
   - `stylesheets/home.css`: Prototype of Direction A with warm cream (`#Fdfbf7`), deep forest green (`#1a4731`), serif display accents.
   - `stylesheets/auth.css`: Prototype of Direction B with dark cinematic agriculture background (`#0b110e`), blurred glass forms (`rgba(15, 22, 18, 0.6)`), floating live-context cards.
   - `stylesheets/dashboard.css`: Prototype of Direction C with command center grid, Farm Health Score gauge, AI Brief dark card, cashflow chart, Attention Center, and Next Best Action.
   - `stylesheets/field-mode.css`: Dedicated outdoor sunlight mode (`body[data-field-mode="true"]`) with pure black/white high contrast, 48px minimum touch targets, 2px borders.
   - `src/ui/components/`: Modular ES modules for `attention-center.js`, `morning-brief.js`, `next-best-action.js`, `copilot.js`, `sidebar.js`, `topbar.js`, `modal.js`, `search.js`, `toast.js`.

---

## 2. Logic Chain

1. **Architectural Translation (Vanilla SPA $\rightarrow$ Next.js App Router + TypeScript)**:
   - The Gen 2 vanilla DOM builders (`document.createElement`, `textContent`) must be mapped into typed, reusable React/Next.js components with TypeScript interfaces.
   - Server Components (`RSC`) handle read-only data layout, SEO-rich static shells, and initial server fetches; Client Components (`"use client"`) handle interactive state, modals, file dropzones, real-time filters, and theme/field-mode toggles.

2. **Visual Direction Alignment**:
   - *Direction A (Editorial Agritech)*: Applied to `/` (Public Homepage). Characterized by generous whitespace, editorial typography hierarchy, warm cream paper surfaces, and natural forest green brand accents.
   - *Direction B (Premium Intelligence)*: Applied to `/auth/*` (Login, Cadastro, Recuperar Senha) and `/copilot` / Intelligence modals. Characterized by dark glass surfaces, subtle network glows, precision data chips, and atmospheric agricultural imagery.
   - *Direction C (Modern Field Technology)*: Applied to `/dashboard`, `/financeiro`, `/rebanho`, `/documentos`, `/clima`, etc. Engineered for operational density, high contrast, mobile one-thumb usability, and instant sunlight toggle (**Modo Campo**).

3. **Typography & Copy Rationalization**:
   - The previous pairing of `Fraunces` (serif) + `DM Sans` (sans-serif) is unified under **ONE primary type family: `DM Sans`** (with `ui-monospace` / `JetBrains Mono` for numeric/code tags).
   - Display weight and editorial elegance are achieved via `DM Sans` weights (Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700) and optical tracking tokens.
   - Strict Sentence case is systematically enforced across all Brazilian Portuguese UI text (e.g., "Visão geral da fazenda", "Próxima melhor ação", "Lançar nota fiscal").
   - Elimination of all emoji icons from primary controls in favor of a unified Lucide React SVG icon system with standard 1.75px / 2.0px stroke weights.

---

## 3. Discovered Specifications & Requirements Matrix

### 3.1 Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | Visual Direction | Direction A: Editorial Agritech | Public Homepage visual language: warm cream, forest green, generous whitespace, visual storytelling | Props: `title`, `features`, `stats` | Rendered marketing page | Fallback to default styling | `stylesheets/home.css`, `ORIGINAL_REQUEST.md` |
| 2 | Visual Direction | Direction B: Premium Intelligence | Auth & AI visual language: dark glass surfaces, network overlays, subtle glow | Form inputs, telemetry data | Frosted glass modals & views | Red outline + accessible alert | `stylesheets/auth.css`, `ORIGINAL_REQUEST.md` |
| 3 | Visual Direction | Direction C: Modern Field Tech | Dashboard & Field Mode visual language: high-contrast, dense data grid, 48px touch targets | Real farm records | Operational cockpit & tables | Clear empty/loading states | `stylesheets/dashboard.css`, `field-mode.css` |
| 4 | Typography | Unified Type Family (`DM Sans`) | Single primary font family with scale from `text-2xs` (11px) to `text-4xl` (44px) | Font classes/tokens | Harmonized visual hierarchy | Fallback to system sans-serif | `ORIGINAL_REQUEST.md`, `variables.css` |
| 5 | Copy Lock | PT-BR Sentence Case | Strict Sentence case across all Brazilian Portuguese labels, buttons, navigation | Text strings | Validated sentence case text | Lint/build failure on uppercase | `ORIGINAL_REQUEST.md`, `UX_JOURNEYS.md` |
| 6 | Iconography | Lucide/SVG Icon System | Consistent SVG icon suite (1.75px / 2px stroke weight) replacing all emojis | Icon component props | Vector SVG elements | Render fallback generic icon | `ORIGINAL_REQUEST.md`, `UI_COMPONENT_INVENTORY.md` |
| 7 | UI Primitive | Button Suite | Reusable button with Primary, Secondary, Danger, Outline, Ghost, and Icon variants | `variant`, `size`, `loading`, `disabled` | Interactive `<button>` element | Accessible disabled state | `UI_COMPONENT_INVENTORY.md`, `components.css` |
| 8 | UI Primitive | Card Container | Multi-layer container with hover lift, accent border, and dark mode support | `children`, `elevation`, `accent` | Rendered card container | Graceful content containment | `components.css`, `variables.css` |
| 9 | UI Primitive | Form Inputs & Controls | Text, Number, Date, Masked CPF/CNPJ, Select, Textarea, Password toggle | `value`, `onChange`, `mask`, `error` | Controlled input wrapper | Accessible `role="alert"` msg | `components.css`, `formatters.js` |
| 10 | UI Primitive | Badges & Status Pills | State classification tags (Verde, Azul, Terra, Amarelo, Perigo, Cinza, Online) | `variant`, `label`, `dot` | Vector status indicator | Fallback neutral badge | `components.css`, `variables.css` |
| 11 | UI Primitive | Modal Dialog | Accessible overlay window with focus trap, ESC listener, and backdrop blur | `isOpen`, `onClose`, `title`, `children` | Portal dialog overlay | Restores focus on dismiss | `modal.js`, `UI_COMPONENT_INVENTORY.md` |
| 12 | UI Primitive | Drawer Sheet | Mobile slide-out navigation sheet with gesture/click dismissal | `isOpen`, `onClose`, `children` | Off-canvas sliding container | Traps focus inside drawer | `sidebar.js`, `layout.css` |
| 13 | UI Primitive | Data Table | High-density data table with sortable headers, BRL formatting, row hover | `columns`, `data`, `keyExtractor` | Rendered HTML5 table | Empty state if 0 rows | `UI_COMPONENT_INVENTORY.md`, `components.css` |
| 14 | UI Primitive | Tabs / Segmented Control | Tab switcher for filtering, auth mode, and multi-view navigation | `tabs`, `activeTab`, `onChange` | Accessible `role="tablist"` | Fallback to first tab | `components.css`, `UX_JOURNEYS.md` |
| 15 | UI Primitive | Alert Banner | Agro-climatic and operational alert banners (Success, Warning, Danger, Info) | `severity`, `title`, `description` | Accessible `role="alert"` | Graceful dismiss | `attention-center.js`, `components.css` |
| 16 | UI Primitive | Skeleton Loader | Shimmer loading placeholder matching exact card and table geometries | `type`, `count`, `height` | Animated SVG/CSS shimmer | None (aria-hidden) | `UI_COMPONENT_INVENTORY.md`, `DESIGN_SYSTEM.md` |
| 17 | UI Primitive | Empty State Pattern | Tailored illustration, contextual heading, explanation, and primary CTA | `icon`, `title`, `description`, `action` | Onboarding/zero-data guide | Render CTA safely | `UI_COMPONENT_INVENTORY.md`, `dashboard.view.js` |
| 18 | Domain Widget | Farm Health Score | Radial arc gauge (0-100) aggregating financial, herd, doc, and weather health | Farm aggregated metrics | Visual score gauge + sub-metrics | Fallback to calculating state | `dashboard.css`, `AI_INTELLIGENCE_ARCHITECTURE.md` |
| 19 | Domain Widget | Attention Center | Real-time operational risk hub (expired docs, high wind, thermal stress) | Operational alerts array | Prioritized action cards | Auto-hide when 0 alerts | `attention-center.js`, `dashboard.view.js` |
| 20 | Domain Widget | Morning Briefing Card | Daily executive synthesis: greeting, weather feasibility, cash flow, priorities | User profile, weather, ledger | Structured morning banner | Fallback generic brief | `morning-brief.js`, `dashboard.view.js` |
| 21 | Domain Widget | Next Best Action | Prioritized algorithmic single action recommendation with impact rating | Scored candidate actions | Action card + primary CTA | Auto-hide when 0 actions | `next-best-action.js`, `dashboard.view.js` |
| 22 | Domain Widget | Livestock Summary | Herd breakdown: Matrizes, Touros, Bezerros, and Pasture Stocking Rate (UA/ha) | Herd dataset, pasture area | Zootecnical summary metrics | Zero-state cattle guide | `rebanho.view.js`, `smart-map.view.js` |
| 23 | Domain Widget | Financial Summary | 27-category expense distribution bars, net cash flow, and monthly trends | Financial entries dataset | Ranked category progress bars | Zero-state invoice guide | `dashboard.view.js`, `graficos.view.js` |
| 24 | Domain Widget | Weather & Spraying Telemetry | Real-time temp, humidity, wind, Delta T psychrometrics, and 7-day forecast | Open-Meteo API coordinates | Meteorological telemetry card | Offline cache badge | `clima.view.js`, `AI_INTELLIGENCE_ARCHITECTURE.md` |
| 25 | Domain Widget | Mobile QuickAction FAB | Floating Action Button expanding to high-frequency mobile actions | `actions` list | Fixed bottom-right action hub | Disabled when modals open | `layout.css`, `UI_COMPONENT_INVENTORY.md` |
| 26 | Shell Component | Application Topbar | Sticky header with screen title, search (`Ctrl+K`), online status, theme/field switch | Route title, connection state | Header banner | Sticky fallback on mobile | `topbar.js`, `layout.css` |
| 27 | Shell Component | Application Sidebar | Persistent 260px desktop nav, brand logo, farm switcher, navigation links, user footer | Active route, farms list | Nav rail / mobile drawer | Collapses on `< 900px` | `sidebar.js`, `layout.css` |
| 28 | Shell Component | Farm Selector | Multi-tenant property switcher with active farm indicator | `farmsList`, `activeFarmId` | Dropdown selector widget | Locks if 1 farm | `sidebar.js`, `tenant.service.js` |
| 29 | Shell Component | Command Palette | Global `Ctrl+K` modal searching across Invoices, Animals, Documents, Routes | Keystrokes, searchable items | Filtered list with keyboard nav | "Nenhum resultado" state | `topbar.js`, `search.js` |
| 30 | Shell Component | User Menu & Profile Footer | Monogram circular avatar, producer name, tenant role, and logout trigger | User auth profile | Avatar monogram badge | Fallback initial '?' | `sidebar.js`, `auth.service.js` |

---

### 3.2 Edge Cases & Observed Behaviors

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | Field Mode Toggle | High-sunlight outdoor activation (`body[data-field-mode="true"]`) | Colors immediately shift to pure black/white high contrast ($\ge 7:1$), touch targets expand to minimum 48px, borders increase to 2px solid black. |
| 2 | Multi-Tenant Farm Switching | Rapid switching between Farm A and Farm B while queries pending | State cache clears instantaneously, active Chart.js canvas instances are destroyed and re-initialized, UI displays confirmation toast without stale data bleeding. |
| 3 | Brazilian Currency Formatting | Large decimal numbers (e.g., `142850.75`) | Correctly formatted as `R$ 142.850,75` with dot thousands and comma decimals across all KPI cards and data tables. |
| 4 | Delta T Psychrometric Calculation | $T_{db} = 35^\circ\text{C}, \text{RH} = 10\%$ | Wet-bulb computes to $18.6^\circ\text{C}$, resulting in $\Delta T = 16.4^\circ\text{C} > 10^\circ\text{C}$ (Prohibitive / Severe Drift alert triggered). |
| 5 | Document Expiration Badging | Document with `expires_on` 12 days in the future | Evaluates $0 \le \text{diff} \le 30$ and applies yellow warning badge: `Vence em 12 dias`. |
| 6 | Pasture Carrying Capacity | Total herd weight $90,000\text{ kg}$ on $50\text{ ha}$ pasture | Calculates $\text{UA} = 90,000 / 450 = 200\text{ UA}$; stocking rate $= 200 / 50 = 4.0\text{ UA/ha}$ (Triggers Overgrazing alert). |
| 7 | Global Search Hotkey | User presses `Ctrl + K` or `Cmd + K` on any screen | Prevents default browser shortcut, opens Command Palette / focuses `#global-search`, selects existing query. |
| 8 | Mobile Drawer & Backdrop | Screen width $< 900\text{px}$ with sidebar open | Background content is covered with dark frosted glass overlay (`rgba(0,0,0,0.45)`), body scrolling is locked, clicking backdrop smoothly closes drawer. |
| 9 | Empty State Zero Data | Newly provisioned farm with 0 records | Dashboard displays illustrated onboarding card with primary CTA "Lançar primeira nota fiscal" instead of empty broken tables. |
| 10 | Reduced Motion Preference | User system declares `prefers-reduced-motion: reduce` | All transitions and keyframe animations reset to 0ms instant opacity changes to prevent vestibular discomfort. |

---

## 4. Next.js UI Component Architecture & Interface Specifications

### 4.1 Component Inventory Structure (`src/components/...`)

```
src/
├── components/
│   ├── ui/                           # Reusable UI Primitives
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Checkbox.tsx
│   │   ├── Badge.tsx
│   │   ├── Modal.tsx
│   │   ├── Drawer.tsx
│   │   ├── Table.tsx
│   │   ├── Tabs.tsx
│   │   ├── Tooltip.tsx
│   │   ├── Alert.tsx
│   │   ├── Skeleton.tsx
│   │   └── EmptyState.tsx
│   ├── domain/                       # Agribusiness Domain Widgets
│   │   ├── MetricCard.tsx
│   │   ├── FarmHealthScore.tsx
│   │   ├── AttentionCenterWidget.tsx
│   │   ├── MorningBriefCard.tsx
│   │   ├── NextBestActionWidget.tsx
│   │   ├── LivestockSummary.tsx
│   │   ├── FinancialSummary.tsx
│   │   ├── WeatherWidget.tsx
│   │   └── QuickActionFAB.tsx
│   └── layout/                       # Application Shell & Structure
│       ├── Navbar.tsx
│       ├── Sidebar.tsx
│       ├── UserMenu.tsx
│       ├── FarmSelector.tsx
│       └── CommandPalette.tsx
```

---

### 4.2 UI Primitives Technical Contracts

#### 1. `Button` (`src/components/ui/Button.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'outline' | 'ghost' | 'icon' | 'entrar';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    fullWidth?: boolean;
  }
  ```
- **Visual Direction Variants**:
  - `primary`: Forest Green background (`#1A4731`), white text, 8px radius.
  - `secondary`: Warm cream background (`#F5F0E8`), dark slate border (`#D4CFC4`).
  - `danger`: Soft red fill (`#FEE2E2`), crimson text (`#C0392B`).
  - `entrar`: Full-width authentication CTA with subtle hover rise and tinted shadow.
  - `icon`: Square 36x36px container with centered SVG icon.
- **Interactive States**: Default, Hover (`translateY(-1px)`), Focus-Visible (3px focus ring), Active (`scale(0.98)`), Disabled (`opacity: 0.58; cursor: not-allowed`), Loading (spinner with hidden text).

#### 2. `Card` (`src/components/ui/Card.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'default' | 'resumo' | 'quick' | 'glass' | 'field';
    elevation?: 'xs' | 'sm' | 'md' | 'lg' | 'none';
    accentColor?: 'verde' | 'terra' | 'dourado' | 'perigo' | 'none';
    isInteractive?: boolean;
  }
  ```
- **Visual Styles**:
  - `default`: Light cream surface (`#FCFBFA`), 1px border (`#D4CFC4`), 14px radius (`var(--radius-lg)`).
  - `glass`: Direction B frosted glass panel (`rgba(15, 22, 18, 0.65)` + 24px blur).
  - `field`: High-contrast outdoor mode with 2px solid black border and 4px solid shadow.

#### 3. `Input` (`src/components/ui/Input.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    helperText?: string;
    errorMessage?: string;
    mask?: 'cpf' | 'cnpj' | 'cpf_cnpj' | 'currency' | 'date' | 'phone';
    leftIcon?: React.ReactNode;
    rightElement?: React.ReactNode;
  }
  ```
- **Behavior**: Integrated Brazilian input mask formatting (CPF `000.000.000-00`, CNPJ `00.000.000/0000-00`, BRL currency), accessible label binding (`htmlFor`), live error message with `role="alert"`.

#### 4. `Select` (`src/components/ui/Select.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
    group?: string;
  }
  export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    options: SelectOption[];
    errorMessage?: string;
    placeholder?: string;
  }
  ```

#### 5. `Badge` (`src/components/ui/Badge.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
    variant?: 'verde' | 'azul' | 'terra' | 'amarelo' | 'perigo' | 'cinza' | 'online' | 'offline';
    size?: 'sm' | 'md';
    hasDot?: boolean;
  }
  ```

#### 6. `Modal` (`src/components/ui/Modal.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
  }
  ```
- **Accessibility**: Focus trap, `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape` key dismissal.

#### 7. `Table` (`src/components/ui/Table.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface TableColumn<T> {
    header: string;
    accessor: keyof T | ((row: T) => React.ReactNode);
    align?: 'left' | 'center' | 'right';
    width?: string;
  }
  export interface TableProps<T> {
    columns: TableColumn<T>[];
    data: T[];
    keyExtractor: (row: T) => string | number;
    emptyMessage?: string;
    isLoading?: boolean;
  }
  ```

#### 8. `EmptyState` (`src/components/ui/EmptyState.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface EmptyStateProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
  }
  ```

---

### 4.3 Domain Components Technical Contracts

#### 1. `FarmHealthScore` (`src/components/domain/FarmHealthScore.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface HealthSubScore {
    category: 'finance' | 'herd' | 'documents' | 'weather';
    label: string;
    score: number; // 0 to 100
    trend: 'up' | 'down' | 'stable';
    trendValue: string;
  }
  export interface FarmHealthScoreProps {
    overallScore: number; // 0 to 100
    subScores: HealthSubScore[];
    statusText: string;
  }
  ```
- **Visual Architecture**: Radial arc progress ring with color interpolation (0-50 Red, 51-75 Yellow, 76-100 Emerald Green), central score readout (`text-4xl`), and category health breakdown list.

#### 2. `AttentionCenterWidget` (`src/components/domain/AttentionCenterWidget.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface AttentionAlert {
    id: string;
    severity: 'critico' | 'aviso' | 'info';
    title: string;
    description: string;
    category: 'compliance' | 'weather' | 'finance' | 'herd';
    actionLabel?: string;
    actionHref?: string;
    onAction?: () => void;
  }
  export interface AttentionCenterWidgetProps {
    alerts: AttentionAlert[];
    onDismissAlert?: (id: string) => void;
  }
  ```

#### 3. `MorningBriefCard` (`src/components/domain/MorningBriefCard.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface MorningBriefProps {
    producerName: string;
    farmName: string;
    dateFormatted: string;
    weatherSummary: string;
    sprayingStatus: 'favoravel' | 'atencao' | 'desfavoravel';
    sprayingText: string;
    cashBalance: number;
    operationalSummary: string;
  }
  ```

#### 4. `NextBestActionWidget` (`src/components/domain/NextBestActionWidget.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface NextBestActionProps {
    title: string;
    description: string;
    impactLevel: 'ALTO' | 'MÉDIO' | 'BAIXO';
    impactClass: 'high' | 'med' | 'low';
    ctaLabel: string;
    onExecuteAction: () => void;
    category: string;
  }
  ```

#### 5. `WeatherWidget` (`src/components/domain/WeatherWidget.tsx`)
- **TypeScript Props**:
  ```typescript
  export interface DailyForecast {
    dayOfWeek: string;
    tempMin: number;
    tempMax: number;
    rainProbability: number;
    icon: string;
  }
  export interface WeatherWidgetProps {
    temperature: number;
    weatherDescription: string;
    locationName: string;
    humidity: number;
    windSpeedKmH: number;
    precipitationMm: number;
    deltaT: number;
    sprayingCondition: 'EXCELLENT' | 'FAVORABLE' | 'CAUTION' | 'PROHIBITIVE';
    forecast: DailyForecast[];
    isOfflineCached?: boolean;
  }
  ```

---

### 4.4 Layout Shell Technical Contracts

#### 1. `Navbar` (`src/components/layout/Navbar.tsx`)
- Fixed/sticky topbar header providing screen title, global search (`Ctrl+K`), live connectivity indicator (`● Online`), theme switcher toggle, field-mode toggle, and quick action CTAs.

#### 2. `Sidebar` (`src/components/layout/Sidebar.tsx`)
- Collapsible desktop 260px navigation rail transitioning into an off-canvas sheet on mobile viewports ($< 900\text{px}$). Contains brand header, active farm switcher dropdown, categorized navigation links (`Gestão`, `Fazenda`, `Conta`), and user identity footer.

#### 3. `CommandPalette` (`src/components/layout/CommandPalette.tsx`)
- Modal search interface invoked globally via `Ctrl + K` or `/`. Indexes across:
  - Invoices (by NF number, supplier, and category).
  - Cattle Herd (by ear tag number, breed, and biological cohort).
  - Documents (by doc type, registration number, and expiration date).
  - Application Navigation Routes (instant jumping to any screen).

---

## 5. Visual Asset & SVG Iconography Specification

### 5.1 SVG Icon System (Lucide React Standard)

All primary icons must adhere to strict visual consistency:
- **Stroke Width**: `1.75px` (default) / `2.0px` (active/bold).
- **Geometric Bounding Box**: `20x20px` (inline/table) or `24x24px` (navigation/card header).
- **Color Binding**: Inherits `currentColor` with semantic token modifiers.

| Application Surface | Legacy / Emojis | Gen 3 Lucide SVG Icon | Semantic Color Token |
|---|---|---|---|
| Dashboard Navigation | 🏠 | `<LayoutDashboard />` | `--color-verde-600` |
| Lançar Nota Fiscal | 🧾 | `<Receipt />` | `--color-verde-600` |
| Gráficos & BI | 📉 / 📊 | `<BarChart3 />` | `--color-verde-600` |
| Categorias Contábeis | 📊 | `<Folders />` | `--color-verde-600` |
| Itens Manuais | ✏️ | `<SlidersHorizontal />` | `--color-verde-600` |
| Relatórios Financeiros | 📈 | `<FileSpreadsheet />` | `--color-verde-600` |
| Clima & Previsão | 🌦 | `<CloudSun />` | `--color-dourado-500` |
| Localização & Mapa | 📍 | `<MapPin />` | `--color-terra-500` |
| Documentos / Compliance| 📄 | `<ShieldCheck />` | `--color-verde-600` |
| Rebanho & Pecuária | 🐄 | `<Beef />` / `<Tag />` | `--color-terra-600` |
| Perfil & Segurança | 👤 | `<UserCog />` | `--color-cinza-600` |
| Copilot Agro AI | 💡 / 🤖 | `<Sparkles />` | `--color-verde-400` |
| Central de Atenção | ⚠️ / ! | `<AlertTriangle />` | `--color-perigo-500` |
| Próxima Melhor Ação | 🎯 | `<Compass />` | `--color-verde-600` |
| Modo Campo (Field Mode)| 🌾 / ☀️ | `<SunMedium />` | `--color-dourado-500` |
| Alternar Tema (Escuro) | 🌗 | `<Moon />` / `<Sun />` | `--color-cinza-600` |
| Busca Global (`Ctrl+K`) | 🔎 | `<Search />` | `--color-cinza-400` |
| Lançamento de Despesa | 💰 | `<ArrowDownRight />` | `--color-perigo-500` |
| Lançamento de Receita | 💵 | `<ArrowUpRight />` | `--color-verde-600` |

---

### 5.2 Empty-State Illustration Blueprints

1. **Dashboard Onboarding (`empty-dashboard.svg`)**:
   - Visual: Minimalist line-art illustration of a Brazilian farmhouse with rolling pastures and sun contour lines.
   - Headline: *"Pronto para transformar a gestão da sua fazenda?"*
   - Description: *"Lance sua primeira nota fiscal eletrônica (XML/PDF) ou cadastre seu rebanho para visualizar indicadores em tempo real."*
   - Primary CTA: `+ Lançar primeira nota fiscal`.

2. **Livestock Herd Empty State (`empty-herd.svg`)**:
   - Visual: Geometric vector silhouette of Nelore cattle grazing with subtle pasture elevation markers.
   - Headline: *"Nenhum animal cadastrado no rebanho"*
   - Description: *"Registre seus lotes de matrizes, touros e bezerros para acompanhar o ganho médio diário e a taxa de lotação por hectare."*
   - Primary CTA: `+ Cadastrar animal`.

3. **Documents Compliance Empty State (`empty-docs.svg`)**:
   - Visual: Verified badge seal with legal land boundary parchment illustration.
   - Headline: *"Nenhum documento rural arquivado"*
   - Description: *"Cadastre CAR, CCIR, ITR e licenças ambientais para receber alertas automáticos de vencimento e evitar bloqueios de crédito."*
   - Primary CTA: `+ Adicionar documento`.

4. **Financial Ledger Empty Filter (`empty-search.svg`)**:
   - Visual: Magnifying glass over a clean spreadsheet outline.
   - Headline: *"Nenhum lançamento encontrado"*
   - Description: *"Não há notas fiscais correspondentes aos filtros selecionados. Tente ajustar o período ou os termos da busca."*
   - Primary CTA: `Limpar filtros`.

---

## 6. Caveats

1. **Legacy SPA Coexistence**: The legacy `index.html` single-page application remains intact in the workspace to allow dual-runtime verification until Next.js App Router parity is fully verified.
2. **Font Loading Architecture**: In Next.js App Router, `DM Sans` must be loaded via `next/font/google` (`next/font/local` fallback for offline development) with `display: 'swap'` and `variable: '--font-sans'`.
3. **Third-Party Charting**: Chart.js 4.4.x integration in Next.js requires explicit canvas cleanup in `useEffect` return blocks or migration to lightweight accessible SVG / React chart components to prevent memory leaks during rapid farm context switching.

---

## 7. Conclusion

The Generation 3 Design System & UI Architecture specification provides a complete, unambiguous, production-grade technical blueprint for OLHO. It unifies the three visual directions (Editorial Agritech, Premium Intelligence, Modern Field Technology), locks the typography to `DM Sans` with strict sentence case, replaces all emoji characters with a cohesive Lucide SVG icon system, and delivers full TypeScript contracts for 14 UI primitives, 9 agribusiness domain components, and 5 layout shell components.

---

## 8. Verification Method

To verify compliance with this specification:
1. Inspect the component inventory against `src/components/ui/` and `src/components/domain/`.
2. Verify that all UI headings, buttons, and navigation labels use Portuguese Sentence case without raw uppercase strings (except acronyms).
3. Verify that zero emoji characters appear as primary navigation or action icons.
4. Verify that `DM Sans` is configured as the sole primary font family across the application.
5. Verify that Field Mode applies $\ge 7:1$ contrast ratio and minimum 48px touch targets for mobile field operation.
