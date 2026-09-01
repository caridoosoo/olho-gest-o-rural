# OLHO Deployment & Edge Security Architecture

**System Version**: 2.1.0  
**Lead Role**: Senior Systems, DevOps, and Observability Worker  
**Target Platform**: Netlify Edge & Modern Browser Standard (ES Modules)  
**Security Quality Bar**: Enterprise Grade / Zero `unsafe-inline` / 100% Header Parity  

---

## 1. Executive Deployment Overview

OLHO is architected as an ultra-fast, zero-build Single-Page Application (SPA) delivered via **Netlify Edge CDN** and backed by **Supabase PostgreSQL 15+**.

Because OLHO is a specialized management system for rural properties, financial accounting, herd logistics, and fiscal documents, it demands strict edge security hardening, defense-in-depth header policies, private search-engine indexing prevention, and aggressive immutable static asset caching.

```
                                  INTERNET CLIENT
                                         │
                                         │ HTTPS (TLS 1.3)
                                         ▼
                      ┌──────────────────────────────────────┐
                      │          NETLIFY EDGE ROUTER         │
                      │                                      │
                      │  - Dual-Layer Header Enforcement     │
                      │    (_headers + netlify.toml)         │
                      │  - SPA 200 Rewrites (/* -> index)    │
                      │  - Edge Cache Management             │
                      └──────────────────┬───────────────────┘
                                         │
                   ┌─────────────────────┴─────────────────────┐
                   ▼                                           ▼
       ┌───────────────────────┐                   ┌───────────────────────┐
       │   HTML App Shell      │                   │ Static Asset Bundles  │
       │   (/index.html)       │                   │ (/src/*, /stylesheets)│
       │                       │                   │                       │
       │ Cache: must-revalidate│                   │ Cache: 1-Year Max Age │
       │ Strict Zero-Inline CSP│                   │ Immutable Byte Caches │
       └───────────┬───────────┘                   └───────────────────────┘
                   │
                   ▼ (Authentic Subresource Integrity)
       ┌──────────────────────────────────────────────────────────┐
       │ CDN Dependencies: jsDelivr (Supabase JS, Chart.js)       │
       │ API Endpoints: Supabase REST/WSS, Open-Meteo Weather    │
       └──────────────────────────────────────────────────────────┘
```

---

## 2. Dual-Layer Edge Configuration & Parity

Netlify supports two distinct header definition mechanisms:
1. `_headers` file placed at the root of the published static folder.
2. `netlify.toml` declarative infrastructure configuration.

To prevent configuration drift, silent fallback errors, or regional deployment inconsistencies, OLHO enforces **100% Directive and Value Parity** across both files.

### 2.1 Complete Header Matrix

| Header Name | Configured Value | Security & Performance Rationale |
|---|---|---|
| `Content-Security-Policy` | Strict directive set (see §3) | Complete elimination of XSS, unauthorized script execution, and data exfiltration. |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains; preload` | Enforces HTTPS for 1 year, prevents SSL stripping and downgrade attacks. |
| `X-Frame-Options` | `DENY` | Prevents clickjacking by prohibiting rendering inside `<iframe>` tags. |
| `X-Content-Type-Options` | `nosniff` | Disables browser MIME-type sniffing, preventing executable upload exploits. |
| `X-Robots-Tag` | `noindex, nofollow` | Instructs all search spiders not to index private farm data or application endpoints. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Strips path information when navigating to external origins, preserving URL privacy. |
| `Permissions-Policy` | `geolocation=(self), camera=(), microphone=(), payment=(), usb=()` | Whitelists geolocation only to the app origin for property mapping; disables unused hardware APIs. |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates browsing context from external popups, mitigating Spectre-class side-channel attacks. |
| `Cross-Origin-Resource-Policy` | `same-origin` | Blocks external websites from reading sensitive application scripts or stylesheets. |
| `X-Permitted-Cross-Domain-Policies` | `none` | Prevents Adobe Flash or PDF viewers from executing cross-domain requests. |

---

## 3. Content Security Policy (CSP) Deep Dive

OLHO strictly enforces a zero-trust Content Security Policy with **zero occurrences of `'unsafe-inline'` and zero `'unsafe-eval'`**.

### 3.1 CSP Directive Specification

```
Content-Security-Policy:
  default-src 'self';
  base-uri 'self';
  object-src 'none';
  frame-ancestors 'none';
  form-action 'self';
  script-src 'self' https://cdn.jsdelivr.net;
  style-src 'self' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co;
  connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com;
  manifest-src 'self';
  worker-src 'self';
  upgrade-insecure-requests
