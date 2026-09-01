# Security Baseline Survey & Threat Analysis — OLHO SPA

**Date:** 2026-08-24  
**Integrity Mode:** Development  
**Auditor:** Security Baseline Explorer (`explorer_survey_1`)  
**Scope:** `index.html`, `_headers`, `netlify.toml`, `config.js`, `config.example.js`, `scripts/`, `supabase/migrations/`, `supabase/tests/`

---

## 1. Executive Summary

A comprehensive static security survey was performed on the OLHO rural management SPA repository. The application is a single-page application (SPA) backed by Supabase (PostgreSQL 15+, Auth, RLS, RBAC). 

The backend security model (`supabase/migrations/`) has been significantly matured through Phase 2, Phase 3 hardening, and Phase 4 multi-farm migrations (17 tables with FORCE RLS, strict deny-by-default grants, fixed `search_path` on all SECURITY DEFINER functions, immutability triggers for tenant and scope isolation, soft-delete read guards, and multi-farm isolation).

However, the **frontend codebase (`index.html`) exhibits critical legacy vulnerabilities**:
1. **Pervasive DOM XSS Attack Surface:** 35 `innerHTML` usages, including 10 distinct dynamic interpolation sinks where unescaped user inputs, database records, XML parser contents, and uploaded file names are rendered directly into the DOM.
2. **CSP Weakened by `'unsafe-inline'`:** `_headers` explicitly allows `'unsafe-inline'` for both scripts and styles, negating the primary defense against XSS.
3. **83 Inline Event Handlers:** 74 static `on*` attributes in HTML markup and 9 dynamically generated inline `onclick` handlers in JavaScript template literals.
4. **Supply Chain Exposure:** External CDN scripts (Supabase JS 2.49.4 and Chart.js 4.4.4 from `cdn.jsdelivr.net`) are loaded without Subresource Integrity (`integrity` / SRI) and `crossorigin` attributes.
5. **CSV Formula Injection:** The CSV export helper `escapeCsv()` does not sanitize formula trigger characters (`=`, `+`, `-`, `@`, `\t`, `\r`), allowing spreadsheet code execution when exporting notes, animals, or documents.
6. **Insecure File Upload & Parsing:** NF-e XML and PDF uploads are validated only by extension (`.xml`, `.pdf`) without MIME verification, file size limits, or `parsererror` handling.
7. **Unresilient External Integrations:** Open-Meteo geocoding and weather API calls lack `AbortController` timeouts and `response.ok` checks, and Google Maps external links lack `rel="noopener noreferrer"`.

---

## 2. Detailed Findings Catalog

### SEC-VULN-01: Stored and DOM XSS via Unescaped `innerHTML` Interpolations
- **Severity:** HIGH / CRITICAL (CVSS 8.2)
- **Files & Locations:** `c:\OLHO\index.html` (lines 1548–1556, 1894–1901, 1910–1919, 1976–1997, 2025, 2074–2079, 2129–2147, 2190–2202, 2368–2375, 2390, 2571–2579, 2625–2631)
- **Vulnerability Details:**
  User-controlled input, database records, parsed XML content, and file names are interpolated into template literals and directly assigned to `element.innerHTML` without sanitization, escaping, or DOM API construction:
  1. **Global Search (`configurarBuscaGlobal` - L1548–1556):** `i.titulo` and `i.meta` (derived from animal tags, breeds, note descriptions, suppliers, and document names) injected unescaped into `results.innerHTML`.
  2. **Dashboard Recent Entries (`atualizarDashboard` - L1894–1901, L1910–1919):** `n.numero`, `n.categoriaNome`, and category name keys injected unescaped into `tabela-ultimos` and `grafico-categorias`.
  3. **Reports Generator (`gerarRelatorio` - L1976–1997):** `n.numero`, `n.fornecedor`, `n.categoriaNome`, `n.subitem` injected unescaped into `rel-resultado`.
  4. **Weather Display (`carregarClima` - L2025):** `document.getElementById('clima-local').innerHTML = '📍 ' + cidade + ', ' + estado_uf;` (XSS if city input has HTML payload).
  5. **Map / Location (`usarGeolocalizacao` - L2074–2079):** `mapa-area.innerHTML = ...` with lat/lng strings and external link.
  6. **Documents Registry (`renderizarDocumentos` - L2129–2147):** `doc.tipo`, `doc.numero`, and free-form notes `doc.obs` (`<div class="doc-data" style="font-style:italic">${doc.obs}</div>`) injected unescaped.
  7. **Livestock Registry (`renderizarRebanho` - L2190–2202):** `a.brinco`, `a.categoria`, `a.raca`, `a.status` injected unescaped into `tbody.innerHTML`.
  8. **NF-e XML Parsing (`lerArquivoNF` - L2368–2375):** Parsed XML nodes (`xNome` -> `dados.emitente`, `xProd` -> `dados.descricao`, `nNF` -> `dados.numero`) injected directly into `statusEl.innerHTML`.
  9. **PDF File Upload (`lerArquivoNF` - L2390):** `arquivo.name` injected directly into `statusEl.innerHTML` (`📄 PDF carregado: <strong>${arquivo.name}</strong>`).
  10. **Custom Items Registry (`atualizarItensExistentes` & `renderizarTodosItensCustom` - L2571–2579, L2625–2631):** Custom items `item.nome`, `i.unidade`, `i.obs` injected unescaped into `listaEl.innerHTML` and `el.innerHTML`.
