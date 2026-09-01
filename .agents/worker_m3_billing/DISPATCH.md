## 2026-08-31T21:13:13Z
You are the Worker for Milestone 3: Additive Database Migration & Mercado Pago Subscription Billing.
Your working directory is: c:\OLHO\.agents\worker_m3_billing

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY INSTRUCTIONS:
1. Read `c:\OLHO\.agents\ORIGINAL_REQUEST.md`, `c:\OLHO\MIGRATION_MAP.md`, `c:\OLHO\PROJECT.md`, `c:\OLHO\docs\GENERATION_3_STATE.md`, and the spec in `c:\OLHO\.agents\explorer_gen3_recon_sec_db\handoff.md`.
2. Implement Milestone 3 with strict TypeScript, genuine logic, and zero historical schema alterations:
   - `supabase/migrations/202603210007_subscriptions.sql`:
     - Must be purely additive (DO NOT edit migrations 1-6).
     - Define `public.subscription_plan` enum ('free', 'premium') and `public.subscription_status` enum ('trial', 'active', 'past_due', 'cancelled', 'expired').
     - Create `public.subscriptions` table with 14-day trial defaults (`trial_end = now() + interval '14 days'`) and references to `organizations(id)`.
     - Create `public.subscription_events` table for immutable webhook audit logging.
     - Add `reject_subscription_protected_changes()` trigger and `handle_new_organization_subscription()` auto-provisioning trigger.
     - Enable RLS + `alter table public.subscriptions force row level security;` + `alter table public.subscription_events force row level security;`.
     - Add RLS policies for members (SELECT) and managers (UPDATE / audit SELECT).
   - `lib/entitlements/entitlement.service.ts`:
     - Implement `getOrganizationEntitlement(organizationId, supabaseClient?)` helper evaluating active premium or unexpired 14-day trial, returning typed `OrganizationEntitlement`.
   - `lib/mercadopago/client.ts` & `lib/mercadopago/webhook-validator.ts`:
     - Mercado Pago gateway config and HMAC-SHA256 signature verification with timestamp replay guard.
   - `app/api/billing/checkout/route.ts`:
     - Server-side preapproval initiator: authenticates user, verifies organization manager permission, calls MP Preapproval API (R$ 97.00/month, BRL), returns checkout `initPoint`.
   - `app/api/billing/webhook/route.ts`:
     - Webhook handler validating signatures, fetching preapproval status, updating `subscriptions` table via admin client, and logging to `subscription_events`.
   - `app/dashboard/assinatura/page.tsx` & `components/dashboard/billing/subscription-card.tsx`, `components/dashboard/billing/plan-comparison.tsx`, `components/dashboard/billing/trial-banner.tsx`:
     - Complete subscription management interface showing trial status, active plan, billing history, and checkout action.
3. Write your progress to `c:\OLHO\.agents\worker_m3_billing\progress.md` and complete handoff report to `c:\OLHO\.agents\worker_m3_billing\handoff.md`.
4. Send a message to the orchestrator when finished.
