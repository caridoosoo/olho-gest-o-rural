-- A trigger function receives NEW/OLD as a generic record. Directly reading a
-- column that is absent from the current table (for example NEW.created_by on
-- farms) raises "record new has no field" even when another branch is false.
-- Convert the records to JSONB so absent columns safely resolve to NULL while
-- preserving the immutability checks for each table.
create or replace function public.reject_protected_column_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  new_row jsonb := to_jsonb(new);
  old_row jsonb := to_jsonb(old);
begin
  if tg_table_name = 'profiles'
    and (new_row->>'id') is distinct from (old_row->>'id') then
    raise exception 'profiles.id is immutable';
  end if;

  if tg_table_name = 'organizations'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'created_by') is distinct from (old_row->>'created_by')
    ) then
    raise exception 'organization ownership is immutable';
  end if;

  if tg_table_name = 'farms'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'organization_id') is distinct from (old_row->>'organization_id')
    ) then
    raise exception 'farm tenant scope is immutable';
  end if;

  if tg_table_name = 'farm_members'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'organization_id') is distinct from (old_row->>'organization_id')
      or (new_row->>'user_id') is distinct from (old_row->>'user_id')
    ) then
    raise exception 'membership identity and scope are immutable';
  end if;

  if tg_table_name = 'parties'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
    ) then
    raise exception 'party tenant scope is immutable';
  end if;

  if tg_table_name = 'finance_categories'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'is_system') is distinct from (old_row->>'is_system')
    ) then
    raise exception 'category scope/type is immutable';
  end if;

  if tg_table_name = 'finance_category_items'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'category_id') is distinct from (old_row->>'category_id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'is_custom') is distinct from (old_row->>'is_custom')
    ) then
    raise exception 'category item scope/type is immutable';
  end if;

  if tg_table_name = 'financial_entries'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'created_by') is distinct from (old_row->>'created_by')
    ) then
    raise exception 'financial entry scope/creator is immutable';
  end if;

  if tg_table_name = 'financial_entry_items'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'financial_entry_id') is distinct from (old_row->>'financial_entry_id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
    ) then
    raise exception 'financial item scope is immutable';
  end if;

  if tg_table_name = 'animals'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'created_by') is distinct from (old_row->>'created_by')
    ) then
    raise exception 'animal scope/creator is immutable';
  end if;

  if tg_table_name = 'documents'
    and (
      (new_row->>'id') is distinct from (old_row->>'id')
      or (new_row->>'farm_id') is distinct from (old_row->>'farm_id')
      or (new_row->>'created_by') is distinct from (old_row->>'created_by')
    ) then
    raise exception 'document scope/creator is immutable';
  end if;

  return new;
end;
$$;
