-- Migration: 202603210007_subscriptions.sql
-- Description: Additive Subscription & Billing Management for OLHO Generation 3
-- Author: Worker M3 Billing
-- Integrity: Additive only. ZERO modifications to historical migrations 1-6.

begin;

-- 1. Subscription Domain Types
create type public.subscription_plan as enum ('free', 'premium');
create type public.subscription_status as enum ('trial', 'active', 'past_due', 'cancelled', 'expired');

-- 2. Subscriptions Table
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  plan public.subscription_plan not null default 'free',
  status public.subscription_status not null default 'trial',
  trial_start timestamptz not null default now(),
  trial_end timestamptz not null default (now() + interval '14 days'),
  mercadopago_preapproval_id text check (mercadopago_preapproval_id is null or char_length(mercadopago_preapproval_id) <= 120),
  mercadopago_payer_id text check (mercadopago_payer_id is null or char_length(mercadopago_payer_id) <= 120),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_org_id_idx on public.subscriptions(organization_id);
create index subscriptions_mp_preapproval_idx on public.subscriptions(mercadopago_preapproval_id) where mercadopago_preapproval_id is not null;
create index subscriptions_status_plan_idx on public.subscriptions(status, plan);

comment on table public.subscriptions is 'Assinatura e ciclo de vida de faturamento vinculado à Organização.';
comment on column public.subscriptions.trial_end is 'Data limite do período de teste de 14 dias sem cartão.';

-- 3. Subscription Audit Events Table
create table public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions(id) on delete set null,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 80),
  previous_status text check (previous_status is null or char_length(previous_status) <= 40),
  new_status text check (new_status is null or char_length(new_status) <= 40),
  payload jsonb not null default '{}'::jsonb,
  external_reference text check (external_reference is null or char_length(external_reference) <= 160),
  created_at timestamptz not null default now()
);

create index subscription_events_org_id_idx on public.subscription_events(organization_id);
create index subscription_events_sub_id_idx on public.subscription_events(subscription_id);
create index subscription_events_created_at_idx on public.subscription_events(created_at desc);

comment on table public.subscription_events is 'Log de auditoria imutável de eventos de faturamento e webhooks do Mercado Pago.';

-- 4. Triggers & Protections
create trigger subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create or replace function public.reject_subscription_protected_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if new.id is distinct from old.id or new.organization_id is distinct from old.organization_id then
    raise exception 'subscription identity and organization scope are immutable';
  end if;
  return new;
end;
$$;

create trigger subscriptions_protected_columns
  before update on public.subscriptions
  for each row execute function public.reject_subscription_protected_changes();

-- 5. Auto-Provisioning Trigger on Organization Creation
create or replace function public.handle_new_organization_subscription()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.subscriptions (organization_id, plan, status, trial_start, trial_end)
  values (new.id, 'free', 'trial', now(), now() + interval '14 days')
  on conflict (organization_id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_organization_subscription() from public, anon, authenticated;

drop trigger if exists on_organization_created_subscription on public.organizations;
create trigger on_organization_created_subscription
  after insert on public.organizations
  for each row execute function public.handle_new_organization_subscription();

-- Backfill subscriptions for existing organizations if any exist without a subscription
insert into public.subscriptions (organization_id, plan, status, trial_start, trial_end)
select id, 'free', 'trial', now(), now() + interval '14 days'
from public.organizations
on conflict (organization_id) do nothing;

-- 6. Row Level Security (RLS) & FORCE RLS
alter table public.subscriptions enable row level security;
alter table public.subscriptions force row level security;

alter table public.subscription_events enable row level security;
alter table public.subscription_events force row level security;

-- Subscriptions Policies:
-- Any active member of the organization can read the subscription status
create policy subscriptions_select_member
  on public.subscriptions
  for select
  to authenticated
  using (public.is_organization_member(organization_id));

-- Only tenant managers can update subscription metadata (e.g. initiating customer details)
create policy subscriptions_update_manager
  on public.subscriptions
  for update
  to authenticated
  using (
    exists (
      select 1 from public.farms f
      where f.organization_id = subscriptions.organization_id
        and f.deleted_at is null
        and public.has_farm_permission(f.id, 'tenant.manage')
    )
  )
  with check (
    exists (
      select 1 from public.farms f
      where f.organization_id = subscriptions.organization_id
        and f.deleted_at is null
        and public.has_farm_permission(f.id, 'tenant.manage')
    )
  );

-- Subscription Events Policies:
-- Only organization managers can view audit event logs
create policy subscription_events_select_manager
  on public.subscription_events
  for select
  to authenticated
  using (
    exists (
      select 1 from public.farms f
      where f.organization_id = subscription_events.organization_id
        and f.deleted_at is null
        and public.has_farm_permission(f.id, 'tenant.manage')
    )
  );

-- Revoke direct mutation permissions on subscription_events (inserted by service role only)
revoke all on public.subscriptions from anon, authenticated;
revoke all on public.subscription_events from anon, authenticated;

grant select, update on public.subscriptions to authenticated;
grant select on public.subscription_events to authenticated;

commit;
