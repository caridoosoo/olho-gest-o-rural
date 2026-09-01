begin;

-- Phase 3: harden tenant boundaries without rewriting prior migrations.

create or replace function public.reject_protected_column_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if tg_table_name = 'profiles' and new.id is distinct from old.id then raise exception 'profiles.id is immutable'; end if;
  if tg_table_name = 'organizations' and (new.id is distinct from old.id or new.created_by is distinct from old.created_by) then raise exception 'organization ownership is immutable'; end if;
  if tg_table_name = 'farms' and (new.id is distinct from old.id or new.organization_id is distinct from old.organization_id) then raise exception 'farm tenant scope is immutable'; end if;
  if tg_table_name = 'farm_members' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.organization_id is distinct from old.organization_id or new.user_id is distinct from old.user_id) then raise exception 'membership identity and scope are immutable'; end if;
  if tg_table_name = 'parties' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id) then raise exception 'party tenant scope is immutable'; end if;
  if tg_table_name = 'finance_categories' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.is_system is distinct from old.is_system) then raise exception 'category scope/type is immutable'; end if;
  if tg_table_name = 'finance_category_items' and (new.id is distinct from old.id or new.category_id is distinct from old.category_id or new.farm_id is distinct from old.farm_id or new.is_custom is distinct from old.is_custom) then raise exception 'category item scope/type is immutable'; end if;
  if tg_table_name = 'financial_entries' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.created_by is distinct from old.created_by) then raise exception 'financial entry scope/creator is immutable'; end if;
  if tg_table_name = 'financial_entry_items' and (new.id is distinct from old.id or new.financial_entry_id is distinct from old.financial_entry_id or new.farm_id is distinct from old.farm_id) then raise exception 'financial item scope is immutable'; end if;
  if tg_table_name = 'animals' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.created_by is distinct from old.created_by) then raise exception 'animal scope/creator is immutable'; end if;
  if tg_table_name = 'documents' and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id or new.created_by is distinct from old.created_by) then raise exception 'document scope/creator is immutable'; end if;
  return new;
end;
$$;

create trigger profiles_protected_columns before update on public.profiles for each row execute function public.reject_protected_column_changes();
create trigger organizations_protected_columns before update on public.organizations for each row execute function public.reject_protected_column_changes();
create trigger farms_protected_columns before update on public.farms for each row execute function public.reject_protected_column_changes();
create trigger farm_members_protected_columns before update on public.farm_members for each row execute function public.reject_protected_column_changes();
create trigger parties_protected_columns before update on public.parties for each row execute function public.reject_protected_column_changes();
create trigger finance_categories_protected_columns before update on public.finance_categories for each row execute function public.reject_protected_column_changes();
create trigger finance_category_items_protected_columns before update on public.finance_category_items for each row execute function public.reject_protected_column_changes();
create trigger financial_entries_protected_columns before update on public.financial_entries for each row execute function public.reject_protected_column_changes();
create trigger financial_entry_items_protected_columns before update on public.financial_entry_items for each row execute function public.reject_protected_column_changes();
create trigger animals_protected_columns before update on public.animals for each row execute function public.reject_protected_column_changes();
create trigger documents_protected_columns before update on public.documents for each row execute function public.reject_protected_column_changes();

create or replace function public.prevent_last_active_owner_loss()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_member uuid;
  target_farm uuid;
  removes_owner boolean := false;
begin
  if tg_table_name = 'farm_members' then
    target_member := old.id;
    target_farm := old.farm_id;
    removes_owner := old.status = 'active' and new.status <> 'active' and exists (
      select 1 from public.role_bindings rb join public.roles r on r.id = rb.role_id
      where rb.farm_member_id = old.id and rb.farm_id = old.farm_id and r.code = 'owner'
    );
  else
    target_member := old.farm_member_id;
    target_farm := old.farm_id;
    removes_owner := exists (select 1 from public.roles r where r.id = old.role_id and r.code = 'owner')
      and exists (select 1 from public.farm_members fm where fm.id = old.farm_member_id and fm.status = 'active');
  end if;

  if removes_owner and not exists (
    select 1
    from public.farm_members fm
    join public.role_bindings rb on rb.farm_member_id = fm.id and rb.farm_id = fm.farm_id
    join public.roles r on r.id = rb.role_id and r.code = 'owner'
    where fm.farm_id = target_farm and fm.status = 'active' and fm.id <> target_member
  ) then
    raise exception 'Cannot remove or suspend the last active owner';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger farm_members_keep_owner before update of status on public.farm_members for each row execute function public.prevent_last_active_owner_loss();
