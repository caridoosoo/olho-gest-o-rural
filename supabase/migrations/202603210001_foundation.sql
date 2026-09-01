begin;

create extension if not exists pgcrypto with schema extensions;

create type public.membership_status as enum ('active', 'invited', 'suspended');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 160),
  cpf_cnpj text check (cpf_cnpj is null or char_length(cpf_cnpj) between 11 and 18),
  phone text check (phone is null or char_length(phone) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 160),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index organizations_created_by_idx on public.organizations(created_by);

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  registration_number text check (registration_number is null or char_length(registration_number) <= 80),
  area_hectares numeric(14,4) check (area_hectares is null or area_hectares >= 0),
  pasture_hectares numeric(14,4) check (pasture_hectares is null or pasture_hectares >= 0),
  municipality text check (municipality is null or char_length(municipality) <= 120),
  state_code text check (state_code is null or state_code ~ '^[A-Z]{2}$'),
  latitude numeric(9,6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9,6) check (longitude is null or longitude between -180 and 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id)
);
create index farms_organization_id_idx on public.farms(organization_id);

create table public.farm_members (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  organization_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status public.membership_status not null default 'active',
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (farm_id, organization_id) references public.farms(id, organization_id) on delete cascade,
  unique (farm_id, user_id)
);
create index farm_members_user_status_idx on public.farm_members(user_id, status);
create index farm_members_organization_id_idx on public.farm_members(organization_id);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_.]{2,79}$'),
  description text,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);
create index role_permissions_permission_id_idx on public.role_permissions(permission_id);

create table public.role_bindings (
  id uuid primary key default gen_random_uuid(),
  farm_member_id uuid not null references public.farm_members(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete cascade,
  granted_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (farm_id is not null),
  unique (farm_member_id, role_id, farm_id)
);
create index role_bindings_role_id_idx on public.role_bindings(role_id);
create index role_bindings_scope_idx on public.role_bindings(organization_id, farm_id);
create index role_bindings_granted_by_idx on public.role_bindings(granted_by);

insert into public.permissions (code, description) values
  ('tenant.manage', 'Gerenciar fazenda, membros e RBAC'),
  ('finance.read', 'Ler finanças'), ('finance.write', 'Alterar finanças'),
  ('animals.read', 'Ler animais'), ('animals.write', 'Alterar animais'),
  ('documents.read', 'Ler documentos'), ('documents.write', 'Alterar documentos')
on conflict (code) do nothing;

insert into public.roles (code, name, description, is_system) values
  ('owner', 'Proprietário', 'Acesso integral à fazenda', true),
  ('manager', 'Gestor', 'Opera os módulos atuais sem administrar RBAC', true),
  ('viewer', 'Consulta', 'Acesso somente leitura', true)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.code = 'owner'
on conflict do nothing;
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r join public.permissions p on p.code in
  ('finance.read','finance.write','animals.read','animals.write','documents.read','documents.write')
where r.code = 'manager'
on conflict do nothing;
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r join public.permissions p on p.code in
  ('finance.read','animals.read','documents.read')
where r.code = 'viewer'
on conflict do nothing;

comment on table public.farm_members is 'Fonte de verdade para acesso multi-tenant; metadata do Auth nunca autoriza.';
comment on table public.role_bindings is 'RBAC normalizado e vinculado a membership de fazenda.';

commit;
