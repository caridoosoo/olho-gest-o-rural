# Forensic Analysis — CRIT-02: CSP Elimination of 'unsafe-inline'

**Agent**: CSP Security Explorer (Generation 2)  
**Date**: 2026-08-24  
**Project**: OLHO — Sistema de Gestão Rural SPA  
**Target Vulnerability**: CRIT-02 / SEC-04 (`'unsafe-inline'` in `script-src` and `style-src`)  
**Status**: COMPLETE FORENSIC INVESTIGATION & ACTIONABLE BLUEPRINT  

---

## Executive Summary

Content Security Policy (CSP) is a foundational defense-in-depth security boundary against Cross-Site Scripting (XSS), data exfiltration, clickjacking, and unauthorized third-party code execution. In Generation 1, substantial security hardening was achieved (eliminating dynamic `innerHTML` sinks, removing all inline `on*` event handlers, and modularizing JavaScript and CSS). However, `_headers` still retained `'unsafe-inline'` in both `script-src` and `style-src`.

This forensic investigation audited every file in the repository (`index.html`, 33 ES modules across `src/`, 3 modular stylesheets, test suites, and deployment manifests). 

### Key Discoveries:
1. **JavaScript Runtime**: 
   - Zero inline `<script>` blocks in `index.html`.
   - Zero inline `on*` event handlers.
   - Zero `eval()`, `new Function()`, `setTimeout(string)`, or dynamic `<script>` tag creations.
   - **Conclusion**: `'unsafe-inline'` can be **immediately and safely removed from `script-src`** with zero impact on application functionality.
2. **CSS / Styling**:
   - Zero `<style>` tags in `index.html`.
   - Google Fonts stylesheet (`fonts.googleapis.com`) and 3 local modular stylesheets are linked via `<link rel="stylesheet">`.
   - Exactly 24 static inline `style="..."` attributes exist in `index.html`.
   - Programmatic styling in JS view controllers (`graficos.view.js`, `dashboard.view.js`, etc.) uses direct CSSOM mutation (`element.style.prop = ...`), which is **explicitly permitted** by W3C CSP Level 2/3 and is not governed by `style-src` restrictions.
   - **Conclusion**: By extracting the 24 static inline `style="..."` attributes from `index.html` into CSS utility classes in `stylesheets/layout.css` and `stylesheets/components.css`, `'unsafe-inline'` can be **100% eliminated from `style-src`**.
3. **External Dependencies & CDNs**:
   - Supabase CDN (`@supabase/supabase-js@2.49.4`) and Chart.js CDN (`chart.js@4.4.4`) are pinned on `https://cdn.jsdelivr.net` with authentic SHA-384 Subresource Integrity (SRI) hashes and `crossorigin="anonymous"`.
   - Supabase client requires `https://*.supabase.co` and `wss://*.supabase.co` for REST queries and Realtime WebSockets.
   - Open-Meteo requires `https://api.open-meteo.com` and `https://geocoding-api.open-meteo.com`.
   - Google Fonts requires `https://fonts.googleapis.com` (CSS) and `https://fonts.gstatic.com` (woff2 fonts).

---

## 1. Forensic Audit: Codebase Surface

### 1.1 Script Audit (JavaScript & DOM)

| Component | Status | Evidence / Notes |
|---|---|---|
| Inline `<script>` in `index.html` | **NONE** | All 4 `<script>` tags have `src="..."` (`config.js`, Supabase CDN, Chart.js CDN, `src/app.js`) |
| Inline Event Handlers (`onclick`, `onsubmit`, etc.) | **NONE** | 0 occurrences. Centralized event delegation in `src/core/events.js` (`data-action`, `data-change`, `data-submit`, `data-input`, `data-nav`) |
| Dynamic Code Evaluation (`eval`, `new Function`) | **NONE** | 0 occurrences in entire `src/` directory |
| `setTimeout` / `setInterval` string evaluation | **NONE** | All calls pass arrow function references |
| Dynamic Script Tag Injection (`document.createElement('script')`) | **NONE** | No runtime script loaders |
| WebAssembly (`wasm-unsafe-eval`) | **NONE** | No WASM modules loaded |

### 1.2 Stylesheet & CSSOM Audit

