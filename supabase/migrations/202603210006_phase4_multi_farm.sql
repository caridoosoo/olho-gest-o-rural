begin;

-- Phase 4: complete the farm registry and multi-farm controls without rewriting history.

alter table public.farms
  add column if not exists legal_name text,
  add column if not exists tax_id text,
  add column if not exists productive_area_hectares numeric(14,4),
  add column if not exists main_activity text,
  add column if not exists postal_code text,
  add column if not exists address_line text,
  add column if not exists address_number text,
  add column if not exists address_complement text,
  add column if not exists district text,
  add column if not exists deleted_at timestamptz;

update public.farms
set productive_area_hectares = coalesce(pasture_hectares, area_hectares)
where productive_area_hectares is null;

alter table public.farms
  add constraint farms_legal_name_length check (legal_name is null or char_length(legal_name) between 1 and 180),
  add constraint farms_tax_id_length check (tax_id is null or char_length(regexp_replace(tax_id, '[^0-9]', '', 'g')) in (11,14)),
  add constraint farms_productive_area_nonnegative check (productive_area_hectares is null or productive_area_hectares >= 0),
  add constraint farms_productive_area_lte_total check (productive_area_hectares is null or area_hectares is null or productive_area_hectares <= area_hectares),
  add constraint farms_main_activity_length check (main_activity is null or char_length(main_activity) between 1 and 120),
  add constraint farms_postal_code_format check (postal_code is null or postal_code ~ '^\d{5}-?\d{3}$'),
  add constraint farms_address_line_length check (address_line is null or char_length(address_line) <= 180),
  add constraint farms_address_number_length check (address_number is null or char_length(address_number) <= 30),
  add constraint farms_address_complement_length check (address_complement is null or char_length(address_complement) <= 120),
  add constraint farms_district_length check (district is null or char_length(district) <= 120),
  add constraint farms_municipality_required_when_state check (state_code is null or municipality is not null),
  add constraint farms_brazil_state check (state_code is null or state_code in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  add constraint farms_brazil_latitude check (latitude is null or latitude between -33.7500 and 5.3000),
  add constraint farms_brazil_longitude check (longitude is null or longitude between -73.9900 and -28.8400),
  add constraint farms_coordinates_pair check ((latitude is null) = (longitude is null));

create unique index farms_org_name_active_uidx on public.farms(organization_id, lower(name)) where deleted_at is null;
create index farms_org_active_idx on public.farms(organization_id, name) where deleted_at is null;
create index farms_location_idx on public.farms(state_code, municipality) where deleted_at is null;
create unique index farms_org_tax_id_active_uidx on public.farms(organization_id, regexp_replace(tax_id, '[^0-9]', '', 'g')) where tax_id is not null and deleted_at is null;

comment on column public.farms.productive_area_hectares is 'Área produtiva total; deve ser não negativa e não superar a área total.';
comment on column public.farms.pasture_hectares is 'Área específica de pastagem; mantida por compatibilidade e não representa toda a área produtiva.';
comment on column public.farms.tax_id is 'CPF/CNPJ cadastral da propriedade; nunca é fonte de autorização.';
comment on column public.farms.deleted_at is 'Soft delete cadastral; fazendas excluídas deixam de autorizar acesso.';

create table public.crop_catalog (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null unique check (char_length(name) between 2 and 100),
  scientific_name text check (scientific_name is null or char_length(scientific_name) <= 160),
  created_at timestamptz not null default now()
);

create table public.farm_crops (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  crop_id uuid not null references public.crop_catalog(id) on delete restrict,
  cultivated_area_hectares numeric(14,4) check (cultivated_area_hectares is null or cultivated_area_hectares >= 0),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, farm_id)
);
create unique index farm_crops_active_uidx on public.farm_crops(farm_id, crop_id) where deleted_at is null;
create index farm_crops_farm_active_idx on public.farm_crops(farm_id) where deleted_at is null;

insert into public.crop_catalog(code,name) values
 ('soybean','Soja'),('corn','Milho'),('rice','Arroz'),('beans','Feijão'),('coffee','Café'),
 ('sugarcane','Cana-de-açúcar'),('cotton','Algodão'),('wheat','Trigo'),('cassava','Mandioca'),
 ('cocoa','Cacau'),('pasture','Pastagem'),('other','Outra')
on conflict (code) do update set name=excluded.name;

comment on table public.crop_catalog is 'Catálogo global somente leitura de culturas; não contém dados do tenant.';
comment on table public.farm_crops is 'Vínculo normalizado entre fazenda e culturas, sempre escopado por farm_id.';
comment on table public.animals is 'Fonte do rebanho; totais são derivados das linhas ativas e nunca armazenados em farms.';

