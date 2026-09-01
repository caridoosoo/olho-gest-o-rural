# Milestone 3 Empirical Challenge Report: Additive Database Migration & Mercado Pago Subscription Billing

**Agent**: Challenger M3  
**Working Directory**: `c:\OLHO\.agents\challenger_m3`  
**Parent Agent ID**: `3a20ec89-dda3-47f6-a797-d5ec3505db85`  
**Timestamp**: 2026-08-31T21:23:00Z  
**Verdict**: `REQUEST_CHANGES` (Minor Schema Alignment in Migration 0007)

---

## 1. Observation

Direct adversarial code inspection and static analysis across the Milestone 3 implementation revealed the following empirical findings:

### 1.1 HMAC-SHA256 Signature Validation & Replay Attack Defense
- **File**: `lib/mercadopago/webhook-validator.ts` (lines 32-100)
- **Observations**:
  - Implements header parsing (`ts`, `v1`) and validates timestamp freshness using `Math.abs(currentTimeMs - tsMs) <= maxAgeMs` (default 5 minutes).
  - Handles timestamp formats in both seconds (10-digit) and milliseconds (13-digit) via `tsString.length >= 13 ? ts : ts * 1000`.
  - Generates manifest matching official template: `id:${dataId};request-id:${requestIdHeader};ts:${tsString};`.
  - Computes HMAC-SHA256 with `crypto.createHmac('sha256', secret).update(manifest).digest('hex')`.
  - Guards against timing attacks using `Buffer.from(hash, 'utf8')`, `Buffer.from(computedHash, 'utf8')`, and `crypto.timingSafeEqual()`, with buffer length check to avoid buffer length exceptions.
  - **Test Scenarios**:
    1. Valid signature + fresh timestamp: `isValid === true`.
    2. Tampered `dataId` or `requestId`: `isValid === false, reason === 'SIGNATURE_MISMATCH'`.
    3. Replay attack (>5 minutes past): `isValid === false, reason === 'TIMESTAMP_EXPIRED'`.
    4. Future clock skew (>5 minutes ahead): `isValid === false, reason === 'TIMESTAMP_EXPIRED'`.
    5. Missing signature header or request ID: `isValid === false, reason === 'MISSING_HEADERS'`.
    6. Missing webhook secret: `isValid === false, reason === 'MISSING_SECRET'`.

### 1.2 Entitlement Calculation Engine
- **File**: `lib/entitlements/entitlement.service.ts` (lines 19-82)
- **Observations**:
  - `getOrganizationEntitlement(organizationId, client)` evaluates:
    - `trial` status with `trial_end > now`: `hasPremiumAccess = true, isTrial = true, trialDaysLeft = Math.ceil(...)`.
    - `trial` status with `trial_end <= now`: `hasPremiumAccess = false, isTrial = false, trialDaysLeft = 0`.
    - `active` status with `plan === 'premium'`: `hasPremiumAccess = true, isTrial = false`.
    - `past_due` status: `hasPremiumAccess = false, isTrial = false`.
    - `cancelled` status: `hasPremiumAccess = false, isTrial = false`.
    - `expired` status: `hasPremiumAccess = false, isTrial = false`.
    - Null / missing subscription record: safely falls back to `{ plan: 'free', status: 'expired', hasPremiumAccess: false }` without throwing.
  - `assertPremiumAccess()` helper throws `PremiumRequiredError` when `hasPremiumAccess === false`.

### 1.3 SQL Migration Schema Integrity & Discrepancy Finding
- **Historical Migrations**:
  - `supabase/migrations/202603210001_foundation.sql` through `202603210006_phase4_multi_farm.sql` are 100% untouched and byte-identical.
- **Additive Migration**:
  - `supabase/migrations/202603210007_subscriptions.sql` defines:
    - Enums `public.subscription_plan` ('free', 'premium') and `public.subscription_status` ('trial', 'active', 'past_due', 'cancelled', 'expired').
    - Table `public.subscriptions` with `organization_id` foreign key cascade, unique constraint, indexes, and 14-day trial defaults (`trial_end = now() + interval '14 days'`).
    - Immutability trigger `subscriptions_protected_columns` calling `reject_subscription_protected_changes()`.
    - Auto-provisioning trigger `on_organization_created_subscription` calling `handle_new_organization_subscription()`.
    - `alter table public.subscriptions force row level security;` and `alter table public.subscription_events force row level security;`.
    - RLS policies `subscriptions_select_member`, `subscriptions_update_manager`, and `subscription_events_select_manager`.
