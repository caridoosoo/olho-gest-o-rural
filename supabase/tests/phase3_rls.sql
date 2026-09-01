\set ON_ERROR_STOP on
begin;

-- Real RLS suite. Run after all migrations as an administrative local role.
create extension if not exists pgtap with schema extensions;
select plan(59);

-- Stable identities; administrative privileges are used only for arrange/cleanup.
select set_config('role', 'postgres', true);
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
 ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','owner-a@test.local','',now(),'{}','{"nome":"Owner A","fazenda":"Farm A"}',now(),now()),
 ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','manager-a@test.local','',now(),'{}','{"nome":"Manager A","fazenda":"unused"}',now(),now()),
 ('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','viewer-a@test.local','',now(),'{}','{"nome":"Viewer A","fazenda":"unused"}',now(),now()),
 ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','owner-b@test.local','',now(),'{}','{"nome":"Owner B","fazenda":"Farm B"}',now(),now());

create temporary table phase3_ids as
select
 (select fm.farm_id from farm_members fm where fm.user_id='10000000-0000-0000-0000-000000000001') farm_a,
 (select fm.organization_id from farm_members fm where fm.user_id='10000000-0000-0000-0000-000000000001') org_a,
 (select fm.farm_id from farm_members fm where fm.user_id='20000000-0000-0000-0000-000000000001') farm_b,
 (select fm.organization_id from farm_members fm where fm.user_id='20000000-0000-0000-0000-000000000001') org_b;
grant select on phase3_ids to authenticated;

-- Remove auto-bootstrapped tenants for manager/viewer, then attach to Farm A.
-- Administrative trigger suspension is arrange-only; assertions run with all guards enabled.
alter table role_bindings disable trigger role_bindings_keep_owner;
delete from organizations where created_by in ('10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003');
alter table role_bindings enable trigger role_bindings_keep_owner;
insert into farm_members(farm_id,organization_id,user_id,status)
select farm_a,org_a,'10000000-0000-0000-0000-000000000002','active' from phase3_ids
union all select farm_a,org_a,'10000000-0000-0000-0000-000000000003','active' from phase3_ids;
insert into role_bindings(farm_member_id,role_id,organization_id,farm_id,granted_by)
select fm.id,r.id,fm.organization_id,fm.farm_id,'10000000-0000-0000-0000-000000000001'
from farm_members fm join roles r on r.code=case fm.user_id when '10000000-0000-0000-0000-000000000002'::uuid then 'manager' else 'viewer' end
where fm.user_id in ('10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003');

insert into parties(id,farm_id,name,is_supplier) select '30000000-0000-0000-0000-000000000001',farm_a,'Party A',true from phase3_ids;
insert into parties(id,farm_id,name,is_supplier) select '30000000-0000-0000-0000-000000000002',farm_b,'Party B',true from phase3_ids;
insert into animals(id,farm_id,tag_number,category,created_by) select '40000000-0000-0000-0000-000000000001',farm_a,'A-1','Bovino','10000000-0000-0000-0000-000000000001' from phase3_ids;
insert into animals(id,farm_id,tag_number,category,created_by) select '40000000-0000-0000-0000-000000000002',farm_b,'B-1','Bovino','20000000-0000-0000-0000-000000000001' from phase3_ids;
insert into documents(id,farm_id,document_type,created_by) select '50000000-0000-0000-0000-000000000001',farm_a,'CAR','10000000-0000-0000-0000-000000000001' from phase3_ids;
insert into financial_entries(id,farm_id,entry_type,document_number,total_amount,created_by) select '60000000-0000-0000-0000-000000000001',farm_a,'expense','A-NF',10,'10000000-0000-0000-0000-000000000001' from phase3_ids;
insert into financial_entries(id,farm_id,entry_type,document_number,total_amount,created_by) select '60000000-0000-0000-0000-000000000002',farm_b,'expense','B-NF',10,'20000000-0000-0000-0000-000000000001' from phase3_ids;
insert into financial_entry_items(id,financial_entry_id,farm_id,category_id,total_amount)
select '70000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001',farm_a,(select id from finance_categories where is_system order by code limit 1),10 from phase3_ids;

create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$ begin
  perform set_config('role','none',true);
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claim.role','authenticated',true);
  perform set_config('request.jwt.claim.sub',uid::text,true);
  perform set_config('request.jwt.claims',json_build_object('role','authenticated','sub',uid)::text,true);