- **Exploitation Impact:** An attacker creating an animal with a malicious tag/breed, an invoice with an XSS payload in the supplier/note field, or uploading an XML file with `<xNome><img src=x onerror=...></xNome>` executes arbitrary JavaScript in the context of the user's session. With Supabase Auth tokens held in browser memory/storage, this grants full session takeover and database manipulation.
- **Remediation Requirement:** Replace all dynamic HTML interpolation with DOM APIs (`document.createElement`, `textContent`, `appendChild`, `DocumentFragment`) or a strict safe-rendering/escaping utility.

---

### SEC-VULN-02: CSP Permissiveness & `'unsafe-inline'` Dependency
- **Severity:** HIGH (CVSS 7.5)
- **Files & Locations:** `c:\OLHO\_headers` (line 2)
- **Vulnerability Details:**
  `_headers` declares:
  ```http
  Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
  ```
  `'unsafe-inline'` in `script-src` completely disables the browser's ability to prevent inline script execution and inline event handlers, enabling any injected HTML payload to execute immediately.
- **Remediation Requirement:** 
  1. Extract all JavaScript into external modular script files (e.g. `src/` or `js/`).
  2. Remove all inline `onclick`, `onchange`, `oninput`, `onsubmit` attributes and attach listeners via `addEventListener`.
  3. Extract all `<style>` blocks and inline `style="..."` attributes into CSS stylesheets.
  4. Remove `'unsafe-inline'` from `script-src` and `style-src` in `_headers`.

---

### SEC-VULN-03: Supply Chain Risk & Missing SRI on External CDN Scripts
- **Severity:** MEDIUM (CVSS 6.5)
- **Files & Locations:** `c:\OLHO\index.html` (lines 12–13)
- **Vulnerability Details:**
  ```html
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" defer></script>
  ```
  Both critical external libraries are loaded from `cdn.jsdelivr.net` without `integrity="sha384-..."` (Subresource Integrity) and `crossorigin="anonymous"`. If the CDN is compromised or malicious files are served, arbitrary code executes directly on the origin.
- **Remediation Requirement:** Host libraries locally or add cryptographic SRI hashes (`integrity="sha384-..." crossorigin="anonymous"`).

---

### SEC-VULN-04: CSV Formula / DDE Injection
- **Severity:** MEDIUM (CVSS 6.1)
- **Files & Locations:** `c:\OLHO\index.html` (lines 2246–2252, 2264–2294)
- **Vulnerability Details:**
  The `escapeCsv()` function only escapes quotation marks, semicolons, and newlines:
  ```javascript
  function escapeCsv(valor) {
    const texto = String(valor ?? '');
    if(texto.includes('"') || texto.includes(';') || texto.includes('\n')) {
      return `"${texto.replace(/"/g,'""')}"`;
    }
    return texto;
  }
  ```
  If a record starts with `=`, `+`, `-`, `@`, `\t`, or `\r` (e.g. `=cmd|' /C calc'!A0` or `=SUM(...)`), spreadsheet software (Microsoft Excel, LibreOffice Calc) treats it as an executable formula upon opening the exported CSV file (`documentos-olho.csv`, `rebanho-olho.csv`, `notas-fiscais-olho.csv`).
- **Remediation Requirement:** Prefix any cell value starting with `=`, `+`, `-`, `@`, `\t`, `\r` with a single apostrophe `'` before escaping.

---

### SEC-VULN-05: Insecure File Upload Validation & XML DoS
- **Severity:** MEDIUM (CVSS 5.8)
- **Files & Locations:** `c:\OLHO\index.html` (lines 2318–2394)
- **Vulnerability Details:**
  1. `lerArquivoNF()` checks only file extension (`ext !== 'xml' && ext !== 'pdf'`) without checking `arquivo.type` or magic bytes.
  2. No file size ceiling is enforced before calling `FileReader.readAsText()`. Large XML documents can exhaust memory and crash browser threads.
  3. `DOMParser.parseFromString()` does not inspect the returned document for `<parsererror>` tags before extracting fields.
  4. PDF files are accepted by UI but not processed at all, creating false expectations.
