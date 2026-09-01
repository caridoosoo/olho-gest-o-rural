# DISPATCH — Phase 1 Security Remediation Worker (Iteration 2)

## Context
Phase 1 Security Remediation — Iteration 2 after Reviewer 1 REQUEST_CHANGES.
Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\.agents\reviewer_phase1_1\handoff.md`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Specific Remediations Required
1. **Fix SRI Hashes in `index.html`**:
   - Replace the dummy SRI hashes on `@supabase/supabase-js@2.49.4` and `chart.js@4.4.4` with the authentic cryptographic SHA-384 hashes:
     - `@supabase/supabase-js@2.49.4`: `sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil`
     - `chart.js@4.4.4`: `sha384-NrKB+u6Ts6AtkIhwPixiKTzgSKNblyhlk0Sohlgar9UHUBzai/sgnNNWWd291xqt`
2. **Fix Assertion in `tests/security.test.mjs`**:
   - At line 154: Update `assert.equal(escapeCsv('Text with "quotes"'), '""Text with ""quotes""""');` to `assert.equal(escapeCsv('Text with "quotes"'), '"Text with ""quotes"""');`
   - Run `node tests/security.test.mjs` to ensure 100% tests pass.
   - Also add actual cryptographic SRI hash verification against the real hashes in `tests/security.test.mjs`.
3. **Harden `createElement` in `src/utils/dom.js`**:
   - Guard attribute parsing: if the second argument is a Node, an Array, or a primitive/string, treat it as a child rather than an attributes object.
4. **Execute all verification tests**:
   - Run `node tests/security.test.mjs`
   - Run `node tests/adversarial-security.test.mjs`
   - Run `node scripts/validate-phase2.mjs`
   - Run `node scripts/validate-phase3.mjs`
5. **Deliver `changes.md` and `handoff.md`** in your working directory and notify the orchestrator.