```

### 3.2 Strict Origin Rationale

1. **`default-src 'self'` / `base-uri 'self'`**: All unspecified resources and base tag mutations are restricted to the origin.
2. **`object-src 'none'` / `frame-ancestors 'none'`**: Completely blocks legacy Flash/Java plugins and prevents UI framing.
3. **`script-src 'self' https://cdn.jsdelivr.net`**:
   - Only local ES modules (`src/**/*.js`) and verified CDN bundles are allowed.
   - All CDN scripts in `index.html` include cryptographically verified **Subresource Integrity (SRI)** hashes and `crossorigin="anonymous"`.
4. **`connect-src`**:
   - Authorized Supabase REST APIs (`https://zncniqqaneltlerbgxxj.supabase.co`, `https://*.supabase.co`).
   - Authorized Supabase Realtime WebSocket connections (`wss://zncniqqaneltlerbgxxj.supabase.co`, `wss://*.supabase.co`).
   - Open-Meteo Weather and Geocoding APIs (`https://api.open-meteo.com`, `https://geocoding-api.open-meteo.com`).
5. **`img-src 'self' data: blob: https://*.supabase.co`**:
   - Enables local UI icons, in-memory generated charts (`blob:`/`data:`), and Supabase Storage uploaded invoices/documents.
6. **`upgrade-insecure-requests`**: Automatically translates any mixed HTTP resource requests to HTTPS at the network boundary.

---

## 4. Subresource Integrity (SRI) Defense

All third-party CDN libraries imported in `index.html` are locked with SHA-384 cryptographic integrity hashes:

```html
<!-- Supabase JS v2.49.4 -->
<script 
  src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js" 
  integrity="sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil" 
  crossorigin="anonymous">
</script>

<!-- Chart.js v4.4.4 -->
<script 
  src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" 
  integrity="sha384-NrKB+u6Ts6AtkIhwPixiKTzgSKNblyhlk0Sohlgar9UHUBzai/sgnNNWWd291xqt" 
  crossorigin="anonymous">
</script>
```

---

## 5. Edge Caching & Cache-Control Strategy

A high-performance SPA requires differentiated caching rules for application entry points versus static dependencies:

```
┌───────────────────────────────┬────────────────────────────────────────────────────────┐
│ Resource Path                 │ Cache-Control Directive                                │
├───────────────────────────────┼────────────────────────────────────────────────────────┤
│ `/index.html`                 │ `public, max-age=0, must-revalidate`                   │
│ `/stylesheets/*`              │ `public, max-age=31536000, immutable`                  │
│ `/src/*`                      │ `public, max-age=31536000, immutable`                  │
│ `/*.webmanifest`              │ `public, max-age=86400`                                │
└───────────────────────────────┴────────────────────────────────────────────────────────┘
```

### 5.1 Revalidation Rationale for `index.html`
* Setting `max-age=0, must-revalidate` guarantees that users always receive the latest release instantly upon deploying a new version without stale cache lockouts.

### 5.2 Immutable Caching for ES Modules & CSS
* Assets under `/src/*` and `/stylesheets/*` are served with `max-age=31536000, immutable`, maximizing edge CDN cache hit ratios and minimizing mobile bandwidth consumption in remote rural regions.

---

## 6. Single-Page Application (SPA) Client-Side Routing

Netlify Edge handles all deep link routing via declarative 200 HTTP rewrites defined in `netlify.toml`:

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

When a user bookmarks or navigates directly to `https://olho.app/rebanho` or `https://olho.app/#relatorios`, the edge router serves `/index.html` with a `200 OK` status, allowing the internal router (`src/core/router.js`) to parse the target view and mount the appropriate component.

---

## 7. Pre-Deployment Automated Validation Pipeline

Before any deployment or release candidate is published, the static DevOps validator script must execute cleanly:

```bash
node scripts/validate-phase3-devops.mjs
```

### 7.1 Automated Validation Checks
1. **CSP Parity**: Byte-for-byte directive parity between `_headers` and `netlify.toml`.
2. **Zero `unsafe-inline`**: Confirms zero instances of `'unsafe-inline'` across all deployment configurations.
3. **Security Headers**: Verifies existence and strict values of all 9 defense-in-depth headers.
4. **Cache Policies**: Asserts `must-revalidate` for HTML and `max-age=31536000, immutable` for static modules.
5. **ES Module Tree Integrity**: Verifies that every relative `import` path across all 30+ files in `src/` resolves to an authentic existing file on disk.
