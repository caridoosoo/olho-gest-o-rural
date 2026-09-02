-- Keep farm updates compatible with the tenant schema.
-- farms is scoped by organization_id and intentionally has no created_by column.
-- The original hardening function on older environments could still reference
-- new.created_by for farms, causing every metadata update to fail at runtime.
create or replace function public.reject_protected_column_changes()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if tg_table_name = 'profiles'
    and new.id is distinct from old.id then
    raise exception 'profiles.id is immutable';
  end if;

  if tg_table_name = 'organizations'
    and (new.id is distinct from old.id or new.created_by is distinct from old.created_by) then
    raise exception 'organization ownership is immutable';
  end if;

  if tg_table_name = 'farms'
    and (new.id is distinct from old.id or new.organization_id is distinct from old.organization_id) then
    raise exception 'farm tenant scope is immutable';
  end if;

  if tg_table_name = 'farm_members'
    and (
      new.id is distinct from old.id
      or new.farm_id is distinct from old.farm_id
      or new.organization_id is distinct from old.organization_id
      or new.user_id is distinct from old.user_id
    ) then
    raise exception 'membership identity and scope are immutable';
  end if;

  if tg_table_name = 'parties'
    and (new.id is distinct from old.id or new.farm_id is distinct from old.farm_id) then
    raise exception 'party tenant scope is immutable';
  end if;

  if tg_table_name = 'finance_categories'
    and (
      new.id is distinct from old.id
      or new.farm_id is distinct from old.farm_id
      or new.is_system is distinct from old.is_system
    ) then
    raise exception 'category scope/type is immutable';
  end if;

  if tg_table_name = 'finance_category_items'
    and (
      new.id is distinct from old.id
      or new.category_id is distinct from old.category_id
      or new.farm_id is distinct from old.farm_id
      or new.is_custom is distinct from old.is_custom
    ) then
    raise exception 'category item scope/type is immutable';
  end if;

  if tg_table_name = 'financial_entries'
    and (
      new.id is distinct from old.id
      or new.farm_id is distinct from old.farm_id
      or new.created_by is distinct from old.created_by
    ) then
    raise exception 'financial entry scope/creator is immutable';
  end if;

  if tg_table_name = 'financial_entry_items'
    and (
      new.id is distinct from old.id
      or new.financial_entry_id is distinct from old.financial_entry_id
      or new.farm_id is distinct from old.farm_id
    ) then
    raise exception 'financial item scope is immutable';
  end if;

  if tg_table_name = 'animals'
    and (
      new.id is distinct from old.id
      or new.farm_id is distinct from old.farm_id
      or new.created_by is distinct from old.created_by
    ) then
    raise exception 'animal scope/creator is immutable';
  end if;

  if tg_table_name = 'documents'
    and (
      new.id is distinct from old.id
      or new.farm_id is distinct from old.farm_id
      or new.created_by is distinct from old.created_by
    ) then
    raise exception 'document scope/creator is immutable';
  end if;

  return new;
end;
$$;
