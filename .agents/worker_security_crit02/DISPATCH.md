## 2026-08-24T23:41:12Z
You are the Worker Agent responsible for implementing the CRIT-02 Strict Content Security Policy (CSP) remediation for the OLHO rural management SPA project.

Working directory: c:\OLHO\.agents\worker_security_crit02/ (write your changes.md and handoff.md there).

Authoritative Inputs:
- c:\OLHO\ORIGINAL_REQUEST.md (Read this carefully first!)
- c:\OLHO\docs\GENERATION_2_STATE.md
- c:\OLHO\.agents\explorer_gen2_csp_security\handoff.md (Contains complete investigation details and catalog of 24 inline style instances)
- c:\OLHO\.agents\explorer_gen2_csp_security\analysis.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Exclusive Write Ownership:
- c:\OLHO\stylesheets\layout.css
- c:\OLHO\stylesheets\components.css
- c:\OLHO\index.html
- c:\OLHO\_headers
- c:\OLHO\netlify.toml
- c:\OLHO\tests\security.test.mjs

Tasks:
1. Review the catalog of 24 static inline style="..." instances in index.html documented in c:\OLHO\.agents\explorer_gen2_csp_security\analysis.md.
2. Define clean, semantic CSS utility/component classes in stylesheets/layout.css or stylesheets/components.css (e.g. .hidden, .col-span-full, .p-md, .text-center, .card-detalhe-empty, etc.).
3. Update index.html: replace all 24 inline style="..." attributes with the appropriate CSS classes. Verify that index.html contains ZERO style="..." attributes.
4. Update _headers with the strict CSP (eliminating 'unsafe-inline'):
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co; connect-src 'self' https://zncniqqaneltlerbgxxj.supabase.co wss://zncniqqaneltlerbgxxj.supabase.co https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://geocoding-api.open-meteo.com; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
5. Update netlify.toml: add the Content-Security-Policy header matching _headers to the /* and /index.html header rules.
6. Update tests/security.test.mjs to assert that:
   - _headers and netlify.toml have 0 occurrences of 'unsafe-inline'.
   - index.html has 0 occurrences of style=" attributes.
   - All SRI hashes, CSP directives, and security constraints pass.
7. Execute all test suites:
   node tests/security.test.mjs
   node tests/adversarial-security.test.mjs
   node tests/modules.test.mjs
   node tests/empirical-challenger-phase2b.test.mjs
   node tests/adversarial-core-stress.test.mjs
8. Write c:\OLHO\.agents\worker_security_crit02\changes.md and handoff.md declaring status as IMPLEMENTED.
9. Send a completion message back to the orchestrator with test results.
