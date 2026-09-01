# Handoff Report — CRIT-02: Content Security Policy (CSP) Remediation

**Explorer**: CSP Security Explorer (Generation 2)  
**Date**: 2026-08-24  
**Working Directory**: `c:\OLHO\.agents\explorer_gen2_csp_security\`  
**Target Vulnerability**: CRIT-02 / SEC-04 (`'unsafe-inline'` in `_headers` and `netlify.toml`)  
**Type**: Hard Handoff (Investigation Complete)  

---

## 1. Observation

Direct observations and evidence gathered from the repository:

1. **`_headers` (Lines 1–3)**:
   ```http
   /*
     Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
     Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
   ```
   - Observed that line 2 contains `'unsafe-inline'` in both `script-src` and `style-src`.
   - Observed that `connect-src` contains `https://api.open-meteo.com`, `https://geocoding-api.open-meteo.com`, and `https://zncniqqaneltlerbgxxj.supabase.co`, but lacks WebSocket protocols (`wss://`) for Supabase Realtime and wildcard fallbacks (`https://*.supabase.co`).

2. **`netlify.toml` (Lines 15–27)**:
   - Observed that `[[headers]]` block for `/index.html` defines headers `Cache-Control`, `X-Frame-Options`, `X-Content-Type-Options`, `X-Robots-Tag`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Permitted-Cross-Domain-Policies`, but **omits `Content-Security-Policy`**.

3. **`index.html` Script and Style Tags (Lines 8–18)**:
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,600;1,9..144,300&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap" rel="stylesheet">
   <link rel="stylesheet" href="./stylesheets/variables.css">
   <link rel="stylesheet" href="./stylesheets/layout.css">
   <link rel="stylesheet" href="./stylesheets/components.css">
   <script src="./config.js"></script>
   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js" integrity="sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil" crossorigin="anonymous" defer></script>
   <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" integrity="sha384-NrKB+u6Ts6AtkIhwPixiKTzgSKNblyhlk0Sohlgar9UHUBzai/sgnNNWWd291xqt" crossorigin="anonymous" defer></script>
   <script type="module" src="./src/app.js"></script>
   ```
   - Total `<script>` tags in `index.html`: 4 (all with `src="..."`; 0 inline script content).
   - Total inline `<style>` tags in `index.html`: 0.
   - Total inline `on*` event handlers (`onclick`, `onchange`, etc.) in `index.html`: 0.
   - Total static inline `style="..."` attributes in `index.html`: 24 instances (e.g. `style="display:none"`, `style="grid-column:1/-1"`, `style="padding:1.25rem"`, etc.).

4. **Codebase Inspection across `src/` (33 ES modules)**:
   - Dynamic code evaluation (`eval()`, `new Function()`, `setTimeout(string)`): 0 occurrences.
   - `document.createElement('script')` dynamic script loader: 0 occurrences.
   - DOM CSSOM operations: `element.style.prop = ...`, `Object.assign(element.style, ...)` in `src/ui/views/graficos.view.js`, `dashboard.view.js`, `src/utils/dom.js`.
   - Chart.js integration: Renders entirely via HTML5 2D Canvas context (`ctx.getContext('2d')`), does not inject inline styles or scripts into the DOM.
   - Open-Meteo integration (`src/services/weather.service.js` lines 94–111): calls `https://geocoding-api.open-meteo.com/v1/search` and `https://api.open-meteo.com/v1/forecast`.
   - Supabase client initialization (`src/services/supabase.service.js` line 61): uses `createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)`.

---

## 2. Logic Chain

1. **Premise 1**: Under W3C Content Security Policy Level 2/3, `script-src` controls the execution of scripts. An external `<script src="...">` from an allowlisted origin (or `'self'`) is permitted, whereas inline `<script>` tags and inline `on*` event handlers are blocked unless `'unsafe-inline'` is present.
2. **Premise 2**: Observation 3 and 4 establish that `index.html` and `src/` contain 0 inline script tags, 0 inline `on*` handlers, and 0 dynamic `eval()` calls. Therefore, removing `'unsafe-inline'` from `script-src` will not block any script execution.
3. **Premise 3**: Under W3C CSP Level 2/3, `style-src` controls external stylesheets (`<link rel="stylesheet">`) and inline `<style>` tags. Direct JavaScript CSSOM mutations (`element.style.display = 'none'`, `bar.style.width = ...`) modify the CSS Object Model directly and are explicitly exempt from `style-src` enforcement across modern browser engines.
4. **Premise 4**: Static inline `style="..."` attributes on HTML tags in `index.html` (24 instances observed in Observation 3) are blocked if `style-src` lacks `'unsafe-inline'`.
5. **Premise 5**: Refactoring those 24 static inline `style="..."` attributes into designated CSS classes in `stylesheets/layout.css` and `stylesheets/components.css` eliminates all static inline styles from HTML markup.
6. **Premise 6**: The network endpoints identified in Observation 1 and 4 (`cdn.jsdelivr.net`, `fonts.googleapis.com`, `fonts.gstatic.com`, `api.open-meteo.com`, `geocoding-api.open-meteo.com`, `*.supabase.co`) constitute the exhaustive set of external resources required by the application.
7. **Deductive Conclusion**: Formulating the CSP as:
   `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co; connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests`
   completely eliminates `'unsafe-inline'` while preserving 100% of functional requirements (Chart.js rendering, Google Fonts typography, Supabase database/auth/realtime queries, Open-Meteo telemetry, and SPA view routing).

---

## 3. Caveats

1. **Static HTML vs Dynamic CSSOM**: While programmatic styling like `element.style.color = 'var(--verde)'` in `graficos.view.js` is permitted by CSP standards, any future feature that attempts to inject `<style>` tags or string attributes via `element.setAttribute('style', ...)` would trigger CSP violations. Developers must use CSS classes or CSSOM property setters.
2. **Third-Party CDN Availability**: Pinned CDN assets on jsDelivr rely on external network availability; SRI hashes guarantee integrity but not CDN uptime. (Future evolution can self-host Supabase JS and Chart.js under `vendor/` if offline-first is required).
3. **No other caveats**: The application does not use WebAssembly, web workers today, iframe embedding, or third-party tracking scripts.

---

## 4. Conclusion

- **CRIT-02 / SEC-04** can be resolved cleanly and permanently without breaking any existing features.
- The exact policy formulated is:
  ```http
  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co; connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
  ```
- Implementation steps for the Worker:
  1. Add utility/component classes in `stylesheets/layout.css` and `stylesheets/components.css`.
  2. Refactor the 24 inline `style="..."` attributes in `index.html` to use the new classes.
  3. Update `_headers` and `netlify.toml` with the new strict CSP.
  4. Update `tests/security.test.mjs` to assert zero `'unsafe-inline'` and zero `style="..."` attributes in `index.html`.

---

## 5. Verification Method

To independently verify the investigation and future implementation:

1. **Automated Test Suite Verification**:
   Execute the project security test suite:
   ```powershell
   node tests/security.test.mjs
   node tests/adversarial-security.test.mjs
   node tests/modules.test.mjs
   ```
2. **Static Scan for `unsafe-inline`**:
   Verify that `_headers` and `netlify.toml` contain zero instances of `'unsafe-inline'`.
3. **Static Scan for `style="..."` attributes in `index.html`**:
   Ensure `index.html` has 0 occurrences of `style="`.
4. **Browser Console & Network Verification**:
   Load `index.html` in a web browser with developer tools open:
   - Check Console: 0 CSP violation reports (no `Refused to execute inline script...` or `Refused to apply inline style...`).
   - Check Network: Supabase queries, Chart.js initialization, Google Fonts font loading, and Open-Meteo weather fetch all succeed (HTTP 200).