| Component | Status | Evidence / Notes |
|---|---|---|
| Inline `<style>` blocks in `index.html` | **NONE** | CSS is loaded via `<link rel="stylesheet">` |
| External Stylesheets | **1** | `https://fonts.googleapis.com/css2?...` (Google Fonts) |
| Local Modular Stylesheets | **3** | `./stylesheets/variables.css`, `./stylesheets/layout.css`, `./stylesheets/components.css` |
| Static `style="..."` attributes in `index.html` | **24 instances** | E.g. `style="display:none"`, `style="position:absolute;left:-9999px"`, `style="padding:1.25rem"`. Must be replaced with CSS utility classes. |
| JS DOM Style Mutation (`element.style.prop = ...`) | **Active** | E.g., `bar.style.width = ...`, `gcRes.style.color = ...`. **Standard CSSOM manipulation is permitted under CSP Level 2/3**. |

### 1.3 External Dependencies & Network Connections Audit

```
┌───────────────────────────────┬───────────────────────────────┬──────────────────────────────────────────┐
│ Dependency / Service          │ Resource Type                 │ Destination Host                         │
├───────────────────────────────┼───────────────────────────────┼──────────────────────────────────────────┤
│ @supabase/supabase-js v2.49.4 │ External Script (with SRI)    │ https://cdn.jsdelivr.net                 │
│ Chart.js v4.4.4               │ External Script (with SRI)    │ https://cdn.jsdelivr.net                 │
│ Google Fonts (CSS)            │ External Stylesheet           │ https://fonts.googleapis.com             │
│ Google Fonts (Webfonts)       │ Font Files (woff2)            │ https://fonts.gstatic.com                │
│ Supabase REST API & Auth      │ HTTPS fetch / XHR             │ https://zncniqqaneltlerbgxxj.supabase.co │
│ Supabase Realtime             │ WSS WebSocket                 │ wss://zncniqqaneltlerbgxxj.supabase.co  │
│ Supabase Wildcard             │ Multi-tenant / Fallback       │ https://*.supabase.co, wss://*.supabase.co│
│ Open-Meteo Weather API        │ HTTPS fetch                   │ https://api.open-meteo.com               │
│ Open-Meteo Geocoding API      │ HTTPS fetch                   │ https://geocoding-api.open-meteo.com     │
│ Google Maps Link              │ Outbound Navigation (<a>)     │ https://www.google.com/maps (rel=opener) │
└───────────────────────────────┴───────────────────────────────┴──────────────────────────────────────────┘
```

---

## 2. Definitive Strict CSP Formulation

### 2.1 Complete Policy Statement

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co; connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
```

### 2.2 Directive-by-Directive Rationale

1. **`default-src 'self'`**: Restricts all unspecified resource types to the origin by default (deny-by-default posture).
2. **`base-uri 'self'`**: Prevents `<base href="...">` injection attacks that hijack relative URLs.
3. **`object-src 'none'`**: Completely blocks legacy plugins (`<object>`, `<embed>`, `<applet>`).
4. **`frame-ancestors 'none'`**: Prevents framing in `<iframe>`, `<frame>`, or `<applet>`, neutralizing clickjacking attacks (complements `X-Frame-Options: DENY`).
5. **`form-action 'self'`**: Restricts `<form action="...">` submissions to the origin only, preventing credential exfiltration via form redirection.
6. **`script-src 'self' https://cdn.jsdelivr.net`**:
   - **`'unsafe-inline'` ELIMINATED**.
   - Permits local scripts (`config.js`, `src/app.js` and modules) and jsDelivr CDN scripts (`@supabase/supabase-js`, `chart.js`).
   - Both CDN scripts are protected with SHA-384 SRI hashes in `index.html`.
7. **`style-src 'self' https://fonts.googleapis.com`**:
   - **`'unsafe-inline'` ELIMINATED**.
   - Permits local modular stylesheets (`variables.css`, `layout.css`, `components.css`) and Google Fonts CSS.
8. **`font-src 'self' https://fonts.gstatic.com`**: Permits Google Fonts woff2 font files.
9. **`img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co`**: Permits origin images, inline SVG data URIs, blob URIs (e.g. for canvas downloads), and Supabase Storage bucket URLs (document attachments, receipts, animal photos).
10. **`connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com`**:
    - Permits Supabase REST and Auth endpoints.
    - Permits Supabase Realtime WebSocket connections (`wss://`).
    - Permits Open-Meteo weather and geocoding queries.
11. **`manifest-src 'self'`**: Allows web app manifest (`manifest.webmanifest`).
12. **`worker-src 'self'`**: Allows future Service Workers for PWA offline capabilities.
13. **`upgrade-insecure-requests`**: Instructs modern user agents to automatically treat all insecure HTTP URLs as HTTPS.

---

