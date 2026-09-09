-- Migration: 202609090002_import_jobs.sql
-- Description: Canonical server-side ingestion ledger (import_jobs) + private storage bucket.
--              legacy_import_batches is preserved for compatibility (Gen 2 localStorage
--              imports) and is NOT reused: it lacks organization scope, source enum,
--              status lifecycle, counts and review queue. Decision documented in
--              docs/architecture/INGESTION.md.
--              Additive only. No edits to historical migrations.

begin;

-- 1. Status + source enums
do $$ begin
  create type public.ingestion_source as enum ('manual_xml', 'manual_excel', 'manual_csv', 'email', 'n8n');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.ingestion_status as enum ('received', 'processing', 'completed', 'review_required', 'failed', 'duplicate');
exception when duplicate_object then null;
end $$;

-- 2. Canonical ledger
create table public.import_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  source public.ingestion_source not null,
  source_identifier text not null check (char_length(source_identifier) between 1 and 200),
  original_filename text check (original_filename is null or char_length(original_filename) between 1 and 255),
  content_type text check (content_type is null or char_length(content_type) between 1 and 160),
  checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
  status public.ingestion_status not null default 'received',
  records_detected integer not null default 0 check (records_detected >= 0),
  records_imported integer not null default 0 check (records_imported >= 0),
  records_rejected integer not null default 0 check (records_rejected >= 0),
  error_info jsonb,
  mapping_info jsonb,
  review_questions jsonb,
  initiated_by uuid references public.profiles(id) on delete set null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (farm_id, organization_id) references public.farms(id, organization_id) on delete cascade,
  -- Idempotency: same bytes + same tenant scope + same origin => duplicate.
  unique (organization_id, farm_id, source, checksum)
);

create index import_jobs_org_farm_idx on public.import_jobs(organization_id, farm_id, created_at desc);
create index import_jobs_status_idx on public.import_jobs(status, created_at desc);
create index import_jobs_checksum_idx on public.import_jobs(checksum);

comment on table public.import_jobs is 'Ledger canônico da ingestão unificada: rastreabilidade, idempotência (org+farm+source+checksum), contadores e fila de revisão.';
comment on column public.import_jobs.checksum is 'SHA-256 hex do conteúdo bruto do arquivo.';

-- updated_at maintenance (reuse existing helper)
drop trigger if exists import_jobs_updated_at on public.import_jobs;
create trigger import_jobs_updated_at
  before update on public.import_jobs
  for each row execute function public.set_updated_at();

-- Immutability of identity/scope/checksum: a job never changes tenant or bytes.
create or replace function public.reject_import_job_protected_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if new.id is distinct from old.id
    or new.organization_id is distinct from old.organization_id
    or new.farm_id is distinct from old.farm_id
    or new.checksum is distinct from old.checksum
    or new.source is distinct from old.source
  then
    raise exception 'import job identity, scope and checksum are immutable';
  end if;
  return new;
end;
$$;

revoke all on function public.reject_import_job_protected_changes() from public, anon, authenticated;

drop trigger if exists import_jobs_protected_columns on public.import_jobs;
create trigger import_jobs_protected_columns
  before update on public.import_jobs
  for each row execute function public.reject_import_job_protected_changes();

-- 3. RLS: tenant-isolated. Writes go through server-side service (service_role
-- bypasses RLS); authenticated members get read + insert-request visibility.
alter table public.import_jobs enable row level security;
alter table public.import_jobs force row level security;

drop policy if exists import_jobs_select_member on public.import_jobs;
create policy import_jobs_select_member on public.import_jobs for select to authenticated
  using (public.has_farm_permission(farm_id, 'finance.read'));

drop policy if exists import_jobs_insert_manager on public.import_jobs;
create policy import_jobs_insert_manager on public.import_jobs for insert to authenticated
  with check (public.has_farm_permission(farm_id, 'finance.write'));

drop policy if exists import_jobs_update_manager on public.import_jobs;
create policy import_jobs_update_manager on public.import_jobs for update to authenticated
  using (public.has_farm_permission(farm_id, 'finance.write'))
  with check (public.has_farm_permission(farm_id, 'finance.write'));

grant select, insert, update on public.import_jobs to authenticated;
revoke delete on public.import_jobs from authenticated;

-- 4. Private storage bucket for original files (tenant-isolated paths).
insert into storage.buckets (id, name, public)
values ('ingestion-originals', 'ingestion-originals', false)
on conflict (id) do nothing;

-- Path strategy: org/{organization_id}/farm/{farm_id}/{job_id}/{filename}
-- Object-level tenant isolation via import_jobs ownership lookup.
drop policy if exists ingestion_originals_select_member on storage.objects;
create policy ingestion_originals_select_member on storage.objects for select to authenticated
  using (
    bucket_id = 'ingestion-originals'
    and exists (
      select 1 from public.import_jobs j
      where j.id::text = (storage.foldername(name))[5]
        and public.has_farm_permission(j.farm_id, 'finance.read')
    )
  );

drop policy if exists ingestion_originals_insert_manager on storage.objects;
create policy ingestion_originals_insert_manager on storage.objects for insert to authenticated
  with check (
    bucket_id = 'ingestion-originals'
    and public.has_farm_permission(
      (select j.farm_id from public.import_jobs j where j.id::text = (storage.foldername(name))[5]),
      'finance.write'
    )
  );

commit;
