# OLHO Design System — 2026

**System Version**: 2.0.0  
**Design Lead**: AAA UI / Product Design Director  
**Target Platform**: Single-Page Web Application (Mobile First, Desktop SaaS)  
**Target Quality Bar**: AAA Enterprise Agribusiness SaaS  
**Accessibility Target**: WCAG 2.1 Level AA Compliance  

---

## 1. Executive Design Philosophy

The **OLHO Design System** establishes a refined, high-performance visual and interaction language tailored specifically for Brazilian rural farm owners, agricultural managers, and agribusiness operators.

Agribusiness software frequently suffers from clunky legacy ERP interfaces or superficial, disconnected consumer UI templates. OLHO bridges this gap with **"Agro Modern Elegance"**:

* **Trust & Stability**: Grounded in natural earthy tones and deep forest greens that reflect the land, crops, and rural enterprise.
* **Operational Precision**: High-contrast typography, strict 4px grid alignments, dense data tables, and rapid keyboard navigation for demanding field and office operations.
* **Clarity Over Clutter**: Progressive disclosure, clear visual hierarchy, explicit component states, and purpose-driven micro-interactions.
* **Resilience**: Zero dependency on heavy runtime UI frameworks; 100% native CSS custom properties and lightweight accessible primitives.
* **Dual-Environment Adaptability**: Full support for high-glare daytime outdoor sunlight (Light Mode) and low-light evening farm management (Dark Theme).

---

## 2. Design Tokens & Color Architecture

The color system is built on a semantic tiered token architecture:
`Raw Primitive Tokens -> Semantic Design Tokens -> Component State Tokens`.

### 2.1 Core Primitive Palettes

#### Primary Brand: Forest Green (`Verde Mata`)
Represents vitality, pastures, precision agronomy, and core brand authority.

| Token | Hex Value | RGB | Contrast vs `#ffffff` | Primary Usage |
|---|---|---|---|---|
| `--color-verde-950` | `#08140c` | `8, 20, 12` | 18.5:1 | Brand panel darkest background |
| `--color-verde-900` | `#0b1e12` | `11, 30, 18` | 16.8:1 | Login brand hero background |
| `--color-verde-800` | `#123327` | `18, 51, 39` | 12.4:1 | Sidebar background, primary brand fill |
| `--color-verde-700` | `#1a4731` | `26, 71, 49` | 9.8:1 | Primary buttons, active nav, brand text |
| `--color-verde-600` | `#2d6a4f` | `45, 106, 79` | 6.5:1 | Button hover, card accents, borders |
| `--color-verde-500` | `#40916c` | `64, 145, 108` | 4.6:1 | Secondary green accents, chart line 1 |
| `--color-verde-400` | `#52b788` | `82, 183, 136` | 3.2:1 | Dark mode highlights, graph elements |
| `--color-verde-300` | `#74c69d` | `116, 198, 157` | 2.1:1 | Decorative illustrations, dark badges |
| `--color-verde-200` | `#95d5b2` | `149, 213, 178` | 1.5:1 | Subtle borders in dark theme |
| `--color-verde-100` | `#b7e4c7` | `183, 228, 199` | 1.2:1 | Tinted container fills |
| `--color-verde-50`  | `#d8f3dc` | `216, 243, 220` | 1.1:1 | Light mode success pills, positive badges |
| `--color-verde-25`  | `#eef9f1` | `238, 249, 241` | 1.05:1 | Active row highlights, hover states |

#### Secondary Accent: Warm Terracotta & Earth (`Terra & Solo`)
Connects the digital system to the fertile soil, cattle livestock, and harvest grains.

| Token | Hex Value | Primary Usage |
|---|---|---|
| `--color-terra-900` | `#3d1f0d` | Deep soil text in high-contrast badges |
| `--color-terra-700` | `#6b4226` | Terracotta headings, cattle section accents |
| `--color-terra-500` | `#965d35` | Secondary action highlights |
| `--color-terra-400` | `#c8935a` | Brand logo dot, active nav marker, warm badges |
| `--color-terra-200` | `#e8caa8` | Subtle terracotta borders |
| `--color-terra-100` | `#f5e6d8` | Badge background (Livestock / Machinery) |
| `--color-terra-50`  | `#fbf5ef` | Warm container backgrounds |

#### Harvest Gold & Solar Accent (`Dourado Colheita`)
Highlights notifications, weather forecasts, agro alerts, and financial insights.