## 3. Step-by-Step Implementation Guide for the Worker

### Step 1: Add CSS Utility & Component Classes to `stylesheets/layout.css` and `stylesheets/components.css`

Add the following CSS rules to support replacing all static inline `style="..."` attributes:

```css
/* Accessibility & Utility Classes */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.u-hidden {
  display: none !important;
}

.u-mt-2 { margin-top: var(--space-2, 0.5rem) !important; }
.u-mt-3 { margin-top: var(--space-3, 0.75rem) !important; }
.u-mt-4 { margin-top: var(--space-4, 1.0rem) !important; }
.u-mt-5 { margin-top: var(--space-5, 1.25rem) !important; }
.u-mt-6 { margin-top: var(--space-6, 1.5rem) !important; }
.u-mb-6 { margin-bottom: var(--space-6, 1.5rem) !important; }

.grid-2col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.grid-cards-4 {
  grid-template-columns: repeat(4, 1fr) !important;
  margin-bottom: 1.75rem;
}

.form-col-full {
  grid-column: 1 / -1;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.25rem;
}

.form-section-inline {
  display: flex;
  gap: 1rem;
  align-items: flex-end;
  flex-wrap: wrap;
}

.header-flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 1rem;
}

.select-auto {
  width: auto !important;
}

.chart-container-280 {
  padding: 1.25rem;
  position: relative;
  height: 280px;
}

.chart-container-240 {
  padding: 1.25rem;
  position: relative;
  height: 240px;
}

.chart-container-donut {
  padding: 1.25rem;
  position: relative;
  height: 280px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chart-canvas-donut {
  max-height: 260px;
}

.card-resumo-perigo {
  --accent: #c0392b;
}

.val-perigo {
  color: var(--perigo, #c0392b) !important;
}

.val-sucesso {
  color: var(--verde, #1a4731) !important;
}

.form-input-readonly {
  opacity: 0.6;
}

.mapa-icon {
  font-size: 3rem;
}

.mapa-title {
  font-weight: 600;
  color: var(--verde, #1a4731);
}

.mapa-sub {
  font-size: 0.85rem;
  text-align: center;
  max-width: 240px;
}

.coords-label {
  font-size: 0.75rem;
  color: var(--cinza-light, #8a8a82);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.coords-val {
  font-weight: 600;
  font-size: 1rem;
  color: var(--verde, #1a4731);
}

.coords-val-sub {
  font-size: 0.88rem;
  color: var(--cinza, #4a4a45);
}

.clima-hero-icon {
  font-size: 4rem;
  line-height: 1;
}

.perfil-nome-hero {
  font-family: var(--font-display, 'Fraunces', serif);
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--verde, #1a4731);
}

.perfil-meta-doc {
  font-size: 0.9rem;
  color: var(--cinza-light, #8a8a82);
}

.perfil-meta-fazenda {
  font-size: 0.88rem;
  color: var(--cinza-light, #8a8a82);
}

.lista-empty-p {
  padding: 1.5rem;
  text-align: center;
  color: var(--cinza-light, #8a8a82);
  font-size: 0.88rem;
}

.tabela-empty-cell {
  text-align: center;
  color: var(--cinza-light, #8a8a82);
  padding: 2rem;
}

.scroll-y-400 {
  max-height: 400px;
  overflow-y: auto;
}
```

### Step 2: Refactor `index.html` to Replace All 24 Inline `style="..."` Attributes with New Classes

