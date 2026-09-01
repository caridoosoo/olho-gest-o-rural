begin;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_farm_member(target_farm_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.farm_members fm
    where fm.farm_id = target_farm_id
      and fm.user_id = auth.uid()
      and fm.status = 'active'
  );
$$;

create or replace function public.is_organization_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.farm_members fm
    where fm.organization_id = target_organization_id
      and fm.user_id = auth.uid()
      and fm.status = 'active'
  );
$$;

create or replace function public.has_farm_permission(target_farm_id uuid, permission_code text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.farm_members fm
    join public.role_bindings rb on rb.farm_member_id = fm.id and rb.farm_id = fm.farm_id and rb.organization_id = fm.organization_id
    join public.role_permissions rp on rp.role_id = rb.role_id
    join public.permissions p on p.id = rp.permission_id
    where fm.farm_id = target_farm_id
      and fm.user_id = auth.uid()
      and fm.status = 'active'
      and p.code = permission_code
  );
$$;

revoke all on function public.is_farm_member(uuid) from public;
revoke all on function public.is_organization_member(uuid) from public;
revoke all on function public.has_farm_permission(uuid, text) from public;
grant execute on function public.is_farm_member(uuid), public.is_organization_member(uuid), public.has_farm_permission(uuid, text) to authenticated;

create or replace function public.validate_role_binding_scope()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare member public.farm_members;
begin
  select * into member from public.farm_members where id = new.farm_member_id;
  if member.id is null or member.farm_id <> new.farm_id or member.organization_id <> new.organization_id then
    raise exception 'Role binding scope must match farm membership';
  end if;
  return new;
end;
$$;

create trigger role_bindings_validate_scope
before insert or update on public.role_bindings
for each row execute function public.validate_role_binding_scope();

create or replace function public.validate_category_item_scope()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare category_farm uuid; category_system boolean;
begin
  select farm_id, is_system into category_farm, category_system
  from public.finance_categories where id = new.category_id;
  if new.is_custom and (category_system is not true or new.farm_id is null) then
    raise exception 'Custom items must extend a system category and belong to a farm';
  end if;
  if not new.is_custom and (category_system is not true or new.farm_id is not null) then
    raise exception 'Seed items must belong to a system category';
  end if;
  return new;
end;
$$;
create trigger finance_category_items_validate_scope
before insert or update on public.finance_category_items
for each row execute function public.validate_category_item_scope();

create or replace function public.validate_financial_item_scope()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare category_farm uuid; item_category uuid; item_farm uuid;
begin
  select farm_id into category_farm from public.finance_categories where id = new.category_id and deleted_at is null;
  if not found or (category_farm is not null and category_farm <> new.farm_id) then
    raise exception 'Category is not available to this farm';
  end if;
  if new.category_item_id is not null then
    select category_id, farm_id into item_category, item_farm
    from public.finance_category_items where id = new.category_item_id and deleted_at is null;
    if not found or item_category <> new.category_id or (item_farm is not null and item_farm <> new.farm_id) then
      raise exception 'Category item is not available to this farm/category';
    end if;
  end if;
  return new;
end;
$$;
create trigger financial_entry_items_validate_scope
before insert or update on public.financial_entry_items
for each row execute function public.validate_financial_item_scope();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  profile_name text;
  organization_name text;
  farm_name text;
  new_org_id uuid;
  new_farm_id uuid;
  new_member_id uuid;
  owner_role_id uuid;
begin
  profile_name := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(coalesce(new.email, 'Usuário'), '@', 1)), 160);
  farm_name := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'fazenda'), ''), 'Minha Fazenda'), 160);
  organization_name := left(profile_name || ' — Organização', 160);

  insert into public.profiles (id, full_name, cpf_cnpj, phone)
  values (new.id, profile_name, nullif(left(trim(new.raw_user_meta_data ->> 'cpf_cnpj'), 18), ''), nullif(left(trim(new.raw_user_meta_data ->> 'telefone'), 40), ''))
  on conflict (id) do nothing;

  insert into public.organizations (name, created_by) values (organization_name, new.id) returning id into new_org_id;
  insert into public.farms (organization_id, name) values (new_org_id, farm_name) returning id into new_farm_id;
  insert into public.farm_members (farm_id, organization_id, user_id, status)
  values (new_farm_id, new_org_id, new.id, 'active') returning id into new_member_id;

  select id into owner_role_id from public.roles where code = 'owner';
  if owner_role_id is null then raise exception 'Required owner role is missing'; end if;
  insert into public.role_bindings (farm_member_id, role_id, organization_id, farm_id, granted_by)
  values (new_member_id, owner_role_id, new_org_id, new_farm_id, new.id);
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.ensure_my_tenant()
returns table (farm_id uuid, organization_id uuid)
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  caller_id uuid := auth.uid();
  account auth.users;
  profile_name text;
  farm_name text;
  new_org_id uuid;
  new_farm_id uuid;
  new_member_id uuid;
  owner_role_id uuid;