end $$;
create or replace function pg_temp.as_anon() returns void language plpgsql as $$ begin
  perform set_config('role','none',true);
  perform set_config('role','anon',true);
  perform set_config('request.jwt.claim.role','anon',true);
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{"role":"anon"}',true);
end $$;

select pg_temp.as_anon();
select is((select count(*) from profiles),0::bigint,'anon cannot read profiles');
select throws_ok($$insert into animals(farm_id,tag_number,category,created_by) values(gen_random_uuid(),'x','x',gen_random_uuid())$$,'42501',null,'anon cannot insert');
select throws_ok($$select * from ensure_my_tenant()$$,'P0001','Authentication required','anon cannot bootstrap');
select throws_ok($$update farms set name='anon'$$,'42501',null,'anon cannot update');

select pg_temp.as_user('10000000-0000-0000-0000-000000000001');
select is((select count(*) from profiles),1::bigint,'owner sees only own profile');
select is((select count(*) from profiles where id='10000000-0000-0000-0000-000000000002'),0::bigint,'owner cannot read coworker profile');
select is((select count(*) from farms),1::bigint,'owner sees one farm');
select is((select count(*) from organizations),1::bigint,'owner sees one organization');
select is((select count(*) from farm_members),3::bigint,'owner sees members of own farm');
select is((select count(*) from role_bindings),3::bigint,'owner sees bindings of own farm');
select is((select count(*) from parties),1::bigint,'owner cannot read other tenant party');
select is((select count(*) from animals),1::bigint,'owner cannot read other tenant animal');
select is((select count(*) from financial_entries),1::bigint,'owner cannot read other tenant finance');
select lives_ok($$update parties set notes='ok' where id='30000000-0000-0000-0000-000000000001'$$,'owner updates own party');
select is((select notes from parties where id='30000000-0000-0000-0000-000000000001'),'ok','own update changed row');
select lives_ok($$update parties set notes='bad' where id='30000000-0000-0000-0000-000000000002'$$,'cross-tenant update is invisible');
select is((select count(*) from parties where notes='bad'),0::bigint,'cross-tenant update changed no visible row');
select throws_ok($$update farms set organization_id=(select org_b from phase3_ids)$$,'P0001','farm tenant scope is immutable','farm cannot move organization');
select throws_ok($$update animals set farm_id=(select farm_b from phase3_ids) where id='40000000-0000-0000-0000-000000000001'$$,'P0001','animal scope/creator is immutable','animal cannot move farm');
select throws_ok($$update financial_entries set created_by='10000000-0000-0000-0000-000000000002' where id='60000000-0000-0000-0000-000000000001'$$,'P0001','financial entry scope/creator is immutable','creator cannot be forged');
select throws_ok($$update profiles set id='99999999-0000-0000-0000-000000000001' where id=auth.uid()$$,'P0001','profiles.id is immutable','profile PK immutable');
select lives_ok($$update profiles set full_name='Owner A Updated' where id=auth.uid()$$,'self profile update allowed');
select lives_ok($$insert into parties(farm_id,name,is_supplier) select farm_a,'Owner Insert',true from phase3_ids$$,'owner insert allowed');
select throws_ok($$insert into parties(farm_id,name,is_supplier) select farm_b,'Cross Insert',true from phase3_ids$$,'42501',null,'cross-tenant insert blocked');
select throws_ok($$delete from parties where id='30000000-0000-0000-0000-000000000001'$$,'42501',null,'hard delete of soft-delete table blocked');
select lives_ok($$update parties set deleted_at=now() where id='30000000-0000-0000-0000-000000000001'$$,'soft delete allowed');
select is((select count(*) from parties where id='30000000-0000-0000-0000-000000000001'),0::bigint,'soft-deleted party invisible');
select lives_ok($$select * from ensure_my_tenant()$$,'authenticated bootstrap is idempotent');
select is((select count(*) from ensure_my_tenant()),1::bigint,'bootstrap returns exactly one tenant');
select throws_ok($$update farm_members set user_id='20000000-0000-0000-0000-000000000001' where user_id='10000000-0000-0000-0000-000000000002'$$,'P0001','membership identity and scope are immutable','membership user cannot be swapped');
select throws_ok($$update farm_members set status='suspended' where user_id='10000000-0000-0000-0000-000000000001'$$,'P0001','Cannot remove or suspend the last active owner','last owner cannot be suspended');

