## 2026-08-31T21:18:02Z
You are the Challenger for Milestone 3: Additive Database Migration & Mercado Pago Subscription Billing.
Your working directory is: c:\OLHO\.agents\challenger_m3

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\MIGRATION_MAP.md`, and the worker handoff at `c:\OLHO\.agents\worker_m3_billing\handoff.md`.
2. Empirically verify the billing, signature validation, and entitlement calculations:
   - Test HMAC-SHA256 signature validation with valid, forged, and expired signatures.
   - Test entitlement calculations across all 5 subscription statuses (`trial`, `active`, `past_due`, `cancelled`, `expired`).
   - Test SQL migration schema integrity (verify RLS, triggers, and immutability).
3. Record your empirical test results and verdict (`APPROVE` or `REQUEST_CHANGES`) in `c:\OLHO\.agents\challenger_m3\handoff.md`.
4. Send a message to the orchestrator.