| Token | Hex Value | Primary Usage |
|---|---|---|
| `--color-dourado-700` | `#966c05` | Warning text, agro advisory headlines |
| `--color-dourado-500` | `#d4a017` | Warning icons, rating stars, alert borders |
| `--color-dourado-300` | `#f1cf6d` | Dark theme warnings, highlighted items |
| `--color-dourado-100` | `#fef3c7` | Warning alert banner background |
| `--color-dourado-50`  | `#fffbeb` | Subtle warning alert background |

#### Neutrals — Cream & Paper (Light Mode)
Provides a warm, tactile, organic aesthetic that eliminates sterile white glare.

| Token | Hex Value | Primary Usage |
|---|---|---|
| `--color-creme-50`  | `#fcfbfa` | Card surfaces, modal surfaces (`--branco`) |
| `--color-creme-100` | `#f8f6f0` | Topbar background, pill backgrounds |
| `--color-creme-200` | `#f5f0e8` | Global application background (`--creme`) |
| `--color-creme-300` | `#ede5d4` | Secondary surface, tab bar background (`--creme-dark`) |
| `--color-creme-400` | `#d4cfc4` | Structural border lines (`--cinza-borda`) |
| `--color-cinza-600` | `#4a4a45` | Primary body text (`--cinza`) |
| `--color-cinza-400` | `#8a8a82` | Secondary captions, timestamps (`--cinza-light`) |

#### Neutrals — Slate Olive (Dark Theme)
Deep obsidian green-slate engineered for contrast, battery conservation, and zero eye fatigue.

| Token | Hex Value | Primary Usage |
|---|---|---|
| `--color-slate-950` | `#080c09` | Deepest root canvas |
| `--color-slate-900` | `#0f1411` | Application background |
| `--color-slate-850` | `#121816` | Card and modal surface |
| `--color-slate-800` | `#1a211d` | Secondary surface, tab background |
| `--color-slate-700` | `#233129` | Border lines, table row dividers |
| `--color-slate-600` | `#34463b` | Form input borders |
| `--color-slate-300` | `#9aa49b` | Muted text, metadata |
| `--color-slate-100` | `#e2e6df` | High-contrast body text |

### 2.2 Semantic Feedback & Status Tokens

| Semantic Role | Light Mode Hex | Dark Mode Hex | Purpose |
|---|---|---|---|
| `--color-success` | `#1a4731` | `#5bd49a` | Positive cash flow, online status, valid document |
| `--color-success-bg` | `#d8f3dc` | `#123327` | Success badges, verified tags, positive cards |
| `--color-warning` | `#966c05` | `#e7c75c` | Expirations due within 30 days, spraying alerts |
| `--color-warning-bg` | `#fffbeb` | `#2d2208` | Advisory banners, moderate agro risk |
| `--color-danger` | `#c0392b` | `#ff7b72` | Overdue documents, financial losses, severe agro risk |
| `--color-danger-bg` | `#fee2e2` | `#3c1214` | Error banners, invalid input borders |
| `--color-info` | `#1a6fab` | `#7cc3ff` | Revenue entries, system tooltips, weather metrics |
| `--color-info-bg` | `#dbeafe` | `#10283d` | Info pills, neutral notification banners |

### 2.3 Data Visualization 8-Color Palette

Optimized for categorical distinction on both light and dark chart canvases, adhering to color-blind friendly contrast principles:

1. **Category 1 (Custeio / Insumos)**: `#2d6a4f` (Deep Emerald)
2. **Category 2 (Receitas / Vendas)**: `#1a6fab` (Azure Sky)
3. **Category 3 (Pecuária / Rebanho)**: `#c8935a` (Warm Ochre)
4. **Category 4 (Máquinas / Combustível)**: `#d4a017` (Solar Amber)
5. **Category 5 (Mão de Obra)**: `#7c3aed` (Deep Violet)
6. **Category 6 (Manutenção & Benfeitorias)**: `#059669` (Teal Mint)
7. **Category 7 (Impostos & Compliance)**: `#e11d48` (Rose Carmine)
8. **Category 8 (Administrativo & Outros)**: `#64748b` (Cool Slate)

---

## 3. Typography Hierarchy

OLHO pairs a **Classic Agronomic Serif (`Fraunces`)** with a **High-Performance Geometric Sans (`DM Sans`)** and a **Monospace Numeric Font**.