-- Excluded soft-deleted farms from every authorization helper.
create or replace function public.is_farm_member(target_farm_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select exists (
    select 1 from public.farm_members fm join public.farms f on f.id=fm.farm_id
    where fm.farm_id=target_farm_id and fm.user_id=auth.uid() and fm.status='active' and f.deleted_at is null
  );
$$;
create or replace function public.is_organization_member(target_organization_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select exists (
    select 1 from public.farm_members fm join public.farms f on f.id=fm.farm_id
    where fm.organization_id=target_organization_id and fm.user_id=auth.uid() and fm.status='active' and f.deleted_at is null
  );
$$;
create or replace function public.has_farm_permission(target_farm_id uuid, permission_code text)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select exists (
    select 1 from public.farm_members fm
    join public.farms f on f.id=fm.farm_id and f.deleted_at is null
    join public.role_bindings rb on rb.farm_member_id=fm.id and rb.farm_id=fm.farm_id and rb.organization_id=fm.organization_id
    join public.role_permissions rp on rp.role_id=rb.role_id
    join public.permissions p on p.id=rp.permission_id
    where fm.farm_id=target_farm_id and fm.user_id=auth.uid() and fm.status='active' and p.code=permission_code
  );
$$;
revoke all on function public.is_farm_member(uuid), public.is_organization_member(uuid), public.has_farm_permission(uuid,text) from public;
grant execute on function public.is_farm_member(uuid), public.is_organization_member(uuid), public.has_farm_permission(uuid,text) to authenticated;

-- Owner-only creation inside an existing organization; organization is reused, never duplicated per farm.
create or replace function public.create_farm_in_my_organization(target_organization_id uuid, farm_name text)
returns uuid language plpgsql security definer set search_path = pg_catalog, public as $$
declare caller uuid:=auth.uid(); new_farm uuid; new_member uuid; owner_role uuid;
begin
  if caller is null then raise exception 'Authentication required'; end if;
  if nullif(trim(farm_name),'') is null or char_length(trim(farm_name)) > 160 then raise exception 'Invalid farm name'; end if;
  if not exists (
    select 1 from public.farms f where f.organization_id=target_organization_id
      and public.has_farm_permission(f.id,'tenant.manage')
  ) then raise exception 'Insufficient organization permission'; end if;
  insert into public.farms(organization_id,name) values(target_organization_id,trim(farm_name)) returning id into new_farm;
  insert into public.farm_members(farm_id,organization_id,user_id,status) values(new_farm,target_organization_id,caller,'active') returning id into new_member;
  select id into owner_role from public.roles where code='owner';
  insert into public.role_bindings(farm_member_id,role_id,organization_id,farm_id,granted_by)
  values(new_member,owner_role,target_organization_id,new_farm,caller);
  return new_farm;
end $$;
revoke all on function public.create_farm_in_my_organization(uuid,text) from public,anon;
grant execute on function public.create_farm_in_my_organization(uuid,text) to authenticated;

-- Extend immutable-scope protection to the new module table.
create or replace function public.reject_phase4_protected_changes()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  if new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.crop_id is distinct from old.crop_id then
    raise exception 'farm crop identity and scope are immutable';
  end if;
  return new;
end $$;
create trigger farm_crops_protected_columns before update on public.farm_crops for each row execute function public.reject_phase4_protected_changes();
create trigger farm_crops_updated_at before update on public.farm_crops for each row execute function public.set_updated_at();
revoke all on function public.reject_phase4_protected_changes() from public,anon,authenticated;

alter table public.crop_catalog enable row level security;
alter table public.crop_catalog force row level security;
alter table public.farm_crops enable row level security;
alter table public.farm_crops force row level security;
create policy crop_catalog_read on public.crop_catalog for select to authenticated using (true);
create policy farm_crops_select on public.farm_crops for select to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'animals.read'));
create policy farm_crops_insert on public.farm_crops for insert to authenticated with check (public.has_farm_permission(farm_id,'tenant.manage'));
create policy farm_crops_update on public.farm_crops for update to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'tenant.manage')) with check (public.has_farm_permission(farm_id,'tenant.manage'));

-- Active-only farm visibility/update and explicit soft-delete semantics.
drop policy if exists farms_select_member on public.farms;
drop policy if exists farms_update_manager on public.farms;
create policy farms_select_member on public.farms for select to authenticated using (deleted_at is null and public.is_farm_member(id));
create policy farms_update_manager on public.farms for update to authenticated using (deleted_at is null and public.has_farm_permission(id,'tenant.manage')) with check (public.has_farm_permission(id,'tenant.manage'));

-- Domain DELETE is a soft-delete UPDATE, including entry items through entry soft deletion.
grant select on public.crop_catalog to authenticated;
grant select,insert,update on public.farm_crops to authenticated;
revoke delete on public.farm_crops from authenticated;

-- Explicit, idempotent legacy-import ledger. It never authorizes by CPF/CNPJ; the
-- authenticated user chooses the already-authorized farm and the client records one batch.
create table public.legacy_import_batches (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_key_hash text not null check (char_length(source_key_hash) between 16 and 128),
  imported_counts jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(farm_id,user_id,source_key_hash)
);
create index legacy_import_batches_farm_idx on public.legacy_import_batches(farm_id,created_at desc);
comment on table public.legacy_import_batches is 'Idempotency ledger for explicit localStorage imports into a user-selected authorized farm.';
alter table public.legacy_import_batches enable row level security;
alter table public.legacy_import_batches force row level security;
create policy legacy_import_batches_select on public.legacy_import_batches for select to authenticated using (user_id=auth.uid() and public.has_farm_permission(farm_id,'tenant.manage'));
create policy legacy_import_batches_insert on public.legacy_import_batches for insert to authenticated with check (user_id=auth.uid() and public.has_farm_permission(farm_id,'tenant.manage'));
grant select,insert on public.legacy_import_batches to authenticated;

-- Composite uniqueness is available for future FK hardening while global system
-- catalog rows continue to have farm_id NULL.
alter table public.finance_categories add constraint finance_categories_id_farm_unique unique nulls not distinct (id,farm_id);
alter table public.finance_category_items add constraint finance_category_items_id_farm_unique unique nulls not distinct (id,farm_id);

commit;
