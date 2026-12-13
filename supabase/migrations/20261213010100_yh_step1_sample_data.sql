-- 第1步 示例数据 Step 1 sample data (sample people only, no real names). Additive: inserts only, "on conflict do nothing".
insert into public.yh_institutions (id, name, kind) values
 ('INS-0001','院后健康平台（示例）','platform'),
 ('INS-0002','示例养老院 · 院后健康养老院版','nursing_home'),
 ('INS-0003','示例小院','xiaoyuan') on conflict do nothing;

insert into public.yh_persons (id, display_name) values ('PER-0001','示例客户 · 方示范') on conflict do nothing;
insert into public.yh_persons (id, display_name) select 'PER-000'||(n+1), r.name from lry_residents r, lateral (select substr(r.id,2)::int n) x where r.id ~ '^r[1-7]$' on conflict do nothing;
insert into public.yh_persons (id, display_name) select 'PER-01'||substr(id,3), '示例患者 '||id from public.patients where id ~ '^P0[0-9][0-9]$' on conflict do nothing;
insert into public.yh_persons (id, display_name) values ('PER-0301','示例·小院客户 刘伯伯'), ('PER-0999','示例·重复档案（身份冲突演示）') on conflict do nothing;

insert into public.yh_person_identities (person_id, system, external_id) values ('PER-0001','main_site_patient','patient-zero') on conflict do nothing;
insert into public.yh_person_identities (person_id, system, external_id) select 'PER-000'||(substr(id,2)::int+1), 'lry_resident', id from lry_residents where id ~ '^r[1-7]$' on conflict do nothing;
insert into public.yh_person_identities (person_id, system, external_id) select 'PER-01'||substr(id,3), 'main_site_patient', id from public.patients where id ~ '^P0[0-9][0-9]$' on conflict do nothing;
-- demo of an identity conflict: one sample phone number on two person records
insert into public.yh_person_identities (person_id, system, external_id) values ('PER-0301','sample_phone','SAMPLE-138-0000-0001'),('PER-0999','sample_phone','SAMPLE-138-0000-0001') on conflict do nothing;

insert into public.yh_service_relationships (person_id, institution_id, relation, starts_on, created_by)
select v.p, v.i, v.r, date '2026-12-01', null from (values ('PER-0001','INS-0001','client'),('PER-0301','INS-0003','client'),('PER-0999','INS-0003','client')) v(p,i,r)
where not exists (select 1 from public.yh_service_relationships s where s.person_id=v.p and s.institution_id=v.i);
insert into public.yh_service_relationships (person_id, institution_id, relation, starts_on)
select p.id, case when p.id like 'PER-01%' then 'INS-0001' else 'INS-0002' end, case when p.id like 'PER-01%' then 'client' else 'resident' end, date '2026-12-01'
from public.yh_persons p where (p.id like 'PER-01%' or p.id between 'PER-0002' and 'PER-0008')
and not exists (select 1 from public.yh_service_relationships s where s.person_id=p.id);

-- test sign-in accounts in Supabase Auth (password Demo1234, the public test password); role kept in yh_accounts, not user-editable
do $$
declare r record; uid uuid;
begin
for r in select * from (values
 ('lead','lead','示例平台负责人'),('director','director','示例院长'),('supervisor','supervisor','示例护理主管'),('auditor','auditor','示例审核员'),
 ('manager','manager','示例健康管理师'),('nurse','nurse','示例护士'),('physician1','physician','示例医师·内分泌科'),('physician2','physician','示例医师·心血管内科'),
 ('physician3','physician','示例医师·老年医学科'),('physician4','physician','示例医师·精神心理科'),('physician5','physician','示例医师·临床营养科'),
 ('care_aide','care_aide','示例护工'),('family1','family','示例家属甲'),('family2','family','示例家属乙'),('family3','family','示例家属丙'),
 ('family_lry','family','示例·张小雨'),('patient','patient','方示范（示例）'),('dietitian','staff_other','示例营养师'),('exercise','staff_other','示例运动康复师'),
 ('counselor','staff_other','示例心理咨询师'),('lifestyle_navigator','staff_other','示例生活管家'),('clerk','staff_other','示例档案员'),('sales','staff_other','示例销售顾问')) t(login, role, nm)
loop
  select id into uid from auth.users where email = r.login||'@test.yuanhou.local';
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', r.login||'@test.yuanhou.local',
      extensions.crypt('Demo1234', extensions.gen_salt('bf')), now(), jsonb_build_object('provider','email','providers',array['email'],'yh_test',true),
      jsonb_build_object('display_name', r.nm), now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', r.login||'@test.yuanhou.local', 'email_verified', true), 'email', now(), now(), now());
  end if;
  insert into public.yh_accounts (user_id, login, role, display_name, person_id)
  values (uid, r.login, r.role, r.nm, case when r.login='patient' then 'PER-0001' end) on conflict do nothing;
end loop;
end $$;

insert into public.yh_staff_memberships (user_id, institution_id)
select a.user_id, i from public.yh_accounts a, lateral unnest(case
  when a.login in ('nurse','physician1','physician2','physician3','physician4','physician5') then array['INS-0001','INS-0002']
  when a.login in ('director','supervisor','auditor','care_aide') then array['INS-0002']
  when a.role in ('lead','manager','staff_other') then array['INS-0001'] else array[]::text[] end) i
on conflict do nothing;

-- existing real sign-ins of the test team keep platform access (role from their current profile)
insert into public.yh_accounts (user_id, login, role, display_name)
select u.id, u.email, 'manager', coalesce(nullif(p.display_name,''), u.email) from auth.users u join public.profiles p on p.id=u.id
where p.role = 'manager' and u.email not like '%@test.yuanhou.local' on conflict do nothing;
insert into public.yh_staff_memberships (user_id, institution_id)
select a.user_id, 'INS-0001' from public.yh_accounts a where a.login like '%@%' on conflict do nothing;

-- family consents (fixes: family1 is linked to the SAME person on every page: PER-0001 示例客户 · 方示范)
insert into public.yh_consents (person_id, grantee_user_id, room, purpose, granted_by)
select v.p, a.user_id, 'all', '家属照护（示例）', null from (values ('family1','PER-0001'),('family2','PER-0001'),('family3','PER-0001'),('family_lry','PER-0002')) v(l,p)
join public.yh_accounts a on a.login = v.l
where not exists (select 1 from public.yh_consents c where c.grantee_user_id=a.user_id and c.person_id=v.p);