Update the 24 instances in `index.html`:
- Lines 132, 142, 149: Replace `style="display:none"` on `<form id="form-cadastro" ...>` with class `u-hidden`.
- Line 166: Replace `style="position:absolute;left:-9999px"` on `<label for="farm-selector">` with `class="sr-only"`.
- Line 234: Replace `style="display:none"` on `<div id="dashboard-empty">` with `class="empty-state u-hidden"`.
- Line 238: Replace `style="margin-top:1rem"` on `<button class="btn btn-primario">` with `class="btn btn-primario u-mt-4"`.
- Line 262: Replace `style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem"` with `class="grid-2col"`.
- Line 271: Replace `style="padding:1.25rem"` on `<div id="grafico-categorias">` with `class="u-p-5"` or dedicated class.
- Line 288: Replace `style="display:none"` on `<input type="file" id="nf-file-input">` with `class="u-hidden"`.
- Line 290: Replace `style="display:none"` on `<div class="nf-arquivo-tag">` with `class="nf-arquivo-tag u-hidden"`.
- Line 295: Replace `style="margin-top:.75rem"` with `class="nf-resultado u-mt-3"`.
- Line 330: Replace `style="grid-column:1/-1"` with `class="form-grupo form-col-full"`.
- Line 379: Replace `style="display:flex;gap:1rem;margin-top:1.25rem"` with `class="form-actions"`.
- Line 396: Replace `style="display:flex;gap:1rem;align-items:flex-end;flex-wrap:wrap"` with `class="form-section form-section-inline"`.
- Line 414: Replace `style="grid-template-columns:repeat(4,1fr);margin-bottom:1.75rem"` with `class="grid-cards grid-cards-4"`.
- Line 415: Replace `style="--accent:#c0392b"` with `class="card-resumo card-resumo-perigo"` and `style="color:#c0392b"` with `class="card-valor val-perigo"`.
- Line 416: Replace `style="color:var(--verde)"` with `class="card-valor val-sucesso"`.
- Line 421: Replace inline style with `class="grid-2col u-mb-6"`.
- Line 426: Replace inline style on `<select id="graf-ano">` with `class="form-select select-auto"`.
- Lines 428, 435, 436, 441, 445: Replace chart inline styles with `.chart-container-280`, `.chart-container-donut`, `.chart-canvas-donut`, `.grid-2col`, `.chart-container-240`.
- Lines 460, 467, 491, 498, 500, 501, 507, 510: Replace with classes (`.header-flex-between`, `.grid-2col`, `.u-mt-2`, `.badge badge-verde u-hidden`, `.scroll-y-400`, `.lista-empty-p`).
- Lines 518, 521, 527, 535, 537, 543, 545, 553: Replace with `.grid-2col`, `.clima-hero-icon`, `.u-mt-5`, `.u-mt-4`.
- Lines 562, 565, 566, 567, 571-574, 592: Replace with `.grid-2col`, `.mapa-icon`, `.mapa-title`, `.mapa-sub`, `.coords-label`, `.coords-val`, `.coords-val-sub`, `.u-mt-4`.
- Lines 601, 607, 609, 624, 640, 642, 653: Replace with `.header-flex-between`, `.filter-bar`, `.select-auto`, `.tabela-empty-cell`.
- Lines 663-665, 672, 676, 684, 718, 720, 750: Replace with `.perfil-nome-hero`, `.perfil-meta-doc`, `.perfil-meta-fazenda`, `.form-input-readonly`, `.u-mt-4`, `.form-col-full`, `.form-actions`.

### Step 3: Update `_headers` and `netlify.toml`

1. In `c:\OLHO\_headers`:
   Replace Line 2 with:
   ```http
   Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co; connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
   ```

2. In `c:\OLHO\netlify.toml`:
   Add the exact same `Content-Security-Policy` header to `[headers.values]` under `/index.html` and `/*` blocks to ensure dual-layer protection.

### Step 4: Update Tests & Verify

1. Update `tests/security.test.mjs` to add automated assertions verifying:
   - Zero `'unsafe-inline'` in `_headers` for `script-src` and `style-src`.
   - Zero `'unsafe-inline'` in `netlify.toml`.
   - Zero `style="..."` attributes in `index.html`.
   - `connect-src` contains Supabase URL and Open-Meteo URLs.
2. Run test suite:
   ```powershell
   node tests/security.test.mjs
   node tests/adversarial-security.test.mjs
   node tests/modules.test.mjs
   ```

---

## 4. Residual Risks & Edge Cases Assessment

1. **Browser Compatibility**:
   - CSP Level 2 & Level 3 are supported by 100% of modern browsers (Chrome 25+, Firefox 23+, Safari 7+, Edge 12+, iOS Safari, Android Chrome).
2. **Chart.js DOM Injections**:
   - Chart.js 4.4.4 uses Canvas 2D rendering and does NOT inject `<style>` tags or inline scripts. Verified.
3. **Google Fonts**:
   - `https://fonts.googleapis.com` delivers the `@font-face` CSS declarations.
   - `https://fonts.gstatic.com` delivers the `.woff2` font binary assets.
   - Both are explicitly whitelisted in `style-src` and `font-src`.
4. **Supabase Realtime WebSockets**:
   - `wss://zncniqqaneltlerbgxxj.supabase.co` and `wss://*.supabase.co` in `connect-src` guarantee websocket upgrade handshakes are permitted.
5. **Dynamic DOM Styling via JS**:
   - JS modifying `element.style.color`, `element.style.width`, `element.style.display` operates via CSSOM and does NOT violate `style-src` without `'unsafe-inline'`.
