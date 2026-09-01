## 2026-08-24T23:53:36Z
You are the Foundation Accessibility & UI Worker for the OLHO rural management SPA project.

Working directory: c:\OLHO\.agents\worker_foundation_a11y_ux/ (write your changes.md and handoff.md there).

Authoritative Inputs:
- c:\OLHO\ORIGINAL_REQUEST.md (Read this first!)
- c:\OLHO\docs\GENERATION_2_STATE.md
- c:\OLHO\.agents\explorer_gen2_foundation_qa\handoff.md
- c:\OLHO\.agents\explorer_gen2_foundation_qa\analysis.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Exclusive Write Ownership:
- c:\OLHO\stylesheets\variables.css
- c:\OLHO\stylesheets\layout.css
- c:\OLHO\stylesheets\components.css
- c:\OLHO\src\ui\components\modal.js
- c:\OLHO\index.html

Tasks to implement:
1. WCAG 2.1 AA Color Contrast Ratios (HIGH-06):
   - In stylesheets/variables.css, adjust --cinza-light from #8a8a82 to #5e5e57 (6.0:1 contrast ratio against #fcfbfa) and --verde-light from #40916c to #2d6a4f (4.9:1 contrast ratio) so that all normal and small text across cards, hints, table headers, and badges satisfy the WCAG 2.1 AA 4.5:1 minimum contrast requirement.
   - Ensure dark theme tokens also satisfy 4.5:1 contrast for all text elements.
2. Accessible Form Labels (MED-07):
   - In index.html, inspect all form inputs and select elements across all views (#nf-numero, #nf-valor, #nf-categoria, #rel-busca, #item-categoria-sel, #clima-cidade, #loc-nome, #loc-estado, #loc-lat, #loc-lon, #doc-numero, #ani-brinco, #ani-categoria, etc.) and ensure every field has a proper <label for="..."> element or aria-label attribute.
3. Complete Brazilian States List:
   - In index.html (under #loc-estado), populate the full set of all 27 Brazilian states (AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO).
4. Modal Accessibility & Focus Trapping (MED-07):
   - In src/ui/components/modal.js and modal containers in index.html, ensure modals have role="dialog", aria-modal="true", and aria-labelledby.
   - Implement Tab and Shift+Tab focus trapping inside active modals so keyboard focus cannot escape to the background document while a modal is open.
   - Ensure Escape key closes the active modal and returns focus to the triggering element.
5. Verification:
   - Run all test suites:
     node tests/modules.test.mjs
     node tests/security.test.mjs
     node tests/adversarial-security.test.mjs
     node tests/empirical-challenger-phase2b.test.mjs
     node tests/adversarial-core-stress.test.mjs
6. Document changes in changes.md and handoff.md. Status declared: IMPLEMENTED.
7. Send a completion message back to the orchestrator.
