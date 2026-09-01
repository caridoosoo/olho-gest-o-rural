# Handoff Report — Security Baseline Survey (Explorer Survey 1)

**Agent:** Security Baseline Explorer (`explorer_survey_1`)  
**Parent Conversation ID:** `d5b0d002-f5ba-4ab0-b81d-d707afe0ab3d`  
**Date:** 2026-08-24T18:54:00Z  
**Type:** Hard Handoff (Phase 0 Discovery Complete)

---

## 1. Observation

Direct observations and evidence from code inspections:

1. **Content-Security-Policy with `unsafe-inline`:**
   - File: `c:\OLHO\_headers`
   - Line 2:
     ```http
     Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://api.open-meteo.com https://geocoding-api.open-meteo.com https://zncniqqaneltlerbgxxj.supabase.co; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
     ```

2. **Inline Scripts and Inline Event Handlers:**
   - File: `c:\OLHO\index.html`
   - A single monolithic script block of 1354 lines exists at line 1336: `<script>` through line 2687: `</script>`.
   - 74 static HTML inline event handlers were located between lines 696 and 1328, including:
     - Line 700: `<form id="form-login" onsubmit="fazerLogin(event)">`
     - Line 708: `<form id="form-cadastro" style="display:none" onsubmit="fazerCadastro(event)">`
     - Line 743: `<select class="farm-selector" id="farm-selector" onchange="trocarFazenda(this.value)"></select>`
     - Line 748: `<div class="nav-item ativo" data-tela="dashboard" onclick="navegarPara('dashboard')">`
     - Line 864: `<input type="file" id="nf-file-input" accept=".xml,.pdf" style="display:none" onchange="lerArquivoNF(event)">`
     - Line 956: `<button class="btn btn-primario" onclick="salvarNF()">💾 Salvar Nota Fiscal</button>`
   - 9 dynamic inline handlers generated inside template literals:
     - Line 1549: `<div class="search-item" onclick="abrirResultadoBusca('${i.tipo}', ${i.id})">`
     - Line 1933: `<div class="categ-header" onclick="toggleCategoria('cat-${cat.id}')">`
     - Line 2143: `<button class="btn btn-secundario btn-sm" onclick="editarDoc(${idx})">✏️ Editar</button>`
     - Line 2144: `<button class="btn btn-perigo btn-sm" onclick="excluirDoc(${idx})">🗑</button>`
     - Line 2200: `<td><button class="btn btn-perigo btn-sm" onclick="excluirAnimal(${idx})">🗑</button></td>`
     - Line 2372: `<button class="btn btn-primario btn-sm" onclick="salvarNF()">💾 Confirmar e salvar</button>`
     - Line 2373: `<button class="btn btn-secundario btn-sm" onclick="document.getElementById('nf-xml-status').className='nf-resultado'">✏️ Revisar antes</button>`
     - Line 2577: `${item.custom?`<button class="btn btn-perigo btn-sm" onclick="excluirItemCustom('${catId}',${item.idx})">🗑</button>`:''}`
     - Line 2629: `<td><button class="btn btn-perigo btn-sm" onclick="excluirItemCustom('${i.catId}',${i.idx})">🗑</button></td>`

