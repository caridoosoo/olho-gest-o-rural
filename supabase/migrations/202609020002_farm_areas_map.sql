begin;

-- Real, editable property map areas. Geometry is GeoJSON Polygon in WGS84
-- ([longitude, latitude]) so it can be rendered by Leaflet and exported later.
create table if not exists public.farm_areas (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  area_type text not null check (area_type in ('curral','lavoura','pastagem','reserva','sede','estrada','agua','outro')),
  crop text check (crop is null or char_length(crop) <= 120),
  notes text check (notes is null or char_length(notes) <= 2000),
  color text not null default '#1F6B49' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  geometry jsonb not null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists farm_areas_farm_active_idx on public.farm_areas(farm_id, created_at) where deleted_at is null;

drop trigger if exists farm_areas_updated_at on public.farm_areas;
create trigger farm_areas_updated_at before update on public.farm_areas for each row execute function public.set_updated_at();

create or replace function public.reject_farm_area_protected_column_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.created_by is distinct from old.created_by then
    raise exception 'farm area identity, scope and creator are immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists farm_areas_protected_columns on public.farm_areas;
create trigger farm_areas_protected_columns before update on public.farm_areas for each row execute function public.reject_farm_area_protected_column_changes();

insert into public.permissions (code, description) values
  ('map.read', 'Visualizar áreas e limites da propriedade'),
  ('map.write', 'Criar, editar e arquivar áreas da propriedade')
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.code = 'owner' and p.code in ('map.read', 'map.write')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.code = 'manager' and p.code in ('map.read', 'map.write')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.code = 'viewer' and p.code = 'map.read'
on conflict do nothing;

alter table public.farm_areas enable row level security;
alter table public.farm_areas force row level security;

drop policy if exists farm_areas_select on public.farm_areas;
create policy farm_areas_select on public.farm_areas for select to authenticated
  using (deleted_at is null and public.has_farm_permission(farm_id, 'map.read'));

drop policy if exists farm_areas_insert on public.farm_areas;
create policy farm_areas_insert on public.farm_areas for insert to authenticated
  with check (public.has_farm_permission(farm_id, 'map.write') and created_by = auth.uid());

drop policy if exists farm_areas_update on public.farm_areas;
create policy farm_areas_update on public.farm_areas for update to authenticated
  using (deleted_at is null and public.has_farm_permission(farm_id, 'map.write'))
  with check (public.has_farm_permission(farm_id, 'map.write'));

grant select, insert, update on public.farm_areas to authenticated;
revoke delete on public.farm_areas from authenticated;

commit;