```
Display & Editorial Serif: 'Fraunces', Georgia, serif
Interface & Body Sans:     'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
Numeric & Code Monospace:  'JetBrains Mono', SFMono-Regular, Menlo, Monaco, Consolas, monospace
```

### 3.1 Type Scale Specification

| Scale Name | Size (rem / px) | Line Height | Weight | Tracking | Primary Applications |
|---|---|---|---|---|---|
| **Display 2XL** | `2.75rem` / `44px` | `1.05` | 600 (Serif) | `-0.05em` | Login brand logo, hero impact numbers |
| **Display XL** | `2.05rem` / `33px` | `1.15` | 600 (Serif) | `-0.04em` | Login form headline, major screen titles |
| **Display LG** | `1.75rem` / `28px` | `1.20` | 600 (Serif) | `-0.03em` | Section headers, KPI widget primary values |
| **Heading MD** | `1.35rem` / `21.6px` | `1.30` | 600 (Serif) | `-0.02em` | Topbar view title, modal titles, card titles |
| **Heading SM** | `1.10rem` / `17.6px` | `1.40` | 600 (Sans) | `-0.01em` | Table group headers, form section headers |
| **Body Large** | `1.00rem` / `16px` | `1.50` | 400/500 (Sans) | `0em` | Explanatory lead paragraphs, big buttons |
| **Body Base** | `0.90rem` / `14.4px` | `1.55` | 400/500 (Sans) | `0em` | Form inputs, table cells, nav items |
| **Body Small** | `0.80rem` / `12.8px` | `1.45` | 500/600 (Sans) | `0.02em` | Subtitles, helper text, table column headers |
| **Caption / Eyebrow** | `0.70rem` / `11.2px` | `1.30` | 600/700 (Sans) | `0.08em` | Uppercase labels, status pills, category codes |

---

## 4. Spacing, Sizing & Layout Grid

OLHO uses a strict **4px Base Incremental Grid** with an **8px Component Cadence**.

### 4.1 Spacing Tokens

| Token | Size | Intended Usage |
|---|---|---|
| `--space-1`  | `0.25rem` / `4px`   | Micro gap between icon & text, badge inner padding |
| `--space-2`  | `0.50rem` / `8px`   | Form field vertical margin, button horizontal gap |
| `--space-3`  | `0.75rem` / `12px`  | Card internal micro padding, input horizontal padding |
| `--space-4`  | `1.00rem` / `16px`  | Standard component padding, table cell padding |
| `--space-5`  | `1.25rem` / `20px`  | Card body padding, modal internal margins |
| `--space-6`  | `1.50rem` / `24px`  | Grid gap between cards, section margins |
| `--space-8`  | `2.00rem` / `32px`  | Screen main padding, major content block spacing |
| `--space-10` | `2.50rem` / `40px`  | Login container padding, dashboard hero separation |
| `--space-12` | `3.00rem` / `48px`  | Large desktop viewport offsets |
| `--space-16` | `4.00rem` / `64px`  | Hero visual banner gutters |

### 4.2 Breakpoints & Layout Container Grid

| Breakpoint Name | Media Query | Layout Behavior |
|---|---|---|
| **Mobile (`sm`)** | `< 640px` | 1-column layout, sticky bottom FAB, hidden topbar search, full-width drawer. |
| **Tablet (`md`)** | `640px – 900px` | 2-column card grid, collapsible navigation drawer, topbar action icons. |
| **Desktop (`lg`)** | `901px – 1280px` | Fixed 260px sidebar, sticky topbar with global search, 4-column KPI cards. |
| **Widescreen (`xl`)**| `> 1280px` | Max-width content container (1440px centered), multi-column analytics grid. |

---

## 5. Elevation, Borders & Surface System

### 5.1 Border Radius Tokens

* `--radius-xs`: `4px` (Tags, code pills, mini checkboxes)
* `--radius-sm`: `8px` (Buttons, form inputs, dropdown options)
* `--radius-md`: `12px` (Cards, list items, table wrappers)
* `--radius-lg`: `16px` (Modals, weather banners, dashboard hero blocks)
* `--radius-xl`: `24px` (Floating action menus, auth containers)
* `--radius-pill`: `9999px` (Status badges, avatar circles, search input)

### 5.2 Layered Elevation & Shadows

Shadows in OLHO are tinted with a touch of `--verde-700` in Light Mode to create natural ambient lighting, rather than flat grey dirt:

