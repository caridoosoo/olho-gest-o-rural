-- Migration: 202609100002_import_jobs_email_metadata.sql
-- Description: M2 email observability + message-level idempotency for automated
--              intake. source_metadata carries sanitized email envelope (never the
--              body). Partial UNIQUE on source_identifier covers email/n8n only so
--              manual uploads (source_identifier = manual:<filename>) never collide
--              on filename reuse.
--              Additive only. No edits to historical migrations.

begin;

alter table public.import_jobs
  add column if not exists source_metadata jsonb;

comment on column public.import_jobs.source_metadata is 'Sanitized origin envelope (email sender/recipient/subject/ids, n8n execution). Never message bodies, secrets or tokens.';

-- Message-level idempotency: same message+attachment to the same farm twice
-- is a duplicate even if bytes differ (e.g. re-encoded forward).
drop index if exists public.import_jobs_farm_source_identifier_uidx;
create unique index import_jobs_farm_source_identifier_uidx
  on public.import_jobs(farm_id, source_identifier)
  where source in ('email', 'n8n');

commit;
