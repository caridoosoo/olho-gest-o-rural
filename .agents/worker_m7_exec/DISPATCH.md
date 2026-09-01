# DISPATCH — worker_m7_exec

## 2026-09-01T09:47:13Z

## Mission
Execute all 21 automated test suites in `tests/` across Tiers 1–5, run `tsc --noEmit` and `next build`, diagnose and remediate any test failures, and verify 100% test pass rate across the entire suite.

## Scope & Instructions
1. Read `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_INFRA.md`, and `docs/GENERATION_3_STATE.md`.
2. Run TypeScript strict type-check: `npx tsc --noEmit`.
3. Run Next.js production build: `npm run build` / `npx next build`.
4. Run all test suites in `tests/` across all 5 Tiers:
   - Tier 1: Build & Type Safety (`next build`, `tsc --noEmit`, `m7-tier1-features.test.mjs`)
   - Tier 2: Core Domain Logic & Calculations (`m7-tier2-boundaries.test.mjs`, `m4-empirical-domain.test.mjs`, `m4-empirical-domain-forensics.test.mjs`)
   - Tier 3: Security, Middleware Route Protection, RBAC Isolation (`m7-tier3-cross-feature.test.mjs`, `m2-empirical-auth.test.mjs`, `security.test.mjs`, `database-rls.test.mjs`, `red-team-penetration.test.mjs`, `adversarial-security.test.mjs`)
   - Tier 4: Billing & Webhook Lifecycle (`m7-tier4-scenarios.test.mjs`, `m3-empirical-billing.test.mjs`)
   - Tier 5: Adversarial Probes & AI Forensics (`adversarial-core-stress.test.mjs`, `m5-challenger-engines.test.mjs`, `m5-challenger-security.test.mjs`, `m5-empirical-ai-copilot.test.mjs`, `m5-empirical-ai-engines.test.mjs`, `m6-challenger-tokens.test.mjs`, `m6-challenger-ui.test.mjs`, `m6-tokens-audit.test.mjs`, `m6-ui-components.test.mjs`, `master-regression.test.mjs`, `modules.test.mjs`, `phase3-validation.test.mjs`, `phase5-ui-strategy.test.mjs`)
5. If any test failure occurs, analyze the root cause. If it's a test expectation discrepancy or minor code fix, fix it cleanly and authentically.
6. Ensure that:
   - Historical migrations 1–6 in `supabase/migrations/` remain strictly byte-identical locked.
   - Legacy `index.html` at root remains intact.
   - No secrets exist in client bundles or public code.
   - All 16 features from Gen 2 are fully preserved.
7. Generate `TEST_READY.md` summarizing the full test suite run results.
8. Output complete test logs and write `handoff.md` in `.agents/worker_m7_exec/handoff.md`.

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.