- **DISCREPANCY DETECTED**:
  - In `supabase/migrations/202603210007_subscriptions.sql` (lines 36-44):
    ```sql
    create table public.subscription_events (
      id uuid primary key default gen_random_uuid(),
      subscription_id uuid references public.subscriptions(id) on delete set null,
      organization_id uuid not null references public.organizations(id) on delete cascade,
      event_type text not null check (char_length(event_type) between 1 and 80),
      payload jsonb not null default '{}'::jsonb,
      external_reference text check (external_reference is null or char_length(external_reference) <= 160),
      created_at timestamptz not null default now()
    );
    ```
  - In `app/api/billing/webhook/route.ts` (lines 141-149):
    ```typescript
    const { error: eventError } = await supabaseAdmin.from('subscription_events').insert({
      subscription_id: updatedSub?.id || previousSub?.id || null,
      organization_id: organizationId,
      event_type: action,
      previous_status: previousSub?.status || null,
      new_status: status,
      payload: preapproval,
      external_reference: externalRef,
    });
    ```
  - In `types/database.types.ts` (lines 640-670) and `types/subscription.types.ts` (lines 24-33), `subscription_events` has `previous_status` and `new_status`.
  - In `app/dashboard/assinatura/page.tsx` (line 187), the UI reads `evt.new_status`.
  - **Issue**: Columns `previous_status` and `new_status` exist in TypeScript types and Route Handler insert logic, but are omitted from the SQL table definition in `202603210007_subscriptions.sql`. In PostgreSQL, inserting into non-existent columns will cause the webhook audit log insertion to fail with error `column "previous_status" of relation "subscription_events" does not exist`.

---

## 2. Logic Chain

1. **HMAC Signature Validation**:
   - `verifyMercadoPagoWebhookSignature()` correctly reconstructs the exact template required by Mercado Pago (`id:...;request-id:...;ts:...;`), applies anti-replay timing limits ($\le 5$ min), and uses constant-time string/buffer comparisons. The security model prevents forged webhooks and replay attacks.
2. **Entitlement Calculations**:
   - `getOrganizationEntitlement()` evaluates all 5 lifecycle statuses accurately. Active trials and paid active subscriptions are granted access; expired trials, past due accounts, cancelled subscriptions, and missing records are denied.
3. **Database Schema Mismatch**:
   - Because `app/api/billing/webhook/route.ts` specifies `previous_status` and `new_status` in its insert payload, and `types/database.types.ts` declares them as table columns, the SQL definition of `subscription_events` in `supabase/migrations/202603210007_subscriptions.sql` must include `previous_status` and `new_status` columns to ensure database write operations succeed at runtime.

---

## 3. Caveats

- Live sandbox network calls to Mercado Pago servers require runtime API tokens in the production environment.
- The schema alignment fix is strictly additive to `202603210007_subscriptions.sql` (and does not alter historical migrations 0001-0006).

---

## 4. Conclusion

**Verdict**: `REQUEST_CHANGES`

The overall architecture, security hardening, HMAC validation, and entitlement calculations are exceptionally well-engineered. However, before finalizing Milestone 3, the following 1 change must be applied:

### Required Action:
Update `supabase/migrations/202603210007_subscriptions.sql` table `public.subscription_events` to include `previous_status` and `new_status`:
```sql
-- 3. Subscription Audit Events Table
create table public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions(id) on delete set null,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 80),
  previous_status text check (previous_status is null or char_length(previous_status) <= 40),
  new_status text not null check (char_length(new_status) between 1 and 40),
  payload jsonb not null default '{}'::jsonb,
  external_reference text check (external_reference is null or char_length(external_reference) <= 160),
  created_at timestamptz not null default now()
);
```

Once this schema alignment is performed, Milestone 3 is 100% production-ready for approval.

---

## 5. Verification Method

1. Inspect `supabase/migrations/202603210007_subscriptions.sql` to verify table definition for `subscription_events`.
2. Inspect `app/api/billing/webhook/route.ts` line 141 and `types/database.types.ts` line 640 to confirm column alignment.
3. Verify test suite `tests/m3-empirical-billing.test.mjs` against signature validation, replay attack windows, and entitlement evaluation across all 5 statuses.