- **Remediation Requirement:** Impose strict file size limits (e.g. max 5 MB for XML/PDF), validate MIME types, check for `parsererror` after XML parsing, and sanitize all parsed strings before putting them into inputs or UI.

---

### SEC-VULN-06: Unhandled Third-Party API Responses & Lack of Timeouts
- **Severity:** LOW / MEDIUM (CVSS 4.3)
- **Files & Locations:** `c:\OLHO\index.html` (lines 2010–2020)
- **Vulnerability Details:**
  Open-Meteo geocoding and forecast fetch calls are executed without `AbortController` timeouts, and responses are parsed via `.json()` without checking `if (!res.ok)`. Failed or hanging requests can cause UI lockups or unhandled rejection errors.
- **Remediation Requirement:** Add `AbortController` timeout (e.g. 5–8 seconds), check `response.ok`, validate payload structure before accessing nested properties, and handle network offline state gracefully.

---

### SEC-VULN-07: External Link Lacks `rel="noopener noreferrer"`
- **Severity:** LOW (CVSS 3.7)
- **Files & Locations:** `c:\OLHO\index.html` (line 2078)
- **Vulnerability Details:**
  `<a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" class="btn btn-primario" ...>🗺 Ver no Google Maps</a>` opens an external URL with `target="_blank"` without `rel="noopener noreferrer"`.
- **Remediation Requirement:** Add `rel="noopener noreferrer"` to all dynamic and static external links.

---

### SEC-VULN-08: Deployment Configuration & Header Delivery Redundancy
- **Severity:** LOW (CVSS 3.1)
- **Files & Locations:** `c:\OLHO\_headers`, `c:\OLHO\netlify.toml`, `c:\OLHO\robots.txt`
- **Vulnerability Details:**
  1. Security headers are specified in `_headers` but omitted from `netlify.toml` `[[headers]]` blocks (which only define `Cache-Control`).
  2. `robots.txt` contains `Disallow:` (empty), allowing web crawlers to index routes. While authentication gates access, private applications should specify `Disallow: /` and provide `X-Robots-Tag: noindex, nofollow` in headers.
- **Remediation Requirement:** Mirror essential security headers in `netlify.toml`, set `Disallow: /` in `robots.txt`, and add `X-Robots-Tag: noindex, nofollow` to headers.

---

## 3. Supabase RLS & RBAC Security Model Review

### Schema & Table Coverage (17 Tables)
| Table | RLS Enabled | FORCE RLS | Select Policy | Write Policies | Immutability / Scope Triggers |
|---|---|---|---|---|---|
| `profiles` | YES | YES | `id = auth.uid()` | `id = auth.uid()` | `reject_protected_column_changes` (id immutable) |
| `organizations` | YES | YES | `is_organization_member(id)` | `has_farm_permission(f.id, 'tenant.manage')` | `reject_protected_column_changes` (id, created_by immutable) |
| `farms` | YES | YES | `deleted_at is null and is_farm_member(id)` | `deleted_at is null and has_farm_permission(id, 'tenant.manage')` (INSERT only via RPC `create_farm_in_my_organization`) | `reject_protected_column_changes` (id, organization_id immutable) |
| `farm_members` | YES | YES | `is_farm_member(farm_id)` | `has_farm_permission(farm_id, 'tenant.manage')` | `reject_protected_column_changes`, `prevent_last_active_owner_loss` |
| `roles` | YES | YES | `using (true)` | No client writes | System catalog |
| `permissions` | YES | YES | `using (true)` | No client writes | System catalog |
| `role_permissions` | YES | YES | `using (true)` | No client writes | System catalog |
| `role_bindings` | YES | YES | `is_farm_member(farm_id)` | `has_farm_permission(farm_id, 'tenant.manage')` (granted_by=auth.uid()) | `validate_role_binding_scope`, `prevent_last_active_owner_loss` |
| `parties` | YES | YES | `deleted_at is null and has_farm_permission(farm_id, 'finance.read')` | `has_farm_permission(farm_id, 'finance.write')` | `reject_protected_column_changes`, hard DELETE revoked |
| `finance_categories` | YES | YES | `(farm_id is null and is_system and deleted_at is null) or (deleted_at is null and has_farm_permission(farm_id, 'finance.read'))` | `has_farm_permission(farm_id, 'finance.write')` | `reject_protected_column_changes`, hard DELETE revoked |
| `finance_category_items` | YES | YES | `(farm_id is null and not is_custom and deleted_at is null) or (deleted_at is null and has_farm_permission(farm_id, 'finance.read'))` | `has_farm_permission(farm_id, 'finance.write')` | `validate_category_item_scope`, `reject_protected_column_changes`, hard DELETE revoked |
| `financial_entries` | YES | YES | `deleted_at is null and has_farm_permission(farm_id, 'finance.read')` | `has_farm_permission(farm_id, 'finance.write') and created_by=auth.uid()` | `reject_protected_column_changes`, hard DELETE revoked |
| `financial_entry_items` | YES | YES | `has_farm_permission(farm_id, 'finance.read')` | `has_farm_permission(farm_id, 'finance.write')` | `validate_financial_item_scope`, `reject_protected_column_changes` |
| `animals` | YES | YES | `deleted_at is null and has_farm_permission(farm_id, 'animals.read')` | `has_farm_permission(farm_id, 'animals.write') and created_by=auth.uid()` | `reject_protected_column_changes`, hard DELETE revoked |
| `documents` | YES | YES | `deleted_at is null and has_farm_permission(farm_id, 'documents.read')` | `has_farm_permission(farm_id, 'documents.write') and created_by=auth.uid()` | `reject_protected_column_changes`, hard DELETE revoked |
| `crop_catalog` | YES | YES | `using (true)` | No client writes | System catalog |
| `farm_crops` | YES | YES | `deleted_at is null and has_farm_permission(farm_id, 'animals.read')` | `has_farm_permission(farm_id, 'tenant.manage')` | `reject_phase4_protected_changes`, hard DELETE revoked |
| `legacy_import_batches` | YES | YES | `user_id = auth.uid() and has_farm_permission(farm_id, 'tenant.manage')` | `user_id = auth.uid() and has_farm_permission(farm_id, 'tenant.manage')` | Audit ledger |

