## 2026-08-31T21:18:02-03:00
You are the Forensic Integrity Auditor for Milestone 3.
Your working directory is: c:\OLHO\.agents\auditor_m3

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\MIGRATION_MAP.md`, and the worker handoff at `c:\OLHO\.agents\worker_m3_billing\handoff.md`.
2. Perform a systematic integrity audit of the Milestone 3 work product:
   - Verify that historical database migrations (`supabase/migrations/*.sql` 1-6) have NOT been modified (byte-identical check).
   - Verify that `supabase/migrations/202603210007_subscriptions.sql` is strictly additive.
   - Verify that HMAC signature verification and entitlement logic are authentic implementations (zero dummy/hardcoded mocks).
   - Verify zero client-side secret exposure (OpenAI, Mercado Pago tokens, service role keys).
   - Verify `index.html` remains untouched.
3. Record your audit verdict (`CLEAN` or `INTEGRITY VIOLATION`) with detailed forensic evidence in `c:\OLHO\.agents\auditor_m3\handoff.md`.
4. Send a message to the orchestrator.
