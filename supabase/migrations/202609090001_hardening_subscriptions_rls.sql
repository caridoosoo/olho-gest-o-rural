-- Migration: 202609090001_hardening_subscriptions_rls.sql
-- Description: SEC-01 — Block direct lifecycle writes to subscriptions from authenticated users.
--              Lifecycle may only change via server-side service_role flow (webhook / admin).
--              Additive only. No edits to historical migrations.
-- Source: CODEBASE_AUDIT.md §6 + Milestone 1 FASE 1 (SEC-01).

begin;

-- Trigger function: reject any direct change to lifecycle columns when the
-- statement runs as an authenticated app user (auth.uid() present).
-- service_role / security-definer server flows run with auth.uid() IS NULL
-- and are allowed through (they still pass RLS bypass + audit in subscription_events).
create or replace function public.reject_subscription_lifecycle_direct_write()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  -- Only enforce for app-user sessions. Service-role server flows have no auth.uid().
  if auth.uid() is not null then
    if new.plan is distinct from old.plan
      or new.status is distinct from old.status
      or new.trial_start is distinct from old.trial_start
      or new.trial_end is distinct from old.trial_end
      or new.mercadopago_preapproval_id is distinct from old.mercadopago_preapproval_id
      or new.mercadopago_payer_id is distinct from old.mercadopago_payer_id
      or new.current_period_start is distinct from old.current_period_start
      or new.current_period_end is distinct from old.current_period_end
    then
      raise exception 'subscription lifecycle is server-managed (SEC-01)';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.reject_subscription_lifecycle_direct_write() from public, anon, authenticated;

drop trigger if exists subscriptions_lifecycle_direct_write_guard on public.subscriptions;
create trigger subscriptions_lifecycle_direct_write_guard
  before update on public.subscriptions
  for each row execute function public.reject_subscription_lifecycle_direct_write();

-- Tighten the overly broad manager UPDATE policy: keep it for compatibility,
-- but the trigger above makes lifecycle changes a no-op for app users.
-- Legitimate reads are preserved (subscriptions_select_member).
-- No GRANT changes: authenticated keeps select/update grants so RLS policies
-- still govern visibility; the trigger is the enforcement point that works
-- even if a future policy is misconfigured (defense in depth).

comment on function public.reject_subscription_lifecycle_direct_write() is 'SEC-01: lifecycle columns (plan/status/trial/mp ids/periods) are server-managed; direct authenticated writes are rejected.';

commit;
