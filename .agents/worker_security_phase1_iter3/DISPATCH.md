# DISPATCH — Phase 1 Security Worker (Iteration 3)

## Context
Phase 1 Security Remediation — Iteration 3 after Reviewer 2 REQUEST_CHANGES.
Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\.agents\reviewer_phase1_iter2\handoff.md`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Specific Fixes Required
1. **Fix `tests/security.test.mjs` line 184**:
   Change:
   `assert.ok(csv.includes("';=1+1"), 'Formula cell was not neutralized in CSV matrix');`
   To:
   `assert.ok(csv.includes("'=1+1"), 'Formula cell was not neutralized in CSV matrix');`

2. **Fix `tests/adversarial-security.test.mjs`**:
   - Line 278: Change `assert.equal(escapeCsv('="cmd"'), '"\'=""cmd""""');` to `assert.equal(escapeCsv('="cmd"'), '"\'=""cmd"""');` (3 double quotes at end).
   - Line 301: Change `assert.ok(csv.includes("';=cmd|"), ...);` to `assert.ok(csv.includes(";'=cmd|"), ...);`
   - Line 302: Change `assert.ok(csv.includes("';'-450.00"), ...);` to `assert.ok(csv.includes(";'-450.00"), ...);`

3. **Execute and verify**:
   - Run `node tests/security.test.mjs` (must pass 100% with exit code 0).
   - Run `node tests/adversarial-security.test.mjs` (must pass 100% with exit code 0).
   - Run `node scripts/validate-phase2.mjs`
   - Run `node scripts/validate-phase3.mjs`

4. Record results in `changes.md` and `handoff.md`. Notify the orchestrator when complete.