create trigger role_bindings_keep_owner before delete on public.role_bindings for each row execute function public.prevent_last_active_owner_loss();

-- A profile is private. Coworker discovery must use a future minimal projection/RPC,
-- not the full row containing CPF/CNPJ and phone.
drop policy if exists profiles_select_self_or_coworker on public.profiles;
create policy profiles_select_self on public.profiles for select to authenticated using (id = auth.uid());

-- Soft-deleted domain rows are invisible to clients, while an authorized UPDATE may
-- transition an active row to deleted_at != null.
drop policy if exists parties_select on public.parties;
drop policy if exists parties_update on public.parties;
create policy parties_select on public.parties for select to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'finance.read'));
create policy parties_update on public.parties for update to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'finance.write')) with check (public.has_farm_permission(farm_id,'finance.write'));

drop policy if exists finance_categories_select on public.finance_categories;
drop policy if exists finance_categories_update on public.finance_categories;
create policy finance_categories_select on public.finance_categories for select to authenticated using ((farm_id is null and is_system and deleted_at is null) or (deleted_at is null and public.has_farm_permission(farm_id,'finance.read')));
create policy finance_categories_update on public.finance_categories for update to authenticated using (deleted_at is null and farm_id is not null and not is_system and public.has_farm_permission(farm_id,'finance.write')) with check (farm_id is not null and not is_system and public.has_farm_permission(farm_id,'finance.write'));

drop policy if exists finance_category_items_select on public.finance_category_items;
drop policy if exists finance_category_items_update on public.finance_category_items;
create policy finance_category_items_select on public.finance_category_items for select to authenticated using ((farm_id is null and not is_custom and deleted_at is null) or (deleted_at is null and public.has_farm_permission(farm_id,'finance.read')));
create policy finance_category_items_update on public.finance_category_items for update to authenticated using (deleted_at is null and farm_id is not null and is_custom and public.has_farm_permission(farm_id,'finance.write')) with check (farm_id is not null and is_custom and public.has_farm_permission(farm_id,'finance.write'));

drop policy if exists financial_entries_select on public.financial_entries;
drop policy if exists financial_entries_update on public.financial_entries;
create policy financial_entries_select on public.financial_entries for select to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'finance.read'));
create policy financial_entries_update on public.financial_entries for update to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'finance.write')) with check (public.has_farm_permission(farm_id,'finance.write'));

drop policy if exists animals_select on public.animals;
drop policy if exists animals_update on public.animals;
create policy animals_select on public.animals for select to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'animals.read'));
create policy animals_update on public.animals for update to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'animals.write')) with check (public.has_farm_permission(farm_id,'animals.write'));

drop policy if exists documents_select on public.documents;
drop policy if exists documents_update on public.documents;
create policy documents_select on public.documents for select to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'documents.read'));
create policy documents_update on public.documents for update to authenticated using (deleted_at is null and public.has_farm_permission(farm_id,'documents.write')) with check (public.has_farm_permission(farm_id,'documents.write'));

-- Explicitly deny hard deletes for recoverable domain records. Detail items remain
-- hard-deletable by finance writers as designed.
revoke delete on public.parties, public.finance_categories, public.finance_category_items,
  public.financial_entries, public.animals, public.documents from authenticated;

-- FORCE RLS prevents accidental owner-level table access. Supabase's administrative
-- migration/service roles retain BYPASSRLS; application roles do not.
alter table public.profiles force row level security;
alter table public.organizations force row level security;
alter table public.farms force row level security;
alter table public.farm_members force row level security;
alter table public.roles force row level security;
alter table public.permissions force row level security;
alter table public.role_permissions force row level security;
alter table public.role_bindings force row level security;
alter table public.parties force row level security;
alter table public.finance_categories force row level security;
alter table public.finance_category_items force row level security;
alter table public.financial_entries force row level security;
alter table public.financial_entry_items force row level security;
alter table public.animals force row level security;
alter table public.documents force row level security;

-- Trigger helpers and internal bootstrap hooks are never client-callable.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.validate_role_binding_scope() from public, anon, authenticated;
revoke all on function public.validate_category_item_scope() from public, anon, authenticated;
revoke all on function public.validate_financial_item_scope() from public, anon, authenticated;
revoke all on function public.reject_protected_column_changes() from public, anon, authenticated;
revoke all on function public.prevent_last_active_owner_loss() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.ensure_my_tenant() from public, anon;
grant execute on function public.ensure_my_tenant() to authenticated;

commit;
