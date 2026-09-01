# DISPATCH — auditor_m7

## Mission
Forensic integrity audit for Milestone 7 and Generation 3 Release Readiness: verify authentic implementation, zero hardcoding of test outputs, zero fake logic, strict preservation of historical migrations 1–6, legacy index.html integrity, zero client secrets, and full 16-feature preservation.

## Scope & Instructions
1. Read `ORIGINAL_REQUEST.md`, `PROJECT.md`, `TEST_INFRA.md`, `TEST_READY.md`, and `docs/GENERATION_3_STATE.md`.
2. Perform forensic integrity checks:
   - **Authenticity Audit**: Inspect `lib/services/*`, `lib/utils/*`, `lib/ai/*`, `lib/mercadopago/*`, `lib/entitlements/*`, and `app/api/*` to confirm that domain logic (zootechnical math, Delta T, Modulo 11, HMAC signatures, OpenAI grounding, rate limiting) is genuine and not hardcoded mock facades.
   - **Historical Migrations Audit**: Confirm `supabase/migrations/202603210001` through `202603210006` are byte-identical locked. Only `202603210007_subscriptions.sql` was added.
   - **Legacy Single Page App Audit**: Verify `index.html` at root is intact and unaltered.
   - **Client Secrets Audit**: Perform static analysis across all client components and frontend pages to verify zero exposure of `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `MERCADOPAGO_ACCESS_TOKEN`.
   - **16-Feature Parity Audit**: Verify all 16 features from Gen 2 are implemented and functional in Next.js App Router.
3. Run test suites to independently verify 100% pass rate.
4. Record forensic evidence and findings in `handoff.md` with explicit verdict: `CLEAN` or `INTEGRITY VIOLATION`.
