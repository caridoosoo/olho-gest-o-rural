## 2026-08-25T17:50:49Z

You are the Senior Systems, DevOps, and Observability Worker for OLHO Generation 2.

Working Directory: c:\OLHO\.agents\worker_phase3
Repository Root: c:\OLHO
Authoritative Request: c:\OLHO\.agents\ORIGINAL_REQUEST.md
Project Index: c:\OLHO\PROJECT.md
State Matrix: c:\OLHO\docs\GENERATION_2_STATE.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

PROTECTED SURFACE — DO NOT MODIFY:
- supabase/migrations/*.sql
- supabase/tests/*.sql
- config.js / config.example.js
- src/utils/dom.js, src/utils/validators.js, src/utils/export.js

YOUR MISSION — PHASE 3: Validation (Combined: QA Browser + DevOps + Observability)

1. Observability & Telemetry (MED-05, MED-06):
   - Create `src/core/telemetry.js`:
     * Centralized structured logging with levels (DEBUG, INFO, WARN, ERROR, CRITICAL).
     * Telemetry error buffer (ring buffer of last 50 events) with export capability for diagnostics.
     * Global error trap: `initTelemetry()` registers `window.addEventListener('error')` and `window.addEventListener('unhandledrejection')` to eliminate silent errors (MED-06).
     * Automatic UI user notification (via `mostrarToast` or error banner) when an unexpected error occurs, avoiding crashes.
     * Performance tracking: measure DOM render times and view transition timings (MED-05).
   - Integrate Telemetry into `src/app.js` and `src/core/router.js`:
     * Initialize telemetry at bootstrap.
     * Add View Error Boundary in `src/core/router.js` so that if any view's render function throws, the router catches it, logs via telemetry, and displays a clean error boundary UI card with a "Tentar Novamente" (Retry) action.
   - Document observability in `docs/OBSERVABILITY.md`.

2. DevOps & Deployment Validation (Phase 3.2):
   - Audit and ensure 100% parity and validity across `_headers` and `netlify.toml`.
   - Verify CSP contains ZERO `unsafe-inline`, has strict origin allowances, valid headers (HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, X-Robots-Tag).
   - Create `scripts/validate-phase3-devops.mjs` that statically validates all security headers, Netlify TOML configurations, MIME types, cache-control directives, and ES module import integrity.
   - Document deployment architecture in `docs/DEPLOYMENT_ARCHITECTURE.md`.

3. QA Browser & Full Functional Test Suite (Phase 3.1 & Phase 3):
   - Create `tests/phase3-validation.test.mjs`:
     * Full automated testing covering all Phase 3 requirements:
       a) Auth flows (login, register, logout, session restoration, recovery tab).
       b) Farm switching (tenant isolation, state partition reset, active token concurrency).
       c) Dashboard metrics calculation, Chart.js canvas lifecycle and destroy safeguards.
       d) Form validations (pt-BR numbers, Modulo 11 CPF/CNPJ, Brazilian geo coordinates).
       e) Modal ARIA focus trapping, keyboard navigation (Escape key), and backdrop dismiss.
       f) Search debounce (200ms) and table filtering.
       g) Document uploads (magic byte signature verification for PDF, PNG, JPEG, size limits).
       h) Livestock, Weather, Reports, and NF views stability.
       i) Telemetry event logging, unhandled error catching, and view error boundary recovery.
       j) DevOps configuration validation.
   - Run the tests using `node tests/phase3-validation.test.mjs` and also run all other existing test suites (`node tests/modules.test.mjs`, `node tests/security.test.mjs`, `node tests/adversarial-security.test.mjs`, `node tests/adversarial-core-stress.test.mjs`, `node tests/empirical-challenger-phase2-foundations.test.mjs`, `node tests/empirical-challenger-phase2b.test.mjs`).
   - Ensure 100% test pass rate with zero errors.

DELIVERABLES:
- Implement `src/core/telemetry.js` and integrate into `src/app.js` and `src/core/router.js`.
- Create `docs/OBSERVABILITY.md` and `docs/DEPLOYMENT_ARCHITECTURE.md`.
- Create `scripts/validate-phase3-devops.mjs` and `tests/phase3-validation.test.mjs`.
- Execute all tests and record pass/fail results.
- Write `c:\OLHO\.agents\worker_phase3\handoff.md` and report back to parent.