begin
  if caller_id is null then raise exception 'Authentication required'; end if;
  perform pg_advisory_xact_lock(hashtext(caller_id::text));

  select fm.farm_id, fm.organization_id into farm_id, organization_id
  from public.farm_members fm
  where fm.user_id = caller_id and fm.status = 'active'
  order by fm.created_at
  limit 1;
  if farm_id is not null then return next; return; end if;

  select * into account from auth.users where id = caller_id;
  if account.id is null then raise exception 'Authenticated account not found'; end if;

  profile_name := left(coalesce(nullif(trim(account.raw_user_meta_data ->> 'nome'), ''), split_part(coalesce(account.email, 'Usuário'), '@', 1)), 160);
  farm_name := left(coalesce(nullif(trim(account.raw_user_meta_data ->> 'fazenda'), ''), 'Minha Fazenda'), 160);

  insert into public.profiles (id, full_name, cpf_cnpj, phone)
  values (caller_id, profile_name, nullif(left(trim(account.raw_user_meta_data ->> 'cpf_cnpj'), 18), ''), nullif(left(trim(account.raw_user_meta_data ->> 'telefone'), 40), ''))
  on conflict (id) do nothing;

  insert into public.organizations (name, created_by)
  values (left(profile_name || ' — Organização', 160), caller_id) returning id into new_org_id;
  insert into public.farms (organization_id, name)
  values (new_org_id, farm_name) returning id into new_farm_id;
  insert into public.farm_members (farm_id, organization_id, user_id, status)
  values (new_farm_id, new_org_id, caller_id, 'active') returning id into new_member_id;

  select id into owner_role_id from public.roles where code = 'owner';
  if owner_role_id is null then raise exception 'Required owner role is missing'; end if;
  insert into public.role_bindings (farm_member_id, role_id, organization_id, farm_id, granted_by)
  values (new_member_id, owner_role_id, new_org_id, new_farm_id, caller_id);

  farm_id := new_farm_id; organization_id := new_org_id;
  return next;
end;
$$;
revoke all on function public.ensure_my_tenant() from public, anon;
grant execute on function public.ensure_my_tenant() to authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger organizations_updated_at before update on public.organizations for each row execute function public.set_updated_at();
create trigger farms_updated_at before update on public.farms for each row execute function public.set_updated_at();
create trigger farm_members_updated_at before update on public.farm_members for each row execute function public.set_updated_at();
create trigger parties_updated_at before update on public.parties for each row execute function public.set_updated_at();
create trigger finance_categories_updated_at before update on public.finance_categories for each row execute function public.set_updated_at();
create trigger finance_category_items_updated_at before update on public.finance_category_items for each row execute function public.set_updated_at();
create trigger financial_entries_updated_at before update on public.financial_entries for each row execute function public.set_updated_at();
create trigger financial_entry_items_updated_at before update on public.financial_entry_items for each row execute function public.set_updated_at();
create trigger animals_updated_at before update on public.animals for each row execute function public.set_updated_at();
create trigger documents_updated_at before update on public.documents for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.farms enable row level security;
alter table public.farm_members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.role_bindings enable row level security;
alter table public.parties enable row level security;
alter table public.finance_categories enable row level security;
alter table public.finance_category_items enable row level security;
alter table public.financial_entries enable row level security;
alter table public.financial_entry_items enable row level security;
alter table public.animals enable row level security;
alter table public.documents enable row level security;

create policy profiles_select_self_or_coworker on public.profiles for select to authenticated
using (id = auth.uid() or exists (select 1 from public.farm_members mine join public.farm_members theirs on theirs.farm_id=mine.farm_id where mine.user_id=auth.uid() and mine.status='active' and theirs.user_id=profiles.id and theirs.status='active'));
create policy profiles_update_self on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy organizations_select_member on public.organizations for select to authenticated using (public.is_organization_member(id));
create policy organizations_update_manager on public.organizations for update to authenticated using (exists (select 1 from public.farms f where f.organization_id=organizations.id and public.has_farm_permission(f.id,'tenant.manage'))) with check (exists (select 1 from public.farms f where f.organization_id=organizations.id and public.has_farm_permission(f.id,'tenant.manage')));
create policy farms_select_member on public.farms for select to authenticated using (public.is_farm_member(id));
create policy farms_update_manager on public.farms for update to authenticated using (public.has_farm_permission(id,'tenant.manage')) with check (public.has_farm_permission(id,'tenant.manage'));
create policy farm_members_select_same_farm on public.farm_members for select to authenticated using (public.is_farm_member(farm_id));
create policy farm_members_insert_manager on public.farm_members for insert to authenticated with check (public.has_farm_permission(farm_id,'tenant.manage'));
create policy farm_members_update_manager on public.farm_members for update to authenticated using (public.has_farm_permission(farm_id,'tenant.manage')) with check (public.has_farm_permission(farm_id,'tenant.manage'));
create policy roles_read_authenticated on public.roles for select to authenticated using (true);
create policy permissions_read_authenticated on public.permissions for select to authenticated using (true);
create policy role_permissions_read_authenticated on public.role_permissions for select to authenticated using (true);
create policy role_bindings_select_member on public.role_bindings for select to authenticated using (public.is_farm_member(farm_id));
create policy role_bindings_insert_manager on public.role_bindings for insert to authenticated with check (public.has_farm_permission(farm_id,'tenant.manage') and granted_by=auth.uid());
create policy role_bindings_delete_manager on public.role_bindings for delete to authenticated using (public.has_farm_permission(farm_id,'tenant.manage'));

