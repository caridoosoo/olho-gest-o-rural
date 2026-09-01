# DISPATCH — reviewer_m7_2

## Mission
Objective review of Milestone 7 security architecture, RBAC route protection, Mercado Pago billing webhook validation, OpenAI Copilot grounding, and non-negotiable repository constraints.

## Scope & Instructions
1. Read `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_INFRA.md`, `TEST_READY.md`, and `docs/GENERATION_3_STATE.md`.
2. Inspect `tests/m7-tier3-cross-feature.test.mjs`, `tests/m7-tier4-scenarios.test.mjs`, `tests/security.test.mjs`, `tests/database-rls.test.mjs`, `tests/m3-empirical-billing.test.mjs`, and `tests/m5-challenger-security.test.mjs`.
3. Verify:
   - Tenant isolation (Org A vs Org B) and server-side entitlement gating (`hasPremiumAccess`).
   - Mercado Pago webhook HMAC-SHA256 signature checking and replay attack defenses.
   - Copilot Agro route handler `/api/copilot` security: server-only client, sliding window rate limiter, authenticated context grounding.
   - Historical migrations 1–6 byte-identical locked in `supabase/migrations/`.
   - Legacy `index.html` at root intact.
   - Zero secrets client-side.
4. Run the security, billing, and scenario test suites.
5. Write your review report in `handoff.md` with explicit verdict: `APPROVE` or `REQUEST_CHANGES`.
