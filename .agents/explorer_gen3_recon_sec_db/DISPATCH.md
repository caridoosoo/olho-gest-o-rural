## 2026-08-31T23:40:37Z
You are the Security, DB & Billing Explorer for OLHO Generation 3.
Your working directory is: c:\OLHO\.agents\explorer_gen3_recon_sec_db

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md` to understand your full mission, Generation 3 requirements, non-negotiable security rules, billing specifications, and AI security constraints.
2. Inspect the actual database schema and migrations in `c:\OLHO\supabase\migrations/` and test files in `c:\OLHO\supabase\tests/` and `c:\OLHO\tests/`:
   - Verify that all 6 existing migrations are byte-identical and understand their schema (organizations, user_organizations, categories, financial_transactions, herd_animals, invoices, documents, weather_logs, etc.).
   - Verify all existing RLS policies and RBAC security logic.
   - Verify `_headers` and `netlify.toml` CSP configurations.
3. Design the additive database migration for subscription management:
   - Tables: `subscriptions` and `subscription_events`
   - Fields: organization_id, plan (free, premium), status (trial, active, past_due, cancelled, expired), trial_start, trial_end, mercadopago_preapproval_id, mercadopago_payer_id, current_period_start, current_period_end, created_at, updated_at
   - RLS policies + FORCE ROW LEVEL SECURITY on all new tables
   - Ensure ZERO modifications to historical migrations.
4. Design the Mercado Pago Preapproval subscription integration:
   - Server-side preapproval creation endpoint (`/api/billing/subscribe`)
   - Webhook handler with signature validation (`/api/billing/webhook`)
   - Server-side entitlement verification helper (`getOrganizationEntitlement(orgId)`) returning plan, status, has_premium_access, trial_days_left
5. Design the Server-Side OpenAI Copilot security pipeline:
   - Server-side route handler (`/api/ai/copilot`)
   - Scoped context retrieval (strictly Org A data only, never cross-org)
   - Rate limiting, usage tracking, zero exposure of OpenAI API key to client
6. Write your progress to `c:\OLHO\.agents\explorer_gen3_recon_sec_db\progress.md` and your complete handoff report to `c:\OLHO\.agents\explorer_gen3_recon_sec_db\handoff.md`.
7. Send a concise message to the orchestrator when finished referencing your handoff report path.

## 2026-08-31T23:43:08Z
**Context**: Security, DB & Billing Reconnaissance
**Content**: Note that running shell commands may pause for user approval. You can complete your entire database, security, and billing specification by directly inspecting `supabase/migrations/`, `supabase/tests/`, `tests/`, `_headers`, `netlify.toml`, and `docs/` using file viewing tools (`view_file`, `list_dir`, `grep_search`, `find_by_name`).
**Action**: Please inspect the 6 migration files, existing RLS policies, RBAC logic, specify the additive migration for `subscriptions` and `subscription_events` with RLS + FORCE ROW LEVEL SECURITY, and write your complete handoff report to `c:\OLHO\.agents\explorer_gen3_recon_sec_db\handoff.md`.