3. **DOM XSS Interpolar Sinks via `innerHTML` (35 occurrences total, 10 dynamic data interpolation sinks):**
   - File: `c:\OLHO\index.html`
   - Global Search (lines 1548–1556):
     ```javascript
     results.innerHTML = itens.map(i=>`
       <div class="search-item" onclick="abrirResultadoBusca('${i.tipo}', ${i.id})">
         <div>
           <div class="search-item-title">${i.titulo}</div>
           <div class="search-item-meta">${i.meta}</div>
         </div>
     `).join('');
     ```
   - Dashboard Recent Table (lines 1894–1901):
     ```javascript
     tbody.innerHTML = estado.notas.slice(0,5).map(n=>`
       <tr>
         <td>${n.data?new Date(n.data+'T00:00:00').toLocaleDateString('pt-BR'):'-'}</td>
         <td><strong>NF ${n.numero}</strong></td>
         <td><span class="badge ${n.tipo==='receita'?'badge-azul':'badge-verde'}">${n.categoriaNome}</span></td>
         <td style="font-weight:600;color:${n.tipo==='receita'?'var(--info)':'var(--verde)'}">${n.tipo==='receita'?'+':''}${formatarMoeda(n.valor)}</td>
       </tr>
     `).join('');
     ```
   - Reports View (lines 1976–1997):
     ```javascript
     el.innerHTML = `...
       <tbody>${notasFiltradas.map(n=>`
         <tr><td>${n.data?new Date(n.data+'T00:00:00').toLocaleDateString('pt-BR'):'-'}</td>
         <td>NF ${n.numero}</td><td>${n.fornecedor||'-'}</td>
         <td><span class="badge badge-verde">${n.categoriaNome}</span></td>
         <td>${n.subitem||'-'}</td>
         <td style="font-weight:600;color:var(--verde)">${formatarMoeda(n.valor)}</td></tr>
       `).join('')}</tbody></table>
     </div>`;
     ```
   - Documents View (lines 2129–2147):
     ```javascript
     el.innerHTML = docs.map((doc)=>{
       ...
       return `
         <div class="doc-card">
           <div class="doc-icon">${icone}</div>
           <div class="doc-nome">${doc.tipo.split('—')[0].trim()}</div>
           <div class="doc-status"><span class="badge ${statusCor}" ...>${statusBadge}</span></div>
           ${doc.numero&&doc.numero!='--'?`<div class="doc-data">Nº ${doc.numero}</div>`:''}
           ${doc.vencimento?`<div class="doc-data">Vence: ${new Date(doc.vencimento+'T00:00:00').toLocaleDateString('pt-BR')}</div>`:''}
           ${doc.obs?`<div class="doc-data" style="font-style:italic">${doc.obs}</div>`:''}
           <div class="doc-acoes">
             <button class="btn btn-secundario btn-sm" onclick="editarDoc(${idx})">✏️ Editar</button>
             <button class="btn btn-perigo btn-sm" onclick="excluirDoc(${idx})">🗑</button>
           </div>
         </div>`;
     }).join('');
     ```
   - Livestock View (lines 2190–2202):
     ```javascript
     tbody.innerHTML = animais.map((a)=>{
       const idx = estado.animais.indexOf(a);
       return `
       <tr>
         <td><strong>${a.brinco}</strong></td>
         <td>${a.categoria}</td>
         <td>${a.raca||'-'}</td>
         <td>${a.peso||'-'} kg</td>
         <td>${a.nascimento?new Date(a.nascimento+'T00:00:00').toLocaleDateString('pt-BR'):'-'}</td>
         <td><span class="badge ${a.status==='Ativo'?'badge-verde':a.status==='Vendido'?'badge-azul':'badge-terra'}">${a.status}</span></td>
         <td><button class="btn btn-perigo btn-sm" onclick="excluirAnimal(${idx})">🗑</button></td>
       </tr>`;
     }).join('');
     ```
   - XML / PDF Upload Handling (lines 2368–2375, line 2390):
     ```javascript
     statusEl.innerHTML = `
       <div class="nf-cat">✅ NF-e processada: NF <strong>${dados.numero}</strong> — ${dados.emitente}</div>
       <div class="nf-item">${dados.descricao ? 'Produtos: ' + dados.descricao + ' · ' : ''}Valor: <strong>${dados.valorTotal.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</strong></div>
       ...`;
     ```
     and
     ```javascript
     statusEl.innerHTML = `<div class="nf-cat">📄 PDF carregado: <strong>${arquivo.name}</strong></div><div class="nf-item">Preencha os dados do formulário abaixo e clique em "Salvar Nota Fiscal"</div>`;
     ```
   - Custom Items View (lines 2571–2579, lines 2625–2631):
     `item.nome`, `i.unidade`, and `i.obs` interpolated directly into HTML.

4. **Missing SRI on External CDN Script Tags:**
   - File: `c:\OLHO\index.html`
   - Lines 12–13:
     ```html
     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js" defer></script>
     <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js" defer></script>
     ```
     No `integrity` or `crossorigin` attributes are present.

5. **CSV Formula Injection Vulnerability in `escapeCsv()`:**
   - File: `c:\OLHO\index.html`
   - Lines 2246–2252:
     ```javascript
     function escapeCsv(valor) {
       const texto = String(valor ?? '');
       if(texto.includes('"') || texto.includes(';') || texto.includes('\n')) {
         return `"${texto.replace(/"/g,'""')}"`;
       }
       return texto;
     }
     ```
     Values starting with `=,+,-,@,\t,\r` are not prefixed with an apostrophe.

6. **File Upload Insecurity in `lerArquivoNF()`:**
   - File: `c:\OLHO\index.html`
   - Lines 2342–2347: Extension check only (`ext !== 'xml' && ext !== 'pdf'`). No MIME check, no size limit, no check for `<parsererror>` in `DOMParser.parseFromString()`.

7. **Third-Party API Integrations & External Links:**
   - File: `c:\OLHO\index.html`
   - Lines 2011 & 2016: Open-Meteo `fetch` calls lack `AbortController` timeout and `if (!res.ok)` validation.
   - Line 2078: `<a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" class="btn btn-primario" ...>🗺 Ver no Google Maps</a>` lacks `rel="noopener noreferrer"`.