### Security Definer Functions & Search Paths
- `public.is_farm_member(target_farm_id uuid)`: `set search_path = pg_catalog, public` — STABLE DEFINER. Revoked from public, granted to `authenticated`. Excludes soft-deleted farms.
- `public.is_organization_member(target_organization_id uuid)`: `set search_path = pg_catalog, public` — STABLE DEFINER. Revoked from public, granted to `authenticated`. Excludes soft-deleted farms.
- `public.has_farm_permission(target_farm_id uuid, permission_code text)`: `set search_path = pg_catalog, public` — STABLE DEFINER. Revoked from public, granted to `authenticated`. Excludes soft-deleted farms.
- `public.create_farm_in_my_organization(target_organization_id uuid, farm_name text)`: `set search_path = pg_catalog, public` — PLPGSQL DEFINER. Revoked from public/anon, granted to `authenticated`. Requires `tenant.manage`.
- `public.ensure_my_tenant()`: `set search_path = pg_catalog, public, auth` — PLPGSQL DEFINER. Revoked from public/anon, granted to `authenticated`. Uses `pg_advisory_xact_lock(hashtext(caller_id::text))` to prevent race conditions during account onboarding.
- `public.handle_new_user()`: `set search_path = pg_catalog, public, auth` — PLPGSQL DEFINER. Revoked from public/anon/authenticated. Internal auth hook.
- `public.prevent_last_active_owner_loss()`: `set search_path = pg_catalog, public` — PLPGSQL DEFINER. Trigger function, revoked from public/anon/authenticated.

---

## 4. Remediation Action Plan Matrix

| Priority | Finding ID | Area | Action Required | Responsible Subagent |
|---|---|---|---|---|
| P0 | SEC-VULN-01 | DOM / UI | Replace all 35 `innerHTML` usages with DOM creation / safe renderers | `agent/security` + `agent/architecture` |
| P0 | SEC-VULN-02 | CSP / Headers | Extract JS to files, eliminate 83 inline event handlers, remove `'unsafe-inline'` | `agent/security` + `agent/architecture` |
| P1 | SEC-VULN-03 | Supply Chain | Add SRI (`integrity`, `crossorigin`) to CDN scripts or vendor locally | `agent/security` |
| P1 | SEC-VULN-04 | CSV Export | Neutralize formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`) in `escapeCsv()` | `agent/security` |
| P1 | SEC-VULN-05 | File Upload | Add file size check, MIME verification, and `parsererror` detection in `lerArquivoNF` | `agent/security` |
| P2 | SEC-VULN-06 | Integrations | Add `AbortController` timeout and `response.ok` check to Open-Meteo fetches | `agent/architecture` |
| P2 | SEC-VULN-07 | Links | Add `rel="noopener noreferrer"` to external links | `agent/security` |
| P2 | SEC-VULN-08 | Headers / SEO | Synchronize security headers into `netlify.toml` and configure `robots.txt` | `agent/security` |