* `--shadow-xs`: `0 1px 2px rgba(26, 71, 49, 0.05)` (Subtle surface lift)
* `--shadow-sm`: `0 4px 12px rgba(26, 71, 49, 0.07)` (Cards, form focus rings)
* `--shadow-md`: `0 8px 24px rgba(26, 71, 49, 0.11)` (Hovering cards, dropdown menus)
* `--shadow-lg`: `0 16px 36px rgba(26, 71, 49, 0.15)` (Floating Action Button, Topbar sticky scroll)
* `--shadow-xl`: `0 24px 54px rgba(26, 71, 49, 0.22)` (Modals, Auth card overlays)

In **Dark Theme**, shadows transition to deep ambient occlusion:
* `--shadow-sm`: `0 4px 14px rgba(0, 0, 0, 0.38)`
* `--shadow-md`: `0 10px 28px rgba(0, 0, 0, 0.50)`
* `--shadow-lg`: `0 20px 48px rgba(0, 0, 0, 0.65)`

---

## 6. Motion & Interaction Design Principles

Motion in OLHO is functional, responsive, and purposeful. It communicates spatial hierarchy and state changes without delaying user action.

### 6.1 Timing & Easing Curves

* **Instantaneous / Micro Feedback**: `120ms` (`cubic-bezier(0.4, 0, 0.2, 1)`) — Button hover, toggle switch, dropdown highlight.
* **Component Entrance / Expand**: `220ms` (`cubic-bezier(0.16, 1, 0.3, 1)`) — Accordion expand, modal pop, screen switch fade-and-rise.
* **Drawer / Sheet Transition**: `300ms` (`cubic-bezier(0.2, 0.8, 0.2, 1)`) — Mobile sidebar slide-in, toast notification entrance.
* **Spring Curve**: `cubic-bezier(0.34, 1.56, 0.64, 1)` — Modal entrance slight overshoot for tactile satisfaction.

### 6.2 Reduced Motion Fallback
Every animation and transition strictly adheres to `@media (prefers-reduced-motion: reduce)`, instantly resetting duration to `0ms` and transform animations to instant opacity changes for vestibular accessibility.

---

## 7. Component State Matrix

Every interactive component across the OLHO suite must implement the following 9 states deliberately:

1. **Default / Rest**: Standard state, accessible contrast, subtle border.
2. **Hover**: Slight elevation (`transform: translateY(-2px)`), enhanced border color, 5% background darkening or brightening.
3. **Focus-Visible**: High-visibility 3px outline (`outline: 3px solid var(--verde-light); outline-offset: 2px`) without mouse-click focus ring leakage.
4. **Active / Pressed**: Immediate feedback (`transform: translateY(0) scale(0.98)`), shadow reduction.
5. **Disabled**: `opacity: 0.55; cursor: not-allowed; pointer-events: none;` with preserved semantic ARIA.
6. **Loading / Skeleton**: Shimmer gradient placeholder animation, disabled interactive controls with spinner badge.
7. **Error / Invalid**: Semantic red border (`var(--perigo)`), live error message announcement with `role="alert"`.
8. **Success / Valid**: Semantic green confirmation border, optional checkmark icon.
9. **Empty State**: Tailored illustration or icon, helpful title, clear primary CTA to create the first record.

---

## 8. WCAG 2.1 Level AA Accessibility Standards

1. **Color Contrast**:
   - Normal text (< 18pt / 24px) maintains minimum **4.5:1** contrast ratio against all background tokens.
   - Large text (≥ 18pt or bold ≥ 14pt) maintains minimum **3.0:1** contrast ratio.
   - UI controls and input borders maintain minimum **3.0:1** contrast ratio against adjacent surfaces.
2. **Keyboard Navigation**:
   - Complete logical tab order across every view, modal, and drawer.
   - Modals trap focus completely (`Tab` cycles inside, `Esc` dismisses).
   - Global search opens on `Ctrl+K` or `/` and supports `ArrowUp` / `ArrowDown` / `Enter` selection.
3. **Screen Reader Semantics**:
   - Native HTML5 elements preferred (`<button>`, `<main>`, `<aside>`, `<nav>`, `<table>`).
   - Dynamic status updates piped through `aria-live="polite"` or `role="alert"`.
   - Modals declare `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
   - Dropdown selectors declare clear `<label>` associations.
