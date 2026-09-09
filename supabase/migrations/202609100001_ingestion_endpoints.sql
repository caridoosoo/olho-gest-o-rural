-- Migration: 202609100001_ingestion_endpoints.sql
-- Description: Per-farm automated-intake endpoints (M2). Each farm gets at most
--              one endpoint per channel with an unguessable inbound address and a
--              revocable/rotatable opaque token (only SHA-256 stored).
--              Tenant is ALWAYS resolved from the endpoint row, never from payload.
--              Additive only. No edits to historical migrations.

begin;

-- 1. Table
create table public.ingestion_endpoints (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  channel text not null check (channel in ('email', 'n8n')),
  label text not null default '' check (char_length(label) <= 120),
  inbound_local_part text not null unique check (inbound_local_part ~ '^[a-z0-9]{16}$'),
  inbound_email text not null unique check (char_length(inbound_email) between 3 and 200),
  token_prefix text not null unique check (char_length(token_prefix) = 12),
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  enabled boolean not null default true,
  expires_at timestamptz,
  last_used_at timestamptz,
  last_status text check (last_status is null or char_length(last_status) <= 40),
  failure_count integer not null default 0 check (failure_count >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (farm_id, organization_id) references public.farms(id, organization_id) on delete cascade,
  unique (organization_id, farm_id, channel)
);

create index ingestion_endpoints_farm_idx on public.ingestion_endpoints(farm_id) where enabled;
create index ingestion_endpoints_prefix_idx on public.ingestion_endpoints(token_prefix) where enabled;

comment on table public.ingestion_endpoints is 'Automated intake endpoints per farm: unguessable inbound address + hashed opaque token. Tenant resolved from this row.';
comment on column public.ingestion_endpoints.token_hash is 'SHA-256 of the opaque Bearer token. Plaintext is shown once at creation/rotation and never stored.';

drop trigger if exists ingestion_endpoints_updated_at on public.ingestion_endpoints;
create trigger ingestion_endpoints_updated_at
  before update on public.ingestion_endpoints
  for each row execute function public.set_updated_at();

-- Identity/scope/address are immutable; token_hash/enabled/expiry/stats rotate.
create or replace function public.reject_ingestion_endpoint_protected_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if new.id is distinct from old.id
    or new.organization_id is distinct from old.organization_id
    or new.farm_id is distinct from old.farm_id
    or new.channel is distinct from old.channel
    or new.inbound_local_part is distinct from old.inbound_local_part
    or new.inbound_email is distinct from old.inbound_email
    or new.token_prefix is distinct from old.token_prefix
  then
    raise exception 'ingestion endpoint identity, scope and address are immutable';
  end if;
  return new;
end;
$$;

revoke all on function public.reject_ingestion_endpoint_protected_changes() from public, anon, authenticated;

drop trigger if exists ingestion_endpoints_protected_columns on public.ingestion_endpoints;
create trigger ingestion_endpoints_protected_columns
  before update on public.ingestion_endpoints
  for each row execute function public.reject_ingestion_endpoint_protected_changes();

-- 2. RLS: credential administration surface. Only tenant managers can
--    read/rotate/revoke endpoints (hashes + inbound addresses stay off lower roles).
alter table public.ingestion_endpoints enable row level security;
alter table public.ingestion_endpoints force row level security;

drop policy if exists ingestion_endpoints_select_manager on public.ingestion_endpoints;
create policy ingestion_endpoints_select_manager on public.ingestion_endpoints for select to authenticated
  using (public.has_farm_permission(farm_id, 'tenant.manage'));

drop policy if exists ingestion_endpoints_insert_manager on public.ingestion_endpoints;
create policy ingestion_endpoints_insert_manager on public.ingestion_endpoints for insert to authenticated
  with check (public.has_farm_permission(farm_id, 'tenant.manage'));

drop policy if exists ingestion_endpoints_update_manager on public.ingestion_endpoints;
create policy ingestion_endpoints_update_manager on public.ingestion_endpoints for update to authenticated
  using (public.has_farm_permission(farm_id, 'tenant.manage'))
  with check (public.has_farm_permission(farm_id, 'tenant.manage'));

grant select, insert, update on public.ingestion_endpoints to authenticated;
revoke delete on public.ingestion_endpoints from authenticated;

commit;