select pg_temp.as_user('10000000-0000-0000-0000-000000000002');
select ok(has_farm_permission((select farm_a from phase3_ids),'finance.write'),'manager has domain write');
select ok(not has_farm_permission((select farm_a from phase3_ids),'tenant.manage'),'manager lacks tenant.manage');
select lives_ok($$insert into animals(farm_id,tag_number,category,created_by) select farm_a,'A-MGR','Bovino',auth.uid() from phase3_ids$$,'manager inserts animal');
select lives_ok($$update documents set notes='manager' where id='50000000-0000-0000-0000-000000000001'$$,'manager updates document');
select throws_ok($$insert into role_bindings(farm_member_id,role_id,organization_id,farm_id,granted_by) select fm.id,r.id,fm.organization_id,fm.farm_id,auth.uid() from farm_members fm,roles r where fm.user_id=auth.uid() and r.code='owner'$$,'42501',null,'manager cannot self-assign owner');
select lives_ok($$update farm_members set status='suspended' where user_id='10000000-0000-0000-0000-000000000003'$$,'unauthorized membership update is invisible/no-op');
select is((select status::text from farm_members where user_id='10000000-0000-0000-0000-000000000003'),'active','manager did not suspend viewer');
select throws_ok($$delete from role_bindings where farm_member_id=(select id from farm_members where user_id='10000000-0000-0000-0000-000000000003')$$,'42501',null,'manager cannot delete role binding');
select throws_ok($$update animals set id='40000000-0000-0000-0000-000000000009' where id='40000000-0000-0000-0000-000000000001'$$,'P0001','animal scope/creator is immutable','domain PK immutable');
select lives_ok($$delete from financial_entry_items where id='70000000-0000-0000-0000-000000000001'$$,'manager can delete own-farm detail item');
select is((select count(*) from financial_entry_items where id='70000000-0000-0000-0000-000000000001'),0::bigint,'detail item was deleted');

select pg_temp.as_user('10000000-0000-0000-0000-000000000003');
select ok(has_farm_permission((select farm_a from phase3_ids),'finance.read'),'viewer reads finance');
select ok(not has_farm_permission((select farm_a from phase3_ids),'finance.write'),'viewer lacks finance write');
select is((select count(*) from financial_entries),1::bigint,'viewer reads own farm finance only');
select throws_ok($$insert into documents(farm_id,document_type,created_by) select farm_a,'NO',auth.uid() from phase3_ids$$,'42501',null,'viewer cannot insert');
select lives_ok($$update animals set breed='bad' where id='40000000-0000-0000-0000-000000000001'$$,'viewer update is invisible/no-op');
select is((select breed from animals where id='40000000-0000-0000-0000-000000000001'),null,'viewer changed no animal');
select throws_ok($$delete from financial_entry_items$$,'42501',null,'viewer cannot delete finance items');
select throws_ok($$update farm_members set status='suspended' where user_id=auth.uid()$$,'42501',null,'viewer cannot alter membership');
select throws_ok($$insert into role_bindings(farm_member_id,role_id,organization_id,farm_id,granted_by) select fm.id,r.id,fm.organization_id,fm.farm_id,auth.uid() from farm_members fm,roles r where fm.user_id=auth.uid() and r.code='owner'$$,'42501',null,'viewer cannot escalate role');
select is((select count(*) from parties where id='30000000-0000-0000-0000-000000000002'),0::bigint,'viewer cannot see tenant B');

select pg_temp.as_user('20000000-0000-0000-0000-000000000001');
select is((select count(*) from farms),1::bigint,'tenant B sees only Farm B');
select is((select count(*) from animals),1::bigint,'tenant B sees only own animal');
select is((select count(*) from profiles),1::bigint,'tenant B sees only own profile');
select lives_ok($$update financial_entries set notes='B ok' where id='60000000-0000-0000-0000-000000000002'$$,'tenant B updates own finance');
select lives_ok($$update financial_entries set notes='cross' where id='60000000-0000-0000-0000-000000000001'$$,'tenant B cross update is invisible/no-op');
select is((select count(*) from financial_entries where notes='cross'),0::bigint,'tenant B changed no tenant A row');
select throws_ok($$insert into animals(farm_id,tag_number,category,created_by) select farm_a,'CROSS','Bovino',auth.uid() from phase3_ids$$,'42501',null,'tenant B cannot insert into Farm A');

select * from finish();
rollback;