8. **Database Migrations & RLS Hardening:**
   - Directory: `c:\OLHO\supabase\migrations\`
   - 6 SQL migrations present: `202603210001_foundation.sql`, `202603210002_domain.sql`, `202603210003_security.sql`, `202603210004_seed_categories.sql`, `202603210005_phase3_rls_hardening.sql`, `202603210006_phase4_multi_farm.sql`.
   - All 17 public tables have `FORCE ROW LEVEL SECURITY`.
   - All SECURITY DEFINER functions declare explicit `search_path = pg_catalog, public` (and `auth` where needed).
   - Immutable column triggers (`reject_protected_column_changes` and `reject_phase4_protected_changes`) guard PK, tenant FKs, and creator IDs.
   - Owner protection trigger `prevent_last_active_owner_loss` prevents deleting or suspending the last active owner.

---

## 2. Logic Chain

1. **Vulnerability from Dynamic `innerHTML` Interpolation (Observation 3):**
   - User-supplied inputs (such as document notes `doc.obs`, animal tag/breed, invoice number, supplier name, custom items) and parsed XML contents (`dados.emitente`, `dados.descricao`) are inserted directly into `.innerHTML`.
   - Therefore, any script or HTML payload stored in the database or embedded in an imported XML/PDF filename will execute in the browser.
2. **Amplification by CSP `'unsafe-inline'` (Observation 1 & 2):**
   - The CSP in `_headers` specifies `'unsafe-inline'` in `script-src`.
   - Because `'unsafe-inline'` is permitted, the browser executes injected inline script tags and inline event handlers without restriction.
   - The 83 inline event handlers in the codebase currently prevent simply removing `'unsafe-inline'` from CSP without first refactoring all event handling to `addEventListener`.
3. **Account Takeover / Data Exfiltration Impact:**
   - Under Supabase Auth, the user's JWT access and refresh tokens are stored in the browser.
   - When an XSS payload executes, the attacker has access to `supabaseClient` and storage tokens, allowing them to invoke all authenticated Supabase APIs and read/modify all domain records for the authorized farm.
4. **Spreadsheet Compromise via CSV Export (Observation 5):**
   - When users export invoices, documents, or livestock to CSV (`exportarNotasCSV`, `exportarDocumentosCSV`, `exportarRebanhoCSV`), the exported file uses `escapeCsv()`.
   - Because `escapeCsv()` does not sanitize leading `=,+,-,@` characters, a malicious record will execute as a formula / DDE command when opened in spreadsheet software like Microsoft Excel.
5. **Supply Chain Compromise Risk (Observation 4):**
   - The application loads core dependencies (`@supabase/supabase-js` and `Chart.js`) from `cdn.jsdelivr.net` without Subresource Integrity hashes (`integrity="sha384-..."`).
   - Any tampering or compromise of the CDN host could lead to remote script injection into every client session.

---

## 3. Caveats

- **No Remote Network / Live Pentest:** This survey was conducted strictly via static code analysis. No live network calls, active penetration testing, or browser execution were performed against remote endpoints.
- **Supabase CLI Integration Tests Execution:** The static validity of the 6 migrations and pgTAP tests (`phase3_rls.sql`, `phase4_multi_farm.sql`) was verified, but live pgTAP execution on PostgreSQL requires Supabase CLI / Docker runner.
- **Supply Chain Asset Hosting:** The project may choose between adding SRI hashes with `crossorigin="anonymous"` or vendoring `supabase-js` and `chart.js` locally. Both methods resolve SEC-VULN-03.

---

## 4. Conclusion

The OLHO repository has a robust, well-hardened backend database schema with comprehensive RLS and RBAC policies. However, the frontend architecture in `index.html` requires immediate, high-priority security remediation across three primary pillars:

1. **Elimination of DOM XSS:** Refactor all 35 `innerHTML` assignments across all UI modules to use safe DOM construction (`document.createElement`, `textContent`, `appendChild`, `DocumentFragment`) or a strict escaping utility.
2. **CSP Hardening & Inline Handler Removal:** Refactor all 83 inline event handlers to modular event listeners (`addEventListener`), modularize the monolithic script, and remove `'unsafe-inline'` from `script-src` and `style-src` in `_headers`.
3. **Input / Output Sanitization & Supply Chain Defense:** Neutralize CSV formula characters in `escapeCsv()`, add SRI hashes to CDN scripts, enforce file size / MIME validation in file uploads, and add request timeouts to third-party APIs.

---

## 5. Verification Method

To independently verify these findings:

1. **Verify CSP and Headers:**
   - Inspect `c:\OLHO\_headers` (line 2) for `'unsafe-inline'`.
2. **Verify Inline Event Handlers:**
   - Run: `node -e "const content = require('fs').readFileSync('index.html', 'utf8'); console.log([...content.matchAll(/\s(on[a-z]+)\s*=/gi)].length);"`
   - Confirms ~83 inline handler occurrences across HTML markup and template strings.
3. **Verify `innerHTML` Assignments:**
   - Run: `node -e "const content = require('fs').readFileSync('index.html', 'utf8'); console.log((content.match(/innerHTML\s*=/g) || []).length);"`
   - Confirms 35 `innerHTML` assignments in `index.html`.
4. **Verify Database RLS & Tests:**
   - Run: `node scripts/validate-phase2.mjs`
   - Run: `node scripts/validate-phase3.mjs`
   - Both validation scripts pass with 17 FORCE-RLS tables, fixed `search_path`, and 59+ assertions cataloged.
