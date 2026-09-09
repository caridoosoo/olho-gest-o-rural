-- Migration: 202609090003_import_jobs_duplicate_link.sql
-- Description: Link idempotente ao job original (observabilidade "Foi duplicada?
--              De qual job?"). Additive only. No edits to historical migrations.

begin;

alter table public.import_jobs
  add column if not exists duplicate_of_job_id uuid references public.import_jobs(id) on delete set null;

comment on column public.import_jobs.duplicate_of_job_id is 'Job original quando este registro foi classificado como duplicate (idempotência).';

commit;
