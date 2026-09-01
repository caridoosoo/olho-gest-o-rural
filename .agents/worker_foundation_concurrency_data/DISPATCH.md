## 2026-08-24T23:53:36Z

Tasks to implement:
1. Concurrency & Race Condition Guarding (HIGH-04):
   - In src/services/finance.service.js, src/services/herd.service.js, and src/services/documents.service.js, ensure all asynchronous loaders (e.g. loadFinancialLedger, loadHerd, loadDocuments) guard state mutations by checking that the queried farmId still equals the active farmId (getState().tenant.activeFarmId) before calling setState().
2. Search & Filter Debouncing (HIGH-04):
   - In src/ui/components/search.js, introduce a robust debounce (e.g. 200ms) on registerInput('global-search', ...) so rapid typing does not trigger synchronous array scans and DOM re-renders on every keystroke.
3. Brazilian Numeric Parsing Bug (HIGH-05):
   - In src/utils/parsers.js, fix parseNumeroBR so that thousand-dot numbers without a decimal comma like "1.250" correctly return 1250 instead of 1.25 (distinguish between Brazilian decimal comma numbers vs integer dot-separated numbers).
4. Eliminate Native parseFloat in View Handlers (HIGH-05):
   - In src/ui/views/lancar-nf.view.js (line 156 and any similar occurrences), replace native parseFloat with parseNumeroBR so Brazilian currency entries like "1.500,50" are accurately calculated.
5. Modulo 11 CPF & CNPJ Check-Digit Algorithms (HIGH-05 / Data Quality):
   - In src/utils/validators.js, implement authentic Brazilian CPF and CNPJ check-digit verification algorithms (validarCPF, validarCNPJ) using the official Modulo 11 algorithm, rejecting known invalid sequences (e.g., all identical digits).
6. Brazilian Coordinate Bounding Box Validation:
   - In src/utils/validators.js and src/ui/views/localizacao.view.js, validate latitude between [-33.75, +5.27] and longitude between [-73.98, -34.79].
7. Expand and execute test suites:
   - Update tests/modules.test.mjs, tests/adversarial-core-stress.test.mjs, and tests/empirical-challenger-phase2b.test.mjs to assert the new validations and race protections.
   - Run: node tests/modules.test.mjs
   - Run: node tests/empirical-challenger-phase2b.test.mjs
   - Run: node tests/adversarial-core-stress.test.mjs
   - Run: node tests/security.test.mjs
8. Document changes in changes.md and handoff.md. Status declared: IMPLEMENTED.
9. Send a completion message back to the orchestrator.
