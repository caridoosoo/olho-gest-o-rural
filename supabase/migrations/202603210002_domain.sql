begin;

create type public.financial_entry_type as enum ('expense', 'revenue');

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 180),
  tax_id text check (tax_id is null or char_length(tax_id) between 11 and 18),
  is_supplier boolean not null default false,
  is_customer boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (is_supplier or is_customer),
  unique (id, farm_id)
);
create index parties_farm_active_idx on public.parties(farm_id) where deleted_at is null;
create unique index parties_farm_tax_id_uidx on public.parties(farm_id, tax_id) where tax_id is not null and deleted_at is null;

create table public.finance_categories (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid references public.farms(id) on delete cascade,
  code text not null check (char_length(code) between 1 and 20),
  name text not null check (char_length(name) between 1 and 120),
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((is_system and farm_id is null) or (not is_system and farm_id is not null))
);
create unique index finance_categories_system_code_uidx on public.finance_categories(code) where farm_id is null;
create unique index finance_categories_farm_code_uidx on public.finance_categories(farm_id, code) where farm_id is not null and deleted_at is null;
create index finance_categories_farm_id_idx on public.finance_categories(farm_id);

create table public.finance_category_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.finance_categories(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  default_unit text check (default_unit is null or char_length(default_unit) <= 30),
  notes text check (notes is null or char_length(notes) <= 1000),
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((is_custom and farm_id is not null) or (not is_custom and farm_id is null))
);
create index finance_category_items_category_id_idx on public.finance_category_items(category_id);
create index finance_category_items_farm_id_idx on public.finance_category_items(farm_id);
create unique index finance_category_items_system_uidx on public.finance_category_items(category_id, lower(name)) where farm_id is null;
create unique index finance_category_items_farm_uidx on public.finance_category_items(category_id, farm_id, lower(name)) where farm_id is not null and deleted_at is null;

create table public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  entry_type public.financial_entry_type not null,
  document_number text not null check (char_length(document_number) between 1 and 80),
  issue_date date,
  party_id uuid,
  description text check (description is null or char_length(description) <= 2000),
  total_amount numeric(16,2) not null check (total_amount > 0),
  notes text check (notes is null or char_length(notes) <= 4000),
  source text not null default 'manual' check (source in ('manual','nfe_xml','local_import')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (party_id, farm_id) references public.parties(id, farm_id),
  unique (id, farm_id)
);
create index financial_entries_farm_date_idx on public.financial_entries(farm_id, issue_date desc) where deleted_at is null;
create index financial_entries_party_id_idx on public.financial_entries(party_id);
create index financial_entries_created_by_idx on public.financial_entries(created_by);
create unique index financial_entries_farm_number_type_uidx on public.financial_entries(farm_id, entry_type, document_number) where deleted_at is null;

create table public.financial_entry_items (
  id uuid primary key default gen_random_uuid(),
  financial_entry_id uuid not null,
  farm_id uuid not null references public.farms(id) on delete cascade,
  category_id uuid not null references public.finance_categories(id),
  category_item_id uuid references public.finance_category_items(id),
  description text check (description is null or char_length(description) <= 1000),
  quantity numeric(16,4) not null default 1 check (quantity > 0),
  unit text check (unit is null or char_length(unit) <= 30),
  unit_amount numeric(16,4) check (unit_amount is null or unit_amount >= 0),
  total_amount numeric(16,2) not null check (total_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (financial_entry_id, farm_id) references public.financial_entries(id, farm_id) on delete cascade
);
create index financial_entry_items_entry_id_idx on public.financial_entry_items(financial_entry_id);
create index financial_entry_items_farm_id_idx on public.financial_entry_items(farm_id);
create index financial_entry_items_category_id_idx on public.financial_entry_items(category_id);
create index financial_entry_items_category_item_id_idx on public.financial_entry_items(category_item_id);

create table public.animals (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tag_number text not null check (char_length(tag_number) between 1 and 80),
  category text not null check (char_length(category) between 1 and 80),
  breed text check (breed is null or char_length(breed) <= 120),
  weight_kg numeric(10,3) check (weight_kg is null or weight_kg >= 0),
  birth_date date,
  status text not null default 'Ativo' check (status in ('Ativo','Vendido','Morto')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, farm_id)
);
create unique index animals_farm_tag_uidx on public.animals(farm_id, tag_number) where deleted_at is null;
create index animals_farm_status_idx on public.animals(farm_id, status) where deleted_at is null;
create index animals_created_by_idx on public.animals(created_by);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  document_type text not null check (char_length(document_type) between 1 and 160),
  document_number text check (document_number is null or char_length(document_number) <= 120),
  issued_on date,
  expires_on date,
  notes text check (notes is null or char_length(notes) <= 4000),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (expires_on is null or issued_on is null or expires_on >= issued_on)
);
create index documents_farm_expiry_idx on public.documents(farm_id, expires_on) where deleted_at is null;
create index documents_created_by_idx on public.documents(created_by);

comment on table public.parties is 'Unifica fornecedores e clientes; uma contraparte pode exercer ambos os papéis.';
comment on table public.financial_entries is 'Unifica despesas e receitas pelo vocabulário estável financial_entry_type.';
comment on table public.financial_entry_items is 'Itens normalizados da nota; a soma é validada pela aplicação/importador nesta fase.';

commit;
