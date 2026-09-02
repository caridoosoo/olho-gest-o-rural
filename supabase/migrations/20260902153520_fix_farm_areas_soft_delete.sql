begin;

-- Repair the permission seed as well so existing environments can use the
-- same map policy as fresh installs.
insert into public.permissions (code, description) values
  ('map.write', 'Criar, editar e arquivar áreas da propriedade')
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.code in ('owner', 'manager') and p.code = 'map.write'
on conflict do nothing;

-- Keep archiving as a soft delete, but allow the updated row to become
-- invisible to the select policy. This is separate so older deployments
-- with a stricter update WITH CHECK policy can be repaired safely.
drop policy if exists farm_areas_archive on public.farm_areas;
create policy farm_areas_archive on public.farm_areas for update to authenticated
  using (deleted_at is null and public.has_farm_permission(farm_id, 'map.write'))
  with check (deleted_at is not null and public.has_farm_permission(farm_id, 'map.write'));

grant update on public.farm_areas to authenticated;

commit;
