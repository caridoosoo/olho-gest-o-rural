# DISPATCH — Phase 1: Critical Security Remediation Worker

## Context
OLHO Remediation — Phase 1: Critical Security Remediation.
Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\.agents\explorer_survey_1\analysis.md`, and `c:\OLHO\.agents\explorer_survey_1\handoff.md`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Objective
Remediate all critical and high security vulnerabilities identified in Phase 0:
1. **Safe DOM Utilities & XSS Elimination**:
   - Create `src/utils/dom.js` providing safe element creation helpers (`createElement`, `safeText`, `createFragment`, `clearAndAppend`, and HTML escape utilities).
   - Refactor `index.html`'s dynamic DOM rendering sinks (lines with `.innerHTML = ...` interpolating user data, search results, invoice items, livestock, documents, custom items, and parsed XML) to use safe DOM APIs and `textContent`.
2. **Formula-Safe CSV Export**:
   - Create `src/utils/export.js` and update `escapeCsv()` to neutralize CSV formula injection characters (`=`, `+`, `-`, `@`, `\t`, `\r`) by prefixing with a single quote `'`.
3. **Upload File Validation**:
   - Create `src/utils/validators.js` and harden `lerArquivoNF()` in `index.html`: enforce 10MB file size limit, validate `.xml`/`.pdf` extensions and MIME types, and safely check XML parsing for `<parsererror>`.
4. **Supply Chain Defense (SRI)**:
   - Add Subresource Integrity (SRI) `integrity` hashes and `crossorigin="anonymous"` to CDN `<script>` tags in `index.html` (Supabase JS, Chart.js).
5. **Third-Party API Hardening**:
   - Ensure external links have `rel="noopener noreferrer"`.
   - Add timeout/error safety to external fetch calls.
6. **Documentation & Tests**:
   - Create `tests/security.test.mjs` verifying DOM sanitization, CSV formula escaping, upload validation, and CSP headers.
   - Run verification tests with `node tests/security.test.mjs` and existing validation scripts (`node scripts/validate-phase2.mjs`, `node scripts/validate-phase3.mjs`).
   - Write comprehensive implementation report to `c:\OLHO\.agents\worker_security_phase1\changes.md` and `c:\OLHO\.agents\worker_security_phase1\handoff.md`.

## Output Requirements
- Provide verification commands and test execution output in `handoff.md`.
- Report completion back to orchestrator.