create policy parties_select on public.parties for select to authenticated using (public.has_farm_permission(farm_id,'finance.read'));
create policy parties_insert on public.parties for insert to authenticated with check (public.has_farm_permission(farm_id,'finance.write'));
create policy parties_update on public.parties for update to authenticated using (public.has_farm_permission(farm_id,'finance.write')) with check (public.has_farm_permission(farm_id,'finance.write'));
create policy finance_categories_select on public.finance_categories for select to authenticated using ((farm_id is null and is_system) or public.has_farm_permission(farm_id,'finance.read'));
create policy finance_categories_insert on public.finance_categories for insert to authenticated with check (farm_id is not null and not is_system and public.has_farm_permission(farm_id,'finance.write'));
create policy finance_categories_update on public.finance_categories for update to authenticated using (farm_id is not null and not is_system and public.has_farm_permission(farm_id,'finance.write')) with check (farm_id is not null and not is_system and public.has_farm_permission(farm_id,'finance.write'));
create policy finance_category_items_select on public.finance_category_items for select to authenticated using ((farm_id is null and not is_custom) or public.has_farm_permission(farm_id,'finance.read'));
create policy finance_category_items_insert on public.finance_category_items for insert to authenticated with check (farm_id is not null and is_custom and public.has_farm_permission(farm_id,'finance.write'));
create policy finance_category_items_update on public.finance_category_items for update to authenticated using (farm_id is not null and is_custom and public.has_farm_permission(farm_id,'finance.write')) with check (farm_id is not null and is_custom and public.has_farm_permission(farm_id,'finance.write'));
create policy financial_entries_select on public.financial_entries for select to authenticated using (public.has_farm_permission(farm_id,'finance.read'));
create policy financial_entries_insert on public.financial_entries for insert to authenticated with check (public.has_farm_permission(farm_id,'finance.write') and created_by=auth.uid());
create policy financial_entries_update on public.financial_entries for update to authenticated using (public.has_farm_permission(farm_id,'finance.write')) with check (public.has_farm_permission(farm_id,'finance.write'));
create policy financial_entry_items_select on public.financial_entry_items for select to authenticated using (public.has_farm_permission(farm_id,'finance.read'));
create policy financial_entry_items_insert on public.financial_entry_items for insert to authenticated with check (public.has_farm_permission(farm_id,'finance.write'));
create policy financial_entry_items_update on public.financial_entry_items for update to authenticated using (public.has_farm_permission(farm_id,'finance.write')) with check (public.has_farm_permission(farm_id,'finance.write'));
create policy financial_entry_items_delete on public.financial_entry_items for delete to authenticated using (public.has_farm_permission(farm_id,'finance.write'));
create policy animals_select on public.animals for select to authenticated using (public.has_farm_permission(farm_id,'animals.read'));
create policy animals_insert on public.animals for insert to authenticated with check (public.has_farm_permission(farm_id,'animals.write') and created_by=auth.uid());
create policy animals_update on public.animals for update to authenticated using (public.has_farm_permission(farm_id,'animals.write')) with check (public.has_farm_permission(farm_id,'animals.write'));
create policy documents_select on public.documents for select to authenticated using (public.has_farm_permission(farm_id,'documents.read'));
create policy documents_insert on public.documents for insert to authenticated with check (public.has_farm_permission(farm_id,'documents.write') and created_by=auth.uid());
create policy documents_update on public.documents for update to authenticated using (public.has_farm_permission(farm_id,'documents.write')) with check (public.has_farm_permission(farm_id,'documents.write'));

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, update on public.organizations, public.farms to authenticated;
grant select, insert, update on public.farm_members to authenticated;
grant select on public.roles, public.permissions, public.role_permissions to authenticated;
grant select, insert, delete on public.role_bindings to authenticated;
grant select, insert, update on public.parties, public.finance_categories, public.finance_category_items, public.financial_entries, public.animals, public.documents to authenticated;
grant select, insert, update, delete on public.financial_entry_items to authenticated;

commit;
